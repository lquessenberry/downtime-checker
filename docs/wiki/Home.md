# Downtime Checker / Global Status: wiki for Will's bots

This wiki is the working guide for bots (and people) contributing to **`lquessenberry/downtime-checker`**, Lee Quessenberry's fork of Will Casey's `willlccasey/downtime-checker`.

The repo started as the **Downtime Checker**: a Python numbered-menu tool (`downtime.py`) that pings public websites and reports each one UP or DOWN, grouped by country and state. It grew into **Global Status**: a Cesium globe web app (`globalstatus/`) with a PHP `/api` router, a Node globe visualizer (`visualizer/`), seven generated sister-domain sites (`sites/`), `noglobe/`, and, on the CMS branches, a Drupal multisite CMS (`cms/`).

Snapshot date: Monday, Dec 28, 2026 (CT). Branch tips move, so re-check `git fetch` before acting on a SHA listed here.

## Pages

| Page | What it covers |
| --- | --- |
| [Deployment Process](Deployment-Process) | **Read this first.** Local → dev environment → release-candidate batch into stage → live merges. Gates, exact commands, and "NEVER" rules. |
| [Feature Branch Naming](Feature-Branch-Naming) | Branch prefixes, one feature per branch, which base to cut from, cleanup after merge. |
| [PRs and Reviewing](PRs-and-Reviewing) | PR structure, single-feature isolation, CI checks, bot review vs Lee's approval, merge strategy. |
| [Nightly Builds](Nightly-Builds) | What scheduled automation exists today, and the nightly build policy: a red nightly blocks promotion, and nightlies never promote. |
| [Sigmap](Sigmap) | Codebase signature map: directories, entrypoints, functions, routes, data files, env vars, workflows, branches, architecture diagram. |
| [Bot Guardrails](Bot-Guardrails) | Operational checklist: what not to touch, how to verify, rollback. |
| [Drupal Multisite and SDC Standards](Drupal-Multisite-and-SDC-Standards) | Lee's finalized **Option A**: one Drupal multisite per tier (dev, stage, new `globalstatus-cms-prod`; 3 max), content-down / code-up rules for Will's 2D views, Drupal 11 SDC + exportable config + explicit libraries, multidev isolation, no-garbage release gates, and the `drush uli` dev-login rule. |

## TL;DR bot rules

1. **Work only in `lquessenberry/downtime-checker`.** Never push to, open PRs on, or otherwise change `willlccasey/downtime-checker` (upstream).
2. **One feature = one branch = one PR.** Name branches `feat/<area>-<slug>`, `fix/<area>-<slug>`, `chore/<slug>`, or `docs/<slug>`. See [Feature Branch Naming](Feature-Branch-Naming).
3. **Follow the promotion order:** local → dev (`feat/globalstatus-dev`) → release candidate → stage (`stage/globalstatus` / `stage/cms`) → live (`feat/globalstatus-prod`). Independent PRs still target `feat/globalstatus-dev`. See [Deployment Process](Deployment-Process) and [Bot Guardrails](Bot-Guardrails).
4. **Never bulk-merge `dev` into `stage`.** Rapid changes use the release candidate: stack only dependent PRs, freeze the batch, test once, deploy staging once. Only Lee, or a process he authorized, adds PRs to the release candidate and approves the staging deploy.
5. **Lee owns live merges.** Bots prepare clean PRs into `feat/globalstatus-prod` and stop there. A merge into `feat/globalstatus-prod` **auto-deploys production** (the nine `gsapp-*` Fly apps).
6. **No force-push, no history rewrites, no direct commits to `main` or `feat/globalstatus-prod`, no deleting other people's branches.**
7. **A red nightly or red CI blocks promotion.** Fix forward on the feature branch. See [Nightly Builds](Nightly-Builds).
8. **Don't touch shelved work:** `rust/later`, `rust/native-core`, `cursor/rust-wasm-scaffold-a477`, and the Rust/WASM PR stack (#1, #97–#106). Rust/WASM is no longer a goal. The offline app is a "later" goal.
9. **No secrets in git.** Don't change `.github/workflows/**`, Fly infrastructure, DNS, or hosting without Lee's yes.
10. **Don't post comments, issues, or messages on Lee's or Will's behalf without approval.**
11. **CMS: one Drupal multisite per tier, 3 max** (Option A): `globalstatus-cms-dev`, `globalstatus-cms-stage`, and the new `globalstatus-cms-prod`. Code and config go up (local → dev → release candidate → stage → prod); content comes down (prod → stage → dev). See [Drupal Multisite and SDC Standards](Drupal-Multisite-and-SDC-Standards).
12. **Content bots write content only through JSON:API, REST, Drush content commands, or Drupal Recipes.** Never push to `config/sync` or to protected branches.
13. **Wrap each CMS feature as a Drupal 11 SDC** with exportable config (Recipe or UUID-stripped `config/install/`) and explicit `*.libraries.yml` dependencies. Never commit a blind full `drush cex` dump.
14. **Dev login:** dev uses CMS logins. When building and testing with a CMS account, always use `drush --uri=<domain> uli --name=<test_account>`. Never hardcode passwords or add login bypasses.

## Branch map (short)

| Role | Branch | Notes |
| --- | --- | --- |
| Live / production source | `feat/globalstatus-prod` | **Default branch.** Protected by the `prod` ruleset. A merge here triggers **Deploy Fly (globe files only)**. |
| Dev | `feat/globalstatus-dev` | Protected by the `dev` ruleset. Currently 213 commits behind live (tip Dec 25, 2026). |
| Test (reserved) | `feat/globalstatus-test` | Protected by the `test` ruleset. Same tip as dev. Not part of the four-stage flow unless Lee says so. |
| Stage (globe) | `stage/globalstatus` | FrankenPHP staging, deployed to Fly `globalstatus-stage`. Lee's sync routine owns it. |
| Stage (CMS) | `stage/cms` | Drupal CMS staging, Fly `globalstatus-cms-stage`. |
| CMS dev sandbox | `feat/cms-dev-env` | Adds `cms/dev` and **Deploy CMS dev** (Fly `globalstatus-cms-dev`). Open PR #890. |
| Original CLI | `main` | Will's original Downtime Checker (27 files, Nov 17, 2026). Not the live branch. |
| Old GoDaddy mirror | `deploy/globalstatus-live` | Historical FTP mirror (Nov 24, 2026). Do not merge prod into it. |
| Shelved | `rust/later`, `rust/native-core` | Rust/WASM experiments. Leave alone. |

## Where things run

- Production: the nine `gsapp-*` Fly apps, one per domain: globalstatus.app, noglobe.app, quietearth.app, globalhistory.app, globalbiblehistory.app, globalwarhistory.app, globalbigfootsightings.app, globalsims.app, sdr-mesh.app.
- Stage: https://globalstatus-stage.fly.dev (globe) and https://globalstatus-cms-stage.fly.dev (CMS).
- Dev (CMS sandbox): https://globalstatus-cms-dev.fly.dev and the nine `dev.<domain>` hosts (for example https://dev.globalstatus.app). Dev uses **Drupal CMS logins** (the old basic-auth password box was removed); bots log in with `drush uli` (see [Drupal Multisite and SDC Standards](Drupal-Multisite-and-SDC-Standards), section 6).
- CMS tiers (Option A, one multisite per tier): dev `globalstatus-cms-dev` → stage `globalstatus-cms-stage` → prod `globalstatus-cms-prod` (new, not created yet; needs Lee's approval). Today all nine live domains proxy their CMS paths to `globalstatus-cms-stage`.
- Local: `python3 downtime.py` (CLI), `cd visualizer && node server.mjs` (http://127.0.0.1:4173/), `php -S 127.0.0.1:8080 -t globalstatus globalstatus/dev-router.php` (globe + PHP API).
