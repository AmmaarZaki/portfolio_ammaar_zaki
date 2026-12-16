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
