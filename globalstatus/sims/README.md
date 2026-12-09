# Simulator data (Disease · Chemical & Biological Weapons · Tornado · Asteroid · Volcano · Wildfire · Flood grid · Hurricane · Flood & sea-level rise)

## Shared helpers

`sim-common.js` adds `GsaSimRegistry` and `GsaSimCommon`. A new simulator calls
`GsaSimRegistry.register(id, { init, setActive, isOn, clearAll, hideHud, ownsPick, handleClick })`.
`hazard-sim.js` turns that simulator on from the rail and the welcome picker, and
turns it off when Nuke, Disease, Chemical & Biological, or Tornado turns on.
Those four are not registered and their panels are unchanged.

`GsaSimCommon` formats counts and dollars, looks up people in pieces with retry,
estimates building damage from the same housing rate as the Nuke Simulator, and
builds the shared panel (title, inputs, location, Run simulation, timeline,
live counter, Full results, Clear map). Cards stay plain text. Sources are a
title and a publisher. Dollar figures are labeled 2025.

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

## Tornado Simulator (`tornado.json`, `tornado-sim.js`)

Public-safety and education estimate, presented like the other simulators (ranges, "illustrative, not a
prediction", sources as title and publisher, no links). The user clicks a touchdown point, aims the path by
dragging the end of the dashed line (or with Heading), and picks an EF rating, time on the ground and forward
speed. Optional toggles: Day / Night, Warning / No warning, Natural wobble and Storm clouds.

**Path.** Length = time on the ground × forward speed. Width = the median NOAA maximum path width for that EF
rating, 2007–2025. The track can weave slightly (seeded by the touchdown, so the same spot always gives the
same path). The damage path is drawn as three nested bands (outer, middle, core), and a tornado marker moves
along it at a sped-up pace (1 minute on the ground ≈ 0.4 s at 1x; 6–45 s per run), with Play, Pause, Reset,
1x/2x/4x and a scrub slider. The counts tick up as the marker passes.

**People in the path.** The same population layer as the disease and chemical simulators: GPW v4 2015
density from NASA SEDAC, via `GsaWorldPop.densityInPolygon`. The path is cut into up to 24 pieces; for each,
the mean density inside a strip at least 1.5 km wide (so it always covers whole ~1 km cells) × the piece's
length × the path width = people in that piece. Pieces are looked up two at a time with retries; a piece that
fails borrows the average of the others and the panel says so.

**Deaths, injuries and damage.** Rates per person in the path, by EF rating, from the NOAA SPC tornado
database (`1950-2025_actual_tornadoes.csv`), tornadoes 2007–2025 (the EF-scale era, with damage in dollars).
For each tornado, people in its path were estimated the same way the simulator does it (GPW density in a
strip along its recorded start–end line × recorded length × recorded maximum width). All EF2–EF5 tornadoes,
and every EF0–EF1 tornado with a death or injury, were used; other EF0–EF1 tornadoes were randomly sampled
(2,000 each) and weighted back up. Rate = total deaths (or injuries, or CPI-adjusted 2025 dollars of property
loss) ÷ total people in the paths. The low–high range is the 10th–90th percentile of a bootstrap over
tornadoes, widened (low ÷ 2.5, high × 1.25, deaths and injuries only) because single tornadoes vary far more
than the average. With that, Joplin 2011, Moore 2013 and Mayfield 2021 (run along their surveyed tracks)
all fall inside their ranges.

- **Day / Night**: observed ÷ expected deaths and injuries for tornadoes from 8 PM to 6 AM CST versus the rest,
  in the same NOAA data (deaths 1.09 night vs 0.97 day; injuries 0.82 vs 1.07). Per person in the path the
  night effect is small; Ashley, Krmenec and Schwantes (2008) found overnight tornadoes 2.5 times as likely
  to kill at all, which is a different measure.
- **Warning / No warning**: the NOAA rates already mix warned and unwarned tornadoes (most are warned), so
  Warning is the baseline. No warning raises injuries by 1 ÷ (1 − 0.32) ≈ 1.47 (Simmons and Sutter 2008:
  a warning cuts expected injuries 32%, 95% CI 22–41%) and raises the high end of deaths by 1 ÷ (1 − 0.46)
  ≈ 1.85 (Simmons and Sutter 2009: 6–10 minute lead times cut fatalities 46%). The low end of deaths is
  unchanged, because their study found the overall warning effect on deaths was not significant.
- **Homes**: homes in the path = people × 0.424 housing units per person (2020 Census: 140.5 million housing
  units, 331.4 million people). Share damaged and destroyed by EF rating: EF5 is set from the Joplin 2011
  (NIST: ~7,411 homes damaged, 43% heavily damaged or destroyed) and Moore 2013 (FEMA via NIST: 2,393
  structures, 1,128 destroyed) surveys measured against this model's homes-in-path; lower ratings are scaled
  by the NOAA property loss per person for each rating. These shares are illustrative.
- **Damage (USD)**: people in the path × NOAA property loss per person in the path, 2025 dollars (BLS CPI-U).

Outside the US the same rates are applied to local population; building types and warning systems differ,
which the card's disclaimer notes. To rebuild `tornado.json`, use `scripts/sims/tornado_calibration/` (download the SPC CSV first; the
exposure step queries the NASA SEDAC service gently and takes about 45 minutes).

### Tornado Simulator: drawn paths, counters and look

- **Drawing a path.** The first click sets the touchdown. More clicks add bend points. A double-click (or double-tap), or the Finish path button, sets lift-off. Undo point removes the last point, and Clear starts over. The track is a centripetal Catmull-Rom curve through the points (computed on a flat plane centred on the touchdown, so distances are true), resampled evenly, with a small natural wobble. Path length ÷ forward speed sets the time on the ground, so the time slider is read-only while a drawn path is active. With only a touchdown, the older click-plus-heading mode still works. Deaths, injuries and damage use the curved swath, split into up to 24 pieces along it.
- **Counters.** Deaths and injuries always show as a range. When the lookup is still running they read "Estimating…", when the population service does not answer they read "Unavailable" (with a retry button), and when fewer than one death is expected they read "0–1" or "Under 1" with the chance of any death. A compact label under the moving tornado repeats deaths, injuries and damage.
- **Look.** The tornado is a procedural sprite (rain curtain, wall cloud, funnel built from many soft noisy puffs, dust skirt, orbiting and lofted debris) baked into a few looping frames at run start. No imagery is copied. Phones bake fewer, smaller frames with fewer particles, and draw at a lower rate.

### Tornado Simulator: population source and sound

- **People in path** use the same GPW v4 2015 grid and ImageServer statistics call as the Nuke, Disease and Chem sims (`GsaWorldPop`): `peopleInRadius` for discs and `peopleInPolygon` (the same call and the same sum-times-cell-area arithmetic) for the tornado's swath. The swath is split into up to 24 pieces along the actual track, including a drawn curved path, and each piece is a strip polygon around that part of the curve. On a 4 km disc around Joplin the two calls return the same count (3,993 people). Deaths and injuries apply the per-EF rates to that count.
- **Sound.** `sims/audio/tornado-damage.mp3` (49.6 s, a broadband roar, mono 96 kbps, about 600 KB) starts at touchdown and loops until lift-off, then fades out. Pause, resume and scrub follow the playback; faster speeds only nudge the playback rate (1.1x at 2x, 1.2x at 4x) and the browser keeps the pitch. The Sound toggle is on by default; sound starts when the user presses Run or Play, which satisfies browser autoplay rules. The clip is not added to the service-worker cache (it is about 600 KB).
- **Lift-off.** When playback reaches the end, the funnel, debris, dust skirt, wall cloud, rain curtain and storm-cloud overlay shrink and fade out over about 2 seconds, then hide. The damage swath and the figures stay. Scrubbing back or pressing Play again brings the funnel back; The damage sound fades out in about 1.2 seconds as the funnel lifts off, and it stops on Clear, on closing or switching the simulator, and on a new run. Reset and Clear work as before.
- **Zoom.** Up close, the funnel, debris, dust skirt, wall cloud and rain curtain stay at a real-world size (the dust skirt is a little wider than the damage path). At city and regional zoom they stay at least about 70 pixels tall so they remain easy to see, then shrink gradually as you zoom out and hide at whole-globe scale (about 1,500–2,000 km camera height). The figures label stays with the funnel until that hide. Storm clouds are also sized in meters.

## Asteroid / meteor impact (`asteroid.json`, `asteroid-sim.js`)

Public-safety and education estimate. The user picks a preset or sets diameter (10 m to 1 km), density (1,500, 3,000 or 7,800 kg per cubic meter), speed (11–30 km/s) and entry angle (15–90 degrees), clicks an impact point, and may drag a handle to draw the approach line. The line does not change the energy. On the ocean the map draws blast rings only. A tsunami is not modelled.

**Entry and crater.** Energy is one half mass times speed squared. Breakup height and airburst height follow Collins, Melosh and Marcus (2005), re-implemented from that paper. A crater uses their transient-crater formula on the original diameter and the speed at the surface, then 1.25 times that width when the transient crater is under 3.2 km. Larger craters use their complex-crater step. The pancake width decides airburst versus surface only.

**Blast.** The 20, 5 and 1 psi distances use the same CEX-62.2 curve as the Nuke Simulator, at this impact's yield. A burst above the ground is treated as a slant range, and the ground ring is the horizontal distance left after the height is removed. A 0.5 psi glass ring is added from Glasstone and Dolan. If that isobar stays above the ground, the map draws the 0.3 psi ground distance and the card says so. That wider ring is a window-break range past the usual 1 psi table.

**People and damage.** People inside each ring come from the GPW v4 2015 grid. Deaths, low: everyone inside 20 psi plus 25 percent of the people between 5 and 20 psi. Likely: everyone inside 5 psi. High: that plus 5 percent of the people between 1 and 5 psi. Injuries are a wide share of the 1–5 psi ring plus a smaller share of the glass ring. The wider glass ring uses a much smaller share, because Collins does not publish injury fractions. Buildings follow the Nuke Simulator shares. The glass ring uses the light-damage share. Dollars are 2025. The rings grow at the speed of sound, and the counts grow with the area the blast has reached.

**Checks, same order of magnitude.** Chelyabinsk 2013 preset (20 m, 3,000 kg per cubic meter, 19 km/s, 18 degrees): airburst near 32 km, deaths 0, drawn glass ring about 28 km. Tunguska 1908 preset (40 m stone, 15 km/s, 45 degrees): 1 psi ground ring about 28 km, against a flattened forest of about 2,150 square kilometres. Meteor Crater iron preset (40 m, 7,800 kg per cubic meter, 12 km/s, 45 degrees): rim about 1.25 km, within 30 percent of the 1.2 km crater.

What is not modelled: tsunami, fire, thermal burns, fallout, fragment strewn fields, and the long glowing path of a shallow entry.

## Volcano ash (`volcano.json`, `volcano-sim.js`)

Public-safety and education estimate. The user picks a historical eruption, searches the Smithsonian Holocene volcano list, or clicks a vent. VEI runs from 2 to 7. Wind speed and the direction the ash blows toward stretch the contours. Duration is 1 to 72 hours. Evacuated or not changes deaths and displacement. Lahars and lava are not modelled.

**Thickness.** One exponential from Pyle (1989): thickness halves every half-distance, and volume is 13.08 times vent thickness times half-distance squared. The half-distance is 16.62 times bulk volume to the power 0.3. That constant puts a 3.9 km³ deposit (the middle of Pinatubo layer C, 3.4–4.4 km³) at about 61,000 km² inside 1 cm, against about 61,500 km² measured by Wiesner and others. Their 2 cm contour was about 36,100 km². The same law lands nearby. It is one slope, not every lobe.

**St. Helens.** The preset uses 1.1 km³, the published minimum uncompacted bulk. An earlier open-file report gave about 0.73 km³ at 0.5 g/cm³. The model 1 cm area is about 22,000 km², the same order as published ash-affected areas over 25,000 km². That figure is not a closed 1 cm contour. The single slope does not match the roughly 16 km² that held 20 cm or more.

**Other presets.** Tambora, Eyjafjallajokull, and Vesuvius use the VEI class midpoint, 10^(VEI−4.5). Those are not surveyed volumes. The volcano list has no VEI field, and the simulator does not guess one.

**Wind and the flow circle.** Downwind reach grows with wind speed. Upwind reach is at most 10 percent of downwind. The ellipse keeps the still-air area. Below 1 m/s the contour is a circle. The orange circle is a proximal flow zone: 16 km at VEI 6, from the published radial reach at Pinatubo, and about 1.6 times smaller or larger per VEI step. That step was not read from a runout table. A directed blast is not a circle.

**People and damage.** Counts use the 2015 population grid on the final circle and the 30 cm, 10 cm, 1 cm, and 1 mm contours, then grow with area as the deposit thickens. Deaths are a wide range anchored so that about 600,000 people under 10–30 cm of ash spans the 189 Pinatubo roof deaths. Evacuation cuts flow-circle deaths by about ten times. Building shares are a wide range in the spirit of roof-loading studies, not a copy of those tables. Dollars are 2025.

## Wildfire spread (`wildfire.json`, `wildfire-sim.js`)

Public-safety and education estimate. The user clicks an assumed fire start, picks a fuel, a moisture bracket, and a slope bracket, and sets midflame wind speed, the direction the fire spreads toward, and a duration from 1 to 72 hours. Warned or not changes deaths and displacement. It does not change buildings. Spotting, crown fire, fire moving from building to building, and firefighting are not modelled.

**Spread.** The rate is Rothermel (1972) with Albini's 1976 weighting, in the English units Andrews writes in RMRS-GTR-371. Fuels are Anderson's 1982 standard models 1, 3, 4, 8, and 10 (short grass, tall grass, chaparral, timber litter, timber and understory). Live moisture stays at 100 percent. Dead moisture is a chosen bracket: Dry 5 percent, Moderate 8 percent (Anderson's worked example), Humid 12 percent. Slope is a chosen bracket: Flat, Moderate at 30 percent, Steep at 60 percent.

**Worked examples.** At 5 miles per hour, moderate moisture, and flat ground the unlimited rates are about 81, 102, 71, 1.75, and 7.87 chains per hour, against Anderson's 78, 104, 75, 1.6, and 7.9. Flame lengths are about 4.1, 12.1, 18.7, 1.0, and 4.8 feet, against 4, 12, 19, 1.0, and 4.8. Characteristic surface-area-to-volume is 3500, 1739, 1889, and 1764 per foot for models 1, 4, 8, and 10. Short grass is more than 20 times timber litter. If the wind in feet per minute exceeds 0.9 times the reaction intensity, the extra speed is dropped. The 5 mile per hour examples do not hit that cap. Short grass at 30 miles per hour does, near 4 kilometres per hour, and it is still faster than the 5 mile per hour grass rate.

**Outline.** Anderson (1983) equation (1): length over full breadth is 1 plus 0.50 times wind speed in miles per hour. A ponderosa field fit used 0.44. This simulator uses 0.50. Backing is 0.492 times e to the power of minus 0.1845 times that wind, as a fraction of the forward distance. Below 0.5 miles per hour the outline is a circle. The regressions were fit from about 0 to 12 miles per hour, so a stronger wind is an extrapolation. Area is pi times the semi-axes, not Anderson's area formula. The drag handle is a fixed 8 km line used only to turn the wind.

**People and damage.** Population uses the 2015 grid on five fractions of the final ellipse (0.2, 0.4, 0.6, 0.8, and 1), then the clock interpolates. Deaths and building shares are a wide range, not a copied table. A warning multiplies deaths by about 0.35 and counts more people as displaced. Destroyed homes are capped at 85 percent. Homes are 0.424 per person, the median home is the 2024 Census figure, and dollars are 2025.

**Named fires, same order only.** The surface ellipse does not rebuild these events, because their losses were mostly embers and building-to-building spread. Camp Fire 2018: CAL FIRE lists 85 deaths, 18,804 structures destroyed, and 153,336 acres. About 30,000 people in chaparral at 30 miles per hour spans 85 deaths (about 4 to 122) and a few thousand destroyed buildings (high end about 7,400). Tubbs Fire 2017: the CAL FIRE incident assessment lists 22 deaths, 5,636 destroyed, and 317 damaged. The destructive-fire list gives 36,807 acres and 5,636 structures. The deadliest-fire list says 5,643 structures. Marshall Fire 2021: Calkin and others (2023) give 2 deaths and 1,084 structures. Acres were not used. Lahaina 2023: published counts disagree. One 2023 account gives 98 deaths and more than 2,200 structures. Other accounts are near 100 deaths, a few thousand structures, and about 2,170 acres. The comparison stays at that order. A rural start of about 15 people in timber litter stays under one death.

## Flood grid (`flood-grid.js`)

Shared elevation grid for later flood illustrations. It has no panel of its own. A window is at most 120 km on a side. The grid is at most 256 by 256 cells, and 160 by 160 on a phone. Heights come from `Cesium.sampleTerrainMostDetailed` on the ArcGIS elevation service. A caller can pass `level` to sample that one terrain level instead, which is what a wide window needs. If the first service fails, the same call uses Cesium World Terrain. The browser does not fetch Terrarium tiles.

Water fills only cells below the chosen level that touch the sea (a boundary cell at or below 0 m) or a seed. A low hollow with no connection stays dry. The paint is one blue image removed on clear. Population uses at most 24 tiles of the 2015 grid, times the flooded area in each depth class, not the dry part of the tile.

Deaths are a wide range by depth. The 2008 Journal of Flood Risk Management lognormal constants could not be read from an open copy, so this is not that fitted curve. A faster rise uses the high side of the range. Building loss is also a wide range, in the manner of FEMA Hazus and U.S. Army Corps of Engineers depth-damage tables. The Hazus Flood Model Technical Manual names the function library and says a one-story contents function from the New Orleans District reaches about 91 percent at 5 feet. That figure is not used as a structure share. The foot-by-foot structure table was not in the pages that could be read. The card text says heights can be off by several metres and that levees, seawalls, and tide gates are not modelled.

## Hurricane Simulator (`hurricane-sim.js`)

Surge only. Category buttons use the old Saffir-Simpson ranges in the National Hurricane Center's 2001 hurricane facts memo: 4 to 5 ft, 6 to 8 ft, 9 to 12 ft, 13 to 18 ft, and greater than 18 ft. The category 5 button uses 20 ft because that table has no upper value. The slider is the height the run uses. Those ranges were later removed from the scale. The wind-scale note says Ike (2008, category 2) peaked near 20 ft and Charley (2004, category 4) near 7 ft, so a button is typical, not a forecast.

The peak sits 15 miles to the right of the track, the average radius in that 2001 note. Along the coast, height = peak × exp(-(distance / L)²). L is 48 km at 12 mph (about half the peak near 25 miles from the high point) and scales with forward speed from 0.6 to 1.8. Speed does not change the peak. From the coast line the surface falls 8/15 m per km, so 8 m on flat land at sea level reaches 15 km, inside 10 to 20 km. The Katrina report's Mississippi coast penetration of at least six miles, and its 27.8 ft high-water mark, are the comparison for that slope. Real hills stop the water sooner.

The shared flood grid does the connected fill and the blue paint. The sample is terrain level 11, measured at about 5 seconds for a 110 km window near Galveston (48 by 48 posts). The finest tiles on that service go to level 16 and took about 44 seconds for a 16 km window, so a surge-sized window stays on level 11. Posts are a few hundred metres apart. A ridge stays dry behind it. Levees are not in the elevation. The clock is 12 hours before landfall to 6 hours after, with the main rise in the last 3 hours. A rise of at least 0.5 m per hour uses the fast side of the flood-grid death range. Wind and rain are not added.

People are the 2015 grid over at most 24 tiles. Evacuation (none, 50 percent, 90 percent) lowers deaths and injuries and does not change buildings. Dollars are 2025, same housing math as the other simulators. The Katrina check (248,000 people near 3 m and 148,000 near 6 m, ordered evacuation) spans the report's 1,392 fatalities, and the high end of the dollars is about $91 billion against the report's $125 billion in 2005 dollars. The Ike check (100,000 people near 1.2 m, 20 ft, ordered evacuation) spans the report's 21 direct deaths in Texas, Louisiana, and Arkansas, and the high end is about $21 billion against the report's about $29.5 billion. Neither check is a reconstruction.

## Flood and sea-level rise (`flood.json`, `flood-sim.js`)

One flat level above today's high water, 0.25 m to 10 m, on an 80 km window. The five buttons are the 2100 global-mean heights in the 2022 Sea Level Rise Technical Report: 0.3 m, 0.5 m, 1.0 m, 1.5 m, and 2.0 m (1 ft, 1.6 ft, 3.3 ft, 4.9 ft, and 6.6 ft). A button is that global-mean height, not a local forecast. The clock runs from 2025 to 2150. The water reaches the chosen height in 2100 and then holds. Later rise discussed in the report is not added.

The shared flood grid does the connected fill and the blue paint, at terrain level 11, with the same 64 or 48 cell cap the surge window uses. A ridge stays dry behind it. Cells at or below 0 m are treated as open water and are not counted. Levees are not in the elevation.

Slow rise keeps deaths and injuries at zero. Displaced people are a wide share of the people on wet land, and an ordered evacuation raises the low end of that share. The property line is the 2025 exposed value of homes on that land (0.424 homes per person, the 2024 median, and the 1.61 to 2.11 multiplier), not a wave repair bill. Building counts use a wide depth share that is not a copied table.

Sudden flood rises over 3 hours and holds through hour 6. A full level of at least 1.5 m is a rise of at least 0.5 m per hour, so deaths use the fast side of the shared wide range. Under that, they use the slow side. The lognormal constants in Jonkman and Vrijling, Journal of Flood Risk Management, 2008, could not be read from an open copy, so the range is not that curve. Evacuation lowers deaths and injuries and does not change buildings. Sudden dollars use the shared flood-grid depth shares.

A point query of the public NOAA Sea Level Rise Viewer map service, at 1 ft and at 3 ft, returned no depth pixel at Charleston, Miami Beach, or Norfolk. The low-lying layer at those points was one nationwide polygon. No local area from the viewer is claimed.

## Dam break (`dambreak.json`, `dambreak-sim.js`)

A stored volume let go at a clicked point. The five buttons are past events (Teton 1976, St. Francis 1928, Johnstown 1889, Malpasset 1959, Banqiao 1975). Each button sets a height, a volume, and an opening class. It does not list operating dams, and it does not describe how a dam fails.

The peak is Froehlich's 1995 equation, Q = 0.607 × V^0.295 × h^1.24, with V in cubic metres and h in metres. Width is 0.1803 × K0 × V^0.32 × h^0.19. Formation time is 0.00254 × V^0.53 × h^−0.90 hours. K0 is 1.4 for overtopping and 1.0 otherwise. Width and time are the 1995 forms reprinted in Bureau of Reclamation DSO-98-004. The panel has one height, so that height is used both as the water depth and as the opening height. If a triangle at that peak would hold more than the reservoir, the peak is lowered until the triangle matches the reservoir.

The path is steepest descent on the shared flood grid, at most 50 km (Graham's usual study length, about 30 miles). Depth uses Manning's equation with a stated floodplain roughness of 0.06. Side storage is only the cells beside the path that sit under the water surface. Channel storage is depth times the opening width times the step. Water left behind reduces the peak by the same fraction, and stored volume never exceeds the reservoir. The clock uses a kinematic-wave speed, five-thirds of the mean speed, and not less than 0.4 m/s. This is not the NRCS TR-66 chart and not a full Muskingum-Cunge hydrograph. A cell about a kilometre wide cannot see a gorge, so a canyon is drawn wider and shallower than the real channel, while people in the path cell are treated as if they were in that channel.

Deaths use Table 7 in DSO-99-06. Under 10 feet is the low row. Ten feet or more is the medium row. The high row is not used: that row is only for a flood that sweeps the ground clean in seconds, and this model does not decide that. No warning, a 30 minute warning (the table's 15 to 60 minute band), and a warning of more than 2 hours (the table's band above 60 minutes) change the death rate only. The table splits a vague warning from a precise one. The range covers both, and the likely value is the average of the two suggested rates. Injuries are not in the table. They are a wide illustration, about 2 to 15 percent under 10 feet and 5 to 30 percent deeper, after the death range is set aside. Displaced people are everyone the wave has reached, with the low end counted only at 0.5 m or more.

Buildings and dollars use the shared wide depth shares, in the manner of a FEMA Hazus depth-damage table. The foot-by-foot percentages were not copied. Dollars are 2025: 0.424 homes per person, a median home of $360,600 from the 2024 American Community Survey, then 1.61 to 2.11. A warning does not change the buildings.

People are the 2015 grid on the wet cells, at most 24 tiles. The clock scales each depth class by the share of that class the wave has reached. Terrain is level 11 on a window about 100 km across, with the same 64 or 48 cell cap the other flood windows use. Levees are not in the elevation. A sampled height can be off by several metres.

Order checks, not reconstructions. Teton (270 ft, 251,700 acre-feet) gives about 1.63 million cubic feet per second against the USGS peak of about 2.3 million, and the published toll is 11 deaths. Johnstown (about 70 ft, 14.6 million cubic metres) gives about 3,500 cubic metres per second against a published 7,200 to 10,300, and the National Park Service counts 2,209 deaths. Malpasset (66.5 m, 50 million cubic metres) gives about 21,000 cubic metres per second; French authorities count 423 deaths, and a concrete arch sits outside the earth-dam fit. Banqiao uses 24.5 m and 492 million cubic metres (not a crest elevation near 118 m) and gives about 12,000 cubic metres per second against a published peak near 78,000. Printed death tolls run from 26,000 to about 240,000, so no single toll is used. St. Francis is the same kind of order check: a concrete dam, about 400 deaths or more. A synthetic valley of 3,600 people under a 50 m dam and 100 million cubic metres gives deaths of 108 to 1,260 with no warning (likely 540) and 7 to 216 with a warning longer than an hour (likely 72). The warning does not change the buildings. Dollars on that valley are about $106 million to $839 million.

## Nuke Simulator: property damage (`effects-radius.js`)

Public-education estimate only, in the same style as the Tornado Simulator (a dollar range, building counts, sources as title and publisher, no links). It does not change the blast-radius calculator, the rings, or the death count. Deaths stay "people inside the 5 psi ring." Fire, fallout, business interruption and economic loss are not modeled. The figures are illustrative, not a prediction, and they are not targeting guidance.

**People and housing units.** People in each 20, 5 and 1 psi disc come from the same GPW v4 2015 lookup the other simulators use (`GsaWorldPop.peopleInRadius`). Each annulus is the outer disc minus the inner disc, so people are not counted twice. Housing units in a ring = people × 0.424 (2020 Census: 140.5 million housing units, 331.4 million people), the same rate as the Tornado Simulator.

**Damage shares, by the rings already on the map.** Shares follow Glasstone and Dolan, *The Effects of Nuclear Weapons* (1977), and the FEMA severe / moderate / light damage categories, applied only to the overpressures this simulator already shows:

- **20 psi (heavy):** almost all buildings are destroyed, including reinforced concrete. Destroyed 95–100% of housing units.
- **5–20 psi (moderate):** "most houses collapse." A typical US wood-frame house at 5 psi in the 1953 Nevada test was ruined beyond repair (Glasstone §§5.55–5.57). Destroyed 75–95%; of the remainder, 5–25% are damaged (clamped so the two shares do not exceed 100%), valued at 40–70% of replacement.
- **1–5 psi (light):** windows break at about 1 psi, as the ring already says. At 1.7 psi a test house stayed standing but was badly damaged and costly to restore (Glasstone §§5.59–5.61). Destroyed 0–15%; damaged 50–85%, valued at 10–30% of replacement.

**Dollars (2024 US dollars).** Destroyed units are counted at the US median value of owner-occupied housing units, $360,600 (US Census Bureau, 2024 ACS 1-year, table B25077 / GCT2510). Damaged units use the repair shares above. That residential total is then multiplied by a residential-plus-commercial factor from the BEA 2024 current-cost net stock of structures (Table 1.1, end of 2024): 1.61 on the low side (residential $34,975,039 million plus private nonresidential structures $21,194,240 million) and 2.11 on the high side (plus all nonresidential structures, $38,811,971 million). The result is shown as a low–high range, with totals for buildings destroyed and damaged. Outside the United States the same rates and dollar values are applied; the card notes that building types and values differ.

**Check against Hiroshima.** A 15 kiloton optimum airburst in this calculator has rings of about 0.70 km (20 psi), 1.72 km (5 psi) and 5.35 km (1 psi). The US Strategic Bombing Survey (1946), quoting official Japanese figures, reported 62,000 of 90,000 buildings in Hiroshima destroyed (69%) and another 6,000 (6.6%) severely damaged; most of the rest had glass or roof-tile damage. Those totals include fire. A firestorm burned beyond the 5 psi disc: the Survey's area of severe destruction was about 9.5 square miles (24.6 km²), larger than this model's 5 psi disc of about 9.3 km². Because this estimate is blast-overpressure only, like the death count, it will come in below 62,000 destroyed if it is applied only to blast rings, and it should not be read as a reconstruction of 1945 losses. The Nevada test houses are the direct check on the ring shares themselves: complete destruction of a typical wood-frame house at 5 psi, and severe but repairable damage at 1.7 psi. Nagasaki, where no firestorm formed and hills limited the area, had 14,146 of 50,000 buildings completely destroyed and 5,441 partially damaged (Nagasaki Municipality figures reported by the Manhattan District).
