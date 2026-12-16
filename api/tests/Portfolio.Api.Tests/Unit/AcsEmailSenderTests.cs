using Azure;
using Azure.Communication.Email;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Time.Testing;
using Portfolio.Api.Contact;
using AcsMessage = Azure.Communication.Email.EmailMessage;
using EmailMessage = Portfolio.Api.Contact.EmailMessage;

namespace Portfolio.Api.Tests.Unit;

[Trait("Category", "Unit")]
public class AcsEmailSenderTests
{
    /// <summary>Stands in for ACS: records what it was asked to send, or behaves as told.</summary>
    private sealed class FakeEmailClient : EmailClient
    {
        public List<(WaitUntil WaitUntil, AcsMessage Message)> Calls { get; } = [];
        public Func<CancellationToken, Task>? Behaviour { get; set; }

        public override async Task<EmailSendOperation> SendAsync(
            WaitUntil wait, AcsMessage message, CancellationToken cancellationToken = default)
        {
            Calls.Add((wait, message));
            if (Behaviour is not null)
                await Behaviour(cancellationToken);
            return new FakeOperation();
        }
    }

    private sealed class FakeOperation : EmailSendOperation;

    private readonly FakeEmailClient _client = new();
    private readonly FakeTimeProvider _time = new();

    private AcsEmailSender CreateSender() => new(
        _client,
        Options.Create(new EmailOptions
        {
            Endpoint = "https://acs.example.communication.azure.com",
            Sender = "noreply@ammaarzaki.com",
            Recipient = "owner@example.com",
        }),
        _time,
        NullLogger<AcsEmailSender>.Instance);

    [Fact]
    public async Task Sends_a_plain_text_email_from_the_sender_to_the_recipient_without_waiting_for_delivery()
    {
        await CreateSender().SendAsync(new EmailMessage("Portfolio contact: Ada", "Hello"), CancellationToken.None);

        var (wait, sent) = Assert.Single(_client.Calls);
        Assert.Equal(WaitUntil.Started, wait);
        Assert.Equal("noreply@ammaarzaki.com", sent.SenderAddress);
        Assert.Equal("owner@example.com", Assert.Single(sent.Recipients.To).Address);
        Assert.Empty(sent.Recipients.CC);
        Assert.Empty(sent.Recipients.BCC);
        Assert.Empty(sent.ReplyTo);
        Assert.Equal("Portfolio contact: Ada", sent.Content.Subject);
        Assert.Equal("Hello", sent.Content.PlainText);
        Assert.Null(sent.Content.Html);
    }

    [Fact]
    public async Task When_ACS_rejects_the_email_Then_the_send_fails()
    {
        _client.Behaviour = _ => throw new RequestFailedException(400, "Bad request", "InvalidSenderUserName", null);

        await Assert.ThrowsAsync<EmailSendFailedException>(
            () => CreateSender().SendAsync(new EmailMessage("s", "b"), CancellationToken.None));
    }

    [Fact]
    public async Task When_the_managed_identity_cannot_get_a_token_Then_the_send_fails()
    {
        _client.Behaviour = _ => throw new Azure.Identity.AuthenticationFailedException("no identity");

        await Assert.ThrowsAsync<EmailSendFailedException>(
            () => CreateSender().SendAsync(new EmailMessage("s", "b"), CancellationToken.None));
    }

    [Fact]
    public async Task When_ACS_does_not_answer_within_10_seconds_Then_the_send_fails()
    {
        _client.Behaviour = ct => Task.Delay(Timeout.Infinite, ct);

        var send = CreateSender().SendAsync(new EmailMessage("s", "b"), CancellationToken.None);
        _time.Advance(TimeSpan.FromSeconds(9.9));
        await Task.Delay(50);
        Assert.False(send.IsCompleted);

        _time.Advance(TimeSpan.FromSeconds(0.1));
        await Assert.ThrowsAsync<EmailSendFailedException>(() => send.WaitAsync(TimeSpan.FromSeconds(5)));
    }

    [Fact]
    public async Task When_the_caller_cancels_Then_the_cancellation_is_not_reported_as_an_ACS_failure()
    {
        _client.Behaviour = ct => Task.Delay(Timeout.Infinite, ct);
        using var aborted = new CancellationTokenSource();

        var send = CreateSender().SendAsync(new EmailMessage("s", "b"), aborted.Token);
        await aborted.CancelAsync();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => send.WaitAsync(TimeSpan.FromSeconds(5)));
    }
}
