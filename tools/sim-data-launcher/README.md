# Simulator data launcher

Start, pause, resume, or release a section of the public-education compile on branch `data/simulators`.

The launcher does not edit the live site. It will not commit or push while the checkout is `feat/globalstatus-prod`, and it will not force-push.

## One-time setup

Install git, [GitHub CLI](https://cli.github.com/), and Python 3 (with tkinter for the window). `jsonschema` is required. On Debian or Kali that is `python3-jsonschema` and `python3-tk`.

```bash
gh auth login
git clone git@github.com:lquessenberry/downtime-checker.git
cd downtime-checker
git checkout data/simulators
git pull
```

Set **your** `user.name` and `user.email` in this clone. Will's commits use Will Casey when `gh` is logged in as `willlccasey`. Anyone else uses their own git identity. Do not put a token in a file.

From this folder:

```bash
python3 -m sim_data_launcher install   # Linux desktop and app menu
python3 -m sim_data_launcher gui
```

Or `./sim-data-launcher gui`.

## Commands

```bash
python3 -m sim_data_launcher status
python3 -m sim_data_launcher start
python3 -m sim_data_launcher pause
python3 -m sim_data_launcher resume
python3 -m sim_data_launcher release
python3 -m sim_data_launcher prompt
python3 -m sim_data_launcher mark-done
```

- **Start** pulls, claims the next free section, and pushes that claim before any item is compiled.
- **Timer**: set hours and minutes on the window (for example 2 hours and 30 minutes), then press Start. When that time is up the launcher holds the claim and closes. Set both to 0 to run until Pause. `start --for 2h30m` and `gui --for 2:30` use the same duration. Resume starts the timer again from the numbers on the window.
- **Pause** finishes the current valid item, then holds the claim.
- **Release claim** finishes the current valid item, then marks the section available.
- **Resume** continues your held section, or claims a free one if you no longer hold it.
- **Copy prompt** / `prompt` prints the next item's instructions for any coding agent.
- **Mark item done** validates the file the agent wrote, checks the box, commits, and pushes.

A claim with no heartbeat for 2 hours can be taken by the other person. They continue the remaining items and do not delete files already on the branch.

Closing the window holds the claim the same way as Pause. If the laptop sleeps through the 2 hour window, the other worker may finish the section.

## Two modes

Copy `config.example.json` to `config.json`. That file is gitignored. It must not contain tokens.

Coordinator mode is the default (`agent_command` empty). The window shows the next item. Your AI writes the JSON file. The launcher validates, commits, and pushes it.

Agent-command mode sets a command. Placeholders: `{id}`, `{name}`, `{section}`, `{output}`, `{schema}`, `{prompt_file}`.

```json
{
  "agent_command": "my-agent --file \"{prompt_file}\""
}
```

The agent uses its own login. If the command is empty, the launcher stays in coordinator mode.

`mirror_issues` tries to update one GitHub issue per section after a claims push. `CLAIMS.json` remains the source of truth. Set it to `false` to skip issues.

## Shortcuts

- Linux: `python3 -m sim_data_launcher install` writes `~/Desktop/Simulator Data Launcher.desktop` and an app-menu entry. The icon is `icons/sim-data-launcher.png`.
- macOS: run `shortcuts/sim-data-launcher.command` from the clone. If Gatekeeper blocks it, right-click the file and choose Open once.
- Windows: run `shortcuts/sim-data-launcher.bat` from the clone. It tries `py -3`, then `python`. No administrator prompt.

## Local files

`tools/sim-data-launcher/.local/` holds `state.json`, the log, and prompt files. It is gitignored. So is `config.json`.
