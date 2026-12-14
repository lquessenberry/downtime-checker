# AdSense readiness (gs_ads)

> Per-domain ads (brands, verticals, Adsterra for QuietEarth, earnings report) are described in [ads-module.md](ads-module.md). Ads on a host now also need that host's domain entry to be enabled.

Status: **built, ads OFF.** Nothing loads from Google while ads are off. No AdSense,
CMP or other account was signed up for by this work.

## What is built

Module `web/modules/custom/gs_ads` (depends on gs_tools, gs_marketing, gs_support, gs_demo).

| Piece | Where |
|---|---|
| Legal and trust pages | `/privacy`, `/terms`, `/cookies`, `/about`, `/contact` (Markdown in config, edit at `/admin/config/system/gs-ads/pages`) |
| Footer links on every public CMS page | `hook_page_bottom` (skipped on admin routes) |
| `/ads.txt` | `AdsController::adsTxt` |
| Settings | `/admin/config/system/gs-ads` (`gs_ads.settings`) |
| The single ad gate | `Drupal\gs_ads\AdsGate` (service `gs_ads.gate`) |
| Consent hook | `hook_gs_ads_consent_alter()` (see `gs_ads.api.php`) |
| Sitemap | the five legal pages are added to `/sitemap.xml` (add-only; PyrateRadio and every other entry untouched) |
| Tests | `tests/ads/ads-test.php` |

### Publisher id and /ads.txt

- Default publisher id in config: **`pub-7810847213099722`** (Lee's AdSense account; it is public).
- The env var `GS_ADSENSE_PUBLISHER_ID` overrides config when set. Values must look like
  `pub-` + 16 digits (`ca-pub-…` is accepted and normalised).
- With a valid id, `/ads.txt` is `200 text/plain`:
  `google.com, pub-7810847213099722, DIRECT, f08c47fec0942fa0`
- With no valid id (config blank and env unset or invalid) it is still **200** with one
  comment line, `# ads.txt pending AdSense approval`. Chosen over 404 so crawlers get a
  well-formed file that authorises nobody; it never invents an id.
- After changing the env var run `drush cr` (anonymous responses are page-cached).

### The gate (one service decides every slot and the script)

A page can carry ads only if all of these hold:

1. Path is on the allowlist: `/tools`, `/tools/*`, `/demo/*`, `/wiki/*`.
2. Path is not a hard exclusion (list below).
3. No word in the path is a sensitive word (nuclear, nuke, hiroshima, nagasaki, memorial,
   atomic, bomb, missile, warhead, militia, firearm, weapon, crime, surveillance, alpr,
   terror, massacre, genocide; editable).
4. Not a `/demo/history-*` page unless "Allow ads on /demo/history-*" is ticked (off by
   default; nuclear/memorial history stays out regardless).
5. Not an embedded view (`?embed=1`).
6. The visitor is not an ad-free paying Member (reuses `gs_tools.ads` `isAdFree()`).

An eligible page gets hidden, zero-height slot containers. Slots become live and the AdSense
script is added **only** when, in addition:

- `ads_enabled` is TRUE in config (default FALSE), **and**
- the environment variable `GS_ADS_ENABLED` is exactly `1` (anything else forces ads off), **and**
- a valid publisher id is set, **and**
- consent is ready (`consent_mode = google_cmp` once Lee has published Google's certified CMP
  messages, or a module sets it via `hook_gs_ads_consent_alter`), **and**
- a slot id is set for that slot.

Wiring: `gs_tools` `AdGate::slots()` now delegates to `gs_ads.gate` when gs_ads is installed
(tool hub and tool page slots). Demo and wiki pages get a top and bottom slot from
`AdsHooks::preprocessPage` through the same gate. The script is attached in
`AdsHooks::pageAttachments` through the same gate.

Slots: 2–3 manual, fixed-height units (top 100px, middle 280px, bottom 280px by default) with
the height reserved on the container when live, so there is no layout shift. The markup is a
plain `<ins class="adsbygoogle">` with a fixed height and `data-full-width-responsive="false"`.
No Auto ads, vignettes or anchor ads are requested from code; keep them OFF in the AdSense UI too.

### Exclusion list (defaults)

- The globe app (`/app`, `/globe`, embeds; the app itself lives in a separate deploy and never loads ads from here)
- `/tools/nuclear-blast-radius`, `/demo/nuclear`, `/demo/nuclear-*`, and any path containing a sensitive word (nuclear, Hiroshima/Nagasaki, memorial, …)
- `/demo/history-*` (casualty-heavy history; flagged, off unless allowed)
- `/l`, `/l/*` (all landings, including `/l/for-*` persona pages)
- `/pricing`, `/subscribe/*`
- `/user`, `/user/*`, `/admin`, `/admin/*`
- `/privacy`, `/terms`, `/cookies`, `/about`, `/contact`
- Signed-in paying Members everywhere

### Consent (placeholder, no CMP added)

No third-party CMP is installed. Google's own certified CMP is configured inside AdSense
(**Privacy & messaging**): the European regulations message (IAB TCF v2.3, EEA/UK/Switzerland)
and the US state regulations message. It is served by the AdSense tag itself, so there is
nothing to embed here. Until Lee sets "Consent" to "Google certified CMP published", the gate
never loads the ad script. To use a different certified CMP, set Consent to "Another certified
CMP" and implement `hook_gs_ads_consent_alter()`.

### Legal pages

Copy is plain and honest ("world dangers by the numbers", free and open source first).
The privacy page discloses Google and third-party advertising cookies and personalized ads, and
links [Google Ads Settings](https://adssettings.google.com), aboutads.info and
[How Google uses information from sites or apps that use its services](https://policies.google.com/technologies/partner-sites).
Placeholders: `[site_name]`, `[entity_name]` (falls back to the site name),
`[contact_email]`, `[postal_address_line]` (empty unless set). Any `[TODO: …]` text is stripped
before rendering; owner to-dos live only in `gs_ads.settings:todo` and on the admin form.

## Steps for Lee

1. **AdSense account:** already exists (publisher id `pub-7810847213099722`, set as default).
   Add the site(s) in AdSense → Sites. The site AdSense reviews must be the root domain.
2. **Publisher id:** already in config. To change it, edit `/admin/config/system/gs-ads` or set
   the Fly secret `GS_ADSENSE_PUBLISHER_ID`, then `drush cr`.
3. **Consent:** in AdSense → Privacy & messaging, create and publish the European regulations
   (TCF v2.3) message and the US state regulations message for the site. Then set Consent to
   "Google certified CMP published".
4. **Ad units:** create 2–3 display ad units (fixed size, not responsive auto), paste their slot
   ids into the settings. Keep Auto ads, vignettes and anchor ads off in AdSense.
5. **App root `/ads.txt`** (see below).
6. **Legal details:** confirm the contact email (placeholder `hello@globalstatus.app`), and add the
   legal entity name and a postal address only if you want them published.
7. **Turn on:** tick "Show ads" and set the Fly secret `GS_ADS_ENABLED=1`, then `drush cr`.
   Either one alone does nothing.

## App root domain /ads.txt (not done here)

ads.txt must be at the root of the domain that shows the ads. If ads ever run on pages served from
`globalstatus.app` (the app deploy, not this CMS), the app must serve `https://globalstatus.app/ads.txt`
with exactly:

```
google.com, pub-7810847213099722, DIRECT, f08c47fec0942fa0
```

Options for the app (separate repo/deploy, untouched by this work): a static `ads.txt` file at the web
root, or a proxy of `/ads.txt` to this CMS route. Subdomains (`www.`) should serve or redirect to the same
file. Do not add it to staging hosts that are not meant to be monetised.

## Tests

`vendor/bin/drush php:script tests/ads/ads-test.php` on a fresh install with gs_ads enabled. Covers routes
(200), default-off gate, every exclusion, no script while off, each switch alone not enough, ads.txt with
and without an id (and env override), sitemap entries with PyrateRadio, no restricted acronym, NUKEMAP absent
from titles and meta, robots.txt unchanged.
