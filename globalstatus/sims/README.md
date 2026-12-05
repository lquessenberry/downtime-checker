# Simulator data (Disease · Chemical & Biological Weapons)

`hazard-sim.js` reads these files. They are public-education content only.
(Markdown files are not uploaded to the live site.)

- `catalog.json`: the two simulator modes (`disease`, `chembio`), their groups
  (`disease`; `chemical`, `biological`) and one entry per item.
- `items/<id>.json`: one file per disease or agent.

## Add the next items (data only, no code changes)

1. Copy an existing item, e.g. `items/plague-bubonic.json` (disease) or `items/vx.json` (chemical),
   to `items/<new-id>.json`. Use a kebab-case id.
2. Fill in every field. Keep the same keys:
   - `facts` (short key/value rows for the HUD), `overview`, `affects`, `symptoms`, `transmission`,
     `treatment`, `protective`.
   - **Person sequence** (`stages_title`, `stages`): **about 5 steps (4–6)** of one patient's
     course, e.g. exposure, incubation, symptoms, severe illness, outcome or recovery. Each step
     has `id`, `label`, `when`, `text`, a `zone` (whose card lists it) and, for spreading
     diseases, `untreated_remaining` (e.g. `~3–6 days`; not on the final outcome step). Public-education text
     only; it does **not** change the rings. Shown under the **Person** tab.
   - `zones`: 3 generic response zones, inner to outer, each with `id`, `label`, `meaning`, `color`,
     `r` and, for spreading diseases, `share` (0–1: this ring's size relative to the outer ring).
     `zones_note` must say "not to scale".
   - `history`: historical outbreaks or incidents with `lat`/`lon`, `years`, `place`, `summary`.
   - `sources`: CDC, WHO, OPCW, etc., each with an `https://` URL and an `accessed` date.
3. **Spread sequence (the standard for every item):** `timeline` holds **about 5 stages (4–6)**
   from the beginning to the end of the outbreak or incident. Shown under the **Spread** tab; this
   is what drives the rings. There is no autoplay: the user clicks the
   stage chips (or the ‹ › arrows) and the rings, time label and count update on each click. Each stage:
   - `id` (unique, e.g. `s1`…`s5`), `label` that fits the item (`Hour 1`, `Day 3`, `Week 2`,
     `Month 6`, `Year 1`, …) and `day` (number of days from the start, used by the model; 0 = same day).
   - Spreading diseases: **no** `zones` on stages. Ring sizes are computed from the spread model:
     outer radius = max(`model.rings.floor`, ln(1 + cumulative infections) ÷ ln(1 + the scenario's
     largest stage)), and each zone is that times its `share`. So the rings grow with how fast it
     spreads (a log scale keeps the first days visible), and they stop growing when it is contained.
   - Not spreading (C = 0, e.g. chemicals): `zones`: `{ "<zone id>": 0–1 }` for **every** zone, a
     fraction of the illustrative extent (hazard and response area), not a distance. Use `0` to hide
     a zone. These may hold or shrink, never grow.
   - Optional `labels` renames a zone for that stage.
   - `cohorts` (spreading diseases only): `{ "<zone id>": "<person step id>" }`. Each ring is a
     group infected at a different time: the center ring (first zone) was infected earliest and is
     furthest along the Person course; outer rings were infected more recently. The map labels each
     ring with that Person step's `label` and `untreated_remaining` (rough time to outcome if
     untreated, from CDC/WHO illness-course timing). The center ring always has a cohort, and the
     test checks it is furthest along. Set `model.cohorts.note` and `model.cohorts.treatment_note`
     (must mention treatment, e.g. early antibiotics greatly improve survival). Optional
     `model.cohorts.treatment_short` is a shorter version for phones. No cohorts or
     countdowns for C = 0 items.
   - `caption`: one or two public-education sentences (≤ 320 characters).
   - `estimate` (spreading diseases only): written by the script in step 5. Don't edit it by hand.
   Also set `timeline_title`, `timeline_note` (must say "not to scale") and `timeline_extent`
   (`local` or `regional`).
4. **Spread model (`model`):** the contact spread formula from Will's reference:
   new infections on day d = C^d, where C = `contacts_per_day` × `p`. For education, it's bounded two ways:
   new infections are scaled by the share still susceptible in an illustrative community
   (`population`), and each care option's `intervention` (`start_day`, `daily_reduction`, `floor`)
   lowers C over time. Deaths = cumulative infections × the care option's `cfr` (0–1, from a cited
   public source).
   - Spreading disease: `"type": "contact-branching"`, `label` (must say "not a prediction"),
     `formula`, `contacts_per_day`, `p`, `population`, `seed_cases`, `care` (e.g. `treated` and
     `untreated`, each with `label`, `cfr`, `intervention` or `null`, `note`), `default_care`,
     `assumptions`, `sources`, and `rings` (`"basis": "log-cumulative-infections"`, `floor`
     0–0.5, `note`). The test checks the rings never shrink, end at 1 and grow at least 2× across
     the stages for every care option.
   - Anything that doesn't spread person to person (all chemicals; also toxins and anthrax):
     `"type": "none", "C": 0, "label": "Does not spread person to person (C = 0)", "note": "…"`.
     No `estimate`, `cfr` or `population` fields in the file. Chemical zones may hold or shrink
     over the stages, never grow. **Death counts for chemicals and biological agents (Will's
     decision, Dec 2026)** are worked out in `hazard-sim.js` with the disease simulator's land and
     people lookup (`landPeople` over land connected to the chosen place), not stored in the file:
     deaths = people in each zone ring × a coarse illustrative share affected (one table per
     kind of release: chemical, biological release, natural outbreak; it falls with distance)
     × the published death rate. The rate is read from the "Case fatality" fact. Where none is
     published, an item may carry `class_rate` (`kind`, `lo`, `hi`, `class`, `text`), a clearly
     labelled class estimate borrowed from a cited incident of the same class. Severe-only
     percents, plain words and animal-only data give no count. A zone's count never goes down
     when its ring shrinks. The shares are checked against real incidents (Graniteville 2005,
     the 2001 anthrax letters, Hendra virus) and shown as illustrative, not a prediction.
5. Write the stage estimates: `python3 scripts/sims/sim_model.py --write globalstatus/sims/items/<id>.json`.
6. **Map pins (`pins`, every item):** shown when the item is active, each category toggleable in the HUD.
   - `note` (must say pins are country level), `as_of` (e.g. `Nov 2024`), `sources` (https URLs; shown as
     text only, never as links).
   - `origin`: where it was first identified or emerged, if known (`name`, `years`, `place`, `lat`, `lon`, `summary`).
   - `developed` (required for chemical weapons): where it was first developed or made, same fields.
   - `possession`: countries publicly declared, reported or suspected to have (or have had) a program or
     stockpile. **Country level only**, at the country's center: `country`, `lat`, `lon`, `status`
     (`declared` / `reported` / `suspected`), `summary`, `as_of`, `source` (OPCW declarations, Arms Control
     Association, NTI or CRS) and, if it ended, `destroyed` (e.g. "the last declared US chemical weapons were
     destroyed in July 2023"); ended programs draw as hollow pins. No `place`, `site`, `facility` or `base` fields.
7. Add one entry to `catalog.json` `items` (`id`, `mode`, `group`, `name`, `class`, `file`).
   For a biological agent, use `"mode": "chembio", "group": "biological"`; the BIOLOGICAL tab
   fills in on its own.
8. Bump `version` in `catalog.json` (and `CATALOG_URL` in `hazard-sim.js`) so browsers refetch.
9. Run `python3 -m unittest scripts/sims/test_sim_catalog.py`.

## Items loaded from the Dec 2026 research

`scripts/sims/research_v2_load.py` loads Will's SuperGrok research (card + facts format). Items it adds set
`"timeline_unit": "step"`: the research gives no published clock or spread rate for them, so `timeline.day` is
the step index, labels are the research's own step names, and `model` is `type: none` (C = 0) with a label that
says why. They keep only the map pins the research published (it withheld first-developed sites). An optional
`details` paragraph shows as Background in the About card. NOT_PUBLISHED values are skipped, never guessed.

## Nuke layer pins (`nuclear.json`)

When the Nuke layer is on, `hazard-sim.js` draws pins from `nuclear.json`: historic sites (`sites`: Los Alamos,
Trinity, and the Hiroshima and Nagasaki bombings with a `deaths` breakdown, `sections`, `images` and
`sources`), the nine nuclear-armed states (`states`, Israel `undeclared`) and NATO nuclear-sharing hosts
(`nato`), each with `as_of` and `source`, at country level only. Images must be public domain, saved
under `globalstatus/media/nuclear/` (resized, about 800 px) with a credit line; cards never link out. No weapon
design details beyond "uranium-235 gun-type" and "plutonium-239 implosion", no yields and no locations of weapons
within countries. The test checks all of this.

## Safety scope (strict)

Allowed: overview, history, general effects and symptoms, transmission in general terms,
treatment and countermeasures in general terms, protective actions, sources, and for
spreading diseases only, the bounded illustrative estimate above, labeled "not a prediction".

Never: LD50s or lethal or infectious doses; synthesis, production, culturing, enhancement,
weaponization or dissemination details; casualty estimates that depend on a release size, a dose,
weather or dispersal. The only chemical and biological death counts are the coarse zone-level
ones described above (population layer × a generic share affected × a published rate), labeled
illustrative and not a prediction. Zones stay generic, unitless and labeled illustrative. The test rejects common out-of-scope wording.
