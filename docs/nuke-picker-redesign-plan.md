# Plan: Nuke Simulator weapon picker redesign

**Status:** plan only. Nothing is built. Do not merge this pull request. The new black card layout and the new origin / year / service-status information must ship together, in one later implementation PR, after the research is checked.

This document is the build plan for making the Nuke Simulator weapon picker on [globalstatus.app](https://globalstatus.app) look like the Chemical and Disease simulator pickers: black cards with scrollable info boxes, no "days" fields, and a title line that shows country of origin, year, and out-of-service year or "Still in service." It lives under repo-root `docs/` so it does not sit in the live `globalstatus/` tree.

Will's reference pictures were a **layout example only**. **Do not change the site fonts.** Keep `font-family: var(--font)` (`"IBM Plex Mono", ui-monospace, monospace` in `globalstatus/cesium.css`).

## Goal

- Replace the plain `<select id="effects-weapon">` ("Choose a weapon…") with black scrollable cards, visually matching the Chemical / Disease picker (`.hz-item` / `.hz-facts` / `.hz-card`).
- Every weapon card title uses this format:

  `NAME — Country, Year — Out of service YYYY`

  or, if it is still fielded:

  `NAME — Country, Year — Still in service`
- A short subtitle line (the weapon's `class`, including the published yield label), for example `Thermonuclear test · 15 Mt`.
- Selecting a card fills the existing yield and unit fields and leaves the blast calculator hookup unchanged. The user still places ground zero and presses **Launch Nuke**. Custom typed yields and the 1 kt–10 Mt chips still work.
- A scrollable detail panel shows history in the same spirit as the chemical notes: **Discovering Country**, **Discovery Year**, **Status**, and **Details**, plus sourced history rows when we have them.
- No day / week / month timeline, no Person or Spread steps, no casualty counters.
- Public-education only. No weapon design or physics detail. No security, vault, bunker, or transport detail. Storage only as already published by a named public source. Possession and operators at country level only. Yields stay at the figures already on the site unless a cited official figure clearly differs, in which case flag it for Will and do not silently change the calculator.

## Current behavior (as of `origin/feat/globalstatus-prod` at 2e8b3b6, catalog `20261129b2`)

### Nuke Simulator picker

The calculator HUD is `#effects-hud` in `globalstatus/index.html` (starts at line 1291). The weapon list is a native `<select id="effects-weapon">` at lines 1300–1336, with a blank "Choose a weapon…" option plus **33** weapons (not 31). Each option has:

- `value`: stable id (`davy-crockett`, `little-boy`, `castle-bravo`, …)
- `data-amount`: the numeric yield
- `data-unit`: `0.001` (tons), `1` (kilotons), or `1000` (megatons)
- visible label: name, a short public description, and the yield in parentheses

The form also has `#effects-yield`, `#effects-unit`, `#effects-burst`, and **Launch Nuke** (`#effects-go`). Preset chips live in `#effects-presets` (1 kt, 15 kt, 20 kt, 100 kt, 300 kt, 1 Mt, 10 Mt).

`globalstatus/effects-radius.js` is the hookup:

- `applyWeapon()` (lines 191–198) runs on `change` of `#effects-weapon` (bound at line 1339). It copies `data-amount` and `data-unit` into the yield and unit fields. It does **not** auto-launch.
- `weaponLabelIfCurrent()` (lines 181–189) uses the selected option's text in the results note, but only if the yield and unit still match that option. Typing a custom yield, or tapping a preset chip, clears the weapon (`el("effects-weapon").value = ""` at line 1352).
- `readYieldKt()` (lines 207–212) is what the rings actually use: `number × unit`. The calculator does not read `sims/nuclear.json`.

`globalstatus/nuke-damage.js` plays the ground scar, fire, and smoke after a launch. It does not know about the weapon list.

The HUD itself already uses the dark slate panel (`var(--panel)` = `rgba(8, 14, 20, 0.88)`), `#101820` inputs, and `var(--font)`. CSS is in `globalstatus/cesium.css` (`.effects-hud` at lines 900–974). The panel scrolls (`overflow: auto`, `max-height: min(70vh, 640px)`). On phones (`max-width: 800px`, around line 1446) it becomes a bottom sheet at `max-height: min(46vh, …)`.

Default yield before a weapon is chosen is **15 kt** (Hiroshima-scale), set in the HTML.

### `sims/nuclear.json` is not the weapon list

`globalstatus/sims/nuclear.json` is the **Nuclear history pins** layer used by `hazard-sim.js` (`NUKE_URL = "/sims/nuclear.json?v=20261128p4"` at line 987). It holds:

- 4 historic sites (`los-alamos`, `trinity`, `hiroshima`, `nagasaki`)
- 9 nuclear-armed states, at country level only
- 5 NATO nuclear-sharing host countries, at country level only

It has no per-weapon yield, origin year, or service-status fields. **Do not overload this file.** The new weapon catalog is a new file beside it. Existing pins can be *linked* from a weapon (for example Little Boy → Hiroshima) but they stay a separate layer.

### Chemical / Disease picker (the visual target)

Mounted by `globalstatus/hazard-sim.js` `mount()` (lines 128–170) as `#hz-hud`, which reuses the `.effects-hud` shell. Styles are in `globalstatus/hazard-sim.css`.

- Category tabs: `.hz-tab`, selected border `#12b76a` (lines 6–14 of the CSS).
- Scrollable card list: `.hz-list` / `.hz-item` (CSS lines 15–23). Each card is a `<button>` with `<strong>` name and `<em>` class. The selected card (`.hz-item.on`) gets `border-color: #12b76a` and `box-shadow: inset 3px 0 0 #12b76a` (the green left bar).
- **Today the live chemical/disease title is only `name` + `class`** (`hazard-sim.js` lines 334–337). It does **not** yet show country, year, or service status. That title format is a new requirement, starting with nukes. A later pass can apply the same format to disease and chemical cards once their research is complete.
- Detail panel: `#hz-detail` with a scroll-friendly `dl.hz-facts` key/value list (CSS lines 25–28), plus About / pin cards (`.hz-card`, `.hz-card-body { overflow: auto }`, CSS lines 55–69). Pin cards scroll, have a × close button, and contain no outbound links.
- Disease and chemical items also have Person / Spread timelines with day–week–month steps. **The nuke picker must not add those.** Will said it does not need days.

Data for those simulators is `globalstatus/sims/catalog.json` (version `20261129b2`, 48 items) and `globalstatus/sims/items/*.json`, loaded with a cache-busting query in `hazard-sim.js` line 24: `CATALOG_URL = "/sims/catalog.json?v=20261129b2"`.

## Target layout

Keep the existing Nuke Simulator chrome: header with the mushroom icon, "Nuke Simulator" title, Sound on, × close, and the lede. Keep Yield, Unit, Burst, Launch Nuke, the preset chips, and the results / ring cards as they are.

Replace only the Weapon `<select>` with:

1. **Optional filter tabs** (same `.hz-tab` look): **All** · **In service** · **Retired**. A fourth tab, **Tests & illustrative**, is optional if the retired list feels mixed (historic tests, designed-but-never-deployed, and the two illustrative terrorism yields). Default tab is All.
2. **A scrollable card list** (reuse `.hz-list` / `.hz-item` / `.hz-item.on`). Give the list its **own** max-height so Yield / Burst / Launch Nuke stay visible without scrolling the whole HUD away:
   - Desktop: about `min(28vh, 280px)`.
   - Phone: about `min(18vh, 160px)`, because the HUD is already capped at ~46vh.
3. **Each card:**
   - Title: `NAME — Country, Year — Out of service YYYY` or `… — Still in service`.
   - Subtitle (`<em>`): `class` plus the yield label, for example `US gravity bomb · 300 t` or `Thermonuclear test · 15 Mt`.
   - Selected state: green border and 3px green left bar (`#12b76a`), same as chemical cards.
   - No outbound links on the card.
4. **A scrollable detail panel** below the list (reuse `.hz-facts` and, if needed, a compact `.hz-card`-style block inside the HUD):
   - Discovering Country
   - Discovery Year
   - Status (`Still in service` or `Out of service YYYY`, plus a short qualifier when useful: tested only, designed but never deployed, illustrative example)
   - Yield (the public figure already used by the calculator)
   - Details (1–3 short public-education paragraphs)
   - History rows when present (`years · name (place)` plus a short summary). Real coordinates only. These may also drive optional map pins, but pins are not required for the first ship if the text is complete.
   - Sources as plain-text citations (title, publisher). No outbound links, same pin-card rule.
5. **Grouping inside All:** keep the current **ascending-yield order** as the default (that is how the select is ordered today, and it helps the calculator). Optional group headers by country (`United States`, `Russia / USSR`, `China`, …) can sit inside the list without changing that yield order within each group. Prefer yield order for v1; add country headers if the list feels long once the cards are in.
6. **Fonts, color, motion:** inherit `var(--font)`, `var(--panel)`, `var(--line)`, `var(--text)`, `var(--dim)`. Do not introduce a second typeface from a mockup. Layers / selected states stay `#12b76a`.
7. **Mobile:** the list and the detail panel must scroll independently of the Launch button when possible. After a launch, **do not** hide the weapon list the way the disease HUD hides `.hz-list` once an origin is placed (`hazard-sim.css` lines 131–133). The user should be able to pick another weapon and launch again. Ring and results cards stay as they are.
8. **Custom yield and chips:** if the user types a yield or taps a chip, clear the selected card (same as today's cleared `<select>`). The cards do not force a launch.

## Data: a new weapon catalog, mapped from the 33 options

### New file

Add **`globalstatus/sims/nuke-weapons.json`**, a single catalog (33 items is small; do not split into per-weapon files unless the file becomes awkward). Load it with a versioned URL, same pattern as the other simulator files:

```text
/sims/nuke-weapons.json?v=YYYYMMDDx
```

Leave `globalstatus/sims/nuclear.json` unchanged.

Bump `globalstatus/sw.js` `CACHE` when the new file and the picker script ship, following the existing `gs-splash-…` pattern (current value on this branch: `gs-splash-20261128tw5`).

### Proposed schema

Top level:

| Field | Role |
| --- | --- |
| `schema_version` | `1` |
| `version` | cache-bust string, e.g. `20261201a` |
| `disclaimer` | short public-education disclaimer (illustrative, not a prediction, not a targeting tool) |
| `items` | array of the 33 weapons |

Each item:

| Field | Required | Notes |
| --- | --- | --- |
| `id` | yes | Must match the current `<option value>`. Do not rename. |
| `name` | yes | Display name, e.g. `Castle Bravo`. No need to repeat the yield here. |
| `class` | yes | Short subtitle, e.g. `Thermonuclear test`. No design or physics language. |
| `origin_country` | yes | Discovering / first-producing country. Official short name (`United States`, `Soviet Union`, `Russia`, `China`, `France`, `United Kingdom`, `India`, `Pakistan`, `North Korea`). For the two illustrative terrorism rows, use `Illustrative` (not a country). |
| `year` | yes | Integer. First published test year, or first fielded year if it was never a named test. Say which in `year_basis`. |
| `year_basis` | yes | `first_tested` · `first_fielded` · `first_produced` · `designed` · `illustrative`. |
| `status` | yes | `in_service` · `retired` · `test_only` · `designed_not_deployed` · `illustrative`. |
| `in_service_until` | yes if retired or test-only; `null` if still in service or illustrative | Integer year, or `null`. |
| `status_label` | yes | Exact card suffix: `Still in service` or `Out of service YYYY`. For tests, `Out of service YYYY` is fine (the test year). For Tsar (designed), `Designed, never deployed`. For illustrative rows, `Illustrative example`. |
| `yield_amount` | yes | Copy of today's `data-amount`. |
| `yield_unit` | yes | Copy of today's `data-unit` (`0.001`, `1`, or `1000`). |
| `yield_label` | yes | e.g. `15 Mt`, `20 t`, `150 kt`. |
| `discovering_country` | yes | Usually the same as `origin_country`. |
| `discovery_year` | yes | Usually the same as `year`. |
| `details` | yes | 1–3 short public-education paragraphs. History in plain language. No design, no security detail. |
| `operators` | optional | Country-level list, e.g. W-76 used by the United States and the United Kingdom. |
| `history` | optional, preferred | Array of `{ name, years, place, lat, lon, summary }`. Real coordinates only. No "United States" or "Europe" placeholders. Skip a pin and say `NOT_PUBLISHED` rather than invent one. |
| `related_nuclear_pins` | optional | Ids from `nuclear.json` (`trinity`, `hiroshima`, `nagasaki`, `los-alamos`) when the story already has a pin. |
| `sources` | yes | `{ title, publisher, url, accessed }` with `https://` URLs and `YYYY-MM-DD`. |
| `last_reviewed` | yes | `YYYY-MM-DD`. |
| `notes` | optional | Flags for Will, e.g. a published yield that differs from the current option, or a `NOT_PUBLISHED` reason. |

Card title is composed in the UI, not stored as a pre-baked string:

```text
name + " — " + origin_country + ", " + year + " — " + status_label
```

### What moves from where

| Existing source | Moves to |
| --- | --- |
| `<option value>` | `id` |
| `data-amount` / `data-unit` | `yield_amount` / `yield_unit` (must match unless Will approves a change) |
| Visible option label | starting point for `name`, `class`, and `yield_label`; the long parenthetical is split into fields |
| Nothing today for country / year / status / details / history / sources | new research |
| `nuclear.json` sites | optional `related_nuclear_pins` only; do not copy the pin records into the weapon file |

After ship, the 33 `<option>` elements can be dropped from `index.html` and injected at runtime from the JSON into a **hidden** `#effects-weapon` select, so `applyWeapon()` and `weaponLabelIfCurrent()` keep working. Keep the blank first option. Hidden-select text should stay a short public label (`name` + yield), not the full title line, so the results note does not get noisy.

### The 33 current options

Figures below are **what the live `<select>` already says**, not verified research. Years and service status must come from the research pass. "Currently in … arsenal" in the label is only a hint.

| id | Current label (short) | Yield | Country hint in the current label | Status hint in the current label |
| --- | --- | --- | --- | --- |
| `davy-crockett` | "Davy Crockett" — smallest US bomb produced | 20 t | United States | produced (not said to be current) |
| `crude-terrorist` | Crude nuclear terrorist weapon | 100 t | Illustrative | illustrative |
| `b61-mod3` | B-61 Mod 3 (lowest kt currently in US arsenal) | 300 t | United States | in service |
| `nk-2006` | North Korean weapon tested in 2006 | 500 t | North Korea | test, 2006 |
| `nk-2009` | North Korean weapon tested in 2009 | 6 kt | North Korea | test, 2009 |
| `nk-2013` | North Korean weapon tested in 2013 | 10 kt | North Korea | test, 2013 |
| `improvised-heu` | Improvised HEU device — nuclear terrorism | 10 kt | Illustrative | illustrative |
| `little-boy` | "Little Boy" — Hiroshima bomb | 15 kt | United States | 1945 use |
| `gadget` | "Gadget" — Trinity test | 20 kt | United States | test, 1945 |
| `fat-man` | "Fat Man" — Nagasaki bomb | 20 kt | United States | 1945 use |
| `pakistan` | Largest Pakistani weapon tested | 45 kt | Pakistan | test |
| `india` | Largest Indian weapon tested | 60 kt | India | test |
| `w76` | W-76 (common in US & UK SLBM arsenal) | 100 kt | United States (also UK) | in service (implied) |
| `nk-2017` | North Korean weapon tested in 2017 (150 kt?) | 150 kt | North Korea | test, 2017; yield already marked uncertain |
| `w80` | W-80 (currently in US arsenal, cruise missile) | 150 kt | United States | in service |
| `w87` | W-87 (currently in US arsenal, Minuteman III) | 300 kt | United States | in service |
| `tn8081` | TN 80/81 (largest current French warhead) | 300 kt | France | in service |
| `b61-mod7` | B-61 Mod 7 (currently in US arsenal) | 340 kt | United States | in service |
| `w78` | W-78 (currently in US arsenal, Minuteman III) | 350 kt | United States | in service |
| `w88` | W-88 (Trident D5 warhead) | 455 kt | United States | label does not state status |
| `ivy-king` | "Ivy King" — largest pure fission weapon tested by USA | 500 kt | United States | test |
| `topol` | Topol (SS-25) (currently in Russian arsenal) | 800 kt | Russia | in service |
| `w59` | W-59 (Minuteman I warhead) | 1 Mt | United States | label does not state status |
| `b83` | B-83 (largest bomb in current US arsenal) | 1.2 Mt | United States | in service |
| `r12` | R-12 (SS-4) Soviet missile, Cuban missile crisis | 2.42 Mt | Soviet Union | historical |
| `df4` | Dong Feng-4, China's first deployed ICBM | 3.3 Mt | China | first deployed; confirm if retired |
| `w39` | W-39, US H-bomb, almost accidentally detonated in 1961 | 4 Mt | United States | historical |
| `df5` | Dong Feng-5, China's current ICBMs | 5 Mt | China | in service |
| `w53` | W-53 (Titan II warhead, highest kt ICBM US deployed) | 9 Mt | United States | deployed (past tense in the label) |
| `ivy-mike` | "Ivy Mike" — first H-bomb | 10.4 Mt | United States | test |
| `castle-bravo` | "Castle Bravo" — largest US bomb tested | 15 Mt | United States | test |
| `tsar-tested` | "Tsar Bomba" — largest USSR bomb tested | 50 Mt | Soviet Union | test |
| `tsar-designed` | "Tsar Bomba" — largest USSR bomb designed | 100 Mt | Soviet Union | designed, not the tested yield |

Keep `tsar-tested` and `tsar-designed` as two cards. Keep `b61-mod3` and `b61-mod7` as two cards. The two illustrative rows stay; their details text must stay high-level (what a public source says about historical terrorism concerns) and must not describe how to build or obtain anything.

## Code: reuse CSS, not the hazard-sim engine

**Do not** drive the nuke picker through `hazard-sim.js`. That module loads disease and chemical items, timelines, zones, spread models, and person steps. Wiring 33 calculator presets into it would risk those flows and would fight the "no days" rule.

**Do** reuse the visual system:

- Classes already in `globalstatus/hazard-sim.css`: `.hz-list`, `.hz-item`, `.hz-item.on`, `.hz-tab`, `.hz-facts`, `.hz-card`, `.hz-card-body`, `.hz-disc`.
- Add only the few extra rules the weapon list needs (list max-height, title wrapping on long `NAME — Country, Year — …` lines, hide the native select). Put those rules in `hazard-sim.css` or a small new `nuke-picker.css` imported next to it. Do not edit font stacks.

**New module:** `globalstatus/nuke-picker.js`. It:

1. Fetches `nuke-weapons.json` with the versioned URL and `cache: "no-cache"`.
2. Renders tabs, cards, and the detail panel into `#effects-hud`, in place of the visible select.
3. Keeps or rebuilds a hidden `#effects-weapon` select and dispatches a `change` event when a card is chosen, so `effects-radius.js` `applyWeapon()` stays the source of truth for yield.
4. Listens for yield / unit / chip changes and clears the selected card when they no longer match.

A small, explicit adapter in `effects-radius.js` is acceptable if the hidden select is awkward, but the default is: **calculator math and launch path stay untouched.** `nuke-damage.js` stays untouched.

Load the new script from `index.html` next to `effects-radius.js`. Do not change Cesium, the mushroom cloud, or ring math.

## Blast calculator hookup (must stay unchanged)

Selecting a weapon must still mean: write the same `data-amount` and `data-unit` into `#effects-yield` and `#effects-unit`. `readYieldKt()` and `submitCalc()` keep their current behavior. Airburst vs surface burst is unchanged. Preset chips still set a bare yield in kilotons and clear the weapon. A launch still requires ground zero and the Launch Nuke button, except for the chips, which already auto-submit when ground zero is set.

Add a unit test or a frozen fixture of the 33 id / amount / unit triples taken from today's HTML, and assert the catalog matches that fixture exactly. Any later yield change is a deliberate, reviewed edit, not a silent side effect of the redesign.

## Risks

- **Calculator regressions.** A typo in `yield_amount` or `yield_unit` changes the rings. Mitigate with the frozen 33-row fixture and a side-by-side check that Little Boy still produces the same radii as today at 15 kt.
- **`weaponLabelIfCurrent()` string match.** If the hidden option text changes, the results note may go blank or get long. Keep a short option label, and test the note for one historic and one current weapon.
- **Mobile overflow.** A 33-card list inside a 46vh sheet can bury Launch Nuke. Mitigate with a capped, independently scrolling list and a short detail panel, then test on a narrow viewport.
- **Caching.** Stale `nuke-weapons.json` or a stale service worker would show an empty picker or old yields. Use a `?v=` query, `cache: "no-cache"`, and a `sw.js` cache bump, same as `CATALOG_URL` / `NUKE_URL`.
- **Default 15 kt.** Do not auto-select Little Boy (or any card) on open. Leave the yield at the current default until the user picks a card or a chip.
- **Safety-scope slip.** Details or history text must not add design, physics, or security/storage-facility content. The catalog test should reject forbidden terms in the same spirit as `scripts/sims/test_sim_catalog.py` (adapted: no synthesis / how-to language; no vault / bunker / transport routing; no material quantities for the illustrative rows).
- **Font drift.** Implementers must not copy typefaces from a mockup image.
- **Disease picker hide-on-origin CSS.** Do not reuse the `.hz-hud.has-origin .hz-list { display: none }` rule on the nuke HUD.
- **Layout shipping without data, or data without layout.** Will asked that the new black layout and the new info go live at the same time. Do not merge a skin-only or data-only PR.

## Test plan

1. **Unit test**, new file `scripts/sims/test_nuke_weapons.py` (same style as `scripts/sims/test_sim_catalog.py`):
   - `schema_version`, unique `id`s, all required fields present.
   - Exactly the 33 ids from the frozen fixture, no extras, no missing.
   - `yield_amount` and `yield_unit` match the fixture for every id.
   - `status` is one of the allowed values; `status_label` and `in_service_until` are consistent (`Still in service` ⇒ `in_service_until` is `null`; `Out of service YYYY` ⇒ year matches).
   - `year` / `discovery_year` are integers; `last_reviewed` and `sources[].accessed` are `YYYY-MM-DD`; every source URL starts with `https://`.
   - History coordinates, when present, are real numbers in range; place is a specific locality, not a bare country or continent.
   - Display text has no forbidden design / how-to / facility-security language.
2. **Local fetch.** Serve `globalstatus/` and confirm `GET /sims/nuke-weapons.json?v=…` returns 200 and parses. Confirm the picker renders 33 cards,  the In service / Retired filters count correctly, and a missing file shows a short error in the HUD without breaking Launch with a typed yield.
3. **Calculator regression (local).** For at least Little Boy (15 kt), Castle Bravo (15 Mt), Davy Crockett (20 t), and Tsar tested (50 Mt), select the card, launch at the same ground zero, and confirm ring radii match a baseline taken from the current select-based UI. Repeat with a typed custom yield and with a preset chip (weapon cleared).
4. **UI.** Selected card shows the green left bar. Title format is correct for an in-service card and a retired card. Detail panel scrolls. No days / week / month controls. Font is still IBM Plex Mono. No outbound links in the cards.
5. **Mobile.** Narrow viewport: list scrolls, Launch Nuke remains reachable, results and ring cards still open, weapon list remains visible after a launch.
6. After merge (later, when Will says go): confirm live on https://globalstatus.app, then leave Lee one concise PR comment with the live time.

## Estimate

Working time, not calendar time, **after** the research has been checked and converted:

| Step | Hours |
| --- | --- |
| Convert research into `nuke-weapons.json`, gap-check, fixture | 3–5 |
| `nuke-picker.js` + CSS reuse, hidden-select hookup | 5–7 |
| Mobile layout and font/overflow polish | 2–3 |
| Tests, cache-bust, local fetch and calculator checks | 2–3 |
| Live verify after Will says to merge | 1 |

**Total about 13–19 hours** of implementation once the data is ready. Reviewing the incoming research itself is about **3–5 hours** on top of that (**about 16–24 hours** end to end). That is one implementation PR, not a series.

## Step order

1. **This plan** (docs only, this branch). Do not merge.
2. Will runs the research request (field list below). Uploads are scanned for gaps; incomplete weapons get a short correction paste. Nothing is built until the 33 rows are complete or honestly marked `NOT_PUBLISHED` with a reason.
3. When Will says to build: one branch off `origin/feat/globalstatus-prod`. Add `nuke-weapons.json`, `nuke-picker.js`, the small CSS, the hidden-select hookup, `test_nuke_weapons.py`, the `?v=` URL, and the `sw.js` cache bump. Do not merge a partial skin.
4. Run the tests and the local calculator checks. Open a **draft** implementation PR for Will to review.
5. Merge only when Will says "go live." Merging deploys through the Deploy production FTP workflow. Do not use manual FTP. There is no staging.
6. Confirm the 33 cards and a few launches on the live site. Leave Lee one comment with the live time.

A later, separate plan can apply the same title format (`NAME — Country, Year — …`) to disease and chemical cards. That is not part of this ship.

## Research data needed (paste-ready field list)

Ask the research AI for **one reply per weapon**, in the `id` order in the table above, then type "next." Public, citable sources only (government fact sheets, the Arms Control Association, Federation of American Scientists, official test-program histories, CIA FOIA / DOE / MoD pages that are already public, standard reference works). If a fact is not published, write `NOT_PUBLISHED` and a one-line reason. Do not guess.

**Fill every field below for each of the 33 weapons:**

1. `id` — exact id from the table (do not invent a new one).
2. `name` — short public name.
3. `class` — short public category (e.g. fission bomb, thermonuclear test, ICBM warhead, cruise-missile warhead, illustrative example). No design terms.
4. `origin_country` — discovering or first-producing country, or `Illustrative`.
5. `year` — integer.
6. `year_basis` — `first_tested` / `first_fielded` / `first_produced` / `designed` / `illustrative`.
7. `status` — `in_service` / `retired` / `test_only` / `designed_not_deployed` / `illustrative`.
8. `in_service_until` — year taken out of service, or `null` if still in service. For a one-off test, use the test year. For designed-but-never-deployed, `null` and explain in Status.
9. `status_label` — exactly `Still in service`, `Out of service YYYY`, `Designed, never deployed`, or `Illustrative example`.
10. `yield_label` — the public yield string. If a cited official figure **differs** from the current site value in the table, report both and do not pick a new calculator value.
11. `discovering_country`
12. `discovery_year`
13. `operators` — countries, at country level only, that publicly fielded or still field it. `NOT_PUBLISHED` is allowed.
14. `details` — 1–3 short paragraphs: why it is known, when it appeared, whether it stayed in service, and one or two well-known public events if they exist. This is the history text that will appear in the scroll box.
15. `history` — zero or more rows, each with `name`, `years`, `place` (a real locality), `lat`, `lon` (actual numbers, not a country centroid unless the event is only known at country level), and a short `summary`. Historic tests and the 1945 bombings are in scope. Do not pin present-day storage, bases, vaults, or transport routes.
16. `sources` — at least two, each with `title`, `publisher`, `url` (`https://` only), `accessed` (today's date). Every factual claim should be traceable to one of them.
17. End-of-reply checklist: every field filled or `NOT_PUBLISHED` with a reason; coordinates are real; URLs work; no design, physics, how-to, or security-facility detail.

**Hard limits for the research AI (and for us when we convert):**

- Public-education language only.
- No weapon design, physics, assembly, or "how it works" detail.
- No security, vault, bunker, or transport detail. No source quantities, sourcing, or production methods. The two illustrative terrorism rows especially must stay non-actionable.
- No facility locations for current stockpiles. Historic, widely published test and use sites are allowed.
- Possession and operators at country level only.
- If you run out of room, end with `CONTINUE_FROM:` and the next field or weapon id.

That is the entire research request for this pass: the 33 weapons already on the site, not a longer list of every warhead ever built.
