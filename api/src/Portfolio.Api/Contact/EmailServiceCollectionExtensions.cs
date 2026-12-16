using Azure.Communication.Email;
using Azure.Identity;
using Microsoft.Extensions.Options;

namespace Portfolio.Api.Contact;

public static class EmailServiceCollectionExtensions
{
    /// <summary>
    /// ACS outside Development; the fake sender in Development unless Email:UseAcs=true (spec §4.4, §4.5).
    /// </summary>
    public static IServiceCollection AddEmailSender(
        this IServiceCollection services, IConfiguration configuration, IHostEnvironment environment)
    {
        var section = configuration.GetSection(EmailOptions.Section);
        services.Configure<EmailOptions>(section);

        if (environment.IsDevelopment() && !section.GetValue<bool>(nameof(EmailOptions.UseAcs)))
        {
            services.AddSingleton<IEmailSender, FakeEmailSender>();
            return services;
        }

        services.AddSingleton(TimeProvider.System);
        // Managed identity in Azure, `az login` locally. No connection string or key.
        services.AddSingleton(sp =>
        {
            var endpoint = sp.GetRequiredService<IOptions<EmailOptions>>().Value.Endpoint;
            if (!Uri.TryCreate(endpoint, UriKind.Absolute, out var uri))
                throw new InvalidOperationException("Email:Endpoint must be the ACS resource URL.");
            return new EmailClient(uri, new DefaultAzureCredential());
        });
        services.AddSingleton<IEmailSender, AcsEmailSender>();
        return services;
    }
}
