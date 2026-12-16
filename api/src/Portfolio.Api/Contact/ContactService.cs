using System.Text.RegularExpressions;

namespace Portfolio.Api.Contact;

public sealed partial class ContactService(IEmailSender sender) : IContactService
{
    public Task SendAsync(ContactRequest request, CancellationToken cancellationToken)
    {
        // Honeypot filled: a bot. Pretend success, send nothing.
        if (!string.IsNullOrEmpty(request.Website))
            return Task.CompletedTask;

        var name = OneLine(request.Name);
        var company = OneLine(request.Company);
        var subject = company.Length == 0
            ? $"Portfolio contact: {name}"
            : $"Portfolio contact: {name} ({company})";

        // Plain text; the visitor's email is here because there is no Reply-To. The message keeps its line breaks.
        var body = $"Name: {name}\nEmail: {request.Email}\n"
            + (company.Length == 0 ? "" : $"Company: {company}\n")
            + $"\n{request.Message}";

        return sender.SendAsync(new EmailMessage(subject, body), cancellationToken);
    }

    // Line breaks in Name and Company become spaces so the subject stays one line (spec §4.1).
    private static string OneLine(string? value) => LineBreaks().Replace(value ?? "", " ").Trim();

    [GeneratedRegex(@"\r\n|\r|\n")]
    private static partial Regex LineBreaks();
}
