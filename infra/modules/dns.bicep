// DNS records for ammaarzaki.com, written into the zone that already exists in
// `rg-ammaarzaki-dns` (spec §8.1). main.bicep runs this module with
// `scope: resourceGroup('rg-ammaarzaki-dns')`, so "this resource group" below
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

// The email domain's `properties.verificationRecords`, passed whole. It has one
// entry per record ACS wants (Domain, SPF, DKIM, DKIM2, DMARC), and each entry
// is { name, type, value, ttl }. Learn: REST API > Communication > Domains > Get.
// It's `object` rather than a typed shape because it comes straight from Azure.
// (DMARC is ignored: the `_dmarc` record below is our own policy.)
@description('ACS email domain verificationRecords: Domain, SPF, DKIM, DKIM2 (each { name, type, value, ttl }).')
param acsVerificationRecords object

@description('Google Search Console TXT value; empty = not added.')
param searchConsoleVerification string = ''

@description('Static Web App apex TXT token; empty = not added.')
param staticWebAppApexToken string = ''

// One hour: long enough to cache, short enough to fix a mistake the same day.
var ttl = 3600

// A record set's name is relative to the zone (`selector1-..._domainkey`, not
// `selector1-..._domainkey.ammaarzaki.com`). Learn doesn't show whether ACS
// gives DKIM names in the short or the full form, so cut a trailing
// `.ammaarzaki.com` if there is one; a short name passes through unchanged.
// substring(text, start, length) keeps everything before the suffix.
var zoneSuffix = '.${zoneName}'
var dkim1Name = endsWith(acsVerificationRecords.DKIM.name, zoneSuffix)
  ? substring(acsVerificationRecords.DKIM.name, 0, length(acsVerificationRecords.DKIM.name) - length(zoneSuffix))
  : acsVerificationRecords.DKIM.name
var dkim2Name = endsWith(acsVerificationRecords.DKIM2.name, zoneSuffix)
  ? substring(acsVerificationRecords.DKIM2.name, 0, length(acsVerificationRecords.DKIM2.name) - length(zoneSuffix))
  : acsVerificationRecords.DKIM2.name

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
//
// Watch out for the Static Web App token: the portal's "Custom domain on Azure
// DNS" adds it to this set by hand, outside Bicep. A deploy without
// `staticWebAppApexToken` therefore wipes it, and the site can lose its apex
// domain. After binding the apex, copy the token into that parameter and pass
// it on every deploy (README, deploy step 2).
// ---------------------------------------------------------------------------

var apexTxtValues = filter(
  [
    acsVerificationRecords.Domain.value // ACS: proves we own the domain
    acsVerificationRecords.SPF.value // SPF: says which servers may send mail for the domain (ACS's)
    searchConsoleVerification // Google Search Console ownership
    staticWebAppApexToken // Static Web App apex validation
  ],
  txt => !empty(txt)
)

// Bicep owns this whole set: a deploy replaces it with exactly the values
// above, so a portal-added Static Web App token survives only if it was passed
// in as `staticWebAppApexToken`.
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
// can check each email was really signed for ammaarzaki.com. Both the names
// and the targets come from ACS, so nothing here has to match ACS by hand.
// The two are written out separately (not a loop) so each reads on its own.
// Portal: DNS zones > ammaarzaki.com > DNS Management > Recordsets > the first DKIM name (selector1-..._domainkey, CNAME)
resource dkim1 'Microsoft.Network/dnsZones/CNAME@2018-05-01' = {
  parent: zone
  name: dkim1Name
  properties: {
    TTL: ttl
    CNAMERecord: {
      cname: acsVerificationRecords.DKIM.value
    }
  }
}

// Portal: DNS zones > ammaarzaki.com > DNS Management > Recordsets > the second DKIM name (selector2-..._domainkey, CNAME)
resource dkim2 'Microsoft.Network/dnsZones/CNAME@2018-05-01' = {
  parent: zone
  name: dkim2Name
  properties: {
    TTL: ttl
    CNAMERecord: {
      cname: acsVerificationRecords.DKIM2.value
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
