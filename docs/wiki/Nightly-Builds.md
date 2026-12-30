# Nightly Builds

## What exists today (checked Dec 28, 2026, CT)

**There is no workflow named "nightly" in this repo.** No file or doc on `feat/globalstatus-prod`, `feat/globalstatus-dev`, `stage/globalstatus`, `stage/cms`, or `feat/cms-dev-env` mentions a nightly build. The scheduled automation that does exist:

| Workflow | Schedule (UTC) | Rough Central time | What it does | Recent status |
| --- | --- | --- | --- | --- |
| **GSA morning cycle** (`gsa-morning-cycle.yml`) | `20 12-17 * * 1-5` | 6:20–11:20 AM CT, weekdays, hourly | Agile product cycle: tests, optional Chrome CDP on the laptop runner. Does not deploy, does not merge. | Success (Dec 28) |
| **Refresh static data** (`refresh-static-data.yml`) | `17 5,17 * * *`, `47 8 * * *`, `12 9 * * 1` | 11:17 PM & 11:17 AM, 2:47 AM daily; 3:12 AM Mondays CT | Snapshots overlay/stream/radio/catalog JSON and tries to commit back to `feat/globalstatus-prod` | **Failing**: push rejected by the `prod` ruleset (GH013, direct pushes to the protected branch are declined). Open PRs #108 and #132 propose opening a PR instead. |
| **Refresh SURVEILLANCE data** (`refresh-surveillance-data.yml`) | `17 10 * * 0` | 4:17 AM CT Sundays | Weekly surveillance data refresh with drop guards | Failing (Dec 27) |
| **PR CI** (`pr-ci.yml`) | On PRs | n/a | Web/PHP/Python, Rust, WASM checks | Green on recent PRs |
| **Deploy CMS dev** (`deploy-cms-dev.yml`, on `feat/cms-dev-env`) | On push to `feat/globalstatus-dev` and PRs into it | n/a | Deploys the CMS dev sandbox | Success |

`docs/OVERNIGHT.md` describes an overnight Copilot/merge loop from an earlier sprint. It is not a build.

## Nightly build policy

Until Lee adds a dedicated nightly workflow, treat the scheduled runs above plus a manual nightly run of PR CI on dev as the nightly signal. The policy below is what bots follow. Adding or changing workflows is Lee's call; bots propose, they don't edit `.github/workflows/**`.

### Cadence and target

- **Once per night**, after the day's dev merges settle. Suggested 2:00 AM CT (08:00 UTC), clear of the existing refresh crons at 05:17 and 08:47 UTC.
- **Target: `feat/globalstatus-dev`**, the dev integration branch. The nightly builds and tests everything that has landed in dev together.
- Optionally also run the same checks on `stage/globalstatus` to confirm stage is healthy. Report only.

### What the nightly runs

1. **Build**
   - `python3 sites/build.py` (sister-domain sites from `globalstatus/`)
   - CMS image build check on branches that contain `cms/` (`bash cms/dev/check.sh` where present)
2. **Static checks** (same as PR CI): `node --check`, `php -l`, guardrails.
3. **Unit and regression tests**: all `scripts/**/test_*.py`, JS tests (`scripts/**/test*.js`), PHP tests, `cms/tests/*` on CMS branches (local/throwaway only, never billing tests against staging).
4. **Checker and visualizer smoke tests**
   - `python3 downtime.py` starts and shows the menu (feed it `0` to quit).
   - `cd visualizer && node server.mjs`: `GET /healthz`, `GET /api/ready`, `GET /api/catalog`, `GET /api/state` return 200.
   - Globe + PHP API: `php -S 127.0.0.1:8080 -t globalstatus globalstatus/dev-router.php`: `/` returns 200, `/api/catalog` returns JSON.
   - `python3 verify_all_layers.py --no-network`.
5. **Dev environment smoke**: dev URLs respond (CMS dev `/_dev/ready`, `/healthz.php`).

### Reporting

- The nightly writes a job summary: commit SHA of dev, each check pass/fail, and links to logs.
- Upload build outputs (built `sites/` folders, test reports) as workflow artifacts when a workflow exists.
- A bot reading the nightly reports status in its own update to Lee. It does not post GitHub comments or messages on anyone's behalf without approval.

```bash
gh run list -R lquessenberry/downtime-checker --event schedule --limit 10
gh run list -R lquessenberry/downtime-checker --workflow pr-ci.yml --branch feat/globalstatus-dev --limit 5
```

### Failure handling

- **A red nightly blocks promotion.** No release-candidate batch moves to staging, and nothing moves from stage to live, while the latest nightly on dev (or stage) is red.
- Find the cause: which commit since the last green nightly broke it (`git log` on dev, compare runs).
- The fix goes on a **new fix branch** (`fix/<area>-<slug>`) through the normal flow: local → dev PR. Don't patch dev, stage, or live directly.
- If the failure is infrastructure (quota, runner, upstream data source, ruleset rejection like GH013), say so and tell Lee. Don't work around it by pushing to protected branches or disabling checks.
- Record the red nightly and its resolution on the affected PRs.

### Nightlies never promote

- A nightly **never** merges, cherry-picks, or deploys to `stage/*`, `feat/globalstatus-prod`, or production.
- A green nightly is necessary but not sufficient. Promotion still needs the release-candidate gates in [Deployment Process](Deployment-Process), Lee's (or an authorized process's) staging approval, and Lee's live merge.
- Scheduled data refreshes must not push straight to `feat/globalstatus-prod`. They should open a PR, which then follows the same promotion flow.
