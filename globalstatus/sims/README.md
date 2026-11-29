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
   - `zones`: 3 generic response zones, inner to outer. `r` is a 0–1 fraction of an illustrative
     radius, not a distance. `zones_note` must say "not to scale".
   - `stages`: 4–6 qualitative steps. Each `zone` must match a zone id.
   - `history`: historical outbreaks or incidents with `lat`/`lon`, `years`, `place`, `summary`.
   - `sources`: CDC, WHO, OPCW, etc., each with an `https://` URL and an `accessed` date.
3. Add one entry to `catalog.json` `items` (`id`, `mode`, `group`, `name`, `class`, `file`).
   For a biological agent, use `"mode": "chembio", "group": "biological"`; the BIOLOGICAL tab
   fills in on its own.
4. Bump `version` in `catalog.json` (and `CATALOG_URL` in `hazard-sim.js`) so browsers refetch.
5. Run `python3 -m unittest scripts/sims/test_sim_catalog.py`.

## Safety scope (strict)

Allowed: overview, history, general effects and symptoms, transmission in general terms,
treatment and countermeasures in general terms, protective actions, sources.

Never: LD50s or lethal or infectious doses; synthesis, production, culturing, enhancement,
weaponization or dissemination details; casualty numbers or modeling. Zones stay generic,
unitless and labeled illustrative. The test above rejects common out-of-scope wording.
