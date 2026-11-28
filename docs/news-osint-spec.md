# NEWS & OSINT category — build spec

This is a **bot-ready build spec**. It is the only file in the spec PR. Do not change the live site until a later **build** PR implements this and has been previewed. Do not merge this PR until that build is done.

Researched Sat Nov 28, 2026 (t344u). World Monitor (worldmonitor.app, open source [koala73/worldmonitor](https://github.com/koala73/worldmonitor), **AGPL-3.0**) markets “964 news and OSINT feeds.” Global Status has no equivalent category today. That is the biggest gap.

**Do not fork, paste, or reuse World Monitor code, catalogs, or AI-brief pipelines.** Build an independent, keyless, on-style feature, the same way Live Cams was built in PR #220.

## 1. Goal

Give Global Status a **NEWS & OSINT** category in our own style:

- A curated set of **120–200 official, first-party, keyless RSS/Atom feeds** (wires, governments, UN and agencies, a short regional set) shown in a **scrollable headlines panel**, switched by region and topic layers.
- **GDELT Events 2.0** from the last **24 hours**, as **geolocated pins** on the globe, **clustered like Live Cams**.
- Cards credit the outlet by name. **No outbound links, no URL text, no full-text republishing.**
- **No API keys** of any kind, no X, no Telegram, no ACLED, no Google News RSS wrappers, no AGPL World Monitor code.

This will not match World Monitor’s breadth (no Telegram/X, no Google News desks, no AI briefs). It will fill the gap in a way that fits Global Status.

Time: a useful first version is about **one day of focused work (~6–10 hours)**. A fuller version is **2–4 more days**. See §11.

## 2. Category tile and layers

Add a **NEWS & OSINT** category to the welcome picker and the sidebar, same pattern as LIVE CAMS (PR #220).

- Category id: `newsosint` (or `news-osint`). Group id: `group-news-osint`.
- Title: **NEWS & OSINT**.
- Subtitle example: `Official headlines and global events from the last 24 hours`.
- Icon: slate, like the other category icons. It turns **`#12b76a` only when any layer in this category is on**. No other green.
- Say **“Global”**, never **“World”**, in labels, copy, comments, and user-visible text.
- Layer switches are **uniform full-width layer boxes** (same as existing `.layer-group .layer { width: 100%; }` in `cesium.css`).

### Layer list (use these exact names)

| key | Label on the box | Role |
|-----|------------------|------|
| `headlines` | GLOBAL HEADLINES | Wires and flagship agency RSS. Panel only (no fake pins). |
| `americas` | AMERICAS | Official first-party RSS for the Americas. Panel only. |
| `europe` | EUROPE | Official first-party RSS for Europe. Panel only. |
| `meafrica` | MIDDLE EAST & AFRICA | Official first-party RSS for the Middle East and Africa. Panel only. |
| `asiapacific` | ASIA & PACIFIC | Official first-party RSS for Asia and the Pacific. Panel only. |
| `conflict` | CONFLICT & SECURITY | Defense, crisis, and security RSS. Panel only. |
| `disasters` | DISASTERS & HEALTH | Health and disaster-agency RSS. Complements, does not replace, existing GDACS / USGS / HealthMap layers. Panel only. |
| `cyber` | CYBER | Official cyber / infrastructure-security RSS (CISA and peers). Panel only. |
| `gdelt` | GDELT EVENTS | Geolocated GDELT Events 2.0 pins from the last 24 hours, clustered like Live Cams. Opening a pin uses the standard card. |

A headlines layer may also contribute items to GLOBAL HEADLINES when that is the right desk (a BBC World item can appear in GLOBAL HEADLINES; a BBC Africa item belongs in MIDDLE EAST & AFRICA). Deduping the same story across layers is Phase 2. Phase 1 may show a story in more than one layer if it is tagged for both.

**Headlines with no coordinates stay in the panel.** Do not invent pins at (0,0) or at country centroids in Phase 1.

## 3. Headlines panel

When any RSS layer is on, show a **scrollable headlines panel** in the rail (or the standard selected-card stack — one consistent place, matching existing UI chrome).

- The panel lists the **active RSS layer(s)** (or a merged “latest” list if several RSS layers are on). Newest first.
- Each row is tappable and opens the **standard card** (§4).
- Show a count on the layer box and on the category group, same as Live Cams.
- Empty, loading, and error states: plain text, no links. If a source fails, keep last-good items and say the source is stale.
- Mobile and desktop. The panel must scroll inside the rail; it must not overflow the viewport or cover the globe unusably.
- No green except the active category icon.

## 4. Card format

Use the same card chrome as Live Cams: a scrollable selected card, **× close**.

Show, in this order:

1. **Headline**
2. **Snippet** — 2–3 lines, taken from the RSS/Atom description or title only, truncated, tags stripped
3. **Source name** as plain text (e.g. `BBC News`, `UN News`, `CISA`)
4. **Time** — relative or a short local/UTC time (e.g. `12 min ago` or `14:24 UTC`)

Rules:

- **No outbound links.** No `<a href>`, no “open article” control, no “read more” URL.
- **No URL, `www`, `http`, `https`, or `tel` text** in the headline, snippet, source, or anywhere on the card. Strip them in the sanitizer, same idea as `gsa_lc_txt` in `live-cams.php`.
- Do not show raw GDELT field dumps. For a GDELT pin, write a short human line (event type + place + source name `GDELT` + time).
- Do not present Global Status as the publisher of the story.
- Credit GDELT and RSS policy in `docs/DATA-SOURCES.md`, not as a clickable URL on the card.

## 5. GDELT 24h pins (cluster like Live Cams)

- Source: GDELT Events 2.0 15-minute export, keyless, at `data.gdeltproject.org/gdeltv2/…export.CSV.zip` (documented in the t344u notes). Cover the **last 24 hours**.
- Fetch and merge on the server. Cache ~15 minutes. **Do not let the browser download the CSV zips.**
- DOC 2.0 article search is also keyless but was **rate-limited (HTTP 429)** in the Nov 28 probe. Do not depend on it for Phase 1.
- Filter so the globe is not a firehose, for example:
  - Require valid `ActionGeo` latitude/longitude
  - Keep protest / conflict / threat-style CAMEO roots (e.g. 13 threaten, 14 protest, 17 coerce, 18 assault, 19 fight — tune in QA)
  - Minimum mention count (start around 10; tune so typical load is readable)
  - Cap the layer (suggested Phase 1 cap: on the order of 500–2,000 points after filters)
- **Cluster when zoomed out**, same pattern as Live Cams (`globalstatus/live-cams.js`): grid clustering, about `CLUSTER_PX = 64`, tap a cluster to zoom in, tap a pin to open the card.
- Lazy-load the layer when its switch is first turned on.
- Complementary only: do not duplicate the existing GLOBAL DISASTERS, earthquake, volcano, or HealthMap layers.

GDELT terms: any use, including commercial, with credit to the GDELT Project (in DATA-SOURCES.md, not as a card link).

## 6. Server design

Mirror Live Cams (`globalstatus/live-cams.php`, wired in `globalstatus/router.php`). No cron is required: a request after TTL refreshes the cache, with a lock and last-good fallback, exactly like `gsa_lc_source_list`.

### Routes

Use the Live Cams naming style:

- `GET /api/news-osint/<layer>` — sanitized list for one layer (`headlines`, `americas`, …, `gdelt`)
- Optional: `GET /api/news-osint/digest` if a merged panel is cleaner than N layer calls

JSON items (RSS): `id`, `headline`, `snippet`, `source` (plain name), `published` (ISO time), optional `layer` / `feed` key. **Never include article URLs, feed URLs, or raw XML.**

JSON items (GDELT): `id`, `headline` or short event line, `snippet`, `source` (`GDELT`), `published`, `lat`, `lon`. No URLs.

### Fetch, cache, safety

- PHP fetchers only. Allowlisted **HTTPS** hosts (GDELT’s HTTP export host may be the documented exception; pin it on the allowlist and do not generalize).
- **No client-supplied URLs.** Never accept a feed URL, article URL, or host from the client. Layer and source keys are the only client inputs, and they must match a server enum.
- TTL about **15 minutes** (900 seconds) per feed or digest. Lock file + last-good cache on failure. If a refresh failed in the last few minutes, serve the old copy.
- Per-network **rate limits** (same idea as `gsa_lc_rate`): list/digest buckets and a site-wide cap; `429` + `Retry-After` when exceeded.
- User-Agent like `GlobalStatusApp/1.0 (globalstatus.app; news osint cache)`.
- Snapshot **RSS/Atom XML only**, from the allowlist. Do not proxy or scrape article HTML. Do not fetch or cache full article text.
- Strip tags, URLs, and control characters from every text field before it is cached or returned.
- Write caches under `data/news-osint-<source>.json` (or one digest file plus a GDELT file). **`data/` is denied by `.htaccess`, is never committed, and is never uploaded.** Same rule as `data/livecams-<source>.json` and `data/outages-cache.json`.
- `.htaccess` must forbid direct web access to `news-osint.php`, same as `live-cams.php`.

## 7. Source list starter (120–200 official keyless RSS)

Phase 1 target: **about 120–200 first-party RSS/Atom feeds**, not 1,000, and not World Monitor’s catalog.

The t344u notes (Sat Nov 28, 2026) confirmed that these outlets publish **first-party RSS/Atom** (they appear as first-party rows in World Monitor’s public catalog — use that only as a research clue, **never copy the catalog file or AGPL code**). **Re-verify each URL at build time** with a keyless GET/HEAD, `200`, RSS or Atom, official host, no registration. Drop any feed that needs a key, redirects through `news.google.com`, or fails.

### Named in the research notes (start here)

**GLOBAL HEADLINES**

- BBC World
- Reuters — **only if a stable first-party Reuters RSS is still public**; do not use a Google News `site:reuters.com` wrapper
- AP — only if an official first-party feed is available without a key
- The Guardian
- The New York Times (official RSS only)
- UN News

**AMERICAS**

- White House (official feed)
- U.S. Department of State, where an official RSS exists
- Reuters / AP / BBC Americas or U.S. desks if first-party
- National public broadcasters in the Americas that publish official RSS (add only after URL verification)

**EUROPE**

- BBC (Europe / official regional desks)
- The Guardian
- Official national broadcasters that publish first-party RSS (add after verification)

**MIDDLE EAST & AFRICA**

- BBC official Middle East and Africa desks, if first-party
- UN News regional desks, if first-party
- Official national / agency RSS in the region after verification

**ASIA & PACIFIC**

- BBC official Asia / Pacific desks, if first-party
- UN News regional desks, if first-party
- Official national broadcasters after verification

**CONFLICT & SECURITY**

- Pentagon / U.S. Department of Defense at **war.gov** (official RSS, as named in the notes)
- International Crisis Group
- IAEA
- Defense News (first-party RSS only)
- CSIS, Foreign Affairs — first-party RSS only, if the URL is official and keyless

The notes also recorded first-party “intel” RSS for Bellingcat, Oryx, The War Zone, and Krebs. Those are not government/UN wires. **Leave them out of Phase 1** unless Will later asks; prefer official agencies and major first-party newsrooms first.

**DISASTERS & HEALTH**

- WHO
- FEMA (official RSS only)
- UN / relief-agency first-party RSS after verification
- **ReliefWeb** reports/disasters: historically a public API with an app name; a probe on Nov 28 was **not a clean 200**. Confirm at build time. If it is not keyless and clean, skip it. Do not duplicate existing GDACS / USGS / HealthMap globe layers.

**CYBER**

- CISA (named in the notes as first-party RSS)
- Other official national cyber-center feeds after verification (still no keys)

**GDELT EVENTS**

- GDELT Events 2.0 15-minute export: `data.gdeltproject.org/gdeltv2/…export.CSV.zip`
- Not RSS. Not a Google News wrapper.

Fill the 120–200 count with **more official first-party RSS from the same classes** (national broadcasters, foreign ministries, UN agencies, official CDC/health and disaster agencies, official defense/cyber centers). Regional coverage will be thinner than World Monitor’s without Google News wrappers and without Telegram. That is expected.

Before adding a feed, all of these must be true:

- Official first-party RSS or Atom on the publisher’s own host
- Keyless, no registration, no token in the URL
- Not a `news.google.com/rss/search` (or similar) wrapper
- HTTP 200 at build time
- Host added to the server allowlist

## 8. Exclusions (hard)

- **No API keys** of any kind, including “published” public keys and 511-style keys
- **No X / Twitter** and **no Telegram** (official APIs and bot tokens are keys)
- **No ACLED** (typically needs a key; already noted in `docs/DATA-SOURCES.md`)
- **No Google News RSS wrappers** as a core or filler source
- **No AGPL code, catalogs, or pipelines from World Monitor** (`koala73/worldmonitor`)
- **No full-text republishing** and no scraping article HTML
- **No outbound links or URL text** on cards or in the panel
- **No cron job** required to refresh (on-demand cache like Live Cams)
- **Never commit** `data/` caches, `data/outages-cache.json`, `tccl`, or screenshots
- Do not print secrets

## 9. UI rules

- Dark slate palette, consistent with the rest of the app
- **No green except** the active NEWS & OSINT category icon at **`#12b76a`**
- **“Global” never “World”** in UI copy (hence **GLOBAL HEADLINES**, not “World Headlines”)
- Uniform **full-width** layer boxes
- Desktop and mobile
- Cards and panel use existing typography and spacing; do not introduce a new visual language
- Welcome picker tile matches other categories (LIVE CAMS is the template)

## 10. File locations (follow Live Cams, PR #220)

PR #220 added LIVE CAMS as a category, a PHP cache, JS clustering/cards, and a CSS file, then wired them through the router, welcome picker, sidebar, and Cesium hooks. Follow that layout. Typical Live Cams files:

| Live Cams (PR #220) | NEWS & OSINT (this feature) |
|---------------------|-------------------------------|
| `globalstatus/live-cams.php` | `globalstatus/news-osint.php` — fetchers, allowlist, 15-min cache, rate limits, routes |
| `globalstatus/live-cams.js` | `globalstatus/news-osint.js` — layers, lazy load, GDELT clustering, panel, cards, `pickerHtml()` |
| `globalstatus/live-cams.css` | `globalstatus/news-osint.css` — panel and card styles, no extra green |
| `globalstatus/router.php` (`require` + `/api/live-cams/…`) | `require` `news-osint.php`; dispatch `/api/news-osint/…` |
| `globalstatus/.htaccess` (block `live-cams.php`) | Also block `news-osint.php` |
| `globalstatus/welcome.js` (`LIVE CAMS` tile, `livecams: true`) | `NEWS & OSINT` tile, same picker hook |
| `globalstatus/index.html` (CSS/JS `?v=` cache-busters, `#group-livecams`) | Link the new CSS/JS with a new `?v=`; add `#group-news-osint` with full-width layer boxes (JS may fill them, as Live Cams does) |
| `globalstatus/cesium.js` (pick / open / icon-on) | Hook pick, open, and “icon green when any layer is on” the same way |
| `docs/DATA-SOURCES.md` | New NEWS & OSINT section: GDELT credit, RSS policy, no card links |
| `data/livecams-<source>.json` (never committed) | `data/news-osint-*.json` (never committed) |

Bump cache-busters on the new CSS/JS and on `welcome.js` / `cesium.js` / `index.html` references you change.

Do not add World Monitor files, their `news-catalog.json`, or vendored AGPL code.

## 11. Phased plan

### Phase 1 — quick, useful, on-brand (~6–10 hours, about one day)

- Curate and verify ~120–200 official keyless RSS feeds (§7)
- PHP cached digest + allowlist + rate limits + last-good cache
- NEWS & OSINT category tile, the nine layer boxes, scrollable headlines panel
- GDELT last-24h filtered pins, clustered like Live Cams
- Standard cards as specified (no links)
- `docs/DATA-SOURCES.md` update, cache-busters
- Desktop and mobile QA against §12

This is the “100–200 feeds in a panel plus GDELT pins” version. Preview it before anything goes live.

### Phase 2 — fuller (about 2–4 more days)

- More first-party regional RSS (still no Google News wrappers, no keys)
- Tighter GDELT filters, optional high-confidence headline-to-event correlation; country-level pins only if clearly labelled as country-level
- Story dedupe so the panel does not flood
- A short live ticker in the existing bottom status strip, only if it stays on-style
- Cross-mentions in credit text to layers we already have (quakes, GDACS, HealthMap, CFR conflict tracker) — still no article URLs

### Not in either phase unless Will later asks and accepts the tradeoff

Telegram, X, ACLED, World Monitor’s AI brief pipeline, outbound article links, or any API key.

## 12. Acceptance criteria

- [ ] NEWS & OSINT appears in the welcome picker and the sidebar
- [ ] All nine layer names in §2 are present as uniform full-width boxes
- [ ] Category icon is slate, and `#12b76a` only when a layer in this category is on
- [ ] UI copy says “Global”, never “World”
- [ ] At least ~120 verified official keyless RSS feeds are in the allowlisted digest (Phase 1 target 120–200)
- [ ] Headlines panel scrolls, shows headline / snippet / source / time, and opens the standard card
- [ ] Cards have × close, scroll if needed, **no links, no URL/`www`/`http`/`tel` text**
- [ ] GDELT EVENTS shows last-24h filtered pins, clustered when zoomed out; cluster tap zooms, pin tap opens a card
- [ ] RSS items without coordinates are not placed on the globe
- [ ] Server cache TTL is ~15 minutes, with lock and last-good fallback; no cron required
- [ ] Hosts are allowlisted; client-supplied URLs are rejected
- [ ] Rate limits return 429 when exceeded
- [ ] No keys, no X, no Telegram, no ACLED, no Google News wrappers, no World Monitor AGPL code
- [ ] No full article text on the card or in the cache
- [ ] `data/` caches and `data/outages-cache.json` are not committed
- [ ] Cache-busters bumped; desktop and mobile QA recorded
- [ ] Existing layers (including Live Cams and GLOBAL DISASTERS) still work

## 13. QA checklist

Local (headless Chromium, desktop and a mobile viewport), then a preview before production:

- [ ] Default load: no NEWS & OSINT layer on; icon stays slate; globe unchanged
- [ ] Turn on GLOBAL HEADLINES: panel fills with official headlines; times and source names look right; no URLs
- [ ] Switch AMERICAS, EUROPE, MIDDLE EAST & AFRICA, ASIA & PACIFIC, CONFLICT & SECURITY, DISASTERS & HEALTH, CYBER: each box is full width; counts update; panel follows the layer
- [ ] Open several cards: snippet is 2–3 lines; × closes; scroll works; no anchors or URL text (search the DOM for `href`, `http`, `www`, `tel:`)
- [ ] Turn on GDELT EVENTS: pins appear, clusters form when zoomed out, cluster zooms in, pin opens a card credited to GDELT
- [ ] Fail a feed or GDELT on purpose (blocked route): last-good or a plain error, site does not stick, no thrown URLs
- [ ] Hammer `/api/news-osint/…`: 429 after the limit
- [ ] `?` or a crafted `url=` / `feed=` query cannot make the server fetch an arbitrary host
- [ ] Reduced-motion and mobile layout: panel and cards usable; no overflow that blocks the globe
- [ ] “World” does not appear in new UI strings (search the added files)
- [ ] No green except the active category icon
- [ ] Live Cams and other categories still toggle, cluster, and open cards as before

## 14. How to ship

1. Implement on a feature branch off `feat/globalstatus-prod` (this spec may already live on `feat/news-osint` — continue there or branch from updated prod).
2. Keep commits limited to the feature; never commit `data/` cache, `tccl`, or screenshots.
3. Open a **build** PR, author Will Casey `<212274135+willlccasey@users.noreply.github.com>`, repo `lquessenberry/downtime-checker`.
4. Preview first. **Do not merge until the build is previewed and approved.** Merging `feat/globalstatus-prod` deploys production via FTP; do not FTP by hand.
5. This spec PR stays draft and unmerged until the build is ready; then the spec and build can land together or in sequence as Will decides.
