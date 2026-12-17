using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Portfolio.Api.Contact;

namespace Portfolio.Api.Tests.Integration;

[Trait("Category", "Integration")]
public class ContactTests : IClassFixture<WebApplicationFactory<Program>>
{
    private sealed class RecordingEmailSender : IEmailSender
    {
        public ConcurrentQueue<EmailMessage> Sent { get; } = new();

        public Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
        {
            Sent.Enqueue(message);
            return Task.CompletedTask;
        }
    }

    private readonly RecordingEmailSender _sender = new();
    private readonly HttpClient _client;

    public ContactTests(WebApplicationFactory<Program> factory)
    {
        _client = factory
            .WithWebHostBuilder(b => b.ConfigureTestServices(s => s.AddSingleton<IEmailSender>(_sender)))
            .CreateClient();
    }

    private Task<HttpResponseMessage> Post(object body) => _client.PostAsJsonAsync("/api/contact", body);

    [Fact]
    public async Task Given_a_valid_message_When_posted_Then_200_and_one_email_is_sent()
    {
        var response = await Post(new { name = "Ada", email = "ada@example.com", company = "", message = "Hello" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Portfolio contact: Ada", Assert.Single(_sender.Sent).Subject);
    }

    public static TheoryData<string, object> InvalidBodies => new()
    {
        { "missing name", new { email = "ada@example.com", message = "Hello" } },
        { "blank name", new { name = " ", email = "ada@example.com", message = "Hello" } },
        { "name over 100", new { name = new string('a', 101), email = "ada@example.com", message = "Hello" } },
        { "missing email", new { name = "Ada", message = "Hello" } },
        { "invalid email", new { name = "Ada", email = "not-an-email", message = "Hello" } },
        { "email domain without a dot", new { name = "Ada", email = "ada@localhost", message = "Hello" } },
        { "email with a display name", new { name = "Ada", email = "Ada <ada@example.com>", message = "Hello" } },
        { "email over 254", new { name = "Ada", email = new string('a', 250) + "@x.io", message = "Hello" } },
        { "company over 100", new { name = "Ada", email = "ada@example.com", company = new string('c', 101), message = "Hello" } },
        { "missing message", new { name = "Ada", email = "ada@example.com" } },
        { "message over 2000", new { name = "Ada", email = "ada@example.com", message = new string('m', 2001) } },
    };

    [Theory]
    [MemberData(nameof(InvalidBodies))]
    public async Task Given_an_invalid_field_When_posted_Then_400_and_no_email(string because, object body)
    {
        var response = await Post(body);

        Assert.True(response.StatusCode == HttpStatusCode.BadRequest, because);
        Assert.Empty(_sender.Sent);
    }

    [Fact]
    public async Task Given_the_honeypot_is_filled_When_posted_Then_a_quiet_200_and_no_email()
    {
        var response = await Post(new
        {
            name = "Bot",
            email = "bot@example.com",
            message = "Buy now",
            website = "http://spam.example",
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Empty(_sender.Sent);
    }

    [Fact]
    public async Task Given_fields_at_their_limits_When_posted_Then_200()
    {
        var response = await Post(new
        {
            name = new string('a', 100),
            email = new string('a', 249) + "@x.io",
            company = new string('c', 100),
            message = new string('m', 2000),
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
