/* Global Status · TRANSPORTATION > AVIATION ACCIDENTS & INCIDENTS (NTSB)
 *
 * Loaded on first toggle (live-feeds-loader.js registers a stub for kind
 * "aviation-history"). Data, all public domain:
 *   layers-data/aviation/index.json   per-year counts 1962-today + list of year files
 *   layers-data/aviation/yYYYY.json   mapped events for one year (fetched only when the
 *                                     year range or playback needs it)
 *   /api/aviation/recent              NTSB weekly updates since the bake, refreshed by the
 *                                     server poller at most once a day
 * The browser never calls NTSB or FAA. The only link in a card is the event's official
 * NTSB docket page, built from its NTSB number.
 *
 * Pins are one PointPrimitiveCollection, coloured and sized by highest injury. The
 * time panel filters by a year range and plays the range back month by month so crashes
 * accumulate; a bar chart shows events per year (1962-1981 are counts only, no
 * coordinates in NTSB PRE1982).
 */
(function (root) {
  "use strict";
  const BASE = "/layers-data/aviation/";
  const SEV = {
    F: { label: "Fatal", color: "#ff3b30", size: 7 },
    S: { label: "Serious injury", color: "#ff9f0a", size: 6 },
    M: { label: "Minor injury", color: "#ffd60a", size: 5 },
    N: { label: "No injury", color: "#64d2ff", size: 4 },
    I: { label: "Incident only", color: "#bf5af2", size: 4 },
    U: { label: "Not recorded", color: "#98989d", size: 3 },
  };
  const SEV_ORDER = ["F", "S", "M", "N", "I", "U"];
  const PART = {
    "91": "Part 91, general aviation", "91K": "Part 91K, fractional ownership", "91F": "Part 91F, special flight",
    "103": "Part 103, ultralight", "107": "Part 107, small drone", "121": "Part 121, airline",
    "125": "Part 125, large aircraft", "129": "Part 129, foreign air carrier", "133": "Part 133, external load",
    "135": "Part 135, commuter or on-demand", "137": "Part 137, agricultural", "PUBU": "Public use",
    "ARMF": "Armed forces", "NUSC": "Non-US, commercial", "NUSN": "Non-US, non-commercial",
  };
  const DOCKET = "https://data.ntsb.gov/Docket/?NTSBNumber=";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const S = {
    L: null, api: null, s: null, token: 0,
    index: null, years: new Map(), loading: new Map(), recent: null,
    coll: null, pts: [], dates: null, sevs: null,
    from: 0, to: 0, cursor: 0, minYear: 0, maxYear: 0, mappedFrom: 0,
    playing: false, timer: 0, speed: 1, panel: null, dirty: true, lastCam: "",
  };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  async function getJson(url) {
    const r = await fetch(url, { credentials: "omit" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }

  // ---------------------------------------------------------------- data
  function decodeYear(body) {
    const y = body.y;
    return body.r.map((r) => ({
      ntsb: r[0], y, mmdd: r[1], lat: r[2], lon: r[3], sev: r[4], type: r[5],
      make: body.mk[r[6]] || "", model: r[7], oper: r[8], phase: body.ph[r[9]] || "",
      fatal: r[10], serious: r[11], minor: r[12], aircraft: r[13], part: r[14],
    }));
  }

  function loadYear(y) {
    if (S.years.has(y)) return Promise.resolve(S.years.get(y));
    if (S.loading.has(y)) return S.loading.get(y);
    const fn = S.index && S.index.files[String(y)];
    if (!fn) { S.years.set(y, []); return Promise.resolve([]); }
    const p = getJson(BASE + fn).then((b) => {
      const rows = decodeYear(b);
      S.years.set(y, rows);
      S.loading.delete(y);
      mergeRecent(y);
      return rows;
    }).catch((e) => { S.loading.delete(y); throw e; });
    S.loading.set(y, p);
    return p;
  }

  function mergeRecent(y) {
    if (!S.recent || !S.years.has(y)) return;
    const rows = S.years.get(y);
    const byNo = new Map(rows.map((r, i) => [r.ntsb, i]));
    for (const r of S.recent) {
      if (r.y !== y) continue;
      if (byNo.has(r.ntsb)) rows[byNo.get(r.ntsb)] = r;
      else { byNo.set(r.ntsb, rows.length); rows.push(r); }
    }
  }

  function decodeRecent(body) {
    const out = [];
    for (const r of (body && body.r) || []) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(r[1] || "");
      if (!m || !Number.isFinite(r[2]) || !Number.isFinite(r[3])) continue;
      out.push({ ntsb: r[0], y: +m[1], mmdd: +m[2] * 100 + +m[3], lat: r[2], lon: r[3], sev: r[4], type: r[5],
        make: r[6], model: r[7], oper: r[8], phase: r[9], fatal: r[10], serious: r[11], minor: r[12], aircraft: r[13], part: r[14], recent: true });
    }
    return out;
  }

  // ---------------------------------------------------------------- pins
  function key(r) { return r.y * 10000 + r.mmdd; }

  function rebuild() {
    const v = S.api.viewer();
    const Cesium = root.Cesium;
    if (!v || !Cesium) return;
    if (!S.coll) S.coll = v.scene.primitives.add(new Cesium.PointPrimitiveCollection());
    S.coll.removeAll();
    const outline = Cesium.Color.fromCssColorString("#0b1218").withAlpha(0.6);
    const colors = {};
    for (const k of SEV_ORDER) colors[k] = Cesium.Color.fromCssColorString(SEV[k].color);
    const rows = [];
    for (let y = Math.max(S.from, S.mappedFrom); y <= S.to; y += 1) {
      const list = S.years.get(y);
      if (list) for (const r of list) rows.push(r);
    }
    // Fatal last so they draw on top.
    rows.sort((a, b) => SEV_ORDER.indexOf(b.sev) - SEV_ORDER.indexOf(a.sev));
    S.pts = new Array(rows.length);
    S.dates = new Int32Array(rows.length);
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const sv = SEV[r.sev] || SEV.U;
      const item = { xl: true, xlKey: S.L.key, layer: "xl:" + S.L.key, kind: S.L.name, aviation: r,
        name: [r.make, r.model].filter(Boolean).join(" ") || "Aviation event", lat: r.lat, lon: r.lon };
      S.pts[i] = S.coll.add({
        position: Cesium.Cartesian3.fromDegrees(r.lon, r.lat, 0),
        color: colors[r.sev] || colors.U, pixelSize: sv.size, outlineColor: outline, outlineWidth: 0.5,
        disableDepthTestDistance: Number.POSITIVE_INFINITY, id: item,
      });
      S.dates[i] = key(r);
    }
    S.dirty = true;
    applyFilter();
  }

  function applyFilter() {
    const v = S.api && S.api.viewer();
    if (!v || !S.coll) return;
    const Cesium = root.Cesium;
    const lo = S.from * 10000;
    const hi = S.cursor;
    const flat = v.scene.mode !== Cesium.SceneMode.SCENE3D;
    const occ = applyFilter.occ || (applyFilter.occ = new Cesium.EllipsoidalOccluder(Cesium.Ellipsoid.WGS84));
    occ.cameraPosition = v.camera.positionWC;
    let shown = 0, fatal = 0, deaths = 0;
    for (let i = 0; i < S.pts.length; i += 1) {
      const d = S.dates[i];
      const inTime = d >= lo && d <= hi;
      const p = S.pts[i];
      p.show = inTime && (flat || occ.isPointVisible(p.position));
      if (inTime) {
        shown += 1;
        const r = p.id.aviation;
        if (r.sev === "F") { fatal += 1; deaths += r.fatal || 0; }
      }
    }
    S.counts = { shown, fatal, deaths };
    if (S.s) { S.s.count = shown; S.api.render(S.L.key); }
    S.dirty = false;
    renderPanel();
    if (v.scene.requestRender) v.scene.requestRender();
  }

  function onPreRender() {
    const v = S.api && S.api.viewer();
    if (!v || !S.coll) return;
    const c = v.camera.positionWC;
    const k = c.x.toFixed(0) + "," + c.y.toFixed(0) + "," + c.z.toFixed(0);
    if (k !== S.lastCam || S.dirty) { S.lastCam = k; applyFilter(); }
  }

  // ---------------------------------------------------------------- time
  async function ensureRange() {
    const tok = S.token;
    const need = [];
    for (let y = Math.max(S.from, S.mappedFrom); y <= S.to; y += 1) if (!S.years.has(y)) need.push(y);
    setStatus(need.length ? "Loading " + need.length + " year" + (need.length > 1 ? "s" : "") + "…" : "");
    // Newest first so the default view fills quickly; four requests at a time.
    need.reverse();
    for (let i = 0; i < need.length; i += 4) {
      await Promise.all(need.slice(i, i + 4).map(loadYear));
      if (tok !== S.token) return;
    }
    setStatus("");
    rebuild();
  }

  function setRange(from, to) {
    from = Math.max(S.minYear, Math.min(S.maxYear, Math.round(from)));
    to = Math.max(from, Math.min(S.maxYear, Math.round(to)));
    S.from = from; S.to = to;
    S.cursor = to * 10000 + 1231;
    return ensureRange();
  }

  function stepCursor() {
    let y = Math.floor(S.cursor / 10000), m = Math.floor((S.cursor % 10000) / 100);
    m += 1;
    if (m > 12) { m = 1; y += 1; }
    if (y > S.to) { pause(); S.cursor = S.to * 10000 + 1231; applyFilter(); return; }
    S.cursor = y * 10000 + m * 100 + 31;
    applyFilter();
  }

  function play() {
    if (S.playing) return;
    const endKey = S.to * 10000 + 1231;
    if (S.cursor >= endKey) S.cursor = Math.max(S.from, S.mappedFrom) * 10000 + 0;
    S.playing = true;
    const ms = Math.max(20, Math.round(160 / S.speed));
    S.timer = setInterval(stepCursor, ms);
    renderPanel();
  }

  function pause() {
    S.playing = false;
    if (S.timer) clearInterval(S.timer);
    S.timer = 0;
    renderPanel();
  }

  function seek(dateKey) {
    S.cursor = Math.max(S.from * 10000, Math.min(S.to * 10000 + 1231, dateKey | 0));
    applyFilter();
  }

  // ---------------------------------------------------------------- panel
  const CSS = `
.gs-av{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:40;width:min(560px,calc(100vw - 24px));
 background:rgba(7,11,16,.92);border:1px solid rgba(156,192,230,.35);border-radius:10px;color:#dfe8f1;font:12px/1.35 system-ui,sans-serif;
 padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.45);backdrop-filter:blur(6px)}
.gs-av[hidden]{display:none}
.gs-av h3{margin:0 0 6px;font-size:12px;letter-spacing:.08em;font-weight:700;color:#9cc0e6;display:flex;justify-content:space-between;align-items:center;gap:8px}
.gs-av h3 button{background:none;border:0;color:#9cc0e6;font-size:16px;cursor:pointer;padding:0 4px;line-height:1}
.gs-av-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.gs-av-play{background:#1d3348;border:1px solid #9cc0e6;color:#fff;border-radius:6px;padding:4px 10px;cursor:pointer;font-weight:700;min-width:74px}
.gs-av-date{font-variant-numeric:tabular-nums;font-weight:700;font-size:14px;min-width:78px}
.gs-av-range{display:grid;grid-template-columns:auto 1fr auto;gap:2px 6px;align-items:center;margin:6px 0}
.gs-av-range input{width:100%;accent-color:#9cc0e6}
.gs-av-stats{color:#b8c7d6}
.gs-av-stats b{color:#fff}
.gs-av-chart{display:block;width:100%;height:64px;margin:6px 0 2px;cursor:pointer}
.gs-av-legend{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:4px}
.gs-av-legend span{display:inline-flex;align-items:center;gap:4px}
.gs-av-legend i{width:9px;height:9px;border-radius:50%;display:inline-block}
.gs-av-credit{margin-top:4px;color:#8a9bab;font-size:11px}
.gs-av-status{color:#ffd60a}
.gs-av select{background:#0e1823;color:#dfe8f1;border:1px solid #33475a;border-radius:4px}
.gs-av-min .gs-av-body{display:none}
@media (max-width:600px){.gs-av{bottom:8px;padding:8px 10px;font-size:11px}.gs-av-chart{height:48px}.gs-av-credit{display:none}.gs-av-short{display:block}}
.gs-av-short{display:none;margin-top:4px;color:#8a9bab;font-size:11px}
.gs-av-card a{color:#9cc0e6}
.gs-av-facts{display:block;margin:2px 0}.gs-av-facts div{display:block;margin:1px 0}
.gs-av-facts dt{display:inline;color:var(--dim,#8a9bab)}.gs-av-facts dt::after{content:": "}
.gs-av-facts dd{display:inline;margin:0;color:var(--text,#dfe8f1)}
`;

  function ensurePanel() {
    if (S.panel) return S.panel;
    if (!document.getElementById("gs-av-css")) {
      const st = document.createElement("style");
      st.id = "gs-av-css";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const p = document.createElement("section");
    p.className = "gs-av";
    p.id = "gs-aviation-panel";
    p.setAttribute("aria-label", "Aviation accidents over time");
    p.innerHTML = `
<h3><span>AVIATION ACCIDENTS · NTSB</span><span><button type="button" data-av-min aria-label="Minimise">–</button><button type="button" data-av-close aria-label="Turn off the layer">×</button></span></h3>
<div class="gs-av-body">
 <div class="gs-av-row">
  <button type="button" class="gs-av-play" data-av-play>▶ Play</button>
  <span class="gs-av-date" data-av-date>—</span>
  <label>Speed <select data-av-speed><option value="0.5">½×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></label>
  <span class="gs-av-status" data-av-status></span>
 </div>
 <div class="gs-av-range">
  <span>From</span><input type="range" data-av-from aria-label="First year"><b data-av-from-l></b>
  <span>To</span><input type="range" data-av-to aria-label="Last year"><b data-av-to-l></b>
 </div>
 <div class="gs-av-stats" data-av-stats></div>
 <canvas class="gs-av-chart" data-av-chart width="1100" height="128" role="img" aria-label="Events per year"></canvas>
 <div class="gs-av-legend">${SEV_ORDER.map((k) => `<span><i style="background:${SEV[k].color}"></i>${esc(SEV[k].label)}</span>`).join("")}</div>
 <div class="gs-av-credit" data-av-credit></div>
 <div class="gs-av-short">Data: NTSB aviation accident database (public domain)</div>
</div>`;
    document.body.appendChild(p);
    p.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-av-play]")) { S.playing ? pause() : play(); }
      else if (ev.target.closest("[data-av-close]")) { if (root.GsaExtraLayers) root.GsaExtraLayers.setActive(S.L.key, false); }
      else if (ev.target.closest("[data-av-min]")) { p.classList.toggle("gs-av-min"); }
    });
    p.querySelector("[data-av-speed]").addEventListener("change", (ev) => {
      S.speed = Number(ev.target.value) || 1;
      if (S.playing) { pause(); play(); }
    });
    const fromEl = p.querySelector("[data-av-from]"), toEl = p.querySelector("[data-av-to]");
    for (const el of [fromEl, toEl]) {
      el.min = S.minYear; el.max = S.maxYear; el.step = 1;
      el.addEventListener("input", () => {
        let a = Number(fromEl.value), b = Number(toEl.value);
        if (a > b) { if (el === fromEl) b = a; else a = b; }
        fromEl.value = a; toEl.value = b;
        p.querySelector("[data-av-from-l]").textContent = a;
        p.querySelector("[data-av-to-l]").textContent = b;
      });
      el.addEventListener("change", () => { pause(); setRange(Number(fromEl.value), Number(toEl.value)); });
    }
    const chart = p.querySelector("[data-av-chart]");
    chart.addEventListener("click", (ev) => {
      const r = chart.getBoundingClientRect();
      const y = S.minYear + Math.floor(((ev.clientX - r.left) / r.width) * (S.maxYear - S.minYear + 1));
      if (y >= S.from && y <= S.to) { pause(); seek(y * 10000 + 1231); }
    });
    S.panel = p;
    return p;
  }

  function setStatus(t) {
    const el = S.panel && S.panel.querySelector("[data-av-status]");
    if (el) el.textContent = t || "";
  }

  function drawChart() {
    const c = S.panel.querySelector("[data-av-chart]");
    const ctx = c.getContext && c.getContext("2d");
    if (!ctx || !S.index) return;
    const W = c.width, H = c.height, years = S.index.years;
    const n = S.maxYear - S.minYear + 1;
    const bw = W / n;
    const max = Math.max(1, ...years.map((y) => y.total));
    ctx.clearRect(0, 0, W, H);
    const cy = Math.floor(S.cursor / 10000);
    for (const yr of years) {
      const x = (yr.y - S.minYear) * bw;
      const inRange = yr.y >= S.from && yr.y <= S.to;
      const played = yr.y <= cy;
      let top = H - 14;
      for (const k of SEV_ORDER) {
        const h = ((yr[k] || 0) / max) * (H - 18);
        if (!h) continue;
        ctx.globalAlpha = inRange ? (played ? 1 : 0.4) : 0.15;
        ctx.fillStyle = SEV[k].color;
        ctx.fillRect(x + 0.5, top - h, Math.max(1, bw - 1.5), h);
        top -= h;
      }
      if (!yr.mapped) { ctx.globalAlpha = 0.5; ctx.fillStyle = "#0b1218"; ctx.fillRect(x + 0.5, H - 14, Math.max(1, bw - 1.5), 2); }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#8a9bab";
    ctx.font = "18px system-ui, sans-serif";
    for (const y of [S.minYear, 1982, 2000, S.maxYear]) {
      const x = (y - S.minYear) * bw;
      ctx.fillText(String(y), Math.min(W - 44, Math.max(0, x)), H - 0);
    }
    if (cy >= S.minYear) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect((cy - S.minYear + 1) * bw - 1, 0, 2, H - 14);
    }
  }

  function renderPanel() {
    if (!S.panel || !S.index) return;
    const p = S.panel;
    const y = Math.floor(S.cursor / 10000), m = Math.floor((S.cursor % 10000) / 100);
    const atEnd = !S.playing && S.cursor >= S.to * 10000 + 1231;
    p.querySelector("[data-av-date]").textContent = atEnd ? "Through " + y : (m >= 1 && m <= 12 ? MONTHS[m - 1] + " " : "") + y;
    p.querySelector("[data-av-play]").textContent = S.playing ? "❚❚ Pause" : "▶ Play";
    const fromEl = p.querySelector("[data-av-from]"), toEl = p.querySelector("[data-av-to]");
    if (document.activeElement !== fromEl) fromEl.value = S.from;
    if (document.activeElement !== toEl) toEl.value = S.to;
    p.querySelector("[data-av-from-l]").textContent = S.from;
    p.querySelector("[data-av-to-l]").textContent = S.to;
    const c = S.counts || { shown: 0, fatal: 0, deaths: 0 };
    let tot = 0, totF = 0, deaths = 0;
    for (const yr of S.index.years) if (yr.y >= S.from && yr.y <= Math.min(S.to, y)) { tot += yr.total; totF += yr.F || 0; deaths += yr.fatalities || 0; }
    p.querySelector("[data-av-stats]").innerHTML =
      `On the map: <b>${c.shown.toLocaleString("en-US")}</b> events, <b>${c.fatal.toLocaleString("en-US")}</b> fatal. ` +
      `NTSB totals ${esc(S.from)}–${esc(Math.min(S.to, y))}: <b>${tot.toLocaleString("en-US")}</b> events, <b>${totF.toLocaleString("en-US")}</b> fatal, <b>${deaths.toLocaleString("en-US")}</b> deaths.` +
      (S.from < S.mappedFrom ? ` <span>Before ${S.mappedFrom}: counts only, no coordinates.</span>` : "");
    p.querySelector("[data-av-credit]").textContent = (S.L && S.L.credit) || "";
    drawChart();
  }

  // ---------------------------------------------------------------- card
  function popupHtml(item) {
    const r = item.aviation;
    if (!r) return "";
    const mm = Math.floor(r.mmdd / 100), dd = r.mmdd % 100;
    const date = (mm >= 1 && mm <= 12 ? (dd ? dd + " " : "") + MONTHS[mm - 1] + " " : "") + r.y;
    const facts = [
      ["Date", date],
      ["Event", (r.type === "I" ? "Incident" : "Accident") + " · " + ((SEV[r.sev] || SEV.U).label)],
      ["Aircraft", [r.make, r.model].filter(Boolean).join(" ") + (r.aircraft > 1 ? " (+" + (r.aircraft - 1) + " more aircraft)" : "")],
      ["Operator", r.oper],
      ["Operating rule", PART[r.part] || (r.part ? "Part " + r.part : "")],
      ["Flight phase", r.phase],
      ["Fatalities", r.sev === "F" && !r.fatal ? "Fatal; the count is not in the NTSB record yet" : String(r.fatal || 0)],
      ["Serious injuries", String(r.serious || 0)],
      ["Minor injuries", String(r.minor || 0)],
      ["NTSB number", r.ntsb],
    ].filter((f) => f[1]);
    const out = [];
    out.push(`<dl class="gs-av-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`);
    if (/^[A-Z0-9]{6,14}$/.test(r.ntsb || "")) {
      out.push(`<span class="gs-av-card"><a href="${DOCKET}${encodeURIComponent(r.ntsb)}" target="_blank" rel="noopener noreferrer">Official NTSB docket</a></span>`);
    }
    out.push(`<span class="gsx-card-credit">${esc(r.recent ? "NTSB weekly update (preliminary, may change)" : "NTSB aviation accident database")} · public domain</span>`);
    return out.map((x) => "<br>" + x).join("");
  }

  // ---------------------------------------------------------------- loader
  const loader = {
    async add(L, s, api, token) {
      S.L = L; S.api = api; S.s = s; S.token += 1;
      const tok = S.token;
      if (!S.index) S.index = await getJson((L.url && /^\/[a-z0-9/_.-]+$/i.test(L.url)) ? L.url : BASE + "index.json");
      if (tok !== S.token) return null;
      const ys = S.index.years.map((y) => y.y);
      S.minYear = Math.min(...ys); S.maxYear = Math.max(...ys);
      S.mappedFrom = Math.min(...Object.keys(S.index.files).map(Number));
      if (!S.recent) {
        try { S.recent = decodeRecent(await getJson(S.index.recent || "/api/aviation/recent")); }
        catch (e) { S.recent = []; }
        for (const r of S.recent) if (r.y > S.maxYear) S.maxYear = r.y;
        for (const y of S.years.keys()) mergeRecent(y);
      }
      ensurePanel().hidden = false;
      const v = api.viewer();
      if (v && !S.hooked) { v.scene.preRender.addEventListener(onPreRender); S.hooked = true; }
      const def = Number(L.default_years) || 10;
      await setRange(S.from || (S.maxYear - def + 1), S.to || S.maxYear);
      if (tok !== S.token) return null;
      return { coll: S.coll };
    },
    remove() {
      S.token += 1;
      pause();
      const v = S.api && S.api.viewer();
      if (S.coll && v && !v.isDestroyed()) { v.scene.primitives.remove(S.coll); }
      if (v && S.hooked && !v.isDestroyed()) v.scene.preRender.removeEventListener(onPreRender);
      S.hooked = false;
      S.coll = null; S.pts = []; S.dates = null;
      if (S.panel) S.panel.hidden = true;
    },
    popupHtml,
  };

  root.GsaAviation = {
    loader, popupHtml, play, pause, seek, setRange,
    state: () => ({ from: S.from, to: S.to, cursor: S.cursor, playing: S.playing, counts: S.counts, loadedYears: Array.from(S.years.keys()).sort(), minYear: S.minYear, maxYear: S.maxYear, mappedFrom: S.mappedFrom, recent: S.recent ? S.recent.length : null }),
    // Screen position of a visible pin (QA / Playwright).
    visiblePin() {
      const v = S.api && S.api.viewer();
      if (!v || !S.coll) return null;
      const ST = root.Cesium.SceneTransforms;
      const toWin = ST.worldToWindowCoordinates || ST.wgs84ToWindowCoordinates;
      const rect = v.scene.canvas.getBoundingClientRect();
      for (let i = S.pts.length - 1; i >= 0; i -= 1) {
        const p = S.pts[i];
        if (!p.show) continue;
        const w = toWin(v.scene, p.position);
        if (!w || w.x < 60 || w.y < 60 || w.x > rect.width - 60 || w.y > rect.height - 260) continue;
        return { x: rect.left + w.x, y: rect.top + w.y, ntsb: p.id.aviation.ntsb };
      }
      return null;
    },
    _decodeYear: decodeYear, _decodeRecent: decodeRecent,
  };
})(window);
