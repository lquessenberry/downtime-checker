# Staging sync log (FrankenPHP stage)

Dated notes on what was synced or changed on the FrankenPHP staging app
(`globalstatus-stage`, https://globalstatus-stage.fly.dev), and why. Times are
America/Chicago (CST). Newer entries go at the bottom.

Branches: prod (`feat/globalstatus-prod`) is merged into
`feat/frankenphp-live-poller`, which adds the staging poller, and that branch is
merged into `stage/globalstatus`, which is what gets built and deployed.
Staging keeps its own cache-bust string (`zz`), so it differs from prod's.

Rollback commands below redeploy an earlier image. They are for Lee to run or
approve; see the deploy rules before using them.

---

## 2026-12-13, 11:38 PM CST: prod PR #611 (News category, GDELT live news, ticker)

**What changed (Will's PR #611, prod commit `8a6b0959`):**

- A new **NEWS** category in the layer menu and sidebar, with an ALL NEWS master
  switch and a **Live Global News** layer built from GDELT 2.0.
- Server: `gdelt-news.php` with route `GET /api/gdelt-news` (`router.php`).
  It reads GDELT's 15-minute export files, keeps the last 24 h of physical
  violence events, merges duplicate reports of the same story, and uses real
  page titles for headlines from about the last 3 h. It caches in `data/gdelt/`
  and refreshes at most every 15 minutes, on demand, under a lock. Browsers
  never contact GDELT.
- Ticker: the 9 RSS feeds and rss2json were removed. The bottom ticker now shows
  only GDELT news, up to 40 of the newest headlines. Clicking an item flies to
  its pin and opens its card.
- In #611, Live Global News was **on by default** at page load, and news pins
  grouped into clusters while the camera was above 120 km.

**Why (Will's PR #611):** the PR describes the feature but gives no separate
reason. It presents the News category, the GDELT layer and the GDELT-only
ticker as the change itself.

**Staging work (ours):**

- Poller merge `748e031d`, then `618bc50d`: a GDELT job in
  `poll-runner.php` (`php poll-runner.php gdelt [--force-gdelt]`) that runs
  every 15 minutes, waits at least 5 s between GDELT downloads
  (`GSA_GN_GAP`), allows a 60 s budget so the first 24 h back-fill finishes
  over a few runs, and publishes the hashed snapshot
  `data/gdelt-news-cache.json`. Caddy serves `/api/gdelt-news` from that
  snapshot with ETag/304 and falls back to PHP until the first run lands.
  `gdelt-news.js`, `gdelt-news.css` and `news-ticker.js` were added to the
  Caddy `@shell` list.
- `5f79b76b`: removed merge markers left in `scripts/layers/test_flat_layers.py`.
- Stage merge `a9017e84`, cache-bust `20261213zz4` (sw `gs-splash-20261213zz4`).

  Why: on staging, visitors only read poller caches (see
  [deploy/frankenphp/README.md](../deploy/frankenphp/README.md)), so the GDELT
  refresh moved into the poller like the other live layers, and the download
  gap keeps staging gentle on GDELT's servers.

**Release:** `franken-a9017e84`, staging release **v232**, verified with
`verify-a9017e84.py` (0 FAIL). The GDELT 24 h back-fill fills in over about 2 h
(11 of 96 files on the first run).

**Rollback:** previous image `franken-eff0e5ce` (v231, prod #610):

```sh
flyctl deploy -a globalstatus-stage -c fly.frankenphp.toml --image registry.fly.io/globalstatus-stage:franken-eff0e5ce --ha=false
```

**Caveats:** same 6 Python failures as before the merge (hardcoded version
pins; see Known notes). Merge conflicts were only cache-bust strings, the Caddy
`@shell` list and `router.php` requires; stage kept its CMS extras.

---

## 2026-12-14, 12:49 AM CST: prod PR #612 (headline filter, ticker, pins, default) and poller fix

**What changed (Will's PR #612, prod commit `ee160d2b`):**

- **Headline word filter** in `gdelt-news.php`: an item is kept only if its
  headline looks like violence, conflict, crime or a disaster with casualties.
  An include list of violence words; an exclude list for obvious non-violence
  (cyber, shutdown, movies, photo shoots, obituaries, ...), overridden by strong
  words such as killed, shooting or massacre. Headlines built from the event
  type are kept. It applies to the layer and the ticker.
- **Cache format:** `news.json` now carries `v: 2` (`GSA_GN_FORMAT`). On
  prod, a cache from the previous code is rebuilt on the first request after
  deploy; if the rebuild cannot run, the cached items are filtered before
  serving.
- **Ticker:** shows only the headline text, no outlet or domain names. The
  layer now also loads the data while off and refreshes every 15 minutes
  regardless of the switch.
- **Ungroup:** the news-only clustering (the 120 km exception) was removed.
  News pins never group, like the other layers.
- **Default:** Live Global News is **off** at page load.

**Why (Will's PR #612):** "GDELT's event codes are noisy, so an item is shown
only when its headline looks like violence, conflict, crime or a disaster with
casualties." Will tuned the filter on the live feed of Dec 14, 12:14 AM CT:
1,054 items, 551 kept, 503 dropped. The PR gives no separate reason for the
ticker, ungroup or default changes.

**Poller fix (ours, in poller merge `af670203`):**

- `runner_gdelt()` in `poll-runner.php` now treats a `news.json` whose
  format version (`v`) does not match `GSA_GN_FORMAT` as stale and rebuilds
  it at once, even if it is less than 15 minutes old. The rebuild reuses the
  stored GDELT rows, so it does not download the 24 h back-fill again.
- If that rebuild fails, the poller publishes the old items through the current
  filter (`gsa_gn_filter_items`) instead of the unfiltered list.

  Why: **so a deploy doesn't serve stale news.** On staging, Caddy serves
  `/api/gdelt-news` from the poller snapshot `data/gdelt-news-cache.json`,
  which lives on the Fly volume and survives a deploy. Will's rebuild-on-first-
  request logic is in `gsa_gn_route()`, which only runs as the PHP fallback.
  Without the fix, the poller saw the pre-deploy `news.json` as fresh (under
  15 minutes old) and kept publishing the old, unfiltered news until the next
  15-minute refresh. With the fix, the new format is published on the first
  poller run after the deploy.

- Stage merge `389666d7`, cache-bust `20261214zz1` (sw `gs-splash-20261214zz1`).

**Release:** `franken-389666d7`, staging release **v233**, cache-bust
`20261214zz1`. `verify-389666d7.py`: 0 FAIL, 35 OK, including News off by
default, ungrouped pins, headline-only ticker, and format v2 news served after
the first post-deploy GDELT poll (06:44:44 UTC = 12:44 AM CST, 340 items).

**Rollback:** previous image `franken-a9017e84` (v232, prod #611):

```sh
flyctl deploy -a globalstatus-stage -c fly.frankenphp.toml --image registry.fly.io/globalstatus-stage:franken-a9017e84 --ha=false
```

**Caveats:** same 6 Python failures as before (see below).

---

## Known notes

- **Six old Python test failures.** These fail on hardcoded version pins or
  script order that staging's `zz` cache-bust strings no longer match. They
  failed the same way before #611 and #612:
  - `scripts/layers/test_flat_layers.py` (`test_versions_bumped`)
  - `scripts/sims/test_disease_fx.py`
  - `scripts/sims/test_earthquake.py` (`script order`)
  - `scripts/sims/test_hurricane_history.py`
  - `scripts/sims/test_nuke_fx.py`
  - `scripts/sims/test_tornado_history.py`
- **Guarded hook in `gdelt-news.php`.** Staging adds a small block at the top
  of the download loop in `gsa_gn_get()`: if the poller defined
  `GSA_GN_GAP`, it waits so GDELT downloads are at least that many seconds
  apart. Prod's copy does not have this block. It does nothing unless the
  poller defines the constant, but a future prod change near that spot in
  `gdelt-news.php` could conflict on merge. Keep the block when resolving.
