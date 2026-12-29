# Deployment Process: local → dev → single features into stage → live

> **This is the rule for every change.** A change moves through four stages, in order, and never skips one.
>
> **1. LOCAL** (your feature branch, tested on your machine)
> → **2. DEV** (`feat/globalstatus-dev`, the dev environment)
> → **3. STAGE** (`stage/globalstatus` or `stage/cms`), **one single feature at a time**
> → **4. LIVE** (`feat/globalstatus-prod`), **merged only by Lee**
>
> If a change has not passed the stage before it, it does not move forward. No exceptions for "small", "docs-only-but-it-changes-build", "urgent", or "CI is green".

Repo: `lquessenberry/downtime-checker` only. Never the upstream `willlccasey/downtime-checker`.

## Why this matters

- `feat/globalstatus-prod` is the **default branch and the live source**. The **Deploy Fly (globe files only)** workflow runs on every push to it and syncs globe files to the nine production `gsapp-*` Fly apps (globalstatus.app and the sister domains). **Merging to live is deploying to live.**
- `stage/globalstatus` is what gets built for the FrankenPHP staging app `globalstatus-stage`. `stage/cms` feeds the CMS staging app `globalstatus-cms-stage`. Lee's sync routine owns both.
- `feat/globalstatus-dev` is the dev branch (protected by the `dev` ruleset). The CMS dev sandbox workflow (**Deploy CMS dev**, Fly `globalstatus-cms-dev`) deploys pushes to `feat/globalstatus-dev`. That workflow currently lives on `feat/cms-dev-env` (PR #890), not yet on the default branch.

Older docs in the repo (`CONTRIBUTING.md`, `docs/CONTRIBUTING-WILL.md`, the PR template) describe the earlier shortcut "open a PR into `feat/globalstatus-prod`, merge when CI is green, merge deploys". **That shortcut is superseded by this four-stage process.** Those docs also still describe GoDaddy FTP as the production deploy. Production now goes to Fly through **Deploy Fly (globe files only)**, and the three FTP workflows are manual-dispatch only.

## Current state to know (Dec 28, 2026, CT)

| Branch | Tip | Position vs live |
| --- | --- | --- |
| `feat/globalstatus-prod` (live) | `149a37b4d`, Dec 28 2:40 PM CT | n/a |
| `feat/globalstatus-dev` | `9c4f30bc5`, Dec 25 6:21 PM CT | 213 commits behind live, 0 ahead |
| `feat/globalstatus-test` | same as dev | 213 behind |
| `stage/globalstatus` | `44c67adf0`, Dec 26 8:21 PM CT | diverged: 783 unique commits, 109 live commits not in it |
| `stage/cms` | `f22fb34ec`, Dec 25 7:32 PM CT | diverged |

**Dev is behind live.** Until Lee brings `feat/globalstatus-dev` up to date, a PR from a branch cut from live into dev would carry unrelated live commits. Bots must **not** "fix" this by merging, rebasing, or force-pushing dev. Report it to Lee and wait. Lee decides how dev is refreshed.

---

## Stage 1: LOCAL

**Goal:** one feature, working and tested on your own machine, on its own branch.

1. Start from the right base (see [Feature Branch Naming](Feature-Branch-Naming)). Normally that is the latest `feat/globalstatus-dev` once Lee has refreshed it. If Lee says otherwise for a piece of work, follow Lee.

```bash
git clone https://github.com/lquessenberry/downtime-checker.git   # first time only
cd downtime-checker
git remote -v            # must show lquessenberry/downtime-checker only
git fetch origin
git switch -c feat/<area>-<slug> origin/feat/globalstatus-dev
```

2. Make the change for **one** feature only.
3. Run the same checks CI runs, locally:

```bash
# JavaScript syntax (same as PR CI)
for f in globalstatus/*.js sites/bigfoot-board/*.js visualizer/*.mjs visualizer/lib/*.mjs; do node --check "$f"; done
# PHP lint
for f in globalstatus/*.php scripts/*.php noglobe/*.php sites/bigfoot-board/*.php; do php -l "$f"; done
# Python unit tests
for t in scripts/*/tests/test_*.py scripts/*/test_*.py; do python3 -m unittest "$t"; done
# Layer verification (offline mode skips network checks)
python3 verify_all_layers.py --no-network
```

4. Run the app locally and look at the feature:
   - CLI checker: `python3 downtime.py`
   - Node visualizer: `cd visualizer && node server.mjs`, then open http://127.0.0.1:4173/ (Cesium at `/cesium.html`)
   - Globe + PHP API: `php -S 127.0.0.1:8080 -t globalstatus globalstatus/dev-router.php`, then open http://127.0.0.1:8080/
   - Sister sites: `python3 sites/build.py` builds `sites/<folder>/` from `globalstatus/`
   - CMS (on CMS branches): use the CMS test suites under `cms/tests/` locally only. Never run billing tests on staging.
5. Scan your diff for secrets: `git diff --cached | grep -inE 'sk_live|sk_test|rk_|whsec_|api[_-]?key|password|token|BEGIN .*PRIVATE'`
6. Commit with a clear message and push **your feature branch**:

```bash
git add <files for this feature>
git commit -m "feat(<area>): <what changed>"
git push -u origin feat/<area>-<slug>
```

**Exit gate for Stage 1:** local checks pass, the feature works locally, the branch holds only this feature, and there are no secrets.

> **NEVER** commit on `main`, `feat/globalstatus-prod`, `feat/globalstatus-dev`, or a `stage/*` branch directly. Always work on a feature branch.
> **NEVER** `git push --force` or `--force-with-lease`.
> **NEVER** deploy from your machine to production (no manual FTP, no `fly deploy` to `gsapp-*`).

---

## Stage 2: DEV ENVIRONMENT

**Goal:** prove the feature integrates with everything else in a real deployed environment.

1. Open a PR **from your feature branch into `feat/globalstatus-dev`** on `lquessenberry/downtime-checker`. Use the PR structure in [PRs and Reviewing](PRs-and-Reviewing).

```bash
gh pr create -R lquessenberry/downtime-checker \
  --base feat/globalstatus-dev --head feat/<area>-<slug> \
  --title "<area>: <feature>" --body-file pr-body.md
```

2. Wait for **PR CI** to finish. The real checks are **Web, PHP and Python checks**, **Rust fmt, clippy, test**, and **WebAssembly build and size budget**. All must be green.
3. Once the PR is merged into `feat/globalstatus-dev` (Lee, or whoever Lee authorizes for dev), check the feature in the dev environment:
   - CMS: **Deploy CMS dev** deploys `feat/globalstatus-dev` to `globalstatus-cms-dev`. Check https://globalstatus-cms-dev.fly.dev/_dev/ and the `dev.<domain>` hosts. There is one sandbox, so the latest deploy replaces the previous one.
   - Globe: if no globe dev deploy exists for your change, run it locally against the merged dev commit and say so in the PR.
4. Check dev-only concerns: environment variables and Fly secrets by **name**, config, caches, data files, and that nothing else broke.
5. Watch the next [nightly build](Nightly-Builds). A red nightly blocks promotion.

**Exit gate for Stage 2:** merged into dev, CI green, verified in the dev environment, nightly green, and the PR records what was tested.

> **NEVER** open the first PR for new work straight into `stage/*` or `feat/globalstatus-prod`.
> **NEVER** push directly to `feat/globalstatus-dev`. It requires PRs (ruleset `dev`).

---

## Stage 3: SINGLE FEATURES INTO STAGE

**Goal:** validate **one** feature, alone, in staging, so that if staging breaks you know exactly which feature caused it.

1. Pick **one** feature that passed Stage 2.
2. Promote **only that feature** into stage, either:
   - a **single-feature PR** from the feature branch into `stage/globalstatus` (globe) or `stage/cms` (CMS), or
   - a **cherry-pick** of that feature's commits onto a new branch cut from the stage branch, then a PR into stage:

```bash
git fetch origin
git switch -c promote/<slug>-stage origin/stage/globalstatus
git cherry-pick -x <commit-sha-of-this-feature>...   # only this feature's commits
git push -u origin promote/<slug>-stage
gh pr create -R lquessenberry/downtime-checker --base stage/globalstatus --head promote/<slug>-stage \
  --title "stage: <feature> (single feature)" --body-file pr-body.md
```

   If the cherry-pick conflicts, stop and report. Do not resolve by pulling in other features.
3. **Lee's sync routine owns `stage/globalstatus` and `stage/cms`.** Bots prepare the single-feature PR. They do not merge it unless Lee says so for that PR.
4. After it lands, staging is deployed by Lee's procedure (Fly `globalstatus-stage` / `globalstatus-cms-stage`, with the deploy lock, rollback image recorded first, `--local-only --ha=false`). Bots do not redeploy staging on their own.
5. Verify **that one feature** end to end on staging: the feature itself, the pages around it, `/api` routes it touches, and the browser console.
6. Only after that feature passes on stage do you start promoting the **next** feature.

**Exit gate for Stage 3:** the single feature is verified on staging, CI is green, the nightly is green, and the result is written on the PR.

> **NEVER** bulk-merge `feat/globalstatus-dev` into `stage/globalstatus` or `stage/cms`.
> **NEVER** put two or more unverified features in one stage PR.
> **NEVER** promote a feature to stage that has not passed dev.
> **NEVER** merge `feat/globalstatus-prod` into stage, or stage into prod, to "sync" them. Ask Lee.

---

## Stage 4: LIVE MERGES

**Goal:** ship one feature that has passed local, dev, and stage.

1. Open a PR for **that single feature** into `feat/globalstatus-prod`. Reference the dev PR and the stage PR, and include the stage verification.
2. CI must be green on the current head. Review comments must be resolved.
3. **Lee merges.** Bots do not merge into `feat/globalstatus-prod`. Bots do not enable auto-merge on live PRs.
4. After Lee merges, **Deploy Fly (globe files only)** runs automatically and syncs the globe files to the nine `gsapp-*` apps. Watch it: https://github.com/lquessenberry/downtime-checker/actions/workflows/deploy-fly.yml
5. Check the live site for the feature. Record the result.
6. Clean up the feature branch (see [Feature Branch Naming](Feature-Branch-Naming)).

**Exit gate for Stage 4:** Lee merged, the Fly deploy succeeded, and the feature is verified live.

> **NEVER** merge to live without the feature passing stage.
> **NEVER** self-merge to live.
> **NEVER** force-push any branch, and never rewrite `feat/globalstatus-prod`.

---

## Rollback

- **Live:** revert through a PR. On the merged PR, use GitHub's **Revert** to open a revert PR, and Lee merges it. The revert deploys the same way. The Fly sync only adds and overwrites files and never deletes, so files a bad PR added stay on the servers. Tell Lee if they must be removed.
- **Stage:** Lee redeploys the recorded rollback image for the staging app. Bots report; they don't roll back staging themselves.
- **Dev:** revert the feature's PR into dev with a new PR.
- Never "undo" a deploy with a manual FTP upload or a hand-run `fly deploy`.

## Promotion checklist (copy into each PR)

- [ ] Stage 1 local: branch holds one feature, local checks pass, feature works locally, no secrets
- [ ] Stage 2 dev: PR into `feat/globalstatus-dev`, CI green, verified in dev, nightly green
- [ ] Stage 3 stage: **only this feature** promoted to `stage/globalstatus` or `stage/cms`, verified end to end on staging
- [ ] Stage 4 live: single-feature PR into `feat/globalstatus-prod`, CI green, **waiting for Lee to merge**
- [ ] No force-push, no direct commits to shared branches, nothing sent to upstream
