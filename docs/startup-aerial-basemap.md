# Startup base map: Aerial photo (satellite)

Lee Quessenberry, Dec 26, 2026: switch the default startup map back to Aerial photo
(satellite) on all 9 sites, desktop and mobile.

## Why

`globalstatus/cesium.js` started the globe on Street map (`startupMap = "streets"`).
On a normal visit the welcome intro then switched the base map to Aerial photo
(`welcome.js`, `INTRO.basemap = "satellite"`), so most visitors never saw streets.
Links that skip the welcome panel (`welcome=0`, used by news/wiki deep links and by
the landing layer buttons) skipped that switch and opened on Street map. Lee
reported this as "opens on wrong earth layer" when entering through the landing.

The seven satellite sites are built by `sites/build.py` as copies of
`globalstatus/`, so they inherited Street map even though `site-base/` and
`noglobe/` already start on Aerial photo.

## Change

- `globalstatus/cesium.js`: `startupMap` is `"satellite"`; the high-graphics
  fallback `basemapBeforeHigh = state.basemap || "satellite"`.
- `globalstatus/index.html`: `selected` moves from Street map to Aerial photo; the
  `cesium.js` cache string is bumped so browsers fetch the new file.
- `site-base/cesium.js` and `noglobe/cesium.js`: same high-graphics fallback.
  Their startup map was already Aerial photo.

No layers, splash behavior, or welcome behavior change. This branch starts from
`feat/globalstatus-prod` (3b598e9a) and is not merged there, because that branch
auto-deploys.
