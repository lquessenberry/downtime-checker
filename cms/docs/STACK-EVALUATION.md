# Global Status: stack, code and marketecture evaluation

Written in the overnight CMS run (t128u/t129u), Sun Nov 29 – Mon Nov 30, 2026 (America/Chicago).
Scope: the staging line only. That's `stage/globalstatus` deployed to Fly `globalstatus-stage`, and `stage/cms` deployed to Fly `globalstatus-cms-stage`.
Production (`feat/globalstatus-prod`, which auto-deploys to GoDaddy) and Will's upstream were not touched.
File references are to `stage/globalstatus` @ 4f02a51 (app) and `stage/cms` @ 319c056 (CMS) unless noted.

## 0. Summary

- **The direction is sound.** Drupal works as an editor-only back office that publishes a static, hashed export, and the globe keeps reading static files. A CMS outage can't break the app, and visitors never hit PHP for catalog data.
- **Biggest risks before charging money:**
  1. **Licensing.** EOX Sentinel-2 is non-commercial, and HealthMap's terms limit reuse.
  2. **No app sign-in.** Plan tiers can't gate anything yet.
  3. **No payment processor or mail provider.** Both are by design until Lee decides.
  4. **CMS tests aren't in CI.**
- **Biggest wins available now:**
  - Done tonight: the CMS export is mirrored onto the app volume (#267, live on stage as app v78). That removes the 6.2 s cold-wake gap.
  - Retire the 209 KB bundled `extra-layers-registry.js` from the critical path once the mirror has run for a week.
  - Split `router.php`/`poll-lib.php` per upstream, driven by the CMS endpoint and job lists.

## 1. What runs today

| Piece | What it is | Where | Notes |
|---|---|---|---|
| App front end | Hand-written HTML/JS globe on CesiumJS (vendored). `index.html` 1,669 lines / 133 KB, `cesium.js` 5,063 lines / 193 KB, 41 first-party JS files | Fly `globalstatus-stage`: 1 FrankenPHP machine (shared-cpu-1x, 512 MB), volume `gsa_data` at `/app/public/data` | Caddy serves precompressed static files (`deploy/frankenphp/Caddyfile`). There is no bundler |
| App back end | `router.php` (2,319 lines, 24 routes, upstream proxies with parsers) and a CLI poller (`poll-runner.php` 662 + `poll-lib.php` 4,328 + `poll-cache.php` ~620 lines) | Same machine. `deploy/frankenphp/start.sh` runs the poller loop in the background | The poller writes snapshots to the volume. Caddy serves them with ETag/304 and `/api/manifest` |
| CMS | Drupal 11, minimal profile, SQLite on a Fly volume, FrankenPHP | Fly `globalstatus-cms-stage`: 1 machine that auto-stops, volume at `/data` | Custom code: gs_core (3,032 lines), gs_billing 881, gs_crm 648, gs_support 379, gs_wiring 338, gs_marketing 274, gs_admin_ux 246, gs_privacy 219, plus the gs_admin theme |
| App ↔ CMS | `drush gs:export` writes `/api/v1/` (20 hashed files, 2.7 MB raw, about 466 KB gzip; boot set 42 KB gzip). `gs-cms-loader.js` adopts it from the next visit. The poller reads cadences from `runtime.json` | | Bundled catalogs always remain as the fallback (`gs-cms-loader.js` header) |
| Rust/WASM | `rust/` workspace; CI runs fmt, clippy, tests and a WASM size budget | CI only | Bevy work is parked on `rust/later` |
| CI | GitHub Actions: Web/PHP/Python checks, Rust, WASM, Copilot review gate | | The Copilot gate fails on every PR while Copilot is off (until Dec 1). CMS suites run locally only (§3.5) |

## 2. What Drupal manages now (as of tonight)

Lee's bar (t129u): *"every thing that can be managed by the user for the app to be managed in Drupal."* Item-by-item status is in `cms/docs/WIRING-INVENTORY.md`.

- **Catalog (gs_core):** 617 layers, including the 48 per-simulator layers that were kept. Also 2,804 pins, 81 simulators, 313 data sources, 230 providers, 302 regions, 4 plan tiers, 20 licenses and 54 topics.
  - **LIVE on stage:** the registry, groups, pins, simulators and credits.
- **Wiring (gs_wiring):** 42 endpoints, 30 jobs, 611 streams, 2,586 playlists, 9 basemaps, 12 feature flags, 59 UI strings, 1,215 grid targets, 119 resources and 7 feeds.
  - **LIVE on stage:**
    - poller cadences (#260);
    - the welcome-picker text and page title (#265, #266);
    - basemap credit, URL and zoom cap (#265).
  - **Exported, but no app consumer yet:** feature flags, through the `GsCms.flag()` API.
- **Support and wiki (gs_support):**
  - 17 wiki pages: the PyrateRadio pages are public, the ops pages are staff-only.
  - 8 help articles.
  - Private tickets from `/support/new`, with a honeypot, a flood limit and hashed IPs.
- **CRM, inbound funnel and ABM (gs_crm):**
  - Records: contacts, organizations, opportunities, campaigns, touchpoints, ABM lists, and `/go/{slug}` forms that capture UTM tags and the referrer host.
  - Scoring: lead and ABM scoring, with MQL at 30 points (`gs_crm/src/Crm.php:27`).
  - Attribution: first touch, last touch and linear.
  - Signed unsubscribe links and a retention purge.
- **Billing (gs_billing):**
  - Records: plans, subscriptions, invoices, payments and coupons.
  - Public pages: `/pricing`, `/subscribe/{plan}` and a signed cancel link.
  - Renewals and a 14-day grace period run on cron. A subscriber's tier follows their subscription.
  - MRR and revenue report.
  - Payment methods are test and manual only. **No plans exist yet**, so `/pricing` is empty until staff add them.
- **Marketing (gs_marketing):**
  - Landing pages at `/l/{slug}`, with SEO and Open Graph tags, canonical URL and a noindex switch.
  - A private content calendar.
  - `/sitemap.xml`.
  - A first-party funnel dashboard built from CRM touchpoints.
- **Privacy (gs_privacy):**
  - Private areas (support, crm, marketing, billing) enforced by node grants.
  - Private bundles are never in JSON:API or the export. Verified on v8: all return 404.

**Kept out of Drupal on purpose:** secrets and keys (Fly secrets), Fly infrastructure, `.github/workflows`, Will's simulator code (`sims/`), and per-camera rows (fetched live).

## 3. Code quality and tech debt

1. **`router.php` mixes routing, proxying, caching and per-upstream parsing in one file.**
   - Example: HealthMap at `router.php:2218` goes through the shared `outbreak_fetch()` (`router.php:2071`).
   - Fix: give each upstream its own file behind a small interface, and generate the allow-list from the CMS `gs_endpoint` rows (42 rows already carry method, kind, cache seconds and the filling job).
2. **`poll-lib.php` (4,328 lines)** has the same problem. Cadences now come from the CMS (`poll-cache.php:147`), but fetch and parse are still hard-coded per source.
3. **There is no build step.**
   - `index.html` (133 KB) and `cesium.js` (193 KB) are hand-maintained. Cache-busting is a manual `?v=` string in `index.html`.
   - A light ES-module split plus a content-hash step would remove that manual step and let layer code lazy-load.
4. **`extra-layers-registry.js` (209 KB) duplicates the CMS `registry.json`** (23 KB gzip). Once the mirror has run on stage for a week, load the bundled copy only on a mirror or CMS miss.
5. **The CMS suites are not in CI.**
   - That's 205 PHP checks: wiring 48, support 31, crm 41, billing 57, marketing 28. Plus app-api 100, parity 76 and adapter 8, and about 280 Playwright checks (281 passed tonight).
   - `.github/workflows` was deliberately left alone. Recommendation: a CMS job running `scripts/install-test.sh` plus the PHP suites (about 4 minutes), with Playwright nightly.
6. **Generated config.**
   - Bundles, fields and help come from `cms/scripts/module_specs.py` and the `build_*.py` scripts. That keeps help on every field consistent.
   - Hand-edits to the YAML will drift, so always regenerate (EDITOR-GUIDE.md).
7. **Module installs rebuild node access on the whole site.**
   - On v8, the boot `updb` ran two rebuilds (11006, 11007) over about 10k nodes. The first boot of that image took about 3.3 minutes on shared-cpu-1x, and the CMS was 503 meanwhile.
   - Fix: batch future module installs into one update, or run `node_access_rebuild(TRUE)` in batch mode.
8. **SQLite on one volume** is right for an editor-only CMS at this size (about 58 MB). Move to Postgres only if editors grow beyond a handful, or the public portal pages start getting real traffic.
9. **Operational gotcha.** The `app-wt` clone's fetch refspec tracked only `feat/globalstatus-prod`, which produced one stale build tonight (Fly v76, never rolled out). Deploy scripts should check out the exact SHA they label.

## 4. Security and licensing

| Item | Where | Risk | Action |
|---|---|---|---|
| Mapbox public token (`pk.`) | `globalstatus/geocoder.js:25` | Public by design; abuse = quota/bill | Confirm a URL restriction to the app domains in the Mapbox dashboard (needs Lee's sign-in) |
| Cesium ion token | `globalstatus/cesium-ion-config.js:4` | Public by design (Will's token, accepted as-is) | Confirm allowed-URL restriction in the ion dashboard |
| EOX Sentinel-2 cloudless | `globalstatus/cesium.js:248` (`tiles.maps.eox.at`), CMS basemap `sentinel` (license `cc-by-nc-sa-4-0`) | **Non-commercial only.** Conflicts with paid plans | Before charging: buy an EOX commercial licence, or turn the `sentinel` basemap off in Drupal (now possible, #265) |
| HealthMap alerts | `router.php:2218` | Terms limit commercial reuse and automated access | Ask for permission, or put it behind a non-commercial flag before paid launch |
| No Content-Security-Policy | `deploy/frankenphp/Caddyfile` header block | XSS would have no second line of defence | Add a report-only CSP first. Many tile and feed origins need allow-listing |
| CMS-sourced text in the app | `welcome.js` `cmsText()` escapes; `gs-cms-loader.js` accepts only strings ≤ 400 chars and https tile templates | Low | Keep every new consumer on `GsCms.str()` + escape |
| Public forms | `/go`, `/subscribe`, `/support/new` | Spam | Honeypot, hourly flood limit on salted daily-rotated IP hashes. Raw IPs are never stored |
| Payments | gs_billing `GatewayInterface` (test/manual) | — | Use a hosted checkout plus webhooks for any real processor, so the CMS never touches card data (PCI SAQ A) |
| Crime layers | catalog | Doxxing risk | Opt-in, county level only (policy kept) |

No secrets are in either branch. Keys live in Fly secrets and `/home/box/.geo-keys/` on the build box, and are never committed.

## 5. Performance

- **CMS cold wake: 6.2 s** (it was about 18 s before #257). Warm requests take 0.07 s.
  - The loader's fetch timeout is 4 s (`gs-cms-loader.js:28`). So the first visitor after the CMS has gone idle got bundled catalogs, and every visitor's idle-time fetch could wake the CMS machine.
- **Fixed by #267 (CMS export mirror, live on stage as app v78):**
  - The poller mirrors the export onto the app volume at most hourly. Each file is checked against its xxh128 hash, and `app-config.json` is written last.
  - Caddy serves the mirror same-origin at `/cms/v1/`: hashed files are immutable, and the entry file is cached for 60 s.
  - Visitors never wait on, or wake, the CMS.
  - Trade-off: an edit in Drupal reaches the app within about an hour (`GS_CMS_MIRROR_TTL`, 5-minute minimum), plus the next visit.
- **Export:** about 300 ms to build. 42 KB gzip is needed at boot, and the rest loads lazily (pin packs).
- **Poller:** cadence floors are 300 s, or 900 s for mil and jamming, with a cap of one day. The CMS refuses faster values with a plain message, and adsb.lol's budget of 500 requests a day is enforced on the job.

## 6. Marketecture

**Positioning:** "World dangers by the numbers." One globe that puts live hazards (quakes, weather, fires, outages, aircraft and ships, conflict) next to simulators (nuclear, disease, chem/bio) and community signals (SDR, mesh). Everything is sourced and credited, FOSS first.

**Audiences, from most to least likely to pay:**
1. Preparedness-minded individuals and families (simulators, alerts near you).
2. Radio, SDR and mesh hobbyists (PyrateRadio wiki, scanner streams, WebSDR, community feed).
3. Newsrooms, educators and researchers (sourced layers, credits, history packs).
4. Small emergency-management, insurance and risk teams (multi-hazard view; the future data-as-a-service tier).

**Tiers (CMS plan tiers today; prices are suggestions to test, not decisions):**

| Tier | What | Suggested test price |
|---|---|---|
| Free | Every layer visible; free layers on; simulator preview videos | $0 |
| Try once | One full run per simulator | $0 (email capture → CRM lead) |
| Member | All layers and simulators, no ads, alerts | $5–8/mo or $48–72/yr |
| Data partner | Normalized feeds via API (DaaS) | Custom (sales-led, ABM) |

**Funnel:**
1. Landing page `/l/…`, social or search.
2. Inbound form `/go/…` or `/pricing`.
3. Trial or subscription (`/subscribe/{plan}`).
4. Customer.

Each step writes a CRM touchpoint with UTM tags and the referrer host. The funnel dashboard (`/admin/reports/gs-marketing`) shows the steps, step-to-step conversion and channels from first-party data only.

**ABM:**
- Target accounts are organizations at tier Target, grouped in ABM lists with focus scores. The CRM's ABM report lists warm accounts.
- Starting segments for Data partner: county and state emergency management offices, regional newsrooms, and university hazard and geography programs.

**Channels:**
- X (posts of notable events, with a link to a landing page).
- Ham, SDR and prepper communities (wiki pages as entry points).
- SEO, through the sitemap, help and wiki pages.
- A newsletter, once a mail provider exists.

**Analytics:**
- First party only: CRM touchpoints, plus a planned consent-gated beacon (`gs_analytics_event` model: hashed session, country only, 400-day purge). It isn't wired yet, and the `first-party-analytics` flag is off.
- No third-party trackers.

**Gaps:**
- The app has no sign-in, so tiers can't gate anything.
- No mail provider, so there are no receipts, newsletters or alerts.
- No payment processor.
- App visits don't write touchpoints yet.

## 7. Prioritized roadmap

1. **Before any paid plan:** fix the licensing (EOX, HealthMap, and the free-text licence notes on about 60 sources). Decide the payment processor and the mail provider.
2. **Watch the export mirror** on stage (live since v78) for a week (`/api/poll-status`, plus the `cms-mirror` lines in the poller log).
3. **App sign-in:** Drupal as the OAuth2/OIDC provider (for example simple_oauth, GPL), so plan tiers can gate simulators and layers. `gating-enforced` stays off until then.
4. **Payments:** add a `StripeGateway` (or a Paddle one) behind the existing `GatewayInterface`, using hosted checkout and webhooks, with keys in Fly secrets. Start in test mode.
5. **CMS tests in CI**, and a stage-to-prod promotion checklist (PR #125 and the stage branches).
6. **Retire `extra-layers-registry.js` from the critical path.** Wire feature-flag consumers (news, top-10, analytics beacon) as those features land.
7. **Split `router.php`/`poll-lib.php` per upstream**, driven by the CMS endpoint and job lists. Add a report-only CSP.
8. **Remaining inventory items** (WIRING-INVENTORY.md):
   - stream and playlist overrides (hide, rename, move) applied by the app;
   - news feeds, once verified;
   - icons, after PR #198;
   - county import, only if the crime layers need it.

## 8. Open decisions for Lee

- **Payment provider:** Stripe Billing or Paddle (merchant of record, handles VAT). Also whether to sell yearly plans at launch.
- **Mail provider** for receipts, cancel links and newsletters.
- **EOX:** license it or switch it off. **HealthMap:** ask permission or restrict it.
- **Prod promotion:** PR #125 and when the `stage/*` lines go to `feat/globalstatus-prod`. Nothing tonight touched prod.
- **Mirror freshness:** hourly is the default. Faster means the CMS machine wakes more often, which costs a little machine time.
- **Drupal Commerce vs. gs_billing:** gs_billing for now. commerce_recurring is beta-only, and Commerce 3 needs bcmath.
- **Webform vs. `/go` forms:** ours are enough unless marketers need drag-and-drop forms.
