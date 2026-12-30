# Feature Branch Naming

**One feature = one branch = one PR.** A branch carries exactly one feature or one fix, from the moment it is cut until it reaches live.

## Prefixes

| Prefix | Use for | Example |
| --- | --- | --- |
| `feat/<area>-<slug>` | A new feature or enhancement | `feat/globe-county-boundaries`, `feat/cms-billing-portal` |
| `fix/<area>-<slug>` | A bug fix | `fix/globe-map-link-deep-links`, `fix/cms-stage-wiki-unlock` |
| `chore/<slug>` | Maintenance: dependencies, data refreshes, tooling, cleanup | `chore/refresh-geo-feeds` |
| `docs/<slug>` | Documentation only | `docs/bot-wiki-sigmap` |
| `ci/<slug>` | CI/workflow changes. **Lee's lane**: bots don't change `.github/workflows/**` without Lee's yes. | `ci/deploy-on-merge` |
| `data/<slug>` | Data pack updates | `data/simulators` |
| `promote/<slug>-stage` | A promotion branch for a release-candidate group or stage deploy Lee authorized | `promote/county-boundaries-stage` |

`<area>` is the part of the system: `globe`, `app`, `cms`, `noglobe`, `bible`, `bigfoot`, `sims`, `sdrmesh`, `visualizer`, `checker`, `stage`, and so on. `<slug>` is a short kebab-case description. Add an issue or ticket id when there is one, for example `feat/bible-pres-timeline-387` or `feat/issue-21-disease`.

### Bot and author branches

- Cursor cloud agents create `cursor/<slug>-<id>` branches. Rename the work onto a `feat/` or `fix/` branch before opening the promotion PRs, or state clearly in the PR which single feature the `cursor/` branch holds.
- `bot/<bot-name>/<slug>` is acceptable for bot housekeeping, for example `bot/worldstatus/copilot-catchup`.

### Don't

- No bare names without a prefix (`gs385-bigfoot-web`, `pr-830`, `pr828-review`). Older branches like these exist; don't copy the pattern.
- No personal scratch names, no `wip/`, no `final-v2`.
- Don't reuse a merged branch for a new feature. Cut a new one.
- Don't create branches on `willlccasey/downtime-checker`.

Current mix on the fork (about 730 branches): `feat/` ~525, `fix/` ~79, no prefix ~77, `docs/` 13, `cursor/` 11, `chore/` 5, plus a few `data/`, `ci/`, `stage/`, `rust/`.

## One feature per branch

- One issue or request per branch. If you find a second, unrelated problem, open a separate branch and PR for it.
- Don't mix refactors, formatting, or data refreshes into a feature branch unless the feature needs them. Say so in the PR if it does.
- Don't stack unrelated features on top of each other. Stack only PRs that depend on each other. Independent PRs still target `feat/globalstatus-dev`. Only Lee, or a process he authorized, adds them to the release candidate.
- Keep commits scoped to the feature so the feature can be cherry-picked onto stage as a unit.

## Which base to cut from

| Work | Cut from | First PR into |
| --- | --- | --- |
| Normal feature or fix | `origin/feat/globalstatus-dev` (latest) | `feat/globalstatus-dev` |
| CMS feature | `origin/feat/globalstatus-dev` once it contains `cms/`; until then, the base Lee names (CMS dev work currently targets `feat/multidomain-themes`) | `feat/globalstatus-dev` |
| Release-candidate group | the current release-candidate branch, or the previous group branch when stacked | the release-candidate branch Lee names |
| Live promotion of a frozen release-candidate batch | the release-candidate branch (or a cherry-pick branch cut from `origin/feat/globalstatus-prod`) | `feat/globalstatus-prod` |
| Docs for bots (this wiki) | `origin/feat/globalstatus-prod` | `feat/globalstatus-prod` (Lee merges) |

```bash
git fetch origin
git switch -c feat/<area>-<slug> origin/feat/globalstatus-dev
```

As of Dec 28, 2026, `feat/globalstatus-dev` is 213 commits behind `feat/globalstatus-prod`. Don't rebase dev or merge live into dev yourself to fix that. Ask Lee.

To update a feature branch with its base, **merge** the base into it (`git merge origin/feat/globalstatus-dev`). Don't rebase a branch that has been pushed, because that needs a force-push.

## After merge: cleanup

1. After the feature is live and verified, delete **your own** feature branch on the fork:

```bash
git push origin --delete feat/<area>-<slug>
git branch -d feat/<area>-<slug>
git fetch --prune origin
```

2. Delete promotion branches (`promote/<slug>-stage`) the same way once their stage PR is merged.
3. **Never delete** shared or environment branches: `main`, `feat/globalstatus-prod`, `feat/globalstatus-dev`, `feat/globalstatus-test`, `stage/globalstatus`, `stage/cms`, `deploy/globalstatus-live`.
4. **Never delete** someone else's branch, or shelved branches (`rust/later`, `rust/native-core`).
5. If the repo is set to delete head branches on merge, check before deleting by hand.
