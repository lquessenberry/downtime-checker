# Research-to-item converter

Turns Will's AI-researched fill-in-format text files into Global Status
simulator item JSON (`globalstatus/sims/items/*.json`). This script lives
under `scripts/sims/` on purpose: it is **not** part of the site, and
visitors never load it.

**Do not add converted items to the site until Will says to build.**
Nothing in this folder should be copied under `globalstatus/` or merged
to `feat/globalstatus-prod` without an explicit go-ahead.

## How to run

From the repo root (or any machine with the research files and this script):

```bash
python3 scripts/sims/research_convert.py \
  path/to/research-files \
  --out /tmp/gs-converted \
  --accepted-only scripts/sims/research_manifest.json
```

- `path/to/research-files` may be a directory of `*.txt` files or one or
  more file paths.
- `--out` receives `items/<id>.json`, `catalog-fragment.json`, and
  `report.txt`. The converter never writes into `globalstatus/`.
- `--accepted-only` uses `scripts/sims/research_manifest.json` to convert
  only accepted files, in listed order. Later files override earlier ones
  when the same `ID` appears more than once.
- Without `--accepted-only`, every `ID:` block in the inputs is converted
  (useful when a corrected section-07 file arrives). Items that fail
  validation are reported and not emitted.

Validate a research file on its own (splits on `ID:` blocks, so a bare
`=====` divider is fine):

```bash
python3 scripts/sims/research_validate.py path/to/section-09.txt
```

## Manifest

`scripts/sims/research_manifest.json` lists:

- `accepted_files` and `accepted_ids` — currently the 12 accepted items
  in section-03, section-06 and section-09.
- `not_accepted` — earlier drafts, the duplicate of section-03, and
  section-07 (anthrax, ricin, botulinum toxin, tularemia), which is
  waiting on history, pin, possession and source corrections.

When a corrected file is accepted, add it to `accepted_files` (later
entries override earlier IDs) and to `accepted_ids`, then rerun the
converter.

## Spread model: R0 to C

The simulator uses the contact-spread formula in `hazard-sim.js` and
`scripts/sims/sim_model.py`:

    new infections on day d = C^d
    C = contacts_per_day × p

Research files give R0 (secondary cases per case over one generation)
and a serial interval T in days. The converter sets

    C = R0_TYPICAL ** (1 / SERIAL_INTERVAL_DAYS)

and splits C into `contacts_per_day` and `p`. That matches the C values
already used for Ebola, smallpox and plague.

If R0 is below 1 (Nipah, Hantavirus pulmonary syndrome, MERS), C is also
below 1. New infections shrink each day, so the cluster fades out on its
own. That is the realistic representation. The item stays
`type: contact-branching`; `type: none` is only for agents that do not
spread person to person.

Intervention fields become `start_day`, `daily_reduction` and `floor`
so that C falls to `(1 - INTERVENTION_R_REDUCTION_PERCENT/100)` of its
start value over `DAYS_TO_CONTROL_AFTER_INTERVENTIONS` days.

## Time units

Items may set an optional `timeline_unit` of `day` (the default, omitted
on existing catalog items), `hour`, or `minute`.

- Day-scale items: `timeline.day` is a day index (0–365) and stage labels
  are `Hour|Day|Week|Month|Year N`. Existing live items are unchanged.
- Minute-scale chemical items: `timeline_unit` is `minute`, `timeline.day`
  stores whole minutes, and stage labels are `Minute|Hour|Day N`.
  `hazard-sim.js` shows “N minutes after release”. Person-step `when`
  stays free text.

The catalog test and `hazard-sim.js` both read `timeline_unit`. type=none
items do not run the daily infection recurrence.

## Adding an item to the site later (only when Will says build)

Do this on a feature branch, never by editing production in place:

1. Copy `converted/items/<id>.json` to `globalstatus/sims/items/<id>.json`.
2. `python3 scripts/sims/sim_model.py --write globalstatus/sims/items/<id>.json`
   (no-op for `type: none` items).
3. Add the matching entry from `catalog-fragment.json` to
   `globalstatus/sims/catalog.json`.
4. Bump `version` in `catalog.json` and `CATALOG_URL` in `hazard-sim.js`
   so browsers refetch.
5. `python3 -m unittest scripts/sims/test_sim_catalog.py`

Test first on a scratch copy or worktree of the repo. Do not run those
writes in the production checkout, and do not push scratch changes.

## Safety

The converter fails any item whose research text contains doses,
LD50-style wording, precursors, production, culturing, enhancement or
weaponization details. Display text is also checked against the same
catalog test used on the site (no dose figures, no `https://` outside
`sources[].url`, no numeric casualty counts in display strings).
Possession pins are country-level only, placed at a country center.
