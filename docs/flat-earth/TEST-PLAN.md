# Flat Earth view: test plan and checklist

Branch `feat/flat-earth-m2` (PR #617). Live for every visitor from Dec 14 2026: the FLAT button
shows in the VIEW panel, and the Flat Earth code (about 250 KB) loads only when FLAT is pressed.

## 0. What is being tested

| Part | Files | Owner |
| --- | --- | --- |
| Projection, camera clamp, rim pick guard, heading lock, graticule and ice-wall chrome | `globalstatus/flat-earth.js` | basemap build (SuperGrok), source of truth |
| Basemap tile disc (Web Mercator tiles warped onto the disc, Blue Marble overview, polar caps) | `globalstatus/flat-earth-tiles.js` (+ marked "Global Status integration (Dec 14)" patches: opaque pass, local overview, painted north cap) | basemap build |
| Blue Marble overview (CC0, 2048 px webp, about 240 KB) | `globalstatus/assets/flat-earth/blue-marble-2048.webp` | basemap build |
| Always-loaded boot: FLAT button, lazy loader, kill switch, host projection | `globalstatus/flat-earth-boot.js` | Global Status |
| Pure projection twin for tests and geometry | `globalstatus/flat-earth-proj.js` | Global Status |
| Geometry: geodesic rings, densify, South-Pole split, rim clip, triangulation subdivision | `globalstatus/flat-earth-geom.js` | Global Status |
| App integration: entity and raw-primitive shapes on the disc, DAY / NIGHT shade, image overlays, heading icons, pick guards, basemap hook | `globalstatus/flat-earth-mode.js`, `flat-earth.css`, `index.html`, `cesium.js` (2 lines) | Global Status |
| Unit tests | `scripts/flat-earth/test_flat_earth.js` | Global Status |

Contract (final, Dec 14 2026): spherical aeqd, R = 6378137 m, `x = R*c*sin(lon)`, `y = -R*c*cos(lon)`,
`c = pi/2 - lat`, rim `x^2 + y^2 <= (pi*R)^2`, North Pole at the centre, Prime Meridian straight
down, North America upper-left, no rotation, mode name `flat`.

## 1. How to turn it on and off

- FLAT is a normal VIEW button for everyone. Nothing Flat Earth loads until it is pressed
  (flat-earth-boot.js loads flat-earth.js, flat-earth-tiles.js, flat-earth-proj.js, flat-earth-geom.js, flat-earth-mode.js in order).
- Kill switch: open `/?flat=0` (remembered in localStorage `gsFlatEarthOff`): no button, nothing loads. `/?flat=1` clears it.
- Plain disc instead of the tile basemap: add `&flattiles=0`.
- Console helpers: `GsaFlatEarth.stats()`, `GsaFlatEarth.enter()`, `GsaFlatEarth.exit("3d")`,
  `GsaFlatEarth.setBasemap("satellite")`, `GsaFlatEarth.lonLatAt({x, y})`, `FlatEarth.frameDisc(GsaFlatEarth.viewer())`.

## 2. Automated checks (run on every change)

- [ ] `node scripts/flat-earth/test_flat_earth.js`: 15 tests, including PROJ 9 reference cities,
      round trip, pole and rim, -0 handling, ring and polygon South-Pole handling, antimeridian
      split, densify, triangle subdivision, heading rotation, and an exact match against
      `FlatEarthProjection` (flat-earth.js) and `FlatEarthTiles.projectForward`.
- [ ] Repo CI "Web, PHP and Python checks": `node --check` on every `globalstatus/*.js`, PHP lint,
      Python unit tests (`scripts/layers/test_flat_layers.py` pins the `cesium.js?v=` string), guardrails.
- [ ] "Rust fmt, clippy, test" and "WebAssembly build and size budget" stay green (no Rust changes).
- [ ] Playwright smoke at 1440x900 and 390x844 (script kept outside the repo, shots kept outside the repo).

## 3. Before FLAT is pressed: nothing changes

- [ ] Only `flat-earth-boot.js` loads; `window.FlatEarth`, `FlatEarthTiles`, `GsaFlatEarth` undefined.
- [ ] VIEW panel shows 3D / 2.5D / 2D / FLAT; no badge.
- [ ] 3D, 2.5D (Columbus View, tilted) and 2D behave exactly as before; the Viewer's projection is a plain
      `GeographicProjection` (same as Cesium's default) that FLAT upgrades in place when it loads.
- [ ] Startup intro orbit, welcome picker, layer toggles, cards and search unchanged.

## 4. Mode switching

- [ ] FLAT button sits after 2D; "FLAT EARTH · AZIMUTHAL EQUIDISTANT" badge appears only in flat.
- [ ] 3D -> FLAT: whole disc framed, North Pole centred, Prime Meridian straight down, North America upper-left.
- [ ] 2.5D -> FLAT and 2D -> FLAT land on the same framed disc (2D passes through an instant 3D).
- [ ] Every exit passes through 3D over the spot that was in the middle (near the pole, 2.5D opens over North America).
- [ ] FLAT -> 3D, FLAT -> 2.5D, FLAT -> 2D each end in the stock mode with the stock look; markers back at
      their normal places, globe imagery back, no leftover disc shapes, `GsaFlatEarth.stats().shapesTracked === 0`.
- [ ] Pressing FLAT during the welcome intro orbit stops the orbit (camera is not dragged back to the city).
- [ ] Rapid toggling (FLAT, 3D, FLAT, 2D) gives no console errors.

## 5. Camera and picking (item C)

- [ ] Pan cannot move the view centre past the 90S rim (`hypot(camera.position.x, y) <= pi*R`).
- [ ] Zoom out stops at about the whole disc plus a margin (frustum width <= 2.5 x rim radius x max(1, aspect)).
- [ ] Zoom in reaches street level on the tile basemap.
- [ ] Touch: one-finger pan and two-finger pinch work on a phone; no twist, no tilt; heading stays 0.
- [ ] A click outside the rim returns nothing (no card, `scene.pick` undefined, `pickEllipsoid` undefined).
- [ ] A click on a pin, ship, aircraft or shape opens the same card as in 3D.
- [ ] `camera.computeViewRectangle()` reports true lon/lat bounds (all longitudes when the pole is in view),
      so bbox-driven layers (aircraft, ships) still fetch the right area.
- [ ] Search / fly-to a place in flat mode lands on that place on the disc.

## 6. Basemap tile disc (flat-earth-tiles.js)

- [ ] Default basemap follows the MAP select when it is one of satellite / streets / night / osm / sentinel / marble; otherwise streets.
- [ ] Changing MAP while flat swaps the tiles (`FlatEarthTiles.setBasemap`), no holes during the swap (ancestor or overview shows).
- [ ] Blue Marble overview fills the disc before tiles arrive.
- [ ] North cap above 85.05N and the Antarctica rim fill look complete (the cap is painted from the basemap's edge colours, no dark spot).
- [ ] No more than 12 tile requests in flight; LRU stays under 384 images (watch memory on a phone for 5 minutes of panning).
- [ ] Leaving flat requests no more tiles and draws no tile meshes.
- [ ] Credits: Esri credit shown for Esri tiles; Blue Marble (NASA, public domain / CC0) noted.
- [ ] `&flattiles=0` gives the plain dark disc with graticule and ice wall.
- [ ] Basemap draws under every overlay (integration change: tile commands in the opaque pass; re-apply on each new drop).

## 7. Overlays on the disc (items A and B)

Points (Cesium projects them through FlatEarthProjection):
- [ ] Pins at known cities sit on the right spot (Chicago, London, Tokyo, Sydney, Sao Paulo, Cape Town, McMurdo).
- [ ] Labels and pins draw above the basemap (depth test off while flat, restored after).
- [ ] Aircraft icons point along their track: north-bound at lon 0 points up, at 90E points left, at 180 points down.
- [ ] Ships, mesh nodes, SDR pins, community feed pins, news pins, crime pins, piracy pins (9,182) all place correctly.
- [ ] No clustering anywhere (single dots only).

Shapes (redrawn on the disc by flat-earth-mode.js):
- [ ] Nuke simulator rings, earthquake rings and rupture lines, disease spread rings, dam-break rings, hurricane cones,
      wildfire / flood / volcano / tornado / asteroid footprints: correct place and size, animated rings follow the
      simulation (rebuilt about 4 times a second while flat).
- [ ] Simulator numbers (casualties, radii, readouts) identical to 3D for the same inputs; only drawing changes.
- [ ] A ring that contains the South Pole fills from the ring out to the rim.
- [ ] Great-circle flight and satellite tracks curve correctly and split cleanly over the South Pole.
- [ ] Crime state and country polygons (US Crime Index, Violent, Property, Motor Vehicle Theft, Global Homicide,
      Global Organized Crime) fill the right shapes with their colours.
- [ ] Outlines show where the layer asked for them.
- [ ] Corridors and walls draw as flat ribbons; models, boxes, cylinders, ellipsoids and planes draw as a dot.
- [ ] Raw Primitives added after FLAT loaded (ALPR cones, sim fills, GroundPolylines) are mirrored on the disc;
      power lines built before are re-read from their JSON and drawn with the same classes.
- [ ] Still hidden in flat, back after: entity path trails, 3D tilesets (buildings), other raw Primitives built before
      FLAT first loaded, tiled imagery overlays (radar, WMS).

## 8. Layers that need a follow-up

- [ ] DAY / NIGHT (and SKY) shade the night side of the disc from the real sun position, with a sun dot; refreshed each minute.
- [ ] Single-image overlays (flood, storm surge, dam-break water) draw as a textured patch over their rectangle.
- [ ] Other layers' PolylineCollections: segments over 150 km follow great circles while flat, restored after.
- [ ] Dash, glow, arrow and outline line materials keep their look; other materials fall back to a solid colour.

## 9. Devices and screens

- [ ] 32-inch 16:9 desktop (Will): whole disc fits with margin, crisp graticule labels.
- [ ] Laptop 1440x900.
- [ ] Phone 390x844 portrait and landscape; badge clear of the bottom controls.
- [ ] Safari iOS and Chrome Android: pinch, pan, tap a pin, switch modes.
- [ ] Reduced-motion users: no animated morphs added.

## 10. Before go-live (only when Will says go)

- [ ] SuperGrok's final `flat-earth.js` and `flat-earth-tiles.js` merged in with headers kept; contract test green.
- [ ] Integration change to the tile pass re-applied or adopted upstream.
- [ ] Licence check of every adapted piece (Apache-2.0 Cesium PR 13471 and flat-cesium, Apache-2.0 WebWorldWind,
      MIT raster-reproject constant, CC0 Blue Marble); no GPL or unlicensed code.
- [x] FLAT is a visible button, lazy-loaded, with `?flat=0` as the kill switch.
- [ ] Bump `sw.js` CACHE and every changed `?v=` to a new unused string.
- [ ] CI green on the three required checks, then the normal merge, deploy watch and live verification.

## Pins across view switches (Dec 14, 2026)

- 2D, 2.5D and FLAT: every pin, label and point that was clamped to the ground is drawn with
  heightReference NONE (cesium.js keepPinsOnMap, flat-earth-mode.js noClamp) and gets its
  original setting back in 3D. Before this, clamped pins (the visitor location, search
  pin and layer pins) were pulled far off their spot in 2D and 2.5D as well as on the disc.
- Round trip: `python scripts/flat-earth/flat_pin_roundtrip.py <url> desktop|mobile <dir>`
  (3D -> FLAT -> 3D -> FLAT -> 2D -> FLAT -> 2.5D -> FLAT, add pins and move the location
  while FLAT, back to 3D). Every pin keeps one billboard and is within 1 px of its
  projected coordinate at 1440x900 and 390x844.
- Disc controls: drag pans, wheel and pinch zoom (back out to the whole disc), right-drag,
  Ctrl-drag or a two-finger twist turns the disc; the compass resets north-up.
- GRID (in the FLAT badge) turns the latitude/longitude lines on; they are off by default.
