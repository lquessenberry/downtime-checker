# Flat Earth view: test plan and checklist

Branch `feat/flat-earth-m2`, draft PR. Nothing here is live: the feature loads only with the
test flag, and the PR is not merged or deployed until Will says go.

## 0. What is being tested

| Part | Files | Owner |
| --- | --- | --- |
| Projection, camera clamp, rim pick guard, heading lock, graticule and ice-wall chrome | `globalstatus/flat-earth.js` | basemap build (SuperGrok), source of truth |
| Basemap tile disc (Web Mercator tiles warped onto the disc, Blue Marble overview, polar caps) | `globalstatus/flat-earth-tiles.js` | basemap build, **draft** (3.4 GPU cleanup and 4.1-4.3 still open) |
| Pure projection twin for tests and geometry | `globalstatus/flat-earth-proj.js` | Global Status |
| Geometry: geodesic rings, densify, South-Pole split, rim clip, triangulation subdivision | `globalstatus/flat-earth-geom.js` | Global Status |
| App integration: FLAT button, entity shapes on the disc, heading icons, extra pick guards, basemap hook, flag loader | `globalstatus/flat-earth-mode.js`, `flat-earth.css`, `index.html`, `cesium.js` (2 lines) | Global Status |
| Unit tests | `scripts/flat-earth/test_flat_earth.js` | Global Status |

Contract (final, Dec 14 2026): spherical aeqd, R = 6378137 m, `x = R*c*sin(lon)`, `y = -R*c*cos(lon)`,
`c = pi/2 - lat`, rim `x^2 + y^2 <= (pi*R)^2`, North Pole at the centre, Prime Meridian straight
down, North America upper-left, no rotation, mode name `flat`.

## 1. How to turn it on and off

- On: open `/?flat=1` once. The flag is remembered in localStorage `gsFlatEarth`.
- Off: open `/?flat=0`.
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
- [ ] Playwright smoke at 1440x900 and 390x844 (script kept outside the repo, shots in `/workspace/fe2-shots/`).

## 3. Normal visitors (no flag): nothing changes

- [ ] No `flat-earth*.js` request in the network panel; `window.FlatEarth`, `FlatEarthTiles`, `GsaFlatEarth` undefined.
- [ ] VIEW panel shows only 3D / 2.5D / 2D; no FLAT button, no badge.
- [ ] 3D, 2.5D (Columbus View, tilted) and 2D behave exactly as on the live site; the Viewer uses Cesium's default projection.
- [ ] Startup intro orbit, welcome picker, layer toggles, cards and search unchanged.

## 4. Mode switching (flag on)

- [ ] FLAT button sits after 2D, dashed border, "FLAT EARTH · TEST BUILD" badge appears only in flat.
- [ ] 3D -> FLAT: whole disc framed, North Pole centred, Prime Meridian straight down, North America upper-left.
- [ ] 2.5D -> FLAT and 2D -> FLAT land on the same framed disc (2D passes through an instant 3D).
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
- [ ] North cap above 85.05N and the Antarctica rim fill look complete. **Open: dark spot at the pole in the current draft.**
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
- [ ] Shapes that cannot be drawn yet are hidden in flat and come back after: corridors, walls, cylinders, boxes,
      paths, models, 3D tiles, and raw Primitives (power lines, ALPR camera cones).

## 8. Layers that need a follow-up

- [ ] DAY / NIGHT: reuse `daynight` / `applyDayNight()` on the disc (not done yet; the stock globe is hidden in flat).
- [ ] Power lines (GroundPolylinePrimitive) and ALPR cones (Primitive): hidden in flat; port to disc shapes.
- [ ] Non-entity PolylineCollections are projected per vertex but not densified (long segments stay straight).
- [ ] Dash and image materials on shapes fall back to a solid colour in flat.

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
- [ ] Decide whether FLAT stays behind the flag or becomes a visible button.
- [ ] Bump `sw.js` CACHE and every changed `?v=` to a new unused string.
- [ ] CI green on the three required checks, then the normal merge, deploy watch and live verification.
