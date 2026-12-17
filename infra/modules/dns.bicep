// DNS records for ammaarzaki.com, written into the zone that already exists in
// `rg-portfolio-dns` (spec §8.1). main.bicep runs this module with
// `scope: resourceGroup('rg-portfolio-dns')`, so "this resource group" below
// means the DNS group, not rg-portfolio.
//
// The zone has a delete lock (`do-not-delete`). A delete lock still allows
// creating and changing record sets, so deploying this module is fine; only
// deleting a record set needs the lock removed first (then put back).
//
// Not here, on purpose:
// - The apex ALIAS (A) record and the Static Web App's apex validation: made
//   by the portal's "Custom domain on Azure DNS" (spec §8.2).
// - Any MX record: the domain sends mail but never receives it.
//
// Each record's "Portal:" line names it as the Recordsets list shows it:
// name, then type. "@" is the apex (ammaarzaki.com itself).

@description('The existing zone\'s name.')
param zoneName string

@description('The Container App\'s generated hostname, e.g. ca-portfolio-api.<random>.southeastasia.azurecontainerapps.io.')
param apiTarget string

@description('The Container App\'s custom domain verification ID (the same for every app in the subscription).')
param apiVerificationId string

@description('The Static Web App\'s default hostname, e.g. <random>.azurestaticapps.net.')
param wwwTarget string

@description('ACS domain ownership TXT value (verificationRecords.Domain.value).')
param acsDomainVerification string

@description('ACS SPF TXT value (verificationRecords.SPF.value).')
param acsSpf string

@description('ACS first DKIM CNAME target (verificationRecords.DKIM.value).')
param acsDkim string

@description('ACS second DKIM CNAME target (verificationRecords.DKIM2.value).')
param acsDkim2 string

@description('Google Search Console TXT value; empty = not added.')
param searchConsoleVerification string = ''

@description('Static Web App apex TXT token; empty = not added.')
param staticWebAppApexToken string = ''

// One hour: long enough to cache, short enough to fix a mistake the same day.
var ttl = 3600

// `existing` = "this zone is already there; look it up, don't create or
// change it". The records below are its children (`parent: zone`).
// Portal: DNS zones > ammaarzaki.com
resource zone 'Microsoft.Network/dnsZones@2018-05-01' existing = {
  name: zoneName
}

// ---------------------------------------------------------------------------
// API: api.ammaarzaki.com -> the Container App.
// ---------------------------------------------------------------------------

// Points `api` straight at the app's generated hostname. The managed
// certificate needs a direct CNAME (no hop through another name).
// Portal: DNS zones > ammaarzaki.com > DNS Management > Recordsets > api (CNAME)
resource apiCname 'Microsoft.Network/dnsZones/CNAME@2018-05-01' = {
  parent: zone
  name: 'api'
  properties: {
    TTL: ttl
    CNAMERecord: {
      cname: apiTarget
    }
  }
}

// Proves to Container Apps that we own `api.ammaarzaki.com`.
// Portal: DNS zones > ammaarzaki.com > DNS Management > Recordsets > asuid.api (TXT)
resource apiVerification 'Microsoft.Network/dnsZones/TXT@2018-05-01' = {
  parent: zone
  name: 'asuid.api'
  properties: {
    TTL: ttl
    TXTRecords: [
      {
        value: [
          apiVerificationId
        ]
      }
    ]
  }
}

// ---------------------------------------------------------------------------
// Web: www.ammaarzaki.com -> the Static Web App (which redirects it to the apex).
// ---------------------------------------------------------------------------

// Points `www` at the Static Web App's default hostname.
// Portal: DNS zones > ammaarzaki.com > DNS Management > Recordsets > www (CNAME)
resource wwwCname 'Microsoft.Network/dnsZones/CNAME@2018-05-01' = {
  parent: zone
  name: 'www'
  properties: {
    TTL: ttl
    CNAMERecord: {
      cname: wwwTarget
    }
  }
}

// ---------------------------------------------------------------------------
// The apex TXT record set (`@`). DNS allows only one TXT record *set* per name,
// so every TXT value that lives at the apex has to be listed here together:
// ACS domain ownership, SPF, and (when given) Search Console and the Static
// Web App token. Anything at `@` not listed here is removed on the next deploy.
// ---------------------------------------------------------------------------

var apexTxtValues = filter(
  [
    acsDomainVerification // ACS: proves we own the domain
    acsSpf // SPF: says which servers may send mail for the domain (ACS's)
    searchConsoleVerification // Google Search Console ownership
    staticWebAppApexToken // Static Web App apex validation
  ],
  txt => !empty(txt)
)

// Portal: DNS zones > ammaarzaki.com > DNS Management > Recordsets > @ (TXT)
resource apexTxt 'Microsoft.Network/dnsZones/TXT@2018-05-01' = {
  parent: zone
  name: '@'
  properties: {
    TTL: ttl
    // Each value is its own TXT record inside the set.
    TXTRecords: [
      for txt in apexTxtValues: {
        value: [
          txt
        ]
      }
    ]
  }
}

// ---------------------------------------------------------------------------
// Email authentication for ACS.
// ---------------------------------------------------------------------------

// DKIM: two CNAMEs that let receivers fetch ACS's public signing keys, so they
// can check each email was really signed for ammaarzaki.com. The names are the
// ones ACS asks for at the root of the zone; the targets come from ACS.
// Portal: DNS zones > ammaarzaki.com > DNS Management > Recordsets > selector1-azurecomm-prod-net._domainkey (CNAME)
resource dkim1 'Microsoft.Network/dnsZones/CNAME@2018-05-01' = {
  parent: zone
  name: 'selector1-azurecomm-prod-net._domainkey'
  properties: {
    TTL: ttl
    CNAMERecord: {
      cname: acsDkim
    }
  }
}

// Portal: DNS zones > ammaarzaki.com > DNS Management > Recordsets > selector2-azurecomm-prod-net._domainkey (CNAME)
resource dkim2 'Microsoft.Network/dnsZones/CNAME@2018-05-01' = {
  parent: zone
  name: 'selector2-azurecomm-prod-net._domainkey'
  properties: {
    TTL: ttl
    CNAMERecord: {
      cname: acsDkim2
    }
  }
}

// DMARC: tells receivers what to do with mail that fails SPF/DKIM. `p=none` =
// "deliver it anyway, just monitor", the safe starting policy (spec §8.2).
// Portal: DNS zones > ammaarzaki.com > DNS Management > Recordsets > _dmarc (TXT)
resource dmarc 'Microsoft.Network/dnsZones/TXT@2018-05-01' = {
  parent: zone
  name: '_dmarc'
  properties: {
    TTL: ttl
    TXTRecords: [
      {
        value: [
          'v=DMARC1; p=none'
        ]
      }
    ]
  }
}
