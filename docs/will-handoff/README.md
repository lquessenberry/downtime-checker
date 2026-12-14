# Will handoff: start here

Written Dec 14, 2026 (CST) for **Will Casey** (GitHub `willlccasey`, will.c.casey@gmail.com) and Will's AI coding bots. If you are a bot that has just been pointed at this repo, read this page, then [RULES.md](RULES.md), then pick work from [TRACKER.md](TRACKER.md).

| File | What it is |
|---|---|
| [README.md](README.md) | This page: what the project is, who owns what, where everything lives |
| [RULES.md](RULES.md) | Hard rules. A checklist every bot follows on every PR |
| [PLAN.md](PLAN.md) | Phased plan, work items WH-01 to WH-52 with owners, dependencies and acceptance criteria |
| [TRACKER.md](TRACKER.md) | Status table. Update it in every PR |
| [DOMAINS.md](DOMAINS.md) | Domains we know about and the PROPOSED domain-to-category map (Lee decides) |
| [STRIPE-SETUP.md](STRIPE-SETUP.md) | Step-by-step Stripe setup, test mode first |
| [issues/](issues/) | Draft GitHub issue bodies. **Not posted.** They go up only when Lee approves |

## What changed Dec 14

- **New domains from Will (Signal thread):** globalsims.app (simulators only), sdr-mesh.app (SDR and mesh feeds) and noglobe.app (flat-earth fork). QuietEarth still has no domain; quietearth.us is not ours. Proposed map: [DOMAINS.md](DOMAINS.md) (Lee decides).
- **noglobe is a domain-scoped view in this codebase, not a hard fork.** It reuses every layer and data pipeline, uses the one `gs_auth` login, and runs on Fly in the `global-status` org with no new apps. DNS goes through Lee. See PLAN.md phase 9 (WH-36 to WH-52).
- **Will's queue today:** the rest of Mapillary (WH-43), then the Crime category (WH-44), then flat earth (WH-36). Lee sets the order (WH-48).
- **Waiting on Lee:** the category-to-domain split (Will wants it by Dec 15), the RadioReference data handoff, whether noglobe is the top priority, and the ad brand per domain.
- The Dec 14 email to Will was sent by Lee at 11:17 AM.

- **Gang territories (Dec 14, 11:43 AM CT):** Lee decided gang territories and similarly edgy crime, gang or surveillance tools go to QuietEarth only; classroom-safe aggregate crime statistics can stay on GlobalStatus. They stay county-level, never identify individuals or addresses, never target or segment by race, registry data is density only, and no AdSense on those pages. Reason: QuietEarth carries what AdSense won't touch, which keeps the AdSense side clean.

## SEO and PPC toolkit (for later)

Branch `feat/gs-seo` adds `gs_seo`, an admin-only Drupal SEO and PPC toolkit built on free data sources, plus Next.js panels at `/admin-ui/seo/`. **When the time comes to start scoring our content for SEO and doing paid PPC keyword research, Will's bots follow [docs/seo-bot-playbook.md](../seo-bot-playbook.md) on `feat/gs-seo`** (copy: `/workspace/marketing/seo/seo-bot-playbook.md`). It covers start triggers, the weekly scoring loop, keyword research by persona and wave, PPC planning (no ad spend without Lee's written approval) and the hard rules. The feature parity matrix and free-source list are in [docs/seo-toolkit.md](../seo-toolkit.md) on the same branch.

## What the project is

**Global Status** is a live 3D globe (Cesium) of world dangers, hazards and infrastructure: 380 catalogued features (638 toggles) across layers, data plots, simulators, historic maps, novelty maps and tools. Production is https://globalstatus.app, still hosted on GoDaddy. A **Drupal 11 CMS** sits in front of it as the front door and back office: accounts, packages, gating, billing (Stripe, stubbed), mail (Resend, dry run), landing pages, wiki, tools and ads.

**QuietEarth** is the darker twin brand (quietearth.us, ownership not yet confirmed; see [DOMAINS.md](DOMAINS.md)). It carries what Google AdSense won't touch. Today it is a staging stub at `/quietearth` on the CMS, framing the same unmodified globe.

## Who owns what

- **Will owns all layers, add-ons and data for both GlobalStatus.app and QuietEarth.us.** Will's bots build features, data pipelines and APIs.
- **Lee owns marketing and the CMS.** The CMS packages, markets and gates Will's work. Will's bots do **not** write marketing copy, landing pages, persona copy or ad copy.
- **Reuse, don't rewrite.** If GlobalStatus already has a feature, a new site (for example Will's simulators domain) reuses that code. It doesn't fork or rewrite it.
- **The goal for hosting** is to move production off GoDaddy onto Fly.io (behind a Cloudflare front proxy, Lee's choice for prod).
- Lee and Will are two independent people collaborating. Anything marked **Lee decides** in the plan waits for Lee. Bots don't guess it.

## Catalog model (how features become products)

- Every feature is an **add-on or part of a bundle**: globe layers, data plots, simulators, historic and novelty maps, and flat-earther fun.
- Features may be segmented and marketed differently per advertiser. **QuietEarth carries what AdSense won't touch.** Both ad revenue streams go to one bank account.
- A visitor lands on the right brand based on **how they arrived** (ad, search, landing page). They never pick a brand or an app on a sign-up page.
- There are **19 persona bundles** (prepared household to police planner; list in [DOMAINS.md](DOMAINS.md)). Packages today are six persona packages in `Packages.php`.
- **Members learn about private features only after subscribing.** Anything that can't run alongside AdSense, or that is too edgy, becomes a subscriber add-on marketed by email drip, or goes to QuietEarth.
- The globe stays **free and open** without sign-in. A CMS account unlocks more.

## Where everything is

### Repos and branches

Work happens on **Lee's fork** [lquessenberry/downtime-checker](https://github.com/lquessenberry/downtime-checker). The upstream `willlccasey/downtime-checker` is not pushed to by any bot.

| Branch | What it is |
|---|---|
| `feat/globalstatus-prod` | **Production.** Default branch. A merge that touches `globalstatus/` **auto-deploys to GoDaddy over FTP** (see [docs/CONTRIBUTING-WILL.md](../CONTRIBUTING-WILL.md)). Will's PRs (#611, #612, ...) land here |
| `feat/frankenphp-live-poller` | Prod plus the Fly poller (`poll-runner.php`) |
| `stage/globalstatus` | Poller branch plus staging extras. Built and deployed to `globalstatus-stage` |
| `stage/cms` | The Drupal CMS (`cms/`), deployed to `globalstatus-cms-stage` |
| `feat/quietearth-stub` | Latest CMS work: the QuietEarth stub plus the feature catalog and multisite proposal docs |
| `docs/will-handoff` | This handoff pack |

### Code you will touch

- `globalstatus/`: the live globe (Cesium, PHP router `router.php`, `cesium.js`, `extra-layers-registry.js`, `community-layers.js`, `sdr-popup.js`, simulators `*-sim.js`, `globalstatus/api/*.json`, `globalstatus/sims/`).
- `visualizer/`: Node tools and data builders, including the Uniden HPDB reader (`visualizer/lib/hpdb.mjs`, `hpdb-ftp.mjs`).
- `deploy/frankenphp/`: the Fly staging image for the globe and its poller ([README](../../deploy/frankenphp/README.md)).
- `cms/` (on `stage/cms` and `feat/quietearth-stub`): Drupal. Lee's lane. Key module for you: `cms/web/modules/custom/gs_auth/`:
  - `src/Packages.php`: the six packages, the layer keys each one unlocks, the data-URL gating list (`dataPaths()`), and TEST plan prices.
  - `src/Addons.php`: three **placeholder** subscriber add-ons (`qe-briefings`, `qe-night-frame`, `qe-dossiers`) to be replaced by Will's real features.
  - `/gs-auth/session`: issues a 10-minute RS256 JWT (simple_oauth keys; claim `pk` = package keys). Public key at `/gs-auth/jwks.json`.
  - Roles `gs_member` and `gs_partner`.
  - Caddy `@gsLocked` matcher in `cms/docker/Caddyfile` sends locked data URLs through `forward_auth` to `/gs-front/authz` (`cms/docker/front/authz.php`), which checks the `gs_at` cookie. The switch is `GS_GATING_ENFORCED` (`1` on staging).

### Docs to read (in this order)

1. [RULES.md](RULES.md)
2. CMS [README](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/README.md), [feature-catalog.md](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/feature-catalog.md) and [feature-catalog.csv](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/feature-catalog.csv) (PROPOSED split, 380 rows), [multisite-architecture.md](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/multisite-architecture.md) (PROPOSED), [QUIETEARTH.md](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/QUIETEARTH.md)
3. Billing and mail: [STRIPE-STUB.md](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/STRIPE-STUB.md), [MAIL.md](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/MAIL.md), [ADSENSE.md](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/ADSENSE.md), [FLY-DEPLOY.md](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/FLY-DEPLOY.md), [APP-API.md](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/APP-API.md)
4. Globe staging: [deploy/frankenphp/README.md](../../deploy/frankenphp/README.md), [docs/staging-sync-log.md](../staging-sync-log.md), [docs/DATA-SOURCES.md](../DATA-SOURCES.md), [docs/CONTRIBUTING-WILL.md](../CONTRIBUTING-WILL.md)

### Infrastructure

| Thing | Where |
|---|---|
| Fly org | **Global Status**, slug `global-status` (created Dec 14, 2026). Will is invited (pending). Billing on the new org is not set up yet: Fly says deploys may need a card first (Lee decides, WH-02) |
| Fly apps in the org | `globalstatus-stage` (globe + poller, always on, v233), `globalstatus-cms-stage` (CMS, auto-stops when idle, v47), plus suspended `globalstatus-tiles`, `globalstatus-nuke-preview-9888d1`, `downtime-globe`, `gsa-agile-cycle` |
| Globe staging | https://globalstatus-stage.fly.dev/ |
| CMS staging | https://globalstatus-cms-stage.fly.dev/ (CMS at `/`, globe at `/globe`, QuietEarth stub at `/quietearth`). First hit can take ~9 s while the machine wakes |
| Production | https://globalstatus.app on GoDaddy, deployed by the FTP workflow on merge to `feat/globalstatus-prod` |
| DNS | globalstatus.app DNS is at GoDaddy. Lee picked a Cloudflare front proxy for prod (draft ask to Will: [prod-cms-root-handoff](PLAN.md#wh-07)) |
| AdSense | Publisher `pub-7810847213099722` (Lee's account), site under review. Will is being invited. Ads are **off** |
| Staging test accounts | Three accounts (free, radio package, member) exist on the CMS staging site. Credentials are **not** in the repo; ask Lee (they live in Lee's private notes on his bot box) |
| Staging secrets | Fly secrets only (names, never values): CMS `DRUPAL_HASH_SALT`, `RESEND_API_KEY`, `GS_FUNNEL_BASE_URL`, `GS_RESEND_DRY_RUN`; globe `MAPILLARY_ACCESS_TOKEN` |

### How staging stays in sync with Will's prod

1. Will merges a PR into `feat/globalstatus-prod` (prod deploys to GoDaddy by itself).
2. Lee's sync routine merges prod into `feat/frankenphp-live-poller`, then into `stage/globalstatus`, bumps the staging cache-bust (`zz` suffix), runs checks and a secret scan, and deploys `globalstatus-stage` with `--local-only`.
3. Each sync is logged in [docs/staging-sync-log.md](../staging-sync-log.md) with what changed, why, the release and the rollback command.

Deploy procedure for anyone deploying staging: take the atomic lock file first (`DEPLOY.lock`, created no-clobber; wait if someone else has held it for under 60 minutes; release only your own), check `flyctl releases`, write the rollback target down **before** deploying, deploy with `--local-only` and `--ha=false`, verify, then release the lock. Rollback is "redeploy the previous image", for example:

```sh
flyctl deploy -a globalstatus-stage -c fly.frankenphp.toml --image registry.fly.io/globalstatus-stage:franken-<previous> --ha=false
cd cms && flyctl deploy -a globalstatus-cms-stage -c fly.toml --image registry.fly.io/globalstatus-cms-stage:cms-<previous> --ha=false
```

Some CMS rollbacks need a `drush pmu` first (when the release enabled a module). The rollback log lives in Lee's notes; ask before rolling back the CMS.

## The rules, in one breath

No marketing copy from Will's bots. Never touch `.github/workflows`. No force-push. Don't merge into `feat/globalstatus-prod` unless Will says so (it ships prod). Never run `drush cim`, `migrate:import --group=gs_seed --update` or `tests/billing/billing-test.php` on staging. `GS_RESEND_DRY_RUN=1` stays. Stripe test mode only, refuse `sk_live_`. No new Fly apps, machines, volumes, IPs or RAM without Lee's yes. Never use the acronym for open-source intelligence in copy. NUKEMAP is inspiration only. Hiroshima and Nagasaki stay memorial. PyrateRadio stays. Crime and surveillance layers stay county-level. Free map sources only. No email, post, issue or sign-up without Lee's yes. Full checklist: [RULES.md](RULES.md).

## Open decisions waiting on Lee (bots: don't guess these)

1. The **26 Lee-to-decide** features in the catalog (disease sim, firearms, militias, SDR decode tabs, jails, HAARP, border and extremism packs, STONEGHOST/UAV, MH17, 2D/2.5D view).
2. The **11 multisite architecture decisions** ([list](https://github.com/lquessenberry/downtime-checker/blob/feat/quietearth-stub/cms/docs/multisite-architecture.md#open-decisions-for-lee)).
3. Sign-off on the GlobalStatus vs QuietEarth split (279 / 22 / 53 both / 26 decide).
4. **Package names and prices** (all TEST placeholders: $3 per package, $9 Member, Classroom free with sign-in).
5. **Whose Stripe account** takes payments, and when to go live.
6. **QuietEarth ad network** (Adsterra banner and native recommended, not signed up).
7. **Mail**: sending domain(s), postal address, approval for real sends.
8. **Domains**: the PROPOSED map in [DOMAINS.md](DOMAINS.md) (globalstatus.app, globalsims.app, sdr-mesh.app, noglobe.app, QuietEarth with no domain yet), and the ad brand per domain.
9. Fly org billing, and any new prod Fly app.
