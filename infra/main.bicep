// Everything the portfolio runs on in `rg-portfolio` (spec §8.2), plus a module
// that writes the DNS records into the existing zone in `rg-ammaarzaki-dns`.
//
// Deployed by hand from Ammaar's machine, never by CI:
//   az deployment group what-if --resource-group rg-portfolio --template-file infra/main.bicep
//   az deployment group create  --resource-group rg-portfolio --template-file infra/main.bicep
// The CLI asks for `recipientEmail` (no default, and @secure() so it's never
// shown) and `apiImage` (no default, so it can't silently roll back), unless
// they're passed with --parameters.
// The README's "Deploys and infrastructure" section has the full order (three
// deploys, because some Azure steps have to wait for DNS or a portal click).
//
// How to read this file: `param` = an input you can set at deploy time,
// `var` = a value worked out inside the file, `resource` = one Azure thing,
// `module` = another Bicep file called like a function, `output` = a value
// printed after the deploy. "Portal:" in a comment says where to find the
// resource in portal.azure.com.

// ---------------------------------------------------------------------------
// Parameters: the inputs. Most have a default, so a deploy only needs the ones
// that change between deploys (the stage switches and the image).
// ---------------------------------------------------------------------------

@description('Region for the resource group\'s regional resources. Defaults to the group\'s own region (Southeast Asia).')
param location string = resourceGroup().location

@description('Static Web Apps is not offered in Southeast Asia. The region only holds metadata; the files are served globally.')
param staticWebAppLocation string = 'eastasia'

@description('The site\'s domain. The apex is canonical; www and api are subdomains of it.')
param domainName string = 'ammaarzaki.com'

@description('Resource group that holds the existing Azure DNS zone (it has a delete lock; record writes are still allowed).')
param dnsResourceGroupName string = 'rg-ammaarzaki-dns'

@description('Where contact emails, alert emails and budget emails go. Typed at deploy time; never stored in the repo.')
@secure()
param recipientEmail string

// No default, on purpose: a default would be used whenever a deploy forgot to
// pass the image, and silently roll the live API back to it. Without one, the
// CLI asks every time.
@description('Container image for the API. Until CI (ticket 19) has pushed the real one, pass the placeholder mcr.microsoft.com/dotnet/samples:aspnetapp. After that, always pass the image that is running (the README shows how to look it up).')
param apiImage string

@description('Custom domain for the API, in three steps: none (DNS records only) -> hostname (domain added, no certificate) -> bound (managed certificate issued and bound). See the README for why it takes three deploys.')
@allowed([
  'none'
  'hostname'
  'bound'
])
param apiDomainStage string = 'none'

@description('Link the email domain to the Communication Service. Azure only allows it once the domain is verified, so leave false on the first deploy, verify the domain in the portal, then deploy again with true.')
param linkEmailDomain bool = false

@description('GitHub account that owns the repo. The federated credential matches it exactly, so the case matters.')
param githubOwner string = 'AmmaarZaki'

@description('GitHub repository name.')
param githubRepo string = 'portfolio_ammaar_zaki'

// GitHub's OIDC subject names the account and the repo by name *and* by
// numeric ID (repo:<owner>@<owner id>/<repo>@<repo id>:...). IDs are never
// reused, so if the account or repo were renamed or deleted and the name taken
// by someone else, their tokens still wouldn't match. Look them up with:
//   gh api repos/AmmaarZaki/portfolio_ammaar_zaki --jq '"\(.owner.id) \(.id)"'
@description('Numeric ID of the GitHub account that owns the repo (part of the OIDC subject).')
param githubOwnerId string = '25860698'

@description('Numeric ID of the GitHub repository (part of the OIDC subject).')
param githubRepoId string = '1500486203'

// Pinned to the month of the first deploy (17 Dec 2026). A budget's start
// date is fixed once it exists: a default that moved with the deploy date
// (utcNow) would try to shift it forward on every redeploy in a later month.
// Only change this if you delete and recreate the budget.
@description('First day of the budget\'s first month (yyyy-MM-01): the month the budget was first deployed.')
param budgetStartDate string = '2026-12-01'

@description('Google Search Console TXT value, e.g. "google-site-verification=...". Leave empty until Search Console gives you one.')
param searchConsoleVerification string = ''

// Bicep owns the whole `@` TXT record set (see modules/dns.bicep), so leaving
// this empty after the apex is bound deletes the portal's token on the deploy.
@description('The Static Web App\'s apex TXT token, if the portal\'s "Custom domain on Azure DNS" put one at @. Once it exists, pass it on every deploy: empty leaves it out of the @ TXT record set, which deletes it.')
param staticWebAppApexToken string = ''

// ---------------------------------------------------------------------------
// Variables: names and values worked out from the parameters.
// ---------------------------------------------------------------------------

var apiHostName = 'api.${domainName}'
var wwwHostName = 'www.${domainName}'

// The port the API listens on inside its container (ASPNETCORE_HTTP_PORTS in
// api/Dockerfile). Ingress forwards to it and the liveness probe calls it, so
// both read this one value.
var apiPort = 8080

// The Container Apps environment declares a workload profile by name, and the
// app picks one by the same name; one var keeps the two in step.
var workloadProfileName = 'Consumption'

// The placeholder: a public Microsoft sample web app that also listens on
// 8080, so the app can be created before CI has pushed the real image. Named
// once here (and in the README's deploy steps).
var placeholderImage = 'mcr.microsoft.com/dotnet/samples:aspnetapp'

// The sample has no /health endpoint, so a liveness probe would keep
// restarting it. The probe is therefore on for every image except exactly the
// placeholder, and goes on with the first Bicep deploy that passes the real
// image (README deploy step 5).
var isPlaceholderImage = apiImage == placeholderImage

// ---------------------------------------------------------------------------
// Static Web App: hosts the prerendered Angular site.
// ---------------------------------------------------------------------------

// Portal: Static Web Apps > swa-portfolio
resource staticWebApp 'Microsoft.Web/staticSites@2025-03-01' = {
  name: 'swa-portfolio'
  location: staticWebAppLocation
  // Free plan: custom domains with free certificates and up to 3 PR preview
  // environments, which is all the site needs (ADR 0002).
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {
    // No repositoryUrl: the GitHub workflow (ticket 18) deploys with the
    // deployment token, so Azure doesn't need access to the repo.
    // PR previews are staging environments, so they stay enabled.
    stagingEnvironmentPolicy: 'Enabled'
    allowConfigFileUpdates: true
  }
}

// `www.ammaarzaki.com` on the Static Web App. "cname-delegation" means Azure
// checks that the `www` CNAME (made by the DNS module below) points at the
// app's default hostname, then issues a free certificate.
// The apex `ammaarzaki.com` is NOT here: it validates with a TXT token that
// Azure only generates after the domain is added, so it can't be done in one
// deploy. It is bound in the portal with "Custom domain on Azure DNS", which
// also makes the apex ALIAS record and sets it as the default domain, so `www`
// redirects to it (spec §8.2).
// Portal: Static Web Apps > swa-portfolio > Settings > Custom domains
resource wwwDomain 'Microsoft.Web/staticSites/customDomains@2025-03-01' = {
  parent: staticWebApp
  name: wwwHostName
  properties: {
    validationMethod: 'cname-delegation'
  }
  // Azure checks the CNAME when the domain is added, so the record must exist first.
  dependsOn: [
    dns
  ]
}

// ---------------------------------------------------------------------------
// Container Apps environment: the shared "cluster" the API runs in.
// ---------------------------------------------------------------------------

// Portal: Container Apps Environments > cae-portfolio
resource containerAppsEnvironment 'Microsoft.App/managedEnvironments@2026-07-01' = {
  name: 'cae-portfolio'
  location: location
  properties: {
    // Logs go nowhere: no Log Analytics workspace, so no cost and no stored
    // data (spec §1: no analytics; §4.1: console logs only). "No destination"
    // is null, not the string 'none': the API rejects 'none' ("Supported
    // values: 'log-analytics', 'azure-monitor' or none"). This matches the
    // portal's "Don't save logs" option. Console logs still show live in the
    // portal's Log stream; they just aren't stored anywhere.
    appLogsConfiguration: {
      destination: null
    }
    // The serverless Consumption profile: pay per second of use, nothing when
    // scaled to zero.
    workloadProfiles: [
      {
        name: workloadProfileName
        workloadProfileType: 'Consumption' // the kind of profile; the name above is our label for it
      }
    ]
    zoneRedundant: false
  }
}

// The free managed TLS certificate for `api.ammaarzaki.com`. Azure can only
// issue it once the hostname is already on the Container App (stage
// "hostname"), so it exists from stage "bound" onwards. Validation is by the
// `api` CNAME pointing straight at the app.
// Portal: Container Apps Environments > cae-portfolio > Settings > Certificates > Managed certificate
resource apiCertificate 'Microsoft.App/managedEnvironments/managedCertificates@2026-07-01' = if (apiDomainStage == 'bound') {
  parent: containerAppsEnvironment
  name: 'cert-api'
  location: location
  properties: {
    subjectName: apiHostName
    domainControlValidation: 'CNAME'
  }
}

// The custom domain entry on the app's ingress, per stage. "Disabled" = the
// hostname is accepted but has no certificate yet; "SniEnabled" = served over
// HTTPS with the managed certificate.
var apiCustomDomains = apiDomainStage == 'none'
  ? []
  : apiDomainStage == 'hostname'
      ? [
          {
            name: apiHostName
            bindingType: 'Disabled'
          }
        ]
      : [
          {
            name: apiHostName
            bindingType: 'SniEnabled'
            certificateId: apiCertificate.id
          }
        ]

// The liveness probe: Azure calls GET /health on the API's port and restarts the
// container if it stops answering (spec §4.3).
var apiProbes = isPlaceholderImage
  ? []
  : [
      {
        type: 'Liveness'
        httpGet: {
          path: '/health'
          port: apiPort
        }
      }
    ]

// ---------------------------------------------------------------------------
// Container App: the contact API.
// ---------------------------------------------------------------------------

// Portal: Container Apps > ca-portfolio-api
resource containerApp 'Microsoft.App/containerApps@2026-07-01' = {
  name: 'ca-portfolio-api'
  location: location
  // System-assigned managed identity: Azure creates an identity that belongs
  // to this app alone and deletes it with the app. The API signs in to ACS
  // with it (DefaultAzureCredential), so there is no key anywhere (spec §4.4).
  // Portal: Container Apps > ca-portfolio-api > Settings > Identity
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    environmentId: containerAppsEnvironment.id
    workloadProfileName: workloadProfileName
    configuration: {
      // Single revision mode: each deploy replaces the old revision.
      activeRevisionsMode: 'Single'
      // Portal: Container Apps > ca-portfolio-api > Networking > Ingress (and > Custom domains)
      ingress: {
        external: true // reachable from the internet
        targetPort: apiPort // the port the container listens on
        transport: 'auto'
        allowInsecure: false // plain HTTP is redirected to HTTPS
        customDomains: apiCustomDomains
      }
      // Secrets live in the Container App, not in the image or the repo. The
      // recipient address is the only one. The env var below reads it by name.
      // Portal: Container Apps > ca-portfolio-api > Settings > Secrets
      secrets: [
        {
          name: 'email-recipient'
          value: recipientEmail
        }
      ]
      // No `registries` block: the GHCR package is public, so the image is
      // pulled without credentials (spec §8.2, §8.4).
    }
    // Portal: Container Apps > ca-portfolio-api > Application > Containers (and > Scale)
    template: {
      containers: [
        {
          name: 'api'
          image: apiImage
          // The smallest size Consumption offers; the API is tiny.
          resources: {
            cpu: json('0.25')
            memory: '0.5Gi'
          }
          // Settings the API reads (api/src/Portfolio.Api/Contact/EmailOptions.cs).
          // A double underscore is .NET's way of writing "Email:Endpoint" in an env var.
          env: [
            {
              name: 'Email__Endpoint'
              value: acsEndpoint
            }
            {
              name: 'Email__Sender'
              value: '${senderUsername.properties.username}@${domainName}'
            }
            {
              name: 'Email__Recipient'
              secretRef: 'email-recipient'
            }
          ]
          probes: apiProbes
        }
      ]
      scale: {
        // 0 when idle: no cost, at the price of a few seconds' cold start (ADR 0002).
        minReplicas: 0
        // Never more than 1: the rate limits (5 per hour per IP, 50 per day in
        // total) are counted in the app's memory, so a second replica would
        // have its own counts and double the limits (spec §4.2).
        maxReplicas: 1
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Email: Azure Communication Services (ACS) sends the contact email.
// Two resources work together: the Email Communication Service owns the
// sending domain and its sender addresses; the Communication Service is what
// the API talks to, and it is "linked" to the domain.
// Both are `global` and keep their data in Asia Pacific; the data locations
// must match or the domain can't be linked (spec §8.2, ticket 15).
// ---------------------------------------------------------------------------

var acsDataLocation = 'Asia Pacific'

// Portal: Email Communication Services > ecs-portfolio
resource emailService 'Microsoft.Communication/emailServices@2026-03-18' = {
  name: 'ecs-portfolio'
  location: 'global'
  properties: {
    dataLocation: acsDataLocation
  }
}

// The `ammaarzaki.com` sending domain. "CustomerManaged" = our own domain,
// proved by DNS records (made by the DNS module), as opposed to an
// Azure-managed `*.azurecomm.net` one. No open/click tracking (spec §1).
// Portal: Email Communication Services > ecs-portfolio > Settings > Provision domains
resource emailDomain 'Microsoft.Communication/emailServices/domains@2026-03-18' = {
  parent: emailService
  name: domainName
  location: 'global'
  properties: {
    domainManagement: 'CustomerManaged'
    userEngagementTracking: 'Disabled'
  }
}

// The `noreply` sender address. The display name lives here, not in the code:
// ACS shows it as "Ammaar Zaki Portfolio <noreply@ammaarzaki.com>" (ticket 12).
// Portal: Email Communication Services > ecs-portfolio > Provision domains > ammaarzaki.com > MailFrom addresses
resource senderUsername 'Microsoft.Communication/emailServices/domains/senderUsernames@2026-03-18' = {
  parent: emailDomain
  name: 'noreply'
  properties: {
    username: 'noreply'
    displayName: 'Ammaar Zaki Portfolio'
  }
}

// The resource the API calls (its endpoint becomes Email__Endpoint above).
// The name must be unique across Azure, because it becomes a hostname.
// Portal: Communication Services > acs-ammaarzaki-portfolio (Email > Domains shows the link)
resource communicationService 'Microsoft.Communication/communicationServices@2026-03-18' = {
  name: 'acs-ammaarzaki-portfolio'
  location: 'global'
  properties: {
    dataLocation: acsDataLocation
    linkedDomains: linkEmailDomain ? [emailDomain.id] : []
    // Turns off access keys and connection strings: only Microsoft Entra
    // sign-ins (the managed identity) work (spec §4.4).
    disableLocalAuth: true
  }
}

// The URL the API sends to. Azure gives the hostname; the API wants a full URL.
var acsEndpoint = 'https://${communicationService.properties.hostName}'

// ---------------------------------------------------------------------------
// Permission to send email: a custom role with only what sending needs,
// given to the Container App's identity on the Communication Service only.
// ---------------------------------------------------------------------------

// The three permissions Microsoft documents for a least-privilege "send email"
// custom role (Learn: "Set up SMTP authentication for sending emails" >
// "Use a custom role"). The built-in alternative, Communication and Email
// Service Owner, can do everything to the resource.
// The role's id must be a GUID; guid() makes the same one on every deploy.
// Portal: Resource groups > rg-portfolio > Access control (IAM) > Roles > "ACS Send Email (portfolio)"
resource sendEmailRole 'Microsoft.Authorization/roleDefinitions@2022-04-01' = {
  name: guid(resourceGroup().id, 'acs-send-email')
  properties: {
    roleName: 'ACS Send Email (portfolio)'
    description: 'Send email through Azure Communication Services and nothing else.'
    type: 'CustomRole'
    permissions: [
      {
        actions: [
          'Microsoft.Communication/CommunicationServices/Read'
          'Microsoft.Communication/CommunicationServices/Write'
          'Microsoft.Communication/EmailServices/write'
        ]
        notActions: []
      }
    ]
    // The role can only be assigned inside this resource group.
    assignableScopes: [
      resourceGroup().id
    ]
  }
}

// "This identity has this role on this resource." `scope` narrows it to the
// one Communication Service. principalType saves Azure a directory lookup,
// which avoids a failure when the identity is brand new.
// Portal: Communication Services > acs-ammaarzaki-portfolio > Access control (IAM) > Role assignments
resource sendEmailAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(communicationService.id, containerApp.id, sendEmailRole.name)
  scope: communicationService
  properties: {
    // Role definitions are always addressed at subscription level, even one
    // created from a resource-group deploy, hence subscriptionResourceId().
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', sendEmailRole.name)
    principalId: containerApp.identity.principalId
    principalType: 'ServicePrincipal'
  }
  // No dependsOn needed: `sendEmailRole.name` (above, and in this resource's
  // own name) is a reference to the role's symbolic name, and any such
  // reference makes Bicep create the role first.
}

// ---------------------------------------------------------------------------
// The pipeline's identity: what the GitHub workflow (ticket 19) signs in as,
// with OIDC instead of a stored password (spec §7).
// ---------------------------------------------------------------------------

// A user-assigned managed identity: one that exists on its own, not tied to a
// resource, so something outside Azure (GitHub Actions) can use it.
// Portal: Managed Identities > id-portfolio-github
resource pipelineIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2024-11-30' = {
  name: 'id-portfolio-github'
  location: location
}

// The federated credential: "trust a token from GitHub's OIDC issuer if it
// was minted for a job in this repo's `production` environment". The workflow
// gets that token from GitHub and swaps it for an Azure one; no secret is
// stored anywhere. A run from any other repo, branch or environment is refused.
// The subject must match GitHub's token character for character, IDs included
// (see githubOwnerId above): `gh api repos/<owner>/<repo>/actions/oidc/customization/sub`
// shows the prefix GitHub sends.
// Portal: Managed Identities > id-portfolio-github > Settings > Federated credentials
resource pipelineFederatedCredential 'Microsoft.ManagedIdentity/userAssignedIdentities/federatedIdentityCredentials@2024-11-30' = {
  parent: pipelineIdentity
  name: 'github-production'
  properties: {
    issuer: 'https://token.actions.githubusercontent.com'
    subject: 'repo:${githubOwner}@${githubOwnerId}/${githubRepo}@${githubRepoId}:environment:production'
    audiences: [
      'api://AzureADTokenExchange'
    ]
  }
}

// The pipeline's only permission: the built-in Container Apps Contributor
// role on the one Container App, enough for `az containerapp update --image`.
// It can't touch anything else in the subscription.
var containerAppsContributorRoleId = '358470bc-b998-42bd-ab17-a7e34c199c0f'

// Portal: Container Apps > ca-portfolio-api > Access control (IAM) > Role assignments
resource pipelineAssignment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(containerApp.id, pipelineIdentity.id, containerAppsContributorRoleId)
  scope: containerApp
  properties: {
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', containerAppsContributorRoleId)
    principalId: pipelineIdentity.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

// ---------------------------------------------------------------------------
// Cost and health alerts, both by email to the recipient.
// ---------------------------------------------------------------------------

// US$5 a month for this resource group, with emails at 80 % and 100 % of
// actual spend. A budget only warns; it never stops anything. (The DNS zone's
// ~US$0.50 sits in rg-ammaarzaki-dns, outside this budget.)
// Portal: Cost Management > Budgets (scope: rg-portfolio) > budget-portfolio
resource budget 'Microsoft.Consumption/budgets@2026-06-01' = {
  name: 'budget-portfolio'
  properties: {
    category: 'Cost'
    amount: 5
    timeGrain: 'Monthly'
    timePeriod: {
      startDate: budgetStartDate
    }
    notifications: {
      actual80: {
        enabled: true
        operator: 'GreaterThanOrEqualTo'
        threshold: 80
        thresholdType: 'Actual'
        contactEmails: [
          recipientEmail
        ]
        locale: 'en-gb'
      }
      actual100: {
        enabled: true
        operator: 'GreaterThanOrEqualTo'
        threshold: 100
        thresholdType: 'Actual'
        contactEmails: [
          recipientEmail
        ]
        locale: 'en-gb'
      }
    }
  }
}

// An action group is "who to tell": here, one email address. Alerts point at it.
// Portal: Monitor > Alerts > Action groups > ag-portfolio
resource actionGroup 'Microsoft.Insights/actionGroups@2023-01-01' = {
  name: 'ag-portfolio'
  location: 'global'
  properties: {
    groupShortName: 'portfolio' // at most 12 characters; shown in the email
    enabled: true
    emailReceivers: [
      {
        name: 'recipient'
        emailAddress: recipientEmail
        useCommonAlertSchema: true
      }
    ]
  }
}

// Email when the API returns any 5xx: every 15 minutes Azure adds up the
// Container App's `Requests` metric with status category 5xx over the last
// hour, and fires if the total is above 0. autoMitigate resolves the alert by
// itself once an hour passes with none (spec §8.2).
// Portal: Monitor > Alerts > Alert rules > alert-api-5xx
resource api5xxAlert 'Microsoft.Insights/metricAlerts@2018-03-01' = {
  name: 'alert-api-5xx'
  location: 'global'
  properties: {
    description: 'The contact API returned a 5xx response in the last hour.'
    severity: 2
    enabled: true
    scopes: [
      containerApp.id
    ]
    evaluationFrequency: 'PT15M'
    windowSize: 'PT1H'
    autoMitigate: true
    criteria: {
      'odata.type': 'Microsoft.Azure.Monitor.SingleResourceMultipleMetricCriteria'
      allOf: [
        {
          criterionType: 'StaticThresholdCriterion'
          name: 'requests-5xx'
          metricNamespace: 'Microsoft.App/containerApps'
          metricName: 'Requests'
          dimensions: [
            {
              name: 'statusCodeCategory'
              operator: 'Include'
              values: [
                '5xx'
              ]
            }
          ]
          timeAggregation: 'Total'
          operator: 'GreaterThan'
          threshold: 0
        }
      ]
    }
    actions: [
      {
        actionGroupId: actionGroup.id
      }
    ]
  }
}

// ---------------------------------------------------------------------------
// DNS: a module, because the zone lives in another resource group. `scope`
// runs the module there; inside it the zone is `existing` (read, not created).
// ---------------------------------------------------------------------------

// A module is not an Azure resource; it shows up as a nested deployment in the
// group it runs in. Each record has its own Portal: line in modules/dns.bicep.
// Portal: Resource groups > rg-ammaarzaki-dns > Settings > Deployments > dns-records
module dns 'modules/dns.bicep' = {
  name: 'dns-records'
  scope: resourceGroup(dnsResourceGroupName)
  params: {
    zoneName: domainName
    apiTarget: containerApp.properties.configuration.ingress.fqdn
    apiVerificationId: containerApp.properties.customDomainVerificationId
    wwwTarget: staticWebApp.properties.defaultHostname
    // Every DNS record ACS wants for the domain, as ACS reports it; the module
    // picks out the ones it needs.
    acsVerificationRecords: emailDomain.properties.verificationRecords
    searchConsoleVerification: searchConsoleVerification
    staticWebAppApexToken: staticWebAppApexToken
  }
}

// ---------------------------------------------------------------------------
// Outputs: printed after `az deployment group create`, and readable later with
// `az deployment group show -g rg-portfolio -n main --query properties.outputs`.
// Only the values something reads: the four the GitHub workflow (ticket 19)
// needs. Anything else is one click away in the portal.
// ---------------------------------------------------------------------------

@description('Container App name, for `az containerapp update` in CI.')
output containerAppName string = containerApp.name

@description('Client ID of the pipeline identity: the GitHub variable AZURE_CLIENT_ID (ticket 19). Not a secret.')
output pipelineClientId string = pipelineIdentity.properties.clientId

@description('Tenant ID: the GitHub variable AZURE_TENANT_ID. Not a secret.')
output tenantId string = tenant().tenantId

@description('Subscription ID: the GitHub variable AZURE_SUBSCRIPTION_ID. Not a secret.')
output subscriptionId string = subscription().subscriptionId
