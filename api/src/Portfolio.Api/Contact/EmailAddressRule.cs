using System.ComponentModel.DataAnnotations;
using System.Net.Mail;

namespace Portfolio.Api.Contact;

/// <summary>
/// "Valid" for the contact form's Email (spec §4.1): a bare address that <see cref="MailAddress"/>
/// parses back to exactly itself (no display name, spaces or line breaks) and whose domain has a dot.
/// Stricter than <see cref="EmailAddressAttribute"/>, which only checks for one "@".
/// </summary>
public static class EmailAddressRule
{
    public static bool IsValid(string email) =>
        MailAddress.TryCreate(email, out var parsed)
        && parsed.Address == email
        && parsed.DisplayName.Length == 0
        && HasDottedDomain(parsed.Host);

    private static bool HasDottedDomain(string host)
    {
        var dot = host.IndexOf('.');
        return dot > 0 && !host.EndsWith('.');
    }
}

/// <summary>Validates a string with <see cref="EmailAddressRule"/>; null is left to [Required].</summary>
[AttributeUsage(AttributeTargets.Property | AttributeTargets.Field | AttributeTargets.Parameter)]
public sealed class ValidEmailAttribute : ValidationAttribute
{
    public ValidEmailAttribute()
        : base("The {0} field is not a valid email address.") { }

    public override bool IsValid(object? value) =>
        value is null || (value is string email && EmailAddressRule.IsValid(email));
}
