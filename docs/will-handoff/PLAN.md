# Will handoff plan

Written Dec 14, 2026 (CST). 52 work items, WH-01 to WH-52 (WH-36 to WH-52 added Dec 14 after the Signal thread with Will). Status lives in [TRACKER.md](TRACKER.md); rules in [RULES.md](RULES.md).

**Owners**

- **Will**: a step only Will (the person) can do, like accepting an invite or answering a question.
- **Will's bots**: Will's AI coding bots build it, through PRs on Lee's fork.
- **Lee**: Lee's lane (the CMS, marketing). Will's bots may propose a PR when the item says so; Lee reviews and deploys.
- **Lee decides**: blocked until Lee answers. Bots don't guess or pick a default.

**Ground rules for the plan**

- Will owns layers, add-ons and data; the CMS (Lee) packages, markets and gates them. Packaging and pricing are Lee's call.
- Reuse GlobalStatus code. Never fork or rewrite a feature that already exists.
- Every PR names its WH ID in the title (for example `WH-17: gate video-analytics and speed-camera data`) and updates TRACKER.md.
- Order: Phase 0 first. Within a phase, work top to bottom unless the dependencies say otherwise. Items owned by Will's bots with no blocked dependency can run in parallel.

## Start-here order for Will's bots

1. WH-04 (onboarding), then WH-15 (catalog keys). Most later items depend on WH-15.
2. In parallel: WH-06 (GoDaddy inventory), WH-11 (domains), WH-18 (unwired endpoints), WH-25 (radio layer).
3. Then: WH-16, WH-17, WH-21, WH-08, WH-22, WH-26.
4. Dec 14 update, Will's own queue: WH-43 (Mapillary), WH-44 (Crime), then WH-36 (noglobe). Lee sets the final order in WH-48.
5. Blocked until Lee answers: WH-13/WH-40, WH-19, WH-29, WH-36.

## Phase 0: Access and onboarding

### WH-01

**Accept the Fly org invite and verify access**

- **Owner:** Will
- **Depends on:** none
- **What:** Accept the invite to the shared Fly org **Global Status** (slug `global-status`) sent to will.c.casey@gmail.com on Dec 14, 2026. Install `flyctl`, log in, and look around read-only.
- **Done when:** Will shows as a member of `global-status`. `flyctl apps list --org global-status` lists the six apps. `flyctl status -a globalstatus-stage` works. No changes made.
- **Files and endpoints:** Fly dashboard https://fly.io/dashboard/global-status
- **Draft issue:** [issues/WH-01.md](issues/WH-01.md)

### WH-02

**Set up billing on the Global Status Fly org**

- **Owner:** Lee decides
- **Depends on:** none
- **What:** Fly says new orgs start on Pay As You Go and asks for a credit card to enable deployment. No card is on the new org yet, so deploys to the moved apps may fail until this is done.
- **Done when:** Lee has added billing (or decided otherwise) and a test `flyctl deploy` of an existing app is not blocked by billing.
- **Files and endpoints:** https://fly.io/dashboard/global-status/billing

### WH-03

**Accept the AdSense invite (read-only to start)**

- **Owner:** Will
- **Depends on:** none
- **What:** Accept the AdSense user invite for publisher `pub-7810847213099722`. Site globalstatus.app is under review. Don't change ad settings, turn on Auto ads, or create units without Lee.
- **Done when:** Will can see the AdSense account. No settings changed.
- **Files and endpoints:** AdSense; `cms/docs/ADSENSE.md`

### WH-04

**Bot onboarding: read the pack and set up a working clone**

- **Owner:** Will's bots
- **Depends on:** none
- **What:** Read README.md, RULES.md, PLAN.md and the CMS docs listed in README. Clone Lee's fork, fetch all branches, and confirm you can run the globe locally and the CMS with DDEV (`cd cms && ddev start && ddev gs-seed`) or `scripts/install-test.sh`.
- **Done when:** A short note in TRACKER.md (WH-04 row) confirming the bot read the pack, which branches it uses, and that the local globe and CMS run.
- **Files and endpoints:** `docs/will-handoff/*`, `cms/README.md`
- **Draft issue:** [issues/WH-04.md](issues/WH-04.md)

### WH-05

**Agree on GitHub tracking: label and issues**

- **Owner:** Lee decides
- **Depends on:** WH-04
- **What:** Approve creating the `will-handoff` label (plus `lane:will`, `lane:lee-cms`, `lee-decides`, `blocked`) on Lee's fork and posting the draft issues in `docs/will-handoff/issues/`. Until then, TRACKER.md is the tracker.
- **Done when:** Lee says yes or no. If yes, labels exist and each posted issue links back to its WH ID and the TRACKER row gets the issue number.
- **Files and endpoints:** `docs/will-handoff/TRACKER.md`, `docs/will-handoff/issues/`

## Phase 1: Move production off GoDaddy onto Fly

### WH-06

**Inventory the GoDaddy production setup**

- **Owner:** Will's bots
- **Depends on:** WH-04
- **What:** Write down everything prod depends on at GoDaddy: cron jobs and what they run, PHP version and extensions, `.htaccess` rewrites and redirects, writable data folders and caches, email, SSL, and every DNS record for globalstatus.app (including Resend and AdSense records). Will has the GoDaddy access; bots work from what Will exports. No credentials in the doc.
- **Done when:** `docs/will-handoff/godaddy-inventory.md` lists crons, rewrites, data paths, PHP settings and DNS records (names and types, no secrets), each marked as covered or not covered by the Fly poller on `globalstatus-stage`.
- **Files and endpoints:** `globalstatus/router.php`, `globalstatus/.htaccess` (if any), `deploy/frankenphp/`, `poll-runner.php`
- **Draft issue:** [issues/WH-06.md](issues/WH-06.md)

### WH-07

**Answer the prod front-door questions (Cloudflare proxy)**

- **Owner:** Will
- **Depends on:** none
- **What:** Lee picked a Cloudflare front proxy so the CMS is the front door of globalstatus.app and the globe sits at `/globe`. Three questions for Will: who controls globalstatus.app DNS at GoDaddy and is moving it to Cloudflare OK; please don't add app paths that collide with the CMS paths (`/`, `/l/*`, `/tools`, `/demo/*`, `/wiki`, `/help`, persona and legal pages, `/pricing`, `/user/*`, `/admin/*`, `/api/v1/*`, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/ads.txt`); and does anything in the GoDaddy/Apache setup break behind a proxy?
- **Done when:** Will's answers recorded in TRACKER.md notes or a reply on the issue once posted.
- **Files and endpoints:** Draft issue `issues/WH-07.md`
- **Draft issue:** [issues/WH-07.md](issues/WH-07.md)

### WH-08

**Plan prod on Fly (draft for Lee)**

- **Owner:** Will's bots
- **Depends on:** WH-06, WH-07
- **What:** Draft how production moves from GoDaddy to Fly using the proven staging pattern (FrankenPHP + poller, `fly.frankenphp.toml`, change-only snapshots). Cover the app name, region, volume size, memory, cost, secrets (names only), cutover steps and rollback. **Creating any new Fly app, machine, volume or IP needs Lee's yes**, so this is a document, not a deploy.
- **Done when:** `docs/will-handoff/prod-on-fly.md` with a cost line per resource and an explicit list of the Fly commands that need Lee's approval.
- **Files and endpoints:** `deploy/frankenphp/`, `fly.frankenphp.toml`, `cms/docs/FLY-DEPLOY.md`
- **Draft issue:** [issues/WH-08.md](issues/WH-08.md)

### WH-09

**Move globalstatus.app DNS to Cloudflare and proxy**

- **Owner:** Lee decides
- **Depends on:** WH-07, WH-08
- **What:** DNS move plus a Cloudflare rule or Worker that sends CMS paths to the CMS origin and everything else to the globe origin (GoDaddy first, Fly after cutover).
- **Done when:** Lee approves; Will (DNS holder) moves DNS; prod serves the CMS at `/` and the globe at `/globe` with no change to app share links.
- **Files and endpoints:** Lee's draft ask to Will (summarized in WH-07)

### WH-10

**Cut prod over to Fly and retire the FTP deploy**

- **Owner:** Lee decides
- **Depends on:** WH-02, WH-08, WH-09
- **What:** Switch the globe origin from GoDaddy to the approved Fly app, watch it, then retire the FTP deploy. Workflow files are never edited by bots; Lee makes the `.github/workflows` change.
- **Done when:** globalstatus.app served from Fly for 7 days with no regressions; FTP deploy disabled by Lee; GoDaddy kept until Lee cancels it.
- **Files and endpoints:** `.github/workflows/deploy-production-ftp.yml` (Lee only), `scripts/ftp_prod.py`

## Phase 2: Domains, segmentation and the sims site

### WH-11

**Confirm every domain and who holds it**

- **Owner:** Will's bots
- **Depends on:** none
- **What:** Fill in the ownership column in DOMAINS.md: the name of Will's simulators domain, who holds quietearth.us, every other domain Lee and Will own, the registrar and where DNS lives. Ask Will; don't guess.
- **Done when:** DOMAINS.md has no "unknown" ownership rows, or each remaining one says who was asked.
- **Files and endpoints:** `docs/will-handoff/DOMAINS.md`
- **Draft issue:** [issues/WH-11.md](issues/WH-11.md)

### WH-12

**Sign off the domain-to-category map**

- **Owner:** Lee decides
- **Depends on:** WH-11
- **What:** Lee (with Will) confirms or changes the DRAFT map in DOMAINS.md, including where the Nuke and Chem/Bio simulators live and whether the sims domain runs AdSense.
- **Done when:** DOMAINS.md DRAFT banner removed by Lee's say-so.
- **Files and endpoints:** `docs/will-handoff/DOMAINS.md`, `cms/docs/feature-catalog.md`

### WH-13

**Simulators domain: one clean sims-only front, reusing GlobalStatus code**

- **Owner:** Will's bots
- **Depends on:** WH-11, WH-12
- **What:** Will's "global Sims" site: one clean page with only simulators. Reuse `globalstatus/` simulator code (`*-sim.js`, `*-history.js`, `sim-common.js`, `globalstatus/sims/`) by serving it, not copying it. Hosting on the existing staging pattern first; a new Fly app needs Lee's yes. Copy and SEO come from Lee.
- **Done when:** A staging URL shows the confirmed set of simulators; the simulator files are the same files as GlobalStatus (no fork); no ads; no NUKEMAP in titles or meta; nuke and chem/bio placement follows WH-12.
- **Files and endpoints:** `globalstatus/*-sim.js`, `globalstatus/sims/`, `globalstatus/index.html`
- **Draft issue:** [issues/WH-13.md](issues/WH-13.md)

### WH-14

**Multisite Domain-module work (CMS side)**

- **Owner:** Lee
- **Depends on:** Lee's 11 architecture decisions
- **What:** **Lee's lane (CMS).** Steps 2 to 10 of the multisite migration path: packages and add-ons as data, catalog import, site context, Domain modules, ads by site, discovery by site, QuietEarth as a host, real add-ons, production hosts. Will's bots don't build this; they review the globe side (WH-15).
- **Done when:** Per the migration path in `cms/docs/multisite-architecture.md`.
- **Files and endpoints:** `cms/docs/multisite-architecture.md`, `gs_ads`, `gs_quietearth`, `gs_auth`

### WH-15

**Check catalog feature keys against Will's real keys; agree token claims**

- **Owner:** Will's bots
- **Depends on:** WH-04
- **What:** Multisite decision 11. Go through `cms/docs/feature-catalog.csv` (380 rows) and confirm each row maps to a real layer, simulator or tool key in `globalstatus/` (`extra-layers-registry.js`, `community-layers.js`, `index.html` sidebar ids). Report mismatches. Review the JWT claims the globe reads (`pk` today; a `site` claim is proposed).
- **Done when:** `docs/will-handoff/catalog-keys.csv` with columns `catalog name, layer key, found (yes/no), note`, and a short note on the claims the globe will read.
- **Files and endpoints:** `cms/docs/feature-catalog.csv`, `globalstatus/extra-layers-registry.js`, `globalstatus/cesium.js`, `gs_auth/src/TokenIssuer.php`
- **Draft issue:** [issues/WH-15.md](issues/WH-15.md)

## Phase 3: Catalog fixes, add-ons and packaging

### WH-16

**Dead id `ntsb-aviation-accidents` in the Sky package**

- **Owner:** Will's bots
- **Depends on:** WH-15
- **What:** The Sky package in `Packages.php` locks `ntsb-aviation-accidents`, which matches no layer in `globalstatus/`. Find the real key for the aviation accident layer (or confirm it doesn't exist), and open a PR that fixes the key. Which package it belongs to stays as Lee built it.
- **Done when:** PR replaces the dead key with the real one (or removes it with Will's note); `packagesFor()` resolves it; Lee reviews.
- **Files and endpoints:** `cms/web/modules/custom/gs_auth/src/Packages.php`
- **Draft issue:** [issues/WH-16.md](issues/WH-16.md)

### WH-17

**Gate the ungated Atlas and speed-camera data files**

- **Owner:** Will's bots
- **Depends on:** WH-15
- **What:** The Caddy `@gsLocked` matcher already sends every `/layers-data/alpr/*` request to `/gs-front/authz`, but `Packages::dataPaths()` maps only 10 of the 11 Atlas of Surveillance files plus ALPR, CCTV, sirens and jails. Two files are missing from `dataPaths()`, so authz treats them as open: `/layers-data/alpr/video-analytics.json` (layer `atlas-video-analytics`, covered by `atlas-*` in the Response package) and `/layers-data/alpr/speed-cameras.json.gz` (layer `speed-cameras`, in the Response and Roads packages). Confirm the paths from `extra-layers-registry.js` and open a PR that adds them to `dataPaths()`.
- **Done when:** Both paths return 401/403 without an entitled `gs_at` cookie and 200 with one on staging (after Lee deploys); gating tests updated and run locally.
- **Files and endpoints:** `gs_auth/src/Packages.php` (`dataPaths()`), `cms/docker/front/authz.php`, `globalstatus/extra-layers-registry.js`
- **Draft issue:** [issues/WH-17.md](issues/WH-17.md)

### WH-18

**Wire or retire `api/designations`, `violence`, `zones`, `claims`**

- **Owner:** Will's bots
- **Depends on:** WH-04
- **What:** These four JSON endpoints exist (served by Caddy on staging, `router.php` on prod) but no layer or panel reads them. Will decides: wire each into a layer (then it joins the catalog) or retire it. Designations names officially sanctioned individuals, which Lee approved (Nov 22, 2026).
- **Done when:** Each endpoint either has a layer in the sidebar with credits and a catalog row proposed to Lee, or is marked retired in `docs/DATA-SOURCES.md`.
- **Files and endpoints:** `globalstatus/api/designations.json`, `violence.json`, `zones.json`, `claims.json`, `globalstatus/router.php`
- **Draft issue:** [issues/WH-18.md](issues/WH-18.md)

### WH-19

**Replace the placeholder add-ons with Will's real features**

- **Owner:** Will's bots
- **Depends on:** WH-15, Lee's 26 decisions
- **What:** `Addons.php` has three placeholders (`qe-briefings`, `qe-night-frame`, `qe-dossiers`). Will proposes which of his existing features become subscriber-only add-ons (likely from the QuietEarth and Lee-to-decide rows). Lee picks. Then a PR swaps the placeholders for Will's feature keys, with Will's own one-line descriptions (Lee edits the marketing wording).
- **Done when:** PR changes `Addons::all()` to real feature keys Lee approved; `tests/quietearth/qe-test.php` passes; non-subscribers still never see add-ons.
- **Files and endpoints:** `gs_auth/src/Addons.php`, `gs_auth/src/AddonDrip.php`, `tests/quietearth/`
- **Draft issue:** [issues/WH-19.md](issues/WH-19.md)

### WH-20

**Package the 307 unpackaged features**

- **Owner:** Lee decides
- **Depends on:** WH-15, WH-12
- **What:** 307 of 380 catalog rows are in no package and open to everyone (including the Nuke and Chem/Bio simulators, all live cams and all natural-hazard simulators). Lee decides what stays free and what joins which bundle. Will's bots supply layer keys and data paths so the decision can be applied.
- **Done when:** Lee's packaging list; `Packages.php` updated in a CMS PR that keeps every layer Will already has in a package.
- **Files and endpoints:** `gs_auth/src/Packages.php`, `cms/docs/feature-catalog.csv`

## Phase 4: The API layer under the CMS

### WH-21

**Feature registry API the CMS can bundle from**

- **Owner:** Will's bots
- **Depends on:** WH-15
- **What:** One machine-readable list of every feature: key, type (layer, plot, sim, historic map, novelty map, tool), menu, data URLs, source, licence and credit. Generate it from the registries that already exist (`extra-layers-registry.js`, `community-layers.js`, `/api/catalog`) rather than hand-maintaining a second list.
- **Done when:** `GET /api/features` (static JSON, served by Caddy on staging and `router.php` on prod) lists every feature; a test fails if a sidebar toggle has no entry; CMS can import it (catalog step 3).
- **Files and endpoints:** `globalstatus/router.php`, `globalstatus/api/`, `globalstatus/extra-layers-registry.js`, `scripts/`
- **Draft issue:** [issues/WH-21.md](issues/WH-21.md)

### WH-22

**Server-side data paths for layers loaded straight from third parties**

- **Owner:** Will's bots
- **Depends on:** WH-21
- **What:** Layers whose data the browser fetches directly from a third party can only be locked in the UI. For layers Lee packages, add a cached server route (poller snapshot, like the other live layers) so the CMS can gate the data URL.
- **Done when:** Each packaged layer has a first-party data URL listed in WH-21's registry; no new paid sources; poll cadence within the agreed limits (5 min minimum; aircraft 3 min under 500 adsb.lol requests a day).
- **Files and endpoints:** `poll-runner.php`, `globalstatus/router.php`, `deploy/frankenphp/Caddyfile`
- **Draft issue:** [issues/WH-22.md](issues/WH-22.md)

### WH-23

**Stop the globe shell waking the CMS on every load**

- **Owner:** Lee
- **Depends on:** WH-04
- **What:** **CMS lane.** The CMS front shell's `globe-nav.js` calls `/gs-auth/session` on every globe load, which wakes the auto-stopped CMS machine (~9 s cold start). Call it only when a session cookie is present, and cache anonymous responses at Cloudflare. Will's bots only need to know that the globe itself doesn't call the CMS.
- **Done when:** Anonymous globe loads make no `/gs-auth/session` request; signed-in loads still get the token and locked layers still unlock.
- **Files and endpoints:** `cms/docker/front/assets/globe-nav.js`, `cms/docker/front/authz.php`

### WH-24

**Per-site app config for the globe (only if Lee chooses it)**

- **Owner:** Lee decides
- **Depends on:** Multisite decision 5
- **What:** Recommended: the globe keeps every feature on both brands and only marketing differs. If Lee instead wants QuietEarth-flagged features hidden on globalstatus.app, the globe needs to read a `site` claim or per-site config. Will builds it only if Lee picks that option.
- **Done when:** Lee's decision recorded; if built, a `site` switch hides only the listed keys.
- **Files and endpoints:** `globalstatus/cesium.js`, `gs_auth/src/TokenIssuer.php`

## Phase 5: Radio frequency layer

### WH-25

**Radio frequency layer by state and county (Uniden HPDB)**

- **Owner:** Will's bots
- **Depends on:** WH-04
- **What:** Will's Uniden-sourced frequencies are already in the app: `visualizer/lib/hpdb.mjs` reads `MasterHpdb_*.gz` (from the public BT885 Update Manager FTP via `hpdb-ftp.mjs`) and builds RADIO pins with sample frequencies (`mhz`) by state, county and agency. But **prod `globalstatus/api/radio.json` is empty** ("HPDB not found. Set BT885_HPDB..."), and `visualizer/data/radio.json` holds only 4,000 of 36,422 sites from Lee's Nov 15, 2026 dump. Get the weekly refresh working on the poller (not the GitHub workflow), serve state → county → agency → frequencies, and keep the derived overlay only (never commit `MasterHpdb_*.gz`).
- **Done when:** `/api/radio` on staging returns all sites with frequencies; the RADIO layer browses state → county → agency → site; refresh runs weekly from the poller; credit shown.
- **Files and endpoints:** `visualizer/lib/hpdb.mjs`, `visualizer/lib/hpdb-ftp.mjs`, `globalstatus/api/radio.json`, `globalstatus/router.php` (`/api/radio`), `poll-runner.php`, `docs/DATA-SOURCES.md`
- **Draft issue:** [issues/WH-25.md](issues/WH-25.md)

### WH-26

**Frequencies in the SDR workbench (tune by location)**

- **Owner:** Will's bots
- **Depends on:** WH-25
- **What:** When someone uses the SDR tools on the site, offer the frequencies for their county (by GPS or a picked county) as tune presets, the way Lee's BearTracker scans from GPS plus a text file.
- **Done when:** SDR panel lists nearby agencies and frequencies from `/api/radio` and tunes on click; nothing touches USB until Connect SDR.
- **Files and endpoints:** `globalstatus/sdr-popup.js`, `globalstatus/sdr-dsp2.js`
- **Draft issue:** [issues/WH-26.md](issues/WH-26.md)

### WH-27

**RadioReference refresh for the frequency data**

- **Owner:** Lee decides
- **Depends on:** WH-25
- **What:** Lee has a RadioReference Premium account and mentioned re-scraping it. RadioReference's terms restrict scraping and redistributing its database, so check the terms (or ask them for a data licence) before any scrape. Don't use Lee's login from a bot without Lee's go.
- **Done when:** Lee decides: use, license, or skip. Nothing scraped before that.
- **Files and endpoints:** —

## Phase 6: Payments (Stripe)

### WH-28

**Decide whose Stripe account takes payments**

- **Owner:** Lee decides
- **Depends on:** none
- **What:** One bank account was mentioned for both brands. Lee picks the Stripe account and invites Will (Developer role).
- **Done when:** Lee's answer recorded; Will has test-mode access.
- **Files and endpoints:** `docs/will-handoff/STRIPE-SETUP.md` Step 0

### WH-29

**Stripe test mode on CMS staging**

- **Owner:** Will's bots
- **Depends on:** WH-28, WH-02
- **What:** Follow STRIPE-SETUP.md Steps 3 to 7: test key and webhook secret as Fly secrets on `globalstatus-cms-stage` (Lee's go needed), webhook endpoint with the six events, gateway check, test-card runs, Customer Portal in test mode.
- **Done when:** All Step 7 checks pass on staging; results noted in TRACKER.md; no keys anywhere in git.
- **Files and endpoints:** `gs_billing/src/Gateway/StripeGateway.php`, `gs_billing/src/Billing.php`, `/billing/stripe/webhook`
- **Draft issue:** [issues/WH-29.md](issues/WH-29.md)

### WH-30

**Accept restricted test keys (`rk_test_`) in the gateway**

- **Owner:** Lee
- **Depends on:** none
- **What:** `StripeGateway::isConfigured()` only accepts `sk_test_`. Accept `rk_test_` too (still refuse `sk_live_` and `rk_live_`) so staging can use a least-privilege key. CMS lane; Will's bots may propose the PR, Lee reviews.
- **Done when:** Stub and billing unit tests cover `rk_test_` accepted and `rk_live_` refused; run locally only.
- **Files and endpoints:** `gs_billing/src/Gateway/StripeGateway.php`, `tests/billing/stub-test.php`

### WH-31

**Stripe go-live**

- **Owner:** Lee decides
- **Depends on:** WH-29, final prices
- **What:** The go-live checklist in STRIPE-SETUP.md Step 8. Live keys only on the production CMS.
- **Done when:** Every checklist line approved by Lee.
- **Files and endpoints:** `docs/will-handoff/STRIPE-SETUP.md`

## Phase 7: Ads

### WH-32

**`/ads.txt` at the globalstatus.app root**

- **Owner:** Will's bots
- **Depends on:** WH-03
- **What:** AdSense needs `https://globalstatus.app/ads.txt` with exactly `google.com, pub-7810847213099722, DIRECT, f08c47fec0942fa0`. It is already in `globalstatus/ads.txt` on `feat/globalstatus-prod` and live (checked Dec 14, 2026, HTTP 200 with the exact line). Keep it; don't add any ad script to the globe.
- **Done when:** `curl https://globalstatus.app/ads.txt` returns the exact line. Re-check after the move to Cloudflare and Fly (the CMS also serves `/ads.txt`; the two must match).
- **Files and endpoints:** `globalstatus/ads.txt`

### WH-33

**Pick and sign up the QuietEarth ad network**

- **Owner:** Lee decides
- **Depends on:** WH-12
- **What:** Adsterra (banner and native only; popunder, Social Bar, SmartLink and interstitial off) is recommended, A-Ads as fallback. Not signed up. Research: Lee's notes `marketing/quietearth/ad-networks.md`.
- **Done when:** Lee's yes and sign-up by Lee; then the CMS altnet provider gets the shared ad floor (multisite guard 3) before any script loads.
- **Files and endpoints:** `gs_ads` (`AdProviders`), `gs_quietearth`

## Phase 8: Mail and housekeeping

### WH-34

**Mail domain and real sending**

- **Owner:** Lee decides
- **Depends on:** none
- **What:** Sending domain(s) for each brand (QuietEarth domain or from-name), the postal address for the footer, and approval to lift `GS_RESEND_DRY_RUN`. If Lee approves DNS records at GoDaddy, Will adds them.
- **Done when:** Lee's decision; Resend domain verified; dry run lifted by Lee only.
- **Files and endpoints:** `cms/docs/MAIL.md`, `gs_core.mail`

### WH-35

**Keep the staging sync log and this tracker current**

- **Owner:** Will's bots
- **Depends on:** WH-04
- **What:** Every PR updates TRACKER.md. When a PR changes something staging-relevant, add a short "why" in the PR body so Lee's sync routine can log it in `docs/staging-sync-log.md` (Will's reasons are quoted there).
- **Done when:** Every merged PR has a matching TRACKER row update and a stated reason.
- **Files and endpoints:** `docs/will-handoff/TRACKER.md`, `docs/staging-sync-log.md`

## Phase 9: The noglobe fork and Will's new domains (added Dec 14)

Source: the Dec 13 to 14 Signal thread between Lee and Will. Will registered **globalsims.app** (simulators only), **sdr-mesh.app** (SDR and mesh feeds) and **noglobe.app** (flat-earth fork, later possibly its own app). QuietEarth has no domain yet. Lee's rules: users never choose a platform, they land on the one that fits how they arrived, one landing page per domain; one CMS (the Drupal Domain-module design in `cms/docs/multisite-architecture.md`) manages all of it with one bank account; and "if globalstatus already has it, don't rewrite it."

**Rules for Will's bots on every domain in this phase**

1. **Reuse layers.** Every layer, pin, simulator and data file already in `globalstatus/` is served as it is. noglobe, globalsims and sdr-mesh show a **selection** of them; they don't copy them.
2. **No duplicated data pipelines.** One poller (`poll-runner.php`), one set of snapshot files, one `/api/*` set, one feature registry (WH-21). A new domain never gets its own copy of a fetcher or data file.
3. **Same codebase, domain-scoped view.** Prefer a host-switched view or build flag in this repo over a hard fork or a separate repo. If you think a separate repo is needed, stop and ask Lee.
4. **One auth.** Sign-in, packages and gating come from the `gs_auth` JWT (`/gs-auth/session`) for every domain. No second login system or token format.
5. **Layers stay gated by the CMS packages.** Will's layers stay in the packages as built; packaging is Lee's call.
6. **Fly stays in the `global-status` org.** No new Fly apps, machines, volumes, IPs or RAM changes without Lee's yes. Host the new domains on the existing apps.
7. **DNS goes through Lee.** Bots never change DNS, Cloudflare or registrar settings.
8. **Landing pages, copy, SEO and ad choices belong to Lee's CMS.** Bots supply layer keys and the entry URL.
9. Content rules still apply on every domain: no "OSINT" wording; NUKEMAP is inspiration only and never in titles or meta; no formulas published; Hiroshima and Nagasaki keep a memorial tone; PyrateRadio stays untouched; crime, surveillance and ALPR stay county-level, never identify individuals, never target by race.

### WH-36

**noglobe.app: domain-scoped flat-earth view in the same codebase**

- **Owner:** Will's bots
- **Depends on:** WH-12, WH-15, WH-21
- **What:** Will's flat-earth fork. **Build it as a domain-scoped app/view of the existing codebase, not a hard fork and not a separate repo** (a separate repo means duplicated layers, data pipelines and fixes forever). A flat "FLAT EARTH VIEW" mode (a mesh draped over the current HD imagery) that reuses every existing layer, pin and star; **no layer rebuild**. The view is selected by host (`noglobe.app`) or a build flag, and falls back to the normal globe elsewhere. The existing 2D / 2.5D Columbus view switch is the closest thing in the code today (a Lee-to-decide catalog row); extend it rather than writing a second renderer. A 2.5D ground-level view is Will's later idea (backlog). Reuse rules in this phase's rules list below. If it turns out a separate repo is truly needed, stop and ask Lee first.
- **Done when:** A staging URL (host-switched, no new Fly app) shows the flat view over the same imagery and layer data files as the globe; `git diff` shows no copied layer data or duplicated poller/pipeline code; the normal globe is unchanged on globalstatus.app; layer keys come from the WH-21 registry; no ads in the view.
- **Files and endpoints:** `globalstatus/cesium.js` (view modes), `globalstatus/index.html`, `globalstatus/extra-layers-registry.js`, `globalstatus/router.php`, `deploy/frankenphp/Caddyfile` (host matching)
- **Draft issue:** [issues/WH-36.md](issues/WH-36.md)

### WH-37

**noglobe: its own app id and PWA manifest**

- **Owner:** Will's bots
- **Depends on:** WH-36
- **What:** noglobe gets its own installable identity so it doesn't collide with Global Status on a phone: its own `manifest.webmanifest` (name, short name, `id`, `start_url`, `scope`, icons), served only on its host, and a service-worker scope or cache name that doesn't share caches with the main app. The shared code is served by both; only the manifest, icons, title and cache-bust differ. Don't change the globalstatus.app manifest, `start_url` or share links (Lee's rule: they stay at `/`).
- **Done when:** Installing from noglobe.app produces a separate app with its own name and icon; installing from globalstatus.app is unchanged; Lighthouse PWA check passes on both hosts.
- **Files and endpoints:** `globalstatus/manifest.webmanifest` (and a host-specific copy), `globalstatus/sw.js`, icons
- **Draft issue:** [issues/WH-37.md](issues/WH-37.md)

### WH-38

**noglobe: landing page, default layer set and CMS domain config**

- **Owner:** Lee
- **Depends on:** WH-14, WH-36
- **What:** **Lee's lane.** One domain-specific landing page for noglobe.app (copy, SEO, robots, sitemap, llms.txt), registered as a Domain in the multisite CMS, with its own theme and its own default layer set and package/gating via the CMS. Will's bots supply only the default layer keys and the flat-view entry URL; the humor and marketing copy are Lee's. One landing page per domain; the visitor never picks a platform.
- **Done when:** Per `cms/docs/multisite-architecture.md` migration steps 4 to 8, with noglobe.app as a third host; ads provider per Lee's WH-49 choice; crawl test passes.
- **Files and endpoints:** `cms/` (`gs_ads`, `gs_auth`, Domain modules), `cms/docs/multisite-architecture.md`

### WH-39

**noglobe.app, globalsims.app and sdr-mesh.app: DNS and hostnames**

- **Owner:** Lee decides
- **Depends on:** WH-12
- **What:** Will registered the three domains. **DNS goes through Lee** (Cloudflare, per the front-proxy plan), not through Will's bots. Adding hostnames or certificates to an existing Fly app is a Fly change and needs Lee's yes (the multisite doc's cost table says to check cert pricing). No new Fly apps, machines, volumes or IPs.
- **Done when:** Lee approves; Lee points DNS; hostnames added to the existing apps in the `global-status` org; trusted hosts and CORS updated in the CMS (Lee's lane).
- **Files and endpoints:** Cloudflare, Fly `global-status` org, `cms/docker/Caddyfile`, `DRUPAL_TRUSTED_HOSTS`

### WH-40

**globalsims.app: pull the simulator pages under one domain front**

- **Owner:** Will's bots
- **Depends on:** WH-12, WH-39
- **What:** Will's "global Sims": one clean page with only the simulators on globalsims.app. Reuse the existing simulator code and data (`*-sim.js`, `*-history.js`, `sim-common.js`, `globalstatus/sims/`) by serving it host-scoped from the same codebase; don't copy it. The simulators stay marked illustrative, not predictions. Which simulators appear is the WH-47 decision. **The Nuke and Chemical & Biological Weapons simulators are the open question**: AdSense won't take them, so if they appear here the domain can't run AdSense (see DOMAINS.md). Hiroshima and Nagasaki history keeps a memorial tone. Copy and SEO are Lee's.
- **Done when:** Staging host shows the agreed simulator set from the same files as GlobalStatus; no forked simulator code; no ads unless Lee's WH-49 choice says which network; no NUKEMAP in titles or meta; memorial wording untouched.
- **Files and endpoints:** `globalstatus/*-sim.js`, `*-history.js`, `sim-common.js`, `globalstatus/sims/`, `globalstatus/index.html`
- **Draft issue:** [issues/WH-40.md](issues/WH-40.md)

### WH-41

**sdr-mesh.app: design shared-feed logins and Pi nodes**

- **Owner:** Will's bots
- **Depends on:** WH-12, WH-15
- **What:** Will's SDR and Meshtastic mesh domain, built from the existing SDR & MESH panel, `sdr-popup.js`, `community-layers.js` and `community-feed.php` (opt-in shared decodes). Will uses RocketGod mayhem-mobile (a WebUSB PWA plus a Kotlin Android app) as a client. His idea: Raspberry Pi nodes with cheap SDRs that stay logged in and share feeds, so they need logins. Write a short design: what a node sends, how often, what the server stores, rate limits, and how it reuses `community-feed.php`. **Keep the existing privacy line**: pagers, tire sensors, Bluetooth, meters, radio GPS units and audio are never shared or accepted. Which SDR decode tabs even appear is a Lee-to-decide catalog row (Pagers, Devices, Bluetooth, Voice & Ham). Don't build a second feed pipeline.
- **Done when:** `docs/will-handoff/sdr-mesh-design.md` with the data flow, fields, limits, abuse handling and the list of things never accepted; Lee reviews before any build.
- **Files and endpoints:** `globalstatus/community-feed.php`, `globalstatus/community-layers.js`, `globalstatus/sdr-popup.js`, `globalstatus/sdr-dsp2.js`, `globalstatus/router.php`
- **Draft issue:** [issues/WH-41.md](issues/WH-41.md)

### WH-42

**Feed-share logins, single session and 2FA in gs_auth**

- **Owner:** Lee
- **Depends on:** WH-41
- **What:** **Lee's lane.** One auth for every domain: the `gs_auth` JWT (`/gs-auth/session`, RS256, `pk` claim). Add: a **single active session** per normal member; **2FA**; and a separate **feed-share (node) credential** type for Pi nodes that is unlimited in number, can only submit feeds (never read paid layers) and is revocable. Will's bots supply the node protocol from WH-41 and review the globe side.
- **Done when:** A node credential can post to the feed endpoint and nothing else; a member signing in on a second device ends the first session; 2FA enrolment works; tests added locally; no new auth system, no second token format.
- **Files and endpoints:** `cms/web/modules/custom/gs_auth/`, `cms/docker/front/authz.php`

### WH-43

**Mapillary: finish the remaining street-level items**

- **Owner:** Will's bots
- **Depends on:** WH-04
- **What:** Remaining Mapillary work: street-view coverage, step navigation, capture date and alternate photos, and street objects (surveillance cameras, poles, streetlights, hydrants, traffic lights, rail crossings, traffic signs). **Fix the known secret leak while you're there**: staging notes show a hardcoded Mapillary token in `globalstatus/street.php` (PR #555/#557), which is why Lee's sync routine's secret scan trips. Read it from the env var `MAPILLARY_ACCESS_TOKEN` (already a Fly secret on `globalstatus-stage`) and never commit a value. Surveillance-camera objects follow the Crime/surveillance rules: no identifying individuals, no targeting by race, county-level in any aggregate. Free sources only; credit Mapillary (CC BY-SA imagery) on the globe.
- **Done when:** `street.php` reads the token from the environment, no token string in git (secret scan clean); each item above works on staging; credits shown; no per-person or per-plate data.
- **Files and endpoints:** `globalstatus/street.php`, `globalstatus/cesium.js`, `docs/DATA-SOURCES.md`
- **Draft issue:** [issues/WH-43.md](issues/WH-43.md)

### WH-44

**Crime category: about 11 to 12 layers, county-level**

- **Owner:** Will's bots
- **Depends on:** WH-15, WH-21
- **What:** Will's Crime category: US crime index, violent, property, motor vehicle theft, global homicide, organized crime index, maritime piracy, city incidents, mass shootings, correctional facility and registry density, and gang territories. **Rules: county-level, never identify individuals, never target by race.** Registry data is **density only** (counts per county), never names or addresses. **Gang territories is approved to build (Lee, Dec 14, 11:43 AM CT: "We can move gang territories and other tools like that to quietearth"), on the QuietEarth brand only**, county-level, nothing drawn at street or neighborhood level. Similarly edgy crime, gang or surveillance tools in the Crime category also go to QuietEarth; the classroom-safe aggregate crime stats can stay on GlobalStatus. Constraints on every brand: county-level only, never identify individuals or addresses, never target or segment by race, registry data is density only, and no AdSense on those pages. Free sources only, each credited; each layer gets a registry entry and a first-party cached data URL (poller snapshot, no browser calls to third parties). Will adds the layers; packaging them into bundles and the exact QuietEarth list are Lee's call (WH-45).
- **Done when:** Each layer is listed in the WH-21 feature registry with source, licence and credit; data files are county-aggregated; a test fails if a record carries a name, address or race field; gang territories and the other edgy Crime tools are flagged QuietEarth-only in the registry (no listing on GlobalStatus pages, sitemap or llms.txt), with no AdSense on their pages.
- **Files and endpoints:** `globalstatus/extra-layers-registry.js`, `globalstatus/layers-data/`, `poll-runner.php`, `docs/DATA-SOURCES.md`
- **Draft issue:** [issues/WH-44.md](issues/WH-44.md)

### WH-45

**Package the Crime layers (brand for the edgy ones decided: QuietEarth)**

- **Owner:** Lee
- **Depends on:** WH-44
- **What:** **Lee's lane.** Bundle the Crime layers into the persona packages like every other service (for example Response, Home, Roads), keep them county-level, **Brand decided (Lee, Dec 14, 11:43 AM CT):** gang territories and similarly edgy crime, gang or surveillance tools are marketed on the **QuietEarth brand only**; classroom-safe aggregate crime statistics can stay on GlobalStatus. Reasoning: QuietEarth carries what AdSense won't touch, which keeps the AdSense side clean. Constraints on every brand: county-level only, never identify individuals or addresses, never target or segment by race, registry data is density only, and no AdSense on those pages. Because QuietEarth has no domain yet (WH-50), these stay unlisted on GlobalStatus until the QuietEarth surface exists. Add the layer keys to `Packages.php` and the data URLs to `dataPaths()` and `@gsLocked`.
- **Done when:** Every new Crime layer is in at least one package and its data URL is gated; catalog rows added with a proposed home; Will's existing layers stay in their packages unchanged.
- **Files and endpoints:** `gs_auth/src/Packages.php`, `cms/docker/Caddyfile`, `cms/docs/feature-catalog.csv`

### WH-46

**Locate the ripped RadioReference data and hand it over**

- **Owner:** Lee decides
- **Depends on:** WH-27
- **What:** Will asked for the RadioReference frequency data Lee ripped, so he can build frequencies by IP or zip as a state and county layer (WH-25). **Lee locates the files and decides how to hand them over.** Check RadioReference's terms first (WH-27: they restrict redistributing the database); the Uniden HPDB path in WH-25 needs no RadioReference data at all. Don't commit the raw dump; the repo keeps only a derived overlay.
- **Done when:** Lee says where the data is, whether it may be shared, and how (private transfer, never git). WH-25 notes which source each frequency came from and credits it.
- **Files and endpoints:** `visualizer/lib/hpdb.mjs`, `docs/DATA-SOURCES.md`

### WH-47

**DECIDE: category-to-domain split (Will wants it by Dec 15)**

- **Owner:** Lee decides
- **Depends on:** none
- **What:** Lee confirms or edits the PROPOSED map in DOMAINS.md: which catalog categories go on globalstatus.app, globalsims.app, sdr-mesh.app, noglobe.app and QuietEarth (no domain yet). Include the 26 Lee-to-decide rows that touch these domains (Disease simulator, the SDR decode tabs, 2D/2.5D view).
- **Done when:** Lee's answer in TRACKER notes; DOMAINS.md PROPOSAL banner replaced; Will told by Dec 15.
- **Files and endpoints:** `docs/will-handoff/DOMAINS.md`, `cms/docs/feature-catalog.csv`

### WH-48

**DECIDE: is noglobe the top priority?**

- **Owner:** Lee decides
- **Depends on:** none
- **What:** Will's order today is Mapillary items (WH-43), Crime (WH-44), then flat earth (WH-36). He asked if anything outranks noglobe. Lee sets the order across WH-36, WH-40, WH-41, WH-43, WH-44.
- **Done when:** Lee gives a ranked list; TRACKER reordered.
- **Files and endpoints:** `docs/will-handoff/TRACKER.md`

### WH-49

**DECIDE: ad brand and network per new domain**

- **Owner:** Lee decides
- **Depends on:** WH-47, WH-33
- **What:** For each of globalsims.app, sdr-mesh.app and noglobe.app: AdSense (only if everything on it is AdSense-safe) or the QuietEarth/Adsterra brand (not signed up). Open points: globalsims.app with the Nuke and Chem/Bio simulators; noglobe as flat-earth humor and novelty. Whatever is chosen, one domain gets one ad provider, and AdSense never loads on a QuietEarth-brand domain.
- **Done when:** Lee's choice per domain recorded; `gs_ads` provider chosen by host, not path (multisite guard 1).
- **Files and endpoints:** `cms/docs/multisite-architecture.md`, `gs_ads`

### WH-50

**DECIDE: QuietEarth domain (none yet)**

- **Owner:** Lee decides
- **Depends on:** none
- **What:** QuietEarth has no domain. Pick one (or use one of Will's, or a path on a domain) and decide how to use the old site's search terms (as our own keywords; no copying). Replaces multisite decision 2.
- **Done when:** Domain named and who registers it; DOMAINS.md updated.
- **Files and endpoints:** `docs/will-handoff/DOMAINS.md`, `cms/docs/QUIETEARTH.md`

### WH-51

**BACKLOG: GPS-driven nearby news, wrecks and history feed with CarPlay push**

- **Owner:** Lee decides
- **Depends on:** WH-21
- **What:** A location-driven feed of nearby news (GDELT), wrecks and history, with push notifications (CarPlay). Needs a native or PWA push path, location consent and a privacy review. Lee decides whether and when. The News layer already does ticker-to-location with no outbound clicks.
- **Done when:** Lee says go or no-go; if go, a design doc first.
- **Files and endpoints:** `globalstatus/gdelt-news.js`, `gdelt-news.php`

### WH-52

**Will: set nameservers and registrar access for the three new domains as Lee directs**

- **Owner:** Will
- **Depends on:** WH-39
- **What:** Tell Lee which registrar holds globalsims.app, sdr-mesh.app and noglobe.app, and when Lee asks, point their nameservers at Cloudflare (or add Lee as a DNS manager). No records are changed by bots. Don't park the domains on a host that serves ads.
- **Done when:** Registrar named in DOMAINS.md; Lee controls DNS for all three.
- **Files and endpoints:** `docs/will-handoff/DOMAINS.md`

## Decisions waiting on Lee (bots don't guess these)

| Decision | Blocks |
|---|---|
| The 26 Lee-to-decide catalog features (disease sim, firearms x5, militias x4, local radio GPS units, utility meters, SDR Pagers/Devices/Bluetooth/Voice & Ham tabs, 2D/2.5D view, jails, Irrational Environmental Engineering, border tunnels, unaccompanied minors 2014, "Violence in the Cause for a Purer Community", HAARP x2, STONEGHOST, UAV drones over the USA, MH17) | WH-19, WH-20 |
| The 11 multisite architecture decisions (option b; quietearth.us holder; shared accounts; QuietEarth discovery; globe features per site; the 26 items; ad network; mail; plans and prices; always-on machine; Will's keys and token claims) | WH-14, WH-24 |
| Sign-off on the catalog split (279 GlobalStatus / 22 QuietEarth / 53 both / 26 decide) | WH-12, WH-20 |
| Package names and prices (TEST: $3 per package, $9 Member, Classroom free) | WH-29, WH-31 |
| Whose Stripe account | WH-28 to WH-31 |
| QuietEarth ad network (Adsterra proposed, not signed up) | WH-33 |
| Mail domain, postal address, real sends | WH-34 |
| Domain map, sims domain AdSense, nuke and chem/bio placement | WH-12, WH-13 |
| Fly org billing; any new Fly app for prod or sims | WH-02, WH-08, WH-10, WH-13 |
| RadioReference use | WH-27 |
| Posting the draft issues and creating labels | WH-05 |
| Category-to-domain split for globalstatus.app, globalsims.app, sdr-mesh.app, noglobe.app, QuietEarth (**Will wants it by Dec 15**) | WH-47, WH-40, WH-36, WH-41 |
| Is noglobe the top priority, and the order of noglobe, sims, SDR mesh, Mapillary and Crime | WH-48 |
| Ad brand and network per new domain (globalsims with the nuke sims; noglobe humor) | WH-49 |
| QuietEarth domain (none yet) | WH-50 |
| RadioReference data: where it is, may it be shared, how | WH-46, WH-27 |
| ~~Gang territories layer: build at all?~~ **Decided Dec 14, 11:43 AM CT:** build it, on the QuietEarth brand only, with similarly edgy crime tools; classroom-safe aggregate crime stats can stay on GlobalStatus | WH-44, WH-45 |
| GPS nearby feed with CarPlay push: go or no-go | WH-51 |
