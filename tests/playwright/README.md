# Dev preview Playwright checks

Read-only checks of the 9 `dev.<domain>` Website Views (`/app/`), signed in as the
view-only dev Drupal user. The suite never creates, edits or deletes anything, and it
refuses to run against any host that is not one of the `dev.<domain>` hosts.

## Run

```bash
cd tests/playwright
npm ci || npm install
export GS_DEV_TEST_USER=test                 # optional, defaults to "test"
export GS_DEV_TEST_PASSWORD=...             # required; never commit it
npx playwright test                         # all 9 sites, one at a time
GS_SITES=noglobe,quietearth npx playwright test   # a subset
node scripts/report.mjs                     # markdown pass/fail table per site
```

- Password: read from `GS_DEV_TEST_PASSWORD` only. There is no default and nothing is stored in the repo.
- Browser: system Chrome at `/usr/bin/google-chrome` (override with `GS_CHROME`).
- Load: `workers: 1`, `retries: 2`, and page loads retry dev's occasional 5xx, so the small dev machine gets one page at a time.
- Output: screenshots in `screenshots/<site>-<width>.png` (1920, 1366, 390), per-check results in `results/results.jsonl`.

## Checks per site

1. Anonymous `/app/` is sent to `/user/login` (dev gate).
2. Login as the test user works; `/app/` returns 200 with no console errors from our code; `/app/globe/` loads.
3. The home page main button goes to `/app/`, not the globe.
4. Layer cards render, every card picture returns 200, and no two cards share a picture (by path and by content hash).
5. Search filters the cards.
6. Play in 2D adds an "On the map" chip.
7. Presentation Mode opens.
8. "Open in 3D" on a layer card links to the globe with `sidebar=collapsed`, and the link opens.
9. A basemap switcher and a Full Screen control exist.
10. Screenshots at 1920, 1366 and 390 wide.
11. The test user gets 403 on `/admin`, `/node/add`, `/admin/content`, `/admin/people`, `/admin/config`, `/admin/structure`; comment reply pages are unavailable; `/contact` has no form; the user's own profile edit page is blocked.

A failing check is left failing on purpose when it shows a real site problem.
