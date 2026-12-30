# Admin theme: gs_admin + gs_admin_ux

Lee's brief (t119u): a backend theme that beats Gin. That means no Gin and everything custom: semantic
markup, next-level touch and swipe, and the Global Status brand.

- Theme: `web/themes/custom/gs_admin`. Its README covers the design, accessibility, files, credits and
  what still uses core markup.
- Module: `web/modules/custom/gs_admin_ux`. Its README covers the gestures and their non-gesture
  twins, pills, lists, the media widget and the sign-in routing.
- Mobile first (t122u): base CSS is the 360 px phone; filters sheet, bulk bar, swipe tray, sectioned
  entity forms, sticky actions and the sign-in page are described in the theme README.
- Brand tokens (t123u): from Lee's `wip/brand-tokens` (`a73e289`), values only; adopted and changed
  tokens are in the theme README's contrast table.

## Field help and contextual prefills

Every field on the Global Status edit screens explains itself. Short help is always visible, and a
**More** button opens the details and a real example. The text comes from `gs_core/help/editor-help.yml`
(see `docs/EDITOR-GUIDE.md`). Each form starts with an "About this ..." card (what it is, plus a checklist,
open on new items), and each form section has a one-line purpose.

- **Context links** on edit screens: *Add pin to this layer*, *Add layer from this source*, *Add data
  source from this provider*, *Add designation pin*, *Add history pin for this simulator*, and *Add layer to
  this group* on layer-group terms. They open the add form with `?layer=`, `?source=`, `?provider=`,
  `?simulator=` or `?group=` (an id or machine name). gs_core `EditorContext` fills the reference and what
  follows from it, and lists what it filled in a "Filled in for you" note.
- **Derived values** (empty fields only, on prefill and on save): a provider's license and terms on a data
  source; credit from a layer's sources; icon set and minimum plan from the layer group; a news layer's
  language from its key (`news-es`); a pin's country and US state from the nearest region centroid.
- **Last used**: with no context, a new item starts with the editor's last group, kind, plan, access mode,
  pin type or layer for that type (stored in user data, never status).
- **Summary cards** under reference fields show what was picked (icon, license and commercial use,
  provider, cadence, plan). Picking a provider or group fills empty dependent fields in the browser, with a
  "Filled in from ..." note (`gs_core/js/editor.js`; JSON from `/admin/gs/ref/{type}/{id}`).
- **Contextual suggestions** (`gs_contextual` selection handler): retired sources and layers aren't
  suggested, and a layer isn't suggested as related to itself. History boxes suggest only historical
  events, and designators are listed first. Existing references always stay valid.
- **Only the fields that apply**, via core `#states`: poll cadence, budget and snapshot path appear only for
  server-polled sources, and the secret reference only when auth isn't None. Trial runs appear only for
  simulators above Free, the language only for news layers, the caveat only for opt-in or sensitive layers,
  legal status only for designators, and the end year only once a start year is set. A field that already
  has a value always shows.
- **Checks**: poll cadence under 300 s (5 minutes) is refused; one legacy 60 s feed only gets a warning
  until it is changed. Render settings and parameters must be one JSON object, and colors hex. Saving a
  free-plan layer whose source license forbids commercial use gives a warning.
- Layer group and minimum plan are dropdowns; Topics fields can create new topics. An account's plan
  (`field_plan_tier`) is on the user form for user admins only.

No contrib modules were added; all of this uses core APIs in gs_core and gs_admin.

## Install

`scripts/install-test.sh`, `docker/first-install.sh` and `ddev gs-seed` now run `drush en gs_admin_ux`
after `gs_core`. On an existing site, run `drush en gs_admin_ux -y && drush cr`. After updating the code, `drush updb`
(run by the container on boot) enables `inline_form_errors`.

## Tests

```bash
cd cms
scripts/admin-theme-test.sh          # fresh SQLite install + fixtures + PHP server + unit + Playwright
```

- **Unit:** `tests/admin-theme/unit/gesture-core.test.mjs` (`node:test`, gesture math) and
  `unit/php-helpers.test.php` (data-label, pill, input-hint and form-section helpers, Composer
  autoload only).
- **Playwright** (`tests/admin-theme/e2e`) runs a desktop project (1440×900), a mobile project
  (390×844, touch) and `mobile-360` (360×780, touch; mobile-first spec only). Touch input goes through CDP `Input.dispatchTouchEvent`, so Chrome honors
  `touch-action` the way a phone does. It uses the system Chrome (`GS_CHROME` overrides it) and
  downloads no browser.
  - `shell.spec`: theme identity (no Gin or Claro assets), every key page renders without JS errors or
    sideways scroll, the skip link, the scheme toggle and its persistence, and axe WCAG A/AA in both
    schemes.
  - `keyboard.spec`: nav disclosure, current-section marking, focus ring, the rail, node form sticky
    actions, the dropbutton, a modal dialog with Escape, the media library dialog, tabledrag untouched,
    and that mouse drags do nothing.
  - `gestures.spec`: the edge-swipe drawer, tab swipes, row reveal, one open row at a time, click
    suppression, pull-to-refresh plus a short-pull snap-back, ignored inputs, reduced motion, and the
    non-gesture twins.
  - `mobile-first.spec`: the swiped card is not clipped (cells inside the card and left of a
    fixed-width tray, checkbox visible, Delete apart); the filters sheet, badge and chips; the bulk bar
    (long-press via CDP, count, action sheet); tab fades and the active tab in view; tabledrag handles
    and Move buttons; form sizing, 16 px text, labels above, sections, hints, sticky actions and no
    sideways scroll; inline server errors opening their section; help toggles; the accordion; the
    login page in gs_admin with autofill hints; and axe. Saves `mobile-first-after-*.png`.
  - `visual.spec`: screenshots of the key screens at both sizes, saved to `$GS_SHOTS` (default
    `/workspace/gs-admin-theme-shots`).

The suite refuses to run against anything but `127.0.0.1` or `localhost`. The one-time login link from
drush is never printed.

## Guided tours

Editors can walk the admin with the contrib Tour module. Start a tour from the
help button in the `gs_admin` top bar (or Alt+T). See [`GUIDED-TOURS.md`](GUIDED-TOURS.md)
and the `gs_tours` module.

