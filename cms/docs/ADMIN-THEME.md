# Admin theme: gs_admin + gs_admin_ux

Lee's brief (t119u): a backend theme that beats Gin. That means no Gin and everything custom: semantic
markup, next-level touch and swipe, and the Global Status brand.

- Theme: `web/themes/custom/gs_admin`. Its README covers the design, accessibility, files, credits and
  what still uses core markup.
- Module: `web/modules/custom/gs_admin_ux`. Its README covers the gestures and their non-gesture
  twins, pills, lists and the media widget.

## Install

`scripts/install-test.sh`, `docker/first-install.sh` and `ddev gs-seed` now run `drush en gs_admin_ux`
after `gs_core`. On an existing site, run `drush en gs_admin_ux -y && drush cr`.

## Tests

```bash
cd cms
scripts/admin-theme-test.sh          # fresh SQLite install + fixtures + PHP server + unit + Playwright
```

- **Unit:** `tests/admin-theme/unit/gesture-core.test.mjs` (`node:test`, gesture math) and
  `unit/php-helpers.test.php` (data-label and pill helpers, Composer autoload only).
- **Playwright** (`tests/admin-theme/e2e`) runs a desktop project (1440×900) and a mobile project
  (390×844, touch). Touch input goes through CDP `Input.dispatchTouchEvent`, so Chrome honors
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
  - `visual.spec`: screenshots of the key screens at both sizes, saved to `$GS_SHOTS` (default
    `/workspace/gs-admin-theme-shots`).

The suite refuses to run against anything but `127.0.0.1` or `localhost`. The one-time login link from
drush is never printed.
