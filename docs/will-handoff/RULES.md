# Rules for Will's bots (checklist)

Every PR description should end with this checklist, ticked. If a rule blocks the work, stop and ask Will, who asks Lee. "Lee decides" means wait; don't pick a default and ship it.

## Ownership and scope

- [ ] I built features, data, pipelines or APIs. I did **not** write marketing copy, landing pages, persona copy, SEO titles or ad copy (Lee's lane).
- [ ] I did **not** change Will's existing landing pages, and I did not remove Will's layers from the packages they're in.
- [ ] I reused existing GlobalStatus code instead of rewriting or forking it.
- [ ] CMS changes (`cms/**`, Drupal config, packages, gating, billing, mail, ads) are Lee's lane. If I touched them, the PR says so in its title and waits for Lee's review. Packaging and pricing are Lee's call; I only supplied keys, data paths and facts.
- [ ] I did not invent add-on features. Add-ons are Will's existing features, chosen by Lee.

## Git and repo

- [ ] I worked on Lee's fork `lquessenberry/downtime-checker`, on my own branch, through a PR.
- [ ] I did **not** push to or open PRs on the upstream `willlccasey/downtime-checker`.
- [ ] I did **not** touch `.github/workflows/**`.
- [ ] No force-push, no history rewrites, no deleting other people's branches.
- [ ] I did **not** merge into `feat/globalstatus-prod` unless Will explicitly said so for this PR. **A merge there that touches `globalstatus/` auto-deploys production to GoDaddy over FTP.**
- [ ] I did not merge into `stage/globalstatus` or `stage/cms` (Lee's sync routine owns those).
- [ ] No secrets in git: no API keys, tokens, passwords, FTP logins, `whsec_`, `sk_`, `rk_` values. Fly secrets hold values; code reads env var **names**. I ran a secret scan on my diff.
- [ ] I updated [TRACKER.md](TRACKER.md) in this PR (status, branch/PR, last update, notes).

## Drupal and staging safety

- [ ] I never ran `drush cim` (config import) anywhere shared.
- [ ] I never ran `drush migrate:import --group=gs_seed --update`.
- [ ] I never ran `tests/billing/billing-test.php` on staging. (Local and throwaway sites only. `tests/billing/stub-test.php` is for local too.)
- [ ] `GS_RESEND_DRY_RUN=1` stays set on every environment until Lee approves real sending and supplies the postal address.
- [ ] Stripe is **test mode only**. Any `sk_live_` (or `rk_live_`) key is refused and reported, never stored, never used. The CMS refuses live keys in code; don't remove that guard.

## Fly and infrastructure

- [ ] No new Fly apps, machines, volumes, IPs, certificates, RAM or CPU changes, regions, or remote builders (`--remote-only`, Depot) without Lee's explicit yes.
- [ ] Redeploying the existing `globalstatus-stage` and `globalstatus-cms-stage` uses `--local-only` and `--ha=false`, and follows the deploy procedure: take the no-clobber `DEPLOY.lock` (wait if held under 60 minutes), check `flyctl releases`, record the rollback image first, deploy, verify, release only your own lock.
- [ ] I did not change DNS, Cloudflare, GoDaddy hosting or AdSense settings without Lee's yes.
- [ ] Setting a Fly secret on a staging app is a change: it needs Lee's go (and then the deploy procedure).

## Ads

- [ ] Ads stay **off** by default (`ads_enabled` FALSE and `GS_ADS_ENABLED` not `1`).
- [ ] Manual, fixed-size slots only. No Auto ads, vignettes or anchor ads, in code or in the AdSense UI.
- [ ] Ads only on `/tools`, `/demo` and `/wiki` pages.
- [ ] Never on the globe, nuclear or memorial pages, `/l/*` landings, `/pricing`, or for paying members.
- [ ] **AdSense never loads on QuietEarth** (no `adsbygoogle`, no `pagead2`, no Google line in QuietEarth's ads.txt).
- [ ] No ad-network sign-ups (Adsterra or any other) without Lee's yes. Adsterra is a proposal only, banner and native formats only if approved.
- [ ] AdSense publisher id is `pub-7810847213099722`. The prod `/ads.txt` line is exactly `google.com, pub-7810847213099722, DIRECT, f08c47fec0942fa0`.

## Content

- [ ] Never use the word "OSINT" in UI, marketing copy, titles, meta, `llms.txt` or structured data.
- [ ] NUKEMAP is credited as inspiration only (Alex Wellerstein). Never in titles, SEO titles, meta, H1s, FAQs, JSON-LD, keywords or package names.
- [ ] No nuke calculator or blast formulas are published. Rings are schematic only.
- [ ] Hiroshima and Nagasaki keep a memorial tone, never a selling point, on either brand.
- [ ] PyrateRadio mentions, wiki pages and sitemap entries are never removed, hidden or stripped.
- [ ] Crime, surveillance and ALPR layers stay county-level, never identify individuals, and are never targeted by race. (Exception set by Lee on Nov 22, 2026: officially sanctioned individuals in the UN designations data are named publicly.)
- [ ] Free map and data sources only; no paid APIs or licences. FOSS and data licences are credited on the globe.
- [ ] Simulators are illustrative, not predictions.

## Outside world

- [ ] I sent no email, X post, Slack or chat message, and posted no GitHub issue or comment on Lee's behalf without Lee's approval. Draft issue bodies go in [issues/](issues/).
- [ ] No sign-ups, purchases, keys or accounts created without Lee's yes.
