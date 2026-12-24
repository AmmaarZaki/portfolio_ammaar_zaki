# Domain registered at Porkbun, DNS hosted in Azure DNS

`ammaarzaki.com` is registered at Porkbun. Its nameservers point to an Azure DNS zone in `rg-ammaarzaki-dns`, in the same "Web Portfolio" subscription as the apps. DNS records live next to the Static Web App, Container App and ACS Email, and the Static Web App's "Custom domain on Azure DNS" creates the apex ALIAS and validation records automatically. The cost is a second account (Porkbun) for registration and renewal. DNS costs about US$0.50 a month on top of about US$11 a year for the domain.

## Considered Options

- **Azure App Service Domain**: the first choice, because it puts registration in Azure as well. Azure refused the purchase (`SubscriptionExceededMaxDomainLimit`): a new subscription without billing history isn't allowed to buy domains. Its auto-renew also defaults to off for non-enterprise customers.
- **Cloudflare Registrar + Cloudflare DNS**: cheapest (about US$10.50 a year), but a domain registered with Cloudflare must use Cloudflare DNS, which loses the automatic Azure record setup.
- **Namecheap**: similar first-year price, but renewals rise to about US$16.
