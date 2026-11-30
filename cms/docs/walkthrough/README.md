# CMS admin walkthrough

Illustrated, revision-tracked walkthrough of every administration and public page on the Global Status staging CMS (`https://globalstatus-cms-stage.fly.dev`).

- Start at [index.md](index.md).
- Revision history is in [REVISIONS.md](REVISIONS.md).
- How the in-app guided tours work is also documented in [../GUIDED-TOURS.md](../GUIDED-TOURS.md).

## Regenerating screenshots

`capture.mjs` is **read-only**. It logs in with a one-time Drupal link, visits each path in `urls.txt`, masks secret fields, and takes a full-page screenshot. It can also walk every guided tour tip. It never clicks Save, Delete, or Submit (except the Drupal “Log in” confirm), and it never runs cron, imports, updates, checkout, or mail. It skips `/admin/reports/status/php`.

```bash
# from cms/docs/walkthrough/, with Playwright and Chrome available
# Write a one-time login URL to a mode-600 file (never commit it, never print it)
GS_ULI_FILE=/path/to/uli.txt node capture.mjs
```

Useful environment variables: `GS_BASE_URL`, `GS_ULI_FILE`, `GS_STATE_FILE`, `GS_CHROME`, `GS_SHOTS`, `GS_TOURS=0` (pages only).

After a recapture, compress PNGs (this tree is kept under about 40 MB) with `pngquant --quality=55-75` before committing. Do not commit the login file or Playwright storage state.

The original revision 1 crawl was 594 unique pages on CMS v15 (`cms-8ff4dd2`). Revision 2 keeps those pages (minus phpinfo, which was never included), replaces screenshots for pages that changed, and adds the new admin UIs and every guided-tour tip.

## App preview screenshots (revision 5)

`capture-app-preview.mjs` recaptures `shots/app-preview/`. It gets a one-time login on the staging machine with `flyctl machine exec`, keeps it in memory and never prints it. It opens the quakes layer form and types into the title without saving (then puts it back), shoots the App preview page at all three sizes, walks the App preview tour, and opens the phone sheet. Run it with Playwright resolvable, for example by copying it into `cms/tests/admin-theme/`, and set `OUT` to change the output folder.
