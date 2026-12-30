# Admin UI improvements log (WOR-32)

Looped through the CMS admin on staging (v17 → v20) and a local copy, cross-checked against Will's Signal notes (Nov 20–30). **Status**: fixed (PR), open (not done yet), note (no change needed).

## Back-end data Will's front end needed (built)

| # | Need (Will / Lee) | Status | Where |
|---|---|---|---|
| 1 | "Nuke Simulator" layer name, weapon catalog (yield, burst type/height, year, country, status), hypothetical presets, damage rings with killed/injured % by distance (never totals), WOPR look, mushroom pin, ≤3 detonations, start at user location, panel labels | fixed #298 | App data, Simulators, Configuration → Nuke Simulator settings; `nuke.json` |
| 2 | Simulators beyond nukes: chem/bio/disease rings growing by day, stages, treated vs untreated outcomes, historic places pinned when a simulator opens (weapons too) | fixed #299 | App data (ring / stage / timeline step / historic place); `sims.json` |
| 3 | Persistent per-layer counts (even when off), online/offline tally, live vs static, published cadence (aircraft 3 min, military 15, down detector 10, downage test 15) | fixed #301 | Layer form, Layer panel settings, bulk edit; `layer-status.json` |
| 4 | Categories: Simulators & Games first, Population group, bulk re-categorise / reorder | fixed #301 | Group renamed, hidden POPULATION group, Layers list bulk action, taxonomy drag order |
| 5 | Pin-card fields per category | fixed #301 (data) | Layer group form → Pin card fields; pin-radius settings still open (#B5) |
| 6 | Core mail: site mail was admin@example.com, user mails went to missing sendmail | fixed #302 | `system.mail` → `gs_resend`, site mail noreply@globalstatus.app, core "activated" mail off |

## Admin UX findings

| # | Finding | Status |
|---|---|---|
| U1 | Empty teal `.gs-help` bar (24 px) on every admin page: the help region was non-empty but printed nothing | fixed (this PR): render first, show only when it has text; Playwright check |
| U2 | App data list had two "Status" columns (published + feed status) | fixed #298: ours is "In export" |
| U3 | App data list did not say which simulator a row belongs to | fixed #299: Simulator column |
| U4 | Ring/stage/step ids repeat across types ("exposure"), and core's UniqueField is per entity type, so keys collided | fixed #299: keys are `<sim>:ring-…`, `stage-…`, `step-…`, `place-…` |
| U5 | No way to move many layers to another group without opening each one | fixed #301: bulk action + form (group, live/static, cadence, count-when-off, renumber order) |
| U6 | The bulk layer action also appears on non-layer lists (Pins, Content) because core lists show every node action; it ignores non-layers and says so | open: restrict `selected_actions` on the other admin views |
| U7 | Sticky Save bar overlaps the field at the bottom of a phone screen (axe "target-size") | open: pad the form bottom by the bar height on phones |
| U8 | Help examples for checkboxes rendered "Example: True" | fixed #301: no examples on booleans |
| U9 | Help text for the layer form does not group the new panel fields; they land at the end of the long form | open: add a "Layer panel" section heading in the form sections map |
| U10 | Playwright field-help spec leaves "Albuquerque test pin" rows behind, which skews the nuclear-history pin count in parity on a reused DB | open: delete in afterAll |
| U11 | `visual.spec` "media library dialog" fails on a fresh local install (no media fixtures loaded) | open, pre-existing: load fixtures.php in install-test or skip when empty |
| U12 | Group label "SIMULATORS" is still hard-coded in the app's index.html and welcome.js | note for Will: read the label from groups.json |
| U13 | Two agents shared one worktree (`cms-wt`) for rehearsals and tests; a test install replaced the rehearsal DB and settings.php | fixed locally: WOR-32 work moved to its own worktree; settings.php restored. Suggest one worktree per agent |

## Still open from the WOR-32 queue

- Ticker messages and settings (bottom ticker), in `layer-status.json` or `status.json`.
- Pin-radius panel settings (radii 10/25/50/100/250 mi, default 50).
- CMS content types + CSV import for militia, firearms and disease lists; SPLC as manual-export import only, county level, opt-in, with caveat.
- ~~AM/FM station website/stream overrides and `/radio/amfm.m3u`.~~ Done (B7): Station link type, amfm-links.json, /radio/amfm.m3u.
- Issue #83 live-feed audit (25 live + ~11 not live) against layer entities.
- Location alert categories and defaults.
- Historical borders year-slider dataset metadata (licences: aourednik historical-basemaps GPL-3; CShapes non-commercial, so not usable as-is).
- Ideas backlog entries (plague/chem/asteroid sims, US aid/military spending, failed projects).
