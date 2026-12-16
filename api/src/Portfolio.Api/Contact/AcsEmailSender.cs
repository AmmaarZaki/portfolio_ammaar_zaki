using Azure;
using Azure.Communication.Email;
using Azure.Identity;
using Microsoft.Extensions.Options;
using AcsMessage = Azure.Communication.Email.EmailMessage;

namespace Portfolio.Api.Contact;

/// <summary>Sends the contact email through Azure Communication Services (spec §4.1, §4.4).</summary>
public sealed class AcsEmailSender(
    EmailClient client,
    IOptions<EmailOptions> options,
    TimeProvider timeProvider,
    ILogger<AcsEmailSender> logger) : IEmailSender
{
    public static readonly TimeSpan Timeout = TimeSpan.FromSeconds(10);

    public async Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        var settings = options.Value;
        // Plain text only: no HTML part, no Reply-To.
        var email = new AcsMessage(
            settings.Sender,
            settings.Recipient,
            new EmailContent(message.Subject) { PlainText = message.Body });

        using var timeout = new CancellationTokenSource(Timeout, timeProvider);
        using var linked = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, timeout.Token);
        try
        {
            await client.SendAsync(WaitUntil.Started, email, linked.Token);
        }
        catch (OperationCanceledException ex) when (timeout.IsCancellationRequested && !cancellationToken.IsCancellationRequested)
        {
            logger.LogError("ACS did not accept the email within {Seconds} s", Timeout.TotalSeconds);
            throw new EmailSendFailedException("ACS timed out.", ex);
        }
        catch (RequestFailedException ex)
        {
            // Status and error code only: never the message content.
            logger.LogError("ACS rejected the email: {Status} {ErrorCode}", ex.Status, ex.ErrorCode);
            throw new EmailSendFailedException("ACS rejected the email.", ex);
        }
        catch (AuthenticationFailedException ex)
        {
            logger.LogError("Could not get a token for ACS: {Error}", ex.GetType().Name);
            throw new EmailSendFailedException("Could not authenticate to ACS.", ex);
        }
    }
}
