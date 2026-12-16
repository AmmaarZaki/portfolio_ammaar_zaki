namespace Portfolio.Api.Contact;

/// <summary>A plain-text email to the site owner. No HTML part and no Reply-To (spec §4.1).</summary>
public sealed record EmailMessage(string Subject, string Body);

public interface IEmailSender
{
    /// <exception cref="EmailSendFailedException">The email provider failed or timed out.</exception>
    Task SendAsync(EmailMessage message, CancellationToken cancellationToken);
}

/// <summary>The email could not be handed to the provider. The endpoint turns this into a 502 (spec §4.1).</summary>
public sealed class EmailSendFailedException(string reason, Exception? inner = null) : Exception(reason, inner);
