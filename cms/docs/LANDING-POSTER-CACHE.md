# Landing hero: baked views, lazy live globe

The product landings (`/l/global-status`, `/l/nuclear`, `/l/live-map`) never wait on
Cesium. Every chip is a **beat** (`Landing::tour()`), and every beat is baked ahead of
time into a poster and a short loop.

## How the hero decides

1. The first poster is in the HTML (preloaded as AVIF, WebP fallback, a 24 px blurred
   placeholder behind it). With JavaScript off, that is the hero.
2. `js/hero.js` (`GsHeroPlan`) picks a plan from the browser:

| Condition | Loop plays | Live globe starts | `data-gs-hero-reason` |
|---|---|---|---|
| no WebGL | no | no | `no-webgl` |
| software WebGL (SwiftShader) | yes | no | `software-gl` |
| `Save-Data` | no | no | `save-data` |
| 2g/3g | no | no | `slow-network` |
| `prefers-reduced-motion` | no | no | `reduced-motion` |
| under 4 GB or under 4 cores | yes | no | `low-end` |
| phone width (40rem) | no | yes | |
| anything else | yes (wide) | yes | |

3. The live globe starts only when the hero is on screen (`IntersectionObserver`) and the
   browser is idle (`requestIdleCallback`). It is an iframe created by JS, hidden.
4. The app embed (`gs-cms-embed.js`) posts `gs-preview:tiles {loaded:true}` after Cesium
   reports no queued tiles on three checks in a row. Only then does the hero cross-fade.
5. Any of these keeps (or returns to) the baked view and removes the iframe:
   `gs-preview:lost` (GL context lost), 24 tile errors, `gs-preview:error`, no
   `tiles` message within 8 s, an iframe error.
6. The hero pauses the globe's render loop (`gs-preview:render {on:false}`) when it is
   scrolled off screen or the tab is hidden.
7. Chips: live globe, the beat is posted as `gs-preview:focus`. Baked, the beat's poster
   (and loop) is swapped in. Reduced motion stops the auto tour; chips still work.

QA: `?gs-hero=poster|loop|live` forces a state. `window.GsHero.state()` and
`data-gs-hero` / `data-gs-hero-reason` on `.gs-landing__hero` show what happened.

## Nuke Me

Nuke Me first shows a **schematic** ring preview: the published *Damage zones* (order,
colour, name), evenly spaced, "not to scale". No radii or formulas leave the app. On the
live globe the embed draws it at the view centre; on the baked view `hero.js` draws an SVG.
"Drop it on me" wakes the live globe (it needs WebGL; without it the schematic stays).

## Regenerate the baked views

Run after changing any beat in `src/Landing.php` (the manifest keeps a key per beat and
`tests/marketing/marketing-test.php` fails while it is stale):

    cd cms
    (cd tests/admin-theme && npm ci)        # Playwright, once
    node scripts/bake-landing-views.mjs                      # all landings
    node scripts/bake-landing-views.mjs --only nuclear       # one landing

It renders the staging app's own embed (`--app URL` to change) in headless Chrome
(software GL is fine, it takes about 5 minutes per beat), and writes
`web/modules/custom/gs_marketing/assets/landing/`: wide 1600x900 and square 800x800
posters (WebP and AVIF), a 24 px placeholder, an 854x480 loop (WebM VP9 and MP4 H.264, 3 s
sway) and `manifest.json`. Needs Chrome, ffmpeg, python3 with Pillow (WebP and AVIF) and php.
Commit the files; the Docker image carries them as module assets.

## Tile pre-cache: not done, and why

A service worker only controls pages inside its scope and there is one registration per
scope. The embedded globe is the app root (`/?embed=1`) on the app's domain, and Will's
`sw.js` already owns scope `/`. A second worker with a narrower scope cannot control `/`,
and a worker on the CMS domain cannot see the iframe's cross-origin tile requests. So no
tile pre-cache was added; `sw.js` is not edited. What covers repeat visits instead: baked
posters and loops (immutable, versioned by `manifest.json` `version`), HTTP caching of
GIBS/OSM tiles by the browser, and `splash=classic` on the embed URL (no splash MP4s).
If the embed ever moves to its own path (for example `/embed/`), a worker scoped to it
could pre-cache GIBS, OSM, OpenTopo and PMTiles tiles; revisit then.
