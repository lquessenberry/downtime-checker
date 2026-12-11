/* Global Status · SPACE > GLOBAL UPCOMING LAUNCHES (live schedule).
 *
 * Rocket launches planned for the next 30 days, from The Space Devs Launch
 * Library 2 (version 2.3.0). The server keeps the list (launches.php, 30 minute
 * cache) and answers /api/launches. This page never calls The Space Devs; it
 * re-reads our own route every 30 minutes while the layer is on.
 *
 * One pin at each launch pad. A pad with several launches in the window is still
 * one pin; its card lists each launch with name, rocket, provider and time in UTC.
 * Pads with no coordinates are counted in the layer note and are not drawn.
 * Depth test is off, so cesium.js cullAircraftHorizon hides the pins the earth is
 * covering. Cards use the shared #selected box with on-screen text only: no links.
 */
(function (root) {
  const KEY = "launches";
  const KEYS = [KEY];
  const URL = "/api/launches";
  const LABEL = "GLOBAL UPCOMING LAUNCHES";
  const REFRESH_MS = 30 * 60 * 1000;
  const PIN = "#b794f6";
  const PIN_DIM = "#8f7bc4";
  const OUTLINE = "#1a1d27";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  let ctx = null;
  let pack = null;
  let loading = null;
  let timer = null;
  let lastShown = null;
  let source = null;
  const st = { on: false, ready: false, error: "", count: null };

  function hidden() { return Boolean(root.gsProbeHidden && root.gsProbeHidden(KEY)); }
  function shown() { return st.on && !hidden(); }
  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }
  function fmt(n) { return Number(n || 0).toLocaleString("en-US"); }
  function two(n) { return String(n).padStart(2, "0"); }
  // "Dec 18, 2026, 00:36 UTC"
  function utcTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}, ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`;
  }
  function utcDay(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
  }
  function launches() { return (pack && Array.isArray(pack.launches)) ? pack.launches : []; }
  function firm(l) { return l.status === "Go" || l.status === "In Flight" || l.status === "Hold"; }

  // One entry per pad, soonest launch first.
  function pads() {
    const by = new Map();
    for (const l of launches()) {
      if (typeof l.lat !== "number" || typeof l.lon !== "number") continue;
      const key = `${l.lat.toFixed(4)},${l.lon.toFixed(4)}`;
      if (!by.has(key)) by.set(key, { key, pad: l.pad, lat: l.lat, lon: l.lon, launches: [] });
      by.get(key).launches.push(l);
    }
    const list = Array.from(by.values());
    for (const p of list) p.launches.sort((a, b) => String(a.net).localeCompare(String(b.net)));
    return list;
  }

  function countText() {
    if (!shown()) return "—";
    if (st.count == null) return "…";
    return fmt(st.count);
  }

  function render() {
    const note = document.querySelector(`[data-launches-note="${KEY}"]`);
    if (note) {
      note.hidden = !shown();
      if (shown()) {
        // On-screen credit only: no links that leave globalstatus.app.
        const bits = ["Source: The Space Devs Launch Library. Rocket launches planned for the next 30 days, one pin at each launch pad. The server checks about every 30 minutes."];
        if (st.ready) {
          const n = launches().length;
          bits.push(n ? `${fmt(n)} ${n === 1 ? "launch" : "launches"} on the map from ${fmt(pads().length)} ${pads().length === 1 ? "pad" : "pads"}` : "No launches with a known pad location in the next 30 days");
          const none = Number(pack && pack.noCoords) || 0;
          if (none) bits.push(`${fmt(none)} ${none === 1 ? "launch has" : "launches have"} no pad location and ${none === 1 ? "is" : "are"} not drawn`);
          if (pack && pack.stale) bits.push("Showing the last saved list; the schedule could not be refreshed");
          if (pack && pack.note) bits.push(esc(pack.note));
        }
        if (!st.ready && !st.error) bits.push("Loading…");
        if (st.error) bits.push(`<span class="sw-err">${esc(st.error)}</span>`);
        note.innerHTML = bits.join(" · ");
      }
    }
    if (ctx && ctx.setCount) ctx.setCount(KEY, countText());
    if (typeof root.gsSyncLayerGroups === "function") root.gsSyncLayerGroups();
    const host = document.getElementById("cesium");
    if (host) host.dataset[KEY] = String(source ? source.entities.values.length : 0);
  }

  function itemFrom(p) {
    const many = p.launches.length > 1;
    return {
      launches: true,
      layer: KEY,
      kind: many ? `UPCOMING LAUNCHES · ${p.launches.length}` : "UPCOMING LAUNCH",
      name: many ? `${p.pad || "Launch pad"}` : p.launches[0].name,
      lat: p.lat,
      lon: p.lon,
      place: p,
    };
  }

  function place() {
    const Cesium = root.Cesium;
    if (!source || !Cesium) return;
    source.entities.removeAll();
    source.show = shown();
    let total = 0;
    for (const p of pads()) {
      total += p.launches.length;
      const soon = p.launches[0];
      const entity = source.entities.add({
        name: p.pad || "Launch pad",
        position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat, 0),
        // Depth test is off so pins show at globe distance; cesium.js
        // cullAircraftHorizon hides the ones the earth is covering.
        point: {
          pixelSize: firm(soon) ? 12 : 10,
          color: Cesium.Color.fromCssColorString(firm(soon) ? PIN : PIN_DIM).withAlpha(firm(soon) ? 1 : 0.8),
          outlineColor: Cesium.Color.fromCssColorString(OUTLINE),
          outlineWidth: 1.5,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        },
        label: {
          text: utcDay(soon.net),
          font: "bold 11px monospace",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -16),
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1.2e7),
        },
      });
      const item = itemFrom(p);
      entity._live = item;
      entity._launches = item;
    }
    st.count = total;
  }

  function applyPack(body) {
    pack = body && typeof body === "object" ? body : {};
    st.ready = true;
    st.error = pack.ok === false && !launches().length ? (pack.note || "The launch schedule is not available right now.") : "";
    place();
    render();
    if (lastShown) {
      const fresh = pads().find((p) => p.key === lastShown.place.key);
      if (fresh) lastShown = itemFrom(fresh);
    }
  }

  async function load() {
    const response = await fetch(`${URL}?t=${Math.floor(Date.now() / 60000)}`, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    let body;
    try { body = JSON.parse(text); } catch (err) { throw new Error("the server sent a page instead of data"); }
    applyPack(body);
  }

  function ensureLoaded(force) {
    if (pack && !force) return Promise.resolve();
    if (!loading) {
      loading = load()
        .catch((error) => {
          if (st.on) {
            st.error = `${LABEL}: ${error && error.message ? error.message : String(error)}. Switch it off and on to try again.`;
            if (!pack) st.ready = false;
            render();
          }
        })
        .finally(() => { loading = null; });
    }
    return loading;
  }

  function schedule() {
    if (st.on && !timer) timer = setInterval(() => ensureLoaded(true), REFRESH_MS);
    if (!st.on && timer) { clearInterval(timer); timer = null; }
  }

  function line(label, value) {
    return value ? `<br>${esc(label)}: ${esc(value)}` : "";
  }

  function launchHtml(l, withName) {
    let html = "";
    if (withName) html += `<br><b>${esc(l.name)}</b>`;
    html += line("Rocket", l.rocket);
    html += line("Provider", l.provider);
    html += line("Launch time", utcTime(l.net));
    if (l.status && l.status !== "Go") {
      const label = l.status === "TBD" ? "Date to be determined" : l.status === "TBC" ? "Date to be confirmed" : l.status;
      html += `<br>Status: ${esc(label)}`;
    }
    return html;
  }

  function popupHtml(item, opts) {
    if (!(opts && opts.list)) lastShown = item;
    const p = item.place || {};
    const list = Array.isArray(p.launches) ? p.launches : [];
    let html = "";
    html += line("Pad", p.pad);
    if (list.length === 1) {
      html += launchHtml(list[0], false);
    } else {
      for (const l of list) html += launchHtml(l, true);
    }
    html += "<br>Source: The Space Devs Launch Library";
    return html;
  }

  function hidePopup() {
    if (!lastShown) return;
    const box = document.getElementById("selected");
    if (box) box.hidden = true;
    lastShown = null;
  }

  function setActive(key, on) {
    if (key !== KEY) return;
    st.on = Boolean(on);
    if (source) source.show = shown();
    if (!st.on) hidePopup();
    schedule();
    if (st.on && !st.ready) {
      st.error = "";
      render();
      ensureLoaded().then(() => render());
    } else if (st.on) {
      place();
      if (pack && pack.fetchedAt && Date.now() - pack.fetchedAt * 1000 > REFRESH_MS) ensureLoaded(true);
    }
    render();
  }

  function sourceFor(key) { return key === KEY ? source : null; }

  function statusParts() {
    return shown() ? [st.count == null ? LABEL : `${LABEL} ${countText()}`] : [];
  }

  function init(options) {
    ctx = options;
    const v = viewer();
    const Cesium = root.Cesium;
    if (v && Cesium) {
      source = new Cesium.CustomDataSource(KEY);
      source.show = false;
      v.dataSources.add(source);
    }
    render();
  }

  root.GsaLaunches = { KEYS, init, setActive, sourceFor, popupHtml, statusParts, state: st, labels: { [KEY]: LABEL } };
})(typeof window !== "undefined" ? window : globalThis);
