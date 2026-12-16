# portfolio_ammaar_zaki

Source for [ammaarzaki.com](https://ammaarzaki.com), Ammaar Zaki's portfolio.

## What the site is

_To be written: live link and a one-paragraph summary._

## Stack and architecture

_To be written: Angular 21 (prerendered) on Azure Static Web Apps, a .NET 10 contact API on Azure Container Apps, and an architecture sketch._

## Architecture decisions

_To be written: links to each ADR in [`docs/adr/`](docs/adr/)._

## Running locally

### Web

_To be written._

### API

The contact API is a .NET 10 minimal API in `api/`. You need the .NET 10 SDK (`api/global.json` pins it).

```sh
cd api
dotnet run --project src/Portfolio.Api   # listens on http://localhost:5080
curl http://localhost:5080/health        # 200 when the app is up
```

`POST /api/contact` takes a camelCase JSON body `{ "name", "email", "company", "message", "website" }`. Name (up to 100), Email (up to 254, valid) and Message (up to 2,000) are required; Company (up to 100) is optional, and missing, `null` or `""` all mean "not given". A field that fails validation gives a 400. `website` is a honeypot: if it is filled in, the API answers 200 and sends nothing.

In `Development`, no email is sent: `FakeEmailSender` only logs `email accepted (N chars)`. Message content is never logged.

```sh
curl -i -H "Content-Type: application/json" \
  -d '{"name":"Ada","email":"ada@example.com","message":"Hello"}' \
  http://localhost:5080/api/contact       # 200, and "email accepted" in the API's console
```

Outside `Development`, the API sends a plain-text email through Azure Communication Services (ACS) from `noreply@ammaarzaki.com` (shown as "Ammaar Zaki Portfolio") and answers 200 once ACS accepts it. If ACS fails or takes more than 10 seconds, the API answers 502 with a ProblemDetails body that holds no message content. It signs in with `DefaultAzureCredential` (the Container App's managed identity in Azure); there is no connection string or key anywhere. Settings, as env vars in Azure (`Email__Endpoint`, `Email__Sender`, `Email__Recipient`):

| Setting | Meaning |
| --- | --- |
| `Email:Endpoint` | ACS resource URL, `https://<name>.communication.azure.com` |
| `Email:Sender` | Sender address; defaults to `noreply@ammaarzaki.com` (`appsettings.json`) |
| `Email:Recipient` | Where contact emails go (a secret) |
| `Email:UseAcs` | `true` sends for real in `Development` |

To send real email locally (opt-in, needs the ACS resource and your account allowed to send with it):

```sh
az login
cd api/src/Portfolio.Api
dotnet user-secrets set "Email:Endpoint" "https://<name>.communication.azure.com"
dotnet user-secrets set "Email:Recipient" "you@example.com"
dotnet run -- --Email:UseAcs=true     # or: dotnet user-secrets set "Email:UseAcs" "true"
```

The display name "Ammaar Zaki Portfolio" is not in the code: ACS takes it from the `noreply` sender username resource on the email domain (set in Bicep).

Tests and formatting:

```sh
cd api
dotnet test                                   # all tests
dotnet test --filter Category=Integration     # integration tests only (tests/Portfolio.Api.Tests/Integration/)
dotnet test --filter Category=Unit            # unit tests only (tests/Portfolio.Api.Tests/Unit/)
dotnet format --verify-no-changes             # fails if any file needs formatting
```

Logs go to the console only; there is no telemetry.

## Running the browser tests

_To be written, including `npx playwright test --ui`._

## Deploys and infrastructure

_To be written._

## Bicep primer

_To be written: params, resources, modules, `existing`, outputs and `what-if`._

## Manual checklist

_To be written: the one-off steps that are done by hand (custom domains, ACS domain verification, GHCR visibility, DNS lock, alert test, Search Console, hand accessibility checks)._

## Editor tip

_To be written: turn on format-on-save in VS Code._
