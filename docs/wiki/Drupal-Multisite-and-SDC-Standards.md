# Drupal Multisite and SDC Standards

Lee's finalized rules for the Global Status Drupal 11 CMS: **Option A** (one Drupal multisite per tier, 3 at most), content separated from code, Single Directory Components (SDC), strict multidev isolation, release gates, and the permanent dev-login rule for Will's bots.

Source: the finalized plan "Global Status: Prod / Stage / Dev Drupal CMS wiring and release gates" (Dec 28, 2026, CT), which Lee signed off as **Option A**. These rules sit on top of the four-stage flow in [Deployment Process](Deployment-Process). Where an older doc disagrees, this page and [Deployment Process](Deployment-Process) win.

> **Approval rule:** every new Fly app, volume, certificate, DNS record, or workflow change needs Lee's explicit approval first. Writing these rules down does not create anything.

## 1. Option A: one multisite per tier (3 max)

**One Drupal multisite per tier, at most 3 in total** (dev, stage, prod). Never 9 brands x 3 tiers = 27 instances.

| Tier | Hosts | Fly app (org `global-status`) | State (Dec 28, 2026) |
| --- | --- | --- | --- |
| Dev | `dev.<domain>` (9 hosts) | `globalstatus-cms-dev` | Exists. Deployed by **Deploy CMS dev** (PR #890). |
| Stage | `stage.<domain>` (9 hosts, **planned**; Will must confirm the exact stage hostnames) | `globalstatus-cms-stage` | Exists, but **today it also serves prod** (see below). Becomes stage-only. |
| Prod | `<domain>` + `www.<domain>` (9 domains) | `globalstatus-cms-prod` | **New. Does not exist yet.** Creating it, its volume, certificates, and any DNS change needs Lee's approval. |

The 9 domains: globalstatus.app, noglobe.app, quietearth.app, sdr-mesh.app, globalsims.app, globalhistory.app, globalbiblehistory.app, globalwarhistory.app, globalbigfootsightings.app.

Each tier is **one** Drupal codebase and **one** Fly app that serves all 9 brands through the `sites.php` multisite (default = globalstatus, plus 8 per-domain site folders and DBs).

**Why prod needs its own app:** all 9 live domains currently proxy their CMS paths (`/wiki`, `/pricing`, `/start`, ...) to `globalstatus-cms-stage`. Every staging deploy, DB migration, config import, or content edit on stage changes what visitors see on the live domains. Under Option A, `globalstatus-cms-prod` takes that traffic and stage becomes a true release candidate. The cutover (snapshot and copy the 9 stage DBs into prod, then switch the 9 `gsapp-*` nginx upstreams one app at a time with the previous config recorded) is Lee's to run.

**Shape gaps to close for parity (proposals, each needs Lee's yes):**
- Dev is control-plane mode with one DB (`web/sites/default`, `/data/db/gs.sqlite`); stage is a true multisite with 9 DBs. For parity, dev and the new prod should use the same `sites.php` layout as stage, with `dev.<domain>` and `stage.<domain>` in the host map.
- `BrandCatalog::domainFromHost()` and `sites.php` must map `dev.<domain>` / `stage.<domain>` (and `www.`) to the brand. Prefer one shared host-normalization helper for all tiers. Today some theme links on `dev.*` point to the live domain.

### Isolation essentials (all tiers)

- **Databases and backups.** Separate volume and SQLite files per tier. Dev and stage never share the prod DB and never hold live Stripe keys. Nightly backups per tier; stage keeps 14 snapshots, dev at least 1. Prod gets a backup before every deploy and migration. Copies down from prod are **sanitized** (accounts, emails, CRM data, tokens removed or masked).
- **Environment guard.** One variable, `GS_ENV=dev|stage|prod` (today the code uses `DRUPAL_ENV`; map or rename deliberately). Boot fails hard if dev/stage has any Stripe key starting `sk_live_`, `pk_live_`, or `rk_live_`; if prod has an `sk_test_` secret while live billing is enabled; if dev/stage does not have `GS_RESEND_DRY_RUN=1` and `GS_PUSH_DRY_RUN=1`; or if `DRUPAL_HASH_SALT` is missing or weak.
- **Search engines.** Dev and stage send `X-Robots-Tag: noindex, nofollow` and serve `Disallow: /` in `robots.txt` on every `dev.*` / `stage.*` host. Prod stays indexable.
- **Trusted hosts, cookies, CORS, redirects.** Each tier's trusted hosts list only its own hosts. Session cookies stay host-only (no `Domain=.globalstatus.app`), so a dev login never leaks to prod. The `/api/v1/*` CORS allowlist and Stripe success/cancel/portal return URLs are allowlisted per tier.
- **Map app proxies.** Each `gsapp-*` nginx sends CMS paths to the CMS of the **same tier**. Keep the variable-based `proxy_pass` with a resolver so a stopped CMS doesn't stop nginx from serving the landing page.
- **Persistent pages.** Landing (`brand-home.html`) and `/methodology/` updates go into the Fly machine config's embedded files, the image, or the volume, never only the ephemeral root filesystem.
- **Access on dev.** Drupal CMS logins only. See section 6.

## 2. The 4-stage Gitflow / release-candidate promotion pipeline

```
local feature branch -> dev (feat/globalstatus-dev, auto-deploy CMS dev) -> release candidate -> stage (stage/cms, frozen batch, manual) -> live (feat/globalstatus-prod, Lee merges)
```

1. **Local.** `php -l`, `composer validate`, SDC schema validation, `drush config:status`, JS `node --check`, Python unit tests, plus the pre-PR gate (Playwright, DDEV, Composer, PHPUnit). Put the results in the PR description.
2. **Dev.** Independent PRs still target `feat/globalstatus-dev`; PR CI green (**Web, PHP and Python checks**, **Rust fmt, clippy, test**, **WebAssembly build and size budget**); auto-deploy to `globalstatus-cms-dev`; the nightly integration build runs `drush cim` plus smoke tests on all 9 `dev.*` hosts. A red nightly freezes promotion and never promotes anything.
3. **Stage.** Each feature PR still holds one feature. Stack only dependent PRs. Only Lee, or a process he authorized, adds PRs to the release candidate. Merge each group as its own merge commit. Freeze the batch, run the full test suite once, and deploy staging once after Lee (or a process he authorized) approves it. Never bulk-merge dev into stage. Manual deploy with `DEPLOY.lock` and a recorded rollback image. Ship migrations or payments separately.
4. **Live.** Frozen release-candidate PR into `feat/globalstatus-prod`; **only Lee merges**.

Full commands and gates: [Deployment Process](Deployment-Process).

## 3. Content down, code up (Will's 2D views without collisions)

Will should be able to "talk content into place" with his 2D version of everything without colliding with Drupal code deploys. So code/config and content move in **opposite directions**:

| Flow | Direction | Carried by | Examples |
| --- | --- | --- | --- |
| **Code and config** | local -> dev -> stage -> prod | Git, image builds, `drush cim` | Modules, themes, SDCs, libraries, views/config, routes, recipes |
| **Content** | prod -> stage -> dev -> multidev | Sanitized DB and files sync | Will's 2D pages, blocks, layout overrides, Paragraphs, media, taxonomy, wiki/news entries |

Rules:
- Will's 2D pages, blocks, layout overrides, Paragraphs, media, and taxonomy are **content entities stored in the DB**, not files committed with code. Today much of `gs_web_app` content (PR #889, and #891 stacked on it) sits in module assets; move editable 2D content toward content entities over time, keeping bundled assets as fallbacks.
- **Will's content bots write content only through JSON:API, REST, Drush content commands, or Drupal Recipes.** They **never** push to `config/sync` (or `config/sync/<site_key>/`) and **never** push to protected branches (`feat/globalstatus-dev`, `feat/globalstatus-test`, `stage/*`, `feat/globalstatus-prod`, `main`).
- **`config_ignore`** protects UI-editable placement settings (block placement, layout overrides) from being overwritten by `drush cim`.
- **`config_split`** holds per-tier differences in `config/splits/dev`, `config/splits/stage`, `config/splits/prod` (for example dry-run mail on dev/stage, noindex, stub gateways).
- **Per-site sync folders** `config/sync/<site_key>/` keep each brand's config separate inside the multisite.
- A code deploy runs `drush updb` and `drush cim` but **never imports content**. A content sync **never changes code or config**.
- Content edited on prod flows down on a schedule or on demand, sanitized, so dev and stage mirror real content. Content created on dev or stage is promoted up only through an explicit content export/import of named entities, reviewed like a release.

Current state: `cms/config/sync` is empty (0 files), and `config_ignore` and `config_split` are not in `composer.json` yet. Adding them is a code change that goes through the normal four-stage flow.

## 4. Drupal 11 SDC + exportable config + explicit libraries

**One feature = one self-contained SDC** (or a small set) inside its module:

```
web/modules/custom/gs_<feature>/
  gs_<feature>.libraries.yml          # every JS/CSS dependency declared explicitly
  components/<name>/
    <name>.component.yml              # strict JSON Schema for props/slots, libraryOverrides.dependencies
    <name>.twig
    <name>.css / <name>.js            # auto-attached with the component
    README.md                         # prop schema + 2D fallback usage for Will's bots
  config/install/                     # feature config, uuid and _core.default_config_hash stripped
recipes/gs_<feature>/
  recipe.yml + config/                # Drupal 11 Recipe alternative for installable feature config
```

- **Component definition.** `<name>.component.yml` declares a strict JSON Schema for props and slots. The component's CSS/JS attach automatically when it renders.
- **Exportable config.** Ship the feature's Drupal config either as a Drupal 11 **Recipe** (`recipes/gs_<feature>/recipe.yml` + `config/`) or in `config/install/` with `uuid` and `_core.default_config_hash` stripped.
- **Explicit libraries.** Every JS/CSS dependency is declared in the module's `*.libraries.yml` and referenced from `libraryOverrides.dependencies` in `*.component.yml`. **No inline CDN `<script>` tags** and no ad hoc `<script>`/`<link>` tags in Twig.
- Components render the same on dev, stage, and prod because all assets come from declared libraries.
- **Will's 2D fallback:** each component `README.md` says how the 2D view renders when the interactive piece is unavailable, so content bots can place components safely.
- **CI checks:** the component schema validates; every library referenced by a component or template exists; no missing asset paths; config files have no `uuid` or `_core.default_config_hash`.
- **Current state:** no `*.component.yml` and no `components/` directories exist in the CMS yet, so SDC starts with new features (for example wrapping `gs_web_app` mounts) rather than a bulk rewrite. There are 29 `*.libraries.yml` files and about 1,013 YAML files under module `config/install`.

## 5. Strict multidev isolation and no-garbage release gates

### Multidev rules (devs and bots without collisions)

- **Branch names:** `feat/<area>-<slug>`, `fix/<area>-<slug>`, `chore/<slug>`, `docs/<slug>`; areas include `cms`, `globe`, `2d`, `sdc`, `infra`. Strictly one feature per branch and per PR. No direct commits to `feat/globalstatus-dev`, `stage/*`, or `feat/globalstatus-prod`; no force-push. See [Feature Branch Naming](Feature-Branch-Naming).
- **Isolated DB and subdomain per active feature or bot.** Each multidev checkout gets its own SQLite DB (and files), cloned from a **sanitized** prod DB, and its own preview host where one exists. Nobody tests on a shared dev DB in a way that another feature depends on. The shared dev sandbox shows the latest merged dev build; multidev is for work in progress.
- **Config lockstep.** **Never commit a blind full `drush cex` dump.** Diff `config/sync` (or the per-site `config/sync/<site_key>/` folder) and commit only the config that belongs to the feature. Export after importing the target branch's config so unrelated drift isn't captured.
- **CI collision and drift checks.** CI runs `drush cim --dry-run` against a prod-config baseline and fails on unexpected changes; `drush config:status` must be clean after install; PRs that touch the same config objects are flagged for ordering.
- **One sandbox.** `globalstatus-cms-dev` is a single shared environment; the latest deploy wins. PR preview deploys to dev must say in the PR which SHA is on dev.

### Garbage: hard-blocked from stage and prod

- Untested WIP; debug, stub, or test-only routes; `sk_test_` fixtures or test data leaking to prod.
- Files copied only to the ephemeral root filesystem, which vanish on restart (landing and methodology pages especially).
- Unreviewed public copy (must go through WOPR); "OSINT" or "NUKEMAP" in copy or SEO; stripped PyrateRadio mentions; invented testimonials or counts.
- Changes that cross Will's upstream layers, mesh, or splash-agreement boundaries, or replace `/index.html`.
- DB migrations without a backup; no recorded rollback target; failing CI checks.
- Exposed staff-only wiki or admin routes; AdSense on QuietEarth.
- Commits without clear reasoning or docs; mixed, unrelated experiments in one PR.
- Blind `drush cex` dumps; hardcoded passwords or login bypasses; live keys outside prod.

### Promotion gates

| Gate | Dev | Stage (release candidate) | Prod |
| --- | --- | --- | --- |
| Source | Feature PRs into `feat/globalstatus-dev` | Frozen release-candidate batch | The verified stage image SHA, never built ad hoc |
| Allowed | Feature flags, stub/test gateways, auto-resettable DB | Release candidate only | Approved release only |
| Required | CI green, noindex, dry-run mail/push | CI green (Web/PHP/Python, Rust, Wasm); independent code/security review; WOPR sign-off on public strings; real Stripe **test mode** end-to-end check; staff-wiki 403 check; DB backup and rollback SHA recorded; nightly green | Explicit Lee approval; live Stripe only after full stage pass; `DEPLOY.lock`; pre-deploy volume backup; post-deploy smoke test across all 9 domains; instant rollback runbook |
| Indexing | noindex, login gate | noindex | indexable |

### Enforced automatically vs by people

**Automatic (code, boot, CI, deploy scripts):**
- Boot guard on `GS_ENV` vs Stripe key prefixes, dry-run flags, and hash salt.
- noindex headers and robots disallow on dev/stage hosts.
- CI: lint/tests, secret scan, SDC schema and library checks, `drush cim --dry-run` drift check, config UUID/hash check, checks that `/index.html` and PyrateRadio references aren't removed, and a check that staff wiki routes return 403 to anonymous users.
- Deploy scripts: refuse prod deploys without `DEPLOY.lock`, a recorded rollback image, and a fresh backup; refuse to deploy an image SHA that wasn't verified on stage.
- The dev deploy workflow skips builds that would break `/app/` (already in PR #890).

**Human sign-off:**
- WOPR review of public copy.
- Independent review judgement.
- Lee's approval for prod merges, new Fly resources, DNS and certificate changes, and live Stripe.

Not every automatic check above exists in CI yet. Until one does, check it by hand and record the result on the PR.

## 6. Permanent dev-login rule for Will's bots

- Dev now uses **CMS (Drupal) logins**. The separate dev password box (basic auth) was removed (PR #890, commit c352d33ba). All 9 `dev.<domain>/` hosts redirect to `/user/login`.
- **When building and testing with a CMS account, always use `drush uli`:**

```bash
drush --uri=<domain> uli --name=<test_account>
# example:
drush --uri=https://dev.globalstatus.app uli --name=<test_account>
```

  or on the dev machine:

```bash
flyctl ssh console -a globalstatus-cms-dev -u app -C "drush user:login --no-browser --uri=https://dev.globalstatus.app <test_account>"
```

- **Never hardcode passwords**, never commit credentials, and **never add login bypasses** or test-only auth routes.
- Use dedicated test accounts per role, and change the `--uri` host for each `dev.<domain>` (sessions are per host).
- One-time login links are credentials: don't paste them into PRs, issues, commits, or logs.
- The leftover `GS_DEV_AUTH_PASSWORD` secret on `globalstatus-cms-dev` is from the removed basic-auth gate. Removing it needs Will's confirmation and Lee's approval; bots leave it alone.

## Related pages

- [Deployment Process](Deployment-Process)
- [Feature Branch Naming](Feature-Branch-Naming)
- [PRs and Reviewing](PRs-and-Reviewing)
- [Nightly Builds](Nightly-Builds)
- [Bot Guardrails](Bot-Guardrails)
- [Sigmap](Sigmap)
