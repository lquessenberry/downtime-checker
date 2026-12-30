# Bot Guardrails

Checklist for Will's bots working in `lquessenberry/downtime-checker`. Also read `docs/will-handoff/RULES.md` on the `docs/will-handoff` branch and `.github/copilot-instructions.md`.

## Before you start

- [ ] `git remote -v` shows `lquessenberry/downtime-checker`. No remote points at `willlccasey/downtime-checker` for pushing.
- [ ] `git fetch origin`, then note the current tips of `feat/globalstatus-dev`, `stage/globalstatus`, `stage/cms`, `feat/globalstatus-prod`.
- [ ] You know which single feature you are working on and which stage it is in.
- [ ] Your branch follows [Feature Branch Naming](Feature-Branch-Naming) and holds one feature.

## Never

- **Never** push to, open PRs on, or change `willlccasey/downtime-checker` (upstream).
- **Never** force-push, `--force-with-lease`, rewrite history, or delete other people's branches.
- **Never** commit directly to `main`, `feat/globalstatus-prod`, `feat/globalstatus-dev`, `feat/globalstatus-test`, `stage/globalstatus`, or `stage/cms`.
- **Never** merge into `feat/globalstatus-prod`. Lee owns live merges, and a merge there deploys production.
- **Never** merge into `stage/globalstatus` or `stage/cms` unless Lee says so for that PR.
- **Never** bulk-merge all of `feat/globalstatus-dev` into `stage/globalstatus` or `stage/cms`.
- **Never** skip a stage. Rapid changes go through the release candidate, then one freeze, one full test run, and one staging deploy (Lee, Dec 30, 2026). See **Release candidate** below.
- **Never** promote while CI or the nightly is red.
- **Never** touch shelved work: `rust/later`, `rust/native-core`, `cursor/rust-wasm-scaffold-a477`, the Rust/WASM PR stack (#1, #97–#106). Rust/WASM is no longer a goal. The offline app is a "later" goal (issue #67 and related low-bandwidth issues stay open as later work).
- **Never** merge `feat/globalstatus-prod` into `deploy/globalstatus-live`.
- **Never** commit secrets: API keys, tokens, passwords, FTP logins, `sk_`, `rk_`, `whsec_`, `.env`, `.pem`, private keys.
- **Never** change `.github/workflows/**`, rulesets, Fly apps/machines/volumes/secrets, DNS, GoDaddy hosting, or AdSense without Lee's explicit yes.
- **Never** deploy to production by hand (FTP or `fly deploy`).
- **Never** use a church FTP account.
- **Never** run `drush cim` or `drush migrate:import --group=gs_seed --update` by hand on shared environments, or billing tests on staging. (Deploy automation may run `drush updb` and `drush cim` as part of a code deploy; it never imports content.)
- **Never** post comments, issues, emails, or chat messages on Lee's or Will's behalf without approval.
- **Never** hardcode passwords, commit credentials, or add login bypasses or test-only auth routes. Dev uses CMS logins: always use `drush --uri=<domain> uli --name=<test_account>` when building and testing with a CMS account.
- **Never** commit a blind full `drush cex` dump. Commit only the config that belongs to your feature.
- **Never** (content bots) push content to `config/sync` or `config/sync/<site_key>/`, or to protected branches. Write content only through JSON:API, REST, Drush content commands, or Drupal Recipes.
- **Never** add inline CDN `<script>` tags to CMS components. Declare every dependency in `*.libraries.yml` and `libraryOverrides.dependencies`.
- **Never** create Fly apps, volumes, certificates, or DNS records (including the new `globalstatus-cms-prod`), or put live Stripe keys outside prod.
- **Never** promote garbage to stage or prod: untested WIP, debug/stub/test-only routes, `sk_test_` fixtures or test data, files only on the ephemeral root filesystem, unreviewed public copy, DB migrations without a backup, or mixed unrelated experiments in one PR.

## Release candidate (Lee, Dec 30, 2026)

The release candidate is storage for rapid changes. Lee wants the easiest, cheapest way to test and deploy stacked PRs.

- Each feature PR still holds one feature.
- Independent PRs still target `feat/globalstatus-dev`.
- Before opening a feature PR, run the existing pre-PR gate: local Playwright, DDEV, Composer, and PHPUnit. Put the results in the PR description.
- Stack only PRs that depend on each other.
- Only Lee, or a process he authorized, adds PRs to the release candidate and approves the staging deploy.
- Merge each group as its own merge commit so it can be reverted.
- Freeze the batch, then run the full test suite once and deploy to staging once.
- Ship risky changes such as migrations or payments separately.
- Merging into `feat/globalstatus-prod` still needs Lee's explicit approval.

## CMS: Drupal multisite, SDC, and dev login

Full rules: [Drupal Multisite and SDC Standards](Drupal-Multisite-and-SDC-Standards).

- **Option A:** one Drupal multisite per tier, 3 max: dev `globalstatus-cms-dev` (`dev.<domain>`), stage `globalstatus-cms-stage` (`stage.<domain>`, planned), and the new `globalstatus-cms-prod` (live domains; not created yet).
- **Code and config go up** (local → dev → release candidate → stage → prod). **Content comes down** (prod → stage → dev → multidev, sanitized). A code deploy runs `drush updb` and `drush cim` but never imports content; a content sync never changes code or config.
- `config_ignore` protects UI-editable placement settings; `config_split` holds per-tier differences (`config/splits/dev`, `config/splits/stage`, `config/splits/prod`); `config/sync/<site_key>/` keeps each brand's config separate.
- One feature = one self-contained SDC with exportable config and explicit libraries.
- Each active feature or bot gets its own isolated multidev DB (and subdomain where one exists), cloned from a sanitized prod DB. CI runs `drush cim --dry-run` against a prod-config baseline.
- **Permanent dev-login rule:** dev uses CMS logins instead of the old dev password box. Always use `drush --uri=<domain> uli --name=<test_account>`, for example `drush --uri=https://dev.globalstatus.app uli --name=<test_account>`. Never hardcode passwords or add login bypasses.

## Writing PRs

- Use the structure in [PRs and Reviewing](PRs-and-Reviewing): summary, what changed, how tested (local / dev / stage), single-feature check, rollback, risks, checklist.
- Target the base for the stage you are in. Put the stage in the title.
- Link the previous stage's PR.
- Keep the diff to the feature. No drive-by reformatting.

## Verify before promoting

| Moving to | Must be true |
| --- | --- |
| Dev | Local checks pass (`node --check`, `php -l`, Python unit tests, `verify_all_layers.py --no-network`), pre-PR gate results are in the PR description (local Playwright, DDEV, Composer, PHPUnit), feature works locally, no secrets |
| Stage | Release-candidate batch is frozen, full test suite ran once, staging deployed once after Lee (or a process he authorized) approved it, CI green, nightly green. Risky changes (migrations, payments) shipped separately |
| Live | Frozen release-candidate batch passed staging, CI green on current head, nightly green, Lee explicitly approves and merges |

## Rollback protocol

1. Stop promoting. Don't push more changes on top of a bad deploy.
2. Report what broke, where (dev / stage / live), the commit or PR, and when (CT).
3. **Live:** open a revert PR with GitHub's **Revert** on the merged PR. Lee merges it, and the revert deploys automatically. The Fly sync never deletes files, so tell Lee about files the bad PR added.
4. **Stage:** Lee redeploys the recorded rollback image.
5. **Dev:** revert the feature PR into dev with a new PR.
6. Fix forward on a new `fix/<area>-<slug>` branch through the full flow.

## Known issues to be aware of (Dec 28, 2026)

- `feat/globalstatus-dev` is 213 commits behind `feat/globalstatus-prod`. Lee decides how to refresh it.
- `stage/globalstatus` has diverged from live (783 unique commits; 109 live commits not in stage). Don't sync it yourself.
- **Refresh static data** fails because it tries to push to the protected `feat/globalstatus-prod` (GH013). PRs #108 and #132 propose a PR-based fix.
- Older docs (`CONTRIBUTING.md`, `docs/CONTRIBUTING-WILL.md`, PR template) describe merging straight to `feat/globalstatus-prod` and GoDaddy FTP deploys. Follow [Deployment Process](Deployment-Process) instead.
