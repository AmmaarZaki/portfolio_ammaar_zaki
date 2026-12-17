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

```sh
cd web
npm ci
npm start          # ng serve on http://localhost:4200
```

The contact form posts to `/api/contact` on the same origin in development; `web/proxy.conf.json` forwards `/api` to the API on `http://localhost:5080`, so run the API too (below) to try the form. Production builds post to `https://api.ammaarzaki.com` (`web/src/environments/`).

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

### API in Docker

`api/Dockerfile` is the image Azure Container Apps runs: a multi-stage build on `mcr.microsoft.com/dotnet/sdk:10.0` that ships only the published output on `mcr.microsoft.com/dotnet/aspnet:10.0-noble-chiseled` (no shell, non-root user `app`, port 8080). The image holds no secrets; `api/.dockerignore` keeps build output, tests and local secret files out of the build context. Needs Docker Desktop (WSL 2 backend on Windows). From the repo root:

```sh
docker build -t portfolio-api api                # build context is api/
docker run --rm -p 8080:8080 portfolio-api       # Ctrl+C to stop
curl -i http://localhost:8080/health             # 200 Healthy (curl.exe in Windows PowerShell)
```

The image builds with whatever SDK the `sdk:10.0` tag ships, not the `api/global.json` pin (`10.0.404`): Microsoft's SDK images carry the `1xx` feature band, which `rollForward: latestFeature` can't roll down to, so the Dockerfile leaves `global.json` out.

The container runs as `Production` with no email settings, so only `/health` is useful locally; in Azure, Bicep supplies `Email__*` as env vars.

## Running the browser tests

The Playwright tests in `web/e2e/` run in Chromium against the prerendered build. That build is served the way Azure Static Web Apps will serve it, using the real `web/public/staticwebapp.config.json`: security headers, cache rules, the 404 page with status 404, and `trailingSlash: "never"`.

```sh
cd web
npx playwright install chromium   # once, downloads the browser
npm run build                     # prerendered build in dist/portfolio/browser
npx playwright test               # all browser tests (or: npm run test:e2e)
npx playwright test --ui          # the interactive runner: pick tests, watch them, step through
npx playwright show-report        # the HTML report after a failed CI-style run
```

What runs:

- `e2e/hosting.spec.ts`: response headers, caching, and the script CSP.
- `e2e/not-found.spec.ts`: the 404 page and the trailing-slash redirect.
- `e2e/link-previews.spec.ts`: description, Open Graph and Twitter tags and the canonical link in the prerendered HTML, robots.txt, the sitemap and the icons.
- `e2e/case-studies.spec.ts`: prerendered Case Study pages, opening one from its card, Next wrapping round, and the wide and narrow diagrams.
- `e2e/back-navigation.spec.ts`: the top and bottom Back links, and home coming back at the same scroll position with the card focused.
- `e2e/dock.spec.ts`: the dock by mouse, keyboard and touch, the scroll spy, and links from a Case Study.
- `e2e/contact-form.spec.ts`: the contact form's confirmation and error states (API mocked), and axe on its error messages in both themes.
- `e2e/accessibility.spec.ts`: axe (`@axe-core/playwright`) on home, one Case Study and 404 in both themes, with the dock open and closed (404 has no dock). Any violation fails.
- Every test fails if the browser console reports a Content Security Policy violation (`e2e/fixtures.ts`). Import `test` and `expect` from `./fixtures`, not from `@playwright/test`.

**Why not `swa start`?** The spec planned to serve the build with the Static Web Apps CLI emulator. Its v2.1.0 release doesn't follow the config: it applies the 404 rewrite to the first request only and shows its own 404 page after that, and it gets `trailingSlash: "never"` backwards (it redirects `/404` to `/404/`). Following the spec's fallback, `e2e/static-server.mjs` is a small Node server that reads the same `staticwebapp.config.json` and applies its `globalHeaders`, route headers, 404 override and trailing-slash rule. Playwright starts it on port 4280. To try the emulator again later: `npx @azure/static-web-apps-cli start dist/portfolio/browser`.

**Script CSP.** The `Content-Security-Policy` response header deliberately has no `script-src`. Each page gets one from a `<meta>` CSP instead: `script-src 'self'` plus a SHA-256 hash for each inline script (hydration's event replay). Angular's `security.autoCsp` was meant to write this, but Angular 21 refuses it alongside prerendering ("Cannot set both SSR and auto-CSP at the same time"). So `scripts/add-script-csp.mjs` adds the meta after the build, as the `postbuild` npm script. Use `npm run build`, not `ng build` on its own.

## Preview image, favicon and headshot

The link-preview image (`web/public/og-image.png`, 1200×630) is a screenshot of `tools/og-image/og-image.html`, which uses the headshot `web/public/profile.jpg`. The favicon is `web/public/favicon.svg`; `favicon.png` (32 px) and `apple-touch-icon.png` (180 px) are drawn from it. All three PNGs are committed, so the build doesn't need a browser.

**To swap the headshot**, replace `web/public/profile.jpg` (square, 400 px or more) and re-run the script, then commit the new PNGs. Do the same after changing the favicon or the image's wording:

```sh
cd web && npm ci && npx playwright install chromium   # once
cd .. && node tools/og-image/render.mjs
```

Link-preview sites cache images, so an existing share may show the old one for a while.

## Deploys and infrastructure

_To be written._

## Bicep primer

_To be written: params, resources, modules, `existing`, outputs and `what-if`._

## Manual checklist

_To be written: the one-off steps that are done by hand (custom domains, ACS domain verification, GHCR visibility, DNS lock, alert test, Search Console, hand accessibility checks)._

## Editor tip

_To be written: turn on format-on-save in VS Code._
