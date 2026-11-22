# FOSS tile pipeline (sample packs)

`build_sample_packs.py` builds small PMTiles v3 packs from open sources so the
engine can draw FOSS imagery with no Esri, EOX 2021 or OSM tile-server use.

```bash
pip install pmtiles tifffile imagecodecs numpy pillow
# go-pmtiles CLI (BSD-3): https://github.com/protomaps/go-pmtiles/releases
python3 rust/tools/tiles/build_sample_packs.py OUT_DIR --pmtiles /path/to/pmtiles
cargo run -p downtime-globe-native --release -- --tiles OUT_DIR          # desktop
# web: serve OUT_DIR as /tiles next to the wasm, or pass ?tiles=URL_PREFIX
```

It makes one request at a time with a pause (about 330 requests in all), and
writes `report.json` with per-zoom tile counts and bytes.

| Pack | Source | License and attribution | Measured size (21 Nov 2026) |
| --- | --- | --- | --- |
| `bluemarble-z0-3.pmtiles` | NASA GIBS `BlueMarble_NextGeneration`, Web Mercator JPEG, 85 tiles | NASA imagery has no copyright; credit "NASA Blue Marble: Next Generation, NASA EOSDIS GIBS" | 745,235 B |
| `citylights-z0-3.pmtiles` | NASA GIBS `VIIRS_CityLights_2012`, 85 tiles | NASA, no copyright; credit "NASA VIIRS City Lights 2012, NASA EOSDIS GIBS" | 368,903 B |
| `terrain-ozarks-z6-11.pmtiles` | Copernicus DEM GLO-90 tile N36 W094 (5,343,705 B COG, 1200 x 1200, 199-738 m), Terrarium PNG, 80 tiles, heights rounded to 1 m | Copernicus DEM licence: free incl. commercial use; credit "(c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA" | 2,277,180 B (5,061,036 B without rounding) |
| `osm-ozarks-z0-12.pmtiles` | Protomaps daily build 20261121 (basemap v4.15.2), `pmtiles extract` of the same 1 x 1 degree box, 266 MVT tiles | OpenStreetMap data, ODbL: "(c) OpenStreetMap contributors"; Protomaps tools BSD-3 | 2,619,904 B |

Natural Earth (public domain) stays as the compact coastline pack in
`crates/globe-native/data/` (41,572 B); borders and places follow the same
packer.

Not used, on purpose: Esri World Imagery / Street Map / WorldElevation3D (Esri
terms), EOX s2cloudless 2018+ (CC BY-NC-SA, non-commercial), and
`tile.openstreetmap.org` (OSMF tile policy forbids app-scale use).

Engine status: the desktop and web builds read the two imagery packs (whole
file, `src/pmtiles.rs`) and texture the globe with day imagery and night
lights at the real sun position. Terrain and vector packs are produced and
validated here; drawing them is phase E1/E2 (`gs-terrain`, `gs-vector`).
