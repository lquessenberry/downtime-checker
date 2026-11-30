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
| **Configuration › Content authoring › Nuke Simulator settings** (`/admin/config/content/nuke-simulator`) | Layer name (exactly "Nuke Simulator"), look (WOPR/DEFCON or plain), default weapon and burst, mushroom-cloud pin and its icon key, radius labels on each ring, every panel label (Detonate, Clear, Burst type ...) and the disclaimer. |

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
