using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Portfolio.Api.Contact;

namespace Portfolio.Api.Tests.Integration;

[Trait("Category", "Integration")]
public class ContactSendFailureTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    private sealed class FailingEmailSender : IEmailSender
    {
        public Task SendAsync(EmailMessage message, CancellationToken cancellationToken) =>
            throw new EmailSendFailedException("ACS rejected the email.");
    }

    [Fact]
    public async Task Given_the_email_provider_fails_When_posted_Then_502_problem_details_without_the_message()
    {
        var client = factory
            .WithWebHostBuilder(b => b.ConfigureTestServices(s => s.AddSingleton<IEmailSender, FailingEmailSender>()))
            .CreateClient();

        var response = await client.PostAsJsonAsync("/api/contact", new
        {
            name = "Ada Lovelace",
            email = "ada@example.com",
            company = "Analytical Engines",
            message = "A very private message",
        });

        Assert.Equal(HttpStatusCode.BadGateway, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var body = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("Ada", body);
        Assert.DoesNotContain("ada@example.com", body);
        Assert.DoesNotContain("Analytical", body);
        Assert.DoesNotContain("private message", body);
        Assert.DoesNotContain("ACS rejected", body);
    }
}
