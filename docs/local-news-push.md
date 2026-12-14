# LOCAL NEWS: GPS-based breaking local news, toasts and web push

Staging feature (branch `feat/local-news-push` off `stage/globalstatus`). Owner: Lee.
Visitors opt in to breaking news, severe weather and earthquakes near them. They get
quiet in-app toasts while the map is open. After a second opt-in they also get browser
notifications (Web Push) when the tab is closed.

## What ships

| Piece | File | What it does |
| --- | --- | --- |
| Feed | `globalstatus/local-news.php` | `GET /api/local-news?lat=&lon=` or `?area=c:05031`. Maps a coarse point to an area, merges four free sources, dedupes, ranks and caches per area. |
| Push server | `globalstatus/web-push.php` | VAPID (RFC 8292) and aes128gcm encryption (RFC 8291) using PHP's openssl, with no Composer. Subscribe, unsubscribe and test routes, a subscription store and the scheduled sender. |
| Sender job | `poll-runner.php localpush` | Runs in the existing poller loop every 5 minutes (`localpush` in `gsa_source_base_ttl`; the CMS can slow it with a `poll-localpush` cadence). Skips when no VAPID keys are set. |
| Client | `globalstatus/local-news.js`, `local-news.css` | A LOCAL NEWS button next to MY EXACT LOCATION and MY AREA, a panel with the list and settings, toasts and the push opt-in. |
| Service worker | `globalstatus/sw.js` | Adds `push`, `notificationclick` and `pushsubscriptionchange` to the existing splash-cache worker. Fetch handling is unchanged. |
| Keys | `scripts/gen-vapid-keys.php` | Prints a new VAPID key pair as env lines. The output never goes in git. |
| Tests | `scripts/test_local_news_push.php`, `scripts/test_web_push_node.mjs` | 57 PHP checks (areas, parsing, ranking, quiet hours, caps, the allowlist, crypto, the store and the sender) and an independent Node crypto check. No network. |

Nothing changes in Will's layers, gating, landing pages, the CMS or `.github/workflows`. The GDELT
and NWS caches are read, never rewritten. `index.html` gains one stylesheet and one script tag, and
the Caddyfile adds the two new files to its no-cache list.

## Location and privacy

- **Opt-in on a tap only.** Nothing is fetched or sent until the visitor taps "Turn on for my area"
  or "Use my exact location" in the LOCAL NEWS panel. The browser's location prompt appears only
  after that tap; it reuses the existing MY EXACT LOCATION button in `geocoder.js`. "My area" reuses
  MY AREA, the existing city-level IP lookup, so it needs no permission prompt at all.
  *Why:* browsers penalize sites that prompt on load, and a prompt with context gets far more yeses.
- **Coarsened on the device.** `local-news.js` snaps the map location to a 0.2 degree grid (about 20 km)
  before any request. The server snaps it again, then maps it to the nearest US county centroid
  (`api/county-centroids.json`, the file the NWS layer already uses) or, outside the US, a 0.5 degree cell.
  *Why:* local news and NWS alerts are keyed on counties anyway, so finer data gains nothing and
  risks a lot.
- **Only the area key is stored.** A subscription keeps the push endpoint and its keys (needed to send),
  the area key (`c:05031`), the visitor's quiet hours, daily cap and timezone, and counters. No IP,
  user agent, email or coordinates. The browser keeps its own settings in `localStorage`.
- **Unsubscribe is real.** Turning notifications off calls `/api/push/unsubscribe` and removes the row.
  A 410 or 404 from a push service prunes the row automatically, and so do 10 failures in a row.

## Sources (free only, credited)

| Source | How | Credit shown |
| --- | --- | --- |
| Google News RSS search | `news.google.com/rss/search?q=("<town>" ST) OR ("<county>" <State>) when:1d`. The anchor town is the largest Census place within 45 km of the county centroid (`layers-data/places/index.json`), cached per county. Obituaries, horoscopes and promos are dropped. | The outlet name on every item, a "Read at <outlet>" link, and "Google News" in the panel credits. |
| NWS active alerts | Will's poller already caches `api.weather.gov/alerts/active` as `data/space-nws.json`. We match the county by FIPS centroid or by alert polygon. If that cache is more than 30 minutes old, we query `alerts/active?point=` for the county centroid. | National Weather Service (public domain). |
| GDELT | Will's `gdelt-news.php` cache, read only, items within 120 km. It never triggers a GDELT download. "Show on map" opens Will's own GDELT pin card. | The GDELT Project. |
| USGS earthquakes | `2.5_day.geojson`, one shared copy refreshed at most every 5 minutes. M2.5+ within 80 km, M3.5+ within 150 km, M4.5+ within 250 km. | USGS (public domain). |

Outside the US only GDELT and USGS apply: a Google News search needs a place name, and NWS covers only the US.

**Caching and load.** Each area's merged feed is cached for 10 minutes (`data/localnews/feed-*.json`),
with one refresh per area at a time under a lock. Each new area costs one Google request, so at most 120
new areas can be built per hour (`GSA_LN_NEW_AREAS_PER_HOUR`). Past that, an area is built from the other
sources until the next hour. The response carries `Cache-Control: public, max-age=120`.

## Ranking, dedupe and "breaking"

- **Score** = severity weight x recency (4-hour half-life) x distance (halves at about 40 km). NWS warnings
  get an extra 1.5x. *Why:* a fresh tornado warning for your county must beat a 9-hour-old feature story.
- **Dedupe**: identical ids first, then headlines with 60% or more word overlap (Jaccard, stop words removed).
  The item we keep shows "+N similar".
- **Breaking** (the only items that can be pushed):
  - NWS: an event named Warning or Emergency with severity Severe or Extreme.
  - USGS: M4.0+ within 150 km in the last 3 hours.
  - GDELT: Will's highest severity (3) within 40 km in the last 2 hours.
  - Google News: from the last 2 hours, with a breaking word in the headline (evacuation, shelter in place,
    lockdown, Amber Alert, boil notice, road closed, tornado, wildfire, fatal crash and so on).
- **List-only**: headlines that mention nuclear, atomic, Hiroshima, Nagasaki, memorial, radiation, fallout or
  similar words are never toasted or pushed; they stay in the list. *Why:* nothing nuclear or memorial is used
  as a teaser (a standing rule).

## In-app toasts

- Shown only for items this device hasn't seen before (seen ids are kept in `localStorage`).
- **Frequency setting**: Off, Breaking only (3 an hour), Normal (4 an hour, 10 minutes apart; the default), or Lots
  (12 an hour, 3 minutes apart). Breaking items skip the gap and get 2 extra per hour.
- At most 2 toasts on screen at a time. The first load after opting in shows at most 2 items from the last hour, so
  turning it on never floods the screen.
- Every toast has dismiss (x), Open (opens the panel at that item) and Mute 1 h. The panel also has Mute until tomorrow.
- Visitors who haven't opted in see one gentle invitation toast after a minute of use, once per device. It
  asks for nothing; its Open button just opens the panel.
- The toasts use `aria-live="polite"` and respect `prefers-reduced-motion`. On phones they run full width above the ticker.

## Web push

- **A second, explicit opt-in.** "Turn on notifications" in the panel calls `Notification.requestPermission()` from
  that tap. It then subscribes with the VAPID public key from `/api/push/key` and posts the subscription and area key.
  The server sends one "local alerts are on" confirmation so the visitor can see it worked.
- **Quiet hours** (default 10 pm to 7 am in the visitor's own timezone) and a **daily cap** (1, 3, 5 or 10; default 3)
  are set in the panel and stored with the subscription. One browser gets at least 30 minutes between pushes.
- **Life-safety exception**: NWS warnings with severity Extreme (for example a Tornado Warning) ignore the cap. They
  also ignore quiet hours if the visitor leaves that checkbox on (it is on by default). They still start the 30-minute gap.
- **At most one item per run per browser.** The same item is never sent twice (the last 200 ids are kept), and nothing
  older than 3 hours is sent.
- **Payload**: a title, a body (headline, outlet and distance), a tag, a timestamp and a same-origin URL. No ads, no
  outside links and no third-party images. A click focuses the app and opens the LOCAL NEWS panel at that item.
- **Urgency and TTL**: NWS Severe and Extreme alerts go out with `Urgency: high` and a 30-minute TTL. Everything
  else goes out at normal urgency with a 1-hour TTL.
- **Endpoint allowlist**: only FCM, Mozilla, Apple and Windows push hosts are accepted, so subscribe can't be used
  for SSRF. POSTs from another origin are refused.
- **Storage**: one JSON file under `data/localnews/` (on the Fly volume), behind a lock and capped at 5,000 subscriptions
  (`GS_PUSH_MAX_SUBS`). *Why:* it needs no new services or volumes on staging. Move to SQLite on the same volume before
  production scale.
- **Dry run**: with `GS_PUSH_DRY_RUN=1` (or `php poll-runner.php localpush --dry`), the scheduled sender logs what it
  would send and sends nothing. The opt-in confirmation still goes to the browser that asked for it.

## Tested (Dec 14, 2026, locally in the worktree)

- `php scripts/test_local_news_push.php`: all checks pass (no network).
- `node scripts/test_web_push_node.mjs`: Node decrypts PHP's aes128gcm payload and verifies the ES256 VAPID JWT.
- Live feed against the real sources for Jonesboro (c:05031), Los Angeles (c:06037) and London (a grid cell).
- Headless Chrome against `php -S` with `dev-router.php`:
  - The button appears, and the panel opens from `?localnews=1`.
  - "Use my exact location" fills the list (7 Jonesboro items), and a toast shows.
  - The service worker shows a push delivered through DevTools.
  - The real panel flow subscribed through FCM and showed the server's encrypted confirmation push as a notification.

## Secrets and deploy (pending: the Global Status Fly org needs a card)

Don't set secrets until billing works: `fly secrets set` triggers a deploy.

```sh
# 1. The keys were generated locally on the box and are NOT in git:
#    /workspace/franken-notes/vapid-globalstatus-stage.env (chmod 600)
#    To make new ones: php scripts/gen-vapid-keys.php
# 2. Follow /workspace/DEPLOY.lock and /workspace/franken-notes/ROLLBACK.md (record the current release first).
/home/box/.fly/bin/flyctl releases -a globalstatus-stage | head -3
# 3. Stage the secrets without a deploy, then deploy once (GS_PUSH_DRY_RUN='1' is already in fly.frankenphp.toml):
/home/box/.fly/bin/flyctl secrets import --stage -a globalstatus-stage < /workspace/franken-notes/vapid-globalstatus-stage.env
/home/box/.fly/bin/flyctl deploy -c fly.frankenphp.toml -a globalstatus-stage --ha=false --local-only
# 4. Smoke test
curl -s https://globalstatus-stage.fly.dev/api/push/key
curl -s "https://globalstatus-stage.fly.dev/api/local-news?lat=35.8&lon=-90.6" | head -c 400
# 5. Once Lee is happy with the dry-run logs (poll-status.json "localpush"), go live:
#    set GS_PUSH_DRY_RUN = '0' in fly.frankenphp.toml, commit, and redeploy with the same command.
```

Rollback: redeploy the release recorded in ROLLBACK.md. The feature does nothing without the VAPID secrets:
the push UI says notifications are not switched on yet, and toasts still work.

## Decisions for Lee

1. **Google News RSS terms.** It is free and needs no key, but Google's terms describe it as for personal,
   non-commercial use. It is also the richest local source we have. Either keep it (common practice, and it links
   back to outlets) or swap in local outlet RSS feeds that we list by hand for each market.
2. **Outbound links.** Will's GDELT cards have no outside links. LOCAL NEWS shows "Read at <outlet>" links in the panel
   (never in toasts or notifications). Keep them, or drop them to match Will's cards?
3. **Life-safety override.** Extreme NWS warnings break quiet hours by default (the visitor can untick it). Keep that default on?
4. **Defaults**: toasts on Normal (4 an hour), a push cap of 3 a day, and quiet hours of 10 pm to 7 am. Adjust any of these?
5. **Dry run on the first deploy**: the recommendation is `GS_PUSH_DRY_RUN=1` for a day, then 0.
6. **VAPID subject**: currently `mailto:alerts@globalstatus.app`. Push services may use it to contact us, so it should be a real inbox.
7. **Scale**: the JSON store is fine for staging. Move to SQLite before production or before more than a few thousand subscribers.

## Later (not built)

SMS, email digests and other channels belong to the engagement playbook, not this branch. Email stays on
Resend in dry run (`GS_RESEND_DRY_RUN=1`). Notifications never carry ads.
