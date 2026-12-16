using Portfolio.Api.Contact;

namespace Portfolio.Api.Tests.Unit;

[Trait("Category", "Unit")]
public class ContactServiceTests
{
    private sealed class FakeEmailSender : IEmailSender
    {
        public List<EmailMessage> Sent { get; } = [];

        public Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
        {
            Sent.Add(message);
            return Task.CompletedTask;
        }
    }

    private readonly FakeEmailSender _sender = new();

    private Task Send(ContactRequest request) =>
        new ContactService(_sender).SendAsync(request, CancellationToken.None);

    [Fact]
    public async Task Given_the_honeypot_is_filled_When_sending_Then_no_email_is_sent()
    {
        await Send(new ContactRequest
        {
            Name = "Bot",
            Email = "bot@example.com",
            Message = "Buy now",
            Website = "http://spam.example",
        });

        Assert.Empty(_sender.Sent);
    }

    [Fact]
    public async Task Given_a_name_and_company_with_line_breaks_When_sending_Then_the_subject_is_one_line()
    {
        await Send(new ContactRequest
        {
            Name = "Ada\r\nLovelace",
            Email = "ada@example.com",
            Company = "Analytical\nEngines",
            Message = "Hi",
        });

        var email = Assert.Single(_sender.Sent);
        Assert.Equal("Portfolio contact: Ada Lovelace (Analytical Engines)", email.Subject);
    }

    [Theory]
    [InlineData("")]
    [InlineData(null)]
    public async Task Given_no_company_When_sending_Then_the_subject_has_no_brackets(string? company)
    {
        await Send(new ContactRequest { Name = "Ada", Email = "ada@example.com", Company = company, Message = "Hi" });

        var email = Assert.Single(_sender.Sent);
        Assert.Equal("Portfolio contact: Ada", email.Subject);
    }

    [Fact]
    public async Task Given_a_multi_line_message_When_sending_Then_the_body_has_the_visitors_email_and_keeps_the_line_breaks()
    {
        await Send(new ContactRequest
        {
            Name = "Ada",
            Email = "ada@example.com",
            Company = "Engines",
            Message = "Line one\nLine two",
        });

        var email = Assert.Single(_sender.Sent);
        Assert.Equal(
            "Name: Ada\nEmail: ada@example.com\nCompany: Engines\n\nLine one\nLine two",
            email.Body);
    }
}
