namespace Portfolio.Api.Contact;

/// <summary>Development sender: sends nothing and never logs message content, only its size (spec §4.5).</summary>
public sealed class FakeEmailSender(ILogger<FakeEmailSender> logger) : IEmailSender
{
    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        logger.LogInformation("email accepted ({Chars} chars)", message.Subject.Length + message.Body.Length);
        return Task.CompletedTask;
    }
}
