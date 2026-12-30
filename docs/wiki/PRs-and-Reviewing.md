# PRs and Reviewing

Every change reaches dev, stage, and live through a pull request on **`lquessenberry/downtime-checker`**. Never open a PR against `willlccasey/downtime-checker`.

## Which base for which PR

| Step | PR base | Who merges |
| --- | --- | --- |
| Feature → dev | `feat/globalstatus-dev` | Lee, or whoever Lee authorizes for dev |
| Release-candidate group → RC | the release-candidate branch Lee names | Lee, or a process he authorized |
| Frozen RC batch → live | `feat/globalstatus-prod` | **Lee only** |

Independent PRs still target `feat/globalstatus-dev`. A PR's base branch tells reviewers which stage it is for. Put the stage in the title, for example `dev: globe county boundaries`, `rc: county boundaries`, `live: county boundaries`.

## Required PR structure

The repo has `.github/PULL_REQUEST_TEMPLATE.md`. Fill it in, and include all of the following:

```markdown
## Summary
- Issue: #
- Feature: <one sentence; one feature only>
- Stage: dev | stage | live
- Area: globe | cms | noglobe | <site> | visualizer | checker | docs

## What changed
- <files / modules / routes touched>
- <anything intentionally not changed>

## How it was tested
- Local: <commands run and results: node --check, php -l, python unittests, verify_all_layers.py, pre-PR gate (Playwright, DDEV, Composer, PHPUnit), manual checks>
- Dev: <dev PR link, CI result, dev environment URL checked, what you saw>
- Stage (for stage/live PRs): <stage PR link, staging URL checked, end-to-end result>
- Nightly: <latest nightly/scheduled status>

## Single-feature check
- [ ] This PR contains only this feature (list commits: <shas>)
- [ ] Not a bulk merge of dev into stage. Feature PRs hold one feature. Release-candidate groups follow [Bot Guardrails](Bot-Guardrails).

## Rollback
- How to undo: revert this PR with a revert PR (Lee merges live reverts)
- Files this PR adds that a revert would leave on the servers: <list or "none">

## Risks / notes
- Env vars or secrets by NAME only, data changes, cache-bust (?v=) changes, CMS lane notes

## Checklist
- [ ] Branch on lquessenberry/downtime-checker, named per Feature Branch Naming
- [ ] No secrets in the diff
- [ ] Did not touch .github/workflows/** (or Lee approved)
- [ ] CI green on the current head
- [ ] Promotion checklist from Deployment-Process included
```

For Will's bots, also end the PR with the checklist from `docs/will-handoff/RULES.md` (on the `docs/will-handoff` branch).

## Single-feature isolation rule

- One feature per feature PR. If a feature PR contains commits from more than one feature, split it.
- Independent PRs still target `feat/globalstatus-dev`. Stack only PRs that depend on each other.
- Only Lee, or a process he authorized, adds PRs to the release candidate. Merge each group as its own merge commit. Freeze the batch, then run the full test suite once.
- **Never** open a PR that merges all of `feat/globalstatus-dev` into a stage branch.
- Check isolation before asking for review:

```bash
git fetch origin
git log --oneline origin/<base>..HEAD        # every commit should belong to this feature
git diff --stat origin/<base>...HEAD         # files should match the feature's scope
```

## Automated checks

| Check | Workflow | What it does | Required |
| --- | --- | --- | --- |
| Web, PHP and Python checks | `pr-ci.yml` (**PR CI**) | `node --check` on globe/visualizer JS, `php -l` on PHP, Python unit tests under `scripts/`, guardrails (no credential-like files, no private simulator, no GADM in web, no SPLC exports) | Yes |
| Rust fmt, clippy, test | `pr-ci.yml` | Rust workspace checks, skipped when there is no Rust workspace | Yes when present |
| WebAssembly build and size budget | `pr-ci.yml` | wasm build and size budget, skipped when there are no wasm crates | Yes when present |
| One agile cycle | `gsa-morning-cycle.yml` | Extra product check on PRs touching globe paths | Informational |
| Copilot review gate / Request Copilot review | `copilot-review.yml` | Asks Copilot to review. Often red when Copilot is out of quota. | Review signal, see below |
| Deploy CMS dev | `deploy-cms-dev.yml` (on `feat/cms-dev-env`) | Builds a dev preview for PRs into `feat/globalstatus-dev` | Dev preview |

Rulesets on the fork: `dev` (`feat/globalstatus-dev`), `prod` (`feat/globalstatus-prod`), `test` (`feat/globalstatus-test`). Each blocks deletion and force-push (`non_fast_forward`), requires changes to go through a pull request, and turns on Copilot code review. The `prod` ruleset lets repository admins bypass.

## Review: bots vs humans

**Bot / peer review checklist** (a reviewing bot or another contributor):
- [ ] PR targets the correct base for its stage, and the previous stage is recorded as passed
- [ ] One feature only; commit list and diff match the stated scope
- [ ] CI green on the **current** head SHA
- [ ] Local, dev, and (where relevant) stage test evidence is written down and believable
- [ ] No secrets, tokens, FTP logins, `sk_`, `rk_`, `whsec_`
- [ ] No changes to `.github/workflows/**`, Fly config, DNS, or deploy scripts unless Lee approved
- [ ] Follows `.github/copilot-instructions.md`: no paid or non-FOSS defaults, no NUKEMAP/NukeSim code, no scraping of RadioReference/Broadcastify, no doxxing layers, `esc()` before `innerHTML`
- [ ] Follows `docs/will-handoff/RULES.md` content and lane rules (CMS, marketing copy, ads, and pricing are Lee's lane)
- [ ] Rollback notes present
- [ ] Nightly / scheduled status is not red for this change

**Human approval gates:**
- **Lee owns live merges** into `feat/globalstatus-prod`. A bot approval is never a live approval.
- Only Lee, or a process he authorized, adds PRs to the release candidate and approves the staging deploy.
- Stage merges into `stage/globalstatus` and `stage/cms` belong to Lee's sync routine.
- CMS changes (`cms/**`, Drupal config, billing, mail, ads) wait for Lee's review.
- Will decides product questions in his lane. If a rule says "Lee decides", wait.

## Merge strategy

- Merge with a normal merge, squash, or rebase **through the GitHub PR merge button**, as Lee prefers. Don't push merge commits directly to shared branches.
- **No force-push**, no `--force-with-lease`, no history rewrites on any branch.
- **No self-merging to live.** Bots don't merge their own PRs into `feat/globalstatus-prod`, and don't turn on auto-merge for live PRs.
- Don't merge a PR with red required checks, unresolved blocking review comments, or a red nightly.
- After a live merge, watch **Deploy Fly (globe files only)** and verify the live site.

## Keeping a PR current

If the base moved, merge the base into the feature branch and push normally:

```bash
git fetch origin
git switch feat/<area>-<slug>
git merge origin/feat/globalstatus-dev
git push origin feat/<area>-<slug>
```

Never rebase and force-push a pushed branch.
