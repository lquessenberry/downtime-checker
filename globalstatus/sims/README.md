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
     `treatment`, `protective`, `stages` (qualitative "how it unfolds" list for the About card).
   - `zones`: 3 generic response zones, inner to outer, each with `id`, `label`, `meaning`, `color`.
     `zones_note` must say "not to scale".
   - `history`: historical outbreaks or incidents with `lat`/`lon`, `years`, `place`, `summary`.
   - `sources`: CDC, WHO, OPCW, etc., each with an `https://` URL and an `accessed` date.
3. **Timeline (the standard for every item):** `timeline` holds **about 5 stages (4–6)** from the
   beginning to the end of that item's real course. There is no autoplay: the user clicks the
   stage chips (or the ‹ › arrows) and the rings, time label and count update on each click. Each stage:
   - `id` (unique, e.g. `s1`…`s5`), `label` that fits the item (`Hour 1`, `Day 3`, `Week 2`,
     `Month 6`, `Year 1`, …) and `day` (number of days from the start, used by the model; 0 = same day).
   - `zones`: `{ "<zone id>": 0–1 }` for **every** zone. That's a fraction of the item's illustrative
     extent, not a distance. Use `0` to hide a zone. Optional `labels` renames a zone for that stage.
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
     `assumptions`, `sources`.
   - Anything that doesn't spread person to person (all chemicals; also toxins and anthrax):
     `"type": "none", "C": 0, "label": "Does not spread person to person (C = 0)", "note": "…"`.
     **No** `estimate`, `cfr`, `population` or other casualty fields. Chemical zones may hold or
     shrink over the stages, never grow.
5. Write the stage estimates: `python3 scripts/sims/sim_model.py --write globalstatus/sims/items/<id>.json`.
6. Add one entry to `catalog.json` `items` (`id`, `mode`, `group`, `name`, `class`, `file`).
   For a biological agent, use `"mode": "chembio", "group": "biological"`; the BIOLOGICAL tab
   fills in on its own.
7. Bump `version` in `catalog.json` (and `CATALOG_URL` in `hazard-sim.js`) so browsers refetch.
8. Run `python3 -m unittest scripts/sims/test_sim_catalog.py`.

## Safety scope (strict)

Allowed: overview, history, general effects and symptoms, transmission in general terms,
treatment and countermeasures in general terms, protective actions, sources, and for
spreading diseases only, the bounded illustrative estimate above, labeled "not a prediction".

Never: LD50s or lethal or infectious doses; synthesis, production, culturing, enhancement,
weaponization or dissemination details; chemical casualty estimates by area, release or dose.
Zones stay generic, unitless and labeled illustrative. The test rejects common out-of-scope wording.
