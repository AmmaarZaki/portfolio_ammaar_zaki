using System.ComponentModel.DataAnnotations;

namespace Portfolio.Api.Contact;

/// <summary>The camelCase JSON body posted by the contact form (spec §3.4, §4.1).</summary>
public sealed class ContactRequest
{
    [Required, MaxLength(100)]
    public string? Name { get; init; }

    [Required, MaxLength(254), EmailAddress]
    public string? Email { get; init; }

    /// <summary>Optional: missing, null and "" all mean "not given".</summary>
    [MaxLength(100)]
    public string? Company { get; init; }

    [Required, MaxLength(2000)]
    public string? Message { get; init; }

    /// <summary>Honeypot: humans never fill it in.</summary>
    public string? Website { get; init; }
}
