/* Global Status · LIVE CAMS category
 *
 * Public road, city, border and volcano cameras from the agencies that run them
 * (live-cams.php caches each list on our server). A layer's list is fetched only
 * when its switch is first turned on. Pins never group (GsaCluster.settings in
 * cluster.js); overlapping pins open a list. Tap a camera for the
 * shared pin card (#selected: scrolls, × close)
 * with the live video (HLS via hls.js, or the agency's MP4 clip) or a snapshot
 * that refreshes on its own. Cards are plain text: no links of any kind.
 * Original code for Global Status App.
 */
(function (root) {
  "use strict";
  const LAYERS = [
    { key: "ushighways", name: "US HIGHWAYS", color: "#60a5fa", desc: "California, Virginia, Minnesota, Maryland, Louisiana, Hawaii, Iowa, Illinois, Missouri and Delaware highway cameras" },
    { key: "uscity", name: "US CITY CAMERAS", color: "#38bdf8", desc: "New York City, Seattle, Austin and Baton Rouge traffic cameras" },
    { key: "canada", name: "CANADA ROADS", color: "#a5b4fc", desc: "DriveBC highways, Calgary and Toronto city cameras" },
    { key: "canada511", name: "CANADA 511 CAMERAS", color: "#c4b5fd", file: "/geo/cams/canada-511-index.json?v=20261205aa19", credit: "Provincial 511 lists", desc: "Camera records from the official Ontario, Alberta, Manitoba, Nova Scotia, Newfoundland and Labrador, Yukon and Saskatchewan 511 camera lists, with the agency's own picture and a source line on every card" },
    { key: "europelists", name: "EUROPE CAMERA LISTS", color: "#fcd34d", file: "/geo/cams/europe-lists-index.json?v=20261205i1", credit: "Official national road agency lists", desc: "Camera records from official national road agency lists (Ireland: Transport Infrastructure Ireland; Luxembourg: Ponts et Chaussées; Catalonia: Servei Català de Trànsit), with the agency's own picture and a source line on every card" },
    { key: "uk", name: "UK ROADS (LONDON)", color: "#f9a8d4", desc: "Transport for London JamCams with short video clips" },
    { key: "europe", name: "EUROPE ROADS", color: "#fbbf24", desc: "Spain, Finland, Iceland, Norway and Hessen, Germany" },
    { key: "asiapac", name: "ASIA & PACIFIC ROADS", color: "#fdba74", desc: "Hong Kong, Singapore, New Zealand, Indonesia, Thailand and Keelung, Taiwan" },
    { key: "asiapaclists", name: "ASIA & PACIFIC CAMERA LISTS", color: "#fed7aa", file: "/geo/cams/asia-pac-lists-index.json?v=20261206nsw1", credit: "Official road agency lists", desc: "Camera records from official road agency open-data lists (Hiroshima Prefecture, Japan, and Transport for NSW, Australia), with the agency's own picture and a source line on every card" },
    { key: "border", name: "BORDER CROSSINGS", color: "#f87171", desc: "US-Mexico (San Ysidro, Otay Mesa, Calexico) and Canada-US (BC) crossings" },
    { key: "statedot", name: "STATE DOT CAMERAS", color: "#5eead4", file: "/geo/cams/index.json?v=20261205aa18", desc: "Camera records from the official state DOT and 511 camera lists, with a source line on every card" },
    { key: "volcano", name: "VOLCANO & NATURE", color: "#fb923c", desc: "USGS volcano webcams, NOAA ocean buoy cameras and NOAA Global Monitoring Laboratory observatory cameras" },
  ];
  const BYKEY = Object.fromEntries(LAYERS.map((l) => [l.key, l]));
  const KEYS = LAYERS.map((l) => l.key);
  // US-only master switch (ALL USA CAMS), under ALL LIVE CAMS. Covers the
  // state DOT files plus the US Highways and US Cities server adapters, not
  // VOLCANO & NATURE or the mixed US/Canada border layer. Load order is the
  // smaller lists first, then the big state DOT file. USA_KEEP is which pin
  // to keep when two US sources share a spot (state DOT cards are richer;
  // this also drops MN and LA overlap with the mndot and ladotd_511 adapters).
  const USA_KEYS = ["uscity", "ushighways", "statedot"];
  const USA_KEEP = ["statedot", "uscity", "ushighways"];
  const USA_KEYSET = Object.fromEntries(USA_KEYS.map((k) => [k, true]));
  const REFRESH_MS = 45000;
  const URLISH = /(https?:\/\/|www\.)\S*|tel:\S*/gi;

  const st = {}; // key -> { on, loading, error, cams, sources, token, prims }
  let ctx = null;
  let clusterer = null;
  let media = null; // { timer, hls, video }
  let usaWanted = false; // visitor turned ALL USA CAMS on, or every US layer is on
  let usaSnapshot = null; // layer-on map saved when the master is turned on
  let usaToken = 0; // cancels an in-flight progressive load or restore

  function S(key) { return st[key] || (st[key] = { on: false, loading: false, error: "", cams: null, sources: [], token: 0, prims: null }); }
  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function plain(v) { return String(v == null ? "" : v).replace(/<[^>]*>/g, " ").replace(URLISH, "").replace(/\s+/g, " ").trim(); }
  function esc(v) { return plain(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function attr(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function fmt(n) { return Number(n).toLocaleString("en-US"); }

  // ------------------------------------------------------------- sidebar + picker
  const USA_TITLE = "Turns on every United States traffic camera layer: state DOT lists, US highways and US cities. Cameras at the same spot from more than one source are shown once.";
  function usaButton(kind) {
    if (kind === "rail") {
      return `<button type="button" class="layer lc-rail-layer" data-lc-allusa="1" aria-pressed="false" title="${attr(USA_TITLE)}">` +
        `<span class="layer-name"><span class="swatch" style="background:#7dd3fc"></span> ALL USA CAMS</span>` +
        `<span class="layer-meta"><em data-lc-allusa-count>—</em><span class="switch" aria-hidden="true"></span></span></button>` +
        `<p class="sw-note lc-note" data-lc-allusa-note hidden></p>`;
    }
    return `<button type="button" class="welcome-xl lc-layer" data-lc-allusa="1" aria-pressed="false" title="${attr(USA_TITLE)}">` +
      `<span class="welcome-layer-name">ALL USA CAMS</span><em class="welcome-xl-count" data-lc-allusa-count>—</em>` +
      `<span class="switch" aria-hidden="true"></span></button>`;
  }
  function railHtml() {
    return usaButton("rail") + LAYERS.map((l) =>
      `<button type="button" class="layer lc-rail-layer" data-lc-toggle="${l.key}" aria-pressed="false" title="${attr(l.desc)}">` +
      `<span class="layer-name"><span class="swatch" style="background:${l.color}"></span> ${esc(l.name)}</span>` +
      `<span class="layer-meta"><em data-lc-count="${l.key}">—</em><span class="switch" aria-hidden="true"></span></span></button>` +
      `<p class="sw-note lc-note" data-lc-note="${l.key}" hidden></p>`).join("");
  }
  function pickerHtml() {
    return usaButton("picker") + LAYERS.map((l) => {
      return `<button type="button" class="welcome-xl lc-layer" data-welcome-lc="${l.key}" aria-pressed="false" title="${attr(l.desc)}">` +
        `<span class="welcome-layer-name">${esc(l.name)}</span><em class="welcome-xl-count" data-lc-count="${l.key}">—</em>` +
        `<span class="switch" aria-hidden="true"></span></button>`;
    }).join("") +
      `<p class="gsr-note lc-pnote" data-lc-ui>Public cameras from road agencies, cities and USGS. Lists load when a layer is switched on. Tap a cluster to zoom to those cameras, tap a camera to watch it.</p>`;
  }
  function buildRail() {
    const g = document.getElementById("group-livecams");
    if (g && !g.querySelector("[data-lc-toggle], [data-lc-allusa]")) g.insertAdjacentHTML("beforeend", railHtml());
    const rail = document.querySelector(".rail .live-overlays");
    if (rail && !rail.dataset.lcBound) {
      rail.dataset.lcBound = "1";
      rail.addEventListener("click", (ev) => {
        const usa = ev.target.closest("[data-lc-allusa]");
        if (usa) {
          ev.preventDefault();
          setAllUsa(!isAllUsaOn());
          return;
        }
        const b = ev.target.closest("[data-lc-toggle]");
        if (!b) return;
        ev.preventDefault();
        setActive(b.getAttribute("data-lc-toggle"), b.getAttribute("aria-pressed") !== "true");
      });
    }
  }

  function knownCount(key) {
    return root.GsaLayerCounts && typeof root.GsaLayerCounts.get === "function"
      ? root.GsaLayerCounts.get(key) : null;
  }
  function render() {
    for (const l of LAYERS) {
      const s = S(l.key);
      let label = "—";
      if (s.on) label = s.error ? "ERR" : s.loading ? "…" : s.cams ? fmt(s.cams.length) : "ON";
      else { const n = knownCount(l.key); if (n != null) label = fmt(n); }
      for (const b of document.querySelectorAll(`[data-welcome-lc="${l.key}"], [data-lc-toggle="${l.key}"]`)) {
        b.classList.toggle("on", s.on);
        b.setAttribute("aria-pressed", s.on ? "true" : "false");
      }
      for (const c of document.querySelectorAll(`[data-lc-count="${l.key}"]`)) if (c.textContent !== label) c.textContent = label;
      for (const n of document.querySelectorAll(`[data-lc-note="${l.key}"]`)) {
        if (!s.on) { n.hidden = true; n.textContent = ""; continue; }
        let t = s.error ? s.error + " " : "";
        if (s.sources && s.sources.length) t += s.sources.map((x) => `${x.credit}: ${x.error ? "not answering" : fmt(x.count)}`).join(" · ");
        else t += l.desc;
        if (n.textContent !== t) n.textContent = plain(t);
        n.hidden = false;
      }
    }
    const allOn = isAllUsaOn();
    const u = usaUniqueCount();
    let usaLabel = "—";
    if (allOn || u.any) usaLabel = u.err && !u.n ? "ERR" : (u.loading && !u.n ? "…" : (u.n ? fmt(u.n) : (allOn ? "…" : "—")));
    else { const n = knownCount("allusa"); if (n != null) usaLabel = fmt(n); }
    for (const b of document.querySelectorAll("[data-lc-allusa]")) {
      b.classList.toggle("on", allOn);
      b.setAttribute("aria-pressed", allOn ? "true" : "false");
    }
    for (const c of document.querySelectorAll("[data-lc-allusa-count]")) if (c.textContent !== usaLabel) c.textContent = usaLabel;
    for (const n of document.querySelectorAll("[data-lc-allusa-note]")) {
      if (!allOn && !u.any) { n.hidden = true; n.textContent = ""; continue; }
      let t = u.loading ? "Loading US camera layers…" : (u.n ? fmt(u.n) + " US cameras (duplicates at the same spot counted once)" : "");
      if (u.err) t = (u.err + " " + t).trim();
      if (n.textContent !== t) n.textContent = plain(t);
      n.hidden = !t;
    }
    if (typeof root.gsSyncLayerGroups === "function") root.gsSyncLayerGroups();
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) root.GsaWelcome.syncCategoryIcons();
  }

  function usaSpotKey(c) {
    return (+c.lat).toFixed(4) + "," + (+c.lon).toFixed(4);
  }
  function usaUniqueCount() {
    const seen = new Set();
    let n = 0, loading = false, err = "";
    for (const k of USA_KEYS) {
      const s = S(k);
      if (!s.on) continue;
      if (s.loading) loading = true;
      if (s.error) err = s.error;
      for (const c of (s.cams || [])) {
        const id = usaSpotKey(c);
        if (seen.has(id)) continue;
        seen.add(id);
        n += 1;
      }
    }
    return { n, loading, err, any: USA_KEYS.some((k) => S(k).on) };
  }
  function isAllUsaOn() {
    return usaWanted || USA_KEYS.every((k) => S(k).on);
  }
  function afterFrame(fn) {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(fn);
    else setTimeout(fn, 0);
  }
  function setAllUsa(on) {
    usaToken += 1;
    const token = usaToken;
    if (on) {
      usaSnapshot = {};
      for (const k of USA_KEYS) usaSnapshot[k] = Boolean(S(k).on);
      usaWanted = true;
      render();
      const pending = USA_KEYS.filter((k) => !S(k).on);
      const step = (i) => {
        if (token !== usaToken || !usaWanted) return;
        if (i >= pending.length) { render(); return; }
        const key = pending[i];
        setActive(key, true);
        const wait = () => {
          if (token !== usaToken || !usaWanted) return;
          if (S(key).loading) { setTimeout(wait, 40); return; }
          afterFrame(() => step(i + 1));
        };
        wait();
      };
      step(0);
      return;
    }
    usaWanted = false;
    const snap = usaSnapshot;
    usaSnapshot = null;
    const keys = USA_KEYS.slice();
    const stepOff = (i) => {
      if (token !== usaToken) return;
      if (i >= keys.length) { render(); return; }
      const key = keys[i];
      const want = snap ? Boolean(snap[key]) : false;
      if (S(key).on !== want) setActive(key, want);
      afterFrame(() => stepOff(i + 1));
    };
    stepOff(0);
  }

  // ------------------------------------------------------------- data
  function publishLive() {
    const host = document.getElementById("cesium");
    if (!host) return;
    const next = LAYERS.filter((l) => S(l.key).on).map((l) => l.key).join(" ");
    if (host.dataset.visibleLivecams !== next) host.dataset.visibleLivecams = next;
  }

  function setActive(key, on) {
    if (!BYKEY[key]) return;
    const s = S(key);
    s.on = Boolean(on);
    if (root.GsaMapLink && root.GsaMapLink.note) root.GsaMapLink.note();
    publishLive();
    s.token += 1;
    if (USA_KEYSET[key]) {
      if (!s.on) usaWanted = false;
      else if (USA_KEYS.every((k) => S(k).on)) usaWanted = true;
    }
    if (!s.on) {
      s.loading = false;
      s.error = "";
      if (clusterer) clusterer.remove(key);
      s.prims = null;
      if (shown && shown.layerKey === key) hideCard();
      render();
      return;
    }
    if (s.cams) { redraw(); render(); return; }
    if (!viewer()) { render(); return; } // init() applies it once the globe exists
    load(key, s.token);
  }

  function load(key, token) {
    const s = S(key);
    s.loading = true;
    s.error = "";
    render();
    const file = BYKEY[key].file;
    const getJson = (u) => fetch(u, { headers: { Accept: "application/json" } })
      .then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
    // A file layer is a small manifest that lists the record files (one per release batch).
    const first = file
      ? getJson(file).then((m) => Promise.all([Promise.all((m.files || []).map(getJson)), m.img ? getJson(m.img).catch(() => ({})) : {}]).then(([parts, pics]) => ({
        // Official still-picture addresses by camera id: [address, refresh seconds].
        pics: (pics && pics.img) || {},
        // Each file names its own fields, so rows become keyed records here.
        records: [].concat(...parts.map((p) => (p.cams || []).map((row) => {
          const rec = {};
          (p.fields || []).forEach((name, i) => { if (name !== "page") rec[name] = row[i]; });
          return rec;
        }))),
      })))
      : getJson("/api/live-cams/" + key);
    first
      .then((d) => {
        if (token !== s.token) return;
        const Cesium = root.Cesium;
        if (file) {
          // Static camera records. A picture is the agency's own still, loaded straight from it.
          const pics = d.pics || {};
          s.cams = (d.records || []).map((card) => ({
            id: card.id, name: card.name, road: card.place, lat: +card.lat, lon: +card.lon,
            img: pics[card.id] && /^https:\/\//.test(pics[card.id][0]) ? pics[card.id][0] : "", imgEvery: pics[card.id] ? pics[card.id][1] : 0, vid: "", extra: "",
            card, src: { credit: card.owner }, layerKey: key, pos: Cesium.Cartesian3.fromDegrees(+card.lon, +card.lat, 0),
          })).filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lon));
          s.sources = [{ credit: BYKEY[key].credit || "State DOT and 511 lists", count: s.cams.length }];
          s.loading = false;
          if (!s.cams.length) s.error = "No cameras in the list.";
          redraw();
          render();
          return;
        }
        const sources = Array.isArray(d.sources) ? d.sources : [];
        s.sources = sources;
        s.cams = (d.cams || []).map((c) => ({
          id: c[0], name: c[1], road: c[2], lat: +c[3], lon: +c[4], img: c[5] || "", vid: c[6] || "", extra: c[7] || "",
          src: sources[c[8]] || {}, layerKey: key,
          pos: Cesium.Cartesian3.fromDegrees(+c[4], +c[3], 0),
        })).filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lon));
        s.loading = false;
        if (!s.cams.length) s.error = "No cameras answered right now.";
        redraw();
        render();
      })
      .catch((e) => {
        if (token !== s.token) return;
        s.loading = false;
        s.error = "Camera list did not load (" + plain(e && e.message ? e.message : e).slice(0, 60) + "). Switch it off and on to try again.";
        render();
      });
  }

  // ------------------------------------------------------------- clustering
  // Draw, cull and cluster-click zoom-to-fit come from GsaCluster (cluster.js)
  // so a new clustered layer can reuse the same path.
  function sources() {
    const keys = KEYS.filter((k) => S(k).on && S(k).cams && S(k).cams.length);
    const usaActive = USA_KEYS.filter((k) => keys.indexOf(k) !== -1);
    const keep = new Map();
    if (usaActive.length > 1) {
      for (const k of USA_KEEP) {
        if (keys.indexOf(k) === -1) continue;
        for (const c of S(k).cams) {
          const id = usaSpotKey(c);
          if (!keep.has(id)) keep.set(id, k);
        }
      }
    }
    return keys.map((key) => {
      let items = S(key).cams;
      if (keep.size && USA_KEYSET[key]) items = items.filter((c) => keep.get(usaSpotKey(c)) === key);
      return {
        key,
        items,
        color: BYKEY[key].color,
        pinId: (c) => ({ lc: true, cam: c }),
        clusterExtra: () => ({ lc: true, layerKey: key }),
      };
    });
  }

  function ensureClusterer() {
    if (clusterer || !root.GsaCluster) return clusterer;
    clusterer = root.GsaCluster.bind({
      viewer,
      sources,
      obeyScope: true,
      acceptId: (id) => !!(id && id.lc && (id.cluster ? S(id.layerKey).on : id.cam && S(id.cam.layerKey).on)),
      onPrims: (key, prims) => { S(key).prims = prims; },
    });
    return clusterer;
  }

  function draw() {
    const c = ensureClusterer();
    if (c) c.draw();
  }

  function redraw() {
    const c = ensureClusterer();
    if (c) { c.markDirty(); c.draw(); }
  }

  // ------------------------------------------------------------- picking + card
  let shown = null;
  function pick(position) {
    const c = ensureClusterer();
    if (c) return c.pick(position);
    return null;
  }

  // Called by cesium.js. A cluster is zoom-to-fit via GsaCluster (also handled
  // centrally in the shared LEFT_CLICK path); a camera opens the card.
  function open(hit, show) {
    const v = viewer();
    if (hit.cluster) {
      if (root.GsaCluster && root.GsaCluster.activate) root.GsaCluster.activate(v, hit);
      return;
    }
    const c = hit.cam;
    const item = { livecam: true, layer: "livecams", kind: BYKEY[c.layerKey].name, name: c.name, lat: c.lat, lon: c.lon, cam: c };
    if (typeof show === "function") show(item);
    else fillCard(liveCardFallback(item));
    mount();
  }

  // Several cameras on one spot: zooming cannot split them, so the tap opens a list.
  function sameSpotList(hit, members) {
    const cams = (members || []).filter((m) => m && m.layerKey && m.name);
    if (!cams.length) return;
    const kind = BYKEY[cams[0].layerKey] ? BYKEY[cams[0].layerKey].name : "CAMERAS";
    fillCard(`<b>${esc(kind)}</b> ${cams.length} cameras at this spot<br><span class="lc-views">` +
      cams.map((c, i) => `<button type="button" class="lc-view" data-lc-spot="${i}">${esc(c.name)}</button>`).join("") + `</span>`);
    const body = document.getElementById("selected-body");
    if (!body) return;
    for (const b of body.querySelectorAll("[data-lc-spot]")) {
      b.addEventListener("click", () => {
        const c = cams[Number(b.getAttribute("data-lc-spot"))];
        if (c) open({ cam: c }, root.gsShowLive);
      });
    }
  }
  if (root.GsaCluster) root.GsaCluster.onSameSpot = sameSpotList;

  function liveCardFallback(item) {
    return `<b>${esc(item.kind)}</b> ${esc(item.name)}<br>${item.lat.toFixed(2)}, ${item.lon.toFixed(2)}${popupHtml(item)}`;
  }
  function fillCard(html) {
    // Opening a camera card closes the layer picker (same rule as fillSelected).
    if (root.GsaWelcome && root.GsaWelcome.close) {
      try { root.GsaWelcome.close(); } catch (e) {}
    }
    const box = document.getElementById("selected");
    const body = document.getElementById("selected-body");
    if (!box) return;
    box.hidden = false;
    (body || box).innerHTML = html;
  }

  function snapUrl(c, view) {
    const t = Math.floor(Date.now() / 30000);
    if (c.src && (c.src.img === "resolve" || c.src.img === "proxy")) {
      return "/api/live-cams/img?s=" + encodeURIComponent(c.src.key) + "&id=" + encodeURIComponent(c.id) + "&t=" + t;
    }
    let u = c.img;
    if (view) u = u.replace(/[A-Z0-9]+\.jpg$/, view + ".jpg");
    return u + (u.indexOf("?") === -1 ? "?" : "&") + "t=" + t;
  }

  function cardText(v) { return plain(String(v || "").replace(/^not published \(([^)]*)\)/i, "Not published ($1)")); }
  function recordHtml(c) {
    const k = c.card;
    const row = (label, v) => (v ? `<span class="lc-row"><b>${esc(label)}</b> ${esc(cardText(v))}</span>` : "");
    const kind = k.category === "weather" ? "Road weather camera" : k.category === "landmark" ? "Bridge, tunnel or landmark camera" : "Traffic camera";
    // Picture first, then the record details.
    const pic = c.img
      ? `<div class="lc-media" data-lc-media><img class="lc-img" data-lc-img alt="${attr("Camera view: " + plain(c.name))}" src="${attr(snapUrl(c))}" decoding="async" referrerpolicy="no-referrer">` +
        `<span class="lc-nopic" data-lc-nopic hidden>Picture not available right now</span><span class="lc-badge" data-lc-badge>SNAPSHOT · REFRESHES</span>${toolsHtml()}</div>` +
        `<span class="lc-status" data-lc-status></span>`
      : `<span class="lc-status" data-lc-status>${/^(Maryland|Missouri)$/.test(k.state) ? "This agency shares video only, so there is no still picture to show here." : "The agency's list has no still picture for this camera."}</span>`;
    return "<br>" + [
      `<span class="lc-road">${esc(k.place)}</span>`,
      pic,
      row("Type", kind + " · " + k.feed),
      row("Updates", k.update),
      row("Place name", k.placesrc ? "From " + k.placesrc : ""),
      k.approx ? row("Location", "Approximate (street point, not the camera pole)") : "",
      row("Terms", c.img ? String(k.terms || "").replace(/No pictures are copied here\.?/i, "The picture loads straight from the agency and is not stored here.") : k.terms),
      `<span class="gsx-card-credit lc-credit">Source: ${esc(k.list)} · ${esc(k.owner)}</span>`,
    ].join("");
  }

  function popupHtml(item, opts) {
    const c = item.cam;
    if (c && c.card) { if (!(opts && opts.list)) shown = c; return recordHtml(c); }
    if (!(opts && opts.list)) shown = c;
    const parts = [];
    if (c.road) parts.push(`<span class="lc-road">${esc(c.road)}</span>`);
    const views = c.extra ? c.extra.split(",").filter(Boolean) : [];
    let mediaHtml = "";
    const hasVid = Boolean(c.vid);
    const kind = hasVid ? c.vid.slice(0, c.vid.indexOf(":")) : "";
    if (hasVid) {
      mediaHtml += `<div class="lc-media" data-lc-media><video class="lc-video" data-lc-video muted playsinline autoplay ${kind === "mp4" ? "loop" : ""} ${c.img ? `poster="${attr(snapUrl(c))}"` : ""}></video>` +
        `<span class="lc-badge" data-lc-badge>${kind === "mp4" ? "LATEST CLIP" : "LIVE VIDEO"}</span>${toolsHtml()}</div>`;
    } else if (c.img) {
      mediaHtml += `<div class="lc-media" data-lc-media><img class="lc-img" data-lc-img alt="${attr("Camera view: " + plain(c.name))}" src="${attr(snapUrl(c))}" decoding="async">` +
        `<span class="lc-badge" data-lc-badge>SNAPSHOT · REFRESHES</span>${toolsHtml()}</div>`;
    }
    if (views.length) {
      mediaHtml += `<div class="lc-views">` + [""].concat(views).map((v, i) =>
        `<button type="button" class="lc-view${i === 0 ? " on" : ""}" data-lc-view="${attr(v)}">VIEW ${i + 1}</button>`).join("") + `</div>`;
    }
    parts.push(mediaHtml);
    parts.push(`<span class="lc-status" data-lc-status></span>`);
    parts.push(`<span class="gsx-card-credit lc-credit">${esc(c.src && c.src.credit ? c.src.credit : "")}</span>`);
    return "<br>" + parts.join("");
  }


  // EXPAND / FULL SCREEN controls on the camera picture (phone and desktop).
  const LC_ICON = {
    expand: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    shrink: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    full: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="8" y="8" width="8" height="8" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    exit: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  function toolsHtml() {
    return '<span class="lc-tools">' +
      '<button type="button" class="lc-tool" data-lc-expand aria-pressed="false" aria-label="Expand" title="Expand">' + LC_ICON.expand + "</button>" +
      '<button type="button" class="lc-tool" data-lc-full aria-label="Full screen" title="Full screen">' + LC_ICON.full + "</button>" +
      "</span>";
  }
  let expanded = false;
  function cardBox() { return document.getElementById("selected"); }
  function mediaBox() { return document.querySelector("#selected-body [data-lc-media]"); }
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function syncTools() {
    const card = cardBox();
    if (!card) return;
    const mb = mediaBox();
    const full = Boolean(mb && (fsElement() === mb || mb.classList.contains("lc-fill")));
    for (const b of card.querySelectorAll("[data-lc-expand]")) {
      b.setAttribute("aria-pressed", expanded ? "true" : "false");
      b.setAttribute("aria-label", expanded ? "Shrink" : "Expand");
      b.title = expanded ? "Shrink" : "Expand";
      const keyE = expanded ? "shrink" : "expand";
      if (b.getAttribute("data-lc-icon") !== keyE) { b.innerHTML = LC_ICON[keyE]; b.setAttribute("data-lc-icon", keyE); }
    }
    for (const b of card.querySelectorAll("[data-lc-full]")) {
      b.setAttribute("aria-label", full ? "Exit full screen" : "Full screen");
      b.title = full ? "Exit full screen" : "Full screen";
      const keyF = full ? "exit" : "full";
      if (b.getAttribute("data-lc-icon") !== keyF) { b.innerHTML = LC_ICON[keyF]; b.setAttribute("data-lc-icon", keyF); }
    }
  }
  function setExpanded(on) {
    expanded = Boolean(on);
    const card = cardBox();
    if (card) card.classList.toggle("lc-expanded", expanded);
    syncTools();
  }
  // Keep the controls when a video falls back to a snapshot (the box contents are replaced).
  function ensureTools() {
    const mb = mediaBox();
    if (mb && !mb.querySelector(".lc-tools")) mb.insertAdjacentHTML("beforeend", toolsHtml());
    syncTools();
  }
  function leaveFill(mb) {
    if (!mb) return;
    mb.classList.remove("lc-fill");
    const x = mb.querySelector(".lc-fill-close");
    if (x) x.remove();
  }
  function exitFull() {
    const mb = mediaBox();
    if (mb && fsElement() === mb) {
      const ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (ex) { try { const r = ex.call(document); if (r && r.catch) r.catch(() => {}); } catch (e) { /* ignore */ } }
    }
    const v = document.querySelector("#selected-body [data-lc-video]");
    if (v && v.webkitDisplayingFullscreen && v.webkitExitFullscreen) { try { v.webkitExitFullscreen(); } catch (e) { /* ignore */ } }
    if (mb && mb.classList.contains("lc-fill")) leaveFill(mb);
    syncTools();
  }
  function enterFull() {
    const mb = mediaBox();
    if (!mb) return;
    const video = mb.querySelector("video");
    const req = mb.requestFullscreen || mb.webkitRequestFullscreen;
    const fill = () => {
      // iPhone Safari has no element fullscreen: video uses the native player, pictures fill the screen.
      if (video && typeof video.webkitEnterFullscreen === "function") {
        try { video.webkitEnterFullscreen(); return; } catch (e) { /* fall through */ }
      }
      mb.classList.add("lc-fill");
      if (!mb.querySelector(".lc-fill-close")) {
        mb.insertAdjacentHTML("beforeend", '<button type="button" class="lc-fill-close" data-lc-fill-close aria-label="Close full screen" title="Close full screen">×</button>');
      }
      syncTools();
    };
    if (req && document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false) {
      try {
        const r = req.call(mb);
        if (r && r.catch) r.catch(fill);
        return;
      } catch (e) { /* fall through */ }
    }
    fill();
  }
  function toggleFull() {
    const mb = mediaBox();
    if (!mb) return;
    if (fsElement() === mb || mb.classList.contains("lc-fill")) exitFull();
    else enterFull();
  }
  function resetView() {
    exitFull();
    if (expanded) setExpanded(false);
  }
  function onToolsClick(e) {
    const t = e.target && e.target.closest ? e.target.closest("[data-lc-expand], [data-lc-full], [data-lc-fill-close]") : null;
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    if (t.hasAttribute("data-lc-expand")) setExpanded(!expanded);
    else if (t.hasAttribute("data-lc-fill-close")) exitFull();
    else toggleFull();
  }
  function wireTools() {
    const card = cardBox();
    if (!card || wireTools.done) return;
    wireTools.done = true;
    card.addEventListener("click", onToolsClick);
    document.addEventListener("fullscreenchange", syncTools);
    document.addEventListener("webkitfullscreenchange", syncTools);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const mb = mediaBox();
      if (mb && mb.classList.contains("lc-fill")) exitFull();
    }, true);
  }

  function stopMedia() {
    if (!media) return;
    if (media.timer) clearInterval(media.timer);
    if (media.hls) { try { media.hls.destroy(); } catch (e) { /* already gone */ } }
    if (media.video) { try { media.video.pause(); media.video.removeAttribute("src"); media.video.load(); } catch (e) { /* ignore */ } }
    media = null;
  }
  function hideCard() {
    resetView();
    stopMedia();
    const box = document.getElementById("selected");
    if (box) box.hidden = true;
    shown = null;
  }

  let hlsLoading = null;
  function loadHls() {
    if (root.Hls) return Promise.resolve(root.Hls);
    if (hlsLoading) return hlsLoading;
    hlsLoading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "/vendor/hls.js/hls.light.min.js?v=1.7.4";
      s.async = true;
      s.onload = () => resolve(root.Hls);
      s.onerror = () => { hlsLoading = null; reject(new Error("player did not load")); };
      document.head.appendChild(s);
    });
    return hlsLoading;
  }

  // Start the video or the snapshot refresh for the card that is open now.
  function mount() {
    resetView();
    stopMedia();
    const c = shown;
    const body = document.getElementById("selected-body");
    if (!c || !body) return;
    const status = body.querySelector("[data-lc-status]");
    const say = (t) => { if (status) status.textContent = t; };
    const img = body.querySelector("[data-lc-img]");
    const video = body.querySelector("[data-lc-video]");
    media = { timer: 0, hls: null, video: video || null, view: "" };
    wireTools();
    ensureTools();
    const mine = media;
    const toSnapshot = (why) => {
      if (mine !== media) return;
      const box = body.querySelector("[data-lc-media]");
      if (!box || !c.img) { say(why + " No snapshot for this camera."); return; }
      if (mine.hls) { try { mine.hls.destroy(); } catch (e) { /* ignore */ } mine.hls = null; }
      box.innerHTML = `<img class="lc-img" data-lc-img alt="${attr("Camera view: " + plain(c.name))}" src="${attr(snapUrl(c))}" decoding="async"><span class="lc-badge">SNAPSHOT · REFRESHES</span>${toolsHtml()}`;
      mine.video = null;
      ensureTools();
      say(why);
      startSnapTimer(box.querySelector("[data-lc-img]"));
    };
    const startSnapTimer = (im) => {
      if (!im) return;
      const nopic = body.querySelector("[data-lc-nopic]");
      im.addEventListener("load", () => {
        if (mine !== media) return;
        im.hidden = false; if (nopic) nopic.hidden = true;
        if (im.parentNode) im.parentNode.classList.remove("lc-fail");
        say("Updated " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
      });
      im.addEventListener("error", () => {
        if (mine !== media) return;
        // Clean fallback: no broken-picture icon. The next refresh tries again.
        im.hidden = true; if (nopic) nopic.hidden = false;
        if (im.parentNode) im.parentNode.classList.add("lc-fail");
        say("This camera is not sending a picture right now. Trying again soon.");
      });
      mine.timer = setInterval(() => {
        const box = document.getElementById("selected");
        if (mine !== media || !box || box.hidden) { stopMedia(); return; }
        const next = new Image();
        next.onload = () => { if (mine === media) im.src = next.src; };
        next.onerror = () => { if (mine === media && im.hidden) im.src = snapUrl(c, mine.view); };
        next.referrerPolicy = "no-referrer";
        next.src = snapUrl(c, mine.view);
      }, c.imgEvery ? Math.min(120000, Math.max(30000, c.imgEvery * 1000)) : REFRESH_MS);
    };
    for (const b of body.querySelectorAll("[data-lc-view]")) {
      b.addEventListener("click", () => {
        mine.view = b.getAttribute("data-lc-view");
        for (const o of body.querySelectorAll("[data-lc-view]")) o.classList.toggle("on", o === b);
        const im = body.querySelector("[data-lc-img]");
        if (im) im.src = snapUrl(c, mine.view);
      });
    }
    if (img) { say("Loading picture…"); startSnapTimer(img); return; }
    if (!video) return;
    const kind = c.vid.slice(0, c.vid.indexOf(":"));
    const url = c.vid.slice(c.vid.indexOf(":") + 1);
    const failTimer = setTimeout(() => { if (mine === media && video.readyState < 2) toSnapshot("Video is not answering, showing the latest snapshot."); }, 12000);
    video.addEventListener("playing", () => { clearTimeout(failTimer); say(kind === "mp4" ? "Short clip from the camera, updated every few minutes." : "Live."); }, { once: true });
    video.addEventListener("error", () => { clearTimeout(failTimer); toSnapshot("Video did not play, showing the latest snapshot."); }, { once: true });
    say("Connecting to video…");
    if (kind === "mp4") {
      video.src = url;
      const p = video.play(); if (p && p.catch) p.catch(() => {});
      return;
    }
    if (video.canPlayType("application/vnd.apple.mpegurl") && !root.MediaSource) {
      video.src = url;
      const p = video.play(); if (p && p.catch) p.catch(() => {});
      return;
    }
    loadHls().then((Hls) => {
      if (mine !== media) return;
      if (!Hls || !Hls.isSupported()) {
        if (video.canPlayType("application/vnd.apple.mpegurl")) { video.src = url; video.play().catch(() => {}); return; }
        toSnapshot("This browser cannot play the live video.");
        return;
      }
      const hls = new Hls({ lowLatencyMode: false, maxBufferLength: 10, backBufferLength: 0, enableWorker: true });
      mine.hls = hls;
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data && data.fatal) { clearTimeout(failTimer); toSnapshot("Video stopped, showing the latest snapshot."); }
      });
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => { const p = video.play(); if (p && p.catch) p.catch(() => {}); });
    }).catch(() => toSnapshot("Video player did not load."));
  }

  function watchCard() {
    const box = document.getElementById("selected");
    if (!box || watchCard.done) return;
    watchCard.done = true;
    new MutationObserver(() => {
      const gone = media && shown && !document.querySelector("#selected-body [data-lc-media], #selected-body [data-lc-status]");
      if ((box.hidden || gone) && (expanded || fsElement() || document.querySelector("#selected-body .lc-media.lc-fill"))) resetView();
      if (box.hidden && media) { stopMedia(); shown = null; }
      else if (gone) { stopMedia(); shown = null; }
    }).observe(box, { attributes: true, attributeFilter: ["hidden"], childList: true, subtree: true });
  }

  function clearAll() {
    usaToken += 1;
    usaWanted = false;
    usaSnapshot = null;
    for (const k of KEYS) if (S(k).on) setActive(k, false);
  }

  function init(options) {
    ctx = options;
    buildRail();
    watchCard();
    const v = viewer();
    if (v && v.scene) {
      const c = ensureClusterer();
      if (c) c.attach();
    }
    for (const k of KEYS) if (S(k).on && !S(k).cams) load(k, S(k).token);
    render();
  }

  // QA helper: screen position of a visible single camera pin of a layer.
  function visiblePin(key, wantVideo) {
    const v = viewer();
    const p = S(key).prims;
    if (!v || !p) return null;
    const ST = root.Cesium.SceneTransforms;
    const toWin = ST.worldToWindowCoordinates || ST.wgs84ToWindowCoordinates;
    const rect = v.scene.canvas.getBoundingClientRect();
    for (let i = 0; i < p.points.length; i += 1) {
      const q = p.points.get(i);
      if (!q.show || !q.id || q.id.cluster) continue;
      if (wantVideo != null && Boolean(q.id.cam.vid) !== wantVideo) continue;
      const w = toWin(v.scene, q.position);
      if (!w || w.x < 40 || w.y < 80 || w.x > rect.width - 40 || w.y > rect.height - 40) continue;
      return { x: rect.left + w.x, y: rect.top + w.y, name: q.id.cam.name };
    }
    return null;
  }

  if (document.getElementById("group-livecams")) buildRail();
  else document.addEventListener("DOMContentLoaded", buildRail);

  root.GsaLiveCams = {
    KEYS, LAYERS, USA_KEYS, init, setActive, setAllUsa, isAllUsaOn, pick, open, popupHtml, mount, clearAll, render, pickerHtml, visiblePin,
    isOn: (k) => Boolean(st[k] && st[k].on),
    state: st,
    cams: (k) => (S(k).cams || []),
    usaCount: () => usaUniqueCount().n,
    redraw,
    viewer: () => viewer(),
  };
})(window);
