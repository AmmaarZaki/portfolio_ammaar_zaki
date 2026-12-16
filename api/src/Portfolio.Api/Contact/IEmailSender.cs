namespace Portfolio.Api.Contact;

/// <summary>A plain-text email to the site owner. No HTML part and no Reply-To (spec §4.1).</summary>
public sealed record EmailMessage(string Subject, string Body);

public interface IEmailSender
{
    Task SendAsync(EmailMessage message, CancellationToken cancellationToken);
}
