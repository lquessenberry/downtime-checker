# Global Status CMS, complete admin walkthrough

Revision **2** — 30 November 2026, 1:15 PM America/Chicago. Staging CMS release **v17**, image `cms-a0a28b7`, git `a0a28b7` (stage/cms, including PRs #293, #294 and #295).

This is a page-by-page tour of the Drupal CMS that administers [Global Status](https://globalstatus-stage.fly.dev). It was taken on the staging site only (`https://globalstatus-cms-stage.fly.dev`), as a logged-in administrator, in read-only mode: no Save, Delete or Submit, no cron, no imports, no mail, no checkout. Secret fields were masked in the screenshots. `/admin/reports/status/php` (phpinfo) was not captured.

The in-app guided tours that now ship with the CMS are documented here and in [../GUIDED-TOURS.md](../GUIDED-TOURS.md). On any admin page that has a tour, use the help button in the top bar (to the left of the color-scheme toggle), press **Alt+T**, or add `?tour=1` to the URL.

## Contents

- [Content and wiring](content-and-wiring.md) — layers, sources, pins, simulators, runtime, content types and taxonomies
- [Business tools](business-tools.md) — CRM, marketing, billing, support, public pricing and licences
- [Site setup](site-setup.md) — dashboard, structure, appearance, modules, configuration, people, reports, and the admin UIs enabled in revision 2
- [App preview](app-preview.md) — see the app with your edits, next to any app form or on its own page (revision 5)
- [Guided tours](guided-tours.md) — all 15 tours, started and stepped through on staging, with a screenshot of every tip
- [URL appendix](appendix.md) — every captured path, status, and screenshot
- [REVISIONS.md](REVISIONS.md) — revision table
- [Email and accounts testing](../EMAIL-AND-ACCOUNTS-TESTING.md) — mail settings, welcome, password reset, throwaway tour login (Playwright screenshots)
- [README.md](README.md) — how to regenerate screenshots

## What changed in revision 5

The CMS now has a live **App preview** (WOR-33). Every app content form has an **App preview** button that opens the real app beside the form, and names, colors and order show up there as you type. There is also an *App preview* page in the left navigation with desktop, tablet and phone sizes, plus a 15th guided tour. Saved changes reach any open preview within about 2 seconds. See [App preview](app-preview.md). Revisions 3 (WOR-32) and 4 (mail hygiene) are listed in [REVISIONS.md](REVISIONS.md); their new screens are not recaptured on this page.

## What changed in revision 2

Revision 1 (v15, `cms-8ff4dd2`) found two report pages that crashed with a server error, licence text that sometimes showed raw codes like `&amp;amp;`, and several admin tools that were not switched on (Views, Fields, Menus, Help, Configuration synchronization, Search API). Those are fixed and enabled on staging:

- `/admin/reports/access-denied` and `/admin/reports/page-not-found` return HTTP 200.
- `/legal/licences` and `/attributions` render punctuation normally.
- Field UI, Views UI, Menu UI, Help, Config, Search API and Tour are available under Structure, Configuration, Help, and [Tours](shots/admin-config-user-interface-tour.png).

The [Tour](https://www.drupal.org/project/tour) module and `gs_tours` ship 14 guided tours. Selectors were tightened in PR #295 so each tour steps through the tips meant for that screen (the custom admin theme uses `.gs-linklist` rather than core's `.admin-list`, and overlapping routes were removed).

## Snapshot

- Unique pages in this revision: 596 (revision 1 had 594; phpinfo was never included; a few admin UIs were added)
- Page screenshots: 596
- Guided-tour tip screenshots: 64
- Staging only. Prod, GoDaddy and Will's upstream were not modified while this tour was taken.
