# Global Status globe engine plan: one Rust engine, native and WebAssembly

Owner ask (Lee, t62u): "100% lightning fast, visually amazing looking, and 100% optimized for rust on the binary apps and webassembly for the public facing web side. We want to completely build our own globe binary and layers in both systems."
Follow-ups: t63u keep Cesium optimization on its own branch; t64u show the overall stack now, Cesium vs WebAssembly side by side, and the transition to both as options with Cesium as the fallback.

Written 21 Nov 2026 (America/Chicago). Every number marked **measured** was measured on the box this evening; everything else is a target or an estimate and says so.

---

## 0. TL;DR

- The existing `globe-native` crate (eframe 0.32 / wgpu 25) **now builds for `wasm32-unknown-unknown` and draws in Chrome** (WebGL2 path verified by screenshot). Local branch `feat/rust-globe-engine`, commit `10853c9`, on top of `feat/native-coastlines` (`2a2b45d`). Not pushed.
- Size today (measured, wasm-opt -Oz, brotli 11): **1.59 MB** for the full build (egui fonts + WebGPU + WebGL2), **0.90 MB** without egui's bundled fonts, **0.46 MB** WebGPU-only without fonts. Live Cesium library transfer on globalstatus.app is **1.83 MB** (gzip; the server does not send brotli).
- First globe frame in headless Chrome on the box, localhost, software GPU: **390-480 ms**, ~59 fps (rAF-capped). Not a phone number.
- The cheapest, fastest web build is WebGPU-only, with Cesium kept as the automatic fallback for browsers without WebGPU (Stage C). That matches t64u exactly.

## 0b. Lee's decisions and round-2 results (21 Nov 2026, 10 PM CST)

Decisions: (1) keep WebGL2 inside the WASM build so it covers every browser; (2) all-Rust egui UI on the web too; (3) FOSS imagery and self-hosted tiles. Self-hosting itself waits for a separate yes on a concrete plan and price (see `HOSTING.md`).

Commits on local `feat/rust-globe-engine` (not pushed): `d8ce10c` FOSS tile pipeline, `cf56675` engine (Inter fonts, one-thumb UI, web screen-reader mirror, PMTiles imagery).

**Size, full web build with WebGPU + WebGL2 (measured, bytes):**

| Build | Raw | gzip -9 | brotli 11 |
| --- | --- | --- | --- |
| Before (egui fonts, sidebar UI), after wasm-bindgen | 4,546,414 | 1,883,525 | 1,556,690 |
| Now (Inter subset, one-thumb UI, imagery decode), after wasm-bindgen | 3,271,932 | 1,181,205 | 926,115 |
| Now, wasm-opt -Oz | 2,942,140 | 1,224,501 | 958,916 |
| Now, wasm-opt -Os | 2,987,732 | 1,222,854 | 957,203 |
| JS glue | 144,346 | 21,645 | 18,170 |

- 40% smaller in brotli than the first full build while adding the UI, PMTiles reader and JPEG decoding. Ship the wasm-bindgen output; wasm-opt makes the brotli file bigger every time we tried.
- Fonts: Inter 4.1 Regular and SemiBold subset to Latin + punctuation + arrows: 40,336 B and 41,060 B (17,754 B and 18,236 B brotli) in place of egui's ~1.41 MB bundled set.
- Trims tried: `log` capped at warn in the browser build (kept); capping log fully off saves another 10,619 B brotli (not kept, we want warnings); `opt-level = "s"` is 56,953 B brotli bigger than `"z"` (not kept). Embedded catalogs are 111,689 B raw / 26,207 B brotli and the coastline pack 41,572 / 35,072 B; moving catalogs to a fetched pack is the next cut.

**Speed (headless Chrome on the box, 390 x 844, SwiftShader software GPU, localhost; not a phone):** instantiate 24-56 ms, first globe frame 146-234 ms over 7 runs, 55-57 fps rAF-capped; both imagery packs fetched by 140-217 ms; day mosaic (64 tiles, 2048 px) decoded in 91 ms and night (16 tiles, 1024 px) in 20 ms in WASM.

**Screenshots** (`/workspace/textweb-plan/engine/shots/`): `web-webgl2-near.png`, `-lenses.png`, `-make.png`, `-alerts.png`, `-more-full.png`, `-peek.png` (WebGL2 path, 390 x 844), `native-globe-imagery.png` (desktop headless, 1200 x 800, day imagery + night lights at the real sun position). The WebGPU path runs (adapter found, 56 fps, mirror updated) but headless capture is blank, as before, so it is not visually confirmed.

**Accessibility (egui on the web):** egui 0.32 builds an AccessKit tree but eframe's web backend drops it; its only web option is `web_screen_reader`, which speaks text aloud through the browser's speech API and exposes no DOM tree. There is no official AccessKit web adapter on crates.io. A third-party crate, `egui-reactor-app` 0.1.1 (Sept 2026), mirrors the AccessKit tree into hidden DOM elements, but it needs egui 0.36+ plugin hooks (egui is at 0.37 now; we pin 0.32 for Rust 1.85). Mitigation built tonight: a hidden ARIA mirror in `web.rs` (real `role=tab` buttons that switch tabs, `aria-selected`, and a polite live list of the sheet's rows), updated only when the content changes; verified in Chrome (for example `Near me* | Lenses | Make | Alerts | More :: United States, 1,651 kilometres east / ...`). Next: move to egui 0.36+ and mirror the full AccessKit tree, then test with NVDA, VoiceOver and TalkBack. Search engines and find-in-page still see nothing in a canvas, so keep a small HTML landing and status text page.

**Tiles:** pipeline at `rust/tools/tiles/` (licenses and measured sizes in its README); samples in `/workspace/tiles-pipeline/out/`. The engine reads `bluemarble-z0-3.pmtiles` and `citylights-z0-3.pmtiles` (desktop `--tiles DIR`, web `?tiles=URL`). Terrain and vector packs are built but not drawn yet.

**Hosting:** Lee chose **Fly.io** (21 Nov). Draft setup in `deploy/tiles/` (Caddy 2.11.9, app `globalstatus-tiles` in dfw, 6 GB volume for tier A); ranges, CORS and brotli/gzip tested locally. Estimated $4.64 / $13.64 / $103.64 a month at 10k / 100k / 1M sessions, or about $13.64 at 1M with Cloudflare's free cache in front (needs DNS on Cloudflare). Native offline packs stay on GitHub Releases. Nothing created or deployed; needs Lee's explicit go. Details: `HOSTING.md`.

---

## 1. Overall stack today (grounded in the repo)

```mermaid
flowchart LR
  subgraph Sources[Live sources]
    ADSB[adsb.lol aircraft]
    AIS[openwaters AIS]
    MESH[meshmap.net]
    OUT[outage, hunger, conflict, disease feeds]
    TILES[GIBS Blue Marble + VIIRS lights, Esri imagery/streets, EOX s2cloudless-2021, OSM tiles, Esri WorldElevation3D]
  end
  subgraph Ingest[Ingest and refresh]
    REFRESH[scripts/refresh_static_data.mjs + 'Refresh static data' Action]
    ROUTER[globalstatus/router.php /api/* + data/*.json caches]
    NODE[visualizer/server.mjs + lib/datapack.mjs SSE]
    RSERVER[rust downtime-server SSE, same routes]
  end
  subgraph Web[Web]
    PROD[globalstatus.app: static Cesium 1.128 page, GoDaddy Apache, FTP deploy]
    STAGE[Fly globalstatus-stage: PHP 8.3, Dockerfile.gsa]
    VIS[Node visualizer cesium.html, Cesium from CDN]
  end
  subgraph Rust[Rust workspace rust/]
    CORE[downtime-core: catalogs, geo, layers, no_std capable]
    NATIVE[downtime-native: tokio probes]
    CLI[downtime-cli]
    WASM[downtime-wasm: browser catalog parsing]
    GLOBE[globe-native: eframe 0.32 / wgpu 25 globe + coastlines]
  end
  subgraph Apps[Native apps]
    DESK[Linux / macOS / Windows binaries, Mac DMG]
    AND[Android app.globalstatus via cargo-apk, F-Droid metadata]
  end
  subgraph LowBW[Low bandwidth, planned in textweb-plan/]
    DELTA[delta feed ETag + brotli #63]
    SMS[160-char SMS #64, APRS #65]
    MPKT[Meshtastic packets #66, encrypted save points]
    PACKS[signed offline packs #67]
  end
  Sources --> Ingest
  REFRESH --> PROD
  ROUTER --> PROD
  ROUTER --> STAGE
  NODE --> VIS
  CORE --> NATIVE --> CLI
  CORE --> WASM
  CORE --> GLOBE --> DESK
  GLOBE --> AND
  TILES --> PROD
  Ingest -.planned.-> LowBW
```

| Part | Where | What it is today |
| --- | --- | --- |
| Production web | `globalstatus/` | Static `index.html` + `cesium.js` (106,796 B, 26,041 B gzip, measured) + vendored Cesium 1.128 (`vendor/cesium`, 20 MB on disk) + `router.php` for `/api/*`. GoDaddy shared hosting (Apache), FTP deploy via `scripts/ftp_prod.py`. |
| Staging | `fly.gsa.toml`, `Dockerfile.gsa` | PHP 8.3 built-in server on Fly (`globalstatus-stage`). |
| Node visualizer | `visualizer/` | `server.mjs` SSE + `lib/datapack.mjs`; `public/cesium.html` loads Cesium 1.128 from cesium.com. |
| Data refresh | `scripts/refresh_static_data.mjs` + Action | Writes `globalstatus/api/*.json` (amfm, catalog, conflicts, feeds, gpsjam, hunger, radio, streams, websdr, centroids). |
| Rust core | `rust/crates/downtime-core` | Catalog parsing, reachability decision, geo, grouping, `DataLayer` registry; `no_std + alloc` capable. |
| Rust globe | `rust/crates/globe-native` | eframe/egui window, wgpu sphere with graticule, Natural Earth 1:110m coastlines (41,572 B pack), capital pins drawn by egui on the CPU, headless screenshot. |
| Android | same crate, `android_main` | `app.globalstatus`, cargo-apk, min SDK 24, F-Droid + fastlane metadata. |
| Low bandwidth | `/workspace/textweb-plan/lowbw`, `/e2e` (planning, not in repo) | Delta feed, SMS160, Meshtastic packets; sealed backup of a 25-point layer = 912 B, 5 Meshtastic fragments (measured earlier). |

Imagery and terrain the Cesium app uses today (from `globalstatus/cesium.js`): GIBS BlueMarble_NextGeneration and VIIRS_CityLights_2012 (NASA, open), Esri World Imagery and World Street Map (Esri terms, not FOSS), EOX `s2cloudless-2021` (CC BY-NC-SA 4.0, non-commercial), `tile.openstreetmap.org` (OSMF tile policy: no heavy app use), Esri WorldElevation3D terrain (Esri terms). The engine plan replaces the non-FOSS ones.

---

## 2. Cesium web vs Rust/WASM web

| | Cesium web (today) | Rust/WASM web (proof tonight) |
| --- | --- | --- |
| Renderer | CesiumJS 1.128, WebGL 1/2 | wgpu 25: WebGPU, WebGL2 via wgpu-core + naga GLSL |
| Engine download | Cesium.js 5,157,530 B raw, **1,456,521 B gzip** (measured live). All `vendor/cesium` on first load: **1,834,557 B** transferred (measured) | Full build **4,178,322 B raw, 1,925,464 gzip, 1,586,926 brotli** (measured). WebGPU-only, no egui fonts: **1,257,110 raw, 459,673 brotli** (measured) |
| App code | `cesium.js` 26,041 B gzip (measured) | wasm-bindgen JS glue 140,005 B raw, 17,835 B brotli (measured) |
| Whole first load | 65 requests, 5,807,236 B same-origin incl. 3,811,647 B of `/api` JSON, excluding cross-origin tiles (measured, phone viewport) | Not measured (no tiles or live layers yet) |
| Cold start | Cesium.js done at 966-1,526 ms, `load` at 1,846-1,941 ms over the network from the box (measured, 2 runs) | Instantiate 50-72 ms, first globe frame 390-480 ms, localhost, software GPU (measured, 6 runs). Network adds the download |
| Frame rate | Not measured on a phone | ~59 fps, rAF-capped, software GPU (measured); 60/120 fps on phones is a target |
| JS heap | ~103-105 MB after 15 s (measured, Chrome `performance.memory`) | 1.8-3.3 MB JS heap (measured); wasm linear memory not measured |
| Features | Full app: imagery switcher, terrain, aircraft/ship filters, outages, hunger, conflicts, scanners, mesh, grid scan, popups, PWA | Sphere, graticule, coastlines, 56 capital pins, egui side panel |
| License | Apache-2.0 (CesiumJS); Esri and EOX layers carry their own terms | MIT/Apache-2.0 (ours, wgpu, egui, glam) |
| Maturity | 10+ years, 3D Tiles, terrain, time-dynamic entities | Prototype; everything past the sphere is to build |
| Native reuse | None (JS only) | Same crate builds the desktop and Android apps |

Measurement method: `measure-wasm.sh` (sizes), `probe/index.html` + `probe/server.py` (timings in headless Chrome 390x844 with SwiftShader), `probe/result.jsonl` (raw runs). The WebGPU path ran at 59 fps without errors but its headless screenshot came back blank, so only the WebGL2 path is visually confirmed (`probe/shot-gl.png`).

Where the bytes go in the full build (measured on the wasm-opt output): code section 2,178,847 B, data section 1,937,865 B. egui's bundled fonts are about 1.41 MB of that data (Ubuntu-Light, Hack, Noto Emoji, emoji-icon-font); embedded catalogs about 0.23 MB; coastlines 41.6 KB. The WebGL2 fallback inside wgpu costs about 440 KB brotli (898,408 to 459,673).

---

## 3. Transition stages (t64u)

Branch rule (t63u): Cesium performance work stays on `perf/cesium-pins` (fork `e103fd4`, local worktree `/workspace/downtime-cesium-pins` at `bb541ce`, same change). Engine work stays on `feat/rust-globe-engine` (local only, `10853c9` on `2a2b45d`). No Cesium file is touched on the engine branch and no engine file on the Cesium branch; the only shared surface is the layer data format below.

| Stage | Web | How a user gets each | Exit criteria |
| --- | --- | --- | --- |
| A, today | Cesium only | `/` | Engine reaches Stage B parity list (section 7) |
| B, both selectable | Cesium default, WASM opt-in | `?renderer=wasm`, a toggle in Settings (stored in `localStorage gs.renderer`), or a build flag `GS_RENDERER_DEFAULT` | Parity list green, budgets met on a low-end Android phone, two weeks with no renderer-caused bug reports |
| C, WASM default | WASM default, Cesium automatic fallback | Detection below; `?renderer=cesium` always works | Fallback rate under an agreed share of visits; then decide whether Cesium stays forever as fallback (t64u says yes, "eventually") |

Shared layer data format (both renderers read it, so a layer is written once): the `/api/*.json` files and `claims.jsonl` stay the source of truth; a `layer.json` manifest per layer gives id, title, geometry kind (point, line, polygon, raster, heat), style tokens, time field, sensitivity flag and caveat text, license and attribution. Cesium reads it through a small JS adapter on `perf/cesium-pins`'s successor branch; the engine reads it through `gs-layer`. Delta feed (#63) and signed packs (#67) carry the same records.

### Fallback detection (Stage C bootstrap, plain JS, a few KB, runs before either renderer loads)

```js
// Returns "wasm" or "cesium". Order matters: cheap checks first.
async function pickRenderer(requiredLayers) {
  const forced = new URLSearchParams(location.search).get("renderer")
    || localStorage.getItem("gs.renderer");
  if (forced === "cesium" || forced === "wasm") return forced;          // user choice wins
  if (sessionStorage.getItem("gs.wasmFailed")) return "cesium";          // crashed earlier this session
  if (typeof WebAssembly !== "object" || !WebAssembly.instantiateStreaming) return "cesium";
  // Layers the engine can't draw yet keep the user on Cesium.
  if (requiredLayers.some((id) => !WASM_LAYERS.has(id))) return "cesium";
  if (navigator.gpu) {
    const adapter = await Promise.race([
      navigator.gpu.requestAdapter({ powerPreference: "low-power" }).catch(() => null),
      new Promise((r) => setTimeout(() => r(null), 1500)),
    ]);
    if (adapter && adapter.limits.maxTextureDimension2D >= 4096) return "wasm";
  }
  // Only if we ship the larger WebGL2-capable build (decision 1):
  if (WASM_HAS_WEBGL2 && document.createElement("canvas").getContext("webgl2")) return "wasm";
  return "cesium";                                                       // Cesium needs only WebGL
}

// Runtime guard: if the engine fails or stalls, switch once and remember for the session.
async function boot() {
  const which = await pickRenderer(activeLayersFromUrl());
  if (which === "cesium") return loadCesium();
  try {
    const m = await import("/engine/glue.js");
    await m.default({ module_or_path: "/engine/globe.wasm" });
    const firstFrame = m.start("globe");                                 // resolves after frame 1
    await Promise.race([firstFrame, new Promise((_, rej) => setTimeout(() => rej("slow"), 4000))]);
    m.onDeviceLost?.(() => { sessionStorage.setItem("gs.wasmFailed", "1"); location.reload(); });
  } catch (e) {
    sessionStorage.setItem("gs.wasmFailed", "1");
    loadCesium();
  }
}
```

No WebGL at all (very old devices): neither globe; show the 2D low-power mode (#53) or the text list view.

---

## 4. Crate split

All new crates live under `rust/crates/` on `feat/rust-globe-engine`. `downtime-core` stays as is.

| Crate | Job | Notes |
| --- | --- | --- |
| `gs-geo` | WGS84 ellipsoid, geodetic/ECEF in f64, geodesics, coordinate conversions (MGRS, UTM, Plus Codes, Maidenhead, DMS), horizon culling | `no_std + alloc`; `geographiclib-rs` (MIT) for geodesics; feeds #49 and the "convert any coordinate" ask |
| `gs-tiles` | Quadtree LOD on the ellipsoid: geographic and Web Mercator schemes, screen-space-error refinement, frustum + horizon culling, request queue with priorities, LRU cache, cancel-on-move | Same tile math for imagery, terrain and vector |
| `gs-terrain` | Terrarium/Mapbox-RGB and quantized-mesh decode, skirts, vertical exaggeration, height queries for pins | Copernicus GLO-30/90, SRTM |
| `gs-imagery` | XYZ/WMTS/PMTiles raster, JPEG/WebP/KTX2 decode, texture arrays, cross-fade between levels, day/night blend | GIBS, Blue Marble, Black Marble |
| `gs-vector` | MVT decode, polygon/line tessellation (`lyon`, MIT/Apache), wide lines with joins, fill + outline | Protomaps PMTiles, Natural Earth, county boundaries (#54) |
| `gs-pins` | Instanced points, billboards and 3D models (aircraft, ships), GPU picking via ID buffer, clustering, heading/trails | Replaces egui CPU pins; parity with #56 primitive collections |
| `gs-text` | MSDF glyph atlas, label placement and collision, subset fonts per script | Avoids shipping 1.4 MB of egui fonts on the web |
| `gs-sky` | Precomputed atmospheric scattering, sun/moon from time, day/night terminator, night lights, stars, HDR + tonemap, bloom, FXAA/TAA | "Visually amazing"; #51 |
| `gs-camera` | Orbit/fly camera in f64 with relative-to-eye rendering, inertia, one-thumb gestures (drag rotate, thumb-slide zoom on the right edge, double-tap zoom, long-press drop/save point), fly-to | Portrait one-thumb first |
| `gs-time` | Clock, timeline, scrub and replay of jsonl events, interpolation for moving objects | "where it is, was, or has taken place" |
| `gs-layer` | `Layer` trait, registry, styling, sensitivity flags, caveats, attribution | See below |
| `gs-packs` | Delta feed client (ETag, brotli), signed offline packs (ed25519 manifest + PMTiles), Meshtastic/SMS packet codecs, encrypted save points | Ports `textweb-plan/lowbw` and `/e2e`; #62-#67 |
| `gs-render` | wgpu device, frame graph, passes, resource pools, render-on-demand | One backend for native and web |
| `gs-ui` | One-thumb egui UI on every target (decision 2), hidden ARIA mirror on the web | |
| `gs-app-native`, `gs-app-web` | Entry points: desktop/Android (`android_main`) and `wasm_bindgen start(canvas_id)` | `globe-native` becomes `gs-app-native` |

### Layer plugin trait (sketch)

```rust
pub trait Layer: Send {
    fn id(&self) -> &str;
    fn meta(&self) -> &LayerMeta;                 // title, license, attribution, caveats, sensitivity
    fn kind(&self) -> LayerKind;                  // Points, Lines, Polygons, Raster, Heat, Model
    fn time_range(&self) -> Option<TimeRange>;
    /// Called by gs-tiles for each visible tile at the current time; returns CPU-side batches.
    fn build(&mut self, tile: TileId, time: Instant, ctx: &mut BuildCtx) -> Option<Batch>;
    /// Apply a delta record from the feed, a pack or a mesh packet.
    fn apply(&mut self, delta: &Delta) -> Applied;
    fn pick(&self, hit: PickId) -> Option<Feature>; // what a tap shows
}
```

User-made layers (t57u) are the same trait backed by local storage, exportable as a signed pack or a sealed save-point packet.

---

## 5. WebAssembly specifics

- Toolchain: `wasm-bindgen` 0.2.130 (matches Cargo.lock), `wasm-opt` from binaryen 123, profile `wasm-release` (opt-level z, LTO, codegen-units 1, panic abort) added on the branch. Note: the workspace's `strip = "symbols"` drops the `target_features` section and wasm-bindgen warns; set `strip = false` for the wasm profile and let wasm-opt strip.
- Measured effect of each step (bytes, raw / brotli 11): cargo release 7,710,043 / 1,963,588; size profile 6,068,618 / 1,757,678; after wasm-bindgen 4,546,414 / 1,556,690; after wasm-opt -Oz 4,178,322 / 1,586,926. wasm-opt shrank raw bytes 8% but grew brotli 2%; test `-O3` and `--converge` before choosing.
- Size budget (target): engine wasm 600 KB brotli or less for the first globe; tiles and data stream after. The WebGPU-only build is already 460 KB (measured) before any engine features.
- Streaming instantiation: `WebAssembly.instantiateStreaming` needs `Content-Type: application/wasm`. Serve precompressed `.wasm.br`; the live Apache host returned uncompressed bytes for `Accept-Encoding: br` (measured), so add `.htaccess` rules or move static hosting.
- Threads: `SharedArrayBuffer` needs `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` (or `credentialless`). That blocks cross-origin tiles and iframes (WebSDR, #4) unless they send CORP/CORS. Plan: v1 single-threaded engine plus Web Workers with their own small wasm for tile decode (no SAB); threads later behind a header check.
- WebGPU vs WebGL2: WebGPU first. WebGL2 only if decision 1 says so; otherwise Cesium is the fallback.
- Code splitting: keep optional layers (radiation, crime, designations) as data, not code, so the wasm does not grow per layer.
- Caching: service worker (`sw.js` today does nothing on fetch) caches the wasm, glue and first-view tiles by content hash.

---

## 6. Performance budgets (targets)

| Budget | Target | Today |
| --- | --- | --- |
| Engine download | 600 KB brotli or less | 460 KB WebGPU-only proof; 1.59 MB full (measured) |
| First globe frame, mid laptop, broadband | 1.0 s or less | 390-480 ms localhost, software GPU (measured) |
| First globe frame, low-end Android, 4G | 2.5 s or less | Not measured |
| Interactive frame rate | 60 fps on mid phones, 120 fps on 120 Hz screens while touching | ~59 fps rAF-capped on box (measured) |
| Idle | 0 redraws when nothing moves (render on demand); live layers tick at 1-2 Hz | egui repaints on input today |
| Memory on phones | 150 MB wasm + GPU or less | Cesium JS heap ~104 MB alone (measured) |
| Battery | Under 5% per 10 minutes of active use on a mid phone; low-power mode caps 30 fps and drops atmosphere | Not measured |
| Tile requests | 20 or fewer in flight, cancelled on camera move | n/a |

---

## 7. FOSS data sources

| Source | Use | License |
| --- | --- | --- |
| NASA Blue Marble Next Generation (GIBS) | Day imagery | NASA imagery, no copyright; credit NASA |
| NASA Black Marble / VIIRS night lights (GIBS) | Night side, outage contrast (#51) | NASA, no copyright; credit NASA |
| NASA GIBS (MODIS, VIIRS daily, fires) | Time-varying imagery | Open, no restrictions; credit NASA EOSDIS GIBS |
| Natural Earth | Coastlines, borders, places | Public domain |
| Copernicus DEM GLO-30 / GLO-90 | Terrain | Free incl. commercial with the Copernicus/DLR/Airbus attribution |
| SRTM (NASA/USGS) | Terrain fallback | Public domain |
| GEBCO | Bathymetry | Free with attribution |
| OpenStreetMap via Protomaps PMTiles | Vector basemap, rail and power lines (#48) | Data ODbL (attribution, share-alike on derived databases); Protomaps tools BSD-3; PMTiles spec open |
| EOX Sentinel-2 cloudless 2016 | Optional high-res imagery | CC BY 4.0 (2016 edition only; later editions are CC BY-NC-SA, keep out of paid tiers) |
| geoBoundaries | Admin boundaries | CC BY 4.0 (GADM stays out of paid tiers and F-Droid default) |

Not FOSS and in the Cesium app today: Esri World Imagery/Street Map/WorldElevation3D, EOX s2cloudless-2021 (non-commercial), `tile.openstreetmap.org` (tile policy). The engine ships without them.

---

## 8. Parity checklist vs the current Cesium app

| Feature in Cesium app today | Engine status |
| --- | --- |
| Globe, coastlines, graticule | Done (native + wasm) |
| Capital/catalog pins, hover, select | Done on CPU; GPU instancing to do |
| Imagery switcher (Blue Marble, city lights, satellite, streets) | To do (FOSS sources) |
| Terrain toggle | To do (Copernicus) |
| Horizon occlusion of pins | Done (camera `sees`) |
| Aircraft layer with filters (airliners, cargo, helicopters, ground, military only) | To do, instanced |
| Maritime AIS with filters (passenger, cargo, tanker, fishing, underway, stopped) | To do, instanced |
| Outages, hunger, conflicts, disease, animal, events, mil, mesh, AM/FM, streams/scanners | To do via `gs-layer` reading `/api/*.json` |
| Grid scan results and live returns | To do |
| Popups, close on empty tap (#37) | To do (pick buffer) |
| Primitive-collection pin speed (#56) | Exceeded by design (instancing) |
| Location prompt (#57) | To do (Geolocation API / Android GPS) |
| Track lines with glow | To do |
| Reset map, list view, PWA install | To do |
| Attribution and caveats per layer | To do, mandatory in `LayerMeta` |

---

## 9. Phased milestones (mapped to open issues; no issues created)

| Phase | Scope | Issues |
| --- | --- | --- |
| E0 (done tonight, local) | `globe-native` builds for wasm32 and draws in Chrome; size and first-frame probe | #41, #18 (phase 5) |
| E1 Engine core | `gs-geo`, `gs-tiles`, `gs-camera` (f64, one-thumb), GIBS Blue Marble tiles, night lights + terminator, render on demand, MSDF text | #41, #51, #58 |
| E2 Layers | `gs-layer`, instanced pins/aircraft/ships with picking, outages/conflicts/hunger from `/api`, claims, MGRS, counties | #56 parity, #59, #60, #49, #54 |
| E3 Packs and offline | Delta feed, signed packs, Meshtastic/SMS codecs, PMTiles offline, Android GPS, encrypted save points | #62-#67, #16, #17 |
| E4 Stage B on the web | Engine at `/?renderer=wasm` + Settings toggle, shared `layer.json`, Clear-map preset, 2D low-power tier | #55, #53 |
| E5 Visual polish | Atmosphere, HDR, bloom, terrain shading, smooth level cross-fade, 120 Hz | #41 |
| E6 Stage C | WASM default with automatic Cesium fallback; radiation layer built in the engine first | #68-#72 |

Cesium track in parallel, on `perf/cesium-pins` only: #56 and any Cesium speed fixes keep shipping to production during E1-E5.

---

## 10. Risks

- WebGPU reach: older iOS/Safari and Firefox builds lack it; mitigated by the Cesium fallback (Stage C) or the WebGL2 build (+440 KB brotli measured).
- Precision: f32 jitter at street zoom; needs f64 camera and relative-to-eye vertices from day one.
- Text and accessibility: an all-canvas egui UI has no screen reader or SEO; DOM overlay on the web avoids it.
- Scope: Cesium has 10+ years of terrain/3D Tiles work; we build only what the almanac needs.
- Hosting: GoDaddy Apache did not serve brotli; COOP/COEP for threads may break third-party iframes and tiles; self-hosted tiles cost money (needs Lee's yes).
- Licenses: replacing Esri and EOX 2021 layers changes how the satellite view looks.
- Battery: continuous redraw drains phones; render-on-demand is a requirement, not a nicety.
- egui updates: eframe 0.32 / wgpu 25 are pinned to Rust 1.85; the box's active toolchain is 1.100, so the MSRV can move when Lee wants.

---

## 11. Proof details (reproducible, local only)

- Worktree `/workspace/rust-globe-engine`, branch `feat/rust-globe-engine`, commit `10853c9`. Changes: wasm32 cfg gates on desktop-only deps and code (`downtime-native`, `png`, `pollster`, `screenshot`, `run_native`, file catalog loading), new `src/web.rs` with `#[wasm_bindgen] start(canvas_id)`, wasm target deps (`wgpu` webgpu+webgl, `wasm-bindgen`, `wasm-bindgen-futures`, `web-sys`), `wasm-release` profile. `cargo test -p downtime-globe-native` passes natively (10 tests).
- Build: `cargo build -p downtime-globe-native --lib --target wasm32-unknown-unknown --profile wasm-release` (34 s from warm deps on the box), then `wasm-bindgen --target web`, then `wasm-opt -Oz`.
- Blockers hit: system `/usr/bin/cargo` 1.85 has no wasm32 std (use rustup's); `ring` (via `downtime-native` rustls) does not build for wasm32 (gated out); wasm-bindgen-cli 0.2.130 needs rustc 1.86+ to install. None remain.
- Not pushed, not deployed, nothing spent.

## 12. Decisions (made 21 Nov 2026)

1. WebGL2 stays inside the WASM build (every browser); Cesium remains the fallback only for browsers with neither WebGPU nor WebGL2 or for layers the engine lacks.
2. egui draws the UI on the web too, with the hidden ARIA mirror until the AccessKit tree can be mirrored.
3. FOSS imagery only, self-hosted on Fly.io (chosen 21 Nov); the deploy waits for Lee's explicit go (`HOSTING.md`, `deploy/tiles/`).
