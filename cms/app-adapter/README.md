# App adapter (proposed, not applied)

`gs-cms-loader.js` lets the globe read its catalogs from the CMS export (`/api/v1`) with the
bundled catalogs as the fallback. `globalstatus-cms-loader.patch` wires it in with three small
edits; regenerate it with `make-patch.sh` (works in a temp dir, never writes to `globalstatus/`).

Behaviour:
- **No first-paint cost.** At load it only reads localStorage. The CMS registry from an earlier
  visit (shape-checked) becomes `window.GSX_CMS_REGISTRY`, which `extra-layers.js` prefers.
- After `load` + idle it fetches `app-config.json` (4 s timeout). Same revision: done. New revision:
  fetches the hashed `registry` and `layers` files and caches them for the next visit. It never
  rebuilds the live page.
- Pin packs: `GsCms.packUrl("pack-3.json")` gives the hashed CMS file, and the patched
  `custom-packs-loader.js` falls back to `/layers-data/pack-3.json` if it fails.
- `GsCms.layer(key)` and `GsCms.legacy(group, moduleKey)` give the CMS row (refresh, credit,
  swatch, lock flags) for later steps; `legacy` needs the group because `adsb`, `ais`, `mesh`… exist
  in several modules.
- It also caches `runtime.json` (feature flags with app/stage_only scope, `hidden` scanner and AM/FM ids, basemap rows with https
  tile templates only) and `i18n.en` `strings.ui`. `GsCms.str(key, fallback)`, `GsCms.flag(key,
  fallback)` and `GsCms.basemap(key)` return the Drupal value or the bundled fallback; the welcome
  picker, page title and basemap credits/URLs use them on stage (PR into stage/globalstatus).
- Off unless `<meta name="gs-cms-base" content="https://…/api/v1/">` is set; `?cms=0` disables it.

The patch touches `globalstatus/**`, which auto-deploys to GoDaddy on merge: it goes in its own
PR once Lee approves. Tested by `tests/app-api/adapter.test.mjs` against a real export.
