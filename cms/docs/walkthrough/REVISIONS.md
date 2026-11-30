# Walkthrough revisions

| Rev | Date (America/Chicago) | CMS release / image | Git SHA | Changes |
| --- | --- | --- | --- | --- |
| 1 | 30 November 2026, 11:20 AM CT | v15 / `cms-8ff4dd2` | `8ff4dd2` | First complete read-only tour: 594 unique pages (417 HTTP 200, 157 404, 18 403, 2 500). Screenshots taken on staging, secrets masked, compact mode restored. The two 500s were `/admin/reports/access-denied` and `/admin/reports/page-not-found`. Field UI, Views UI, Menu UI, Help, Config sync, Search API and Tour were not enabled, so those routes 404'd. Licence and attributions pages sometimes showed double-escaped entities such as `&amp;amp;`. |
| 2 | 30 November 2026, 1:15 PM CT | v17 / `cms-a0a28b7` | `a0a28b7` | After PR #293 (report 500 fix, licence escaping, enable `field_ui`, `views_ui`, `menu_ui`, `help`, `config`, `search_api`, `search_api_db`) and PR #294 / #295 (contrib Tour + `gs_tours`, 14 tours, top-bar start button, Alt+T, `?tour=1`, selector and overlapping-route fixes). Recaptured the fixed report pages, the licence/attributions pages, the newly enabled admin UIs, and every guided-tour tip. The two former 500s now return 200. Licence text no longer double-escapes. Walkthrough checked into `cms/docs/walkthrough/` with this revision table and a read-only recapture script. |

The live staging app is `globalstatus-cms-stage`, machine `8279e6c7919548`. Prod, GoDaddy and Will's upstream were not touched.
