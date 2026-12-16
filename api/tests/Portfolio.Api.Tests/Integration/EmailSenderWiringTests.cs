using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Portfolio.Api.Contact;

namespace Portfolio.Api.Tests.Integration;

/// <summary>Which sender the API runs with. Building an EmailClient makes no network call, so no Azure is touched.</summary>
[Trait("Category", "Integration")]
public class EmailSenderWiringTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    private IEmailSender ResolveSender(string environment, bool? useAcs = null)
    {
        var app = factory.WithWebHostBuilder(b =>
        {
            b.UseEnvironment(environment);
            b.UseSetting("Email:Endpoint", "https://acs.example.communication.azure.com");
            b.UseSetting("Email:Sender", "noreply@ammaarzaki.com");
            b.UseSetting("Email:Recipient", "owner@example.com");
            if (useAcs is not null)
                b.UseSetting("Email:UseAcs", useAcs.Value.ToString());
        });
        using var scope = app.Services.CreateScope();
        return scope.ServiceProvider.GetRequiredService<IEmailSender>();
    }

    [Fact]
    public void Outside_Development_the_API_sends_through_ACS() =>
        Assert.IsType<AcsEmailSender>(ResolveSender("Production"));

    [Fact]
    public void In_Development_the_API_uses_the_fake_sender_by_default() =>
        Assert.IsType<FakeEmailSender>(ResolveSender("Development"));

    [Fact]
    public void In_Development_real_sending_is_opt_in() =>
        Assert.IsType<AcsEmailSender>(ResolveSender("Development", useAcs: true));
}
