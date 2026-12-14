# Flat Earth view (FLAT mode) — plan notes

Docs only. Nothing here is built yet, and nothing here changes https://globalstatus.app.

FLAT will be a fourth view mode beside 3D, 2.5D (Columbus View) and 2D: a North-Polar Azimuthal Equidistant disc (North Pole at the centre, Antarctica as the outer ring), on Cesium 1.128.

## Files

- `field-tests-reference.txt`: research note (Dec 14, 2026) on classic curvature and flat-earth field tests (Bedford Level and others). For each test it lists the claim, the setup, what was recorded, and how to show both the disc and the globe predictions on the Cesium map.

## Plan summary

- **Research:** SuperGrok runs the Flat Earth research launcher (8 steps). Its output gets handed off here to build.
- **Milestone 1:** disc with the CC0 Blue Marble azimuthal base plus live warped tiles; pins and aircraft at their true lat/lon (aircraft rotation = heading + longitude).
- **Milestone 2:** polygons, rings and simulators on the disc, click-to-place, radial camera, and clean 3D / 2.5D / 2D / FLAT switching.
- **Follow-ups (spec only):** extend the existing DAY / NIGHT layer with a solar terminator plus Sun and Moon icons on the disc; a tilted FLAT 2.5D option using COLUMBUS_VIEW.

## Verified permissive building blocks

CesiumGS/cesium PR #13471 (Apache-2.0); NASAWorldWind/WebWorldWind (Apache-2.0); @developmentseed/raster-reproject (MIT); Wikimedia Blue_Marble_2002_Azimuthal_Highres.png (CC0); ShaneDolphin/flat-cesium (Apache-2.0); d3-geo and d3-geo-projection (ISC) plus geographiclib-js (MIT); krisaoe/antimeridian-ts (Apache-2.0).

Excluded: tomosn/raster-map-projection (GPL-3.0), mdsumner/ortho-cog-viewer and y-fujii/zuho (no license).
