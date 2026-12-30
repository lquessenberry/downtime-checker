# App data (gs_app_data)

Front-end data the globe needs that is not a layer, a source or wiring. Added for
WOR-32 from Will's Signal notes (Nov 20 to 22, 2026). Everything here ships in the
static export under `/api/v1` and the app keeps its own copy at `/cms/v1`, so a
sleeping CMS never blocks the globe.

Built from `cms/scripts/app_data_spec.py` by `python3 cms/scripts/build_app_data.py`
(only `gs_app_data/config/install` and `gs_app_data/help` are rewritten). Updates
call `gs_app_data_sync()`, which creates missing config, adds new fields to the
edit forms and seeds missing rows. It never overwrites an editor's change.

## Nuke Simulator (`nuke.json`)

| Admin screen | What it manages |
|---|---|
| **Content › Simulators** (mode Nuclear) | The historic weapon catalog: name, **Yield (kilotons)**, **Burst type** (airburst or ground burst), **Default burst height (m)**, **Year**, **Country**, **Weapon status** (in service, retired, test only, designed, improvised) and a **Source** link. 33 weapons, including Little Boy, Fat Man, Castle Bravo, Ivy Mike and both Tsar Bomba entries. |
| **Content › App data › Nuke Simulator zone** | The damage rings: effect (fireball, overpressure, heat, radiation), threshold and unit, colour, **% killed** and **% injured inside the ring**, popup text, order and source. Seeded from OTA (1979) *The Effects of Nuclear War* and Glasstone and Dolan (1977), both US government works. |
| **Content › App data › Nuke Simulator preset** | Hypothetical round-number yields (1 kt to 100 Mt) shown beside the historic weapons. |
| **Configuration › Content authoring › Nuke Simulator settings** (`/admin/config/content/nuke-simulator`: Next.js control panel, see [ADMIN-UI-NEXTJS.md](ADMIN-UI-NEXTJS.md); classic form at `/classic`) | Layer name (exactly "Nuke Simulator"), look (WOPR/DEFCON or plain), default weapon and burst, mushroom-cloud pin and its icon key, radius labels on each ring, every panel label (Detonate, Clear, Burst type ...) and the disclaimer. |

Casualties are always a **percentage by distance** (inside each ring), never a total.
The blast maths and Will's calculator code stay in the app (nothing beyond PR #112
is copied here). NUKEMAP is credited as inspiration only; no NUKEMAP data is used.

`nuke.json` shape:

```json
{
  "settings": {"layer_label": "Nuke Simulator", "theme": "wopr", "default_weapon": "nuke-little-boy",
               "default_burst": "air", "show_mushroom_pin": true, "pin_icon_key": "mushroom-cloud",
               "show_radius_rings": true, "casualty_display": "percent_by_distance",
               "labels": {"detonate": "Detonate", "...": "..."}, "disclaimer": "..."},
  "weapons": [{"key": "nuke-little-boy", "name": "Little Boy", "yield_kt": 15, "yield_label": "15 kt",
               "burst": "air", "burst_height_m": 580, "year": 1945, "country": "United States",
               "status": "retired", "class": "Gravity bomb", "source_url": "https://...", "weight": 7}],
  "presets": [{"key": "preset-1mt", "name": "1 megaton (hypothetical)", "yield_kt": 1000, "burst": "air", "burst_height_m": null}],
  "zones":   [{"key": "zone-5psi", "name": "Moderate blast damage (5 to 12 psi)", "effect": "overpressure",
               "threshold": 5, "unit": "psi", "color": "#e65100", "killed_pct": 50, "injured_pct": 40,
               "text": "...", "source_url": "https://ota.fas.org/reports/7906.pdf"}]
}
```

`burst_height_m: null` means "use the height that spreads 5 psi furthest for this
yield" (the app computes it). Paused rings and presets are left out. Notes never
leave the CMS.

The layer itself (`effects`) was renamed from "NUKE SIMULATOR" to "Nuke Simulator",
along with the welcome-screen row, only where the seeded all-caps name was untouched.

## Tests

- `vendor/bin/drush php:script tests/app-data/app-data-test.php`
- Playwright: `tests/admin-theme/e2e/app-data.spec.mjs` and the two new tours in `tours.spec.mjs`.

## Chemical, biological and disease simulators (sims.json)

Four more App data types, each row tied to one simulator by **Simulator**:

| Type | What it holds | Key pattern |
|---|---|---|
| Simulator ring | A named ring (radius as a share of the simulator's full extent, share of people in it, colour, meaning) | `<simulator>:ring-<id>` |
| Simulator stage | One stage of illness or exposure: when it happens, which ring it applies to, plain text, untreated outcome | `<simulator>:stage-<id>` |
| Simulator timeline step | A day on the timeline: how far each ring has grown (`Ring sizes` JSON), which stage each ring is at (`Ring stages` JSON), illustrative infections and deaths with and without care | `<simulator>:step-<id>` |
| Simulator historic place | A pin shown when the simulator starts: kind (history, origin, possession, test site, design), location, place name, years, summary. Used for nuclear weapons too. | `<simulator>:place-<n>` |

Simulators also gain **Case fatality with care** and **Case fatality without care** (percent).

Seeding: `seed/sim_items.json` is generated by `cms/scripts/build_sim_seed.py` from the app's `sims/items/*.json` (48 agents, 144 rings, 240 stages, 240 steps, 250 places). Only the published case-fatality numbers are taken from each item's model block; the spread formula and contact rates stay in the app. Nuclear weapons' places are seeded from each weapon's parameters JSON. Seeding fills missing rows only and never overwrites edits.

Export: `sims.json` (schema `gs_core/schema/sims.schema.json`) lists every active chemical/biological (`chembio`) and disease simulator with its rings, stages, timeline steps (day order) and places. `nuke.json` weapons now take `places` from Simulator historic place rows (each with a `kind`), falling back to the parameters JSON when a weapon has none. Pause a row (Status) to drop it from the export.

Update `gs_app_data_update_11001` creates the types and fields, seeds them, and refreshes the App data list (Simulator column, new types in the filter) and its tour.

## Layer panel: live/static, counts and schedule (layer-status.json)

Will's panel shows a count next to every layer, even when the layer is off, with online/offline tallies for live feeds. The CMS now manages that per layer and per group.

**On each layer** (Layers → edit, under the existing fields):

| Field | Use |
|---|---|
| Live or static | Live layers update on a schedule; static layers show saved data. Seeded: live when the layer refreshes on a timer or is a community, local radio, camera or news feed (80 live, 537 static on v17). |
| Updates every (seconds) | What visitors are told ("updated every 3 min"). Aircraft 180. Not the server poll: jobs on Wiring stay at 5 minutes or slower. |
| Show count when off | Keeps the number visible with the layer switched off. Seeded on for every layer except imagery and simulators. |
| Count comes from | Pins/features, a count endpoint, a fixed number, or none. |
| Count endpoint / Fixed count / Count label | For endpoint and fixed counts; label is the word after the number ("towers"). |
| Show online / offline tally | Community feeds, local radio and cameras. |

**On each layer group** (Structure → Taxonomy → Layer groups → edit): *Open by default* and *Pin card fields* (which details a pin card shows for that group's pins; used by the pin-radius panel).

**Groups**: 21 groups; every one of the 617 layers has a group. The first group is now named **SIMULATORS & GAMES** (key `simulators` unchanged). A hidden **POPULATION** group is ready for Will's population layer: publish it on the term form when the first layer is live. Reorder groups by dragging on the Layer groups overview.

**Bulk edit**: on the Layers list, tick layers, choose *Layers: move to a group or change live/static, counts, order*, Apply. The next screen moves them to a group, sets live/static, cadence or count-when-off, and can renumber their Order (+10 each). Anything left on "Keep as is" is untouched; each change is saved as a revision.

**Settings**: Configuration → Content authoring → **Layer panel settings** (`/admin/config/content/layer-panel`): counts on/off, the default for count-when-off, default count label, online/offline words, and the published update schedule (aircraft 3 min, military aircraft 15 min, down detector 10 min, downage test 15 min), each row naming the layers it covers.

**Export**: `layer-status.json` (schema `gs_core/schema/layer-status.schema.json`): `settings`, `schedule`, `groups{key: {expanded, card_fields}}`, `layers{key: {group, mode, updates_every_s, count{source, when_off, endpoint, fixed, label, tally}}}`.

Update `gs_app_data_update_11002` adds the fields, seeds empty ones only, renames the first group (only if still "SIMULATORS"), adds the hidden Population group, installs the bulk action and the Layer panel tour.

## Bottom ticker (ticker.json)

- **Ticker message** (App data, type Ticker message): message (≤160 characters), kind (information, alert, new feature, service status), optional link (http/https only), *Show from* / *Show until* (the app hides messages outside the window; times exported as UTC), order, status. Two messages are seeded (Nuke Simulator how-to, air traffic cadence).
- **Ticker settings** (`/admin/config/content/ticker`): show the ticker, label (default LIVE), speed (px/s), most messages at once, separator, and what the app adds itself (offline feeds, online/offline tallies, new alerts). Jargon such as "OSINT" is refused in the label. Tour included.
- **Export** `ticker.json` (schema `gs_core/schema/ticker.schema.json`): `settings{enabled,label,speed,max_items,separator,auto{offline_feeds,counts,alerts}}`, `items[{key,text,kind,link,from,until}]`.
- Update `gs_app_data_update_11003`.

## Historical borders (year slider)

`/admin/config/content/historical-borders` (config `gs_app_data.historical_borders`) sets the year
slider for past country borders: on/off, label, the year shown first, whether the slider ends at
today's borders, and the snapshot stops (`year | label | file`, World War I to 2010 by default).
Exported as `historical-borders.json` (schema `historical-borders.schema.json`).

Data: [aourednik/historical-basemaps](https://github.com/aourednik/historical-basemaps), GNU GPL 3.0
(Lee, 30 Nov 2026). The `historical-borders` data source carries the licence and credit, so it is
listed on the single licence acknowledgement (`/legal/licences`) and `/attributions`. It is
**free tier only**: the new data source field *Free tier only* (`field_free_tier_only`) sets
`plans: ["free"]` in the export and `free_tier_only: true` in `acknowledgement.json`; the app must
never offer it in paid plans (the same rule as GADM). The app serves the GeoJSON files from
`base_path` and must keep the credit and a link to the source repository.

## Pins near me (pin radius)

On `/admin/config/content/layer-panel`, **Pins near me** sets the distances the "near me" panel offers
(default 10, 25, 50, 100, 250 miles), the one selected first (50) and how many pins it lists, nearest
first (10). Exported in `layer-status.json` as `settings.pin_radius` (`radii_mi`, `default_mi`,
`max_results`, `units: "mi"`). Which details each pin card shows is set per layer group
(*Pin card fields*, `groups.<key>.card_fields`).

## Alert categories

App data type **Alert category** (`gs_alert_category`): a kind of alert visitors can follow (severe
weather, earthquakes, wildfires …) with the layers that feed it, whether it is on for new visitors,
the default alert distance (miles), the lowest severity alerted (minor / moderate / severe / extreme)
and an optional icon key. Ten categories are seeded (weather, earthquakes and tsunami on by default).
Exported as `alerts.json` (schema `alerts.schema.json`); paused categories are left out, and each
visitor's own choices stay in the app.

## Ideas backlog

App data type **Idea** (`gs_idea`): a future layer, simulator, dataset or feature, with its kind,
a short summary, possible data sources (public and properly licensed only, no scraping), priority
(now / next / later / parked), order and status. Team only: never exported, and visitors cannot
open an idea page even when it is published. Six ideas are seeded (plague, chemical release and
asteroid simulators; US foreign aid and military spending by country; failed megaprojects).

## Station links (AM FM towers)

App data type **Station link** (`gs_station_link`): a station's website and listen-live stream for the
GLOBAL AM FM TOWERS layer. Name, city and country match a station in the saved `amfm.json` list (the
app adds the links to it) or describe a new station. Editors copy links from each station's own site;
nothing is scraped and nothing is seeded. Links that are not http(s) are dropped on export, and a
station with neither link is left out.

- `/api/v1/amfm-links.json` (`schema/amfm-links.schema.json`): `stations[]` with key, name, city,
  country, band, frequency, website, stream; `playlist` points at the M3U.
- `/radio/amfm.m3u`: public playlist of every active station with a stream, grouped
  "Country - City". `?country=Albania` limits it to one country. Cached until a station link changes.
