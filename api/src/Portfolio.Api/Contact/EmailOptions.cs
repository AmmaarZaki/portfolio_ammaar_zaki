namespace Portfolio.Api.Contact;

/// <summary>
/// The "Email" configuration section. In Azure these come from env vars set by Bicep
/// (Email__Endpoint, Email__Sender, Email__Recipient); locally from user-secrets (spec §4.4, §4.5).
/// No connection string or key: the sender signs in with DefaultAzureCredential.
/// </summary>
public sealed class EmailOptions
{
    public const string Section = "Email";

    /// <summary>ACS resource endpoint, e.g. https://&lt;name&gt;.communication.azure.com.</summary>
    public string Endpoint { get; set; } = "";

    /// <summary>Sender address on the verified domain. The display name "Ammaar Zaki Portfolio" belongs to the ACS sender username resource.</summary>
    public string Sender { get; set; } = "";

    /// <summary>Where contact emails go (a secret).</summary>
    public string Recipient { get; set; } = "";

    /// <summary>In Development, send through ACS instead of the fake sender.</summary>
    public bool UseAcs { get; set; }
}
