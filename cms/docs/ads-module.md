# Ads for every domain: gs_ads (AdSense + Adsterra, per-domain, with earnings report)

Status: **built, every switch OFF.** Nothing loads from Google or Adsterra until Lee turns on the global switch, sets `GS_ADS_ENABLED=1`, and enables a domain. No Adsterra account, token or slot ids exist yet, so Adsterra shows "not connected" and does nothing.

Asked for by Lee on Dec 14, 2026: "build an adsterra management / analytics module if there isn't one already for Drupal and make sure our AdSense is locked in as well. Remember to use the drupal multisite approach so we can use as many of Will's freshly minted domains as possible for our segmentation across verticals."

## What it does

| Piece | Where |
|---|---|
| Per-domain config: brand, vertical, network, on/off, AdSense publisher and slot ids, Adsterra zones, ads.txt lines | `gs_ads.domains` config; admin at `/admin/config/system/gs-ads/domains` (Domains tab next to Ads) |
| Hard rules (paths, floor, roles, brand/network pairing, Adsterra formats, ads.txt) | `Drupal\gs_ads\AdRules` (plain PHP, unit tested) |
| Which domain a request is on | `gs_ads.domains` service (`AdDomains`): Domain module record first when that module is on, otherwise the host name |
| The one gate for every slot and script | `gs_ads.gate` (`AdsGate`, extended, not rewritten) |
| `/ads.txt` per domain | `AdsController::adsTxt` (cache varies by host) |
| Earnings report: revenue, impressions, eCPM by domain, vertical, network and day | `/admin/reports/gs-ads` |
| Adsterra stats sync on cron (every 6 hours, last 7 days) | `gs_ads.adsterra` (`AdsterraClient`), table `gs_ads_stats` |
| AdSense report import (no API key yet) | `/admin/reports/gs-ads/import-adsense` (CSV upload or paste) |
| Permissions | `administer gs_ads` (settings, domains, import) and `view gs_ads reports` (report only). Admins with "administer site configuration" keep access. |

Code: `web/modules/custom/gs_ads`. Update hook `gs_ads_update_11001` adds the domain config (all off) and the `gs_ads_stats` table on sites that already have gs_ads.

## Why custom, not contrib

Checked Dec 14, 2026:

- **Adsterra:** nothing on drupal.org or packagist (`packages.drupal.org/8/search.json?s=adsterra` and packagist searches both return 0 results). Something had to be built.
- **drupal/adsense 1.5.0** (supports Drupal 9.3, 10 and 11): a mature AdSense module with ad blocks, but it is built around one site and one publisher id, offers Auto ads, and knows nothing about our brands, paying members, the sensitive-page floor or a second network. gs_ads already did the AdSense parts (gate, slots, ads.txt, consent hook, legal pages) and gs_tools delegates to it. Adding the contrib module would mean two places deciding where ads go. Lee's rule is to reuse what GlobalStatus already has, so gs_ads was extended instead.
- **drupal/domain** (Domain module family): used, not replaced. `3.0.3` is the stable release for Drupal 10.2+/11 (`3.1.0-beta2` and `4.0.0-beta1` are pre-releases). It is now in `composer.json`/`composer.lock`. That added one package and nothing else changed in the lock. **It is not enabled.** gs_ads works with or without it: without it, entries match by host name; with it, an entry can point at a Domain record.

## The rules and why

Every rule below is in code (`AdRules`). Config can narrow them but never loosen them. The editable lists on the Ads tab sit on top of these rules.

1. **Off by default, three switches.** Global "Show ads" (config) **and** `GS_ADS_ENABLED=1` (environment) **and** the domain's own "enabled" flag. All three ship off. *Why:* one mistake in config or one forgotten env var can't turn ads on.
2. **Only `/tools`, `/demo` and `/wiki`.** Any other path is refused even if someone adds `/*` to the allowed paths. *Why:* Lee's standing ad rule; these are the only pages built to carry ads.
3. **The floor always wins:** globe and app (`/globe`, `/app`, embeds), landings (`/l`, `/l/*`), `/pricing`, `/subscribe/*`, `/account`, `/checkout`, `/billing/*`, `/user`, `/admin`, `/quietearth`, the nuclear tool and demos, and any path that contains nuclear, nuke, atomic, hiroshima, nagasaki, memorial, pricing, checkout, account, billing or subscribe. *Why:* nuclear and memorial pages keep a memorial tone and are never a selling point. Money pages and account pages stay clean.
4. **Paying members never see ads:** the `gs_member` or `gs_partner` role, any paid package from gs_auth (free-with-sign-in packages don't count), or a paid plan tier (the existing gs_tools check). *Why:* the ad-free promise of membership.
5. **Brand decides the network.** Each domain has a brand. **globalstatus** may only use **AdSense**, **quietearth** may only use **Adsterra**, and an **unassigned** domain may use neither and can't be enabled. The domain form refuses the wrong pairing. If a wrong pairing is forced into config anyway, the gate still refuses it at render time, and `/quietearth` paths never get AdSense. *Why:* AdSense never loads on QuietEarth. Edgy content lives on QuietEarth with a network that allows it.
6. **Adsterra: banner and native only.** Popunders, Social Bar, Smartlinks and direct links, redirects, push, in-page push, interstitials, vignettes, anchors and auto formats are refused by name in validation, and render nothing even if forced into config. *Why:* manual fixed slots only. No format that takes over the page or sends visitors somewhere else.
7. **AdSense: manual fixed-height units only.** No Auto ads, vignettes or anchors are requested from code. Keep them off in the AdSense UI too.
8. **A host with no entry gets no ads.** With the Domain module on, its "default domain" fallback for an unknown host does **not** count as a match. *Why:* a new domain pointed at the site shows nothing until someone decides its brand.
9. **ads.txt per domain.** A globalstatus domain gets `google.com, pub-…, DIRECT, f08c47fec0942fa0` plus any extra lines. A quietearth domain only gets its own lines and **never** a google.com line (refused in validation and stripped at output). An unassigned domain gets a comment line. A host with no entry keeps the old single body, so the existing AdSense ads.txt keeps working. The globalstatus.app ads.txt on prod is served by Will's site and is untouched.
10. **Consent:** AdSense still waits for the certified CMP (`consent_mode`, unchanged). Adsterra has no CMP integration yet: see next steps.

## Seeded domains (all OFF)

| Entry | Hosts | Brand | Vertical (guess) | Network |
|---|---|---|---|---|
| `globalstatus` | globalstatus.app, www.globalstatus.app, globalstatus-cms-stage.fly.dev, localhost, 127.0.0.1 | globalstatus | general | AdSense (publisher id from the Ads tab: pub-7810847213099722) |
| `globalsims` | globalsims.app, www.globalsims.app | **unassigned** | sims | none |
| `sdr_mesh` | sdr-mesh.app, www.sdr-mesh.app | **unassigned** | radio | none |
| `noglobe` | noglobe.app, www.noglobe.app | **unassigned** | general | none |

globalsims.app, sdr-mesh.app and noglobe.app are Will's new domains (Dec 14). Their brand and network are left for Lee to confirm. QuietEarth has no domain yet, so no quietearth entry is seeded. Verticals are a list in `gs_ads.domains:verticals` (general, scanners, radio, weather, history, sims, news, sky, roads, response). Reports group by them.

## How to add one of Will's domains

1. Point the domain's DNS at the CMS and add the host to `DRUPAL_TRUSTED_HOSTS` and the Caddy CORS list (see [multisite-architecture.md](multisite-architecture.md)). That's a deploy step, not part of this module.
2. Go to **Configuration → System → Ads → Domains → Add a domain** (`/admin/config/system/gs-ads/domains/add`).
3. Fill in: an id (e.g. `globalsims`), the label, the hosts (one per line, `*.example.app` covers subdomains), the **brand**, the **vertical** and the **network**. For AdSense, add slot ids per slot (or leave them blank to use the global ones). For Adsterra, add each zone's format (banner or native), its 32-character key, the size for banners, and the invoke.js URL Adsterra gives you (required for native). Add extra ads.txt lines if the network asks for them.
4. Leave "Show ads on this domain" off until the pages have been checked on that host.
5. If the Domain module is enabled later, pick the Domain record in the form. Host names still work as a fallback.

The form refuses the wrong network for the brand, forbidden formats, bad keys and URLs, google.com in a QuietEarth ads.txt, and a host that already belongs to another entry.

## Plugging in Adsterra

1. In Adsterra (publisher account, signed up with qeada3tr@mail.grokbot.com): **Settings → API → Generate new token**. The token is shown once and expires after a year. Adsterra emails before it expires.
2. Store it as a Fly secret, never in git or config:
   `flyctl secrets set GS_ADSTERRA_API_TOKEN=<token> -a globalstatus-cms-stage`
   (Setting a secret restarts the machine. For local work use `$settings['gs_ads_adsterra_token']` in settings.php, which is not committed.)
3. Put each site's numeric Adsterra **site id** (from `/publisher/domains.json`) in that domain's "Adsterra site id".
4. Cron then calls `GET https://api3.adsterratools.com/publisher/stats.json?start_date=…&finish_date=…&group_by=date&domain=<id>` with header `X-API-Key`, every 6 hours, for the last 7 days, and caches the rows in `gs_ads_stats`. The report shows the last sync time and any error (401 wrong token, 403 expired, 429 too many requests).

API reference: Adsterra Publishers Help Center, "API" (https://help-publishers.adsterra.com/en/articles/5385760-api). The API is GET-only, allows 1,200 requests per minute and 5 parallel stats requests, and caches responses for 60 seconds.

## AdSense lock-in status

- Publisher **pub-7810847213099722** is in the Ads settings (the env var `GS_ADSENSE_PUBLISHER_ID` overrides it). The `globalstatus` domain entry uses it.
- Site **globalstatus.app** is **under review** in AdSense. ads.txt is already live on prod (Will's site).
- Will's AdSense user invite went out Dec 14 at 8:59 AM CST.
- Still needed before AdSense can run: approval, 2–3 display ad units and their slot ids, the certified CMP messages published in AdSense (then set Consent to "Google certified CMP"), then the three switches.
- **No AdSense API connection yet.** The report doesn't estimate or invent anything. Until an AdSense Management API connection is approved, export a report (Date + Site breakdown) from AdSense and import the CSV at `/admin/reports/gs-ads/import-adsense`. Each row is matched to a globalstatus domain entry by host. Rows that don't match are counted and skipped.

## Tests

- `php tests/ads/ads-rules-unit.php`: unit tests for the hard rules (paths, floor, roles, brand/network, Adsterra formats, hosts, ads.txt, CSV and API parsing). No Drupal needed.
- `vendor/bin/drush php:script tests/ads/ads-domains-test.php`: integration test on a **test install** (never staging). Covers the seed, host resolution, the Domain-module path when enabled, AdSense never on QuietEarth, Adsterra rendering, the floor beating a loosened allowlist, members, per-host ads.txt, form validation, report access, the CSV import and a mocked Adsterra sync. No real network calls.
- The existing `tests/ads/ads-test.php` and `tests/quietearth/qe-test.php` now also switch the localhost domain entry on for their "ads on" checks.

## Next steps

1. **Lee:** confirm the brand, network and vertical for globalsims.app, sdr-mesh.app and noglobe.app, and name the QuietEarth domain when there is one.
2. **Lee:** Adsterra API token (Fly secret), the Adsterra site ids, and banner or native zone keys per domain.
3. **Lee:** AdSense approval, ad unit slot ids, and the CMP messages.
4. **Enable the Domain module** when the second real domain goes live (`drush en domain`, then create one record per host). It's already in composer and not enabled yet.
5. **Per-host CSP** (multisite design guard 4): globalstatus hosts allow only AdSense script hosts, quietearth hosts only Adsterra's. Today there's no script CSP on CMS pages, so nothing blocks either network. The gate is the only guard until then.
6. **Consent for Adsterra in the EEA, UK and some US states:** pick a certified CMP for QuietEarth, or keep Adsterra off for those visitors, before turning it on.
7. **The altnet placeholder** (`AltnetProvider`, `GS_ALTNET_ADS`) on `/quietearth` is unchanged. It's a labeled test box with no network script. Real Adsterra code only renders through the gate, so never on `/quietearth` itself.
