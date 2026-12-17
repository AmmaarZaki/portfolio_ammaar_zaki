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

### Web deploys (`.github/workflows/web.yml`)

The site deploys itself. On every pull request and every push to `main`, GitHub Actions runs the workflow `web`, which tests the site and then ships the exact files it tested to the Static Web App `swa-portfolio`. A merge to `main` goes to production at ammaarzaki.com. A PR goes to its own preview site. Nothing is deployed by hand.

The workflow has four jobs, named `web / changes`, `web / test`, `web / deploy` and `web / close preview`.

**Why `web / ` in every job name?** A required check is matched by its check run's name, and a check run takes its name from the job's `name:` alone, not from the workflow. A job called just `test` would clash with the API workflow's `test` (ticket 19), so each job carries the `web / ` prefix itself. When the `main` ruleset is set up (ticket 21), it must require `web / test`, spelled exactly like that.

1. **`changes`** looks at which files the PR (or push) touched, using [`dorny/paths-filter`](https://github.com/dorny/paths-filter). If nothing in `web/`, the workflow file, `.nvmrc` or `.editorconfig` changed (an API-only PR, say), the other jobs are skipped.
   **Why not just `paths:` on the trigger?** A workflow that a trigger filter skips never starts, so its checks never report. `web / test` is a required check on `main`, and a PR would wait forever for it. When a job is skipped by `if:` instead, GitHub reports it as "skipped", and a skipped required check counts as a pass.
2. **`test`** (job name and required check `web / test`) runs, in `web/`: `npm ci` → `npm run lint` (ng lint) → `npm run format:check` (prettier) → `npm test` (Vitest) → `npm run build` (the prerendered build, plus the script CSP) → `npx playwright test` (the browser tests, against `e2e/static-server.mjs` as above). These are the same commands you run locally, so a green run locally should be a green run in CI. If Playwright fails, its HTML report is uploaded as the `playwright-report` artifact: download it from the run's Summary page and open `index.html`. Finally the job uploads the build, `dist/portfolio/browser/`, as the artifact `web-dist`.
3. **`deploy`** runs only when `test` passed, and never for a PR being closed. It downloads `web-dist` and gives it to [`Azure/static-web-apps-deploy`](https://github.com/Azure/static-web-apps-deploy) with `skip_app_build: true`.
   **Why the artifact hand-off?** Jobs run on separate, fresh machines, so `deploy` can't see `test`'s files. Uploading the build as an artifact and downloading it in `deploy` means production gets the very files that passed the tests. Without `skip_app_build`, the deploy action would build the app again on Azure's side (with Oryx), and that second build was never tested.
   - A push to `main` deploys to **production**.
   - A PR deploys to a **preview environment**: a separate copy of the site at its own address, `https://<name>-<PR number>.<region>.azurestaticapps.net`, so you can click through the change before merging. Each push to the PR updates the same preview, and the deploy action comments its address on the PR (that's why the job has `pull-requests: write`). The address is also in the run's Summary.
4. **`close-preview`** runs when a PR is closed or merged and deletes its preview. The Free plan allows 3 previews at a time, so they must not pile up. (If a PR changes `web/` and later reverts every `web/` change before closing, this job skips and the preview stays: delete it in the portal under Static Web Apps > `swa-portfolio` > Environments.)

**PRs from forks get no preview.** GitHub doesn't give secrets to workflows run for a fork's PR, because anyone can open one and the code in it could print the secret. Without the token, a deploy would fail, so `deploy` and `close-preview` only run when the PR's branch is in this repo (the `changes` job works this out once, as its `can-deploy` output). The fork's PR is still tested.

**Pinned actions.** Each `uses:` names a full commit SHA, with the version as a comment (`actions/checkout@3d3c42e… # v7.0.1`). A tag like `v7` can be moved to different code later; a SHA can't. To update one, look up the new release's commit SHA and change both the SHA and the comment (Dependabot can do this once it's set up).

**A new push cancels the old run** of the same PR (`concurrency`). Runs on `main` are never cancelled, so a production deploy always finishes.

#### The deployment token (the repo's only secret)

The deploy action signs in to the Static Web App with its deployment token, stored as the repository secret **`AZURE_STATIC_WEB_APPS_API_TOKEN`**. It's the only secret in the repo. The API's workflow (ticket 19) signs in with OIDC and needs none. Anyone with the token can replace the site, so it never goes in a file. The Bicep template leaves out `repositoryUrl`, so Azure never adds it to GitHub for you. To add it, once, after the first infra deploy:

1. Get the token, either in the portal at Static Web Apps > `swa-portfolio` > Overview > **Manage deployment token** > Copy, or from the CLI:
   ```sh
   az staticwebapp secrets list --name swa-portfolio --resource-group rg-portfolio --query "properties.apiKey" -o tsv
   ```
2. In GitHub: the repo > Settings > Secrets and variables > Actions > **New repository secret**. Name: `AZURE_STATIC_WEB_APPS_API_TOKEN`; value: the token.

If the token ever leaks, reset it (Manage deployment token > **Reset token**), so the old one no longer works, then put the new one in the secret (the pen icon next to it > Update secret).

To check the workflow works, open a PR that touches `web/`: `web / test` and `web / deploy` should go green, and the PR should get a comment with a working preview address. Merge it, and the run on `main` should deploy to production.

### Infrastructure (`infra/`)

All production Azure resources are in Bicep. You deploy them by hand from your machine; CI never creates resources.

- `infra/main.bicep`: everything in `rg-portfolio` (Southeast Asia). That's the Static Web App (East Asia, because Static Web Apps isn't offered in Southeast Asia), the Container Apps environment and the API's Container App, ACS and the Email Communication Service, the send-email role, the GitHub pipeline identity, the budget and the 5xx alert.
- `infra/modules/dns.bicep`: the DNS records, written into the existing zone in `rg-portfolio-dns`.

Each resource has a `// Portal:` comment with its path in portal.azure.com.

You need the Azure CLI (`az`, which includes Bicep) and an account that can create role definitions and role assignments (Owner on the subscription). Sign in with `az login`, then pick the "Web Portfolio" subscription. If the tenant requires MFA and `az login` finds no subscriptions, sign in to the tenant directly: `az login --tenant <tenant-id>`.

`main.bicep` deploys *into* `rg-portfolio`, so the group has to exist first. Create it once, before the first deploy:

```sh
az group create --name rg-portfolio --location southeastasia
```

Some steps have to wait for DNS or a portal click, so the first setup takes three deploys. Each deploy goes in two stages: run `what-if` first, read what it would change, then run `create` with the same parameters.

```sh
# Check: what would change? Nothing is touched.
az deployment group what-if --resource-group rg-portfolio --template-file infra/main.bicep
# Do it. The CLI asks for recipientEmail (secure, never stored in the repo)
# and for apiImage, unless you pass them with --parameters.
az deployment group create  --resource-group rg-portfolio --template-file infra/main.bicep
```

1. **First deploy**: `--parameters apiImage=mcr.microsoft.com/dotnet/samples:aspnetapp`. It creates every resource and the DNS records. The API runs that public placeholder image (it must be exactly this string: `main.bicep` leaves the liveness probe off only for it), and `www` is bound to the Static Web App. `apiImage` has no default, so a later deploy can never quietly put the placeholder back.
2. **In the portal**:
   - Verify the email domain: Email Communication Services > `ecs-portfolio` > Provision domains > `ammaarzaki.com`. Its records are already in DNS, so verify Domain, then SPF and DKIM.
   - Bind the apex: Static Web Apps > `swa-portfolio` > Custom domains > Add > "Custom domain on Azure DNS" > `ammaarzaki.com`, and set it as the default domain so `www` redirects to it.
   - **Then copy the apex token**, straight away. The portal adds a TXT value to `@` to prove you own the apex. Bicep owns the whole `@` TXT record set, so the next deploy that doesn't pass that value deletes it, and the Static Web App can lose the apex. Find it in DNS zones > `ammaarzaki.com` > Recordsets > `@` (TXT): it's the value that isn't `ms-domain-verification=...` (ACS), `v=spf1 ...` (SPF) or `google-site-verification=...`. Pass it on every later deploy as `staticWebAppApexToken=<token>`. If the portal put no TXT at `@`, there's nothing to copy.
3. **Second deploy**: `--parameters apiImage=mcr.microsoft.com/dotnet/samples:aspnetapp linkEmailDomain=true apiDomainStage=hostname`. This links the verified domain to ACS and adds `api.ammaarzaki.com` to the Container App, with no certificate yet.
4. **Third deploy**: `--parameters apiImage=mcr.microsoft.com/dotnet/samples:aspnetapp linkEmailDomain=true apiDomainStage=bound`. This issues the free managed certificate and binds it. Issuing can take several minutes.
5. **After CI's first push** (ticket 19), before anything else: deploy again with `linkEmailDomain=true apiDomainStage=bound apiImage=ghcr.io/ammaarzaki/portfolio-api:<sha>`, the image CI just put on the app (look it up with the command below). Any image other than the placeholder turns on the `/health` liveness probe, so this is the deploy that adds it; until then the API runs without one. Afterwards check it's there: `az containerapp show -g rg-portfolio -n ca-portfolio-api --query "properties.template.containers[0].probes"`.
   CI's `az containerapp update --image` changes only the image. It makes a new revision from the latest one, so the probe should carry over, but Learn doesn't say so outright: run the same check once after the next CI deploy.

**From then on**, every deploy passes the settings so far, or it undoes them: `linkEmailDomain=true apiDomainStage=bound apiImage=<running image>`, plus `searchConsoleVerification=...` and `staticWebAppApexToken=...` if you have them. Before each `create`, check that what-if doesn't remove a value from the `@` TXT record set. To find the running image:

```sh
az containerapp show -g rg-portfolio -n ca-portfolio-api --query "properties.template.containers[0].image" -o tsv
```

Why three deploys:

- Container Apps only accepts `api.ammaarzaki.com` once the `api` CNAME and `asuid.api` TXT exist. Those records need the app's generated hostname, so they can't come first.
- The managed certificate is only issued for a hostname that's already on the app.
- ACS only links a domain once it's verified.

Each step is a parameter, so the same file describes every stage.

The deploy prints outputs (`az deployment group show -g rg-portfolio -n main --query properties.outputs`). `pipelineClientId`, `tenantId` and `subscriptionId` are the GitHub variables for OIDC (ticket 19), and `containerAppName` is the app CI updates. None of them is a secret.

The DNS zone has a delete lock. Creating and changing record sets still works; deleting one needs the lock removed first, then put back.

## Bicep primer

Bicep is a language for describing Azure resources. You write down the end state you want, and Azure Resource Manager (ARM) works out what to create or change to reach it. Deploying the same file twice changes nothing the second time. Bicep compiles to an ARM JSON template; `az bicep build --file infra/main.bicep` shows the JSON and reports errors without deploying anything.

**Parameters (`param`)** are the file's inputs. Each one has a type, usually a default, and optional decorators:

```bicep
@description('Shown by tools and the portal.')
@allowed(['none', 'hostname', 'bound'])   // any other value is refused before deploying
param apiDomainStage string = 'none'

@secure()                                  // never logged or shown in the deployment history
param recipientEmail string                // no default, so the CLI asks for it
```

Set a parameter at deploy time with `--parameters name=value`. Inside the file, `var` names a value you work out from parameters (`var apiHostName = 'api.${domainName}'`).

**Resources (`resource`)** are the Azure things. The line reads: symbolic name, then `'<type>@<API version>'`.

```bicep
resource containerApp 'Microsoft.App/containerApps@2026-07-01' = {
  name: 'ca-portfolio-api'       // the real name in Azure
  location: location
  properties: { ... }            // the settings, as the API version defines them
}
```

The symbolic name (`containerApp`) exists only inside the file. Use it to read values from the resource, such as `containerApp.id` or `containerApp.properties.configuration.ingress.fqdn`. Doing so also tells Bicep to create that resource first. A few kinds of resource need a little more:

- A **child** resource, such as a sender address on an email domain, names its parent with `parent: emailDomain`.
- An **extension** resource, such as a role assignment, attaches to another resource with `scope: communicationService`.
- A **conditional** resource, `resource x '...' = if (condition) { ... }`, only exists when the condition is true. The managed certificate is one.

**Modules (`module`)** call another Bicep file, a little like a function: you pass it `params` and read its `outputs`. The DNS records are a module because a deploy targets one resource group, and the zone lives in another. `scope: resourceGroup('rg-portfolio-dns')` runs the module there:

```bicep
module dns 'modules/dns.bicep' = {
  name: 'dns-records'                           // the name of the nested deployment
  scope: resourceGroup(dnsResourceGroupName)
  params: { zoneName: domainName, apiTarget: containerApp.properties.configuration.ingress.fqdn, ... }
}
```

**`existing`** declares something that is already there, so Bicep reads it instead of creating it. It won't change it, and it won't delete it. The DNS zone was made by hand, has a delete lock, and isn't owned by this deploy, so the module uses:

```bicep
resource zone 'Microsoft.Network/dnsZones@2018-05-01' existing = {
  name: zoneName
}
```

Records then hang off it with `parent: zone`.

**Outputs (`output`)** are values printed after the deploy and kept in its history, such as the pipeline identity's client ID. Never output a secret: outputs are stored in plain text.

**`what-if`** is a dry run. `az deployment group what-if` compares the file with what's in Azure and lists each resource as Create (+), Modify (~), Delete (-), NoChange or Ignore, with the property changes. Nothing is touched. Read it before every `create`: an unexpected Modify or Delete means the parameters are wrong, or someone changed something in the portal. The default mode is incremental, so resources in the group that aren't in the file are left alone. Some properties show as changes every time even when nothing will happen (often read-only values); that noise is normal.

## Manual checklist

_To be written: the one-off steps that are done by hand (custom domains, ACS domain verification, GHCR visibility, DNS lock, alert test, Search Console, hand accessibility checks)._

## Editor tip

_To be written: turn on format-on-save in VS Code._
