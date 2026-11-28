# Simulator data plan (for Will and Lee)

This branch (`data/simulators`) holds **public-education data only** for the Global Status Disease Simulator and the Chemical & Biological Weapons Simulator. The live site is on `feat/globalstatus-prod`. **Do not merge this branch into prod** and do not edit site code or GitHub workflows here — a prod merge deploys the live site.

What we are compiling: parameters the simulators need (routes, R0 or spread notes, incubation, infectious period, stage/symptom timelines, CFR treated vs untreated, ERG 2024 planning distances, history tags), plus a public city / air-route / density layer. Every number is cited with a URL and access date. Unknown values are `null`, never guessed. No LD50s, infectious doses, recipes, or dissemination details.

## Set up (both of you)

1. Install git, [GitHub CLI](https://cli.github.com/), and Python 3.
2. Clone `lquessenberry/downtime-checker` and log in:
   ```bash
   gh auth login
   git clone git@github.com:lquessenberry/downtime-checker.git
   cd downtime-checker
   git checkout data/simulators
   git pull
   ```
3. Set your own git name and email (Lee: use yours, not Will’s).
4. Install the desktop launcher from `tools/sim-data-launcher/` (see that folder’s README). On Windows run the Desktop shortcut or `.bat`; on macOS the `.command`; on Linux the `.desktop` file. Or run the CLI in the README.
5. Confirm `gh auth status` succeeds. Do not paste a token into any file or into the launcher.

## How to run

- **Start** claims the next free section on GitHub, then works items in that section one at a time.
- **Pause** finishes the current item, saves and pushes it, and **holds** your claim. If you do not heartbeat for **2 hours** (laptop closed, app quit), the other person may reclaim the section and finish only the remaining items.
- **Release claim** if you are done for a while and want the other person to take the section now.
- **Resume** continues your held section, or claims a new free one if you released or someone else finished it.

You and the other person should never work the same section. The launcher will not start compiling until it has successfully **pushed a claim** to `globalstatus/data-sim/CLAIMS.json` on this branch. If two Starts collide, one push fails, that person re-pulls and takes another section.

## Two ways to use an AI (pick one)

This is **AI-agnostic**. It works with Grok Composer, Grok Bot, or another coding agent.

- **Coordinator mode (default).** Start the launcher so it claims a section and shows the next item. Ask your AI to write that item’s JSON to the path the launcher shows, following the schemas in `globalstatus/data-sim/schemas/` and the safety rules in this doc. The launcher validates, commits, and pushes when the file appears (or when you click that the item is done). Paste the launcher’s per-item prompt into Composer or a bot if that is easier.
- **Agent-command mode.** In the launcher’s local config, set a command that runs your agent (whatever CLI you use). The launcher will call it once per item, then validate and commit. No API keys belong in that config; the agent should use its own login.

## Safety

Public WHO, CDC, ERG 2024, peer-reviewed epidemiology, and encyclopedia-level history only. If a source lists LD50, infectious dose, synthesis, or dissemination details, skip those fields. Release size is only generic small or large.

## When a section is done

The launcher marks it `done` in `CLAIMS.json` and checks the items off in `PROGRESS.md`. When every section is done, leave the branch as-is. Do not open a PR unless Will asks.
