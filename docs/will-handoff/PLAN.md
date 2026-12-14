# Will handoff plan

Written Dec 14, 2026 (CST). 35 work items, WH-01 to WH-35. Status lives in [TRACKER.md](TRACKER.md); rules in [RULES.md](RULES.md).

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
4. Blocked until Lee answers: WH-13, WH-19, WH-29.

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
