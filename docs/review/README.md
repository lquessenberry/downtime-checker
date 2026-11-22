# Globe review: staging vs. Cesium vs. the Rust/WASM globe

Headless Chrome 156 screenshots at 1280×800 (desktop) and 390×844 (phone,
touch emulation), taken 22 Nov 2026. Chrome here renders with SwiftShader (a
CPU rasterizer, no GPU), so frame times below are worst case, not typical.

| | Desktop | Phone |
|---|---|---|
| **Before: staging** (globalstatus-stage.fly.dev, PRs #105/#106) | `before-staging-desktop-1280x800.png` | `before-staging-phone-390x844.png` |
| **Reference: Cesium** (37eca1a, run locally) | `reference-cesium-37eca1a-desktop-1280x800.png` | `reference-cesium-37eca1a-phone-390x844.png` |
| **Before: our engine** (`feat/rust-globe-engine`) | `before-ours-desktop-1280x800.png` | `before-ours-phone-390x844.png` |
| **After: this branch**, real sun | `after-desktop-1280x800.png` | `after-phone-390x844.png` |
| **After**, flat light like Cesium, Lenses tab | `after-flatlight-lenses-desktop-1280x800.png` | `after-flatlight-lenses-phone-390x844.png` |
| **After**, 700 km up, tilted 40° | `after-zoomed-tilted-desktop-1280x800.png` | `after-zoomed-tilted-phone-390x844.png` |
| **After**, drag, flick, wheel zoom and double-click to 158 km | `after-interaction-desktop-1280x800.png` | |

The "after" shots use the PHP app's real `/api/*` routes, served locally, and
imagery from `https://globalstatus-tiles.fly.dev/tiles/v20261121` (zoom 0–3
Blue Marble and City Lights). The two zoomed shots use a zoom 0–6 Blue Marble
pack served locally, because only the zoom 0–3 packs are on Fly so far.

## Why staging looks crude next to Cesium, and what this branch does

| Gap | Staging | Cesium (37eca1a) | This branch |
|---|---|---|---|
| Imagery and LOD | One low-res texture; detail on zoom comes from an OSM tile proxy | Streaming quadtree imagery (OSM) | **Fixed.** PMTiles streamed by HTTP range read: a whole-world level plus two detail windows (8×8 tiles each, mipmapped) that follow the camera, plus night lights. Detail is capped by the pack: z3 on Fly today, z6/z7 built locally. |
| Atmosphere and limb glow | None | Sky atmosphere and ground haze | **Fixed.** Single-scattering atmosphere (Rayleigh plus a Mie lobe) for the halo and a lighter ground haze; sunset tint at the terminator. |
| Lighting, day and night | Flat shading | Off by default (evenly lit) | **Fixed.** Real sun position, soft terminator, ocean glint, VIIRS night lights on the dark side. `?sun=flat` or the More tab switch gives Cesium's even light. |
| Star field | None | Skybox | **Fixed.** Procedural two-layer star field, dimmed behind the atmosphere; sun disc. |
| Anti-aliasing | Jagged limb | MSAA / FXAA | **Fixed.** The globe is ray-traced per pixel with analytic coverage at the limb (no MSAA needed, since egui's pass has none); markers and text are anti-aliased by egui. |
| Pins | Small flat dots | Outlined billboards, labels, clustering | **Fixed.** Outlined billboards with shadows, screen-space clustering with counts (tap to zoom in), haloed labels that avoid each other, tap a pin for a card. |
| Camera | Basic orbit, no inertia | Inertial spin, zoom to the cursor, tilt, flyTo | **Fixed.** The ground follows the finger, flick inertia, eased zoom toward the pointer or pinch, double-click zoom, tilt with ctrl/right drag or two fingers, Cesium-style flyTo arc, home button. Down to about 1.6 km up. |
| Phone layout | Globe squashed into an ellipse; nuke controls fill the sidebar | Desktop-first | **Fixed.** One-thumb layout: globe, three-stop bottom sheet, search, five tabs. Wide screens (820 px and up) get a side panel. No nuke or Detonate UI. |
| Data layers | `/api/designations`, `/violence`, `/claims`, `/zones` return 404 (staging runs the Rust server, not the PHP app) | All layers | **Fixed.** Power outages, USGS quakes, contested zones, designations and attributed violence load from `/api/*`. `deploy/globe/` serves the WASM globe at `/` with every PHP `/api/*` route beside it, and keeps Cesium at `/cesium.html`. |
| Frame time | n/a | n/a | **Measured, software only.** About 100–130 ms a frame at 1280×800 in SwiftShader. A GPU should be far faster; that is not measured yet. |

### Still missing

- **Street-level imagery.** GIBS Blue Marble stops at z8 (about 500 m a pixel). Below about 100 km up, the ground goes soft. Getting closer needs a FOSS high-res source. For example, Sentinel-2 cloudless 2016 is CC BY 4.0; later years are non-commercial. It also needs a much bigger tile pack.
- **Higher-zoom packs on Fly.** Only the z0–3 packs are on the `globalstatus-tiles` volume. The z0–6 pack (27 MB) is built; the z0–7 pack (about 100 MB, estimated) is building. Uploading either needs a yes. Until then the app asks for `bluemarble-z0-7.pmtiles` first, gets a 404 and falls back to z0–3.
- **Terrain and 3D buildings.** The globe is a smooth sphere.
- **No WebGPU screenshot.** WebGPU starts and draws frames without validation errors (`Renderer WebGPU`, first frame at 217 ms). Headless Chrome can't capture WebGPU canvases, even a plain red clear, so the shots show the WebGL2 path.
- **Desktop app layers.** The native app reads `/api` from a local folder (`--api DIR`). It has no HTTP client yet.
- Cluster circles from neighbouring cells can overlap a little; labels are capped per frame.

## Measurements

| What | Value | How |
|---|---|---|
| `globe.wasm` | 3,377,552 B raw · **955,987 B brotli** · 1,219,643 B gzip | `deploy/tiles/build-site.sh` (wasm-bindgen, no wasm-opt). The engine before this branch was 926,115 B brotli. |
| `glue.js` | 146,252 B raw · 18,344 B brotli | same |
| First frame, localhost, phone | 272–303 ms after navigation | `window.__gsFirstFrameMs`, 2 runs |
| World imagery loaded, localhost page and Fly tiles | 956–978 ms | `window.__gsImageryMs` |
| First frame, throttled to 9 Mbit/s, 60 ms latency | 1,429 ms (imagery 2,582 ms) | CDP network emulation, cache off |
| First frame, throttled to 1.6 Mbit/s, 150 ms latency | 5,373 ms (imagery 9,512 ms) | same |
| Frame time, 1280×800 | 100–130 ms (software) | More tab, rolling average, SwiftShader |
| Tiles for the opening view | 128 tiles, 0.8 MB | More tab |

## CI note

`pr-ci.yml`'s wasm job checks the raw `cargo build --release` output
(before wasm-bindgen) against a 1,024 KB gzip budget. That file is 1,859 KB
gzipped (1,498 KB even with LTO and `opt-level = "z"`). What actually ships is
the wasm-bindgen output: 1,191 KB gzip, 934 KB brotli. Either way it is over
the budget the design plan set. Getting under it means cutting about 20% of
the shipped code (candidates: naga's GLSL backend on WebGPU-only builds, egui
features we don't use, the JPEG decoder replaced by the browser's
`createImageBitmap`). The other choice is to measure the shipped file in CI,
which is a workflow change this branch doesn't make.
