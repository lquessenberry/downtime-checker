/* noglobe.app · GLOBAL AIRLINE ROUTES (static), copied from Global Status flight-paths.js.
 *
 * Scheduled nonstop routes, separate from LIVE AIR TRAFFIC. Off until toggled.
 * The route file is fetched only inside add(). Lines are one PolylineCollection.
 * PolylineCollection has no arcType GEODESIC, so the builder stored great-circle
 * samples (about one point per 160 km). Antimeridian crossings are already split.
 *
 * Flat Earth: on the disc (Cesium 2D scene with the north-polar azimuthal
 * equidistant projection) each stored great-circle segment is densified along the
 * great circle with GsaFlatEarth.geom.densifyLine and split where it crosses the
 * South Pole seam (geom.projectLine), so the lines curve with the projection and
 * never jump across the disc. Positions stay lon/lat Cartesian3; Cesium projects
 * each vertex onto the disc (flat or tilted). Rebuilds on the <html> class change.
 *
 * noglobe.app: this site opens on the flat disc and has no extra-layers registry, so the
 * module registers itself as the flat-only layer "flight-paths" (GsaFlatLayers) and puts a
 * tapped route's details in the shared #selected card itself.
 *
 * Cache string ng20261216j (from Global Status 20261214fp2).
 * Do not edit cesium.css or sky.js. This file does not touch state.layers.aircraft.
 */
(function (root) {
  "use strict";

  const KEY = "flight-paths";
  const NAME = "GLOBAL AIRLINE ROUTES";
  const KIND = "flight-paths";
  const V = "ng20261216j";
  const DATA = "/layers-data/flight-paths/routes.bin.gz?v=" + V;
  const CSS = "/flight-paths.css?v=" + V;
  const LINE = "#e7c27a";
  const WIDTH = 1.3;
  const HI_WIDTH = 2.2;
  const CARD_CREDIT = "Scheduled nonstop routes as of Nov 27, 2026. WhatFliesWhere, CC BY 4.0. Airlines (OpenFlights, 2014), Open Database License (ODbL).";
  const REGISTRY_CREDIT = "Scheduled routes: WhatFliesWhere, CC BY 4.0, as of Nov 27, 2026. Contains information from OpenFlights, ODbL 1.0. A saved copy; the browser never calls other sites.";
  const DESC = "Scheduled nonstop airline routes between airports. Lines only, separate from live air traffic. Zoomed out, only routes that touch the busiest airports are drawn.";

  // Route colours by the region of the busier end (pack flag bit 2 marks ib as
  // busier by weekly departures). Seven colours, chosen to stay apart for the
  // common kinds of colour blindness and to read on dark imagery and slate UI.
  const ALPHA = 0.6;
  const PALETTE = {
    NA: ["North America", "#4cc9f0"],
    LA: ["Latin America", "#5fd068"],
    EU: ["Europe", "#ffd166"],
    AF: ["Africa", "#ff9f43"],
    ME: ["Middle East & North Africa", "#f06bd0"],
    AS: ["Asia", "#ff5c7a"],
    OC: ["Oceania", "#a78bfa"],
    OT: ["Other", "#c9d4da"],
  };
  const PALETTE_ORDER = ["NA", "LA", "EU", "AF", "ME", "AS", "OC"];
  const MENA = new Set(("DZ BH EG IR IQ IL JO KW LB LY MA OM PS QA SA SY TN TR AE YE EH SD").split(" "));
  const LATIN_NA = new Set(("MX GT BZ SV HN NI CR PA CU DO HT JM PR BS BB TT AG DM GD KN LC VC AW CW SX KY TC VG VI AI MS GP MQ BL MF BQ").split(" "));

  function colorRegion(ap) {
    if (!ap) return "OT";
    if (MENA.has(ap.cc)) return "ME";
    if (ap.cont === "SA") return "LA";
    if (ap.cont === "NA") return LATIN_NA.has(ap.cc) ? "LA" : "NA";
    if (ap.cont === "AF" || ap.cont === "EU" || ap.cont === "AS" || ap.cont === "OC") return ap.cont;
    return "OT";
  }

  function routeColorKey(route) {
    const idx = (route.flags & 4) ? route.ib : route.ia;
    return colorRegion(pack.airports[idx]);
  }

  const REGIONS = [
    ["", "All regions"],
    ["AF", "Africa"],
    ["AS", "Asia"],
    ["EU", "Europe"],
    ["NA", "North America"],
    ["SA", "South America"],
    ["OC", "Oceania"],
    ["AN", "Antarctica"],
  ];

  if (root.GSX_REGISTRY && Array.isArray(root.GSX_REGISTRY.layers)) {
    if (!root.GSX_REGISTRY.layers.some(function (layer) { return layer.key === KEY; })) {
      root.GSX_REGISTRY.layers.push({
        key: KEY,
        name: NAME,
        group: "transportation",
        sub: "",
        kind: KIND,
        color: LINE,
        desc: DESC,
        credit: REGISTRY_CREDIT,
      });
    }
  }

  let packPromise = null;
  let pack = null;
  let state = null;

  function asBuffer(input) {
    if (input instanceof ArrayBuffer) return input;
    return input.buffer.slice(input.byteOffset, input.byteOffset + input.byteLength);
  }

  function textAt(bytes, start, length) {
    return new TextDecoder("utf-8").decode(bytes.subarray(start, start + length));
  }

  // FPR1 little-endian. See scripts/flight-paths/build_flight_paths.py encode_binary.
  function decode(input) {
    const buffer = asBuffer(input);
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 15 || String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== "FPR1") {
      throw new Error("not a flight-paths pack");
    }
    let off = 4;
    const version = view.getUint8(off); off += 1;
    if (version !== 1) throw new Error("unsupported flight-paths pack");
    const stepKm = view.getUint16(off, true); off += 2;
    const nAirports = view.getUint16(off, true); off += 2;
    const nAirlines = view.getUint16(off, true); off += 2;
    const nRoutes = view.getUint32(off, true); off += 4;
    const airports = new Array(nAirports);
    for (let i = 0; i < nAirports; i += 1) {
      const iata = String.fromCharCode(bytes[off], bytes[off + 1], bytes[off + 2]);
      off += 3;
      const nameLen = view.getUint16(off, true); off += 2;
      const name = textAt(bytes, off, nameLen); off += nameLen;
      const cityLen = view.getUint16(off, true); off += 2;
      const city = textAt(bytes, off, cityLen); off += cityLen;
      const cc = String.fromCharCode(bytes[off], bytes[off + 1]).trim();
      const cont = String.fromCharCode(bytes[off + 2], bytes[off + 3]);
      const lat = view.getInt32(off + 4, true) / 1000;
      const lon = view.getInt32(off + 8, true) / 1000;
      off += 12;
      airports[i] = { iata: iata, name: name, city: city, cc: cc, cont: cont, lat: lat, lon: lon };
    }
    const airlines = new Array(nAirlines);
    for (let i = 0; i < nAirlines; i += 1) {
      const nameLen = view.getUint16(off, true); off += 2;
      airlines[i] = textAt(bytes, off, nameLen);
      off += nameLen;
    }
    const routes = new Array(nRoutes);
    for (let r = 0; r < nRoutes; r += 1) {
      const ia = view.getUint16(off, true);
      const ib = view.getUint16(off + 2, true);
      const km = view.getUint16(off + 4, true);
      const tier = view.getUint8(off + 6);
      const flags = view.getUint8(off + 7);
      const extra = view.getUint8(off + 8);
      const nAir = view.getUint8(off + 9);
      off += 10;
      const al = new Array(nAir);
      for (let j = 0; j < nAir; j += 1) {
        al[j] = view.getUint16(off, true);
        off += 2;
      }
      const nSeg = view.getUint8(off); off += 1;
      const segs = new Array(nSeg);
      for (let s = 0; s < nSeg; s += 1) {
        const npts = view.getUint16(off, true);
        let lon = view.getInt32(off + 2, true);
        let lat = view.getInt32(off + 6, true);
        off += 10;
        const flat = new Array(npts * 2);
        flat[0] = lon / 1000;
        flat[1] = lat / 1000;
        for (let p = 1; p < npts; p += 1) {
          let dx = view.getInt16(off, true);
          let dy = view.getInt16(off + 2, true);
          off += 4;
          if (dx === -32768) {
            dx = view.getInt32(off, true);
            dy = view.getInt32(off + 4, true);
            off += 8;
          }
          lon += dx;
          lat += dy;
          flat[p * 2] = lon / 1000;
          flat[p * 2 + 1] = lat / 1000;
        }
        segs[s] = flat;
      }
      routes[r] = { ia: ia, ib: ib, km: km, tier: tier, flags: flags, extra: extra, al: al, segs: segs };
    }
    if (off !== buffer.byteLength) throw new Error("flight-paths pack has trailing bytes");
    return { v: version, stepKm: stepKm, airports: airports, airlines: airlines, routes: routes };
  }

  function ungzip(buf) {
    const u8 = new Uint8Array(buf);
    const gzipped = u8.length > 2 && u8[0] === 0x1f && u8[1] === 0x8b;
    if (!gzipped) return Promise.resolve(buf);
    if (typeof root.DecompressionStream !== "function") {
      return Promise.reject(new Error("this browser cannot unzip the route file"));
    }
    const stream = new Blob([buf]).stream().pipeThrough(new root.DecompressionStream("gzip"));
    return new Response(stream).arrayBuffer();
  }

  function loadPack() {
    if (pack) return Promise.resolve(pack);
    if (!packPromise) {
      packPromise = fetch(DATA).then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.arrayBuffer();
      }).then(ungzip).then(function (raw) {
        pack = decode(raw);
        return pack;
      });
      packPromise.catch(function () { packPromise = null; });
    }
    return packPromise;
  }

  function esc(api, value) {
    if (api && api.esc) return api.esc(value);
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function placeLine(airport) {
    const where = [airport.city, airport.cc].filter(Boolean).join(", ");
    return where ? airport.name + " (" + where + ")" : airport.name;
  }

  function airlineLine(route) {
    if (!route.al.length) return "Not in the 2014 list";
    const names = route.al.map(function (ix) { return pack.airlines[ix]; });
    let text = names.join(", ");
    if (route.extra) text += ", and " + route.extra + " more";
    return text;
  }

  function makeItem(route) {
    const from = pack.airports[route.ia];
    const to = pack.airports[route.ib];
    const seg = route.segs[0];
    const mid = Math.floor(seg.length / 4) * 2;
    const miles = Math.round(route.km * 0.621371);
    const direction = (route.flags & 1)
      ? "One way, " + from.iata + " to " + to.iata
      : "Both ways";
    return {
      xl: true,
      xlKey: KEY,
      layer: "xl:" + KEY,
      kind: NAME,
      name: from.iata + "\u2013" + to.iata,
      lat: seg[mid + 1],
      lon: seg[mid],
      facts: [
        ["From", placeLine(from)],
        ["To", placeLine(to)],
        ["Distance", route.km.toLocaleString("en-US") + " km (" + miles.toLocaleString("en-US") + " mi)"],
        ["Direction", direction],
        ["Airlines (OpenFlights, 2014)", airlineLine(route)],
      ],
    };
  }

  function popupHtml(item, opts, api) {
    const rows = (item.facts || []).map(function (pair) {
      return "<div><dt>" + esc(api, pair[0]) + "</dt><dd>" + esc(api, pair[1]) + "</dd></div>";
    }).join("");
    return "<br><dl class=\"nearby-facts gsx-facts fp-facts\">" + rows + "</dl>"
      + "<span class=\"gsx-card-credit\">" + esc(api, CARD_CREDIT) + "</span>";
  }

  // Flat Earth exposes GsaFlatEarth.isActive() and toggles the "gs-flat-earth"
  // class on <html>; a MutationObserver on that class calls onFlatChange.
  function flatActive() {
    const flat = root.GsaFlatEarth;
    if (flat && typeof flat.isActive === "function") {
      try { if (flat.isActive()) return true; } catch (err) { /* fall through */ }
    }
    if (flat && typeof flat.active === "function") {
      try { if (flat.active()) return true; } catch (err) { /* fall through */ }
    }
    try { return document.documentElement.classList.contains("gs-flat-earth"); } catch (err) { return false; }
  }

  // Flat Earth disc: densify each stored segment along its great circle in the
  // spherical AEQD projection and split it at the South Pole seam. Returns groups
  // of lon/lat Cartesian3 (Cesium projects them onto the disc, tilted or not).
  function flatGroups(route, Cesium) {
    // Height above the disc: the flat basemap tile meshes sit about 1 m above the
    // map plane, so lines at height 0 would be hidden under them (flat-earth-mode
    // lifts its own lines 8 m for the same reason).
    // (The 2.5D tilt spreads depth, but tiles stay under the app overlays, so the
    // same lift holds when the disc is tilted.)
    const H = 8;
    const toCarts = function (flatLL) {
      const out = [];
      for (let i = 0; i < flatLL.length; i += 2) out.push(Cesium.Cartesian3.fromDegrees(flatLL[i], flatLL[i + 1], H));
      return out;
    };
    const G = root.GsaFlatEarth && root.GsaFlatEarth.geom;
    const P = root.GsaFlatEarth && root.GsaFlatEarth.proj;
    const out = [];
    for (let s = 0; s < route.segs.length; s += 1) {
      const seg = route.segs[s];
      if (!G || !P || typeof G.densifyLine !== "function") {
        out.push(toCarts(seg));
        continue;
      }
      const lls = [];
      for (let i = 0; i < seg.length; i += 2) lls.push({ lon: seg[i], lat: seg[i + 1] });
      let dense;
      try { dense = G.densifyLine(lls, { tol: 2500, maxStepDeg: 1.5 }); } catch (err) { dense = lls; }
      let run = [];
      let prev = null;
      for (let k = 0; k < dense.length; k += 1) {
        const ll = dense[k];
        if (ll.lat <= -89.9999) {
          if (run.length >= 4) out.push(toCarts(run));
          run = [];
          prev = null;
          continue;
        }
        if (prev) {
          const a = P.forward(prev.lon, prev.lat);
          const b = P.forward(ll.lon, ll.lat);
          const jump = Math.hypot(b.x - a.x, b.y - a.y) > P.RIM * 0.5;
          let dLon = Math.abs(ll.lon - prev.lon) % 360;
          if (dLon > 180) dLon = 360 - dLon;
          const seam = ll.lat < -80 && prev.lat < -80 && dLon > 90;
          if (jump || seam) {
            if (run.length >= 4) out.push(toCarts(run));
            run = [];
          }
        }
        run.push(ll.lon, ll.lat);
        prev = ll;
      }
      if (run.length >= 4) out.push(toCarts(run));
    }
    return out;
  }

  function positionsFor(route, flat) {
    const Cesium = root.Cesium;
    if (flat) return flatGroups(route, Cesium);
    return route.segs.map(function (seg) { return Cesium.Cartesian3.fromDegreesArray(seg); });
  }

  function cameraHeight() {
    try { return state.viewer.camera.positionCartographic.height; } catch (err) { return 2e7; }
  }

  function phoneSized() {
    try { return root.matchMedia("(max-width: 700px)").matches; } catch (err) { return false; }
  }

  function tierCapFor(height) {
    let cap = 5;
    if (height > 8e6) cap = 1;
    else if (height > 3.5e6) cap = 2;
    else if (height > 1.2e6) cap = 3;
    else if (height > 4e5) cap = 4;
    // Tier 2 is already 12,771 lines, past the phone budget. Stay on tier 1
    // until the person turns on More routes.
    if (phoneSized() && !state.more && cap > 1) cap = 1;
    return cap;
  }

  function routeWanted(route, cap) {
    if (route.tier > cap) return false;
    if (state.hubs && (route.flags & 2) === 0) return false;
    if (state.region) {
      const from = pack.airports[route.ia];
      const to = pack.airports[route.ib];
      if (from.cont !== state.region && to.cont !== state.region) return false;
    }
    return true;
  }

  function clearHighlight() {
    if (!state || !state.hiRec) return;
    const lines = state.hiRec.lines;
    for (let i = 0; i < lines.length; i += 1) {
      lines[i].material = state.hiRec.mat || state.mat;
      lines[i].width = WIDTH;
    }
    state.hiRec = null;
  }

  function highlight(item) {
    if (!state) return;
    if (state.hiRec && state.hiRec.item === item) return;
    clearHighlight();
    if (!item) return;
    const found = state.byItem.get(item);
    if (!found) return;
    for (let i = 0; i < found.lines.length; i += 1) {
      found.lines[i].material = state.hiMat;
      found.lines[i].width = HI_WIDTH;
    }
    state.hiRec = found;
    requestRender();
  }

  function requestRender() {
    const scene = state && state.viewer && state.viewer.scene;
    if (scene && scene.requestRender) scene.requestRender();
  }

  function buildRoute(index, route, flat) {
    const item = makeItem(route);
    const mat = state.mats[routeColorKey(route)] || state.mat;
    const lines = [];
    const groups = positionsFor(route, flat);
    if (flat) state.flatPts += groups.reduce(function (n, g) { return n + g.length; }, 0);
    for (let i = 0; i < groups.length; i += 1) {
      if (!groups[i] || groups[i].length < 2) continue;
      lines.push(state.coll.add({
        positions: groups[i],
        width: WIDTH,
        material: mat,
        id: item,
        show: true,
      }));
    }
    const rec = { lines: lines, item: item, mat: mat };
    state.built.set(index, rec);
    state.byItem.set(item, rec);
  }

  // On the disc the flat basemap tile records are scene primitives added after
  // this layer and are drawn in order, so they would paint over the routes.
  // Keep the route collection last while flat; put it back where it was on exit.
  function orderForFlat(flat) {
    const prims = state.viewer && state.viewer.scene && state.viewer.scene.primitives;
    const coll = state.coll;
    if (!prims || !coll || !prims.contains || !prims.contains(coll)) return;
    try {
      if (flat) {
        if (state.orderIndex == null) {
          for (let i = 0; i < prims.length; i += 1) if (prims.get(i) === coll) { state.orderIndex = i; break; }
        }
        if (prims.get(prims.length - 1) !== coll) prims.raiseToTop(coll);
      } else if (state.orderIndex != null) {
        let cur = -1;
        for (let i = 0; i < prims.length; i += 1) if (prims.get(i) === coll) { cur = i; break; }
        for (let guard = 0; cur > state.orderIndex && guard < 5000; guard += 1) { prims.lower(coll); cur -= 1; }
        state.orderIndex = null;
      }
    } catch (err) { /* order is cosmetic */ }
  }

  function applyLod() {
    const cap = tierCapFor(cameraHeight());
    state.tierCap = cap;
    // Flat Earth: routes are drawn on the disc too (densified and seam-split).
    const flat = flatActive();
    if (flat !== !!state.flatBuilt) {
      state.flatBuilt = flat;
      clearHighlight();
      state.built.clear();
      state.byItem.clear();
      state.flatPts = 0;
      if (state.coll && state.coll.removeAll) state.coll.removeAll();
    }
    if (state.coll) state.coll.show = true;
    if (state.bar) state.bar.hidden = false;
    orderForFlat(flat);
    const routes = pack.routes;
    let shown = 0;
    for (let i = 0; i < routes.length; i += 1) {
      const route = routes[i];
      const show = routeWanted(route, cap);
      let rec = state.built.get(i);
      if (show && !rec) {
        buildRoute(i, route, flat);
        rec = state.built.get(i);
      }
      if (!rec) continue;
      for (let p = 0; p < rec.lines.length; p += 1) rec.lines[p].show = show;
      if (show) shown += 1;
    }
    state.shown = shown;
    if (state.hiRec) {
      const still = state.hiRec.lines.some(function (line) { return line.show; });
      if (!still) clearHighlight();
    }
  }

  function tierPhrase(cap) {
    if (cap <= 1) return "routes that touch the 50 busiest airports";
    if (cap === 2) return "routes that touch the 100 busiest airports";
    if (cap === 3) return "routes that touch the 200 busiest airports";
    if (cap === 4) return "routes that touch the 500 busiest airports";
    return "all saved routes";
  }

  function infoText() {
    let text = "Showing " + tierPhrase(state.tierCap) + ".";
    if (state.region) text += " Region filter is on.";
    if (state.hubs) text += " Major hubs only.";
    if (phoneSized() && !state.more) text += " On a phone, zoom stays on the busier routes until More routes is on.";
    return text;
  }

  function publish() {
    if (!state) return;
    state.s.count = state.shown;
    state.s.info = infoText();
    if (state.api && state.api.render) state.api.render(state.L.key);
    const zoom = state.bar && state.bar.querySelector("[data-fp-zoom]");
    if (zoom) zoom.textContent = tierPhrase(state.tierCap);
    requestRender();
  }

  function ensureCss() {
    if (typeof document === "undefined" || document.getElementById("fp-css")) return;
    const link = document.createElement("link");
    link.id = "fp-css";
    link.rel = "stylesheet";
    link.href = CSS;
    document.head.appendChild(link);
  }

  function mountBar() {
    const host = state.viewer.container || document.getElementById("cesium");
    if (!host) return;
    const bar = document.createElement("div");
    bar.className = "fp-bar";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Airline route filters");
    let html = "<span class=\"fp-label\">GLOBAL AIRLINE ROUTES</span><span class=\"fp-zoom\" data-fp-zoom></span>";
    for (let i = 0; i < REGIONS.length; i += 1) {
      const on = REGIONS[i][0] === "" ? "true" : "false";
      html += "<button type=\"button\" class=\"fp-chip\" data-fp-region=\"" + REGIONS[i][0] + "\" aria-pressed=\"" + on + "\">"
        + REGIONS[i][1] + "</button>";
    }
    html += "<button type=\"button\" class=\"fp-chip\" data-fp-hub aria-pressed=\"false\">Major hubs</button>";
    html += "<button type=\"button\" class=\"fp-chip fp-more\" data-fp-more aria-pressed=\"false\">More routes</button>";
    html += "<span class=\"fp-key\" aria-label=\"Route colours by region of the busier airport\"><span class=\"fp-key-title\">Colour: busier end</span>";
    for (let k = 0; k < PALETTE_ORDER.length; k += 1) {
      const entry = PALETTE[PALETTE_ORDER[k]];
      html += "<span class=\"fp-key-item\"><i class=\"fp-key-swatch\" style=\"background:" + entry[1] + "\" aria-hidden=\"true\"></i>" + entry[0] + "</span>";
    }
    html += "</span>";
    bar.innerHTML = html;
    bar.addEventListener("pointerdown", function (ev) { ev.stopPropagation(); });
    bar.addEventListener("click", onBarClick);
    host.appendChild(bar);
    state.bar = bar;
    const more = bar.querySelector("[data-fp-more]");
    if (more) more.hidden = !phoneSized();
  }

  function onBarClick(ev) {
    const region = ev.target.closest("[data-fp-region]");
    const hub = ev.target.closest("[data-fp-hub]");
    const more = ev.target.closest("[data-fp-more]");
    if (!state) return;
    if (region) {
      state.region = region.getAttribute("data-fp-region") || "";
      const chips = state.bar.querySelectorAll("[data-fp-region]");
      for (let i = 0; i < chips.length; i += 1) {
        chips[i].setAttribute("aria-pressed", chips[i] === region ? "true" : "false");
      }
    } else if (hub) {
      state.hubs = !state.hubs;
      hub.setAttribute("aria-pressed", state.hubs ? "true" : "false");
    } else if (more) {
      state.more = !state.more;
      more.setAttribute("aria-pressed", state.more ? "true" : "false");
    } else {
      return;
    }
    applyLod();
    publish();
  }

  function onPreRender() {
    if (!state || !state.flatBuilt) return;
    const now = Date.now();
    if (now - (state.lastOrder || 0) < 250) return;
    state.lastOrder = now;
    orderForFlat(true);
  }

  function onCamera() {
    if (!state) return;
    const cap = tierCapFor(cameraHeight());
    if (cap !== state.tierCap) {
      applyLod();
      publish();
    }
  }

  function onFlatChange() {
    if (!state || !pack) return;
    const now = flatActive();
    if (now === state.flatWas) return;
    state.flatWas = now;
    applyLod();
    publish();
  }

  function canvasPoint(ev) {
    const rect = state.viewer.scene.canvas.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  function finePointer() {
    try { return root.matchMedia("(hover: hover) and (pointer: fine)").matches; } catch (err) { return false; }
  }

  function onPointerMove(ev) {
    if (!state || !finePointer()) return;
    if (cameraHeight() > 2e6) {
      if (state.hiRec) { clearHighlight(); requestRender(); }
      return;
    }
    const now = Date.now();
    if (now - state.lastHover < 120) return;
    state.lastHover = now;
    highlight(nearest(canvasPoint(ev)));
  }

  function deltaLon(a, b) {
    let d = Math.abs(a - b) % 360;
    if (d > 180) d = 360 - d;
    return d;
  }

  function nearBox(lat, lon, route, span) {
    const from = pack.airports[route.ia];
    const to = pack.airports[route.ib];
    if (Math.abs(from.lat - lat) <= span && deltaLon(from.lon, lon) <= span) return true;
    if (Math.abs(to.lat - lat) <= span && deltaLon(to.lon, lon) <= span) return true;
    const seg = route.segs[0];
    const mid = Math.floor(seg.length / 4) * 2;
    return Math.abs(seg[mid + 1] - lat) <= span && deltaLon(seg[mid], lon) <= span;
  }

  function clickLatLon(position) {
    const Cesium = root.Cesium;
    const flat = root.GsaFlatEarth;
    if (flatActive() && flat && typeof flat.lonLatAt === "function") {
      try {
        const ll = flat.lonLatAt(position);
        if (ll && Number.isFinite(ll.lat) && Number.isFinite(ll.lon)) return ll;
      } catch (err) { /* fall through */ }
    }
    try {
      const cart = state.viewer.camera.pickEllipsoid(position, Cesium.Ellipsoid.WGS84);
      if (!cart) return null;
      const c = Cesium.Cartographic.fromCartesian(cart);
      return { lat: Cesium.Math.toDegrees(c.latitude), lon: Cesium.Math.toDegrees(c.longitude) };
    } catch (err) {
      return null;
    }
  }

  // Thin lines miss drillPick. Test vertices of visible routes near the click.
  function nearest(position) {
    if (!state || !pack || !position || !root.Cesium) return null;
    const here = clickLatLon(position);
    if (!here) return null;
    const Cesium = root.Cesium;
    const height = cameraHeight();
    const span = height > 8e6 ? 25 : height > 3e6 ? 12 : height > 1e6 ? 5 : height > 3e5 ? 2 : 0.8;
    const coarse = height > 3e6;
    const ST = Cesium.SceneTransforms;
    const toWin = ST.worldToWindowCoordinates || ST.wgs84ToWindowCoordinates;
    const scene = state.viewer.scene;
    let best = null;
    let bestD = 14 * 14;
    const routes = pack.routes;
    for (let i = 0; i < routes.length; i += 1) {
      const rec = state.built.get(i);
      if (!rec || !rec.lines.length || !rec.lines[0].show) continue;
      if (!nearBox(here.lat, here.lon, routes[i], span)) continue;
      const segs = routes[i].segs;
      for (let s = 0; s < segs.length; s += 1) {
        const seg = segs[s];
        // Zoomed out, the line is short on screen: the middle vertex is enough.
        // Closer in, test every stored vertex (about one per 160 km).
        const start = coarse ? Math.floor(seg.length / 4) * 2 : 0;
        const step = coarse ? seg.length : 2;
        for (let k = start; k < seg.length; k += step) {
          const projected = toWin(scene, Cesium.Cartesian3.fromDegrees(seg[k], seg[k + 1], 0));
          if (!projected) continue;
          const dx = projected.x - position.x;
          const dy = projected.y - position.y;
          const dist = dx * dx + dy * dy;
          if (dist < bestD) {
            bestD = dist;
            best = rec.item;
          }
        }
      }
    }
    return best;
  }

  function unbind() {
    if (!state) return;
    if (state.flatWatch) { state.flatWatch.disconnect(); state.flatWatch = null; }
    const camera = state.viewer && state.viewer.camera;
    if (camera && state.onCamera) camera.changed.removeEventListener(state.onCamera);
    if (state.onPreRender && state.viewer) state.viewer.scene.preRender.removeEventListener(state.onPreRender);
    const canvas = state.viewer && state.viewer.scene && state.viewer.scene.canvas;
    if (canvas && state.onPointerMove) {
      canvas.removeEventListener("pointermove", state.onPointerMove);
      canvas.removeEventListener("pointerleave", state.onLeave);
    }
    if (state.onFlat) root.removeEventListener("gs-flat-earth-change", state.onFlat);
    if (state.onResize) root.removeEventListener("resize", state.onResize);
    if (state.bar) state.bar.remove();
  }

  async function add(L, s, api, token) {
    const Cesium = root.Cesium;
    const viewer = api.viewer();
    if (!Cesium || !viewer) throw new Error("map is not ready");
    ensureCss();
    const loaded = await loadPack();
    if (token !== s.token) return null;
    const coll = new Cesium.PolylineCollection();
    state = {
      coll: coll,
      mat: Cesium.Material.fromType("Color", { color: Cesium.Color.fromCssColorString(LINE).withAlpha(ALPHA) }),
      mats: (function () {
        const out = {};
        Object.keys(PALETTE).forEach(function (key) {
          out[key] = Cesium.Material.fromType("Color", { color: Cesium.Color.fromCssColorString(PALETTE[key][1]).withAlpha(ALPHA) });
        });
        return out;
      })(),
      hiMat: Cesium.Material.fromType("Color", { color: Cesium.Color.fromCssColorString("#f4e6c3").withAlpha(0.92) }),
      viewer: viewer,
      api: api,
      L: L,
      s: s,
      built: new Map(),
      byItem: new Map(),
      tierCap: 0,
      region: "",
      hubs: false,
      more: false,
      hiRec: null,
      bar: null,
      shown: 0,
      lastHover: 0,
      onCamera: null,
      onPointerMove: null,
      onLeave: null,
      onFlat: null,
      onResize: null,
    };
    mountBar();
    applyLod();
    if (token !== s.token) {
      unbind();
      coll.destroy();
      state = null;
      return null;
    }
    viewer.scene.primitives.add(coll);
    state.onCamera = onCamera;
    viewer.camera.changed.addEventListener(state.onCamera);
    state.onPreRender = onPreRender;
    viewer.scene.preRender.addEventListener(state.onPreRender);
    state.onPointerMove = onPointerMove;
    state.onLeave = function () { clearHighlight(); requestRender(); };
    if (viewer.scene.canvas) {
      viewer.scene.canvas.addEventListener("pointermove", state.onPointerMove);
      viewer.scene.canvas.addEventListener("pointerleave", state.onLeave);
    }
    state.onFlat = onFlatChange;
    state.flatWas = flatActive();
    root.addEventListener("gs-flat-earth-change", state.onFlat);
    if (typeof MutationObserver === "function") {
      state.flatWatch = new MutationObserver(onFlatChange);
      state.flatWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    }
    state.onResize = function () {
      const moreBtn = state && state.bar && state.bar.querySelector("[data-fp-more]");
      if (moreBtn) moreBtn.hidden = !phoneSized();
      if (!state) return;
      applyLod();
      publish();
    };
    root.addEventListener("resize", state.onResize);
    publish();
    return { coll: coll };
  }

  function remove(L, s, api) {
    const viewer = api && api.viewer ? api.viewer() : null;
    const coll = state && state.coll;
    unbind();
    state = null;
    const v = viewer || null;
    if (coll && v && !(v.isDestroyed && v.isDestroyed())) v.scene.primitives.remove(coll);
  }

  const loader = { add: add, remove: remove, popupHtml: popupHtml };

  // ------------------------------------------------------------------ noglobe.app wiring
  // Flat-only layer "flight-paths": the GLOBAL AIRLINE ROUTES row in the layers list.
  const NG = { on: false, token: 0, loading: null, cardOpen: false };
  function ngViewer() {
    try { if (root.GsaFlatEarth && root.GsaFlatEarth.viewer && root.GsaFlatEarth.viewer()) return root.GsaFlatEarth.viewer(); } catch (err) { /* not ready */ }
    try { if (root.GsaMap && root.GsaMap.viewer) return root.GsaMap.viewer(); } catch (err) { /* not ready */ }
    return null;
  }
  const ngApi = { viewer: ngViewer };
  function ngCard() { return document.getElementById("selected"); }
  function ngCloseCard() {
    if (!NG.cardOpen) return;
    NG.cardOpen = false;
    const box = ngCard();
    if (box && box.dataset.fpCard === "1") { box.hidden = true; delete box.dataset.fpCard; }
    clearHighlight();
  }
  function ngOpenCard(item) {
    const box = ngCard();
    const body = document.getElementById("selected-body");
    if (!box || !item) return;
    const html = "<b>" + esc(null, item.kind) + "</b> " + esc(null, item.name) + popupHtml(item, {}, null);
    if (body) body.innerHTML = html; else box.innerHTML = html;
    box.hidden = false;
    box.dataset.fpCard = "1";
    NG.cardOpen = true;
    highlight(item);
  }
  function ngOtherPinHit(position) {
    const v = ngViewer();
    if (!v) return false;
    let picks = [];
    try { picks = v.scene.drillPick(position, 12) || []; } catch (err) { picks = []; }
    return picks.some(function (p) {
      const o = p && p.id;
      if (!o) return false;
      if (root.Cesium && o instanceof root.Cesium.Entity) return !!(o.billboard || o.point || o.label);
      return !!(p.primitive && !(p.primitive instanceof root.Cesium.Polyline));
    });
  }
  function ngClick(click) {
    if (!NG.on || !state || !click || !click.position) return;
    if (root.GsaStreet && root.GsaStreet.active && root.GsaStreet.active()) return;
    if (root.GsaMeasure && root.GsaMeasure.active && root.GsaMeasure.active()) return;
    const item = ngOtherPinHit(click.position) ? null : nearest(click.position);
    if (!item) { ngCloseCard(); return; }
    // Let the map's own click handler finish (it closes cards on empty ground), then show ours.
    setTimeout(function () { if (NG.on) ngOpenCard(item); }, 0);
  }
  function ngBindClicks() {
    const v = ngViewer();
    if (!v || NG.clicks || !root.Cesium) return;
    NG.clicks = new root.Cesium.ScreenSpaceEventHandler(v.scene.canvas);
    NG.clicks.setInputAction(ngClick, root.Cesium.ScreenSpaceEventType.LEFT_CLICK);
    const close = document.getElementById("selected-close");
    if (close) close.addEventListener("click", function () { if (NG.cardOpen) { NG.cardOpen = false; const b = ngCard(); if (b) delete b.dataset.fpCard; clearHighlight(); } });
  }
  function ngOn() {
    if (NG.on) return;
    NG.on = true;
    const token = ++NG.token;
    const s = { token: token, count: 0, info: "" };
    NG.loading = add({ key: KEY }, s, ngApi, token).then(function () {
      if (!NG.on) { remove({ key: KEY }, s, ngApi); return; }
      ngBindClicks();
    }).catch(function (err) {
      console.warn("GLOBAL AIRLINE ROUTES", err);
    });
  }
  function ngOff() {
    if (!NG.on) return;
    NG.on = false;
    NG.token += 1;
    ngCloseCard();
    if (state) remove({ key: KEY }, {}, ngApi);
  }
  function ngRegister() {
    if (root.GsaFlatLayers && root.GsaFlatLayers.register) {
      root.GsaFlatLayers.register(KEY, { on: ngOn, off: ngOff });
    }
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ngRegister);
    else ngRegister();
  }

  root.GsaFlightPaths = {
    ngOn: ngOn, ngOff: ngOff,
    status: function () { return { on: NG.on, shown: state ? state.shown : 0, tierCap: state ? state.tierCap : 0, flat: state ? !!state.flatBuilt : null, lines: state && state.coll ? state.coll.length : 0, flatPts: state ? state.flatPts : 0 }; },
    key: KEY,
    loader: loader,
    nearest: nearest,
    decode: decode,
    // DISTANCE RULER airports (noglobe.app): the same saved pack, loaded once.
    loadPack: loadPack,
    colorRegion: colorRegion,
    routeColorKey: function (route) { return pack ? routeColorKey(route) : null; },
    palette: PALETTE,
    CARD_CREDIT: CARD_CREDIT,
  };
  if (root.GsaExtraLayers && root.GsaExtraLayers.register) {
    root.GsaExtraLayers.register(KIND, loader);
  }
})(typeof window !== "undefined" ? window : globalThis);
