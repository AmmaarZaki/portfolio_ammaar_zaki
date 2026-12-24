# portfolio_ammaar_zaki

Source for [ammaarzaki.com](https://ammaarzaki.com), Ammaar Zaki's portfolio.

## What the site is

Live at **[https://ammaarzaki.com](https://ammaarzaki.com)**.

It's the portfolio of Ammaar Zaki, a software engineer who builds enterprise web applications in .NET and Angular. One home page has an intro, About, Experience, Projects, Skills, Education and a contact form, with links to LinkedIn and GitHub. Each Case Study gets its own page: a written account of work he helped deliver with his teams. Case Studies are anonymised, so no Client or sector is named (see [ADR 0003](docs/adr/0003-case-studies-are-anonymised.md)). Every Project has a Project Page too, at `/projects/<slug>`: why it was built, how it works and how it is hosted, with a link to its repo and, where there is one, its Live Demo. This site's own, at `/projects/portfolio`, explains how the site is built and hosted. There are no analytics, no cookies and no storage of any kind.

## Stack and architecture

- **Web**: Angular 21, prerendered to static HTML at build time, on Azure Static Web Apps (Free). All the copy lives in the app (`web/src/app/content/`); there is no content API and no database.
- **API**: a .NET 10 minimal API in `api/`, for the contact form only. It runs in Docker on Azure Container Apps (consumption, Southeast Asia, 0 to 1 replicas) and sends each message by email through Azure Communication Services (ACS) Email. It stores nothing.
- **Domains**: `https://ammaarzaki.com` is the canonical address; `www` redirects to it; the API is `https://api.ammaarzaki.com`. The domain is registered at Porkbun and its DNS is in Azure DNS.
- **Delivery**: GitHub Actions tests both halves on every PR and deploys them on every push to `main`. Azure resources are in Bicep (`infra/`), deployed by hand.
- **Cost**: about US$5 a month, plus about US$11 a year for the domain.

```
Browser ──HTML──▶ Static Web App (ammaarzaki.com)
   │
   └─POST /api/contact──▶ Container App (api.ammaarzaki.com) ──managed identity──▶ ACS Email ──▶ Ammaar's inbox

GitHub Actions ──web build──▶ Static Web App
               ──image──▶ GHCR ──pulled by──▶ Container App
```

**Why two Azure services, not one?** Both stay on free allowances: Static Web Apps (Free) serves the static files, and the API is a container that scales to zero when nobody is using it. The API stays plain ASP.NET Core in Docker rather than Azure Functions. The price is two deploys, a cross-origin call from the site to the API, and a few seconds' cold start on the first message after a quiet spell ([ADR 0002](docs/adr/0002-static-web-apps-plus-container-apps.md)).

## Architecture decisions

The ADRs in [`docs/adr/`](docs/adr/) record why things are the way they are:

- [0001: Angular frontend with a separate .NET 10 API](docs/adr/0001-angular-frontend-with-dotnet-api.md)
- [0002: Frontend on Static Web Apps, API on Container Apps](docs/adr/0002-static-web-apps-plus-container-apps.md)
- [0003: Case Studies are anonymised by default](docs/adr/0003-case-studies-are-anonymised.md)
- [0004: Domain registered at Porkbun, DNS hosted in Azure DNS](docs/adr/0004-porkbun-registrar-with-azure-dns.md)

The words the code and docs use (Employer, Role, Client, Case Study, Project) are defined in [`GLOSSARY.md`](GLOSSARY.md).

## Running locally

### Web

```sh
cd web
npm ci
npm start          # ng serve on http://localhost:4200
```

The contact form posts to `/api/contact` on the same origin in development; `web/proxy.conf.json` forwards `/api` to the API on `http://localhost:5080`, so run the API too (below) to try the form. Production builds post to `https://api.ammaarzaki.com` (`web/src/environments/`).

### API

The contact API is a .NET 10 minimal API in `api/`. You need a .NET 10 SDK, 10.0.100 or newer (`api/global.json`; see [Which .NET SDK](#which-net-sdk)).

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

| Setting           | Meaning                                                                   |
| ----------------- | ------------------------------------------------------------------------- |
| `Email:Endpoint`  | ACS resource URL, `https://<name>.communication.azure.com`                |
| `Email:Sender`    | Sender address; defaults to `noreply@ammaarzaki.com` (`appsettings.json`) |
| `Email:Recipient` | Where contact emails go (a secret)                                        |
| `Email:UseAcs`    | `true` sends for real in `Development`                                    |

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

The build stage copies `api/global.json` in, so the image follows the same SDK rule as CI and your machine (see [Which .NET SDK](#which-net-sdk)).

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
- `e2e/case-studies.spec.ts`: prerendered Case Study pages, opening one from its card, Previous opening the one before at the top, and the wide and narrow diagrams.
- `e2e/project-page.spec.ts`: every Project Page prerendered, opening one from its card (name or anywhere on the card), the card's GitHub button opening a new tab, the Live Demo in a page's header, the Previous/Next pager (and browser Back focusing the pager link), Back to home at the same scroll position, and the wide and narrow diagrams.
- `e2e/back-navigation.spec.ts`: Back to home in the top bar and the pager, browser Back focusing the pager link, and home coming back at the same scroll position with the card focused.
- `e2e/dock.spec.ts`: the dock by mouse, keyboard and touch, focus that arrives before the page hydrates, the scroll spy, and links from a Case Study.
- `e2e/contact-form.spec.ts`: the contact form's confirmation and error states (API mocked), and axe on its error messages in both themes.
- `e2e/accessibility.spec.ts`: axe (`@axe-core/playwright`) on home, one Case Study, two Project Pages (one with a Live Demo) and 404 in both themes, with the dock open and closed (404 has no dock). Any violation fails.
- Every test fails if the browser console reports a Content Security Policy violation (`e2e/fixtures.ts`). Import `test` and `expect` from `./fixtures`, not from `@playwright/test`.

**Why not `swa start`?** The spec planned to serve the build with the Static Web Apps CLI emulator. Its v2.1.0 release doesn't follow the config: it applies the 404 rewrite to the first request only and shows its own 404 page after that, and it gets `trailingSlash: "never"` backwards (it redirects `/404` to `/404/`). Following the spec's fallback, `e2e/static-server.mjs` is a small Node server that reads the same `staticwebapp.config.json` and applies its `globalHeaders`, route headers, 404 override and trailing-slash rule. Playwright starts it on port 4280. To try the emulator again later: `npx @azure/static-web-apps-cli start dist/portfolio/browser`.

**Script CSP.** The `Content-Security-Policy` response header deliberately has no `script-src`. Each page gets one from a `<meta>` CSP instead: `script-src 'self'` plus a SHA-256 hash for each inline script (hydration's event replay). Angular's `security.autoCsp` was meant to write this, but Angular 21 refuses it alongside prerendering ("Cannot set both SSR and auto-CSP at the same time"). So `scripts/add-script-csp.mjs` adds the meta after the build, as the `postbuild` npm script. Use `npm run build`, not `ng build` on its own.

### Lighthouse and the bundle budget

Lighthouse CI (`@lhci/cli`, config in `web/lighthouserc.json`) runs mobile Lighthouse three times each on the prerendered home page and the approval-portal Case Study, served by `e2e/static-server.mjs` on port 4281. It fails if Accessibility, Best Practices or SEO scores below 100, or if Largest Contentful Paint passes 2.5 s or Cumulative Layout Shift passes 0.05. A Performance score under 95 only warns. It uses your installed Google Chrome.

**Why these settings?** Port 4281 is its own, not Playwright's 4280: locally Playwright reuses a server already on its port, and Lighthouse starting and stopping its own on a separate port means neither tool can pick up or shut down the other's. Mobile only, because a throttled phone on a slow network is the hardest case; a page that passes there passes on desktop. Each page runs three times with `"aggregationMethod": "pessimistic"`, so every run must meet the thresholds: one lucky run can't hide a slow one. Performance only warns because its score blends timings that swing with the CI machine's CPU load, so a hard limit would fail at random; LCP and CLS are what a visitor actually sees, and they stay steady on a prerendered page, so those fail. It uses the Chrome already installed (GitHub's runners come with it) rather than downloading another browser.

```sh
cd web
npm run build              # first, as for Playwright
npm run test:lighthouse    # lhci autorun: collect, assert, then write reports
```

The HTML reports land in `web/.lighthouseci/reports/` (gitignored); open one in a browser to see why a score dropped. In CI they're uploaded as the `lighthouse-reports` artifact on every run.

The bundle budget is part of the build itself: `budgets` in `web/angular.json` makes `npm run build` warn when the initial bundle passes 300 kB and fail past 320 kB (raw size, as printed in the build's "Initial total" line).

## Favicon and headshot

Link previews have no image. Pages set a title and description but no `og:image`, and the only icon is the SVG favicon, `web/public/favicon.svg`. There's no `apple-touch-icon` or PNG favicon on purpose: WhatsApp uses those as the preview thumbnail when a page has no `og:image`.

**To swap the headshot** shown on the site, replace `web/public/profile.jpg` (square, 400 px or more). **To change the favicon**, edit `favicon.svg`; nothing needs regenerating.

Chat apps keep their own copy of a link's preview, so a link shared before a change may show the old preview for a while.

## Updating the Public CV

The hero's **CV** button opens `web/public/Ammaar_Zaki_CV.pdf` in a new tab. It is the **Public CV** (see `GLOSSARY.md`): it must never contain a phone number or email. Its source is `cv/Ammaar_Zaki_CV_Public.docx`, which stays out of git (`cv/` is ignored); only the exported PDF is committed.

**To update it**, edit and save the .docx, close it in Word, then run (Windows, needs Word):

```powershell
./tools/cv/export-public-cv.ps1
```

Open the PDF to check it, then commit it. The PDF is served with `Cache-Control: no-cache`, so visitors get the new version straight away.

## Deploys and infrastructure

### Web deploys (`.github/workflows/web.yml`)

The site deploys itself. On every pull request and every push to `main`, GitHub Actions runs the workflow `web`, which tests the site and then ships the exact files it tested to the Static Web App `swa-portfolio`. A merge to `main` goes to production at ammaarzaki.com. A PR goes to its own preview site. Nothing is deployed by hand.

The workflow has four jobs, named `web / changes`, `web / test`, `web / deploy` and `web / close preview`.

**Why `web / ` in every job name?** A required check is matched by its check run's name, and a check run takes its name from the job's `name:` alone, not from the workflow. A job called just `test` would clash with the API workflow's `test` (ticket 19), so each job carries the `web / ` prefix itself. When the `main` ruleset is set up (ticket 21), it must require `web / test`, spelled exactly like that.

1. **`changes`** looks at which files the PR (or push) touched, using [`dorny/paths-filter`](https://github.com/dorny/paths-filter). If nothing in `web/`, the workflow file, `.nvmrc` or `.editorconfig` changed (an API-only PR, say), the other jobs are skipped.
   **Why not just `paths:` on the trigger?** A workflow that a trigger filter skips never starts, so its checks never report. `web / test` is a required check on `main`, and a PR would wait forever for it. When a job is skipped by `if:` instead, GitHub reports it as "skipped", and a skipped required check counts as a pass.
2. **`test`** (job name and required check `web / test`) runs, in `web/`: `npm ci` → `npm run lint` (ng lint) → `npm run format:check` (prettier) → `npm test` (Vitest) → `npm run build` (the prerendered build, plus the script CSP; fails past the 320 kB bundle budget) → `npx playwright test` (the browser tests and axe, against `e2e/static-server.mjs` as above) → `npm run test:lighthouse` (Lighthouse CI, as above). These are the same commands you run locally, so a green run locally should be a green run in CI. If Playwright fails, its HTML report is uploaded as the `playwright-report` artifact: download it from the run's Summary page and open `index.html`. The Lighthouse reports are always uploaded, as `lighthouse-reports`. Finally the job uploads the build, `dist/portfolio/browser/`, as the artifact `web-dist`.
3. **`deploy`** runs only when `test` passed, and never for a PR being closed. It downloads `web-dist` and gives it to [`Azure/static-web-apps-deploy`](https://github.com/Azure/static-web-apps-deploy) with `skip_app_build: true`.
   **Why the artifact hand-off?** Jobs run on separate, fresh machines, so `deploy` can't see `test`'s files. Uploading the build as an artifact and downloading it in `deploy` means production gets the very files that passed the tests. Without `skip_app_build`, the deploy action would build the app again on Azure's side (with Oryx), and that second build was never tested.
   - A push to `main` deploys to **production**.
   - A PR deploys to a **preview environment**: a separate copy of the site at its own address, `https://<name>-<PR number>.<region>.azurestaticapps.net`, so you can click through the change before merging. Each push to the PR updates the same preview, and the deploy action comments its address on the PR (that's why the job has `pull-requests: write`). The address is also in the run's Summary.
4. **`close-preview`** runs when a PR is closed or merged and deletes its preview. The Free plan allows 3 previews at a time, so they must not pile up. (If a PR changes `web/` and later reverts every `web/` change before closing, this job skips and the preview stays: delete it in the portal under Static Web Apps > `swa-portfolio` > Environments.)

**PRs from forks get no preview.** GitHub doesn't give secrets to workflows run for a fork's PR, because anyone can open one and the code in it could print the secret. Without the token, a deploy would fail, so `deploy` and `close-preview` only run when the PR's branch is in this repo (the `changes` job works this out once, as its `can-deploy` output). The fork's PR is still tested. Dependabot's PRs get no preview either: their branches are in this repo, but GitHub withholds secrets from any run Dependabot triggers, so `can-deploy` leaves them out too (see [Dependency updates](#dependency-updates-githubdependabotyml)).

**Pinned actions.** Each `uses:` names a full commit SHA, with the version as a comment (`actions/checkout@3d3c42e… # v7.0.1`). A tag like `v7` can be moved to different code later; a SHA can't. To update one, look up the new release's commit SHA and change both the SHA and the comment (Dependabot does this every week; see [Dependency updates](#dependency-updates-githubdependabotyml)).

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

### API deploys (`.github/workflows/api.yml`)

The API deploys itself too. On every pull request and every push to `main`, GitHub Actions runs the workflow `api`, which tests the API. A push to `main` then builds the Docker image, pushes it to GitHub's container registry (GHCR), and moves the Container App `ca-portfolio-api` onto it. PRs are only tested: there is no API preview.

The workflow has three jobs, named `api / changes`, `api / test` and `api / deploy`, with the `api / ` prefix for the same reason as `web / ` above. The `main` ruleset (ticket 21) must require `api / test`, spelled exactly like that.

1. **`changes`** works like the web one: if nothing in `api/`, the workflow file or `.editorconfig` (the rules `dotnet format` checks) changed, the other jobs are skipped, and a skipped required check counts as a pass.
2. **`test`** (job name and required check `api / test`) runs, in `api/`: `dotnet restore` → `dotnet format --verify-no-changes` → `dotnet test`, the same commands as locally. The SDK it used is on the run's Summary page.
3. **`deploy`** runs only on a push to `main`, after `test` passed, in the GitHub environment `production`. Step by step:
   - **Build** `api/Dockerfile` with the same command as locally (`docker build … api`).
   - **Push** it as `ghcr.io/ammaarzaki/portfolio-api:<full commit SHA>`. GHCR names must be lowercase, so the workflow lowercases the owner. It signs in to GHCR with `GITHUB_TOKEN`, the token GitHub creates for each run and throws away afterwards; `packages: write` lets it push.
     **Why no `latest` tag?** Each image is named after the commit it was built from, so you can always tell what's running, and rolling back is naming an older SHA (below).
   - **Sign in to Azure with OIDC** ([`azure/login`](https://github.com/Azure/login)), explained below.
   - **Add the `containerapp` CLI extension** (`az extension add --name containerapp --upgrade`). The `az containerapp` commands live in an extension, not in the Azure CLI itself.
     **Why add it by hand?** Otherwise the first `az containerapp` command installs it on the fly, quietly, with whatever version it finds. Adding it as its own step makes that visible in the log.
   - **`az containerapp update --image`**: Container Apps makes a new revision (a numbered version of the app) that is a copy of the current one with only the image changed, and moves the traffic to it once it's ready. The env vars, the recipient secret and the probe carry over. The revision is named `ca-portfolio-api--gh-<run id>-<attempt>`.
     **Why name the revision after the run?** A revision is only made when something in it changes. Re-running a failed deploy of the same commit (as in one-time setup step 3) sends the same image, so without a new name Azure might make no new revision and leave the failed one as the latest. The run id and attempt number are new on every run and re-run, so each one gets a fresh revision.
   - **Wait for `/health`**: it waits until the new revision is the ready one, then asks `https://api.ammaarzaki.com/health` every 10 seconds until it answers 200, for up to 5 minutes. If one `az` call fails on the way (a network blip), it just asks again. If it never answers 200, the job fails and you get an email from GitHub. The image, the revision and the URL are on the run's Summary page.
     **Why up to 5 minutes?** The app scales to zero when idle, so the first request has to start a replica (a cold start), which can take a while.
     **Why wait for the revision first?** Until the new revision is ready, the old one still answers, and its 200 would pass for the new image.

#### How the OIDC sign-in works (no Azure secret anywhere)

To change the Container App, the workflow has to sign in to Azure as someone. The old way is a service principal with a password stored as a GitHub secret: it lives forever, and anyone who reads it can use it from anywhere. OIDC (OpenID Connect) replaces the password with a short-lived, signed statement from GitHub:

1. Because the job has `id-token: write`, it can ask GitHub for an **ID token**: a small document, signed by GitHub's issuer `https://token.actions.githubusercontent.com`, that says who is asking. Its `subject` says `repo:AmmaarZaki@25860698/portfolio_ammaar_zaki@1500486203:environment:production`, and it is only valid for a few minutes. The numbers are the account's and the repo's IDs. GitHub adds them because names can change hands: if the account or repo were renamed or deleted and someone else took the name, their tokens would carry different IDs and still be refused. `gh api repos/AmmaarZaki/portfolio_ammaar_zaki/actions/oidc/customization/sub` shows the prefix GitHub sends.
2. `azure/login` sends that token to Microsoft Entra ID and asks for an Azure token for the pipeline identity `id-portfolio-github` (a user-assigned managed identity, in `main.bicep`).
3. Entra ID checks the token against the identity's **federated credential** (`github-production` in Bicep). The credential says: trust a token if GitHub's issuer signed it, its audience is `api://AzureADTokenExchange`, and its subject is exactly this repo's `production` environment, IDs included (`githubOwnerId` and `githubRepoId` in `main.bicep`). If all three match, Entra ID hands back an Azure token; otherwise it refuses. A run from a fork, another repo, or a job without `environment: production` is refused. That's why the job names the environment.
4. The Azure token can do only what the identity is allowed to do: **Container Apps Contributor on `ca-portfolio-api`**, nothing else in the subscription. It expires within the hour.

So nothing secret is stored. The workflow needs three IDs to say which identity to sign in as, but they aren't secrets: knowing them gets you nothing without a GitHub token that matches the federated credential. They live in GitHub as **variables**, not secrets, so you can read them in the settings and in the logs.

**If the sign-in fails with "No subscriptions found".** The identity's only role is on the Container App, not on the subscription or the resource group. That's normally enough for `azure/login` to see the subscription, but if Azure is still catching up on a new role assignment (it can take a few minutes) it may not be. Wait and press **Re-run failed jobs**. If it keeps failing, check in the portal that `id-portfolio-github` has Container Apps Contributor on `ca-portfolio-api` (the app > Access control (IAM) > Role assignments), and that `AZURE_SUBSCRIPTION_ID` is the subscription the app is in. Don't fix it with `allow-no-subscriptions: true`: that signs in without a subscription, and the `az containerapp` commands then fail anyway.

**If the sign-in fails with `AADSTS700213: No matching federated identity record`.** The subject in GitHub's token doesn't match the federated credential's. The error quotes the subject GitHub sent; compare it with the credential's (`az identity federated-credential list -g rg-portfolio --identity-name id-portfolio-github --query "[].subject" -o tsv`). Fix the parameters in `main.bicep` and redeploy; don't change GitHub's subject format to suit Azure.

#### One-time setup (by hand)

After the Bicep deploys above, before the first push to `main` that touches `api/`:

1. **Set the three repo variables** from the Bicep outputs. In GitHub: the repo > Settings > Secrets and variables > Actions > **Variables** tab > New repository variable, once for each:

   | Variable                | Bicep output                                                        |
   | ----------------------- | ------------------------------------------------------------------- |
   | `AZURE_CLIENT_ID`       | `pipelineClientId` (the pipeline identity, not the Container App's) |
   | `AZURE_TENANT_ID`       | `tenantId`                                                          |
   | `AZURE_SUBSCRIPTION_ID` | `subscriptionId`                                                    |

   Or from the CLI, signed in with both `az login` and `gh auth login`:

   ```sh
   outputs() { az deployment group show -g rg-portfolio -n main --query "properties.outputs.$1.value" -o tsv; }
   gh variable set AZURE_CLIENT_ID       --body "$(outputs pipelineClientId)"
   gh variable set AZURE_TENANT_ID       --body "$(outputs tenantId)"
   gh variable set AZURE_SUBSCRIPTION_ID --body "$(outputs subscriptionId)"
   ```

2. **Create the `production` environment**: Settings > Environments > New environment > `production`. No required reviewers (the spec says no approval). Under **Deployment branches and tags**, choose "Selected branches and tags" and add `main`. GitHub would create the environment by itself on the first run, but without that rule; with it, a job on any other branch can't use the environment, so it can't get a token the federated credential trusts.
3. **Make the GHCR package public after the first push.** The Container App pulls the image without credentials (no `registries` block in Bicep), and a new GHCR package starts private. So the first run on `main` pushes the image and then fails at the update or the `/health` wait, because Azure can't pull it. Then: your GitHub profile > Packages > `portfolio-api` > Package settings > Danger Zone > **Change visibility** > Public. Back on the failed run, press **Re-run failed jobs**. (The very first run can also fail earlier, at **Push the image** with `error from registry: denied`, after the layers upload: the push creates the package, but the repo's write access to it isn't in place yet. The package then exists, linked to this repo under Package settings > Manage Actions access; a re-run pushes fine.) The image holds no secrets (see "API in Docker"), so public is fine.
4. **Bicep deploy step 5** above: redeploy with the image CI just put on the app, which turns on the liveness probe.

To check it works: the re-run goes green, its Summary shows the image and revision, and `curl -i https://api.ammaarzaki.com/health` answers 200.

#### Which .NET SDK

This section is the one place the SDK rule is explained; `api.yml` and the Dockerfile only point here.

`api/global.json` asks for SDK `10.0.100` with `rollForward: latestFeature`: any .NET 10 SDK from 10.0.100 up, and `dotnet` uses the newest one installed. Your machine, CI and the image all read the same file, but only CI and the image end up on the same SDK:

- **CI**: `actions/setup-dotnet` with `global-json-file`. For `latestFeature` it doesn't install exactly 10.0.100: it reads the rule as "the newest 10.0 SDK" and installs that. The version is on the run's Summary.
- **The image**: `mcr.microsoft.com/dotnet/sdk:10.0` carries the newest 10.0 SDK too (Microsoft moves the `10.0` tag to each new release). The Dockerfile copies `global.json` into the build stage, so the image follows the rule as well. So CI tests on the SDK the image compiles with.
- **Locally**, whatever 10.0 SDK you have installed, which may be older than CI's. That's fine for day-to-day work: the rule only guarantees a .NET 10 SDK. `dotnet --version` (run in `api/`) tells you which one you're on.

**Why not pin one exact version?** It used to be pinned (`10.0.404`), and it clashed with the image: `latestFeature` only rolls forward, so an image with an older feature band couldn't use the file at all, and the Dockerfile had to leave it out.

If CI and the image ever do drift apart (say, the image tag lags a new SDK release by a day), compare the SDK on the run's Summary with `docker run --rm mcr.microsoft.com/dotnet/sdk:10.0 dotnet --version`. If it matters, pin both to the same exact version: the image tag (`sdk:10.0.<patch>`) and `global.json` (that version with `rollForward: latestPatch`).

#### Rollback: redeploy an older SHA

Every image CI has pushed stays in GHCR under its commit SHA, so rolling back is pointing the app at an older one. Find it, either among the app's revisions:

```sh
az containerapp revision list -g rg-portfolio -n ca-portfolio-api \
  --query "[].{revision:name, created:properties.createdTime, image:properties.template.containers[0].image}" -o table
```

or as the full SHA of a good commit on `main` (`git log --format="%H %s" main`). Then:

```sh
az containerapp update -g rg-portfolio -n ca-portfolio-api \
  --image ghcr.io/ammaarzaki/portfolio-api:<older full sha>
curl -i https://api.ammaarzaki.com/health      # 200 once the old image is up
```

That's a quick fix, not the end: the next push to `main` that touches `api/` deploys `main` again. Revert the bad commit with a PR so `main` matches what's running. The next Bicep deploy must pass the image that's running (see "From then on" above).

### Dependency updates (`.github/dependabot.yml`)

[Dependabot](https://docs.github.com/en/code-security/dependabot/dependabot-version-updates) is a bot built into GitHub that keeps dependencies up to date. On a schedule it reads the repo's manifests (`package.json`, the `.csproj` files, the workflows' `uses:` lines, the Dockerfile's `FROM` lines), asks each registry (npm, NuGet, GitHub, the container registry) whether there's a newer version, and if so opens a PR that bumps it, with the release notes in the PR description. The PR then runs `web / test` and `api / test` like any other, so a bump that breaks something shows up red. Nothing merges by itself: you read the PR and squash-merge it, or close it.

`dependabot.yml` has one entry per **ecosystem** (Dependabot's word for a kind of package):

| Ecosystem        | `directory` | What it updates                                                                                    |
| ---------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| `npm`            | `/web`      | `web/package.json` and `web/package-lock.json`                                                     |
| `nuget`          | `/api`      | the packages in both projects of `api/Portfolio.Api.slnx`                                          |
| `github-actions` | `/`         | every `uses:` in `.github/workflows/` (for this ecosystem `/` means "look in `.github/workflows`") |
| `docker`         | `/api`      | the base images in `api/Dockerfile`                                                                |

The choices:

- **Weekly** (`schedule.interval: weekly`, Mondays by default). Daily would be a PR a day for a site that changes rarely; weekly batches them up.
- **One PR per ecosystem.** Each entry has one group, `all`, with the pattern `*` (every dependency). Without a group, Dependabot opens a PR for each package, which for the web app alone could be a dozen a week. So it's at most four PRs a week, named like "Bump the all group in /web with 7 updates". If one bump in a group breaks the tests, the whole PR is red: find which one in the log, then either fix it in the PR or add an `ignore` for it and do that upgrade by hand later.
- **Some major versions are left out** (`ignore` with `version-update:semver-major`). A major version is the first number (21 → 22); it's the one allowed to break things. These are left out because each is a deliberate upgrade, not a version bump:
  - Angular (`@angular/*`, `angular-eslint`, and `typescript`, whose version Angular sets): a new Angular major goes through `ng update`, which also rewrites code.
  - `@types/node`: it should match the Node version in `.nvmrc`, not the newest Node.
  - ASP.NET Core packages (`Microsoft.AspNetCore.*`) and the Docker images: their major version is .NET's (10 for `net10.0`), and a new .NET means changing `TargetFramework`, `global.json` and the Dockerfile's images together. The Docker images are also the one thing `api / test` doesn't check (it doesn't build the image), so a bad image bump would only show up at the deploy on `main`.

  Minor and patch updates of all of these still come through. Every other package's majors come through too, and the tests decide.

- **Pinned actions stay pinned.** The workflows pin each action to a commit SHA with the version as a comment (see "Pinned actions" above). Dependabot understands that form and updates both: `@<old sha> # v7.0.1` becomes `@<new sha> # v7.1.0`.
- **The Docker entry is mostly quiet.** The Dockerfile uses `sdk:10.0` and `aspnet:10.0-noble-chiseled`, tags that Microsoft moves to each new 10.0 patch, so every build already gets the newest patch. The only newer tag Dependabot could offer is `11.0`, which is ignored. The entry earns its keep if the images are ever pinned to an exact version.

**Dependabot's PRs get no secrets.** Anyone can publish a package, and a Dependabot PR runs code from the new versions (an npm install script, say), so GitHub runs workflows for Dependabot's PRs as it does a fork's: no Actions secrets, and a read-only `GITHUB_TOKEN`. That's fine for `web / test` and `api / test`, which need no secrets. But `web / deploy` needs `AZURE_STATIC_WEB_APPS_API_TOKEN` for the preview, so the `changes` job leaves Dependabot's PRs out of `can-deploy`, as it does forks': `web / deploy` and `web / close preview` are skipped on them. The change is tested, and once merged, `main` deploys it as usual. (GitHub does let you give Dependabot its own copy of a secret, under Settings > Secrets and variables > **Dependabot**, but that hands the deploy token to code from freshly updated packages. A preview of a dependency bump isn't worth that.) The API workflow uses no secrets on PRs, so it needed no change.

**It only starts once the file is on `main`.** GitHub reads `dependabot.yml` from the default branch only, so nothing happens until this file is merged. After that, check it's running: the repo > Insights > Dependency graph > **Dependabot** tab lists the four entries with when each last checked, and **Check for updates** runs one now. Errors (a manifest it can't read, say) show there too.

**Day to day:**

- Dependabot rebases its open PR by itself only when the PR has a merge conflict with `main`, and stops after the PR has been open 30 days. A PR that's merely behind `main` is left alone, which is fine because the ruleset doesn't require branches to be up to date (see below). If you push a commit to one of its PRs, it stops rebasing that PR, so it doesn't overwrite your change.
- A comment `@dependabot rebase` or `@dependabot recreate` on its PR asks it to rebase or rebuild the PR from scratch.

Security updates (a PR as soon as a dependency has a known vulnerability, rather than on Monday) are a separate switch, Settings > Advanced Security > **Dependabot security updates** (GitHub renamed the page from "Code security" in 2025). They don't need this file.

### The `main` ruleset (by hand)

A **ruleset** is a set of rules GitHub enforces on some branches, whoever pushes. The one on `main` makes sure `main` only changes through a PR whose tests passed, so `main` is always deployable (each push to it deploys). It's set in GitHub's settings, not in a file, so these are manual steps:

1. The repo > Settings > Rules > **Rulesets** > New ruleset > **New branch ruleset**.
2. **Ruleset name**: `main`. **Enforcement status**: Active. Leave the **Bypass list** empty, so the rules apply to you too.
3. **Target branches** > Add target > **Include default branch**.
4. Under **Rules**, tick:
   - **Restrict deletions**: `main` can't be deleted.
   - **Block force pushes**: nobody can rewrite `main`'s history.
   - **Require a pull request before merging**: no direct pushes. Set **Required approvals** to `0` (this is a one-person repo, and you can't approve your own PR). Under **Allowed merge methods**, keep only **Squash**: each PR becomes one commit on `main`, so `main`'s history is one line per change, and each deploy is one commit.
   - **Require status checks to pass**: **Add checks**, and add `web / test` and `api / test`, spelled exactly like that (the box searches checks that ran recently, so they show up once a PR has run both workflows). Pick **GitHub Actions** as the source of each, so only a run of these workflows can satisfy them. Leave **Require branches to be up to date before merging** off: with it, every Dependabot PR would need a rebase each time another PR merged.
5. **Create**.
6. Settings > General > **Pull Requests**: untick **Allow merge commits** and **Allow rebase merging**, so the PR page only offers squash. (The ruleset already refuses the others; this just hides the buttons.)

**Why a skipped required check counts as a pass.** A PR that only changes `api/` skips `web / test` (the `changes` job's `if:`, see "Web deploys"). GitHub still reports the check, with the result "skipped", and a required check that was skipped counts as passed, so the PR can merge. What a required check can't be is missing: if a workflow never starts (which is what `paths:` on the trigger would do), its check never reports, and GitHub waits for it forever ("Expected — Waiting for status to be reported"). That's why both workflows run on every PR and skip inside instead.

One catch: a job is also skipped when a job it `needs` failed. So if `changes` itself fails, `test` is skipped, and that counts as a pass too. A failed `changes` still shows as a red ❌ on the PR, so don't merge past one.

**To check it works:** open a PR that only changes one side, say `api/`. The checks box should list `api / test` as required and passing, and `web / test` as required and skipped, with **Squash and merge** available. A direct `git push` to `main` should be refused (`GH013: Repository rule violations`).

### Infrastructure (`infra/`)

All production Azure resources are in Bicep. You deploy them by hand from your machine; CI never creates resources.

- `infra/main.bicep`: everything in `rg-portfolio` (Southeast Asia). That's the Static Web App (East Asia, because Static Web Apps isn't offered in Southeast Asia), the Container Apps environment and the API's Container App, ACS and the Email Communication Service, the send-email role, the GitHub pipeline identity, the budget and the 5xx alert.
- `infra/modules/dns.bicep`: the DNS records, written into the existing zone in `rg-ammaarzaki-dns`.

Each resource has a `// Portal:` comment with its path in portal.azure.com.

You need the Azure CLI (`az`, which includes Bicep) and an account that can create role definitions and role assignments (Owner on the subscription). Sign in with `az login`, then pick the "Web Portfolio" subscription. If the tenant requires MFA and `az login` finds no subscriptions, sign in to the tenant directly: `az login --tenant <tenant-id>`.

`main.bicep` deploys _into_ `rg-portfolio`, so the group has to exist first. Create it once, before the first deploy:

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

#### The DNS zone's delete lock

The zone `ammaarzaki.com` in `rg-ammaarzaki-dns` has a delete lock named `do-not-delete`, put on by hand when the zone was made. Bicep doesn't own it. Creating and changing record sets still works, so normal deploys are fine. Deleting a record set (by hand, or a what-if that shows a Delete) fails until the lock is off. So: remove the lock, make the change, put the lock back straight away.

- **Portal**: DNS zones > `ammaarzaki.com` > Settings > **Locks**. Delete `do-not-delete`, make the change, then **Add** it again: Lock name `do-not-delete`, Lock type **Delete**.
- **CLI**:
  ```sh
  az lock delete --name do-not-delete --resource-group rg-ammaarzaki-dns \
    --resource ammaarzaki.com --resource-type Microsoft.Network/dnsZones
  # ... make the change ...
  az lock create --name do-not-delete --lock-type CanNotDelete --resource-group rg-ammaarzaki-dns \
    --resource ammaarzaki.com --resource-type Microsoft.Network/dnsZones
  az lock list --resource-group rg-ammaarzaki-dns -o table   # check it's back
  ```

**Why a lock?** The zone holds every record the site, the API and email need, and a new zone may get different nameservers, so Porkbun would need changing and DNS would take hours to catch up. The lock turns one wrong click into an error message.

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

**Modules (`module`)** call another Bicep file, a little like a function: you pass it `params` and read its `outputs`. The DNS records are a module because a deploy targets one resource group, and the zone lives in another. `scope: resourceGroup('rg-ammaarzaki-dns')` runs the module there:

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

The steps Bicep and CI can't do, roughly in the order they come up. Each one is done once, by hand, and the sections above have the detail. Tick them off in a copy of this list (or in the launch issue), not here.

**Domains and email**

- [ ] **Custom domains with managed certificates.** `www` and `api.ammaarzaki.com` come from Bicep: `www` on the first deploy, `api` over the second and third (`apiDomainStage=hostname`, then `bound`). The apex is bound by hand, and its TXT token copied straight away. See [Infrastructure](#infrastructure-infra), steps 2 to 4. Check: `https://ammaarzaki.com`, `https://www.ammaarzaki.com` (redirects to the apex) and `https://api.ammaarzaki.com/health` all load with a valid certificate.
- [ ] **Verify the ACS email domain** in Email Communication Services > `ecs-portfolio` (Domain, SPF and DKIM), then link it on the second deploy. See [Infrastructure](#infrastructure-infra), steps 2 and 3.
- [ ] **Send a real message through the contact form** on the live site. It should arrive in the recipient inbox from "Ammaar Zaki Portfolio", not in spam.
- [ ] **Remember the DNS zone's delete lock** (`do-not-delete`, in `rg-ammaarzaki-dns`): to delete a record set, remove the lock, make the change, put it back. See [The DNS zone's delete lock](#the-dns-zones-delete-lock).

**GitHub**

- [ ] **Add the secret `AZURE_STATIC_WEB_APPS_API_TOKEN`** after the first infra deploy (see [The deployment token](#the-deployment-token-the-repos-only-secret)).
- [ ] **Set the three OIDC variables and create the `production` environment** (see [One-time setup](#one-time-setup-by-hand), steps 1 and 2).
- [ ] **Make the GHCR package `portfolio-api` public** after CI's first push, then re-run the failed deploy and do Bicep deploy step 5 (see [One-time setup](#one-time-setup-by-hand), steps 3 and 4).
- [ ] **Create the `main` ruleset** and allow only squash merges (see [The `main` ruleset](#the-main-ruleset-by-hand)), then check a one-sided PR shows `web / test` and `api / test` as required, one of them skipped.
- [ ] **Check Dependabot is running** once `dependabot.yml` is on `main`: the four entries under Insights > Dependency graph > Dependabot (see [Dependency updates](#dependency-updates-githubdependabotyml)).

**Alerts**

- [ ] **Press "Test action group"** after the first deploy: Monitor > Alerts > Action groups > `ag-portfolio` > **Test action group**, pick a metric alert sample type and press **Test**. The email should arrive at the recipient address, not in spam. If it lands in spam, mark it "Not spam" so real 5xx alerts get through.

**Search**

- [ ] **Google Search Console: verify the domain property.** In [Search Console](https://search.google.com/search-console), Add property > **Domain** > `ammaarzaki.com`. Deploy with `searchConsoleVerification=<the TXT value it shows>` (plus the ["From then on"](#infrastructure-infra) parameters), then press **Verify**.
- [ ] **Submit the sitemap**: Search Console > Sitemaps > `https://ammaarzaki.com/sitemap.xml` > Submit.
- [ ] **Request indexing for the four pages**: Search Console > URL inspection, once for each, then **Request indexing**:
  - `https://ammaarzaki.com/`
  - `https://ammaarzaki.com/case-studies/course-builder`
  - `https://ammaarzaki.com/case-studies/approval-portal`
  - `https://ammaarzaki.com/case-studies/safety`

**Accessibility by hand** (target WCAG 2.2 AA; axe and Lighthouse in `web / test` can't judge these)

- [ ] **Keyboard only, the whole site**: home, each Case Study, the dock, the contact form (including its error and confirmation messages) and the 404 page. Every control is reachable with Tab, the focus ring is always visible, and nothing traps focus.
- [ ] **NVDA on home and one Case Study** (Windows, with Firefox or Chrome): headings make sense in the elements list (NVDA+F7), the dock announces itself, images have sensible alt text, and the form's messages are read out.
- [ ] **A real phone**: the layout, the dock by touch and the contact form.
- [ ] **200 % zoom** in a desktop browser: nothing overlaps or is cut off, and there's no sideways scrolling.
- [ ] **Reduce motion on** (Windows: Settings > Accessibility > Visual effects > Animation effects off; on a phone, its reduce-motion setting): no animated scrolling or movement.

## Editor tip

Turn on format-on-save in VS Code, so files are already formatted when CI checks them (`npm run format:check` for `web/`, `dotnet format --verify-no-changes` for `api/`).

1. Install the two extensions VS Code suggests when you open the repo (from `.vscode/extensions.json`): **Prettier** (`esbenp.prettier-vscode`) for `web/`, and **C#** (`ms-dotnettools.csharp`) for `api/`.
2. Run `npm ci` in `web/` once, so Prettier uses the project's own version rather than the one bundled with the extension.

`.vscode/settings.json` already turns on `editor.formatOnSave` per language, only for the files CI checks: Prettier for TypeScript, JavaScript, HTML, SCSS, CSS and JSON, C# for `.cs` files. It also sets `prettier.requireConfig`, so Prettier formats only files under a Prettier config, which means inside `web/`. Both read the same rules as CI: Prettier takes `web/.prettierrc` and `.editorconfig`, and the C# formatter takes `.editorconfig`.

**Why not format everything on save?** CI only runs Prettier inside `web/` and `dotnet format` on `api/`. Formatting other files (Markdown, Bicep, YAML, the JSON in `.vscode/`) would rewrite files nothing checks, and make noisy diffs.
