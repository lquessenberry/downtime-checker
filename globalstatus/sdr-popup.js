/* Global Status · SDR category + SDR Workbench (Phase 1 + Phase 2, receive only)
 *
 * - SDR category in the LAYERS picker (welcome.js) and the sidebar (#group-sdr): a device
 *   connection bar, thirteen uniform full-width map layer switches and a compare note.
 * - SDR Workbench popup: Tuner & Waterfall, Spectrum / Looking Glass, Pagers, Devices, Bluetooth,
 *   Voice & Ham, Trains / Cell / TV, Capture, Log.
 * - Transmit is limited to text chat: only when a mesh radio is connected, and only after
 *   the user taps SEND in the MESH RADIO tab (a channel or a direct message). No auto-send.
 *   Device config, position and reboot are never written.
 * - One radio hears one band at a time: switching a map layer on tunes the radio to it; the
 *   other band layers keep their pins and show PAUSED until the radio is tuned back.
 * Nothing runs until the user clicks Connect SDR: no USB calls, no Web Worker, no AudioContext,
 * no location prompt.
 * Connect Mesh (mesh-device.js, loaded on the first click) reads a real Meshtastic or MeshCore
 * radio over USB or Bluetooth. While one is connected it is the only source for LOCAL MESH
 * NODES; SDR over-the-air mesh decodes are skipped and the SDR keeps every other band.
 * Pin cards use the shared #selected card and are plain text only (no links).
 * Original code for Global Status App.
 */
(function (root) {
  "use strict";
  const V = "20261223sdr246";
  const D = () => root.GsaSdrDriver;
  const L = () => root.GsaSdrLayers;

  const LAYERS = [
    { key: "adsb", name: "LOCAL ADS-B AIRCRAFT", tune: 1090e6, mode: "AM", ttl: 120e3, sw: "#38bdf8", desc: "1090 MHz Mode-S / ADS-B from aircraft your antenna hears" },
    { key: "ais", name: "LOCAL AIS VESSELS", tune: 162.0e6, mode: "NFM", ttl: 30 * 60e3, sw: "#a5b4fc", desc: "Marine AIS on 161.975 and 162.025 MHz" },
    { key: "aprs", name: "LOCAL APRS STATIONS", tune: 144.39e6, mode: "NFM", ttl: 60 * 60e3, sw: "#fbbf24", bands: ["aprs", "ft8"], desc: "2 m APRS packet positions (144.390 MHz; 144.800 MHz in Europe) plus FT8 / JS8 grid spots when tuned to an FT8 or JS8 frequency" },
    { key: "sonde", name: "LOCAL WEATHER BALLOONS", tune: 403.0e6, mode: "NFM", ttl: 30 * 60e3, sw: "#f0abfc", desc: "Radiosondes (RS41 and DFM) on 400-406 MHz with temperature, humidity and predicted landing" },
    { key: "mesh", name: "LOCAL MESH NODES", tune: 906.875e6, mode: "NFM", ttl: 2 * 3600e3, sw: "#c4b5fd", desc: "Meshtastic, MeshCore and LoRa nodes your antenna hears (906.875 / 915 / 868 MHz presets)" },
    { key: "sitemesh", name: "SITE MESH RADIOS", ttl: 3 * 60e3, sw: "#12b76a", desc: "Live mesh radios connected on this site and the over-the-air nodes they hear (3-min TTL)" },
    { key: "uat", name: "LOCAL UAT AIRCRAFT", tune: 978e6, mode: "AM", ttl: 120e3, sw: "#7dd3fc", desc: "978 MHz UAT aircraft plus FIS-B ground towers and airport weather" },
    { key: "acars", name: "LOCAL ACARS / VDL2", tune: 131.55e6, mode: "AM", ttl: 30 * 60e3, sw: "#fda4af", bands: ["acars", "vdl2"], desc: "Aircraft ACARS (131.550 MHz) and VDL2 (136.975 MHz): positions, ground stations and messages" },
    { key: "dispatch", name: "LOCAL RADIO GPS UNITS", tune: 460.0e6, mode: "NFM", ttl: 30 * 60e3, sw: "#fb923c", desc: "GPS reports from P25, DMR, NXDN and TETRA radios (location data only)" },
    { key: "meter", name: "LOCAL UTILITY METERS", tune: 912.6e6, mode: "AM", ttl: 60 * 60e3, sw: "#fcd34d", desc: "ERT smart meters (910-920 MHz); meters do not send their location, so pins are placed approximately near your receiver" },
    { key: "hd", name: "LOCAL HD RADIO TOWERS", tune: 100.1e6, mode: "WFM", ttl: 6 * 3600e3, sw: "#f9a8d4", bands: ["fm"], desc: "FM stations carrying HD Radio digital sidebands, with tower location when the station sends it" },
    { key: "sat", name: "AMATEUR SATELLITES (DOPPLER)", tune: 0, ttl: 10 * 60e3, sw: "#93c5fd", desc: "Amateur radio satellites overhead with Doppler-corrected downlink frequencies (works without a radio)" },
    { key: "lte", name: "LTE ALERT AREAS", tune: 751e6, mode: "NFM", ttl: 3 * 3600e3, sw: "#f87171", desc: "Wireless Emergency Alert and ETWS areas plus LTE cells your antenna hears" },
    { key: "range", name: "RECEIVER RANGE / LIVE SIGNAL", tune: 0, sw: "#7dd3fc", desc: "Range rings around your receiver and the farthest signal decoded" },
  ];
  const BYKEY = Object.fromEntries(LAYERS.map((l) => [l.key, l]));
  const MAPKEYS = LAYERS.filter((l) => l.key !== "range").map((l) => l.key);
  const PRESETS = [
    { id: "fm", label: "FM", hz: 100.1e6, mode: "WFM" },
    { id: "air", label: "Airband", hz: 121.5e6, mode: "AM" },
    { id: "aprs", label: "2m APRS", hz: 144.39e6, mode: "NFM" },
    { id: "ais", label: "Marine AIS", hz: 162.0e6, mode: "NFM" },
    { id: "70cm", label: "70cm", hz: 446.0e6, mode: "NFM" },
    { id: "sonde", label: "403 Sondes", hz: 403.0e6, mode: "NFM" },
    { id: "ism", label: "433 ISM", hz: 433.92e6, mode: "AM" },
    { id: "pager", label: "Pagers 929", hz: 929.6125e6, mode: "NFM" },
    { id: "adsb", label: "1090 ADS-B", hz: 1090e6, mode: "AM" },
    { id: "mesh", label: "Mesh 906.875", hz: 906.875e6, mode: "NFM" },
    { id: "uat", label: "UAT 978", hz: 978e6, mode: "AM" },
    { id: "acars", label: "ACARS 131.55", hz: 131.55e6, mode: "AM" },
    { id: "dispatch", label: "Dispatch", hz: 460.0e6, mode: "NFM" },
    { id: "sats", label: "Satellites", hz: 145.8e6, mode: "NFM" },
    { id: "cb", label: "CB 27.185", hz: 27.185e6, mode: "AM" },
    { id: "gmrs", label: "GMRS/FRS", hz: 462.5625e6, mode: "NFM" },
    { id: "murs", label: "MURS", hz: 151.82e6, mode: "NFM" },
    { id: "atsc", label: "ATSC TV", hz: 470.309441e6, mode: "NFM" },
    { id: "ble", label: "BLE 2402", hz: 2402e6, mode: "NFM" },
  ];
  const MODES = ["WFM", "NFM", "AM", "USB", "LSB"];
  const SHIPTYPES = [[20, 29, "Wing in ground"], [30, 30, "Fishing"], [31, 32, "Towing"], [33, 33, "Dredging"], [34, 34, "Diving"], [35, 35, "Military"], [36, 36, "Sailing"], [37, 37, "Pleasure craft"], [40, 49, "High speed craft"], [50, 50, "Pilot"], [51, 51, "Search and rescue"], [52, 52, "Tug"], [53, 53, "Port tender"], [55, 55, "Law enforcement"], [58, 58, "Medical"], [60, 69, "Passenger"], [70, 79, "Cargo"], [80, 89, "Tanker"], [90, 99, "Other"]];
  const APRS_SYMBOLS = { "/>": "Car", "/#": "Digipeater", "/_": "Weather station", "/-": "House", "/k": "Truck", "/[": "Person", "/O": "Balloon", "/Y": "Sailboat", "/s": "Boat", "/v": "Van", "/j": "Jeep", "/'": "Small aircraft", "/^": "Aircraft", "/u": "Truck", "/b": "Bicycle", "/r": "Repeater", "/&": "Gateway" };

  // ------------------------------------------------------------------ state
  const st = {
    dev: null, connecting: false, worker: null, audio: null, audioNext: 0,
    tuned: 100.1e6, tunerHz: 100.1e6, center: 0, rate: 0, mode: "WFM", gain: 62, squelch: -60, muted: true, scan: false,
    layers: Object.fromEntries(LAYERS.map((l) => [l.key, false])), order: [],
    targets: Object.assign(Object.fromEntries(MAPKEYS.map((k) => [k, new Map()])), { mqtt: new Map() }),
    ble: [], trains: [], cells: [], alerts: [], acarsMsgs: [], bursts: [], act: [], actFloor: -100, atsc: {}, hdSide: null,
    sweep: null, zspan: [], satTrack: null, satInfo: null, airports: null, airportsLoading: false,
    pagers: [], devices: [], log: [], health: null, cap: { on: false, bytes: 0, secs: 0 }, level: -120,
    wb: null, wbOpen: false, tab: "tuner", rx: null, awaitingPin: false, message: "", msgKind: "", biasArmed: false,
    portapackSerial: false, step: 12500, fftRow: null, wfFloor: -95, stats: { workers: 0, usbCalls: 0, audioCtx: 0 },
    lastCardId: "", support: null, sim: false, queue: Promise.resolve(),
    share: { on: false, armed: false, timer: 0, busy: false, sent: 0, lastAt: 0, lastCount: 0, note: "", wait: 0 },
    decoder: { open: false, ready: false, lastAt: 0, note: "" },
    mesh: { dev: null, sess: null, connecting: false, choosing: false, message: "", msgKind: "", info: {}, lora: null, channels: [], messages: [], nodes: new Map(), myId: "", sim: null, ready: false, otaSkipped: 0, filter: "", chat: { to: "broadcast", channel: 0, text: "", sending: false }, channel: 0, hopLines: true, pings: new Map(), pingAll: "", offline: [], offlineFlushing: false, hadRadio: false, offlineDropped: 0 },
    siteMesh: { presenceTimer: 0, peersTimer: 0, siteGeo: null, siteGeoWatch: 0, peers: [], gatewayId: "gw-" + Math.random().toString(36).slice(2, 10), lastLocSource: "", lastPresenceAt: 0 },
    bridge: { offline: [], seenIds: new Map(), seenPkts: new Map(), seenHashes: new Map(), lastTxAt: 0, txQueue: [], txTimer: 0, wired: false, txCount: 0, rxCount: 0 },
    myDevices: { on: false, saved: null },
    remote: { connecting: false, error: "", url: "", rate: 2048000 },
    mqtt: { on: false, loading: false, timer: 0, nodes: [], total: 0, source: "", error: "", lastAt: 0 },
  };

  const SHARE_OFF_NOTE = "Off. Turn on to share the aircraft, ships, mesh nodes, APRS stations, weather balloons, ACARS positions and HD Radio towers your radio decodes live with everyone on the site (COMMUNITY FEED and the matching regular layers). Pagers, tire sensors, Bluetooth, meters, radio GPS units, mesh messages and audio are never shared. Your receiver location is blurred to about 25 km.";
  const URLISH = /(https?:\/\/|www\.)\S*|tel:\S*|mailto:\S*/gi;
  function plain(v) { return String(v == null ? "" : v).replace(/<[^>]*>/g, " ").replace(URLISH, "").replace(/\s+/g, " ").trim(); }
  function esc(v) { return plain(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  const mhz = (hz) => (hz / 1e6).toFixed(hz >= 1e9 ? 3 : 4);
  function bandOf(hz) { // keep in step with sdr-dsp.worker.js
    const m = hz / 1e6, near = (f, t) => Math.abs(m - f) <= t;
    if (near(1090, 1.2)) return "adsb";
    if (near(978, 1.2)) return "uat";
    if (m >= 161.9 && m <= 162.1) return "ais";
    if (near(144.39, 0.02) || near(144.8, 0.02)) return "aprs";
    if ([1.84, 3.573, 7.074, 10.136, 14.074, 18.1, 21.074, 24.915, 28.074, 50.313, 3.578, 7.078, 14.078, 21.078, 28.078].some((f) => near(f, 0.004))) return "ft8";
    if (m >= 400 && m <= 406.1) return "sonde";
    if (near(457.9375, 0.006) || near(452.9375, 0.006)) return "train";
    if ([151.82, 151.88, 151.94, 154.57, 154.6].some((f) => near(f, 0.006))) return "voice";
    if ((m >= 152 && m <= 159) || (m >= 929 && m <= 932) || (m >= 466 && m <= 466.3)) return "pager";
    if (m >= 129 && m <= 132) return "acars";
    if (m >= 136.6 && m < 137) return "vdl2";
    if ((m >= 137 && m <= 138) || (m >= 145.8 && m <= 146) || (m >= 435 && m <= 438)) return "sat";
    if (near(908.42, 0.05) || near(868.42, 0.05) || near(916, 0.05)) return "zwave";
    if (near(906.875, 0.3) || near(915, 0.15) || (m >= 868 && m <= 870) || near(910.525, 0.05)) return "mesh";
    if (m >= 910 && m <= 920) return "meter";
    if (m >= 2400 && m <= 2483.5) return "ble";
    if ((m >= 617 && m <= 652) || (m >= 729 && m <= 756) || (m >= 869 && m <= 894) || (m >= 1805 && m <= 1880) || (m >= 1930 && m <= 1995) || (m >= 2110 && m <= 2200)) return "lte";
    if ((m >= 470 && m <= 608) || (m >= 174 && m <= 216)) return "atsc";
    if (near(433.92, 0.15) || near(315, 0.15) || near(345, 0.15) || near(319.5, 0.15)) return "tpms";
    if ((m >= 26.96 && m <= 27.41) || (m >= 462.55 && m <= 462.73) || (m >= 467.55 && m <= 467.73) || (m >= 144 && m <= 148) || (m >= 420 && m <= 450) || (m >= 28 && m <= 29.7) || (m >= 50 && m <= 54)) return "voice";
    if ((m >= 450 && m <= 470) || (m >= 851 && m <= 869) || (m >= 380 && m <= 400) || (m >= 769 && m <= 775) || (m >= 806 && m <= 824) || (m >= 159 && m <= 174)) return "dispatch";
    if (m >= 87.5 && m <= 108.1) return "fm";
    return "other";
  }
  const isHackrf = () => Boolean(st.dev) && (st.dev.kind === "hackrf" || (st.dev.sim && st.dev.version !== "R828D"));
  const nowTime = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  function addLog(text) { st.log.unshift({ t: nowTime(), text: plain(text) }); if (st.log.length > 200) st.log.length = 200; if (st.wbOpen && st.tab === "log") renderLog(); }
  function support() { return st.support || (st.support = D() ? D().support() : { ok: false, reason: "SDR driver missing." }); }
  function receiver() {
    if (st.rx) return st.rx;
    const o = root.GsaOrigin && root.GsaOrigin.get ? root.GsaOrigin.get() : null; // already-known position only, never prompts
    return o && Number.isFinite(o.lat) ? { lat: o.lat, lon: o.lon, name: o.label || "Your location" } : null;
  }

  // ------------------------------------------------------------------ markup (picker + sidebar)
  function barHtml(where) {
    return `<div class="gsr-bar" data-sdr-ui data-sdr-bar="${where}">` +
      `<div class="gsr-bar-head"><span class="gsr-dot" data-sdr-dot aria-hidden="true"></span><strong data-sdr-status>NO SDR CONNECTED</strong></div>` +
      `<p class="gsr-bar-sum" data-sdr-summary>Plug a HackRF, PortaPack or RTL-SDR into this device, then connect.</p>` +
      `<div class="gsr-bar-head"><span class="gsr-dot" data-mesh-dot aria-hidden="true"></span><strong data-mesh-status>NO MESH RADIO CONNECTED</strong></div>` +
      `<p class="gsr-bar-sum" data-mesh-summary>Plug in or pair a Meshtastic or MeshCore radio (USB or Bluetooth), then connect.</p>` +
      `<p class="gsr-bar-sum gsr-mesh-source" data-mesh-source>Mesh source: none yet</p>` +
      `<div class="gsr-bar-actions">` +
      `<button type="button" class="gsr-btn gsr-primary" data-sdr-act="connect">CONNECT SDR</button>` +
      `<button type="button" class="gsr-btn gsr-primary" data-sdr-act="mesh-connect">CONNECT MESH</button>` +
      `<div class="gsr-wide gsr-mesh-choose" data-mesh-choose hidden><button type="button" class="gsr-btn" data-sdr-act="mesh-usb">USB CABLE</button><button type="button" class="gsr-btn" data-sdr-act="mesh-ble">BLUETOOTH</button></div>` +
      `<button type="button" class="gsr-btn" data-sdr-act="bias" aria-pressed="false">BIAS-T OFF</button>` +
      `<button type="button" class="gsr-btn" data-sdr-act="mesh-tab">MESH RADIO</button>` +
      `<button type="button" class="gsr-btn gsr-wide" data-sdr-act="workbench">OPEN SDR WORKBENCH</button>` +
      `<button type="button" class="gsr-btn gsr-wide" data-sdr-act="mesh-workbench">OPEN MESH WORKBENCH</button>` +
      `<button type="button" class="gsr-btn gsr-wide" data-sdr-act="field">RADIO FIELD TEST</button>` +
      `<button type="button" class="gsr-btn gsr-wide gsr-share" data-sdr-act="share" aria-pressed="false">SHARE LIVE FEED: OFF</button>` +
      `</div>` +
      `<p class="gsr-bar-note gsr-share-note" data-sdr-sharenote>${esc(SHARE_OFF_NOTE)}</p>` +
      `<p class="gsr-bar-warn" data-sdr-biasnote>Bias-T stays off. It sends DC power up the antenna cable (3.3 V HackRF / 4.5 V RTL-SDR Blog); only use it with a powered LNA or active antenna.</p>` +
      `<p class="gsr-bar-msg" data-sdr-msg hidden></p>` +
      `<p class="gsr-bar-msg" data-mesh-msg hidden></p>` +
      `</div>`;
  }
  // Live ADS-B receiver line (shown while LOCAL ADS-B AIRCRAFT is on and a radio is connected).
  const ADSB_STAT_HTML = '<p class="gsr-note gsr-adsbstat" data-sdr-ui data-sdr-adsbstat role="status" aria-live="off" hidden></p>';
  function adsbStatText() {
    if (!st.layers.adsb || !st.dev) return "";
    if (bandOf(st.tuned) !== "adsb") return "ADS-B: paused · radio is on " + mhz(st.tuned) + " MHz for another layer or the Workbench";
    const a = st.adsbStat;
    if (!a || !a.ready) return "ADS-B: 1090.000 MHz · starting…";
    if (!a.flowing) return "ADS-B: 1090.000 MHz · no samples arriving from the radio";
    const now = Date.now(), ttl = BYKEY.adsb.ttl;
    let heard = 0, onMap = 0;
    for (const t of st.targets.adsb.values()) if (now - t.seen <= ttl) { heard += 1; if (Number.isFinite(t.lat)) onMap += 1; }
    return "ADS-B: 1090.000 MHz · signal " + a.dbfs + " dBFS · " + a.pre + " preambles/s · " + a.ok + " valid msgs/s (CRC ok) · " + a.bad + " CRC fails/s · " + heard + " aircraft heard, " + onMap + " on map";
  }
  function onAdsbHealth(h) {
    const now = Date.now(), a = st.adsbStat || (st.adsbStat = { at: 0 });
    if (!h || h.band !== "adsb") { a.at = 0; a.ready = false; return; }
    if (!a.at) { Object.assign(a, { at: now, pre0: h.preambles || 0, ok0: h.packets.adsb || 0, bad0: h.crcFail || 0, tr0: h.transfers, ready: false }); return; }
    const dt = (now - a.at) / 1000;
    if (dt < 1) return;
    a.pre = Math.round(((h.preambles || 0) - a.pre0) / dt); a.ok = Math.round(((h.packets.adsb || 0) - a.ok0) / dt); a.bad = Math.round(((h.crcFail || 0) - a.bad0) / dt);
    a.flowing = h.transfers > a.tr0;
    a.dbfs = h.iqRMS > 0 ? Math.round(20 * Math.log10(h.iqRMS)) : -99;
    Object.assign(a, { at: now, pre0: h.preambles || 0, ok0: h.packets.adsb || 0, bad0: h.crcFail || 0, tr0: h.transfers, ready: true });
  }
  function renderAdsbStat() {
    const text = adsbStatText();
    for (const n of document.querySelectorAll("[data-sdr-adsbstat]")) { n.hidden = !text; if (n.textContent !== text) n.textContent = text; }
  }
  function pickerHtml() {
    const rows = LAYERS.map((l) => {
      const button = `<button type="button" class="welcome-xl gsr-layer" data-welcome-sdr="${l.key}" aria-pressed="false" title="${esc(l.desc)}">` +
        `<span class="welcome-layer-name">${esc(l.name)}</span><em class="welcome-xl-count" data-sdr-count="${l.key}">—</em>` +
        `<span class="switch" aria-hidden="true"></span></button>`;
      return button;
    }).join("");
    return barHtml("picker") + myDevHtml("picker") + mqttLayerHtml("picker") + rows + rfLayersHtml("picker") + ADSB_STAT_HTML +
      `<p class="gsr-note" data-sdr-ui data-sdr-bandnote>One radio hears one band at a time. The layer you switch on last is tuned; the others keep their pins and show PAUSED.</p>` +
      `<p class="gsr-note gsr-compare" data-sdr-ui>Keep LIVE AIR TRAFFIC, GLOBAL MARITIME TRAFFIC and GLOBAL MESH NODES on as well to compare what the internet reports with what your own antenna hears.</p>`;
  }
  function railHtml() {
    const rows = LAYERS.map((l) =>
      `<button type="button" class="layer gsr-rail-layer" data-sdr-toggle="${l.key}" aria-pressed="false" title="${esc(l.desc)}">` +
      `<span class="layer-name"><span class="swatch" style="background:${l.sw}"></span> ${esc(l.name)}</span>` +
      `<span class="layer-meta"><em data-sdr-count="${l.key}">—</em><span class="switch" aria-hidden="true"></span></span></button>`).join("");
    return barHtml("rail") + myDevHtml("rail") + mqttLayerHtml("rail") + rows + ADSB_STAT_HTML + `<p class="sw-note gsr-note" data-sdr-ui data-sdr-bandnote></p>`;
  }
  function buildRail() {
    const g = document.getElementById("group-sdr");
    if (g && !g.querySelector("[data-sdr-bar]")) g.insertAdjacentHTML("beforeend", railHtml());
  }

  // ------------------------------------------------------------------ render
  function setText(sel, text) { for (const n of document.querySelectorAll(sel)) if (n.textContent !== text) n.textContent = text; }
  // One radio, one band: a layer is live when the radio is tuned to one of its bands.
  function isLive(key) {
    const l = BYKEY[key];
    if (!l) return false;
    if (key === "sat") return Boolean(st.layers.sat);
    if (key === "sitemesh") return Boolean(st.layers.sitemesh);
    if (key === "mesh" && st.mesh.dev) return true; // the mesh radio is the mesh source
    if (!st.dev || !l.tune) return false;
    return (l.bands || [bandOf(l.tune)]).includes(bandOf(st.tuned));
  }
  function countText(key) {
    if (!st.layers[key]) return "—";
    if (key === "range") return receiver() ? "ON" : "TAP MAP";
    if (key === "sat") return st.satInfo ? String(visibleTargets("sat").filter((t) => t.visible).length || visibleTargets("sat").length) : "LOADING";
    if (key === "sitemesh") return String(visibleTargets("sitemesh").length);
    if (key === "mesh" && st.mesh.dev) return String(visibleTargets("mesh").length);
    if (!st.dev) return "NO RADIO";
    if (!isLive(key)) return "PAUSED";
    return String(visibleTargets(key).length);
  }
  function render() {
    const sup = support();
    const live = Boolean(st.dev);
    for (const dot of document.querySelectorAll("[data-sdr-dot]")) { dot.classList.toggle("is-live", live); dot.classList.toggle("is-busy", st.connecting); }
    setText("[data-sdr-status]", st.connecting ? "CONNECTING…" : live ? (st.dev.name || "RADIO").toUpperCase() : sup.ok ? "NO SDR CONNECTED" : "USB SDRS NOT AVAILABLE HERE");
    let sum;
    if (!sup.ok) sum = sup.reason;
    else if (live) sum = `${mhz(st.tuned)} MHz · ${(st.rate / 1e6).toFixed(2)} MS/s · ${st.dev.gainText || "gain " + st.gain + "%"}${st.dev.biasT ? " · BIAS-T ON" : ""}`;
    else sum = "Plug a HackRF, PortaPack or RTL-SDR into this device, then connect.";
    setText("[data-sdr-summary]", sum);
    if (st.wbOpen && st.tab === "tx" && root.GsaSdrTx) root.GsaSdrTx.render(); // refresh the radio note when a radio connects / disconnects
    for (const b of document.querySelectorAll('[data-sdr-act="connect"]')) {
      b.disabled = !sup.ok || st.connecting;
      b.textContent = st.portapackSerial ? "SWITCH PORTAPACK" : live ? "DISCONNECT" : "CONNECT SDR";
      b.classList.toggle("gsr-primary", !live);
    }
    for (const b of document.querySelectorAll('[data-sdr-act="bias"]')) {
      const on = Boolean(st.dev && st.dev.biasT);
      b.disabled = !live;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "BIAS-T ON" : st.biasArmed ? "CONFIRM BIAS-T" : "BIAS-T OFF";
      b.classList.toggle("gsr-warn", on || st.biasArmed);
    }
    const volts = st.dev ? st.dev.biasVolts : "3.3 V HackRF / 4.5 V RTL-SDR Blog";
    setText("[data-sdr-biasnote]", st.biasArmed
      ? `Bias-T will send ${volts} DC up the antenna cable. Only use it with a powered LNA or active antenna. Tap CONFIRM BIAS-T to turn it on.`
      : st.dev && st.dev.biasT ? `Bias-T is ON (${volts} on the antenna port). Tap again to turn it off.`
        : "Bias-T stays off. It sends DC power up the antenna cable (3.3 V HackRF / 4.5 V RTL-SDR Blog); only use it with a powered LNA or active antenna.");
    for (const b of document.querySelectorAll('[data-sdr-act="share"]')) {
      b.setAttribute("aria-pressed", st.share.on ? "true" : "false");
      b.textContent = st.share.on ? "SHARE LIVE FEED: ON" : st.share.armed ? "CONFIRM SHARE LIVE FEED" : "SHARE LIVE FEED: OFF";
      b.classList.toggle("is-on", st.share.on);
      b.classList.toggle("gsr-warn", st.share.armed);
    }
    setText("[data-sdr-sharenote]", shareNote());
    for (const n of document.querySelectorAll("[data-sdr-msg]")) { n.hidden = !st.message; n.textContent = st.message; n.classList.toggle("is-error", st.msgKind === "error"); }
    for (const l of LAYERS) {
      const on = st.layers[l.key];
      for (const b of document.querySelectorAll(`[data-welcome-sdr="${l.key}"], [data-sdr-toggle="${l.key}"]`)) {
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.classList.toggle("on", on);
        b.classList.toggle("is-paused", on && l.tune > 0 && Boolean(st.dev) && !isLive(l.key));
      }
      setText(`[data-sdr-count="${l.key}"]`, countText(l.key));
    }
    setText("[data-sdr-bandnote]", bandNote());
    renderAdsbStat();
    renderMyDevices();
    renderMqttControls();
    renderMeshBar();
    if (root.gsSyncLayerGroups) root.gsSyncLayerGroups();
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) root.GsaWelcome.syncCategoryIcons();
    renderWorkbenchHead();
  }
  function bandNote() {
    const on = LAYERS.filter((l) => l.tune && st.layers[l.key] && !(l.key === "mesh" && st.mesh.dev));
    if (!st.dev) return on.length ? "Connect a radio and the layer you switched on last is tuned first." : "One radio hears one band at a time. The layer you switch on last is tuned; the others keep their pins and show PAUSED.";
    const live = on.filter((l) => isLive(l.key)).map((l) => l.name);
    const paused = on.filter((l) => !isLive(l.key)).map((l) => l.name);
    let s = `Tuned to ${mhz(st.tuned)} MHz${live.length ? " · " + live.join(", ") + " live" : ""}.`;
    if (paused.length) s += ` Paused, pins kept: ${paused.join(", ")}.`;
    return s;
  }

  // ------------------------------------------------------------------ radio + worker
  function serial(fn) { const p = st.queue.then(fn, fn); st.queue = p.catch(() => {}); return p; }
  function ensureWorker() {
    if (st.worker) return st.worker;
    st.worker = new Worker("/sdr-dsp.worker.js?v=" + V);
    st.stats.workers += 1;
    st.worker.onmessage = (ev) => onWorker(ev.data || {});
    st.worker.onerror = (e) => addLog("DSP worker error: " + (e.message || "unknown"));
    return st.worker;
  }
  function config(extra) {
    if (!st.worker) return;
    const rx = receiver();
    st.worker.postMessage(Object.assign({ t: "config", rate: st.rate, center: st.center, tuned: st.tuned, device: st.dev ? st.dev.kind : "", mode: st.mode, audioOn: !st.muted && !decoderHoldsAudio(), squelch: st.squelch, ctcss: st.ctcss || "off", volume: 0.8, ref: rx ? { lat: rx.lat, lon: rx.lon } : null }, extra || {}));
  }
  function setMessage(text, kind) { st.message = text || ""; st.msgKind = kind || ""; render(); }

  async function connectClick() {
    if (st.connecting) return;
    if (st.dev) { await disconnect(); return; }
    const sup = support();
    if (!sup.ok) return;
    if (st.portapackSerial) { await portapackSerial(); return; }
    st.connecting = true; setMessage("");
    let drv;
    try { st.stats.usbCalls += 1; drv = await D().request(); }
    catch (e) { st.connecting = false; setMessage(D().friendlyError(e), /No radio was picked/.test(D().friendlyError(e)) ? "" : "error"); return; }
    if (drv && drv.portapack) { await portapackSwitch(drv.dev); return; }
    await useDevice(drv);
  }
  async function portapackSwitch(dev) {
    setMessage("PortaPack found. Switching it to HackRF mode…");
    try { await D().portapackSwitchUsb(dev); }
    catch (e) {
      st.connecting = false;
      if (support().serial) { st.portapackSerial = true; setMessage("Tap SWITCH PORTAPACK and pick the PortaPack serial port to put it in HackRF mode."); }
      else setMessage("On the PortaPack, open the HackRF mode app, then tap Connect SDR and pick HackRF One.", "error");
      return;
    }
    await afterPortapack();
  }
  async function portapackSerial() {
    st.connecting = true; render();
    try { await D().portapackSwitchSerial(); st.portapackSerial = false; await afterPortapack(); }
    catch (e) { st.connecting = false; st.portapackSerial = false; setMessage("Couldn't reach the PortaPack. On it, open HackRF mode, then tap Connect SDR and pick HackRF One.", "error"); }
  }
  async function afterPortapack() {
    addLog("PortaPack sent the hackrf command; waiting for HackRF mode");
    const hr = await D().waitForHackrf(8000).catch(() => null);
    if (hr) { try { await useDevice(await D().openDevice(hr)); return; } catch (e) { /* fall through */ } }
    st.connecting = false;
    setMessage("PortaPack switched to HackRF mode. Tap Connect SDR again and pick HackRF One (if the screen did not change, open HackRF mode on the PortaPack).");
  }
  async function useDevice(drv) {
    st.dev = drv; st.connecting = false; st.biasArmed = false;
    st.message = "";
    ensureWorker();
    if (!drv.sim && root.navigator.usb && !st.usbWatch) {
      st.usbWatch = true;
      root.navigator.usb.addEventListener("disconnect", (ev) => { if (st.dev && st.dev.dev === ev.device) { addLog("Radio unplugged"); disconnect(true); } });
    }
    addLog(`Connected ${drv.name}${drv.version ? " (" + drv.version + ")" : ""}${drv.tuner ? " · tuner " + drv.tuner : ""}`);
    try {
      await serial(() => drv.setBiasT(false));
      await serial(() => drv.setGain(st.gain));
      const focus = focusLayer();
      await tune(focus ? focus.tune : st.tunerHz, { mode: focus ? focus.mode : st.mode, quiet: true });
      await serial(() => drv.start((buf) => onSamples(buf), (n, err) => onDrop(n, err)));
      if (drv.sim) st.worker.postMessage({ t: "sim", on: true, rx: receiver() });
    } catch (e) { addLog("Start failed: " + D().friendlyError(e, drv.kind)); setMessage(D().friendlyError(e, drv.kind), "error"); await disconnect(true); return; }
    render();
  }
  function onSamples(buf) {
    if (root.GsaSdrMayhem && root.GsaSdrMayhem.isActive()) root.GsaSdrMayhem.onSamples(buf, st.dev ? st.dev.fmt : "s8");
    if (root.GsaSdrExtras && root.GsaSdrExtras.isAnalogVideoActive()) root.GsaSdrExtras.onVideoSamples(buf, st.dev ? st.dev.fmt : "s8", st.rate);
    if (st.worker) st.worker.postMessage({ t: "iq", buf, fmt: st.dev ? st.dev.fmt : "s8" }, [buf]);
  }
  function onDrop(n, err) { if (st.worker) st.worker.postMessage({ t: "drop", n }); if (err) { addLog("USB stream stopped: " + D().friendlyError(err)); disconnect(true); } }
  async function disconnect(silent) {
    if (root.GsaSdrTx && root.GsaSdrTx.stopAll) root.GsaSdrTx.stopAll("radio disconnected");
    if (root.GsaSdrMayhem && root.GsaSdrMayhem.onRadioDisconnect) root.GsaSdrMayhem.onRadioDisconnect();
    if (root.GsaSdrExtras && root.GsaSdrExtras.onRadioDisconnect) root.GsaSdrExtras.onRadioDisconnect();
    const d = st.dev;
    st.dev = null; st.connecting = false; st.scan = false; st.biasArmed = false;
    if (st.worker) st.worker.postMessage({ t: "sim", on: false });
    if (d) { try { await d.close(); } catch (e) { /* already gone */ } if (!silent) addLog("Disconnected " + d.name); }
    render();
    renderWorkbench();
  }

  async function tune(hz, opts) {
    opts = opts || {};
    if (!opts.keepTrack) st.satTrack = null;
    if (st.sweep && st.sweep.on && !opts.fromSweep) st.sweep.on = false;
    const dev = st.dev;
    const band = bandOf(hz);
    if (dev) hz = Math.max(dev.minHz, Math.min(dev.maxHz, hz));
    if (band === "ble" && dev && !isHackrf()) { addLog("Bluetooth LE needs a HackRF (2.4 GHz); this radio stops at " + mhz(dev.maxHz) + " MHz."); setMessage("Requires HackRF (2.4 GHz) for Bluetooth LE."); renderWorkbench(); return; }
    const rtl = Boolean(dev) && !isHackrf();
    const plan = { adsb: [2.0e6, 0], uat: [2083334, 0], mesh: [2.0e6, 300e3], ble: [4.0e6, 1e6], lte: [rtl ? 1.92e6 : 3.84e6, 0] }[band] || [2.4e6, 300e3];
    const rate = opts.rate || plan[0], center = opts.center != null ? opts.center : (hz - plan[1]);
    if (opts.mode) st.mode = opts.mode;
    const prevBand = bandOf(st.tuned);
    st.tuned = hz;
    if (!opts.fromLayer) st.tunerHz = hz;
    if (dev) {
      try {
        await serial(async () => {
          if (st.rate !== rate) await dev.setSampleRate(rate);
          await dev.setFrequency(center);
          if (dev.kind === "hackrf") await hackrfBandProfile(dev, band, rate);
        });
      } catch (e) { addLog("Tune failed: " + D().friendlyError(e, dev.kind)); }
    }
    st.rate = rate; st.center = center;
    config();
    if (!opts.quiet || prevBand !== band) addLog(`Tuned ${mhz(hz)} MHz (${band.toUpperCase()}) · ${st.mode}`);
    render();
    renderTuner();
  }
  // HackRF on 1090/978 MHz starts from what the PortaPack Mayhem ADS-B RX app uses: 2 MS/s,
  // 2.5 MHz baseband filter, LNA 32, VGA 32, RF amp ON (about +14 dB). Moving the gain slider
  // while there overrides LNA/VGA; every other band goes back to the slider gain, amp off.
  async function hackrfBandProfile(dev, band, rate) {
    const air = band === "adsb" || band === "uat";
    // GS-245: ATSC TV is 6 MHz wide with its pilot 2.69 MHz below center. The default
    // <= 0.75 x rate rule picked the 6 MHz baseband filter at 8 MS/s, which rolls off right at
    // the pilot, so ATSC gets the 8 MHz filter (10 MHz at 10 MS/s) and the +14 dB RF amp on
    // (the TV tab's RF AMP button can turn the amp off near a strong tower).
    const atsc = band === "atsc";
    if (dev.setBaseband) {
      let bw = 1750000;
      for (const f of [1750000, 2500000, 3500000, 5000000, 5500000, 6000000, 7000000, 8000000, 9000000, 10000000]) if (f <= rate * 0.75) bw = f;
      let targetBw = air ? 2500000 : bw;
      if (atsc) targetBw = rate >= 9.5e6 ? 10000000 : 8000000;
      if (dev._lastBw !== targetBw) { await dev.setBaseband(targetBw); dev._lastBw = targetBw; }
    }
    if (dev.setGainDb) { if (air && !st.airGainTouched) await dev.setGainDb(32, 32); else if (dev.airGain) await dev.setGain(st.gain); dev.airGain = air && !st.airGainTouched; }
    // GS-245 (Will, 6:29 PM CT): the +14 dB RX RF amp is ON by default for every receive band
    // (trunked, analog, FM, ATSC, ADS-B, ...). It only follows the shared RF AMP toggle, so
    // changing bands or frequencies never silently turns it off.
    const wantAmp = st.rxAmp !== false;
    if (dev.setAmp && (dev._lastAmp !== wantAmp || Boolean(dev.amp) !== wantAmp)) { await dev.setAmp(wantAmp); dev._lastAmp = wantAmp; }
  }
  // GS-245: live RF amp / gain control for the Digital TV tab and Pop-Out TV.
  function atscBandNow() { return Boolean(st.dev) && bandOf(st.tuned) === "atsc"; }
  async function setAtscAmp(on) {
    st.rxAmp = Boolean(on);
    st.atscAmp = st.rxAmp;
    const dev = st.dev;
    if (dev && dev.kind === "hackrf" && dev.setAmp && !txBusy()) {
      try { await serial(async () => { await dev.setAmp(st.rxAmp); dev._lastAmp = st.rxAmp; }); } catch (e) { addLog("RF amp switch failed: " + D().friendlyError(e, dev.kind)); }
      renderTuner();
    }
    syncRxAmpButtons();
    if (root.GsaSdrMayhem && root.GsaSdrMayhem.renderTvSats) { try { root.GsaSdrMayhem.renderTvSats(); } catch (e) { /* */ } }
    return st.rxAmp;
  }
  function txBusy() { try { return Boolean(root.GsaSdrTx && root.GsaSdrTx.state && root.GsaSdrTx.state().transmitting); } catch (e) { return false; } }
  function syncRxAmpButtons() {
    if (!st.wb) return;
    const on = st.rxAmp !== false;
    for (const b of st.wb.querySelectorAll("[data-gsr-rxamp]")) {
      b.textContent = "RF AMP: " + (on ? "ON" : "OFF");
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.classList.toggle("is-on", on);
      b.disabled = Boolean(st.dev) && !isHackrf();
    }
  }
  function setGainPct(pct) {
    pct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    st.gain = pct;
    if (st.dev && st.dev.airGain) { st.airGainTouched = true; st.dev.airGain = false; }
    if (st.wb) { const g = st.wb.querySelector("[data-gsr-gain]"); if (g) g.value = String(pct); const gv = st.wb.querySelector("[data-gsr-gv]"); if (gv) gv.textContent = st.gain + "%"; }
    clearTimeout(st.gainTimer); st.gainTimer = setTimeout(applyGain, 120);
  }
  function focusLayer() {
    for (let i = st.order.length - 1; i >= 0; i -= 1) { const l = BYKEY[st.order[i]]; if (l && l.tune && st.layers[l.key] && !(l.key === "mesh" && st.mesh.dev)) return l; }
    return null;
  }

  // ------------------------------------------------------------------ layer switches
  function setLayer(key, on) {
    const l = BYKEY[key];
    if (!l) return;
    st.layers[key] = Boolean(on);
    st.order = st.order.filter((k) => k !== key);
    if (on) st.order.push(key);
    if (root.GsaWelcome && root.GsaWelcome.stopSpin) root.GsaWelcome.stopSpin();
    if (key === "range") {
      L().show("range", on);
      if (on && !receiver()) armPin(); else st.awaitingPin = false;
      drawRange();
      render();
      return;
    }
    L().show(key, on);
    if (key === "sat") { if (on) startSats(); else stopSats(); hideCardFor(key); render(); return; }
    if (key === "sitemesh") { if (on) startSiteMeshPeers(); else stopSiteMeshPeers(); drawHopLines(); hideCardFor(key); render(); return; }
    if (on) { redraw(key); if (key === "mesh") { meshFeedAll(); drawHopLines(); } if (st.dev && !(key === "mesh" && st.mesh.dev)) tune(l.tune, { mode: l.mode, fromLayer: true }); }
    else {
      L().clear(key); st.targets[key].clear();
      const next = focusLayer();
      if (st.dev && !(key === "mesh" && st.mesh.dev) && (l.bands || [bandOf(l.tune)]).includes(bandOf(st.tuned))) tune(next ? next.tune : st.tunerHz, { mode: next ? next.mode : undefined, fromLayer: Boolean(next) });
    }
    hideCardFor(key);
    drawRange();
    render();
  }
  function hideCardFor(key) {
    if (!st.layers[key] && st.lastCardKind === key) { const box = document.getElementById("selected"); if (box) box.hidden = true; st.lastCardId = ""; }
  }
  function clearAll() {
    for (const l of LAYERS) if (st.layers[l.key]) setLayer(l.key, false);
    for (const k of Object.keys(st.targets)) { st.targets[k].clear(); L() && L().clear(k); }
    st.order = []; st.awaitingPin = false;
    drawRange();
    render();
  }

  // Receiver pin: use the position the site already knows; otherwise the next globe tap.
  let pinHandler = null;
  function armPin() {
    st.awaitingPin = true;
    setMessage("Tap the globe where your antenna is to place the receiver.");
    const v = viewerFn && viewerFn();
    if (!v || pinHandler) return;
    pinHandler = new root.Cesium.ScreenSpaceEventHandler(v.scene.canvas);
    pinHandler.setInputAction((click) => {
      if (!st.awaitingPin) return;
      const cart = v.camera.pickEllipsoid(click.position, v.scene.globe.ellipsoid);
      if (!cart) return;
      const c = root.Cesium.Cartographic.fromCartesian(cart);
      setReceiver({ lat: root.Cesium.Math.toDegrees(c.latitude), lon: root.Cesium.Math.toDegrees(c.longitude), name: "Receiver pin" });
    }, root.Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }
  function setReceiver(rx) {
    st.rx = rx; st.awaitingPin = false;
    if (st.message.startsWith("Tap the globe")) st.message = "";
    config();
    drawRange();
    render();
  }
  function drawRange() {
    if (!L()) return;
    if (!st.layers.range) { L().setRange(null); return; }
    const rx = receiver();
    let far = 0;
    if (rx) for (const k of MAPKEYS) for (const t of visibleTargets(k)) { if (k === "sat" || k === "meter" || t.fixed) continue; if (!isLive(k)) continue; const d = L().distanceKm(rx, t); if (d < 600) far = Math.max(far, d); }
    st.liveKm = far;
    L().setRange(rx, far);
  }

  // ------------------------------------------------------------------ worker messages
  function onWorker(m) {
    switch (m.t) {
      case "fft": st.fftRow = m.db; drawSpectrum(m); onSweepFft(m); break;
      case "level": st.level = m.db; pushZspan(m.db); if (root.GsaSdrExtras) root.GsaSdrExtras.onLevel(m.db); break;
      case "tone": if (root.GsaSdrExtras) root.GsaSdrExtras.onTone(m); break;
      case "rds": if (root.GsaSdrExtras) root.GsaSdrExtras.onRds(m); break;
      case "audio": playAudio(m); break;
      case "adsb": onAdsb(m.msg); break;
      case "ais": onAis(m.msg); break;
      case "aprs": onAprs(m.msg); break;
      case "sonde": onSonde(m.msg); break;
      case "pager": onPager(m.msg); break;
      case "device": onDevice(m.msg); break;
      case "mesh": onMesh(m.msg); break;
      case "uat": onUat(m.msg); break;
      case "fisb": onFisb(m.msg); break;
      case "acars": onAcars(m.msg); break;
      case "dispatch": onDispatch(m.msg); break;
      case "meter": onMeter(m.msg); break;
      case "hd": onHd(m.msg); break;
      case "hdside": onHdSide(m.msg); break;
      case "lte": onLte(m.msg); break;
      case "ft8": onFt8(m.msg); break;
      case "ble": onBle(m.msg); break;
      case "eot": onEot(m.msg); break;
      case "burst": st.bursts.unshift({ t: nowTime(), at: Date.now(), runs: m.runs || [], label: plain(m.label), rssi: m.rssi, freq: st.tuned }); if (st.bursts.length > 30) st.bursts.length = 30; if (st.wbOpen && st.tab === "spectrum") renderSpectrumTab(); break;
      case "act": st.act = m.list || []; st.actFloor = m.floor; if (st.wbOpen && st.tab === "spectrum") renderSpectrumTab(); break;
      case "atsc": if (m.msg && m.msg.on) { st.atsc[m.msg.channel || mhz(m.msg.freq)] = Object.assign({ t: nowTime(), at: Date.now() }, m.msg); if (st.wbOpen && st.tab === "trains") renderTrains(); } break;
      case "health": st.health = m.h; onAdsbHealth(m.h); renderAdsbStat(); if (st.wbOpen && st.tab === "log") renderLog(); break;
      case "cap": st.cap = { on: m.on, bytes: m.bytes, secs: m.secs }; if (st.wbOpen && st.tab === "capture") renderCapture(); break;
      case "capdata": saveCapture(m); break;
      case "log": addLog(m.text); break;
      case "decoded": if (testWaiters[m.id]) { testWaiters[m.id](m.out); delete testWaiters[m.id]; } break;
      default: break;
    }
  }
  function visibleTargets(key) {
    const map = st.targets[key];
    if (!map) return [];
    const ttl = BYKEY[key].ttl, now = Date.now();
    const out = [];
    for (const t of map.values()) if (now - t.seen <= (t.ttl || ttl) && Number.isFinite(t.lat)) out.push(t);
    return out;
  }
  let drawQueued = false;
  const dirtyKinds = new Set();
  function scheduleDraw(kind) {
    dirtyKinds.add(kind);
    if (drawQueued) return;
    drawQueued = true;
    setTimeout(() => {
      drawQueued = false;
      for (const k of dirtyKinds) redraw(k);
      dirtyKinds.clear();
      drawRange();
      render();
      refreshCard();
    }, 250);
  }
  function redraw(key) {
    if (!L() || !st.layers[key]) return;
    const now = Date.now(), ttl = BYKEY[key].ttl;
    for (const [id, t] of st.targets[key]) {
      if (now - t.seen > (t.ttl || ttl)) { st.targets[key].delete(id); L().removeItem(key, id); continue; }
      if (Number.isFinite(t.lat)) L().upsert(key, t);
    }
  }
  function touch(key, id, init) {
    const map = st.targets[key];
    let t = map.get(id);
    if (!t) { t = Object.assign({ id, first: Date.now(), packets: 0, track: [] }, init); map.set(id, t); if (map.size > 600) map.delete(map.keys().next().value); }
    t.seen = Date.now(); t.packets += 1;
    return t;
  }
  function pushTrack(t, max) {
    const last = t.track[t.track.length - 1];
    if (!last || Math.abs(last[0] - t.lon) + Math.abs(last[1] - t.lat) > 0.002) { t.track.push([t.lon, t.lat]); if (t.track.length > (max || 60)) t.track.shift(); }
  }
  function accepts(key) { return st.layers[key] || st.wbOpen; }
  function onAdsb(m) {
    if (!m || !m.icao || !accepts("adsb")) return;
    const t = touch("adsb", m.icao, { icao: m.icao });
    if (m.callsign) t.callsign = m.callsign;
    if (Number.isFinite(m.alt)) t.alt = m.alt;
    if (Number.isFinite(m.speed)) t.speed = m.speed;
    if (Number.isFinite(m.heading)) t.heading = m.heading;
    if (Number.isFinite(m.vrate)) t.vrate = m.vrate;
    if (Number.isFinite(m.rssi)) t.rssi = m.rssi;
    if (Number.isFinite(m.lat)) { t.lat = m.lat; t.lon = m.lon; t.cpr = m.cpr; pushTrack(t); }
    t.name = t.callsign || m.icao;
    t.label = t.callsign || m.icao;
    scheduleDraw("adsb");
  }
  function shipType(n) { for (const [a, b, s] of SHIPTYPES) if (n >= a && n <= b) return s; return n ? "Type " + n : ""; }
  function onAis(m) {
    if (!m || !m.mmsi || !accepts("ais")) return;
    const t = touch("ais", m.mmsi, { mmsi: m.mmsi });
    for (const k of ["sog", "cog", "heading", "callsign", "dest", "status", "channel"]) if (m[k] != null && m[k] !== "") t[k] = m[k];
    if (m.name) t.shipName = m.name;
    if (m.shiptype != null) t.shiptype = m.shiptype;
    if (m.classB) t.cls = "B"; else if (m.aton) t.cls = "AtoN"; else if (m.base) t.cls = "Base station"; else if (m.type <= 3 || m.type === 5) t.cls = "A";
    if (Number.isFinite(m.lat)) { t.lat = m.lat; t.lon = m.lon; pushTrack(t, 40); }
    if (m.aton) t.icon = "aton";
    t.name = t.shipName || "MMSI " + m.mmsi;
    t.label = t.shipName || m.mmsi;
    scheduleDraw("ais");
  }
  function onAprs(m) {
    if (!m || !m.call || !accepts("aprs")) return;
    const t = touch("aprs", m.call, { call: m.call });
    for (const k of ["symbol", "comment", "status", "format", "speedKn", "course"]) if (m[k] != null && m[k] !== "") t[k] = m[k];
    if (m.path) t.digis = m.path; // digipeater path text (item.path is the map polyline in sdr-layers.js)
    if (Number.isFinite(m.lat)) { t.lat = m.lat; t.lon = m.lon; pushTrack(t, 30); }
    t.name = m.call; t.label = m.call;
    scheduleDraw("aprs");
  }
  // Simple landing prediction: rise at the measured rate to a 30 km burst, then descend on a
  // parachute (5 m/s at the ground, faster high up), drifting with the last measured wind.
  function predict(t) {
    if (!Number.isFinite(t.alt) || !Number.isFinite(t.vE)) return;
    const burstAlt = Math.max(30000, t.alt + 50);
    const vE = t.vE, vN = t.vN;
    let lat = t.lat, lon = t.lon, alt = t.alt;
    const step = (secs) => { const d = L().destination({ lat, lon }, (Math.hypot(vE, vN) * secs) / 1000, (Math.atan2(vE, vN) * 180) / Math.PI); lat = d.lat; lon = d.lon; };
    if (t.vU > 0.5) {
      const up = (burstAlt - alt) / t.vU;
      step(up); alt = burstAlt;
      t.burst = { lat, lon, alt: burstAlt };
    } else t.burst = null;
    let secs = 0;
    while (alt > 0 && secs < 4 * 3600) { const rate = 5 * Math.sqrt(Math.max(1, Math.exp(alt / 7200))); const dt = 30; step(dt * 0.6); alt -= rate * dt; secs += dt; }
    t.landing = { lat, lon };
    t.landMin = Math.round(((t.vU > 0.5 ? (burstAlt - t.alt) / t.vU : 0) + secs) / 60);
  }
  function onSonde(m) {
    if (!m || !m.serial || !accepts("sonde")) return;
    const t = touch("sonde", m.serial, { serial: m.serial, path: [] });
    for (const k of ["alt", "vE", "vN", "vU", "sats", "battery", "frame", "type", "tempC", "rh", "ptu"]) if (m[k] != null) t[k] = m[k];
    if (Number.isFinite(m.lat)) {
      t.lat = m.lat; t.lon = m.lon;
      const last = t.path[t.path.length - 1];
      if (!last || Math.abs(last[0] - m.lon) + Math.abs(last[1] - m.lat) > 0.0005) { t.path.push([m.lon, m.lat, m.alt]); if (t.path.length > 400) t.path.shift(); }
      if (!t.predAt || Date.now() - t.predAt > 5000) { t.predAt = Date.now(); predict(t); }
    }
    t.icon = "sonde";
    t.name = m.serial; t.label = m.serial + (Number.isFinite(t.alt) ? " · " + Math.round(t.alt) + " m" : "");
    scheduleDraw("sonde");
  }
  function onPager(m) {
    const key = m.capcode + "|" + m.text;
    const prev = st.pagers.find((p) => p.key === key && Date.now() - p.at < 20000);
    if (prev) { prev.repeats += 1; return; }
    st.pagers.unshift({ key, at: Date.now(), t: nowTime(), freq: st.tuned, proto: m.proto, baud: m.baud, capcode: m.capcode, func: m.func, kind: m.kind, text: plain(m.text), repeats: 1 });
    if (st.pagers.length > 300) st.pagers.length = 300;
    if (st.wbOpen && st.tab === "pagers") renderPagers();
    badge("pagers", st.pagers.length);
  }
  function onDevice(m) {
    let d = st.devices.find((x) => x.kind === m.kind && x.id === m.id);
    if (!d) { d = { kind: m.kind, id: m.id, first: nowTime(), count: 0 }; st.devices.unshift(d); if (st.devices.length > 200) st.devices.pop(); }
    Object.assign(d, { kpa: m.kpa, tempC: m.tempC, humidity: m.humidity, fmt: m.fmt, detail: m.detail, rssi: m.rssi, last: nowTime(), at: Date.now(), freq: st.tuned });
    d.count += 1;
    if (st.wbOpen && st.tab === "devices") renderDevices();
    badge("devices", st.devices.length);
  }
  // ---- Phase 2 handlers
  function onMesh(m) {
    if (!m || !m.id || !accepts("mesh")) return;
    if (st.mesh.dev) { st.mesh.otaSkipped += 1; return; } // the connected mesh radio is authoritative
    const t = touch("mesh", m.id, { nodeId: m.id });
    for (const k of ["proto", "longName", "shortName", "hw", "portName", "snr", "rssi", "hops", "sf", "bw", "preset", "encrypted", "nodeType", "channel", "cfoHz", "alt"]) if (m[k] != null && m[k] !== "") t[k] = m[k];
    if (m.to) t.to = m.to;
    if (Number.isFinite(m.lat) && (m.lat || m.lon)) { t.lat = m.lat; t.lon = m.lon; pushTrack(t, 40); }
    t.icon = "mesh"; t.src = "sdr";
    t.name = t.longName || t.shortName || m.id;
    t.label = t.shortName || t.longName || m.id;
    scheduleDraw("mesh");
  }
  function onUat(m) {
    if (!m || !m.icao || !accepts("uat")) return;
    const t = touch("uat", "ac-" + m.icao, { icao: m.icao });
    for (const k of ["callsign", "alt", "altType", "speed", "heading", "vrate", "addrType", "ground", "nic", "emitter"]) if (m[k] != null && m[k] !== "") t[k] = m[k];
    if (Number.isFinite(m.lat)) { t.lat = m.lat; t.lon = m.lon; pushTrack(t); }
    t.icon = "uat"; t.uatKind = "aircraft";
    t.name = t.callsign || m.icao; t.label = t.callsign || m.icao;
    scheduleDraw("uat");
  }
  function onFisb(m) {
    if (!m || !m.ground || !accepts("uat")) return;
    const g = m.ground;
    const t = touch("uat", "gs-" + g.lat.toFixed(3) + "," + g.lon.toFixed(3), { uatKind: "tower", fixed: true, ttl: 30 * 60e3 });
    Object.assign(t, { lat: g.lat, lon: g.lon, slot: g.slot, site: g.site, icon: "tower", name: "FIS-B ground station", label: "FIS-B" });
    t.products = (t.products || 0) + m.texts.length;
    for (const x of m.texts) metarPin(x);
    scheduleDraw("uat");
  }
  function loadAirports() {
    if (st.airports || st.airportsLoading) return;
    st.airportsLoading = true;
    fetch("/geo/us-airports.json").then((r) => (r.ok ? r.json() : null)).then((j) => { st.airports = (j && j.airports) || {}; st.airportsLoading = false; for (const x of st.pendingWx || []) metarPin(x); st.pendingWx = []; }).catch(() => { st.airportsLoading = false; });
  }
  function metarPin(x) {
    const mm = /^(?:METAR|SPECI|TAF)?\s*(K?[A-Z0-9]{3,4})\s/.exec(x.text);
    if (!mm) return;
    if (!st.airports) { (st.pendingWx = st.pendingWx || []).push(x); if (st.pendingWx.length > 40) st.pendingWx.shift(); loadAirports(); return; }
    const icao = mm[1], faa = icao.length === 4 && icao[0] === "K" ? icao.slice(1) : icao, a = st.airports[faa] || st.airports[icao];
    if (!a) return;
    const t = touch("uat", "wx-" + icao, { uatKind: "metar", fixed: true, ttl: 90 * 60e3 });
    Object.assign(t, { lat: a[3], lon: a[4], icao, airport: a[0], city: a[1] + (a[2] ? ", " + a[2] : ""), metar: plain(x.text), wxTime: x.time, icon: "metar", name: icao + " weather", label: icao });
    scheduleDraw("uat");
  }
  function onAcars(m) {
    if (!m) return;
    if (m.text || m.label) { st.acarsMsgs.unshift({ t: nowTime(), proto: m.proto, freq: m.freq || st.tuned, flight: plain(m.flight || m.reg || m.src || ""), label: plain(m.label || ""), text: plain(m.text || "") }); if (st.acarsMsgs.length > 150) st.acarsMsgs.length = 150; }
    if (!accepts("acars")) return;
    if (m.gsLat != null) {
      const t = touch("acars", "gs-" + m.src, { fixed: true, ttl: 2 * 3600e3 });
      Object.assign(t, { lat: m.gsLat, lon: m.gsLon, gsName: m.gsName, addr: m.src, icon: "gs", acarsKind: "ground", name: (m.gsName || "VDL2") + " ground station", label: m.gsName || m.src, proto: "VDL2", freq: m.freq });
      scheduleDraw("acars");
      return;
    }
    const id = m.flight || m.reg || m.src;
    if (!id) return;
    const t = touch("acars", "ac-" + id, { acarsKind: "aircraft" });
    for (const k of ["flight", "reg", "label", "proto", "freq", "alt", "msn"]) if (m[k] != null && m[k] !== "") t[k] = m[k];
    t.msgs = [{ t: nowTime(), label: plain(m.label), text: plain(m.text) }].concat(t.msgs || []).slice(0, 5);
    if (Number.isFinite(m.lat)) { t.lat = m.lat; t.lon = m.lon; pushTrack(t, 30); }
    t.icon = "acars"; t.name = t.flight || t.reg || id; t.label = t.flight || t.reg || id;
    scheduleDraw("acars");
  }
  function onDispatch(m) {
    if (!m || !accepts("dispatch")) return;
    const id = m.proto + "-" + (m.radioId || "?");
    const t = touch("dispatch", id, { proto: m.proto, radioId: m.radioId });
    for (const k of ["talkgroup", "speed", "heading", "radius", "freq"]) if (m[k] != null) t[k] = m[k];
    if (Number.isFinite(m.lat)) { t.lat = m.lat; t.lon = m.lon; pushTrack(t, 30); }
    t.icon = "dispatch"; t.name = m.proto + " radio " + (m.radioId || ""); t.label = m.proto + " " + (m.radioId || "");
    scheduleDraw("dispatch");
  }
  // Meters never send a position: spread them on a small deterministic ring near the receiver.
  function onMeter(m) {
    if (!m || !m.id) return;
    onDevice({ kind: "Meter", id: m.id, fmt: m.proto, detail: m.kind + " · reading " + m.consumption + (m.tamper ? " · tamper flag" : ""), rssi: m.rssi });
    if (!accepts("meter")) return;
    const t = touch("meter", m.id, { meterId: m.id, fixed: true });
    Object.assign(t, { proto: m.proto, ert: m.ert, meterKind: m.kind, consumption: m.consumption, tamper: m.tamper, rssi: m.rssi });
    const rx = receiver();
    if (rx && !Number.isFinite(t.lat)) { let h = 0; for (const c of String(m.id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const p = L().destination(rx, 0.3 + (h % 2200) / 1000, h % 360); t.lat = p.lat; t.lon = p.lon; }
    t.icon = "meter"; t.name = m.kind + " meter " + m.id; t.label = m.kind + " " + String(m.id).slice(-4);
    scheduleDraw("meter");
  }
  function onHd(m) {
    if (!m || !m.call || !accepts("hd")) return;
    const t = touch("hd", m.call, { fixed: true });
    Object.assign(t, { call: m.call, stationName: m.name, freq: m.freq, programs: m.programs, icon: "hd", name: m.call + " · " + m.name, label: m.call + " HD" });
    if (Number.isFinite(m.lat)) { t.lat = m.lat; t.lon = m.lon; }
    if (st.hdSide && Math.abs(st.hdSide.freq - m.freq) < 50e3) t.sidebands = st.hdSide;
    scheduleDraw("hd");
  }
  function onHdSide(m) {
    if (!m) return;
    st.hdSide = Object.assign({ at: Date.now() }, m);
    for (const t of st.targets.hd.values()) if (Math.abs(t.freq - m.freq) < 50e3) t.sidebands = st.hdSide;
  }
  function onLte(m) {
    if (!m) return;
    if (m.kind === "cell") {
      let c = st.cells.find((x) => Math.abs(x.freq - m.freq) < 1e5 && x.nid2 === m.nid2);
      if (!c) { c = { freq: m.freq, nid2: m.nid2, first: nowTime(), count: 0 }; st.cells.unshift(c); if (st.cells.length > 40) st.cells.pop(); }
      Object.assign(c, { score: m.score, last: nowTime(), at: Date.now() }); c.count += 1;
      if (st.wbOpen && st.tab === "trains") renderTrains();
      return;
    }
    const key = m.msgId + "-" + m.serial;
    if (!st.alerts.find((a) => a.key === key)) { st.alerts.unshift({ key, t: nowTime(), category: plain(m.category), text: plain(m.text), freq: m.freq }); if (st.alerts.length > 40) st.alerts.pop(); }
    if (st.wbOpen && st.tab === "trains") renderTrains();
    if (!accepts("lte") || !m.poly || m.poly.length < 3) return;
    const t = touch("lte", key, { fixed: true });
    const lat = m.poly.reduce((a, p) => a + p[0], 0) / m.poly.length, lon = m.poly.reduce((a, p) => a + p[1], 0) / m.poly.length;
    Object.assign(t, { lat, lon, poly: m.poly, category: m.category, text: m.text, msgId: m.msgId, serial: m.serial, freq: m.freq, icon: "lte", name: m.category, label: (m.category || "Alert").split(" (")[0].toUpperCase() });
    scheduleDraw("lte");
  }
  function onFt8(m) {
    if (!m || !m.call || !Number.isFinite(m.lat) || !accepts("aprs")) return;
    const t = touch("aprs", "ft8-" + m.call, { call: m.call, ttl: 30 * 60e3 });
    Object.assign(t, { lat: m.lat, lon: m.lon, grid: m.grid, mode: m.mode, snr: m.snr, ftText: plain(m.text), freq: m.freq, icon: "ft8", name: m.call + " (" + m.mode + ")", label: m.call });
    scheduleDraw("aprs");
  }
  function onBle(m) {
    if (!m || !m.addr) return;
    let d = st.ble.find((x) => x.addr === m.addr);
    if (!d) { d = { addr: m.addr, first: nowTime(), count: 0 }; st.ble.unshift(d); if (st.ble.length > 200) st.ble.pop(); }
    Object.assign(d, { name: plain(m.name || d.name || ""), company: plain(m.company || d.company || ""), tag: plain(m.tag || d.tag || ""), pdu: m.pdu, rssi: m.rssi, txPower: m.txPower, chan: m.chan, last: nowTime(), at: Date.now() });
    d.count += 1;
    if (st.wbOpen && st.tab === "ble") renderBle();
    badge("ble", st.ble.length);
  }
  function onEot(m) {
    if (!m) return;
    let d = st.trains.find((x) => x.unit === m.unit && x.kind === m.kind);
    if (!d) { d = { unit: m.unit, kind: m.kind, first: nowTime(), count: 0 }; st.trains.unshift(d); if (st.trains.length > 100) st.trains.pop(); }
    Object.assign(d, { psi: m.psi, charge: m.charge, battery: m.battery, motion: m.motion, markerLight: m.markerLight, valve: m.valve, last: nowTime(), at: Date.now(), freq: st.tuned });
    d.count += 1;
    if (st.wbOpen && st.tab === "trains") renderTrains();
    badge("trains", st.trains.length + st.alerts.length);
  }
  // ---- satellites (lazy: the script and orbit data load only when the layer is switched on)
  let satsScript = null;
  function startSats() {
    const go = () => root.GsaSdrSats.start(receiver, onSats, (e) => { addLog("Satellites: " + (e && e.message)); st.satInfo = { error: true }; render(); });
    if (root.GsaSdrSats) { go(); return; }
    if (satsScript) return;
    satsScript = document.createElement("script");
    satsScript.src = "/sdr-sats.js?v=" + V; satsScript.async = true;
    satsScript.onload = () => { if (st.layers.sat) go(); };
    satsScript.onerror = () => { satsScript = null; addLog("Satellites: could not load sdr-sats.js"); };
    document.head.appendChild(satsScript);
  }
  function stopSats() { if (root.GsaSdrSats) root.GsaSdrSats.stop(); st.satTrack = null; if (L()) L().clear("sat"); st.targets.sat.clear(); st.satInfo = null; }
  function onSats(list) {
    if (!st.layers.sat) return;
    st.satInfo = root.GsaSdrSats.info();
    const rx = receiver();
    for (const r of list) {
      if (!Number.isFinite(r.lat)) continue;
      const t = st.targets.sat.get(r.id) || { id: r.id, first: Date.now(), packets: 0 };
      Object.assign(t, { seen: Date.now(), lat: r.lat, lon: r.lon, altKm: r.altKm, norad: r.norad, satName: r.name, epoch: r.epoch, downlink: r.downlink, service: r.service, az: r.az, el: r.el, rangeKm: r.rangeKm, rangeRate: r.rangeRate, doppler: r.doppler, visible: rx ? r.visible : false, track: r.track, icon: "sat", name: r.name, label: r.name.replace(/\s*\(.*?\)\s*/g, " ").trim().slice(0, 18) });
      st.targets.sat.set(r.id, t);
      L().upsert("sat", t);
    }
    if (st.satTrack && st.dev) { const s2 = list.find((x) => x.id === st.satTrack); if (s2 && s2.downlink && Number.isFinite(s2.doppler)) { const f = Math.round(s2.downlink * 1e6 + s2.doppler); if (Math.abs(f - st.tuned) > 150) tune(f, { quiet: true, keepTrack: true }); } }
    if (st.wbOpen && st.tab === "voice") renderVoice();
    render(); refreshCard();
  }
  function badge(tab, n) { for (const b of document.querySelectorAll(`[data-gsr-badge="${tab}"]`)) b.textContent = n ? String(n) : ""; }

  // ------------------------------------------------------------------ pin card
  function rows(list) {
    const r = list.filter((x) => x[1] !== undefined && x[1] !== null && x[1] !== "" && !(typeof x[1] === "number" && !Number.isFinite(x[1])));
    return r.length ? `<dl class="nearby-facts gsr-facts">${r.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>` : "";
  }
  const ago = (ms) => { const s = Math.max(0, Math.round((Date.now() - ms) / 1000)); return s < 60 ? s + " s ago" : Math.round(s / 60) + " min ago"; };
  function rangeText(t) { const rx = receiver(); return rx && Number.isFinite(t.lat) ? Math.round(L().distanceKm(rx, t)) + " km from receiver" : ""; }
  function popupHtml(item) {
    const kind = item && item.sdrKind;
    if (item && item.hopLine) return hopLineCardHtml(item);
    const t = kind && st.targets[kind] && st.targets[kind].get(item.id) ? st.targets[kind].get(item.id) : item;
    const src = `<span data-sdr-card="${esc(item.id)}" hidden></span><p class="gsr-src">Heard by your own SDR${st.dev ? " · " + esc(st.dev.name) : ""} · ${esc(isLive(kind) ? "live" : "paused, last known")}</p>`;
    if (kind === "adsb") return src + rows([["ICAO", t.icao], ["Callsign", t.callsign], ["Altitude", Number.isFinite(t.alt) ? Math.round(t.alt).toLocaleString() + " ft" : ""], ["Ground speed", Number.isFinite(t.speed) ? Math.round(t.speed) + " kt" : ""], ["Heading", Number.isFinite(t.heading) ? Math.round(t.heading) + "°" : ""], ["Vertical rate", Number.isFinite(t.vrate) ? t.vrate + " ft/min" : ""], ["Position", t.cpr ? "CPR " + t.cpr : ""], ["Signal", Number.isFinite(t.rssi) ? t.rssi + " dBFS" : ""], ["Range", rangeText(t)], ["Messages", t.packets], ["Last heard", ago(t.seen)]]);
    if (kind === "ais") return src + rows([["MMSI", t.mmsi], ["Name", t.shipName], ["Call sign", t.callsign], ["Class", t.cls], ["Ship type", t.shiptype != null ? shipType(t.shiptype) : ""], ["Speed", Number.isFinite(t.sog) ? t.sog.toFixed(1) + " kn" : ""], ["Course", Number.isFinite(t.cog) ? Math.round(t.cog) + "°" : ""], ["Heading", Number.isFinite(t.heading) ? t.heading + "°" : ""], ["Destination", t.dest], ["Channel", t.channel ? "AIS " + t.channel : ""], ["Range", rangeText(t)], ["Messages", t.packets], ["Last heard", ago(t.seen)]]);
    if (kind === "aprs") return src + rows([["Call sign", t.call], ["Station", APRS_SYMBOLS[t.symbol] || (t.symbol ? "Symbol " + t.symbol : "")], ["Comment", t.comment || t.status], ["Format", t.format], ["Speed", Number.isFinite(t.speedKn) ? t.speedKn + " kn" : ""], ["Path", t.digis], ["Range", rangeText(t)], ["Packets", t.packets], ["Last heard", ago(t.seen)]]);
    if (kind === "sonde") return src + rows([["Serial", t.serial], ["Type", t.type || "RS41"], ["Temperature", Number.isFinite(t.tempC) ? t.tempC.toFixed(1) + " °C" : t.ptu === "calibrating" ? "calibrating…" : ""], ["Humidity", Number.isFinite(t.rh) ? t.rh + " %" : ""], ["Altitude", Number.isFinite(t.alt) ? Math.round(t.alt).toLocaleString() + " m" : ""], ["Climb", Number.isFinite(t.vU) ? t.vU.toFixed(1) + " m/s" : ""], ["Wind", Number.isFinite(t.vE) ? Math.hypot(t.vE, t.vN).toFixed(1) + " m/s" : ""], ["Satellites", t.sats], ["Frame", t.frame], ["Predicted burst", t.burst ? t.burst.lat.toFixed(3) + ", " + t.burst.lon.toFixed(3) : ""], ["Predicted landing", t.landing ? t.landing.lat.toFixed(3) + ", " + t.landing.lon.toFixed(3) + (t.landMin ? " in about " + t.landMin + " min" : "") : ""], ["Range", rangeText(t)], ["Last heard", ago(t.seen)]]) + `<p class="gsr-src">Landing is a simple estimate from the last measured climb rate and wind.</p>`;
    if (kind === "mqtt") return mqttCardHtml(item, t);
    if (kind === "sitemesh") return siteMeshCardHtml(item, t);
    if (kind === "mesh" && t.src === "device") return meshCardHtml(item, t);
    if (kind === "mesh") return src + rows([["Node", t.nodeId], ["Long name", t.longName], ["Short name", t.shortName], ["Protocol", t.proto], ["Packet", t.portName], ["Hardware", t.hw || t.nodeType], ["Hops", t.hops], ["SNR", Number.isFinite(t.snr) ? t.snr + " dB" : ""], ["Signal", Number.isFinite(t.rssi) ? t.rssi + " dBFS" : ""], ["LoRa", t.sf ? "SF" + t.sf + " · " + t.bw / 1e3 + " kHz" + (t.preset ? " · " + t.preset : "") : ""], ["Encrypted", t.encrypted === true ? "yes (private channel)" : t.encrypted === false ? "no (default key)" : ""], ["Altitude", Number.isFinite(t.alt) && t.alt ? t.alt + " m" : ""], ["Range", rangeText(t)], ["Packets", t.packets], ["Last heard", ago(t.seen)]]);
    if (kind === "uat" && t.uatKind === "tower") return src + rows([["Type", "FIS-B ground station"], ["Position", t.lat.toFixed(3) + ", " + t.lon.toFixed(3)], ["Time slot", t.slot], ["Products heard", t.products], ["Range", rangeText(t)], ["Last heard", ago(t.seen)]]);
    if (kind === "uat" && t.uatKind === "metar") return src + rows([["Airport", t.icao + " · " + (t.airport || "")], ["City", t.city], ["Report time", t.wxTime], ["Weather (METAR)", t.metar], ["Source", "FIS-B uplink over 978 MHz"], ["Last heard", ago(t.seen)]]);
    if (kind === "uat") return src + rows([["ICAO", t.icao], ["Callsign", t.callsign], ["Address type", t.addrType], ["Altitude", Number.isFinite(t.alt) ? Math.round(t.alt).toLocaleString() + " ft " + (t.altType || "") : ""], ["Ground speed", Number.isFinite(t.speed) ? t.speed + " kt" : ""], ["Track", Number.isFinite(t.heading) ? t.heading + "°" : ""], ["Vertical rate", Number.isFinite(t.vrate) ? t.vrate + " ft/min" : ""], ["On ground", t.ground ? "yes" : ""], ["Range", rangeText(t)], ["Messages", t.packets], ["Last heard", ago(t.seen)]]);
    if (kind === "acars" && t.acarsKind === "ground") return src + rows([["Ground station", t.gsName], ["Address", t.addr], ["Link", "VDL Mode 2 · " + (t.freq ? mhz(t.freq) + " MHz" : "")], ["Position", "from its XID broadcast (0.1° precision)"], ["Range", rangeText(t)], ["Last heard", ago(t.seen)]]);
    if (kind === "acars") return src + rows([["Flight", t.flight], ["Registration", t.reg], ["Link", (t.proto || "ACARS") + (t.freq ? " · " + mhz(t.freq) + " MHz" : "")], ["Altitude", Number.isFinite(t.alt) ? Math.round(t.alt).toLocaleString() + " ft" : ""], ["Range", rangeText(t)], ["Messages", t.packets], ["Last heard", ago(t.seen)]]) + (t.msgs && t.msgs.length ? `<div class="gsr-card-msgs">${t.msgs.map((x) => `<p><time>${esc(x.t)}</time> <b>${esc(x.label)}</b> ${esc(x.text)}</p>`).join("")}</div>` : "");
    if (kind === "dispatch") return src + rows([["Radio", t.proto + " · ID " + (t.radioId || "?")], ["Talkgroup", t.talkgroup], ["Speed", Number.isFinite(t.speed) ? Math.round(t.speed) + " km/h" : ""], ["Heading", Number.isFinite(t.heading) ? Math.round(t.heading) + "°" : ""], ["Accuracy", t.radius ? "± " + t.radius + " m" : ""], ["Frequency", t.freq ? mhz(t.freq) + " MHz" : ""], ["Range", rangeText(t)], ["Reports", t.packets], ["Last heard", ago(t.seen)]]) + `<p class="gsr-src">Location data only. Voice is encrypted or not decoded.</p>`;
    if (kind === "meter") return src + rows([["Meter ID", t.meterId], ["Utility", t.meterKind], ["Protocol", t.proto + " · ERT type " + t.ert], ["Reading", t.consumption], ["Tamper flags", t.tamper ? "set" : "clear"], ["Signal", Number.isFinite(t.rssi) ? t.rssi + " dBFS" : ""], ["Packets", t.packets], ["Last heard", ago(t.seen)]]) + `<p class="gsr-src">Meters do not send their location. This pin is placed approximately near your receiver.</p>`;
    if (kind === "hd") return src + rows([["Station", t.call], ["Name", t.stationName], ["Frequency", t.freq ? mhz(t.freq) + " MHz" : ""], ["Digital programs", t.programs ? "HD1-HD" + t.programs : ""], ["Digital sidebands", t.sidebands ? (t.sidebands.on ? "present (" + t.sidebands.lower + " / " + t.sidebands.upper + " dB over noise)" : "not detected right now") : ""], ["Tower", Number.isFinite(t.lat) ? t.lat.toFixed(4) + ", " + t.lon.toFixed(4) : ""], ["Range", rangeText(t)], ["Last heard", ago(t.seen)]]);
    if (kind === "sat") return `<span data-sdr-card="${esc(item.id)}" hidden></span><p class="gsr-src">Orbit from ${esc((st.satInfo && st.satInfo.source) || "CelesTrak")} · position by SGP4 in your browser</p>` + rows([["Satellite", t.satName], ["NORAD", t.norad], ["Altitude", Number.isFinite(t.altKm) ? Math.round(t.altKm) + " km" : ""], ["Downlink", t.downlink ? t.downlink.toFixed(3) + " MHz · " + t.service : "not listed"], ["Doppler now", Number.isFinite(t.doppler) ? (t.doppler >= 0 ? "+" : "") + Math.round(t.doppler) + " Hz" : receiver() ? "" : "place a receiver to see Doppler"], ["Tune to", t.downlink && Number.isFinite(t.doppler) ? ((t.downlink * 1e6 + t.doppler) / 1e6).toFixed(4) + " MHz" : ""], ["Elevation", Number.isFinite(t.el) ? t.el.toFixed(1) + "°" + (t.el > 0 ? " (overhead now)" : " (below horizon)") : ""], ["Azimuth", Number.isFinite(t.az) ? Math.round(t.az) + "°" : ""], ["Distance", Number.isFinite(t.rangeKm) ? Math.round(t.rangeKm).toLocaleString() + " km" : ""], ["Elements epoch", t.epoch]]);
    if (kind === "lte") return src + rows([["Alert", t.category], ["Message", t.text], ["Message ID", t.msgId], ["Serial", t.serial], ["Carrier", t.freq ? mhz(t.freq) + " MHz" : ""], ["Area", t.poly ? t.poly.length + "-point polygon" : ""], ["Last heard", ago(t.seen)]]);
    if (kind === "aprs" && t.icon === "ft8") return src + rows([["Call sign", t.call], ["Mode", t.mode], ["Grid", t.grid + " (pin is the grid square centre)"], ["Message", t.ftText], ["SNR", Number.isFinite(t.snr) ? t.snr + " dB" : ""], ["Dial", t.freq ? mhz(t.freq) + " MHz" : ""], ["Range", rangeText(t)], ["Last heard", ago(t.seen)]]);
    if (kind === "range") { const rx = receiver(); return rows([["Receiver", rx ? rx.name : "Not placed"], ["Rings", "50, 100 and 200 km"], ["Farthest live signal", st.liveKm ? Math.round(st.liveKm) + " km" : "none yet"]]); }
    return "";
  }
  function refreshCard() {
    const box = document.getElementById("selected");
    if (!box || box.hidden || !st.lastCardId || !st.lastCardKind) return;
    const body = document.getElementById("selected-body") || box;
    const mark = body.querySelector("[data-sdr-card]");
    if (!mark || mark.getAttribute("data-sdr-card") !== String(st.lastCardId)) return;
    const t = st.targets[st.lastCardKind] && st.targets[st.lastCardKind].get(st.lastCardId);
    if (!t || !root.gsShowLive) return;
    const top = body.scrollTop;
    root.gsShowLive(t);
    body.scrollTop = top;
  }
  function pick(position) {
    const hit = L() ? L().pick(position) : null;
    if (hit) { st.lastCardKind = hit.sdrKind; st.lastCardId = hit.id; } // only a real tap makes a card live-refresh
    return hit;
  }

  // ------------------------------------------------------------------ audio (created on demand)
  function ensureAudio() {
    if (st.audio) return st.audio;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    st.audio = new AC({ latencyHint: "interactive" });
    st.stats.audioCtx += 1;
    st.audioNext = 0;
    return st.audio;
  }
  // GS-241: while a built-in decoder (TRUNKED / TV & SATS) runs, the analog NFM/AM/WFM demod stays silent
  // so raw digital control-channel bursts (clicking) never reach the speakers; only decoded audio plays.
  function decoderHoldsAudio() {
    return Boolean(root.GsaSdrMayhem && root.GsaSdrMayhem.isActive && root.GsaSdrMayhem.isActive());
  }
  function decoderModeChanged() { config(); }
  function playAudio(m) {
    if (m && m.open && m.pcm && root.GsaSdrExtras && root.GsaSdrExtras.onAudio) {
      if (m.decoded || !decoderHoldsAudio()) root.GsaSdrExtras.onAudio(m, { hz: st.tuned, mode: st.mode, tg: m.tg || "" });
    }
    if (st.muted || !st.audio || !m.open) return;
    if (!m.decoded && decoderHoldsAudio()) return;
    const ac = st.audio;
    const buf = ac.createBuffer(1, m.pcm.length, m.rate);
    buf.copyToChannel(m.pcm, 0);
    const src = ac.createBufferSource();
    src.buffer = buf; src.connect(ac.destination);
    if (!st.audioSrcs) st.audioSrcs = new Set();
    st.audioSrcs.add(src);
    src.onended = () => { st.audioSrcs.delete(src); try { src.disconnect(); } catch (e) { /* gone */ } };
    const now = ac.currentTime;
    if (st.audioNext < now + 0.05 || st.audioNext > now + 0.6) st.audioNext = now + 0.12;
    src.start(st.audioNext);
    st.audioNext += buf.duration;
  }
  function stopAudio() { // silence now: drop every queued buffer and park the AudioContext
    if (st.audioSrcs) for (const src of st.audioSrcs) { try { src.onended = null; src.stop(); src.disconnect(); } catch (e) { /* already ended */ } }
    if (st.audioSrcs) st.audioSrcs.clear();
    st.audioNext = 0;
    if (st.audio && st.audio.state === "running") st.audio.suspend().catch(() => {});
  }
  // GS-237: the original AUDIO MUTED button (TUNER & WATERFALL) and the new one in the
  // SDR Workbench title bar share the same audio state and always show the same label.
  function syncMuteButtons() {
    const label = st.muted ? "AUDIO MUTED" : "AUDIO ON";
    for (const m of document.querySelectorAll('#sdr-workbench [data-gsr="mute"]')) {
      m.setAttribute("aria-pressed", st.muted ? "true" : "false");
      if (m.textContent !== label) m.textContent = label;
      m.classList.toggle("is-audio-on", !st.muted);
      m.title = st.muted ? "Unmute audio" : "Mute audio";
      if (m.classList.contains("gsr-wb-mute")) { const dis = !st.dev; if (m.disabled !== dis) m.disabled = dis; }
    }
  }
  function setMuted(on) {
    st.muted = on;
    if (on) stopAudio();
    if (!on) { const ac = ensureAudio(); if (ac && ac.state === "suspended") ac.resume(); }
    config();
    if (root.GsaSdrMayhem && root.GsaSdrMayhem.onMuteChange) root.GsaSdrMayhem.onMuteChange(st.muted);
    syncMuteButtons();
    renderTuner();
  }

  // ------------------------------------------------------------------ workbench
  // GS-238: Built-in client-side Mayhem Mobile decoders (TRUNKED & TV & SATS) replace the old /decoder/ page.
  const TABS = [["tuner", "TUNER & WATERFALL"], ["freqs", "SEARCH"], ["trunked", "TRUNKED"], ["tvsats", "TV & SATS"], ["share", "SHARE FEEDS"], ["tx", "TRANSMIT"], ["mesh", "MESH RADIO"], ["gchat", "GLOBAL CHAT"], ["spectrum", "SPECTRUM & SEARCH"], ["pagers", "PAGERS"], ["devices", "DEVICES"], ["ble", "BLUETOOTH"], ["voice", "VOICE & HAM"], ["trains", "TRAINS · CELL"], ["capture", "CAPTURE"], ["log", "LOG"]];
  function buildWorkbench() {
    if (st.wb) return st.wb;
    const host = document.querySelector(".stage") || document.body;
    const wb = document.createElement("section");
    wb.className = "gsr-wb";
    wb.id = "sdr-workbench";
    wb.setAttribute("role", "dialog");
    wb.setAttribute("aria-label", "SDR Workbench");
    wb.hidden = true;
    wb.innerHTML =
      `<header class="gsr-wb-head"><div class="gsr-wb-title"><strong data-gsr-wbtitle>SDR WORKBENCH</strong><span data-gsr-head></span><span class="gsr-dec-pill gsr-wb-decpill" data-gsr-decpill hidden></span></div>` +
      `<button type="button" class="gsr-btn gsr-wb-mute" data-gsr="mute" aria-pressed="true" title="Unmute / mute audio">AUDIO MUTED</button>` +
      `<button type="button" class="gsr-wb-min" data-gsr="min" aria-label="Minimize SDR Workbench" title="Minimize" aria-expanded="true">−</button>` +
      `<button type="button" class="pin-card-close gsr-wb-close" data-gsr="close" aria-label="Close SDR Workbench" title="Close">×</button></header>` +
      `<nav class="gsr-tabs" role="tablist">${TABS.map(([id, label]) => `<button type="button" role="tab" data-gsr-tab="${id}" aria-selected="false">${label}<em data-gsr-badge="${id}"></em></button>`).join("")}</nav>` +
      `<div class="gsr-wb-body">` +
      `<div class="gsr-pane" data-gsr-pane="tuner">` +
      `<div class="gsr-tune"><button type="button" class="gsr-btn gsr-step" data-gsr="down" aria-label="Tune down">−</button>` +
      `<label class="gsr-freq"><input data-gsr-freq inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="Frequency in MHz"><span>MHz</span></label>` +
      `<button type="button" class="gsr-btn gsr-step" data-gsr="up" aria-label="Tune up">+</button>` +
      `<select data-gsr-step aria-label="Tuning step"><option value="5000">5 kHz</option><option value="12500" selected>12.5 kHz</option><option value="25000">25 kHz</option><option value="100000">100 kHz</option><option value="1000000">1 MHz</option></select></div>` +
      `<div class="gsr-scope"><canvas data-gsr-spec width="1024" height="110" aria-label="Spectrum"></canvas><canvas data-gsr-wf width="1024" height="180" aria-label="Waterfall"></canvas><p class="gsr-scope-msg" data-gsr-scopemsg>Connect a radio to see the spectrum and waterfall.</p><div class="gsr-scale" data-gsr-scale></div></div>` +
      `<div class="gsr-chips" data-gsr-presets>${PRESETS.map((p) => `<button type="button" class="gsr-chip" data-gsr-preset="${p.id}">${esc(p.label)}</button>`).join("")}</div>` +
      `<div class="gsr-seg" data-gsr-modes>${MODES.map((m) => `<button type="button" data-gsr-mode="${m}" aria-pressed="false">${m}</button>`).join("")}</div>` +
      `<div class="gsr-sliders"><label><span>SQUELCH <b data-gsr-sqv></b></span><input type="range" min="-100" max="0" step="1" data-gsr-sq></label>` +
      `<label><span>GAIN <b data-gsr-gv></b></span><input type="range" min="0" max="100" step="1" data-gsr-gain></label>` +
      `<button type="button" class="gsr-btn gsr-rxamp" data-gsr-rxamp aria-pressed="true" title="HackRF +14 dB receive RF amplifier. On by default for every band; turn it off near very strong transmitters.">RF AMP: ON</button></div>` +
      `<div class="gsr-row"><button type="button" class="gsr-btn" data-gsr="mute" aria-pressed="true">AUDIO MUTED</button><button type="button" class="gsr-btn" data-gsr="scan" aria-pressed="false">SCAN</button><span class="gsr-meter"><i data-gsr-meter></i></span><span class="gsr-level" data-gsr-level>—</span></div>` +
      `<p class="gsr-hint" data-gsr-bandhint></p></div>` +
      `<div class="gsr-pane" data-gsr-pane="trunked" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="tvsats" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="share" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="tx" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="mesh" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="gchat" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="spectrum" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="pagers" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="devices" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="ble" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="voice" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="trains" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="capture" hidden></div>` +
      `<div class="gsr-pane" data-gsr-pane="log" hidden></div>` +
      `</div>`;
    host.appendChild(wb);
    st.wb = wb;
    wb.addEventListener("click", onWbClick);
    wb.addEventListener("input", onWbInput);
    wb.addEventListener("change", onWbChange);
    wb.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); closeWorkbench(); } });
    for (const c of wb.querySelectorAll("[data-gsr-spec], [data-gsr-wf]")) c.addEventListener("click", onScopeClick);
    if (root.GsaSdrMayhem && root.GsaSdrMayhem.attach) root.GsaSdrMayhem.attach(wb);
    return wb;
  }
  // Minimize (Will, Dec 22 2026): collapse the SDR / Mesh Workbench to its title bar, keeping
  // the tab, tuning and everything else; the same button (now +) restores it.
  function setWorkbenchMin(on) {
    const wb = st.wb; if (!wb) return;
    on = Boolean(on);
    if (on && wb.classList.contains("gsa-popup-fs")) {
      const fs = wb.querySelector(".gsa-fs-btn");
      if (fs) fs.click(); else if (root.GsaFullscreenPopups) root.GsaFullscreenPopups.exit();
    }
    wb.classList.toggle("is-min", on);
    if (on) { wb.style.removeProperty("height"); wb.style.removeProperty("max-height"); wb._gsrFitH = false; } else schedulePopupFit();
    const b = wb.querySelector(".gsr-wb-min");
    if (b) {
      b.textContent = on ? "+" : "−";
      b.setAttribute("aria-expanded", on ? "false" : "true");
      b.title = on ? "Restore" : "Minimize";
    }
    document.body.classList.toggle("sdr-wb-min", on && st.wbOpen);
    renderWorkbenchHead();
    setTimeout(() => { try { window.dispatchEvent(new Event("resize")); } catch (e) { /* ignore */ } }, 60);
  }
  function toggleWorkbenchMin() { if (st.wb) setWorkbenchMin(!st.wb.classList.contains("is-min")); }
  function openWorkbench(tab) {
    const wb = buildWorkbench();
    if (st.wbOpen && wb.classList.contains("is-min")) setWorkbenchMin(false);
    st.wbOpen = true; wb.hidden = false;
    document.body.classList.add("sdr-wb-open");
    if (root.GsaWelcome && root.GsaWelcome.stopSpin) root.GsaWelcome.stopSpin();
    if (root.GsaSdrMayhem && root.GsaSdrMayhem.prefetch) root.GsaSdrMayhem.prefetch();
    showTab(tab || st.tab);
    renderWorkbench();
  }
  function closeWorkbench() {
    const wasOpen = st.wbOpen;
    st.wbOpen = false; st.scan = false; if (st.wb) { st.wb.hidden = true; setWorkbenchMin(false); } document.body.classList.remove("sdr-wb-open");
    if (!wasOpen) return;
    if (root.GsaSdrTx && root.GsaSdrTx.stopAll) root.GsaSdrTx.stopAll("SDR Workbench closed");
    if (root.GsaScanBank && root.GsaScanBank.stop) root.GsaScanBank.stop("Scan stopped (SDR Workbench closed).");
    // Closing the Workbench ends what it was doing (audio, sweeps) but keeps the radio connected
    // and hands it back to the map layers that are switched on (e.g. 1090 MHz for LOCAL ADS-B AIRCRAFT).
    if (st.sweep && st.sweep.on) st.sweep.on = false;
    if (!st.muted) setMuted(true); else stopAudio();
    const focus = focusLayer();
    if (st.dev && focus && (st.tuned !== focus.tune || st.mode !== focus.mode)) {
      addLog("Workbench closed: radio back on " + focus.name + " (" + mhz(focus.tune) + " MHz)");
      tune(focus.tune, { mode: focus.mode, fromLayer: true });
    }
  }
  function showTab(tab) {
    if (st.tab === "tx" && tab !== "tx" && root.GsaSdrTx && root.GsaSdrTx.leave) root.GsaSdrTx.leave();
    if (tab === "freqs") { tab = (st.tab && st.tab !== "freqs") ? st.tab : "tuner"; openFreqPopup(); } // GS-237: SEARCH is its own popup
    if (!st.wb) return;
    st.tab = tab;
    for (const b of st.wb.querySelectorAll("[data-gsr-tab]")) b.setAttribute("aria-selected", b.dataset.gsrTab === tab ? "true" : "false");
    for (const p of st.wb.querySelectorAll("[data-gsr-pane]")) p.hidden = p.dataset.gsrPane !== tab;
    renderWorkbench();
  }
  function renderWorkbench() {
    if (!st.wb || !st.wbOpen) return;
    renderWorkbenchHead();
    if (st.tab === "tuner") renderTuner();
    else if (st.tab === "trunked") { if (root.GsaSdrMayhem) root.GsaSdrMayhem.renderTrunked(); }
    else if (st.tab === "tvsats") { if (root.GsaSdrMayhem) root.GsaSdrMayhem.renderTvSats(); }
    else if (st.tab === "share") renderShareTab();
    else if (st.tab === "tx") { if (root.GsaSdrTx) root.GsaSdrTx.render(); }
    else if (st.tab === "mesh") renderMeshTab();
    else if (st.tab === "gchat") { if (root.GsaMeshChat && root.GsaMeshChat.ensureTab) root.GsaMeshChat.ensureTab(); }
    else if (st.tab === "spectrum") renderSpectrumTab();
    else if (st.tab === "pagers") renderPagers();
    else if (st.tab === "devices") renderDevices();
    else if (st.tab === "ble") renderBle();
    else if (st.tab === "voice") renderVoice();
    else if (st.tab === "trains") renderTrains();
    else if (st.tab === "capture") renderCapture();
    else renderLog();
    if (root.GsaScanBank) root.GsaScanBank.render();
    badge("pagers", st.pagers.length); badge("devices", st.devices.length); badge("ble", st.ble.length); badge("trains", st.trains.length + st.alerts.length);
    const tb = st.wb.querySelector('[data-gsr-tab="' + st.tab + '"]'); if (tb && tb.scrollIntoView && st.lastTabShown !== st.tab) { st.lastTabShown = st.tab; tb.scrollIntoView({ block: "nearest", inline: "nearest" }); }
  }
  function renderWorkbenchHead() {
    if (!st.wb) return;
    const meshMode = st.tab === "mesh" || st.tab === "gchat";
    const title = meshMode ? "MESH WORKBENCH" : "SDR WORKBENCH";
    const t = st.wb.querySelector("[data-gsr-wbtitle]");
    if (t && t.textContent !== title) t.textContent = title;
    st.wb.setAttribute("aria-label", meshMode ? "Mesh Workbench" : "SDR Workbench");
    const close = st.wb.querySelector(".gsr-wb-close");
    if (close) {
      close.setAttribute("aria-label", meshMode ? "Close Mesh Workbench" : "Close SDR Workbench");
      close.setAttribute("title", "Close");
    }
    const minB = st.wb.querySelector(".gsr-wb-min");
    if (minB) {
      const isMin = st.wb.classList.contains("is-min");
      const nm = meshMode ? "Mesh Workbench" : "SDR Workbench";
      minB.setAttribute("aria-label", (isMin ? "Restore " : "Minimize ") + nm);
    }
    const h = st.wb.querySelector("[data-gsr-head]");
    const text = (st.dev ? `${st.dev.name} · ${mhz(st.tuned)} MHz ${st.mode}` : "No SDR connected") + (st.mesh.dev ? ` · Mesh: ${st.mesh.dev.name}` : "");
    if (h.textContent !== text) h.textContent = text;
  }
  function renderTuner() {
    if (!st.wb || !st.wbOpen || st.tab !== "tuner") return;
    const w = st.wb;
    const f = w.querySelector("[data-gsr-freq]");
    if (document.activeElement !== f) f.value = mhz(st.tuned);
    for (const b of w.querySelectorAll("[data-gsr-mode]")) b.setAttribute("aria-pressed", b.dataset.gsrMode === st.mode ? "true" : "false");
    for (const b of w.querySelectorAll("[data-gsr-preset]")) { const p = PRESETS.find((x) => x.id === b.dataset.gsrPreset); b.classList.toggle("on", Boolean(p) && Math.abs(p.hz - st.tuned) < 1); }
    syncRxAmpButtons();
    const sq = w.querySelector("[data-gsr-sq]"), g = w.querySelector("[data-gsr-gain]");
    sq.value = st.squelch; g.value = st.gain;
    w.querySelector("[data-gsr-sqv]").textContent = st.squelch <= -100 ? "OPEN" : st.squelch + " dB";
    w.querySelector("[data-gsr-gv]").textContent = st.dev && st.dev.gainText ? st.dev.gainText : st.gain + "%";
    syncMuteButtons();
    const scan = w.querySelector('[data-gsr="scan"]');
    scan.setAttribute("aria-pressed", st.scan ? "true" : "false");
    scan.textContent = st.scan ? "SCANNING…" : "SCAN";
    for (const b of w.querySelectorAll('[data-gsr-pane="tuner"] button, [data-gsr-pane="tuner"] input, [data-gsr-pane="tuner"] select')) { if (b.closest("[data-sb-host], [data-gsr-tuner-extras]")) continue; const dis = !st.dev && !b.matches("[data-gsr-preset], [data-gsr-mode], [data-gsr-freq], [data-gsr-step], [data-gsr=up], [data-gsr=down], [data-gsr-rxamp]"); if (b.disabled !== dis) b.disabled = dis; }
    syncMuteButtons();
    w.querySelector("[data-gsr-scopemsg]").hidden = Boolean(st.dev);
    if (root.GsaSdrExtras) root.GsaSdrExtras.renderIn("tuner");
    const band = bandOf(st.tuned);
    const hints = { adsb: "1090 MHz: aircraft appear on LOCAL ADS-B AIRCRAFT. Audio is not useful here.", ais: "Marine AIS: vessels appear on LOCAL AIS VESSELS.", aprs: "2 m APRS: stations appear on LOCAL APRS STATIONS.", sonde: "Radiosondes: balloons appear on LOCAL WEATHER BALLOONS with a predicted landing.", pager: "Pager band: POCSAG messages appear in the Pagers tab.", tpms: "ISM band: tire pressure sensors appear in the Devices tab.", fm: "FM broadcast: use WFM and turn audio on. HD Radio stations appear on LOCAL HD RADIO TOWERS.", uat: "978 MHz UAT: aircraft, FIS-B ground stations and airport weather appear on LOCAL UAT AIRCRAFT.", mesh: "LoRa ISM: Meshtastic and MeshCore nodes appear on LOCAL MESH NODES; LoRaWAN headers go to Devices.", meter: "900 MHz ISM: ERT utility meters appear on LOCAL UTILITY METERS and in Devices.", acars: "VHF airband ACARS: messages appear in Log, aircraft on LOCAL ACARS / VDL2.", vdl2: "VDL Mode 2: ground stations and aircraft appear on LOCAL ACARS / VDL2.", sat: "Satellite downlinks: use the Voice & Ham tab to follow a pass with Doppler.", ft8: "FT8 / JS8 dial: spots appear in Voice & Ham and on LOCAL APRS STATIONS. Use USB.", train: "Rail telemetry: end- and head-of-train units appear in Trains · Cell.", voice: "Voice channel: pick NFM or AM, set squelch and turn audio on.", zwave: "Z-Wave: home network frames appear in Devices.", ble: "Bluetooth LE advertising: devices appear in the Bluetooth tab (HackRF only).", lte: "LTE downlink: carriers and wireless alerts appear in Trains · Cell.", atsc: "ATSC TV: scan and watch channels in the TV & SATS tab.", dispatch: "Land mobile radio: DMR/P25/NXDN/TETRA location reports appear on LOCAL RADIO GPS UNITS.", other: "Listening only. Pick a mode and turn audio on." };
    w.querySelector("[data-gsr-bandhint]").textContent = hints[band] || hints.other;
    drawScale();
  }
  function drawScale() {
    const el = st.wb && st.wb.querySelector("[data-gsr-scale]");
    if (!el) return;
    if (!st.dev || !st.rate) { el.textContent = ""; return; }
    const lo = st.center - st.rate / 2, hi = st.center + st.rate / 2;
    const text = `<span>${mhz(lo)}</span><span>${mhz(st.center)}</span><span>${mhz(hi)}</span>`;
    if (el.innerHTML !== text) el.innerHTML = text;
  }
  // Colour map: slate → deep blue → sky → near white.
  const CMAP = (() => {
    const stops = [[0, [11, 17, 23]], [0.35, [22, 33, 48]], [0.6, [30, 64, 120]], [0.82, [56, 189, 248]], [1, [226, 232, 240]]];
    const out = new Uint8ClampedArray(256 * 3);
    for (let i = 0; i < 256; i += 1) {
      const x = i / 255;
      let k = 0; while (k < stops.length - 2 && x > stops[k + 1][0]) k += 1;
      const [x0, c0] = stops[k], [x1, c1] = stops[k + 1];
      const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
      for (let c = 0; c < 3; c += 1) out[i * 3 + c] = c0[c] + (c1[c] - c0[c]) * t;
    }
    return out;
  })();
  let wfImg = null, lastSpecMs = 0, lastMeterMs = 0, lastScaleKey = "", lastLvlText = "", lastMeterPct = -1;
  function drawSpectrum(m) {
    if (!st.wb || !st.wbOpen || st.tab !== "tuner") return;
    const nowMs = performance.now ? performance.now() : Date.now();
    if (nowMs - lastSpecMs < 50) return;
    lastSpecMs = nowMs;
    const db = m.db, n = db.length;
    let sorted = Array.from(db).sort((a, b) => a - b);
    const floor = sorted[Math.floor(n * 0.3)];
    st.wfFloor = st.wfFloor * 0.9 + floor * 0.1;
    const lo = st.wfFloor - 6, span = 60;
    const spec = st.wb.querySelector("[data-gsr-spec]"), wf = st.wb.querySelector("[data-gsr-wf]");
    const sc = spec.getContext("2d"), W = spec.width, H = spec.height;
    sc.fillStyle = "#0b1117"; sc.fillRect(0, 0, W, H);
    sc.strokeStyle = "rgba(148,163,184,0.16)"; sc.lineWidth = 1;
    for (let y = 0; y < H; y += H / 4) { sc.beginPath(); sc.moveTo(0, y + 0.5); sc.lineTo(W, y + 0.5); sc.stroke(); }
    for (let x = 0; x < W; x += W / 8) { sc.beginPath(); sc.moveTo(x + 0.5, 0); sc.lineTo(x + 0.5, H); sc.stroke(); }
    const tx = ((m.tuned - (m.center - m.rate / 2)) / m.rate) * W;
    const bw = { WFM: 200e3, NFM: 12.5e3, AM: 10e3, USB: 3e3, LSB: 3e3 }[st.mode] || 12.5e3;
    const bwPx = Math.max(2, (bw / m.rate) * W);
    sc.fillStyle = "rgba(56,189,248,0.12)";
    sc.fillRect(st.mode === "LSB" ? tx - bwPx : st.mode === "USB" ? tx : tx - bwPx / 2, 0, bwPx, H);
    sc.beginPath();
    for (let i = 0; i < n; i += 1) { const x = (i / (n - 1)) * W; const y = H - Math.max(0, Math.min(1, (db[i] - lo) / span)) * H; if (i) sc.lineTo(x, y); else sc.moveTo(x, y); }
    sc.strokeStyle = "#38bdf8"; sc.lineWidth = 1.5; sc.stroke();
    sc.lineTo(W, H); sc.lineTo(0, H); sc.closePath(); sc.fillStyle = "rgba(56,189,248,0.10)"; sc.fill();
    sc.strokeStyle = "#e2e8f0"; sc.lineWidth = 1; sc.beginPath(); sc.moveTo(Math.round(tx) + 0.5, 0); sc.lineTo(Math.round(tx) + 0.5, H); sc.stroke();
    if (st.squelch > -100) { const sy = H - Math.max(0, Math.min(1, (st.squelch - lo) / span)) * H; sc.setLineDash([4, 4]); sc.strokeStyle = "#fbbf24"; sc.beginPath(); sc.moveTo(0, sy); sc.lineTo(W, sy); sc.stroke(); sc.setLineDash([]); }
    const wc = wf.getContext("2d"), WW = wf.width, WH = wf.height;
    wc.drawImage(wf, 0, 0, WW, WH - 1, 0, 1, WW, WH - 1);
    if (!wfImg || wfImg.width !== WW) wfImg = wc.createImageData(WW, 1);
    const px = wfImg.data;
    for (let x = 0; x < WW; x += 1) {
      const v = db[Math.min(n - 1, Math.floor((x / WW) * n))];
      const c = Math.max(0, Math.min(255, Math.round(((v - lo) / span) * 255))) * 3;
      px[x * 4] = CMAP[c]; px[x * 4 + 1] = CMAP[c + 1]; px[x * 4 + 2] = CMAP[c + 2]; px[x * 4 + 3] = 255;
    }
    wc.putImageData(wfImg, 0, 0);
    if (nowMs - lastMeterMs >= 100) {
      lastMeterMs = nowMs;
      const lvl = st.wb.querySelector("[data-gsr-level]"), meter = st.wb.querySelector("[data-gsr-meter]");
      const txt = Number.isFinite(st.level) ? st.level.toFixed(0) + " dBFS" : "—";
      if (lvl && txt !== lastLvlText) { lastLvlText = txt; lvl.textContent = txt; }
      const pct = Math.max(0, Math.min(100, Math.round(((st.level + 100) / 100) * 100)));
      if (meter && pct !== lastMeterPct) { lastMeterPct = pct; meter.style.transform = "scaleX(" + (pct / 100).toFixed(3) + ")"; }
    }
    const sk = st.center + "|" + st.rate + "|" + st.tuned;
    if (sk !== lastScaleKey) { lastScaleKey = sk; drawScale(); }
  }
  function onScopeClick(e) {
    if (!st.dev || !st.rate) return;
    const r = e.currentTarget.getBoundingClientRect();
    const hz = st.center - st.rate / 2 + ((e.clientX - r.left) / r.width) * st.rate;
    const step = bandOf(hz) === "fm" ? 100e3 : st.step;
    tune(Math.round(hz / step) * step);
  }
  function onWbClick(e) {
    const t = e.target;
    if (root.GsaScanBank && t.closest("[data-sb-act], [data-sb-rm], [data-sb-tune], [data-sb-pri], [data-freq-scan]") && root.GsaScanBank.onClick(t)) return;
    if (root.GsaSdrExtras && root.GsaSdrExtras.onClick(t)) return;
    if (t.closest('[data-gsr-pane="freqs"]') && onFreqClick(t)) return;
    const tab = t.closest("[data-gsr-tab]");
    if (tab) { if (tab.dataset.gsrTab === "freqs") { toggleFreqPopup(); return; } showTab(tab.dataset.gsrTab); return; }
    const pre = t.closest("[data-gsr-preset]");
    if (pre) { const p = PRESETS.find((x) => x.id === pre.dataset.gsrPreset); st.scan = false; if (p) tune(p.hz, { mode: p.mode }); return; }
    const th = t.closest("[data-gsr-tunehz]");
    if (th) { st.scan = false; tune(Number(th.dataset.gsrTunehz), th.dataset.gsrTmode ? { mode: th.dataset.gsrTmode } : {}); renderWorkbench(); return; }
    const pr = t.closest("[data-gsr-prowl]");
    if (pr) { const gi = Number(pr.dataset.gsrProwl); if (st.scan && st.scanGroup === gi) { st.scan = false; } else { st.scanGroup = gi; st.scanList = VOICE[gi][1].map(([, hz, mode]) => ({ hz, mode })); st.scan = true; if (st.squelch <= -100) st.squelch = -55; config(); scanStep(true); } renderVoice(); return; }
    const sf = t.closest("[data-gsr-sattrack]");
    if (sf) { const id = sf.dataset.gsrSattrack, s2 = st.targets.sat.get(id); if (st.satTrack === id) st.satTrack = null; else if (s2 && s2.downlink) { tune(Math.round(s2.downlink * 1e6 + (s2.doppler || 0)), { mode: /APRS|packet|FM/i.test(s2.service) ? "NFM" : "USB" }); st.satTrack = id; addLog("Following " + s2.satName + " with Doppler correction"); } renderVoice(); return; }
    const swp = t.closest("[data-gsr-swpre]");
    if (swp) { const [a2, b2] = swp.dataset.gsrSwpre.split(",").map(Number); const w = st.wb; w.querySelector("[data-gsr-swlo]").value = a2; w.querySelector("[data-gsr-swhi]").value = b2; startSweep(a2, b2); return; }
    const md = t.closest("[data-gsr-mode]");
    if (md) { st.mode = md.dataset.gsrMode; config(); renderTuner(); renderWorkbenchHead(); return; }
    const rxAmpBtn = t.closest("[data-gsr-rxamp]");
    if (rxAmpBtn) { setAtscAmp(st.rxAmp === false); return; }
    const act = t.closest("[data-gsr]");
    if (!act) return;
    const a = act.dataset.gsr;
    if (a === "close") closeWorkbench();
    else if (a === "min") toggleWorkbenchMin();
    else if (a === "up" || a === "down") tune(st.tuned + (a === "up" ? 1 : -1) * st.step);
    else if (a === "mute") setMuted(!st.muted);
    else if (a === "scan") { st.scan = !st.scan; st.scanList = null; st.scanGroup = null; if (st.scan) scanStep(true); renderTuner(); }
    else if (a === "cap-start" && st.worker) st.worker.postMessage({ t: "cap", cmd: "start" });
    else if (a === "cap-stop" && st.worker) st.worker.postMessage({ t: "cap", cmd: "stop" });
    else if (a === "cap-save" && st.worker) st.worker.postMessage({ t: "cap", cmd: "save" });
    else if (a === "pagers-clear") { st.pagers = []; renderPagers(); badge("pagers", 0); }
    else if (a === "devices-clear") { st.devices = []; renderDevices(); badge("devices", 0); }
    else if (a === "ble-clear") { st.ble = []; renderBle(); badge("ble", 0); }
    else if (a === "sweep") { if (st.sweep && st.sweep.on) stopSweep(); else startSweep(parseFloat(st.wb.querySelector("[data-gsr-swlo]").value), parseFloat(st.wb.querySelector("[data-gsr-swhi]").value)); }
    else if (a === "sweep-peak") { st.sweep = st.sweep || { on: false, lo: 88e6, hi: 108e6, bins: new Float32Array(512).fill(-120), cur: 0, rows: 0, passes: 0 }; st.sweep.peak = !st.sweep.peak; renderSpectrumTab(); }
    else if (a === "tv-scan") { if (st.scan && st.scanGroup === "tv") st.scan = false; else { st.scanGroup = "tv"; st.scanList = ATSC_CH.map(([, hz]) => ({ hz, mode: "NFM" })); st.scan = true; scanStep(true); } renderTrains(); }
    else if (a === "tune-pager") tune(929.6125e6, { mode: "NFM" });
    else if (a === "tune-ism") tune(433.92e6, { mode: "AM" });
    else if (a === "tune-315") tune(315e6, { mode: "AM" });
    else if (a === "share-toggle") { shareClick(); renderShareTab(); }
    else if (a === "connect-sdr") connectClick();
  }
  function onWbInput(e) {
    const t = e.target;
    if (t.matches("[data-gsr-sq]")) { st.squelch = Number(t.value); config(); renderTuner(); }
    else if (t.matches("[data-gsr-gain]")) { st.gain = Number(t.value); if (st.dev && st.dev.airGain) { st.airGainTouched = true; st.dev.airGain = false; } st.wb.querySelector("[data-gsr-gv]").textContent = st.gain + "%"; clearTimeout(st.gainTimer); st.gainTimer = setTimeout(applyGain, 120); }
    else if (t.matches("[data-gsr-pagerfilter]")) { st.pagerFilter = t.value; renderPagers(true); }
    else if (t.matches("[data-mesh-chat-text]")) { st.mesh.chat.text = t.value; meshChatMeta(); }
    else if (t.matches("[data-freq-q]")) { fq.q = t.value; fq.shown = 150; freqApply(); renderFreqs(); }
    else if (t.matches("[data-remote-sdr-url]")) { st.remote.url = t.value; if (root.GsaSdrRemote) root.GsaSdrRemote.saveUrl(t.value); }
  }
  async function applyGain() { if (st.dev) { await serial(() => st.dev.setGain(st.gain)).catch(() => {}); renderTuner(); render(); } }
  function onWbChange(e) {
    const t = e.target;
    if (t.matches("[data-gsr-freq]")) { const v = parseFloat(String(t.value).replace(",", ".")); if (Number.isFinite(v) && v > 0) tune(Math.round(v * 1e6)); else renderTuner(); }
    else if (t.matches("[data-gsr-step]")) st.step = Number(t.value);
    else if (t.matches("[data-mesh-chat-to]")) st.mesh.chat.to = t.value;
    else if (t.matches("[data-mesh-channel]")) { st.mesh.chat.channel = parseInt(t.value, 10) || 0; st.mesh.channel = st.mesh.chat.channel; }
    else if (t.matches("[data-mesh-hop-lines]")) setHopLinesOn(t.checked);
    else if (t.matches("[data-mesh-mqtt-feed]")) setMqttFeed(t.checked);
    else if (t.matches("[data-remote-sdr-url]")) { st.remote.url = t.value.trim(); if (root.GsaSdrRemote) root.GsaSdrRemote.saveUrl(st.remote.url); }
    else if (t.matches("[data-remote-sdr-rate]")) { const r = Number(t.value) || 2048000; st.remote.rate = r; if (root.GsaSdrRemote) root.GsaSdrRemote.saveRate(r); if (st.dev && st.dev.remote) serial(() => st.dev.setSampleRate(r)).catch(() => {}); }
    else if (root.GsaScanBank && root.GsaScanBank.onChange(t)) return;
    else if (root.GsaSdrExtras && root.GsaSdrExtras.onChange(t)) return;
    else if (t.closest('[data-gsr-pane="freqs"]')) onFreqChange(t);
  }
  // SCAN: step through the presets (not 1090), holding while the signal is above squelch.
  function scanStep(first) {
    clearTimeout(st.scanTimer);
    if (!st.scan || !st.dev) { st.scan = false; renderTuner(); return; }
    const list = st.scanList || PRESETS.filter((p) => p.id !== "adsb");
    const open = st.squelch > -100 && st.level > st.squelch;
    if (!first && open) { st.scanTimer = setTimeout(() => scanStep(false), 1500); return; }
    let i = list.findIndex((p) => Math.abs(p.hz - st.tuned) < 1);
    const p = list[(i + 1) % list.length];
    tune(p.hz, { mode: p.mode, quiet: true, keepScan: true });
    st.scanTimer = setTimeout(() => scanStep(false), 2500);
  }
  // ---- Phase 2 workbench: spectrum / looking glass / zero-span / bursts / search
  function onSweepFft(m) {
    const sw = st.sweep;
    if (sw && sw.on && st.dev) {
      if (Math.abs(m.center - sw.cur) > 1) return;
      sw.rows += 1;
      if (sw.rows < 2) return; // skip the row that straddles the retune
      const n = m.db.length, lo = m.center - m.rate / 2, keep = 0.8;
      for (let i = Math.floor(n * (1 - keep) / 2); i < Math.ceil(n * (1 + keep) / 2); i += 1) {
        const f = lo + (i / n) * m.rate, b = Math.floor(((f - sw.lo) / (sw.hi - sw.lo)) * sw.bins.length);
        if (b >= 0 && b < sw.bins.length) {
          sw.bins[b] = sw.bins[b] < -119 ? m.db[i] : (sw.bins[b] * 0.55 + m.db[i] * 0.45);
          if (sw.peakBins) sw.peakBins[b] = Math.max(sw.peakBins[b], m.db[i]);
        }
      }
      const step = m.rate * keep;
      let next = sw.cur + step;
      if (next - step / 2 > sw.hi) { next = sw.lo + step / 2; sw.passes += 1; }
      sweepTune(next);
      if (st.wbOpen && st.tab === "spectrum") drawSweep();
    }
  }
  function sweepTune(c) {
    const sw = st.sweep; sw.cur = Math.round(c); sw.rows = 0;
    st.center = sw.cur; st.tuned = sw.cur; config();
    serial(() => st.dev.setFrequency(sw.cur)).catch(() => {});
  }
  function startSweep(loMHz, hiMHz) {
    if (!st.dev) return;
    const lo = Math.max(st.dev.minHz, loMHz * 1e6), hi = Math.min(st.dev.maxHz, hiMHz * 1e6);
    if (!(hi > lo)) return;
    st.scan = false;
    st.sweep = { on: true, lo, hi, bins: new Float32Array(512).fill(-120), peakBins: new Float32Array(512).fill(-120), cur: 0, rows: 0, passes: 0, peak: st.sweep ? st.sweep.peak : true };
    sweepTune(lo + st.rate * 0.4);
    addLog(`Looking Glass sweep ${mhz(lo)}-${mhz(hi)} MHz`);
    renderSpectrumTab();
  }
  function stopSweep() { if (!st.sweep || !st.sweep.on) return; st.sweep.on = false; tune(st.tunerHz || st.tuned, { quiet: true }); addLog("Sweep stopped"); renderSpectrumTab(); }
  function drawSweep() {
    const c = st.wb && st.wb.querySelector("[data-gsr-sweep]"), sw = st.sweep;
    if (!c || !sw) return;
    const g = c.getContext("2d"), W = c.width, H = c.height, b = sw.bins;
    let mn = Infinity, mx = -Infinity; for (const v of b) { if (v > -119) { mn = Math.min(mn, v); mx = Math.max(mx, v); } }
    if (!Number.isFinite(mn)) { mn = -100; mx = -40; }
    const span = Math.max(20, mx - mn + 6);
    g.fillStyle = "#0b1117"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(148,163,184,0.16)"; for (let x = 0; x < W; x += W / 10) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); g.stroke(); }
    g.beginPath();
    for (let i = 0; i < b.length; i += 1) { const x = (i / (b.length - 1)) * W, y = H - Math.max(0, Math.min(1, (b[i] - mn + 3) / span)) * H; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.strokeStyle = "#38bdf8"; g.lineWidth = 1.5; g.stroke();
    if (sw.peak && sw.peakBins) {
      g.beginPath();
      for (let i = 0; i < sw.peakBins.length; i += 1) { const x = (i / (sw.peakBins.length - 1)) * W, y = H - Math.max(0, Math.min(1, (sw.peakBins[i] - mn + 3) / span)) * H; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.strokeStyle = "rgba(250, 204, 21, 0.78)"; g.lineWidth = 1.25; g.stroke();
    }
    if (sw.on) { const x = ((sw.cur - sw.lo) / (sw.hi - sw.lo)) * W; g.strokeStyle = "#fbbf24"; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    const lab = st.wb.querySelector("[data-gsr-sweepscale]");
    if (lab) lab.innerHTML = `<span>${mhz(sw.lo)}</span><span>${sw.on ? "sweeping · pass " + (sw.passes + 1) : "stopped"}</span><span>${mhz(sw.hi)}</span>`;
  }
  function pushZspan(db) {
    if (!Number.isFinite(db)) return;
    st.zspan.push(db); if (st.zspan.length > 400) st.zspan.shift();
    if (st.wbOpen && st.tab === "spectrum") drawZspan();
  }
  function drawZspan() {
    const c = st.wb && st.wb.querySelector("[data-gsr-zspan]");
    if (!c) return;
    const g = c.getContext("2d"), W = c.width, H = c.height, z = st.zspan;
    g.fillStyle = "#0b1117"; g.fillRect(0, 0, W, H);
    if (z.length < 2) return;
    g.beginPath();
    for (let i = 0; i < z.length; i += 1) { const x = W - (z.length - 1 - i) * (W / 400), y = H - Math.max(0, Math.min(1, (z[i] + 100) / 100)) * H; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.strokeStyle = "#a5b4fc"; g.lineWidth = 1.5; g.stroke();
    if (st.squelch > -100) { const y = H - ((st.squelch + 100) / 100) * H; g.setLineDash([4, 4]); g.strokeStyle = "#fbbf24"; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.setLineDash([]); }
  }
  function burstBits(runs) {
    const highs = runs.filter((r) => r > 0);
    if (!highs.length) return "";
    const unit = Math.max(1, Math.min(...highs.map(Math.abs)));
    let s = "";
    for (const r of runs) { const k = Math.min(8, Math.max(1, Math.round(Math.abs(r) / unit))); s += (r > 0 ? "1" : "0").repeat(k); if (s.length > 160) break; }
    return s.slice(0, 160);
  }
  function renderSpectrumTab() {
    const pane = st.wb && st.wb.querySelector('[data-gsr-pane="spectrum"]');
    if (!pane || st.tab !== "spectrum") return;
    const sw = st.sweep, on = Boolean(sw && sw.on), dis = st.dev ? "" : "disabled";
    if (!pane.querySelector("[data-gsr-sweep]")) {
      pane.innerHTML =
        `<h4 class="gsr-h">WIDEBAND HACKRF SWEEP (1 MHz–6 GHz)</h4>` +
        `<div class="gsr-row gsr-wrap"><label class="gsr-mini">FROM <input class="gsr-input gsr-num" data-gsr-swlo value="136" inputmode="decimal" aria-label="Sweep start MHz"></label><label class="gsr-mini">TO <input class="gsr-input gsr-num" data-gsr-swhi value="174" inputmode="decimal" aria-label="Sweep end MHz"></label><span class="gsr-mini">MHz</span>` +
        `<button type="button" class="gsr-btn" data-gsr="sweep" ${dis}></button><button type="button" class="gsr-btn" data-gsr="sweep-peak" aria-pressed="true">PEAK HOLD</button></div>` +
        `<div class="gsr-chips">${[["FM 88-108", 88, 108], ["Air 108-137", 108, 137], ["VHF 136-174", 136, 174], ["UHF 400-512", 400, 512], ["700/800 PS 760-870", 760, 870], ["900 ISM 902-928", 902, 928], ["2.4 GHz", 2400, 2500], ["5.8 GHz FPV", 5645, 5945]].map(([l, a, b]) => `<button type="button" class="gsr-chip" data-gsr-swpre="${a},${b}" ${dis}>${l}</button>`).join("")}</div>` +
        `<div class="gsr-scope gsr-scope-sm"><canvas data-gsr-sweep width="1024" height="130" style="cursor:crosshair" title="Click any spike to tune straight to that frequency" aria-label="Wideband sweep — click any spike to tune"></canvas><div class="gsr-scale" data-gsr-sweepscale></div></div>` +
        `<h4 class="gsr-h">ZERO-SPAN (SIGNAL LEVEL OVER TIME)</h4>` +
        `<div class="gsr-scope gsr-scope-sm"><canvas data-gsr-zspan width="1024" height="80" aria-label="Zero span level"></canvas></div>` +
        `<h4 class="gsr-h">SEARCH: ACTIVE CHANNELS</h4><div class="gsr-list" data-gsr-act></div>` +
        `<h4 class="gsr-h">BURSTS TO BITS (OOK / ISM)</h4><div class="gsr-list" data-gsr-bursts></div>` +
        `<p class="gsr-hint">Sweep steps the radio across the range and stitches the spectrum together (receive only). Search lists the strongest carriers in the current window; tap TUNE to listen.</p>`;
    }
    const swCan = pane.querySelector("[data-gsr-sweep]");
    if (swCan && !swCan._gsrClickBound) {
      swCan._gsrClickBound = true;
      swCan.addEventListener("click", (ev) => {
        const sw2 = st.sweep;
        if (!sw2 || !(sw2.hi > sw2.lo)) return;
        const r = swCan.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width)));
        const targetHz = Math.round(sw2.lo + frac * (sw2.hi - sw2.lo));
        if (sw2.on) stopSweep();
        tune(targetHz);
        addLog("Sweep spike tuned: " + mhz(targetHz) + " MHz");
        showTab("tuner");
      });
    }
    const b = pane.querySelector('[data-gsr="sweep"]');
    b.textContent = on ? "STOP SWEEP" : "START SWEEP"; b.disabled = !st.dev; b.classList.toggle("gsr-warn", on);
    pane.querySelector('[data-gsr="sweep-peak"]').setAttribute("aria-pressed", sw && sw.peak ? "true" : "false");
    for (const c of pane.querySelectorAll("[data-gsr-swpre]")) c.disabled = !st.dev;
    const act = st.act.slice(0, 16);
    pane.querySelector("[data-gsr-act]").innerHTML = act.length
      ? tableHtml(["MHZ", "LEVEL", "SNR", "WIDTH", "BAND", ""], act.map((a) => `<tr><td>${esc(mhz(a.hz))}</td><td>${esc(a.db)} dB</td><td>${esc(a.snr)} dB</td><td>${esc(a.bwHz >= 1e3 ? (a.bwHz / 1e3).toFixed(0) + " kHz" : a.bwHz + " Hz")}</td><td>${esc(bandOf(a.hz).toUpperCase())}</td><td><button type="button" class="gsr-btn gsr-xs" data-gsr-tunehz="${a.hz}">TUNE</button></td></tr>`).join(""))
      : `<p class="gsr-empty">${st.dev ? "No carriers above the noise floor right now." : "Connect a radio to search for active channels."}</p>`;
    pane.querySelector("[data-gsr-bursts]").innerHTML = st.bursts.length
      ? tableHtml(["TIME", "MHZ", "DECODED AS", "PULSES", "BITS (1 = carrier on)"], st.bursts.slice(0, 12).map((x) => `<tr><td>${esc(x.t)}</td><td>${esc(mhz(x.freq))}</td><td>${esc(x.label)}</td><td>${esc(x.runs.length)}</td><td class="gsr-bits">${esc(burstBits(x.runs))}</td></tr>`).join(""))
      : `<p class="gsr-empty">Tune 315 or 433.92 MHz: every OOK burst is shown here as raw bits.</p>`;
    if (sw) drawSweep();
    drawZspan();
  }
  function devReading(d) {
    const out = [];
    if (Number.isFinite(d.kpa)) out.push(d.kpa.toFixed(1) + " kPa / " + (d.kpa * 0.145038).toFixed(1) + " psi");
    if (Number.isFinite(d.tempC)) out.push(d.tempC + " °C");
    if (Number.isFinite(d.humidity)) out.push(d.humidity + " % RH");
    if (d.detail) out.push(d.detail);
    return out.join(" · ") || "—";
  }
  function renderDevices() {
    const pane = st.wb && st.wb.querySelector('[data-gsr-pane="devices"]');
    if (!pane || st.tab !== "devices") return;
    const body = st.devices.slice(0, 150).map((d) => `<tr><td>${esc(d.kind)}</td><td>${esc(d.id || "—")}</td><td>${esc(d.fmt || "")}</td><td class="gsr-msg">${esc(devReading(d))}</td><td>${esc(Number.isFinite(d.rssi) ? d.rssi + " dB" : "")}</td><td>${esc(d.count)}</td><td>${esc(d.last)}</td></tr>`).join("");
    const remoteHtml = root.GsaSdrRemote ? root.GsaSdrRemote.renderPanel({ dev: st.dev, remoteConnecting: st.remote.connecting, remoteError: st.remote.error, remoteUrl: st.remote.url || root.GsaSdrRemote.savedUrl(), remoteRate: st.remote.rate || root.GsaSdrRemote.savedRate() }) : "";
    pane.innerHTML = remoteHtml + `<div class="gsr-row gsr-wrap"><button type="button" class="gsr-btn" data-gsr="tune-ism">TUNE 433.92</button><button type="button" class="gsr-btn" data-gsr="tune-315">TUNE 315</button><button type="button" class="gsr-btn" data-gsr-tunehz="915000000" data-gsr-tmode="NFM">METERS 915</button><button type="button" class="gsr-btn" data-gsr-tunehz="908420000" data-gsr-tmode="NFM">Z-WAVE 908.42</button><button type="button" class="gsr-btn" data-gsr="devices-clear">CLEAR</button></div>` +
      `<div class="gsr-list">${st.devices.length ? tableHtml(["TYPE", "ID", "FORMAT", "READING", "SIGNAL", "SEEN", "LAST"], body) : `<p class="gsr-empty">${["tpms", "meter", "zwave"].includes(bandOf(st.tuned)) ? "Listening for sensors on " + mhz(st.tuned) + " MHz…" : "Tune 315 MHz (North America) or 433.92 MHz (Europe and Asia) for tire sensors, remotes and weather stations; 915 MHz for utility meters."}</p>`}</div>` +
      `<p class="gsr-hint">Decodes tire pressure sensors (two common formats, CRC checked), EV1527 key fobs and remotes, WH2-style weather sensors, ERT SCM utility meters, Z-Wave and LoRaWAN headers. Anything else appears as an unknown OOK burst in the Spectrum tab.</p>`;
  }
  function renderBle() {
    const pane = st.wb && st.wb.querySelector('[data-gsr-pane="ble"]');
    if (!pane || st.tab !== "ble") return;
    const ok = isHackrf();
    const banner = !st.dev ? `<p class="gsr-banner">Bluetooth LE advertising runs at 2.4 GHz. Connect a HackRF to scan it.</p>` : ok ? "" : `<p class="gsr-banner gsr-banner-warn"><b>Requires HackRF (2.4 GHz)</b> · ${esc(st.dev.name)} tops out at ${esc(mhz(st.dev.maxHz))} MHz.</p>`;
    const dis = ok ? "" : "disabled";
    const body = st.ble.slice(0, 150).map((d) => `<tr><td>${esc(d.addr)}</td><td>${esc(d.name || "—")}</td><td>${esc(d.company || d.tag || "")}</td><td>${esc(d.pdu || "")}</td><td>${esc(Number.isFinite(d.rssi) ? d.rssi + " dB" : "")}</td><td>${esc(d.chan || "")}</td><td>${esc(d.count)}</td><td>${esc(d.last)}</td></tr>`).join("");
    pane.innerHTML = banner +
      `<div class="gsr-row gsr-wrap"><button type="button" class="gsr-btn" data-gsr-tunehz="2402000000" ${dis}>CH 37 · 2402</button><button type="button" class="gsr-btn" data-gsr-tunehz="2426000000" ${dis}>CH 38 · 2426</button><button type="button" class="gsr-btn" data-gsr-tunehz="2480000000" ${dis}>CH 39 · 2480</button><button type="button" class="gsr-btn" data-gsr="ble-clear">CLEAR</button></div>` +
      `<div class="gsr-list">${st.ble.length ? tableHtml(["ADDRESS", "NAME", "MAKER / TYPE", "PDU", "SIGNAL", "CH", "SEEN", "LAST"], body) : `<p class="gsr-empty">${ok && bandOf(st.tuned) === "ble" ? "Listening for advertisements on " + mhz(st.tuned) + " MHz…" : "No Bluetooth advertisements yet."}</p>`}</div>` +
      `<p class="gsr-hint">Passive only: reads public advertising packets (whitening and CRC-24 checked). Many phones rotate random addresses every few minutes. Nothing is ever transmitted or connected.</p>`;
  }
  const VOICE = [
    ["CB", [["Ch 9 · emergency", 27.065e6, "AM"], ["Ch 19 · highway", 27.185e6, "AM"], ["Ch 1", 26.965e6, "AM"], ["Ch 40", 27.405e6, "AM"]]],
    ["GMRS / FRS", [["Ch 1", 462.5625e6, "NFM"], ["Ch 3", 462.6125e6, "NFM"], ["Ch 7", 462.7125e6, "NFM"], ["Ch 15", 462.55e6, "NFM"], ["Ch 20 · 462.675", 462.675e6, "NFM"]]],
    ["MURS", [["151.820", 151.82e6, "NFM"], ["151.880", 151.88e6, "NFM"], ["151.940", 151.94e6, "NFM"], ["154.570", 154.57e6, "NFM"], ["154.600", 154.6e6, "NFM"]]],
    ["Repeaters", [["2 m 146.940", 146.94e6, "NFM"], ["2 m 147.000", 147.0e6, "NFM"], ["70 cm 442.000", 442.0e6, "NFM"], ["70 cm 444.000", 444.0e6, "NFM"]]],
    ["Ham calling", [["2 m 146.520", 146.52e6, "NFM"], ["70 cm 446.000", 446.0e6, "NFM"], ["6 m 50.125", 50.125e6, "USB"], ["10 m 28.400", 28.4e6, "USB"], ["20 m 14.230", 14.23e6, "USB"]]],
    ["FT8 / JS8", [["FT8 14.074", 14.074e6, "USB"], ["FT8 7.074", 7.074e6, "USB"], ["FT8 50.313", 50.313e6, "USB"], ["JS8 14.078", 14.078e6, "USB"], ["JS8 7.078", 7.078e6, "USB"]]],
  ];
  function renderVoice() {
    const pane = st.wb && st.wb.querySelector('[data-gsr-pane="voice"]');
    if (!pane || st.tab !== "voice") return;
    const dis = st.dev ? "" : "disabled";
    const groups = VOICE.map(([g, list], gi) => `<div class="gsr-group"><div class="gsr-group-head"><b>${esc(g)}</b><button type="button" class="gsr-btn gsr-xs" data-gsr-prowl="${gi}" aria-pressed="${st.scan && st.scanGroup === gi ? "true" : "false"}" ${dis}>${st.scan && st.scanGroup === gi ? "STOP" : "PROWL"}</button></div><div class="gsr-chips">${list.map(([l, hz, mode]) => `<button type="button" class="gsr-chip${Math.abs(hz - st.tuned) < 1 ? " on" : ""}" data-gsr-tunehz="${hz}" data-gsr-tmode="${mode}">${esc(l)}</button>`).join("")}</div></div>`).join("");
    const sats = Array.from(st.targets.sat.values()).sort((a, b) => (b.el || -90) - (a.el || -90)).slice(0, 10);
    const satHtml = !st.layers.sat ? `<p class="gsr-empty">Turn on AMATEUR SATELLITES (DOPPLER) to list passes and follow Doppler.</p>`
      : !sats.length ? `<p class="gsr-empty">${st.satInfo && st.satInfo.error ? "Could not load orbit data." : "Loading orbits…"}</p>`
      : tableHtml(["SATELLITE", "ELEV", "AZ", "DOWNLINK", "DOPPLER", ""], sats.map((s) => `<tr><td>${esc(s.satName)}</td><td>${esc(Number.isFinite(s.el) ? s.el.toFixed(0) + "°" : "—")}</td><td>${esc(Number.isFinite(s.az) ? Math.round(s.az) + "°" : "—")}</td><td>${esc(s.downlink ? s.downlink.toFixed(3) : "—")}</td><td>${esc(Number.isFinite(s.doppler) ? (s.doppler >= 0 ? "+" : "") + Math.round(s.doppler) + " Hz" : "—")}</td><td>${s.downlink ? `<button type="button" class="gsr-btn gsr-xs" data-gsr-sattrack="${esc(s.id)}" aria-pressed="${st.satTrack === s.id ? "true" : "false"}" ${dis}>${st.satTrack === s.id ? "FOLLOWING" : "FOLLOW"}</button>` : ""}</td></tr>`).join(""));
    const spots = Array.from(st.targets.aprs.values()).filter((t) => t.icon === "ft8").sort((a, b) => b.seen - a.seen).slice(0, 20);
    pane.innerHTML = `<div class="gsr-groups">${groups}</div>` +
      `<p class="gsr-hint">PROWL steps through a group and holds on any channel above the squelch (set squelch on the Tuner tab). HF bands need a HackRF or an upconverter.</p>` +
      `<h4 class="gsr-h">SATELLITE PASSES</h4><div class="gsr-list">${satHtml}</div>` +
      `<h4 class="gsr-h">FT8 / JS8 SPOTS</h4><div class="gsr-list">${spots.length ? tableHtml(["CALL", "MODE", "GRID", "SNR", "MESSAGE", "LAST"], spots.map((t) => `<tr><td>${esc(t.call)}</td><td>${esc(t.mode)}</td><td>${esc(t.grid)}</td><td>${esc(Number.isFinite(t.snr) ? t.snr : "")}</td><td class="gsr-msg">${esc(t.ftText)}</td><td>${esc(ago(t.seen))}</td></tr>`).join("")) : `<p class="gsr-empty">Tune an FT8 or JS8 dial frequency to collect spots. Spots with a grid square appear on LOCAL APRS STATIONS.</p>`}</div>`;
    if (root.GsaSdrExtras) root.GsaSdrExtras.renderIn("voice");
  }
  const ATSC_CH = Array.from({ length: 23 }, (_, i) => [14 + i, 470e6 + i * 6e6 + 309441]);
  function renderTrains() {
    const pane = st.wb && st.wb.querySelector('[data-gsr-pane="trains"]');
    if (!pane || st.tab !== "trains") return;
    const dis = st.dev ? "" : "disabled";
    const tr = st.trains.slice(0, 60).map((d) => `<tr><td>${esc(d.unit)}</td><td>${esc(d.kind)}</td><td>${esc(d.psi != null ? d.psi + " psi" : "—")}</td><td>${esc(d.motion != null ? (d.motion ? "moving" : "stopped") : "—")}</td><td>${esc(d.markerLight != null ? (d.markerLight ? "on" : "off") : "—")}</td><td>${esc(d.battery || "—")}</td><td>${esc(d.count)}</td><td>${esc(d.last)}</td></tr>`).join("");
    const cells = st.cells.slice(0, 20).map((c) => `<tr><td>${esc(mhz(c.freq))}</td><td>${esc(c.nid2)}</td><td>${esc(c.score >= 1 ? "strong" : c.score >= 0.5 ? "good" : "weak")}</td><td>${esc(c.count)}</td><td>${esc(c.last)}</td></tr>`).join("");
    const alerts = st.alerts.slice(0, 20).map((a) => `<p><time>${esc(a.t)}</time> <b>${esc(a.category)}</b> ${esc(a.text)}</p>`).join("");
    const tv = Object.values(st.atsc).sort((a, b) => a.channel - b.channel).map((a) => `<tr><td>${esc(a.channel)}</td><td>${esc(mhz(a.freq))}</td><td>${esc(a.pilot)} dB</td><td>${esc(a.plateau)} dB</td><td>${esc(a.t)}</td></tr>`).join("");
    pane.innerHTML =
      `<h4 class="gsr-h">TRAINS: END / HEAD OF TRAIN</h4>` +
      `<div class="gsr-row gsr-wrap"><button type="button" class="gsr-btn" data-gsr-tunehz="457937500" data-gsr-tmode="NFM">EOT 457.9375</button><button type="button" class="gsr-btn" data-gsr-tunehz="452937500" data-gsr-tmode="NFM">HOT 452.9375</button><button type="button" class="gsr-btn" data-gsr-tunehz="220500000" data-gsr-tmode="NFM">PTC 220.5 (activity)</button></div>` +
      `<div class="gsr-list">${tr ? tableHtml(["UNIT", "TYPE", "BRAKE PIPE", "MOTION", "MARKER", "BATTERY", "SEEN", "LAST"], tr) : `<p class="gsr-empty">Tune 457.9375 MHz near a rail line to hear end-of-train devices.</p>`}</div>` +
      `<h4 class="gsr-h">CELL: LTE CARRIERS &amp; WIRELESS ALERTS</h4>` +
      `<div class="gsr-row gsr-wrap"><button type="button" class="gsr-btn" data-gsr-tunehz="751000000" ${dis}>BAND 13 · 751</button><button type="button" class="gsr-btn" data-gsr-tunehz="739000000" ${dis}>BAND 12 · 739</button><button type="button" class="gsr-btn" data-gsr-tunehz="634500000" ${dis}>BAND 71 · 634.5</button><button type="button" class="gsr-btn" data-gsr-tunehz="881500000" ${dis}>BAND 5 · 881.5</button></div>` +
      `<div class="gsr-list">${cells ? tableHtml(["MHZ", "PSS ID", "MATCH", "SEEN", "LAST"], cells) : `<p class="gsr-empty">No LTE carriers found yet.</p>`}</div>` +
      `<div class="gsr-log">${alerts || '<p class="gsr-empty">No wireless emergency alerts heard. Alerts with an area appear on LTE ALERT AREAS.</p>'}</div>` +
      `<p class="gsr-hint">EOT/HOT is decoded (BCH checked). LTE carriers are found by their primary sync signal, and alerts are read from broadcast frames. Digital TV (ATSC) now lives in the TV &amp; SATS tab. Receive only.</p>`;
  }
  // ------------------------------------------------------------------ WORLD FREQS tab (GS-225 / GS-227)
  // Worldwide & local scanner frequencies: cascading Country -> State/Region -> County/Location
  // dropdowns plus US ZIP, Canadian postal code, and GPS search. Merges Uniden MasterHPDB (US),
  // FAA NASR aviation/ATC, ISED Canada TAFL & TB-8, and OurAirports (237 countries).
  const FREQ_BASE = "/layers-data/sdr-freqs/";
  const FREQ_V = "zf2";
  const FREQ_CATS = [["air", "AVIATION"], ["police", "POLICE"], ["fire", "FIRE"], ["ems", "EMS"], ["works", "PUBLIC WORKS"], ["rail", "RAIL"], ["ham", "HAM"], ["wx", "WEATHER"], ["trunk", "TRUNKED"], ["other", "OTHER"]];
  const FREQ_SVC_CAT = { 1: "multi", 2: "police", 3: "fire", 4: "ems", 6: "multi", 7: "police", 8: "fire", 9: "ems", 14: "works", 22: "multi", 23: "police", 24: "fire", 25: "ems" };
  const FREQ_CAT_LABEL = { police: "Police", fire: "Fire", ems: "EMS", multi: "Public safety", works: "Public works", air: "Aviation", rail: "Rail", ham: "Ham", wx: "Weather", trunk: "Trunked", other: "Other" };
  const CA_FSA_PROV = { A: "NL", B: "NS", C: "PE", E: "NB", G: "QC", H: "QC", J: "QC", K: "ON", L: "ON", M: "ON", N: "ON", P: "ON", R: "MB", S: "SK", T: "AB", V: "BC", X: "NT", Y: "YT" };
  const fq = {
    idx: null, idxBusy: false,
    cc: "US", reg: "", loc: "", locs: [],
    mode: "browse", zip: "", radius: 25, cat: "all", q: "",
    status: "", busy: false, place: null, browseLabel: "",
    rows: [], all: null, shown: 150, files: new Map(),
    built: false, tgOpen: new Set(), sort: "dist",
    countryDirty: false, regionDirty: false, locDirty: false,
  };
  function freqCat(svc, text, mhz) {
    const t = String(text || "").toLowerCase();
    const f = Number(mhz) || 0;
    if ((f >= 162.4 && f <= 162.55) || /\b(noaa|nws|weather|wx)\b/.test(t)) return "wx";
    if ((f >= 108 && f <= 137) || /\b(airport|unicom|ctaf|atis|awos|asos|rcag|fss|twr|apch|dep|gnd|lcl\/p|cd\/p|aviation|aircraft|approach|airfield|helipad|heliport|aero|flight following|air to ground|air-to-ground|tower|clearance|ctr|radar)\b/.test(t)) return "air";
    if (/\b(railroad|railway|rail|bnsf|amtrak|csx|metrolinx|cn rail|cp rail|via rail)\b|union pacific|norfolk southern/.test(t)) return "rail";
    if (/\b(ham|amateur|ares|races)\b/.test(t)) return "ham";
    if (FREQ_SVC_CAT[svc]) return FREQ_SVC_CAT[svc];
    if (/\b(police|sheriff|rcmp|opp|patrol|law enforcement|constabulary|gendarmerie)\b/.test(t)) return "police";
    if (/\b(fire|fd|vfd|rescue)\b/.test(t)) return "fire";
    if (/\b(ems|ambulance|paramedic|medical|hospital|medevac)\b/.test(t)) return "ems";
    if (/\b(hydro|utility|public works|transit|highway|roads|municipal|city of|town of|county of|water|electric|power)\b/.test(t)) return "works";
    return "other";
  }
  function freqMiles(a, b, c, d) {
    const R = 3958.8, p1 = a * Math.PI / 180, p2 = c * Math.PI / 180;
    const dp = p2 - p1, dl = (d - b) * Math.PI / 180;
    const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function freqFile(name) {
    if (!fq.files.has(name)) {
      fq.files.set(name, fetch(FREQ_BASE + name + "?v=" + FREQ_V, { cache: "force-cache" }).then((r) => { if (!r.ok) throw new Error(name + " " + r.status); return r.json(); }).catch((e) => { fq.files.delete(name); throw e; }));
    }
    return fq.files.get(name);
  }
  function freqTone(t) {
    if (!t) return "";
    if (/^NAC /.test(t)) return t;
    if (/^D/.test(t)) return "DPL " + t.slice(1);
    return "PL " + t;
  }
  function freqFmt(m) { return Number(m).toFixed(4).replace(/0$/, ""); }
  function freqNum(n) { return Number(n || 0).toLocaleString("en-US"); }
  function freqCountryObj(cc) {
    if (!fq.idx) return null;
    return fq.idx.countries.find((c) => c[0] === cc) || null;
  }
  function freqRegionObj(cc, reg) {
    const co = freqCountryObj(cc);
    if (!co) return null;
    return co[3].find((r) => r[0] === reg) || null;
  }
  async function freqLoadIndex() {
    if (fq.idx || fq.idxBusy) return;
    fq.idxBusy = true;
    try {
      fq.idx = await freqFile("index.json");
      fq.countryDirty = true;
      fq.regionDirty = true;
      fq.locDirty = true;
    } catch (e) {
      fq.status = "Could not load country index. You can still enter a US ZIP code.";
    }
    fq.idxBusy = false;
    renderFreqs();
  }
  // Collect US state data (MasterHPDB c/t + merged FAA archive a) by coordinate radius
  function freqCollectUsRadius(data, lat, lon, radius, out, nat) {
    for (const g of data.c || []) {
      const d = nat ? 0 : freqMiles(lat, lon, g[0], g[1]);
      const range = Number(g[2]) || 0;
      if (!nat && d > radius && d > range) continue;
      const gname = g[3] || "", sys = g[4] || "", cty = g[5] || "";
      for (const f of g[6] || []) {
        const desc = f[4] || "";
        const trunkIn = f[1] === "AUTO";
        const mode = trunkIn ? "NFM" : f[1];
        let label = trunkIn ? "TRUNK" : f[1];
        if (!trunkIn && /p25/i.test(desc + " " + gname)) label = "P25";
        else if (/\bdmr\b/i.test(desc)) label = label + " · DMR";
        else if (/nxdn/i.test(desc)) label = label + " · NXDN";
        const cat = trunkIn ? "trunk" : freqCat(f[3], desc + " " + gname, f[0]);
        out.push({ mhz: f[0], mode, label, tone: freqTone(f[2]), agency: gname || sys, sys: sys && sys !== gname ? sys : "", cty, loc: cty ? cty + " County" : gname, desc: desc || (trunkIn ? "Trunked system channel" : ""), dist: d, cat, trunk: trunkIn, trunkIn: trunkIn, nat: Boolean(nat), tune: mode === "AM" ? "AM" : "NFM", lat: g[0], lon: g[1], system: sys || gname });
      }
    }
    for (const s of data.t || []) {
      const d = nat ? 0 : freqMiles(lat, lon, s[0], s[1]);
      const range = Number(s[2]) || 0;
      if (!nat && d > radius && d > range) continue;
      const tgs = (data.g && data.g[String(s[6])]) || [];
      const cats = new Set();
      for (const tg of tgs) cats.add(freqCat(tg[2], tg[1], 0));
      for (const m of s[7] || []) {
        out.push({ mhz: m, mode: "NFM", label: s[5] || "TRUNK", tone: "", agency: s[4] || "", sys: "", cty: "", loc: s[3] || "", desc: "Trunked site: " + (s[3] || ""), dist: d, cat: "trunk", trunk: true, nat: Boolean(nat), tune: "NFM", tgs, cats, sysId: s[6], proto: s[5] || "", site: s[3] || "", system: s[4] || "", ccs: (s[7] || []).slice(), lat: s[0], lon: s[1] });
      }
    }
    for (const a of data.a || []) {
      const hasCoord = a[0] != null && a[1] != null;
      let d = null;
      if (nat) d = 0;
      else if (hasCoord) {
        d = freqMiles(lat, lon, a[0], a[1]);
        if (d > radius) continue;
      } else continue;
      const city = a[2] || "", cty = a[3] || "";
      for (const f of a[4] || []) {
        const mode = f[1] || "AM";
        const desc = f[2] || "";
        const cat = freqCat(0, desc, f[0]);
        out.push({ mhz: f[0], mode, label: mode, tone: "", agency: city, sys: "", cty, loc: city, desc, dist: d, cat, trunk: false, nat: Boolean(nat), tune: mode === "AM" ? "AM" : "NFM" });
      }
    }
  }
  // Collect US state data by dropdown selection (all in state, or specific county/city)
  function freqCollectUsBrowse(data, locFilter, out, nat) {
    let cLat = null, cLon = null, isCityOnly = false, targetName = locFilter || "";
    if (locFilter && locFilter.startsWith("city:")) {
      isCityOnly = true;
      targetName = locFilter.slice(5);
    } else if (locFilter) {
      const cent = (data.cty || []).find((x) => x[0] === locFilter);
      if (cent && cent[1] != null && cent[2] != null) { cLat = cent[1]; cLon = cent[2]; }
    }
    const maxR = 25;
    for (const g of data.c || []) {
      if (isCityOnly) continue;
      const gname = g[3] || "", sys = g[4] || "", cty = g[5] || "";
      let d = null;
      if (locFilter && !nat) {
        if (cty === targetName) {
          d = (cLat != null && g[0] != null) ? freqMiles(cLat, cLon, g[0], g[1]) : 0;
        } else if (!cty && cLat != null && g[0] != null) {
          const dd = freqMiles(cLat, cLon, g[0], g[1]);
          const range = Number(g[2]) || 0;
          if (dd > maxR && dd > range) continue;
          d = dd;
        } else continue;
      }
      for (const f of g[6] || []) {
        const desc = f[4] || "";
        const trunkIn = f[1] === "AUTO";
        const mode = trunkIn ? "NFM" : f[1];
        let label = trunkIn ? "TRUNK" : f[1];
        if (!trunkIn && /p25/i.test(desc + " " + gname)) label = "P25";
        else if (/\bdmr\b/i.test(desc)) label = label + " · DMR";
        else if (/nxdn/i.test(desc)) label = label + " · NXDN";
        const cat = trunkIn ? "trunk" : freqCat(f[3], desc + " " + gname, f[0]);
        out.push({ mhz: f[0], mode, label, tone: freqTone(f[2]), agency: gname || sys, sys: sys && sys !== gname ? sys : "", cty, loc: cty ? cty + " County" : gname, desc: desc || (trunkIn ? "Trunked system channel" : ""), dist: nat ? 0 : d, cat, trunk: trunkIn, trunkIn: trunkIn, nat: Boolean(nat), tune: mode === "AM" ? "AM" : "NFM", lat: g[0], lon: g[1], system: sys || gname });
      }
    }
    for (const s of data.t || []) {
      if (isCityOnly) continue;
      let d = null;
      if (locFilter && !nat) {
        if (cLat == null || s[0] == null) continue;
        const dd = freqMiles(cLat, cLon, s[0], s[1]);
        const range = Number(s[2]) || 0;
        if (dd > maxR && dd > range) continue;
        d = dd;
      }
      const tgs = (data.g && data.g[String(s[6])]) || [];
      const cats = new Set();
      for (const tg of tgs) cats.add(freqCat(tg[2], tg[1], 0));
      for (const m of s[7] || []) {
        out.push({ mhz: m, mode: "NFM", label: s[5] || "TRUNK", tone: "", agency: s[4] || "", sys: "", cty: "", loc: s[3] || "", desc: "Trunked site: " + (s[3] || ""), dist: nat ? 0 : d, cat: "trunk", trunk: true, nat: Boolean(nat), tune: "NFM", tgs, cats, sysId: s[6], proto: s[5] || "", site: s[3] || "", system: s[4] || "", ccs: (s[7] || []).slice(), lat: s[0], lon: s[1] });
      }
    }
    for (const a of data.a || []) {
      const city = a[2] || "", cty = a[3] || "";
      let d = null;
      if (locFilter && !nat) {
        if (isCityOnly) {
          if (city !== targetName) continue;
        } else if (cty === targetName) {
          d = (cLat != null && a[0] != null) ? freqMiles(cLat, cLon, a[0], a[1]) : 0;
        } else if (cLat != null && a[0] != null) {
          const dd = freqMiles(cLat, cLon, a[0], a[1]);
          if (dd > maxR) continue;
          d = dd;
        } else continue;
      }
      for (const f of a[4] || []) {
        const mode = f[1] || "AM";
        const desc = f[2] || "";
        const cat = freqCat(0, desc, f[0]);
        out.push({ mhz: f[0], mode, label: mode, tone: "", agency: city, sys: "", cty, loc: city, desc, dist: nat ? 0 : d, cat, trunk: false, nat: Boolean(nat), tune: mode === "AM" ? "AM" : "NFM" });
      }
    }
  }
  function freqCollectCanada(data, locFilter, postalFilter, out, nat) {
    const stbl = data.s || [];
    const pf = postalFilter ? postalFilter.toUpperCase().replace(/\s+/g, "") : "";
    for (const entry of data.l || []) {
      const locName = entry[0] || "";
      const pcs = entry[1] || [];
      if (locFilter && locName !== locFilter) continue;
      if (pf) {
        const ok = pcs.some((p) => {
          const np = p.toUpperCase().replace(/\s+/g, "");
          return pf.length >= 6 ? np === pf : np.startsWith(pf);
        });
        if (!ok) continue;
      }
      for (const f of entry[2] || []) {
        const mhz = f[0];
        const mode = f[1] === 1 ? "AM" : "NFM";
        const desc = typeof f[2] === "number" ? (stbl[f[2]] || "") : (f[2] || "");
        const cat = freqCat(0, desc, mhz);
        out.push({ mhz, mode, label: mode, tone: "", agency: locName, sys: "", cty: "", loc: locName, desc, dist: null, cat, trunk: false, nat: Boolean(nat), tune: mode === "AM" ? "AM" : "NFM" });
      }
    }
  }
  function freqCollectWorld(bundle, cc, regKey, locFilter, out) {
    const cObj = bundle && bundle.c && bundle.c[cc];
    if (!cObj) return;
    const regNames = regKey === "__ALL__" ? Object.keys(cObj) : [regKey];
    for (const rn of regNames) {
      const locs = cObj[rn] || [];
      for (const entry of locs) {
        const locName = entry[0] || rn;
        if (locFilter && locName !== locFilter) continue;
        for (const f of entry[1] || []) {
          const mhz = f[0];
          const mode = f[1] === 1 ? "AM" : "NFM";
          const desc = f[2] || "";
          const cat = freqCat(0, desc, mhz);
          out.push({ mhz, mode, label: mode, tone: "", agency: locName, sys: regKey === "__ALL__" && rn !== locName ? rn : "", cty: "", loc: locName, desc, dist: null, cat, trunk: false, nat: false, tune: mode === "AM" ? "AM" : "NFM" });
        }
      }
    }
  }
  async function freqBrowseLoad(keepLoc) {
    const co = freqCountryObj(fq.cc);
    if (!co) return;
    if (!fq.reg) {
      fq.locs = []; fq.loc = ""; fq.locDirty = true; fq.all = null; fq.rows = []; fq.place = null;
      fq.status = "Choose a " + (fq.cc === "US" ? "state" : fq.cc === "CA" ? "province" : "region") + " above, or enter a ZIP / postal code.";
      renderFreqs(); return;
    }
    fq.mode = "browse";
    fq.place = null;
    fq.busy = true;
    fq.shown = 150;
    fq.tgOpen.clear();
    const ro = fq.reg === "__ALL__" ? null : freqRegionObj(fq.cc, fq.reg);
    const regLabel = ro ? ro[1] : ("All of " + co[1]);
    fq.status = "Loading frequencies for " + regLabel + "…";
    renderFreqs();
    try {
      const out = [];
      const locOpts = [];
      if (fq.cc === "US") {
        const data = await freqFile(ro[2] + ".json");
        const nat = fq.reg !== "US" ? await freqFile("US.json").catch(() => null) : null;
        // Build County / Location options
        for (const c of data.cty || []) locOpts.push({ val: c[0], label: c[0] + " County" });
        const ungeoCities = new Set();
        for (const a of data.a || []) { if (!a[3] && a[2]) ungeoCities.add(a[2]); }
        for (const city of Array.from(ungeoCities).sort()) locOpts.push({ val: "city:" + city, label: city + " (Aviation)" });
        if (!keepLoc || !locOpts.some((x) => x.val === fq.loc)) fq.loc = "";
        fq.locs = locOpts;
        fq.locDirty = true;
        freqCollectUsBrowse(data, fq.loc, out, fq.reg === "US");
        if (nat) freqCollectUsBrowse(nat, "", out, true);
        const locLabel = fq.loc ? (fq.loc.startsWith("city:") ? fq.loc.slice(5) : fq.loc + " County") : "";
        fq.browseLabel = (locLabel ? locLabel + ", " : "") + regLabel + ", US";
      } else if (fq.cc === "CA") {
        const data = await freqFile(ro[2] + ".json");
        const nat = fq.reg !== "NAT" ? await freqFile("CA_NAT.json").catch(() => null) : null;
        for (const entry of data.l || []) locOpts.push({ val: entry[0], label: entry[0] + " (" + freqNum((entry[2] || []).length) + ")" });
        if (!keepLoc || !locOpts.some((x) => x.val === fq.loc)) fq.loc = "";
        fq.locs = locOpts;
        fq.locDirty = true;
        freqCollectCanada(data, fq.loc, "", out, fq.reg === "NAT");
        if (nat && !fq.loc) freqCollectCanada(nat, "", "", out, true);
        fq.browseLabel = (fq.loc ? fq.loc + ", " : "") + regLabel + ", Canada";
      } else {
        const fkey = ro ? ro[2] : co[3][0][2];
        const bundle = await freqFile(fkey + ".json");
        const cObj = (bundle && bundle.c && bundle.c[fq.cc]) || {};
        const regNames = fq.reg === "__ALL__" ? Object.keys(cObj) : [fq.reg];
        const locMap = new Map();
        for (const rn of regNames) {
          for (const entry of cObj[rn] || []) {
            locMap.set(entry[0], (locMap.get(entry[0]) || 0) + (entry[1] || []).length);
          }
        }
        for (const name of Array.from(locMap.keys()).sort((a, b) => a.localeCompare(b))) {
          locOpts.push({ val: name, label: name + " (" + locMap.get(name) + ")" });
        }
        if (!keepLoc || !locOpts.some((x) => x.val === fq.loc)) fq.loc = "";
        fq.locs = locOpts;
        fq.locDirty = true;
        freqCollectWorld(bundle, fq.cc, fq.reg, fq.loc, out);
        fq.browseLabel = (fq.loc ? fq.loc + ", " : "") + (fq.reg === "__ALL__" ? co[1] : regLabel + ", " + co[1]);
      }
      freqLinkTrunkSites(out);
      fq.all = out;
      fq.busy = false;
      freqApply();
      fq.scrollNext = true;
    } catch (e) {
      fq.busy = false;
      fq.status = "Could not load frequencies for " + regLabel + ". Check your connection and try again.";
    }
    renderFreqs();
  }
  async function freqLookupZip(raw) {
    const q = String(raw || "").trim().toUpperCase();
    // 1. US 5-digit ZIP
    if (/^\d{5}$/.test(q)) {
      fq.mode = "zip"; fq.zip = q; fq.busy = true; fq.status = "Loading frequencies for " + q + "…"; fq.shown = 150; fq.tgOpen.clear();
      renderFreqs();
      try {
        const zt = await freqFile("zip" + q[0] + ".json");
        const place = zt.zips && zt.zips[q];
        if (!place) { fq.status = "ZIP " + q + " was not found. Check the ZIP code or choose Country → State → County above."; fq.rows = []; fq.place = null; fq.all = null; fq.busy = false; renderFreqs(); return; }
        const states = [place[0]];
        const nb = place[5] || "";
        for (let i = 0; i + 1 < nb.length; i += 2) states.push(nb.slice(i, i + 2));
        const loaded = await Promise.all(states.map((s) => freqFile(s + ".json").catch(() => null)));
        const nat = await freqFile("US.json").catch(() => null);
        const out = [];
        loaded.forEach((d) => { if (d) freqCollectUsRadius(d, place[1], place[2], fq.radius, out, false); });
        if (nat) freqCollectUsRadius(nat, place[1], place[2], fq.radius, out, true);
        // Sync dropdowns to matched US state & county
        if (fq.idx) {
          fq.cc = "US"; fq.reg = place[0]; fq.loc = place[4] || "";
          fq.countryDirty = true; fq.regionDirty = true;
          const mainState = loaded[0];
          const locOpts = [];
          if (mainState) {
            for (const c of mainState.cty || []) locOpts.push({ val: c[0], label: c[0] + " County" });
          }
          fq.locs = locOpts; fq.locDirty = true;
        }
        fq.place = place;
        freqLinkTrunkSites(out);
      fq.all = out;
        fq.busy = false;
        freqApply();
        fq.scrollNext = true;
      } catch (e) {
        fq.busy = false; fq.status = "Could not load the frequency data. Check your connection and try again.";
      }
      renderFreqs();
      return;
    }
    // 2. Canadian Postal Code (A1A 1A1, A1A1A1, or 3-char FSA A1A)
    const caMatch = q.match(/^([A-CEGHJ-NPR-TVXY]\d[A-CEGHJ-NPR-TV-Z])(?:\s*(\d[A-CEGHJ-NPR-TV-Z]\d))?$/);
    if (caMatch) {
      const fsa = caMatch[1];
      const full = caMatch[2] ? fsa + " " + caMatch[2] : fsa;
      const prov = CA_FSA_PROV[fsa[0]];
      if (!prov) { fq.status = "Unknown Canadian postal prefix " + fsa + "."; renderFreqs(); return; }
      fq.mode = "postal"; fq.zip = full; fq.busy = true; fq.status = "Loading Canadian frequencies for " + full + "…"; fq.shown = 150; fq.tgOpen.clear();
      renderFreqs();
      try {
        const provs = prov === "NT" ? ["NT", "NU"] : [prov];
        const loaded = await Promise.all(provs.map((p) => freqFile("CA_" + p + ".json").catch(() => null)));
        let out = [];
        let matchedLabel = full;
        loaded.forEach((d) => { if (d) freqCollectCanada(d, "", full, out, false); });
        if (!out.length && caMatch[2]) {
          // Fall back to 3-char FSA prefix
          loaded.forEach((d) => { if (d) freqCollectCanada(d, "", fsa, out, false); });
          if (out.length) matchedLabel = fsa + " area";
        }
        const mainData = loaded.find(Boolean);
        if (fq.idx && mainData) {
          fq.cc = "CA"; fq.reg = prov; fq.loc = "";
          fq.countryDirty = true; fq.regionDirty = true;
          fq.locs = (mainData.l || []).map((e) => ({ val: e[0], label: e[0] + " (" + freqNum((e[2] || []).length) + ")" }));
          fq.locDirty = true;
        }
        fq.place = null;
        fq.browseLabel = matchedLabel + ", Canada";
        freqLinkTrunkSites(out);
      fq.all = out;
        fq.busy = false;
        freqApply();
        fq.scrollNext = true;
      } catch (e) {
        fq.busy = false; fq.status = "Could not load Canadian frequency data.";
      }
      renderFreqs();
      return;
    }
    fq.status = "Enter a 5-digit US ZIP (e.g. 72401) or Canadian postal code (e.g. M5G 0A8), or use the Country → Location dropdowns above.";
    renderFreqs();
  }

  // GS-241: trunked rows carry the site's protocol (P25 / Motorola / EDACS / LTR), site name + system ID and the
  // site's control-channel list. "AUTO" rows are repeater INPUTS; link them to the matching site so TRUNK tunes
  // the downlink control channel instead of the input.
  function trunkDownlinkGuess(mhz) {
    if (mhz >= 806 && mhz < 825) return mhz + 45;
    if (mhz >= 896 && mhz < 902) return mhz + 39;
    if (mhz >= 380 && mhz < 400) return mhz + 10;
    if (mhz >= 450 && mhz < 460) return mhz + 5;
    return mhz;
  }
  function freqLinkTrunkSites(out) {
    const sites = out.filter((r) => r.trunk && Array.isArray(r.ccs) && r.ccs.length);
    if (!sites.length) return;
    const bySys = new Map();
    for (const s of sites) {
      const k = String(s.system || s.agency || "");
      if (!bySys.has(k)) bySys.set(k, []);
      const arr = bySys.get(k);
      if (!arr.some((x) => x.sysId === s.sysId && x.site === s.site && x.lat === s.lat && x.lon === s.lon)) arr.push(s);
    }
    for (const r of out) {
      if (!r.trunkIn || r.siteLinked) continue;
      const cands = bySys.get(String(r.system || "")) || [];
      if (!cands.length) continue;
      let best = null, bd = Infinity;
      for (const c of cands) {
        const d = (c.lat != null && r.lat != null) ? Math.hypot(c.lat - r.lat, c.lon - r.lon) : 1e9;
        if (d < bd) { bd = d; best = c; }
      }
      if (!best || bd > 0.01) continue;
      r.siteLinked = true;
      r.proto = best.proto; r.site = best.site; r.sysId = best.sysId; r.ccs = best.ccs.slice();
      if (!r.tgs && best.tgs) { r.tgs = best.tgs; r.cats = best.cats; }
      const guess = trunkDownlinkGuess(r.mhz);
      const hit = r.ccs.find((c) => Math.abs(c - guess) < 0.0006 || Math.abs(c - r.mhz) < 0.0006);
      r.dlMhz = hit != null ? hit : r.ccs[0];
      if (best.proto) r.label = "TRUNK · " + best.proto;
    }
  }
  function trunkOptsForRow(r) {
    const ccs = (Array.isArray(r.ccs) ? r.ccs : []).map((c) => Math.round(Number(c) * 1e6)).filter((c) => c > 0);
    const mhz = r.trunkIn && r.dlMhz ? r.dlMhz : r.mhz;
    const names = [];
    if (r.system || r.agency) names.push(r.system || r.agency);
    if (r.site && r.site !== names[0]) names.push(r.site);
    return {
      hz: Math.round(mhz * 1e6),
      label: names.join(" · ") || r.sys || r.desc || r.agency,
      mode: r.proto || r.label,
      proto: r.proto || "", fromSearch: true,
      tgs: r.tgs || [],
      sysId: r.sysId,
      site: r.site || "",
      system: r.system || r.agency || "",
      ccs,
      inputMhz: r.trunkIn && r.dlMhz && Math.abs(r.dlMhz - r.mhz) > 0.0006 ? r.mhz : null,
    };
  }
  function freqApply() {
    if (!fq.all) return;
    const q = fq.q.trim().toLowerCase();
    let rows = fq.all.filter((r) => {
      if (fq.cat !== "all") {
        if (fq.cat === "trunk") { if (!r.trunk) return false; }
        else if (r.trunk && r.cats) { if (!r.cats.has(fq.cat) && !(fq.cat === "other" && !r.cats.size)) return false; }
        else if (r.cat !== fq.cat && !(["police", "fire", "ems"].includes(fq.cat) && r.cat === "multi")) return false;
      }
      if (q && !(String(r.mhz).includes(q) || (r.agency + " " + r.desc + " " + r.sys + " " + r.cty + " " + (r.loc || "")).toLowerCase().includes(q))) return false;
      return true;
    });
    const distOf = (r) => (r.dist == null ? 1e9 : r.dist);
    rows.sort((a, b) => (a.nat - b.nat) || (distOf(a) - distOf(b)) || String(a.loc || "").localeCompare(String(b.loc || "")) || (a.mhz - b.mhz));
    const seen = new Set();
    rows = rows.filter((r) => { const k = r.mhz + "|" + r.desc + "|" + r.agency; if (seen.has(k)) return false; seen.add(k); return true; });
    if (fq.sort === "freq") rows.sort((a, b) => (a.nat - b.nat) || (a.mhz - b.mhz));
    else if (fq.sort === "loc") rows.sort((a, b) => (a.nat - b.nat) || String(a.loc || a.agency || "").localeCompare(String(b.loc || b.agency || "")) || (a.mhz - b.mhz));
    fq.rows = rows;
    if (fq.mode === "zip" && fq.place) {
      const p = fq.place;
      fq.status = freqNum(rows.length) + " frequenc" + (rows.length === 1 ? "y" : "ies") + " for " + fq.zip + " · " + p[3] + ", " + p[0] + (p[4] ? " (" + p[4] + " County)" : "") + " · within " + fq.radius + " mi";
    } else {
      fq.status = freqNum(rows.length) + " frequenc" + (rows.length === 1 ? "y" : "ies") + " for " + (fq.browseLabel || "selection");
    }
  }
  async function freqRelook() {
    if (fq.mode === "zip" && fq.zip && fq.place) await freqLookupZip(fq.zip);
  }
  function freqUseLocation() {
    const known = receiver();
    const done = async (lat, lon) => {
      fq.status = "Finding the nearest US ZIP code…"; renderFreqs();
      try {
        const parts = await Promise.all("0123456789".split("").map((n) => freqFile("zip" + n + ".json")));
        let best = null, bd = Infinity;
        for (const p of parts) for (const [z, v] of Object.entries(p.zips || {})) { const d = freqMiles(lat, lon, v[1], v[2]); if (d < bd) { bd = d; best = z; } }
        if (!best || bd > 150) { fq.status = "Your location appears outside the US ZIP database. Pick your Country and Region from the dropdowns above."; renderFreqs(); return; }
        const inp = freqPaneEl() && freqPaneEl().querySelector("[data-freq-zip]"); if (inp) inp.value = best;
        await freqLookupZip(best);
      } catch (e) { fq.status = "Could not look up your location."; renderFreqs(); }
    };
    if (known) { done(known.lat, known.lon); return; }
    if (!navigator.geolocation) { fq.status = "Location is not available in this browser. Pick a Country/Location or enter a ZIP code."; renderFreqs(); return; }
    fq.status = "Waiting for location permission…"; renderFreqs();
    navigator.geolocation.getCurrentPosition((pos) => done(pos.coords.latitude, pos.coords.longitude), () => { fq.status = "Location was not shared. Pick a Country/Location or enter a ZIP code."; renderFreqs(); }, { timeout: 15000, maximumAge: 600000 });
  }
  function freqCopy(text, btn) {
    const ok = () => { if (btn) { const old = btn.textContent; btn.textContent = "COPIED"; setTimeout(() => { btn.textContent = old; }, 1200); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, () => freqCopyFallback(text, ok));
    else freqCopyFallback(text, ok);
  }
  function freqCopyFallback(text, ok) {
    try { const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); ok(); } catch (e) { /* ignore */ }
  }
  function freqRowHtml(r, i) {
    const rightTag = r.nat ? "Nationwide" : (r.dist != null ? ((r.dist < 10 ? r.dist.toFixed(1) : Math.round(r.dist)) + " mi") : (r.loc || ""));
    const catLabel = FREQ_CAT_LABEL[r.cat] || "";
    const meta = [r.desc, r.agency && r.desc !== r.agency ? r.agency : "", r.sys].filter(Boolean).map(esc).join(" · ");
    let tg = "";
    if (r.tgs && r.tgs.length) {
      const key = String(r.sysId) + "|" + r.mhz;
      const open = fq.tgOpen.has(key);
      tg = '<button type="button" class="gsr-freq-tgbtn" data-freq-tg="' + esc(key) + '" aria-expanded="' + open + '">' + (open ? "HIDE" : "SHOW") + " " + r.tgs.length + " TALKGROUPS</button>";
      if (open) tg += '<ul class="gsr-freq-tgs">' + r.tgs.slice(0, 400).map((t) => "<li><b>" + esc(t[0]) + "</b> " + esc(t[1]) + (t[3] ? " <em>(digital)</em>" : "") + "</li>").join("") + (r.tgs.length > 400 ? "<li>… " + (r.tgs.length - 400) + " more</li>" : "") + "</ul>";
    }
    return '<div class="gsr-freq-row' + (r.trunk ? " is-trunk" : "") + '" data-freq-row="' + i + '">' +
      '<div class="gsr-freq-main"><b class="gsr-freq-mhz">' + esc(freqFmt(r.mhz)) + '</b><span class="gsr-freq-mode">' + esc(r.label) + "</span>" + (r.tone ? '<span class="gsr-freq-tone">' + esc(r.tone) + "</span>" : "") + (rightTag ? '<span class="gsr-freq-dist">' + esc(rightTag) + "</span>" : "") + "</div>" +
      '<div class="gsr-freq-desc">' + (meta || '<span class="gsr-freq-muted">No description</span>') + "</div>" +
      '<div class="gsr-freq-foot"><span class="gsr-freq-cat">' + esc(catLabel) + (r.cty ? " · " + esc(r.cty) + " County" : "") + "</span>" +
      '<button type="button" class="gsr-btn gsr-xs" data-freq-tune="' + i + '">TUNE</button>' + '<button type="button" class="gsr-btn gsr-xs" data-freq-copy="' + i + '">COPY</button>' + (root.GsaScanBank ? root.GsaScanBank.rowBtnHtml(r, i) : '') + '</div>' + tg + "</div>";
  }
  function freqSyncDropdowns(pane) {
    if (!fq.idx) return;
    const cSel = pane.querySelector("[data-freq-country]");
    const rSel = pane.querySelector("[data-freq-region]");
    const lSel = pane.querySelector("[data-freq-loc-sel]");
    const rLbl = pane.querySelector("[data-freq-region-lbl]");
    const lLbl = pane.querySelector("[data-freq-loc-lbl]");
    if (fq.countryDirty && cSel) {
      cSel.innerHTML = fq.idx.countries.map((c) => '<option value="' + esc(c[0]) + '">' + esc(c[1]) + " (" + freqNum(c[2]) + ")</option>").join("");
      cSel.value = fq.cc;
      fq.countryDirty = false;
    }
    const co = freqCountryObj(fq.cc);
    if (rLbl) rLbl.textContent = fq.cc === "US" ? "STATE" : fq.cc === "CA" ? "PROVINCE" : "REGION";
    if (lLbl) lLbl.textContent = fq.cc === "US" ? "COUNTY / LOCATION" : "CITY / LOCATION";
    if (fq.regionDirty && rSel && co) {
      const regs = co[3] || [];
      let html = "";
      if (fq.cc === "US" || fq.cc === "CA") {
        html = '<option value="">— Select ' + (fq.cc === "US" ? "State" : "Province") + " —</option>" +
          regs.map((r) => '<option value="' + esc(r[0]) + '">' + esc(r[1]) + " (" + freqNum(r[3]) + ")</option>").join("");
      } else if (regs.length === 1) {
        html = '<option value="' + esc(regs[0][0]) + '">' + esc(regs[0][1]) + " (" + freqNum(regs[0][3]) + ")</option>";
      } else {
        html = '<option value="__ALL__">All in ' + esc(co[1]) + " (" + freqNum(co[2]) + ")</option>" +
          regs.map((r) => '<option value="' + esc(r[0]) + '">' + esc(r[1]) + " (" + freqNum(r[3]) + ")</option>").join("");
      }
      rSel.innerHTML = html;
      rSel.value = fq.reg;
      fq.regionDirty = false;
    }
    if (fq.locDirty && lSel) {
      if (!fq.reg || !fq.locs.length) {
        lSel.innerHTML = '<option value="">— ' + (fq.reg ? "All Locations" : "Choose " + (fq.cc === "US" ? "State" : fq.cc === "CA" ? "Province" : "Region") + " first") + " —</option>";
        lSel.disabled = !fq.reg;
      } else {
        const ro = fq.reg === "__ALL__" ? null : freqRegionObj(fq.cc, fq.reg);
        const allLbl = ro ? ("All in " + ro[1]) : ("All in " + (co ? co[1] : ""));
        lSel.innerHTML = '<option value="">' + esc(allLbl) + "</option>" +
          fq.locs.map((o) => '<option value="' + esc(o.val) + '">' + esc(o.label) + "</option>").join("");
        lSel.value = fq.loc;
        lSel.disabled = false;
      }
      fq.locDirty = false;
    }
  }
  // GS-237: keep a dragged / moved SDR Workbench or Frequency Search popup fully on screen, so its
  // bottom (and the controls there) is never pushed below the window edge.
  function keepPopupOnScreen(el) {
    if (!el || el.hidden || !el.classList.contains("gsa-dragged") || el.classList.contains("gsa-popup-fs") || el.classList.contains("is-min")) return;
    const vh = window.innerHeight, vw = window.innerWidth;
    let r = el.getBoundingClientRect();
    if (r.height <= 0) return;
    const fitted = el.style.getPropertyPriority("height") === "important" && el._gsrFitH;
    // Measure the natural (stylesheet) height from the current top.
    if (fitted) { el.style.removeProperty("height"); el.style.removeProperty("max-height"); r = el.getBoundingClientRect(); }
    const top = Math.max(4, r.top);
    const avail = Math.floor(vh - 4 - top);
    if (r.top + r.height > vh - 4 && avail >= 220) {
      el.style.setProperty("height", avail + "px", "important");
      el.style.setProperty("max-height", avail + "px", "important");
      el._gsrFitH = true;
    } else {
      el._gsrFitH = false;
      if (r.top + r.height > vh - 4) {
        const newTop = Math.max(4, vh - 4 - r.height);
        const cur = parseFloat(el.style.top) || 0;
        el.style.setProperty("top", Math.round(cur + (newTop - r.top)) + "px", "important");
      }
    }
    const r2 = el.getBoundingClientRect();
    if (r2.left < 0 || r2.right > vw) {
      const left = Math.max(4, Math.min(r2.left, vw - r2.width - 4));
      const cur = parseFloat(el.style.left) || 0;
      el.style.setProperty("left", Math.round(cur + (left - r2.left)) + "px", "important");
    }
  }
  let fitTimer = 0;
  function schedulePopupFit() {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(() => { keepPopupOnScreen(st.wb); keepPopupOnScreen(freqPop); }, 80);
  }
  document.addEventListener("pointerup", schedulePopupFit, true);
  document.addEventListener("touchend", schedulePopupFit, true);
  window.addEventListener("resize", schedulePopupFit);

  // ---- GS-237 (Will, Dec 23 2026): FREQUENCY SEARCH is its own popup beside SDR Workbench.
  let freqPop = null;
  let freqZ = 70;
  function freqPaneEl() {
    const pop = buildFreqPopup();
    return pop ? pop.querySelector('[data-gsr-pane="freqs"]') : null;
  }
  function freqPopupOpen() { return Boolean(freqPop && !freqPop.hidden); }
  function bringFreqPopupFront() { if (freqPop) { freqZ += 1; freqPop.style.setProperty("z-index", String(freqZ), "important"); } }
  function buildFreqPopup() {
    if (freqPop) return freqPop;
    const host = document.querySelector(".stage") || document.body;
    const pop = document.createElement("section");
    pop.className = "gsr-wb gsr-freq-popup";
    pop.id = "sdr-freq-search-popup";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Frequency Search");
    pop.hidden = true;
    pop.innerHTML =
      `<header class="gsr-wb-head"><div class="gsr-wb-title"><strong>FREQUENCY SEARCH</strong><span>ZIP, country or region · TUNE sets the SDR Workbench</span></div>` +
      `<button type="button" class="gsr-wb-min" data-freq-pop="min" aria-label="Minimize Frequency Search" title="Minimize" aria-expanded="true">−</button>` +
      `<button type="button" class="pin-card-close gsr-wb-close" data-freq-pop="close" aria-label="Close Frequency Search" title="Close">×</button></header>` +
      `<div class="gsr-wb-body"><div class="gsr-pane" data-gsr-pane="freqs"></div></div>`;
    host.appendChild(pop);
    freqPop = pop;
    pop.addEventListener("click", (e) => {
      const t = e.target;
      const pb = t.closest("[data-freq-pop]");
      if (pb) { if (pb.dataset.freqPop === "min") setFreqPopupMin(!pop.classList.contains("is-min")); else closeFreqPopup(); return; }
      if (root.GsaScanBank && t.closest("[data-sb-act], [data-sb-rm], [data-sb-tune], [data-freq-scan]") && root.GsaScanBank.onClick(t)) return;
      if (t.closest('[data-gsr-pane="freqs"]')) onFreqClick(t);
    });
    pop.addEventListener("input", onWbInput);
    pop.addEventListener("change", onWbChange);
    pop.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); closeFreqPopup(); } });
    pop.addEventListener("pointerdown", () => bringFreqPopupFront(), true);
    // Clicking the minimized title bar restores it.
    pop.querySelector(".gsr-wb-head").addEventListener("click", (e) => {
      if (pop.classList.contains("is-min") && !e.target.closest("button")) setFreqPopupMin(false);
    });
    return pop;
  }
  function setFreqPopupMin(on) {
    const pop = buildFreqPopup();
    on = Boolean(on);
    if (on && pop.classList.contains("gsa-popup-fs")) {
      const fs = pop.querySelector(".gsa-fs-btn");
      if (fs) fs.click(); else if (root.GsaFullscreenPopups) root.GsaFullscreenPopups.exit();
    }
    pop.classList.toggle("is-min", on);
    if (on) { pop.style.removeProperty("height"); pop.style.removeProperty("max-height"); pop._gsrFitH = false; } else schedulePopupFit();
    const b = pop.querySelector(".gsr-wb-min");
    if (b) { b.textContent = on ? "+" : "−"; b.setAttribute("aria-expanded", on ? "false" : "true"); b.title = on ? "Restore" : "Minimize"; b.setAttribute("aria-label", (on ? "Restore" : "Minimize") + " Frequency Search"); }
    setTimeout(() => { try { window.dispatchEvent(new Event("resize")); } catch (e) { /* ignore */ } }, 60);
  }
  function syncFreqTab() {
    if (!st.wb) return;
    const b = st.wb.querySelector('[data-gsr-tab="freqs"]');
    if (!b) return;
    const open = freqPopupOpen();
    b.classList.toggle("is-open", open);
    b.setAttribute("aria-expanded", open ? "true" : "false");
    b.setAttribute("aria-haspopup", "dialog");
  }
  function placeFreqPopupDefault() {
    const pop = freqPop;
    if (!pop || pop.classList.contains("gsa-dragged") || pop.classList.contains("gsa-popup-fs")) return;
    if (root.matchMedia && root.matchMedia("(max-width: 800px)").matches) return;
    // Desktop: sit just left of SDR Workbench when there is room, otherwise at the left edge.
    const w = pop.offsetWidth || 460;
    let left = 12;
    if (st.wb && !st.wb.hidden) {
      const wr = st.wb.getBoundingClientRect();
      if (wr.left - 12 - w >= 12) left = wr.left - 12 - w;
    }
    const stage = pop.offsetParent;
    const sr = stage ? stage.getBoundingClientRect() : { left: 0 };
    pop.style.left = Math.round(left - (pop.style.position === "fixed" ? 0 : sr.left)) + "px";
    pop.style.right = "auto";
  }
  function openFreqPopup() {
    buildWorkbench();
    const pop = buildFreqPopup();
    pop.hidden = false;
    if (pop.classList.contains("is-min")) setFreqPopupMin(false);
    schedulePopupFit();
    placeFreqPopupDefault();
    bringFreqPopupFront();
    renderFreqs();
    if (root.GsaScanBank) root.GsaScanBank.render();
    syncFreqTab();
  }
  function closeFreqPopup() {
    if (!freqPop) return;
    if (freqPop.classList.contains("gsa-popup-fs")) {
      const fs = freqPop.querySelector(".gsa-fs-btn");
      if (fs) fs.click(); else if (root.GsaFullscreenPopups) root.GsaFullscreenPopups.exit();
    }
    freqPop.hidden = true;
    freqPop.classList.remove("is-min");
    syncFreqTab();
  }
  function toggleFreqPopup() {
    if (!freqPopupOpen()) { openFreqPopup(); return; }
    if (freqPop.classList.contains("is-min")) { setFreqPopupMin(false); bringFreqPopupFront(); return; }
    closeFreqPopup();
  }

  function renderFreqs() {
    if (!st.wb) return;
    const pane = freqPaneEl();
    if (!pane) return;
    if (!fq.built) {
      pane.innerHTML =
        '<div class="gsr-freq-geo">' +
        '<label><span>COUNTRY</span><select class="gsr-input" data-freq-country aria-label="Country"><option value="US">Loading countries…</option></select></label>' +
        '<label><span data-freq-region-lbl>STATE</span><select class="gsr-input" data-freq-region aria-label="State or region"><option value="">— Select State —</option></select></label>' +
        '<label><span data-freq-loc-lbl>COUNTY / LOCATION</span><select class="gsr-input" data-freq-loc-sel aria-label="County or location" disabled><option value="">— Choose State first —</option></select></label>' +
        "</div>" +
        '<div class="gsr-freq-or">OR SEARCH BY ZIP / POSTAL CODE</div>' +
        '<form class="gsr-freq-form" data-freq-form autocomplete="off">' +
        '<label class="gsr-freq-zip"><span>ZIP / POSTAL CODE</span><input class="gsr-input" data-freq-zip maxlength="10" placeholder="US ZIP (72401) or CA (M5G)" aria-label="US ZIP or Canadian postal code"></label>' +
        '<button type="submit" class="gsr-btn gsr-primary gsr-freq-find">FIND</button>' +
        '<button type="button" class="gsr-btn gsr-freq-loc" data-freq-loc>USE MY LOCATION</button></form>' +
        '<div class="gsr-freq-opts"><label class="gsr-mini" data-freq-radius-wrap>RADIUS <select class="gsr-input" data-freq-radius aria-label="Search radius">' + [10, 25, 50, 100].map((n) => '<option value="' + n + '"' + (n === fq.radius ? " selected" : "") + ">" + n + " mi</option>").join("") + "</select></label>" +
        '<label class="gsr-mini">SORT <select class="gsr-input" data-freq-sort aria-label="Sort"><option value="dist">NEAREST</option><option value="freq">FREQUENCY</option><option value="loc">LOCATION</option></select></label>' +
        '<input class="gsr-input gsr-freq-q" data-freq-q type="search" placeholder="Filter by name, airport, city, or MHz" aria-label="Filter results"></div>' +
        '<div class="gsr-chips gsr-freq-cats" data-freq-cats><button type="button" class="gsr-chip on" data-freq-cat="all">ALL</button>' + FREQ_CATS.map(([id, l]) => '<button type="button" class="gsr-chip" data-freq-cat="' + id + '">' + l + "</button>").join("") + "</div>" +
        '<p class="gsr-hint gsr-freq-status" data-freq-status></p><div data-sb-barhost></div><div class="gsr-freq-results" data-freq-results></div>' +
        '<p class="gsr-freq-credit">Sources: Uniden MasterHPDB (US public safety), FAA NASR (US aviation/ATC), ISED Canada TAFL &amp; TB-8, OurAirports (237 countries), and <a class="gsr-dec-link" href="https://www.geonames.org" target="_blank" rel="noopener">GeoNames</a> (CC BY 4.0). TUNE sets this Workbench tuner. COPY copies MHz for OnAir Decoder.</p>';
      fq.built = true;
      pane.querySelector("[data-freq-form]").addEventListener("submit", (e) => { e.preventDefault(); freqLookupZip(pane.querySelector("[data-freq-zip]").value); });
      freqLoadIndex();
    }
    freqSyncDropdowns(pane);
    const radWrap = pane.querySelector("[data-freq-radius-wrap]");
    if (radWrap) radWrap.style.opacity = fq.mode === "zip" ? "1" : "0.55";
    const stat = pane.querySelector("[data-freq-status]");
    stat.textContent = fq.status || "Pick a Country → State/Region → County/Location above, or type a US ZIP / Canadian postal code. No radio needed to browse.";
    for (const b of pane.querySelectorAll("[data-freq-cat]")) b.classList.toggle("on", b.dataset.freqCat === fq.cat);
    const res = pane.querySelector("[data-freq-results]");
    const sbh = pane.querySelector("[data-sb-barhost]");
    if (sbh && root.GsaScanBank) {
      const sbn = root.GsaScanBank.state().count;
      sbh.innerHTML = (!fq.busy && fq.rows.length) ? root.GsaScanBank.resultsBarHtml(fq.rows.length) : (sbn ? '<div class="gsr-sb-bar" data-sb-bar><button type="button" class="gsr-btn gsr-xs gsr-sb-open" data-sb-act="open">SCAN BANK (' + sbn + ")</button></div>" : "");
    }
    if (root.GsaScanBank) setTimeout(() => root.GsaScanBank.render(), 0);
    if (fq.busy) { res.innerHTML = ""; return; }
    if (!fq.rows.length) { res.innerHTML = fq.all ? '<p class="gsr-empty">No frequencies match these filters. Try ALL categories or a different location.</p>' : ""; return; }
    const list = fq.rows.slice(0, fq.shown);
    res.innerHTML = list.map((r, i) => freqRowHtml(r, i)).join("") + (fq.rows.length > fq.shown ? '<button type="button" class="gsr-btn gsr-wide" data-freq-more>SHOW MORE (' + freqNum(fq.rows.length - fq.shown) + " left)</button>" : "");
    if (fq.scrollNext) { fq.scrollNext = false; setTimeout(() => { const s2 = pane.querySelector("[data-freq-status]"); if (s2 && s2.scrollIntoView && root.matchMedia && root.matchMedia("(max-width: 800px)").matches) s2.scrollIntoView({ block: "start", behavior: "smooth" }); }, 30); }
  }
  function onFreqClick(t) {
    const loc = t.closest("[data-freq-loc]"); if (loc) { freqUseLocation(); return true; }
    const cat = t.closest("[data-freq-cat]"); if (cat) { fq.cat = cat.dataset.freqCat; fq.shown = 150; freqApply(); renderFreqs(); return true; }
    const more = t.closest("[data-freq-more]"); if (more) { fq.shown += 150; renderFreqs(); return true; }
    const tg = t.closest("[data-freq-tg]"); if (tg) { const k = tg.dataset.freqTg; if (fq.tgOpen.has(k)) fq.tgOpen.delete(k); else fq.tgOpen.add(k); renderFreqs(); return true; }
    const tn = t.closest("[data-freq-tune]");
    if (tn) {
      const r = fq.rows[Number(tn.dataset.freqTune)];
      if (r) {
        st.scan = false;
        const M = root.GsaSdrMayhem;
        if (r.trunk && M && M.openTrunked) {
          // GS-243: TUNE on a trunked row starts the built-in trunked decoder (same as TRUNK).
          M.openTrunked(trunkOptsForRow(r));
          const o = trunkOptsForRow(r);
          fq.status = "Trunked decoder on " + freqFmt(o.hz / 1e6) + " MHz" + (o.proto ? " " + o.proto : "") + (st.dev ? "" : " (connect an SDR to listen)") + " · " + (r.desc || r.agency);
        } else {
          // GS-243: TUNE on an analog row stops a running trunked decoder so analog audio comes back.
          if (M && M.trunkRunning && M.trunkRunning() && M.stopTrunked) M.stopTrunked();
          tune(Math.round(r.mhz * 1e6), { mode: r.tune });
          fq.status = "Tuned " + freqFmt(r.mhz) + " MHz " + r.tune + (st.dev ? "" : " (connect an SDR to listen)") + " · " + (r.desc || r.agency);
        }
        renderFreqs(); renderWorkbenchHead();
      }
      return true;
    }
    const cp = t.closest("[data-freq-copy]");
    if (cp) { const r = fq.rows[Number(cp.dataset.freqCopy)]; if (r) freqCopy(freqFmt(r.mhz), cp); return true; }
    return false;
  }
  function onFreqChange(t) {
    if (t.matches("[data-freq-country]")) {
      fq.cc = t.value;
      fq.zip = ""; const zi = freqPaneEl() && freqPaneEl().querySelector("[data-freq-zip]"); if (zi) zi.value = "";
      fq.loc = ""; fq.locs = []; fq.all = null; fq.rows = []; fq.place = null;
      const co = freqCountryObj(fq.cc);
      const regs = (co && co[3]) || [];
      if (fq.cc === "US" || fq.cc === "CA") {
        fq.reg = "";
      } else if (regs.length === 1) {
        fq.reg = regs[0][0];
      } else {
        fq.reg = "__ALL__";
      }
      fq.regionDirty = true; fq.locDirty = true;
      if (fq.reg) freqBrowseLoad(false);
      else { fq.status = "Choose a " + (fq.cc === "US" ? "state" : "province") + " above, or enter a " + (fq.cc === "US" ? "ZIP" : "postal") + " code."; renderFreqs(); }
      return true;
    }
    if (t.matches("[data-freq-region]")) {
      fq.reg = t.value;
      fq.zip = ""; const zi = freqPaneEl() && freqPaneEl().querySelector("[data-freq-zip]"); if (zi) zi.value = "";
      fq.loc = "";
      fq.locDirty = true;
      freqBrowseLoad(false);
      return true;
    }
    if (t.matches("[data-freq-loc-sel]")) {
      fq.loc = t.value;
      freqBrowseLoad(true);
      return true;
    }
    if (t.matches("[data-freq-radius]")) { fq.radius = Number(t.value) || 25; freqRelook(); return true; }
    if (t.matches("[data-freq-sort]")) { fq.sort = t.value; freqApply(); renderFreqs(); return true; }
    return false;
  }
  // ------------------------------------------------------------------ SHARE FEEDS tab (map feed sharing)
  function renderShareTab() {
    if (!st.wb || !st.wbOpen || st.tab !== "share") return;
    const pane = st.wb.querySelector('[data-gsr-pane="share"]');
    const sh = st.share;
    const btnLabel = sh.on ? "SHARE LIVE FEED: ON" : sh.armed ? "CONFIRM SHARE LIVE FEED" : "SHARE LIVE FEED: OFF";
    const btnCls = "gsr-btn gsr-wide gsr-share" + (sh.on ? " is-on" : sh.armed ? " gsr-warn" : "");
    const rows = SHARE_KINDS.map((k) => {
      const layer = BYKEY[k];
      const count = visibleTargets(k).filter((t) => Number.isFinite(t.lat) && Number.isFinite(t.lon)).length;
      const on = Boolean(st.layers[k]);
      return "<tr><td>" + esc(layer ? layer.name : k.toUpperCase()) + "</td><td>" + (on ? "ON" : "OFF") + "</td><td>" + count + "</td></tr>";
    }).join("");
    pane.innerHTML =
      '<div class="gsr-dec-card">' +
      '<div class="gsr-dec-head"><strong>SHARE LIVE FEEDS TO MAP</strong><span class="gsr-dec-pill' + (sh.on ? " is-live" : "") + '">' + (sh.on ? "SHARING LIVE" : "OFF") + "</span></div>" +
      '<p class="gsr-hint">' + esc(shareNote()) + "</p>" +
      '<div class="gsr-row">' +
      '<button type="button" class="' + btnCls + '" data-gsr="share-toggle" aria-pressed="' + (sh.on ? "true" : "false") + '">' + esc(btnLabel) + "</button>" +
      (!st.dev ? '<button type="button" class="gsr-btn gsr-primary" data-gsr="connect-sdr">CONNECT SDR</button>' : "") +
      "</div>" +
      '<table class="gsr-table gsr-share-tbl"><thead><tr><th>Shareable Layer</th><th>Layer</th><th>Live Pins</th></tr></thead><tbody>' + rows + "</tbody></table>" +
      '<p class="gsr-hint">Your receiver stays on this map tab so decoded aircraft (ADS-B / UAT), ships (AIS), mesh nodes, APRS, weather balloons, ACARS and HD Radio towers appear on the Cesium globe and can be shared to COMMUNITY FEED. Your location is blurred to ~25 km.</p>' +
      "</div>";
  }

  function renderLog() {
    const pane = st.wb && st.wb.querySelector('[data-gsr-pane="log"]');
    if (!pane || st.tab !== "log") return;
    const h = st.health;
    const pk = h ? h.packets : {};
    const names = [["adsb", "ADS-B"], ["uat", "UAT"], ["fisb", "FIS-B"], ["ais", "AIS"], ["aprs", "APRS"], ["sonde", "Sonde"], ["mesh", "Mesh"], ["lorawan", "LoRaWAN"], ["acars", "ACARS"], ["vdl2", "VDL2"], ["dispatch", "Dispatch"], ["meter", "Meter"], ["pager", "Pager"], ["flex", "FLEX"], ["device", "TPMS/OOK"], ["remote", "Remote"], ["weather", "Weather"], ["zwave", "Z-Wave"], ["ble", "BLE"], ["eot", "EOT"], ["lte", "LTE"], ["hd", "HD"], ["ft8", "FT8/JS8"]];
    const counts = h ? names.filter(([k]) => pk[k]).map(([k, l]) => `${l} ${pk[k]}`).join(" · ") || "none yet" : "—";
    const facts = [["Radio", st.dev ? st.dev.name + (st.dev.version ? " · " + st.dev.version : "") + (st.dev.tuner ? " · " + st.dev.tuner : "") : "Not connected"], ["Tuned", st.dev ? mhz(st.tuned) + " MHz " + st.mode : "—"], ["Band decoder", h ? String(h.band || "").toUpperCase() : "—"], ["Sample rate", h ? (h.rate / 1e6).toFixed(2) + " MS/s" : "—"], ["IQ level (RMS)", h ? h.iqRMS.toFixed(3) + (h.iqRMS > 0.7 ? " (too strong, lower gain)" : h.iqRMS < 0.02 ? " (weak, raise gain)" : "") : "—"], ["USB transfers", h ? h.transfers : "—"], ["Dropped", h ? h.dropped : "—"], ["Bias-T", st.dev && st.dev.biasT ? "ON (" + st.dev.biasVolts + ")" : "Off"], ["Decoded", counts], ["CRC failures", h ? h.crcFail : "—"]];
    const acars = st.acarsMsgs.slice(0, 40).map((x) => `<p><time>${esc(x.t)}</time> <b>${esc(x.proto || "ACARS")} ${esc(x.flight)}</b> ${esc(x.label)} ${esc(x.text)}</p>`).join("");
    pane.innerHTML = rows(facts) + `<h4 class="gsr-h">ACARS / VDL2 MESSAGES</h4><div class="gsr-log">${acars || '<p class="gsr-empty">Tune 131.550 MHz (ACARS) or 136.975 MHz (VDL2).</p>'}</div>` +
      `<h4 class="gsr-h">EVENTS</h4><div class="gsr-log">${st.log.slice(0, 120).map((l) => `<p><time>${esc(l.t)}</time> ${esc(l.text)}</p>`).join("") || '<p class="gsr-empty">Nothing yet.</p>'}</div>`;
  }
  function tableHtml(head, body) { return `<table class="gsr-table"><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table>`; }
  function renderPagers(keepFocus) {
    const pane = st.wb && st.wb.querySelector('[data-gsr-pane="pagers"]');
    if (!pane || st.tab !== "pagers") return;
    const q = String(st.pagerFilter || "").toLowerCase();
    const list = st.pagers.filter((p) => !q || (p.capcode + " " + p.text).toLowerCase().includes(q)).slice(0, 150);
    const body = list.map((p) => `<tr><td>${esc(p.t)}</td><td>${esc(mhz(p.freq))}</td><td>${esc(p.capcode)}</td><td>${esc(p.proto + " " + p.baud)}</td><td class="gsr-msg">${esc(p.text)}${p.repeats > 1 ? ` <em>×${p.repeats}</em>` : ""}</td></tr>`).join("");
    const listHtml = list.length ? tableHtml(["TIME", "MHZ", "CAPCODE", "TYPE", "MESSAGE"], body)
      : `<p class="gsr-empty">${bandOf(st.tuned) === "pager" ? "Listening for POCSAG pages on " + mhz(st.tuned) + " MHz…" : "Tune a pager frequency (152-159 MHz or 929-932 MHz) to decode POCSAG pages."}</p>`;
    if (keepFocus && pane.querySelector("[data-gsr-pagerlist]")) { pane.querySelector("[data-gsr-pagerlist]").innerHTML = listHtml; return; }
    pane.innerHTML = `<div class="gsr-row"><input type="search" class="gsr-input" data-gsr-pagerfilter placeholder="Filter capcode or text" value="${esc(st.pagerFilter || "")}" aria-label="Filter pages"><button type="button" class="gsr-btn" data-gsr="tune-pager">TUNE 929.6125</button><button type="button" class="gsr-btn" data-gsr="pagers-clear">CLEAR</button></div>` +
      `<div class="gsr-list" data-gsr-pagerlist>${listHtml}</div>` +
      `<p class="gsr-hint">POCSAG 512 / 1200 / 2400 baud, numeric and text. Pages stay on this device and are never sent anywhere. Laws on reading pager traffic vary by country; in the US, display-pager content is protected by the ECPA.</p>`;
  }
  function renderCapture() {
    const pane = st.wb && st.wb.querySelector('[data-gsr-pane="capture"]');
    if (!pane || st.tab !== "capture") return;
    const c = st.cap;
    pane.innerHTML = `<div class="gsr-row"><button type="button" class="gsr-btn ${c.on ? "gsr-warn" : "gsr-primary"}" data-gsr="${c.on ? "cap-stop" : "cap-start"}" ${st.dev ? "" : "disabled"}>${c.on ? "STOP CAPTURE" : "START CAPTURE"}</button>` +
      `<button type="button" class="gsr-btn" data-gsr="cap-save" ${c.bytes && !c.on ? "" : "disabled"}>SAVE .C8</button></div>` +
      `<dl class="nearby-facts gsr-facts"><dt>Status</dt><dd>${c.on ? "Recording" : c.bytes ? "Stopped, ready to save" : "Idle"}</dd><dt>Size</dt><dd>${(c.bytes / 1048576).toFixed(1)} MB of 256 MB</dd><dt>Length</dt><dd>${(c.secs || 0).toFixed(1)} s</dd><dt>Center</dt><dd>${st.dev ? mhz(st.center) + " MHz" : "—"}</dd><dt>Sample rate</dt><dd>${st.rate ? (st.rate / 1e6).toFixed(2) + " MS/s" : "—"}</dd></dl>` +
      `<p class="gsr-hint">Records raw IQ as signed 8-bit (.c8) in this browser's memory, then saves it to your device. Nothing is uploaded. Open it later in SDR software (for example as a HackRF capture).</p>`;
    if (root.GsaSdrExtras) root.GsaSdrExtras.renderIn("capture");
  }
  function saveCapture(m) {
    if (!m.bytes) return;
    const blob = new Blob(m.bufs, { type: "application/octet-stream" });
    const name = `globalstatus_${Math.round(m.center)}Hz_${Math.round(m.rate)}sps_${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.c8`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.download = name; a.href = url; a.style.display = "none";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    addLog(`Saved ${name} (${(m.bytes / 1048576).toFixed(1)} MB)`);
    st.cap = { on: false, bytes: 0, secs: 0 };
    renderCapture();
  }
  // ------------------------------------------------------------------ events + init
  async function biasClick() {
    if (!st.dev) return;
    if (st.dev.biasT) { await serial(() => st.dev.setBiasT(false)).catch(() => {}); st.biasArmed = false; addLog("Bias-T off"); render(); return; }
    if (!st.biasArmed) { st.biasArmed = true; render(); clearTimeout(st.biasTimer); st.biasTimer = setTimeout(() => { st.biasArmed = false; render(); }, 8000); return; }
    st.biasArmed = false;
    try { await serial(() => st.dev.setBiasT(true)); addLog(`Bias-T ON (${st.dev.biasVolts} on the antenna port)`); }
    catch (e) { setMessage(D().friendlyError(e, st.dev.kind), "error"); }
    render();
  }
  // ------------------------------------------------------------------ COMMUNITY LIVE SDR FEED (opt-in, GS-58)
  // Off on every page load. When on, every 15 s the public geo targets this radio is hearing
  // live are posted to /api/community/ingest. Everyone sees them on COMMUNITY FEED, and on
  // LIVE AIR TRAFFIC, GLOBAL MARITIME TRAFFIC, GLOBAL MESH NODES and GLOBAL AM FM TOWERS
  // when those feeds do not already have the target.
  // Never shared: pagers, tire sensors, Bluetooth, meters, radio GPS units, alerts, audio, IQ, ACARS text.
  const SHARE_EVERY = 15000;
  const SHARE_RX_GRID = 0.25; // receiver blurred to a ~25 km grid before it leaves the browser
  const SHARE_NEAR_RX_KM = 2; // ground targets this close to the receiver (your own node or station) stay private
  const SHARE_KINDS = ["adsb", "uat", "ais", "mesh", "aprs", "sonde", "acars", "hd"];
  function shareNote() {
    const sh = st.share;
    if (sh.armed) return "Tap CONFIRM to share the aircraft, ships, mesh nodes, APRS stations, weather balloons, ACARS positions and HD Radio towers your radio decodes with everyone on Global Status. Mesh messages are never sent. Nothing else is sent.";
    if (!sh.on) return SHARE_OFF_NOTE;
    if (sh.note) return sh.note;
    if (!st.dev && !st.mesh.dev) return "Sharing is on. Connect an SDR or mesh radio; nothing is sent until it hears something.";
    if (anySim() && !/^(localhost|127\.0\.0\.1)$/.test(root.location.hostname)) return "Sharing is on, but a simulated radio is never shared.";
    if (!sh.lastAt) return "Sharing is on. Waiting for live aircraft, ships, mesh nodes, APRS, balloons, ACARS or HD Radio.";
    const secs = Math.max(0, Math.round((Date.now() - sh.lastAt) / 1000));
    return `SHARING · ${sh.lastCount} target${sh.lastCount === 1 ? "" : "s"} sent ${secs} s ago · ${sh.sent} total. Shown to everyone for 2-5 min, labeled COMMUNITY SDR.`;
  }
  const MESH_SHARE_FRESH = 15 * 60e3;
  function meshOwnPos() { const o = st.mesh.dev && st.mesh.nodes.get(st.mesh.myId); return o && Number.isFinite(o.lat) ? { lat: o.lat, lon: o.lon } : null; }
  function shareRx() { return receiver() || meshOwnPos(); }
  const anySim = () => Boolean((st.dev && st.dev.sim) || (st.mesh.dev && st.mesh.sim));
  function shareItems() {
    const rx = shareRx();
    const meshOwn = meshOwnPos();
    const now = Date.now();
    const out = [];
    for (const k of SHARE_KINDS) {
      if (!isLive(k)) continue;
      for (const t of visibleTargets(k)) {
        if (!Number.isFinite(t.lat) || !Number.isFinite(t.lon)) continue;
        if (t.src === "device") { if (t.own || t.viaMqtt || !t.heardAt || now - t.heardAt > MESH_SHARE_FRESH) continue; } // heard over the air by the mesh radio recently
        else if (now - t.seen > 60000) continue;
        const air = k === "adsb" || k === "uat";
        if (!air && rx && L().distanceKm(rx, t) < SHARE_NEAR_RX_KM) continue;
        if (!air && meshOwn && L().distanceKm(meshOwn, t) < SHARE_NEAR_RX_KM) continue;
        if (k === "uat" && t.uatKind !== "aircraft") continue;
        if (k === "aprs" && t.icon === "ft8") continue; // grid squares, not positions
        if (k === "ais" && (t.cls === "AtoN" || t.cls === "Base station")) continue;
        if (k === "acars" && t.acarsKind && t.acarsKind !== "aircraft") continue;
        const it = { k, lat: +t.lat.toFixed(5), lon: +t.lon.toFixed(5) };
        if (air) Object.assign(it, { id: t.icao, call: t.callsign || "", alt: t.alt, gs: t.speed, track: t.heading, vrate: t.vrate });
        else if (k === "ais") Object.assign(it, { id: String(t.mmsi), name: t.shipName || "", sog: t.sog, cog: t.cog, type: t.shiptype });
        else if (k === "mesh") Object.assign(it, { id: t.nodeId, name: t.longName || "", short: t.shortName || "", proto: t.proto || "" });
        else if (k === "aprs") Object.assign(it, { id: t.call, sym: t.symbol || "" });
        else if (k === "sonde") Object.assign(it, { id: t.serial, alt: t.alt, type: t.type || "" });
        else if (k === "acars") Object.assign(it, { id: t.icao || t.flight || t.reg || String(t.id || "").replace(/^ac-/, ""), call: t.flight || t.reg || "", alt: t.alt, proto: t.proto || "" });
        else if (k === "hd") Object.assign(it, { id: t.call, name: t.stationName || "", freq: t.freq });
        for (const key of Object.keys(it)) if (it[key] == null || (typeof it[key] === "number" && !Number.isFinite(it[key]))) delete it[key];
        out.push(it);
        if (out.length >= 240) return out;
      }
    }
    return out;
  }
  async function shareTick() {
    const sh = st.share;
    if (!sh.on || sh.busy || !(st.dev || st.mesh.dev) || Date.now() < sh.wait) return;
    if (anySim() && !/^(localhost|127\.0\.0\.1)$/.test(root.location.hostname)) { render(); return; }
    const items = shareItems();
    if (!items.length) { render(); return; }
    const rx = shareRx();
    const body = { v: 1, items };
    if (rx) body.rx = { lat: Math.round(rx.lat / SHARE_RX_GRID) * SHARE_RX_GRID, lon: Math.round(rx.lon / SHARE_RX_GRID) * SHARE_RX_GRID };
    sh.busy = true;
    try {
      const res = await fetch("/api/community/ingest", { method: "POST", headers: { "Content-Type": "application/json", "X-GSA-Community": "1" }, body: JSON.stringify(body), credentials: "omit" });
      const out = await res.json().catch(() => ({}));
      if (res.ok) { sh.note = ""; sh.lastAt = Date.now(); sh.lastCount = out.accepted || 0; sh.sent += out.accepted || 0; }
      else if (res.status === 429) { sh.wait = Date.now() + (out.retrySec || 30) * 1000; sh.note = "Sharing paused for a moment (rate limit). It resumes on its own."; }
      else sh.note = "The site did not accept this batch. Sharing keeps trying.";
    } catch (e) { sh.note = "Can't reach Global Status right now. Sharing keeps trying."; }
    sh.busy = false;
    render();
  }
  function shareClick() {
    const sh = st.share;
    if (sh.on) { sh.on = false; sh.note = ""; clearInterval(sh.timer); sh.timer = 0; addLog("Stopped sharing the live feed"); render(); renderShareTab(); return; }
    if (!sh.armed) { sh.armed = true; render(); clearTimeout(sh.armTimer); sh.armTimer = setTimeout(() => { sh.armed = false; render(); }, 10000); return; }
    sh.armed = false; sh.on = true; sh.note = "";
    addLog("Sharing the live feed with Global Status (public geo targets only)");
    clearInterval(sh.timer);
    sh.timer = setInterval(shareTick, SHARE_EVERY);
    setTimeout(shareTick, 1500);
    render();
  }

  // ------------------------------------------------------------------ CONNECT MESH (real Meshtastic / MeshCore radio)
  // mesh-device.js loads on the first Connect Mesh click. Read-only: the radio only receives the
  // want_config handshake and a heartbeat (Meshtastic) or read commands (MeshCore).
  // While a mesh radio is connected it is the only source for LOCAL MESH NODES; SDR over-the-air
  // mesh decodes are skipped and the SDR keeps tuning the other bands.
  const MESH_NODE_TTL = 48 * 3600e3;
  const scriptCache = {};
  function loadScript(src) {
    if (scriptCache[src]) return scriptCache[src];
    scriptCache[src] = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = src; el.async = true;
      el.onload = () => resolve();
      el.onerror = () => { delete scriptCache[src]; reject(new Error("Couldn't load " + src.split("?")[0])); };
      document.head.appendChild(el);
    });
    return scriptCache[src];
  }
  function meshSupport() {
    if (st.mesh.support) return st.mesh.support;
    const nav = root.navigator || {}, secure = root.isSecureContext !== false;
    const serial = Boolean(nav.serial) && secure, ble = Boolean(nav.bluetooth) && secure;
    let reason = "";
    if (!serial && !ble) {
      const ua = String(nav.userAgent || "");
      if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1)) reason = "iPhone and iPad browsers can't connect to USB or Bluetooth mesh radios. Use Chrome or Edge on a computer, or Chrome on Android.";
      else if (/Firefox\//.test(ua)) reason = "Firefox can't connect to USB or Bluetooth mesh radios. Open Global Status in Chrome, Edge or Opera.";
      else if (/Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua)) reason = "Safari can't connect to USB or Bluetooth mesh radios. Open Global Status in Chrome, Edge or Opera.";
      else reason = secure ? "This browser can't connect to USB or Bluetooth mesh radios. Use Chrome, Edge or Opera on a computer, or Chrome on Android." : "Mesh radios need a secure page.";
    }
    return (st.mesh.support = { ok: serial || ble, serial, ble, reason });
  }
  function meshMsg(text, kind) { st.mesh.message = text || ""; st.mesh.msgKind = kind || ""; render(); }
  function meshSourceText() {
    if (st.mesh.dev) return `Mesh source: Mesh radio (${st.mesh.dev.proto})` + (st.dev ? ". The SDR keeps every other band." : "");
    if (st.mesh.connecting) return "Mesh source: connecting to your mesh radio…";
    if (st.dev) return "Mesh source: SDR (over the air). Connect a mesh radio for its full node list and messages.";
    return "Mesh source: none yet. Connect a mesh radio, or an SDR for over-the-air mesh.";
  }
  function renderMeshBar() {
    const sup = meshSupport(), m = st.mesh, live = Boolean(m.dev);
    for (const dot of document.querySelectorAll("[data-mesh-dot]")) { dot.classList.toggle("is-live", live); dot.classList.toggle("is-busy", m.connecting); }
    setText("[data-mesh-status]", m.connecting ? "CONNECTING MESH RADIO…" : live ? `${m.dev.proto} · ${m.dev.name}`.toUpperCase() : sup.ok ? "NO MESH RADIO CONNECTED" : "MESH RADIOS NOT AVAILABLE HERE");
    let sum;
    if (!sup.ok) sum = sup.reason;
    else if (live) { const onMap = visibleTargets("mesh").filter((t) => t.src === "device").length; sum = `${onMap} node${onMap === 1 ? "" : "s"} on the map · ${m.nodes.size} in the radio · ${m.messages.length} message${m.messages.length === 1 ? "" : "s"} · ${m.dev.transport === "ble" ? "Bluetooth" : m.dev.transport === "serial" ? "USB" : "Simulated"}`; }
    else sum = "Plug in or pair a Meshtastic or MeshCore radio (USB or Bluetooth), then connect.";
    setText("[data-mesh-summary]", sum);
    setText("[data-mesh-source]", meshSourceText());
    for (const b of document.querySelectorAll('[data-sdr-act="mesh-connect"]')) {
      b.disabled = !sup.ok || m.connecting;
      b.textContent = live ? "DISCONNECT MESH" : m.choosing ? "CANCEL" : "CONNECT MESH";
      b.classList.toggle("gsr-primary", !live);
    }
    for (const c of document.querySelectorAll("[data-mesh-choose]")) c.hidden = !m.choosing || live;
    for (const b of document.querySelectorAll('[data-sdr-act="mesh-usb"]')) b.disabled = !sup.serial || m.connecting;
    for (const b of document.querySelectorAll('[data-sdr-act="mesh-ble"]')) b.disabled = !sup.ble || m.connecting;
    for (const n of document.querySelectorAll("[data-mesh-msg]")) { n.hidden = !m.message; n.textContent = m.message; n.classList.toggle("is-error", m.msgKind === "error"); }
    badge("mesh", m.dev ? m.messages.length : 0);
  }
  function meshConnectClick() {
    const m = st.mesh;
    if (m.connecting) return;
    if (m.dev) { meshDisconnect(); return; }
    const sup = meshSupport();
    if (!sup.ok) { meshMsg(sup.reason, "error"); return; }
    if (sup.serial && sup.ble) { m.choosing = !m.choosing; m.message = ""; render(); if (m.choosing) loadScript("/mesh-device.js?v=" + V + "m247").catch(() => {}); return; }
    meshConnect(sup.serial ? "serial" : "ble");
  }
  async function meshConnect(kind, simOpts) {
    const m = st.mesh;
    if (m.connecting || m.dev) return;
    m.choosing = false; m.connecting = true;
    const keepMsgs = m.hadRadio && !m.dev ? m.messages : [];
    m.nodes = new Map(); m.messages = keepMsgs; m.pings = new Map(); m.channels = []; m.info = {}; m.lora = null; m.myId = ""; m.ready = false; m.otaSkipped = 0;
    m.chat = { to: "broadcast", channel: Number.isFinite(m.channel) ? m.channel : 0, text: "", sending: false };
    meshMsg(kind === "ble" ? "Pick your radio in the Bluetooth list. Meshtastic default PIN is 123456 if it asks." : kind === "serial" ? "Pick your radio's USB port in the list." : "");
    try {
      await loadScript("/mesh-device.js?v=" + V + "m247");
      const sess = await root.GsaMeshDevice.connect(kind, { event: onMeshEvent, log: addLog, closed: onMeshClosed }, simOpts);
      m.sess = sess;
      m.sim = simOpts ? simOpts.sim || true : null;
      if (kind === "sim") setTimeout(() => meshSeedSimHistory(), 180);
      m.dev = { name: plain(sess.name).slice(0, 40) || "Mesh radio", proto: sess.proto === "meshcore" ? "MeshCore" : "Meshtastic", transport: sess.transport };
      m.message = "";
      meshBecameSource();
    } catch (e) {
      const t = root.GsaMeshDevice ? root.GsaMeshDevice.friendlyError(e) : "Couldn't load the mesh radio code. Check the connection and try again.";
      m.message = /No radio was picked/.test(t) ? "" : t; m.msgKind = "error";
    }
    m.connecting = false;
    render();
  }
  function meshDisconnect() { if (st.mesh.sess) st.mesh.sess.close(""); }
  function meshBecameSource() {
    const m = st.mesh;
    // the mesh radio replaces SDR over-the-air mesh pins
    for (const [id, t] of st.targets.mesh) if (t.src !== "device") { st.targets.mesh.delete(id); if (L()) L().removeItem("mesh", id); }
    if (!st.layers.mesh) setLayer("mesh", true); else meshFeedAll();
    if (!st.layers.sitemesh) setLayer("sitemesh", true); else fetchSiteMeshPeers();
    startSiteMeshPresence();
    wireMeshBridge();
    m.hadRadio = true;
    if (offlineCount() || (st.bridge.offlineQ && st.bridge.offlineQ.size())) setTimeout(() => { flushOfflineQueue(); flushBridgeOffline(); }, 2500);
    if (root.GsaMeshChat && root.GsaMeshChat.setRadioConnected) root.GsaMeshChat.setRadioConnected(true, st.mesh.dev);
    if (st.dev && bandOf(st.tuned) === "mesh") { const next = focusLayer(); if (next) tune(next.tune, { mode: next.mode, fromLayer: true }); }
    addLog(`Mesh radio connected: ${st.mesh.dev.name} (${st.mesh.dev.proto}). Live map presence & site↔radio bridge active${st.dev ? "; the SDR keeps the other bands" : ""}.`);
    render();
  }
  function onMeshClosed(reason) {
    const m = st.mesh;
    if (!m.dev && !m.connecting) return;
    const had = Boolean(m.dev);
    const oldNodeId = m.myId || (m.info && m.info.nodeId) || "";
    stopSiteMeshPresence(oldNodeId);
    if (root.GsaMeshChat && root.GsaMeshChat.setRadioConnected) root.GsaMeshChat.setRadioConnected(false);
    m.dev = null; m.sess = null; m.sim = null;
    for (const [id, t] of st.targets.mesh) if (t.src === "device") { st.targets.mesh.delete(id); if (L()) L().removeItem("mesh", id); }
    if (L() && L().clearHopLines) L().clearHopLines("mesh");
    hideCardFor("mesh");
    for (const row of m.messages) if (row.outgoing && row.status === "sending") { row.status = "queued"; row.statusText = "Queued"; }
    if (st.bridge.txQueue.length) bridgeHoldOffline();
    if (had) {
      addLog("Mesh radio disconnected" + (reason ? ": " + reason : ""));
      m.message = reason ? "Mesh radio disconnected. " + plain(reason) : ""; m.msgKind = reason ? "error" : "";
      const f = focusLayer();
      if (st.dev && f && f.key === "mesh") tune(f.tune, { mode: f.mode, fromLayer: true }); // SDR takes mesh back over the air
    }
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
    render();
  }
  function meshNode(id, patch) {
    if (!id) return null;
    let n = st.mesh.nodes.get(id);
    if (!n) { n = { id }; st.mesh.nodes.set(id, n); if (st.mesh.nodes.size > 1500) st.mesh.nodes.delete(st.mesh.nodes.keys().next().value); }
    for (const k of Object.keys(patch)) { const v = patch[k]; if (v !== undefined && v !== null && v !== "" && !(typeof v === "number" && !Number.isFinite(v))) n[k] = typeof v === "string" ? plain(v).slice(0, k === "pubkey" || k === "pubkeyPrefix" ? 64 : 60) : v; }
    if (id === st.mesh.myId) n.own = true;
    meshHistRecord(id, n);
    meshPush(n);
    return n;
  }
  function meshPush(n) {
    if (!st.mesh.dev || !accepts("mesh") || !Number.isFinite(n.lat)) return;
    const age = n.heardAt ? Date.now() - n.heardAt : 0;
    if (age > MESH_NODE_TTL) return;
    const t = touch("mesh", n.id, { nodeId: n.id });
    for (const k of ["longName", "shortName", "hw", "role", "proto", "nodeKind", "alt", "snr", "rssi", "hops", "battery", "voltage", "chUtil", "airUtilTx", "uptime", "tempC", "rh", "pressure", "heardAt", "viaMqtt", "own", "precisionBits", "sats", "lastPort"]) if (n[k] !== undefined) t[k] = n[k];
    t.src = "device"; t.icon = "mesh"; t.nodeId = n.id;
    t.ttl = Math.max(5000, MESH_NODE_TTL - age);
    t.lat = n.lat; t.lon = n.lon; pushTrack(t, 40);
    scheduleHopDraw();
    t.name = n.longName || n.shortName || n.id;
    t.label = (n.own ? "★ " : "") + (n.shortName || n.longName || n.id);
    scheduleDraw("mesh");
  }
  let hopDrawTimer = 0;
  function scheduleHopDraw() { if (hopDrawTimer) return; hopDrawTimer = setTimeout(() => { hopDrawTimer = 0; drawHopLines(); }, 400); }
  function meshFeedAll() { if (st.mesh.dev) for (const n of st.mesh.nodes.values()) meshPush(n); }
  const secsToMs = (s) => (s && s > 1.5e9 ? Math.min(Date.now(), s * 1000) : undefined);
  function meshMessage(msg) {
    const m = st.mesh;
    const text = plain(msg.text || "").slice(0, 400);
    if (!text) return;
    m.messages.unshift(Object.assign({ at: Date.now(), t: nowTime() }, msg, { text }));
    if (m.messages.length > 300) m.messages.length = 300;
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
    render();
  }
  const chName = (i) => { const c = st.mesh.channels.find((x) => x.index === i); return c ? c.name : i ? "Channel " + i : "Primary"; };
  const nodeName = (id) => { const n = st.mesh.nodes.get(id); return n ? n.longName || n.shortName || id : id; };
  function onMeshEvent(e) {
    const m = st.mesh, now = Date.now();
    switch (e.type) {
      case "myInfo": m.myId = e.myId; m.info.nodeId = e.myId; m.info.nodedbCount = e.nodedbCount; meshNode(e.myId, { own: true, proto: "Meshtastic" }); break;
      case "metadata": Object.assign(m.info, { firmware: e.firmware, hw: e.hw, role: e.role }); break;
      case "lora": m.lora = e; break;
      case "channel": if (e.role !== "Disabled") { m.channels = m.channels.filter((c) => c.index !== e.index); m.channels.push({ index: e.index, name: plain(e.name) || (e.index === 0 ? "Primary (default)" : "Channel " + e.index), role: e.role, encrypted: e.encrypted }); m.channels.sort((a, b) => a.index - b.index); } break;
      case "node": {
        const u = e.user || {}, p = e.position || {}, d = e.metrics || {};
        meshNode(e.id, { longName: u.longName, shortName: u.shortName, hw: u.hw, role: u.role, proto: "Meshtastic", lat: p.lat, lon: p.lon, alt: p.alt, precisionBits: p.precisionBits, snr: e.snr, hops: e.hops, battery: d.battery, voltage: d.voltage, chUtil: d.chUtil, airUtilTx: d.airUtilTx, uptime: d.uptime, viaMqtt: e.viaMqtt || undefined, heardAt: e.id === m.myId ? now : secsToMs(e.lastHeard) });
        break;
      }
      case "packet": {
        if (!e.fromId || e.from === 0) break;
        const patch = { heardAt: now, snr: e.snr, rssi: e.rssi, hops: e.hops, lastPort: e.portName || (e.encrypted ? "Encrypted" : ""), proto: "Meshtastic" };
        if (e.viaMqtt) patch.viaMqtt = true;
        if (e.position && Number.isFinite(e.position.lat)) Object.assign(patch, { lat: e.position.lat, lon: e.position.lon, alt: e.position.alt, sats: e.position.sats, precisionBits: e.position.precisionBits });
        if (e.user) Object.assign(patch, { longName: e.user.longName, shortName: e.user.shortName, hw: e.user.hw, role: e.user.role });
        if (e.telemetry && e.telemetry.device) { const d = e.telemetry.device; Object.assign(patch, { battery: d.battery, voltage: d.voltage, chUtil: d.chUtil, airUtilTx: d.airUtilTx, uptime: d.uptime }); }
        if (e.telemetry && e.telemetry.env) { const v = e.telemetry.env; Object.assign(patch, { tempC: v.tempC, rh: v.rh, pressure: v.pressure }); }
        meshNode(e.fromId, patch);
        if (e.port === 1 && e.text) { meshMessage({ ch: e.broadcast ? chName(e.channel) : "DM from " + nodeName(e.fromId), dm: !e.broadcast, fromId: e.fromId, from: nodeName(e.fromId), snr: e.snr, hops: e.hops, text: e.text }); if (e.broadcast && (e.to == null || e.to === 0xffffffff)) bridgeLoraToWeb({ fromId: e.fromId, from: nodeName(e.fromId), text: e.text, pktId: e.id || e.packetId || "", dm: false }); }
        if (e.port === 5 && e.requestId) {
          meshChatResult(e.requestId, e.routing ? "failed" : "delivered", e.routing ? "No ACK \u00b7 " + (e.routingName || "Failed") : "ACK");
          meshPingRouting(e);
        }
        if (e.port === 70 && e.requestId) meshPingReply(e);
        break;
      }
      case "configComplete": m.ready = true; addLog(`Mesh radio: ${m.nodes.size} nodes, ${m.channels.length} channels loaded`); postSiteMeshPresence(); break;
      case "rebooted": addLog("Mesh radio restarted"); break;
      case "mcSelf": m.myId = e.id; Object.assign(m.info, { nodeId: e.id, name: e.name, kind: e.kind, freq: e.freqMHz ? e.freqMHz.toFixed(3) + " MHz" : "", lora: e.sf ? `SF${e.sf} · ${e.bwKHz} kHz · CR 4/${e.cr}` : "" }); meshNode(e.id, { own: true, longName: e.name, nodeKind: e.kind, proto: "MeshCore", pubkey: e.pubkey, lat: e.lat, lon: e.lon, heardAt: now }); postSiteMeshPresence(); break;
      case "mcDeviceInfo": Object.assign(m.info, { hw: e.model, firmware: e.version || (e.fwVer ? "v" + e.fwVer : "") }); break;
      case "mcContact": meshNode(e.id, { longName: e.name, nodeKind: e.kind, role: e.kind, proto: "MeshCore", pubkey: e.pubkey, lat: e.lat, lon: e.lon, hops: e.hops, heardAt: secsToMs(e.lastAdvert) || (e.push ? now : undefined) }); break;
      case "mcChannel": m.channels = m.channels.filter((c) => c.index !== e.index); if (e.name) { m.channels.push({ index: e.index, name: plain(e.name), role: e.index === 0 ? "Primary" : "Secondary" }); m.channels.sort((a, b) => a.index - b.index); } break;
      case "mcText": {
        let from = "", fromId = "", text = e.text || "";
        if (e.dm) { fromId = e.fromId; from = nodeName(fromId); }
        else { const mm = /^([^:]{1,32}):\s*([\s\S]*)$/.exec(text); if (mm) { from = mm[1]; text = mm[2]; } }
        if (fromId) meshNode(fromId, { heardAt: now, snr: e.snr, pubkeyPrefix: e.fromPrefix });
        meshMessage({ ch: e.dm ? "DM from " + (from || fromId || "node") : chName(e.channel), dm: e.dm, fromId, from: from || "Unknown", snr: e.snr, hops: e.hops, text });
        if (!e.dm && text) bridgeLoraToWeb({ fromId: fromId || ("mc-" + (from || "node")), from: from || "MeshCore", text, pktId: "", dm: false });
        break;
      }
      case "mcSent": meshChatByAck(e.ack, "sent", "Sent, waiting for delivery", e.timeoutMs); break;
      case "mcAck": meshChatByAck(e.ack, "delivered", "ACK"); break;
      case "mcStatus": meshPingMcStatus(e); break;
      case "mcError": meshChatFailPending("The radio did not accept this message"); break;
      default: break;
    }
    if (m.dev) { if (st.wbOpen && st.tab === "mesh" && e.type !== "packet") renderMeshTab(); }
  }
  function agoLong(ms) { if (!ms) return ""; const s = Math.max(0, Math.round((Date.now() - ms) / 1000)); if (s < 60) return s + " s ago"; if (s < 3600) return Math.round(s / 60) + " min ago"; if (s < 86400) return Math.round(s / 3600) + " h ago"; return Math.round(s / 86400) + " days ago"; }
  function meshCardHtml(item, t) {
    const d = st.mesh.dev;
    const src = `<span data-sdr-card="${esc(item.id)}" hidden></span><p class="gsr-src">${t.own ? "Your own mesh radio" : "From your mesh radio"}${d ? " · " + esc(d.name) + " · " + esc(d.proto) : ""}</p>`;
    return src + rows([["Node", t.nodeId], ["Long name", t.longName], ["Short name", t.shortName], ["Protocol", t.proto], ["Type", t.nodeKind && t.nodeKind !== t.role ? t.nodeKind : ""], ["Role", t.role], ["Hardware", t.hw], ["Battery", Number.isFinite(t.battery) ? (t.battery > 100 ? "external power" : t.battery + " %") : ""], ["Voltage", Number.isFinite(t.voltage) && t.voltage ? t.voltage.toFixed(2) + " V" : ""], ["Channel use", Number.isFinite(t.chUtil) ? t.chUtil.toFixed(1) + " %" : ""], ["Airtime (TX)", Number.isFinite(t.airUtilTx) ? t.airUtilTx.toFixed(1) + " %" : ""], ["Temperature", Number.isFinite(t.tempC) ? t.tempC.toFixed(1) + " °C" : ""], ["Humidity", Number.isFinite(t.rh) ? Math.round(t.rh) + " %" : ""], ["Pressure", Number.isFinite(t.pressure) ? t.pressure.toFixed(1) + " hPa" : ""], ["Altitude", Number.isFinite(t.alt) && t.alt ? t.alt + " m" : ""], ["Position", Number.isFinite(t.precisionBits) && t.precisionBits > 0 && t.precisionBits < 32 ? "approximate (shared at reduced precision)" : ""], ["Hops away", t.hops], ["SNR", Number.isFinite(t.snr) && !t.own ? t.snr + " dB" : ""], ["Signal", Number.isFinite(t.rssi) && t.rssi && !t.own ? t.rssi + " dBm" : ""], ["Last packet", t.lastPort], ["Heard via", t.viaMqtt ? "internet (MQTT), not over the air" : ""], ["Range", rangeText(t)], ["Last heard", t.own ? "now (connected)" : agoLong(t.heardAt)]]) + meshCardSparklinesHtml(t.nodeId || item.id);
  }

  // ------------------------------------------------------------------ SITE MESH RADIOS (shared map) + Two-Way Site <-> LoRa Radio Bridge
  const SITE_MESH_POLL_MS = 20000;
  const BRIDGE_SEEN_TTL = 10 * 60e3;
  const BRIDGE_TX_GAP_MS = 5000;

  function validGeo(lat, lon) {
    return typeof lat === "number" && typeof lon === "number" && Number.isFinite(lat) && Number.isFinite(lon) &&
      lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180 && !(Math.abs(lat) < 0.0001 && Math.abs(lon) < 0.0001);
  }

  function requestSiteGeo() {
    const sm = st.siteMesh;
    const geo = root.navigator && root.navigator.geolocation;
    if (!geo || sm.siteGeoWatch) return;
    const onPos = (pos) => {
      const c = pos && pos.coords;
      if (!c || !validGeo(c.latitude, c.longitude)) return;
      const had = Boolean(sm.siteGeo);
      sm.siteGeo = { lat: c.latitude, lon: c.longitude, at: Date.now() };
      if (!had && st.mesh.dev) postSiteMeshPresence();
    };
    try {
      geo.getCurrentPosition(onPos, () => {}, { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 });
      sm.siteGeoWatch = geo.watchPosition(onPos, () => {}, { enableHighAccuracy: false, maximumAge: 60000, timeout: 15000 });
    } catch (e) { /* geolocation unavailable */ }
  }

  function stopSiteGeo() {
    const sm = st.siteMesh;
    if (sm.siteGeoWatch && root.navigator && root.navigator.geolocation) {
      try { root.navigator.geolocation.clearWatch(sm.siteGeoWatch); } catch (e) { /* */ }
    }
    sm.siteGeoWatch = 0;
  }

  function ownMeshPosition() {
    const own = st.mesh.myId ? st.mesh.nodes.get(st.mesh.myId) : null;
    if (own && validGeo(own.lat, own.lon)) {
      return { lat: own.lat, lon: own.lon, locSource: "radio-gps" };
    }
    if (st.siteMesh.siteGeo && validGeo(st.siteMesh.siteGeo.lat, st.siteMesh.siteGeo.lon)) {
      return { lat: st.siteMesh.siteGeo.lat, lon: st.siteMesh.siteGeo.lon, locSource: "site-geo" };
    }
    return null;
  }

  function collectOtaNeighbors() {
    const out = [];
    const now = Date.now();
    for (const n of st.mesh.nodes.values()) {
      if (!n || n.id === st.mesh.myId || n.own) continue;
      if (n.viaMqtt) continue; // exclude MQTT-heard nodes
      if (!validGeo(n.lat, n.lon)) continue;
      if (n.heardAt && now - n.heardAt > MESH_NODE_TTL) continue;
      const item = { nodeId: n.id, shortName: n.shortName || "", longName: n.longName || "", lat: n.lat, lon: n.lon };
      if (Number.isFinite(n.snr)) item.snr = n.snr;
      if (Number.isFinite(n.rssi)) item.rssi = n.rssi;
      if (Number.isFinite(n.hops)) { item.hops = n.hops; item.hopsAway = n.hops; }
      for (const k of ["battery", "voltage", "chUtil", "airUtilTx"]) if (Number.isFinite(n[k])) item[k] = n[k];
      out.push(item);
      if (out.length >= 64) break;
    }
    return out;
  }

  async function postSiteMeshPresence(opts) {
    const sm = st.siteMesh;
    if (opts && opts.offline) {
      const nid = opts.nodeId || st.mesh.myId;
      if (!nid) return null;
      try {
        await fetch("/mesh/relay.php?action=presence", {
          method: "POST", credentials: "omit", cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nodeId: nid, offline: true }),
        });
      } catch (e) { /* ignore */ }
      return null;
    }
    if (!st.mesh.dev) return null;
    const nodeId = st.mesh.myId || (st.mesh.info && st.mesh.info.nodeId) || ("site-" + sm.gatewayId);
    const pos = ownMeshPosition();
    if (!pos) return null;
    const own = st.mesh.myId ? st.mesh.nodes.get(st.mesh.myId) : null;
    const payload = {
      nodeId,
      shortName: (own && own.shortName) || "",
      longName: (own && own.longName) || (st.mesh.info && st.mesh.info.name) || (st.mesh.dev && st.mesh.dev.name) || nodeId,
      protocol: st.mesh.dev.proto === "MeshCore" ? "meshcore" : "meshtastic",
      lat: pos.lat,
      lon: pos.lon,
      locSource: pos.locSource,
      neighbors: collectOtaNeighbors(),
    };
    if (own) {
      const tele = {};
      for (const k of ["battery", "voltage", "chUtil", "airUtilTx", "uptime"]) if (Number.isFinite(own[k])) tele[k] = own[k];
      if (Object.keys(tele).length) payload.telemetry = tele;
    }
    sm.lastLocSource = pos.locSource;
    try {
      const r = await fetch("/mesh/relay.php?action=presence", {
        method: "POST", credentials: "omit", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j && j.ok) {
        sm.lastPresenceAt = Date.now();
        if (st.layers.sitemesh) fetchSiteMeshPeers();
      }
      return j;
    } catch (e) { return null; }
  }

  function startSiteMeshPresence() {
    const sm = st.siteMesh;
    requestSiteGeo();
    if (sm.presenceTimer) clearInterval(sm.presenceTimer);
    setTimeout(() => { if (st.mesh.dev) postSiteMeshPresence(); }, 1500);
    sm.presenceTimer = setInterval(() => { if (st.mesh.dev) postSiteMeshPresence(); }, SITE_MESH_POLL_MS);
  }

  function stopSiteMeshPresence(oldNodeId) {
    const sm = st.siteMesh;
    if (sm.presenceTimer) { clearInterval(sm.presenceTimer); sm.presenceTimer = 0; }
    stopSiteGeo();
    if (oldNodeId) postSiteMeshPresence({ offline: true, nodeId: oldNodeId });
  }

  async function fetchSiteMeshPeers() {
    if (!st.layers.sitemesh) return [];
    try {
      const r = await fetch("/mesh/relay.php?action=peers", { method: "GET", credentials: "omit", cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j || !Array.isArray(j.peers)) return [];
      st.siteMesh.peers = j.peers;
      applySiteMeshPeers(j.peers);
      return j.peers;
    } catch (e) { return []; }
  }

  function applySiteMeshPeers(peers) {
    if (!st.layers.sitemesh) return;
    const keepIds = new Set();
    const peerIds = new Set();
    for (const p of peers) {
      if (!p || !p.nodeId || !validGeo(p.lat, p.lon)) continue;
      peerIds.add(p.nodeId);
      const id = "peer-" + p.nodeId;
      keepIds.add(id);
      const t = touch("sitemesh", id, { nodeId: p.nodeId });
      t.isPeer = true;
      t.own = Boolean(st.mesh.myId && p.nodeId === st.mesh.myId);
      t.nodeId = p.nodeId;
      t.shortName = p.shortName || "";
      t.longName = p.longName || "";
      t.proto = p.protocol === "meshcore" ? "MeshCore" : "Meshtastic";
      t.locSource = p.locSource === "site-geo" ? "site-geo" : "radio-gps";
      t.updatedAt = p.updatedAt ? p.updatedAt * 1000 : Date.now();
      t.neighborCount = Array.isArray(p.neighbors) ? p.neighbors.length : 0;
      const pt = p.telemetry && typeof p.telemetry === "object" ? p.telemetry : {};
      for (const k of ["battery", "voltage", "chUtil", "airUtilTx", "uptime"]) t[k] = Number.isFinite(pt[k]) ? pt[k] : undefined;
      t.lat = p.lat; t.lon = p.lon;
      t.ttl = 3 * 60e3;
      t.icon = "sitemesh";
      t.name = p.longName || p.shortName || p.nodeId;
      t.label = (t.own ? "★ " : "") + (p.shortName || p.longName || p.nodeId);
    }
    for (const p of peers) {
      if (!p || !Array.isArray(p.neighbors)) continue;
      const viaName = p.shortName || p.longName || p.nodeId;
      for (const nb of p.neighbors) {
        if (!nb || !nb.nodeId || peerIds.has(nb.nodeId) || !validGeo(nb.lat, nb.lon)) continue;
        const id = "nbr-" + nb.nodeId;
        keepIds.add(id);
        const t = touch("sitemesh", id, { nodeId: nb.nodeId });
        t.isPeer = false;
        t.nodeId = nb.nodeId;
        t.shortName = nb.shortName || "";
        t.longName = nb.longName || "";
        t.proto = p.protocol === "meshcore" ? "MeshCore" : "Meshtastic";
        t.heardVia = viaName;
        t.snr = nb.snr; t.rssi = nb.rssi; t.hops = nb.hops != null ? nb.hops : nb.hopsAway;
        for (const k of ["battery", "voltage", "chUtil", "airUtilTx"]) t[k] = Number.isFinite(nb[k]) ? nb[k] : undefined;
        t.updatedAt = p.updatedAt ? p.updatedAt * 1000 : Date.now();
        t.lat = nb.lat; t.lon = nb.lon;
        t.ttl = 3 * 60e3;
        t.icon = "sitemesh_nbr";
        t.name = nb.longName || nb.shortName || nb.nodeId;
        t.label = nb.shortName || nb.longName || nb.nodeId;
      }
    }
    for (const id of Array.from(st.targets.sitemesh.keys())) {
      if (!keepIds.has(id)) {
        st.targets.sitemesh.delete(id);
        if (L()) L().removeItem("sitemesh", id);
      }
    }
    scheduleDraw("sitemesh");
    drawHopLines();
    render();
  }

  function startSiteMeshPeers() {
    const sm = st.siteMesh;
    if (sm.peersTimer) clearInterval(sm.peersTimer);
    fetchSiteMeshPeers();
    sm.peersTimer = setInterval(fetchSiteMeshPeers, SITE_MESH_POLL_MS);
  }

  function stopSiteMeshPeers() {
    const sm = st.siteMesh;
    if (sm.peersTimer) { clearInterval(sm.peersTimer); sm.peersTimer = 0; }
    st.targets.sitemesh.clear();
    if (L()) { L().clear("sitemesh"); if (L().clearHopLines) L().clearHopLines("sitemesh"); }
  }

  function siteMeshCardHtml(item, t) {
    const src = '<span data-sdr-card="' + esc(item.id) + '" hidden></span><p class="gsr-src">' +
      (t.isPeer ? (t.own ? "Your connected site mesh radio" : "Connected site mesh radio") : ("Over-the-air neighbor heard by " + esc(t.heardVia || "site radio"))) + "</p>";
    const locLabel = t.isPeer ? (t.locSource === "site-geo" ? "Site geolocation (no radio GPS)" : "Exact radio GPS") : "Radio GPS (over the air)";
    return src + rows([
      ["Node", t.nodeId],
      ["Long name", t.longName],
      ["Short name", t.shortName],
      ["Protocol", t.proto],
      ["Position", locLabel],
      ["Heard via", t.isPeer ? "" : t.heardVia],
      ["OTA neighbors", t.isPeer && t.neighborCount ? String(t.neighborCount) : ""],
      ["Hops", Number.isFinite(t.hops) ? String(t.hops) : ""],
      ["SNR", Number.isFinite(t.snr) ? t.snr + " dB" : ""],
      ["Signal", Number.isFinite(t.rssi) && t.rssi ? t.rssi + " dBm" : ""],
      ["Battery", batteryText(t.battery)],
      ["Voltage", Number.isFinite(t.voltage) && t.voltage ? t.voltage.toFixed(2) + " V" : ""],
      ["Channel use", Number.isFinite(t.chUtil) ? t.chUtil.toFixed(1) + " %" : ""],
      ["Air util TX", Number.isFinite(t.airUtilTx) ? t.airUtilTx.toFixed(1) + " %" : ""],
      ["Last seen", agoLong(t.updatedAt)],
    ]) + meshCardSparklinesHtml(t.nodeId || item.id);
  }

  // Two-Way Site <-> LoRa Radio Bridge helpers
  function bridgePruneSeen() {
    const b = st.bridge, cutoff = Date.now() - BRIDGE_SEEN_TTL;
    for (const [k, ts] of b.seenIds) if (ts < cutoff) b.seenIds.delete(k);
    for (const [k, ts] of b.seenPkts) if (ts < cutoff) b.seenPkts.delete(k);
    for (const [k, ts] of b.seenHashes) if (ts < cutoff) b.seenHashes.delete(k);
  }
  function bridgeNorm(text) {
    return String(text || "").toLowerCase().replace(/\s+/g, " ").trim();
  }
  function bridgeHashKey(sender, text) {
    return bridgeNorm(sender) + "|" + bridgeNorm(text);
  }
  function bridgeMarkSeen({ relayId, pktId, sender, text }) {
    bridgePruneSeen();
    const now = Date.now(), b = st.bridge;
    if (relayId != null && relayId !== "") b.seenIds.set(String(relayId), now);
    if (pktId != null && pktId !== "" && String(pktId) !== "0") b.seenPkts.set(String(pktId), now);
    if (text) b.seenHashes.set(bridgeHashKey(sender || "", text), now);
  }
  function bridgeIsSeen({ relayId, pktId, sender, text }) {
    bridgePruneSeen();
    const b = st.bridge;
    if (relayId != null && relayId !== "" && b.seenIds.has(String(relayId))) return true;
    if (pktId != null && pktId !== "" && String(pktId) !== "0" && b.seenPkts.has(String(pktId))) return true;
    if (text && b.seenHashes.has(bridgeHashKey(sender || "", text))) return true;
    return false;
  }
  function bridgeCapUtf8(str, maxBytes) {
    const enc = new TextEncoder();
    if (enc.encode(str).length <= maxBytes) return str;
    let out = "";
    for (const ch of str) {
      if (enc.encode(out + ch).length > maxBytes) break;
      out += ch;
    }
    return out;
  }
  function wireMeshBridge() {
    if (st.bridge.wired) return;
    if (root.GsaMeshChat && root.GsaMeshChat.onWebMessage) {
      st.bridge.wired = true;
      root.GsaMeshChat.onWebMessage((room, msg) => { bridgeWebToLora(room, msg); });
    }
  }

  async function bridgeWebToLora(room, msg) {
    const m = st.mesh;
    if (!m.dev || !m.sess || !root.GsaMeshChat || !root.GsaMeshChat.isBridgeActive()) return;
    if (!msg || msg.source === "mesh" || !msg.text) return;
    if (bridgeIsSeen({ relayId: msg.id, sender: msg.nick, text: msg.text })) return;
    bridgeMarkSeen({ relayId: msg.id, sender: msg.nick, text: msg.text });
    try {
      const r = await fetch("/mesh/relay.php?action=claim", {
        method: "POST", credentials: "omit", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: room || "global", messageId: msg.id, gatewayId: st.siteMesh.gatewayId }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j || !j.claimed) return;
    } catch (e) { return; }

    const cap = Math.min(200, meshMax());
    const formatted = bridgeCapUtf8("[" + (msg.nick || "web") + "@web] " + msg.text, cap);
    bridgeMarkSeen({ sender: "web", text: formatted });
    st.bridge.txQueue.push({ text: formatted, nick: msg.nick || "web", relayId: msg.id });
    drainBridgeTx();
  }

  function drainBridgeTx() {
    const b = st.bridge;
    if (b.txTimer || !b.txQueue.length) return;
    if (!st.mesh.dev || !st.mesh.sess) { bridgeHoldOffline(); return; }
    const waitMs = Math.max(0, BRIDGE_TX_GAP_MS - (Date.now() - b.lastTxAt));
    const run = async () => {
      b.txTimer = 0;
      if (!b.txQueue.length || !st.mesh.dev || !st.mesh.sess) return;
      const item = b.txQueue.shift();
      b.lastTxAt = Date.now();
      try {
        const isMc = st.mesh.dev.proto === "MeshCore";
        const hopLimit = (st.mesh.lora && Number.isFinite(st.mesh.lora.hopLimit) && st.mesh.lora.hopLimit > 0) ? st.mesh.lora.hopLimit : 3;
        const res = isMc
          ? await st.mesh.sess.sendText({ dm: false, channel: 0, text: item.text })
          : await st.mesh.sess.sendText({ to: 0xffffffff, channel: 0, text: item.text, hopLimit, wantAck: false });
        if (res && res.id) bridgeMarkSeen({ pktId: res.id });
        b.txCount += 1;
        meshMessage({ ch: chName(0), dm: false, fromId: st.mesh.myId, from: "You (web bridge)", outgoing: true, status: "sent", statusText: "Bridged from site chat", text: item.text });
        addLog("Mesh bridge TX (hop " + (isMc ? "flood" : hopLimit) + "): " + item.text.slice(0, 60));
      } catch (e) {
        const why = String((e && e.message) || e || "");
        if (why === "NOT_CONNECTED" || !st.mesh.dev) {
          bridgeOfflineQueue().push(item);
          addLog("Mesh bridge TX queued until the radio reconnects: " + item.text.slice(0, 60));
        } else addLog("Mesh bridge TX failed: " + why);
      }
      if (b.txQueue.length) drainBridgeTx();
    };
    if (waitMs > 0) b.txTimer = setTimeout(run, waitMs);
    else run();
  }

  // GS-247: bridge messages held while the USB/Bluetooth radio is disconnected (max 20, 5 min).
  function bridgeOfflineQueue() {
    const b = st.bridge;
    if (!b.offlineQ) {
      if (root.GsaMeshChat && root.GsaMeshChat.createOfflineQueue) b.offlineQ = root.GsaMeshChat.createOfflineQueue({ cap: 20, ttlMs: 5 * 60e3 });
      else { const items = []; b.offlineQ = { push: (x) => { items.push(Object.assign({ queuedAt: Date.now() }, x)); while (items.length > 20) items.shift(); return { size: items.length }; }, drain: () => items.splice(0), size: () => items.length }; }
    }
    return b.offlineQ;
  }
  function bridgeHoldOffline() {
    const b = st.bridge, q = bridgeOfflineQueue();
    while (b.txQueue.length) q.push(b.txQueue.shift());
  }
  function flushBridgeOffline() {
    const b = st.bridge;
    if (!b.offlineQ || !b.offlineQ.size() || !st.mesh.dev || !st.mesh.sess) return;
    const held = b.offlineQ.drain();
    b.txQueue = held.concat(b.txQueue);
    setTimeout(drainBridgeTx, OFFLINE_GAP_MS);
  }

  async function bridgeLoraToWeb(ev) {
    const m = st.mesh;
    if (!ev || ev.dm || !ev.text) return;
    if (ev.broadcast === false) return; // GS-247: direct messages never go to public GLOBAL CHAT
    if (!m.dev || !root.GsaMeshChat || !root.GsaMeshChat.isBridgeActive()) return;
    if (ev.fromId && m.myId && ev.fromId === m.myId) return; // skip own echo
    const text = plain(ev.text);
    if (!text || /^\[[^\]]+@web\]/i.test(text)) return; // skip web-originated bridged text
    const sender = ev.from || ev.fromId || "mesh";
    if (bridgeIsSeen({ pktId: ev.pktId, sender, text })) return;
    bridgeMarkSeen({ pktId: ev.pktId, sender, text });
    const room = root.GsaMeshChat.getRoom ? root.GsaMeshChat.getRoom() : "global";
    try {
      const r = await fetch("/mesh/relay.php?action=gateway", {
        method: "POST", credentials: "omit", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          room,
          nick: sender,
          text,
          nodeId: ev.fromId || "mesh-node",
          packetId: ev.pktId ? String(ev.pktId) : "",
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j && j.ok && !j.duplicate && j.message) {
        bridgeMarkSeen({ relayId: j.message.id, sender: j.message.nick, text: j.message.text });
        st.bridge.rxCount += 1;
        if (root.GsaMeshChat.injectMessage) root.GsaMeshChat.injectMessage(j.message);
      }
    } catch (e) { /* network hiccup */ }
  }
  function meshMax() { return st.mesh.sess && st.mesh.sess.maxText ? st.mesh.sess.maxText() : 233; }
  function utf8len(t) { return new TextEncoder().encode(t || "").length; }
  function meshChatDraft() {
    if (!st.wb) return;
    const to = st.wb.querySelector("[data-mesh-chat-to]");
    const tx = st.wb.querySelector("[data-mesh-chat-text]");
    if (to) st.mesh.chat.to = to.value;
    if (tx) st.mesh.chat.text = tx.value;
    const chs = st.wb.querySelector("[data-mesh-channel]");
    if (chs) { st.mesh.chat.channel = parseInt(chs.value, 10) || 0; st.mesh.channel = st.mesh.chat.channel; }
  }
  // GS-247: "To" is either "broadcast" (all radios on the selected channel) or "dm:<nodeId>".
  // Older QA calls may still pass "ch:N", which selects that channel and broadcasts.
  function parseChatDest(value) {
    const m = st.mesh;
    let raw = String(value || "broadcast");
    if (raw.slice(0, 3) === "ch:") {
      const ch = parseInt(raw.slice(3), 10) || 0;
      m.chat.channel = ch; m.channel = ch;
      raw = "broadcast";
    }
    const chan = Number.isFinite(m.chat.channel) ? m.chat.channel : (m.channel || 0);
    if (raw === "broadcast" || raw === "all") {
      return { kind: "channel", channel: chan, to: 0xffffffff, wantAck: true, label: chName(chan) };
    }
    const id = raw.replace(/^dm:/, "");
    const n = m.nodes.get(id);
    if (m.dev && m.dev.proto === "MeshCore") {
      const hex = (n && (n.pubkey || n.pubkeyPrefix)) || "";
      if (!hex || String(hex).length < 12) throw new Error("NO_DEST");
      return { kind: "dm", to: String(hex), label: "DM \u2192 " + (nodeName(id) || id), id, wantAck: true };
    }
    const num = parseInt((id[0] === "!" ? id.slice(1) : id), 16);
    if (!Number.isFinite(num)) throw new Error("NO_DEST");
    return { kind: "dm", to: num, channel: 0, wantAck: true, label: "DM \u2192 " + (nodeName(id) || id), id };
  }
  function meshChannelList() {
    const m = st.mesh;
    if (m.channels.length) return m.channels;
    const preset = m.lora && m.lora.preset ? m.lora.preset : "";
    const out = [];
    for (let i = 0; i < 8; i += 1) out.push({ index: i, name: i === 0 ? "Primary" + (preset ? " (" + preset.replace(/\s+/g, "") + ")" : " (default)") : "Channel " + i, role: i === 0 ? "Primary" : "" });
    return out;
  }
  function meshChannelOptions() {
    return meshChannelList().map((c) => `<option value="${c.index}">Ch ${c.index} · ${esc(c.name || (c.index === 0 ? "Primary" : "Channel " + c.index))}</option>`).join("");
  }
  function meshChatOptions() {
    const m = st.mesh;
    const dms = Array.from(m.nodes.values())
      .filter((n) => !n.own && (m.dev.proto !== "MeshCore" || ((n.pubkey || n.pubkeyPrefix || "").length >= 12)))
      .sort((a, b) => String(a.longName || a.id).localeCompare(String(b.longName || b.id)))
      .map((n) => `<option value="dm:${esc(n.id)}">${esc((n.longName || n.shortName || n.id) + " · " + n.id)}</option>`).join("");
    return `<option value="broadcast">Broadcast (All)</option>` + (dms ? `<optgroup label="Direct message (DM)">${dms}</optgroup>` : "");
  }
  function meshChatMeta() {
    if (!st.wb) return;
    const max = meshMax(), n = utf8len(st.mesh.chat.text), over = n > max, empty = !String(st.mesh.chat.text || "").trim();
    const c = st.wb.querySelector("[data-mesh-chat-count]");
    if (c) c.textContent = over ? `${n} / ${max} bytes — too long for this radio` : `${n} / ${max} bytes`;
    const b = st.wb.querySelector("[data-sdr-act=mesh-send]");
    if (b) { b.disabled = !st.mesh.dev || st.mesh.chat.sending || empty || over; b.textContent = st.mesh.chat.sending ? "SENDING…" : "SEND"; }
  }
  function meshChatResult(pktId, status, text) {
    const msg = st.mesh.messages.find((x) => x.outgoing && x.pktId === pktId);
    if (!msg) return;
    if (msg.timer) clearTimeout(msg.timer);
    msg.status = status; msg.statusText = text; msg.awaitAck = false;
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
  }
  function meshChatByAck(ack, status, text, timeoutMs) {
    const msg = st.mesh.messages.find((x) => x.outgoing && ((ack && x.ackCode === ack) || (!x.ackCode && x.status === "sending")));
    if (!msg) return;
    if (ack) msg.ackCode = ack;
    if (msg.timer) clearTimeout(msg.timer);
    msg.status = status; msg.statusText = text;
    if (status === "sent") {
      const ms = Math.min(60000, Math.max(8000, timeoutMs || 8000));
      msg.timer = setTimeout(() => { if (msg.status === "sent") { msg.status = "noack"; msg.statusText = "No ACK"; msg.awaitAck = false; if (st.wbOpen && st.tab === "mesh") renderMeshTab(); } }, ms);
    }
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
  }
  function meshChatFailPending(text) {
    const msg = st.mesh.messages.find((x) => x.outgoing && (x.status === "sending" || x.status === "sent"));
    if (!msg) return;
    if (msg.timer) clearTimeout(msg.timer);
    msg.status = "failed"; msg.statusText = text;
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
  }
  // ------------------------------------------------------------ GS-247 offline reconnect queue
  const OFFLINE_CAP = 20, OFFLINE_TTL_MS = 5 * 60e3, OFFLINE_GAP_MS = 5000;
  function offlineQueue() {
    const m = st.mesh;
    if (!m.offlineQ && root.GsaMeshChat && root.GsaMeshChat.createOfflineQueue) m.offlineQ = root.GsaMeshChat.createOfflineQueue({ cap: OFFLINE_CAP, ttlMs: OFFLINE_TTL_MS });
    if (!m.offlineQ) {
      const items = [];
      m.offlineQ = { push: (x) => { items.push(Object.assign({ queuedAt: Date.now() }, x)); let d = null; while (items.length > OFFLINE_CAP) d = items.shift(); return { size: items.length, dropped: d }; }, drain: () => items.splice(0), size: () => items.length };
    }
    return m.offlineQ;
  }
  function offlineCount() { return st.mesh.offlineQ ? st.mesh.offlineQ.size() : 0; }
  function offlineNoteHtml() {
    const n = offlineCount();
    return n ? `<p class="gsr-hint gsr-mesh-queued" data-mesh-offline>Queued (${n}) — will send on reconnect</p>` : "";
  }
  function queueOfflineMessage(dest, text, row) {
    const q = offlineQueue();
    row.status = "queued"; row.statusText = "Queued"; row.awaitAck = false;
    const r = q.push({ dest, text, row });
    if (r && r.dropped && r.dropped.row) { r.dropped.row.status = "failed"; r.dropped.row.statusText = "Dropped (queue full)"; }
  }
  async function flushOfflineQueue() {
    const m = st.mesh;
    if (m.offlineFlushing || !m.dev || !m.sess || !m.offlineQ || !m.offlineQ.size()) return;
    m.offlineFlushing = true;
    const items = m.offlineQ.drain();
    try {
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        if (!st.mesh.dev || !st.mesh.sess) { for (let k = i; k < items.length; k += 1) offlineQueue().push(items[k]); break; }
        it.row.status = "sending";
        await transmitMeshRow(it.row, it.dest, it.text, true);
        if (st.wbOpen && st.tab === "mesh") renderMeshTab();
        if (i < items.length - 1) await new Promise((res) => setTimeout(res, OFFLINE_GAP_MS));
      }
    } finally { m.offlineFlushing = false; }
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
  }
  async function transmitMeshRow(row, dest, text, fromQueue) {
    const m = st.mesh;
    if (!m.dev || !m.sess) { queueOfflineMessage(dest, text, row); return false; }
    row.status = "sending"; row.statusText = "Sending\u2026";
    try {
      const hop = m.lora && m.lora.hopLimit != null ? m.lora.hopLimit : 3;
      const result = await m.sess.sendText({ to: dest.to, channel: dest.channel || 0, text, hopLimit: hop, wantAck: dest.wantAck, dm: dest.kind === "dm" });
      if (result.proto === "meshtastic") {
        row.pktId = result.id;
        row.status = "sent"; row.awaitAck = true; row.statusText = "Sent, waiting for ACK";
        if (row.timer) clearTimeout(row.timer);
        row.timer = setTimeout(() => { if (row.status === "sent" && row.awaitAck) { row.status = "noack"; row.statusText = "No ACK"; row.awaitAck = false; if (st.wbOpen && st.tab === "mesh") renderMeshTab(); } }, dest.kind === "dm" ? 30000 : 20000);
      } else {
        const ev = result.ev;
        if (!ev || ev.type === "mcError") { row.status = "failed"; row.statusText = "The radio did not accept this message"; }
        else if (ev.type === "mcSent") {
          row.ackCode = ev.ack; row.status = "sent"; row.awaitAck = true; row.statusText = "Sent, waiting for delivery";
          const ms = Math.min(60000, Math.max(8000, ev.timeoutMs || 8000));
          row.timer = setTimeout(() => { if (row.status === "sent") { row.status = "noack"; row.statusText = "No ACK"; row.awaitAck = false; if (st.wbOpen && st.tab === "mesh") renderMeshTab(); } }, ms);
        }
        else { row.status = "sent"; row.awaitAck = false; row.statusText = "Sent"; }
      }
      return true;
    } catch (e) {
      const why = String((e && e.message) || e || "");
      if (why === "NOT_CONNECTED" || !st.mesh.dev || (m.sess && m.sess.open === false)) { queueOfflineMessage(dest, text, row); return false; }
      row.status = "failed";
      row.statusText = why === "TOO_LONG" ? "Too long for this radio" : "Could not send";
      return false;
    }
  }
  async function meshSend(to, textArg) {
    const m = st.mesh;
    if (m.chat.sending) return { ok: false, reason: "busy" };
    if (!m.dev || !m.sess) {
      if (!m.hadRadio) return { ok: false, reason: "not_connected" };
      meshChatDraft();
      if (to != null) m.chat.to = to;
      if (textArg != null) m.chat.text = textArg;
      const text = String(m.chat.text || "");
      if (!text.trim()) return { ok: false, reason: "empty" };
      let dest;
      try { dest = parseChatDest(m.chat.to); } catch (e) { return { ok: false, reason: "no_dest" }; }
      const row = { outgoing: true, at: Date.now(), t: nowTime(), ch: dest.label, dm: dest.kind === "dm", toId: dest.id || "", from: "You", text: plain(text).slice(0, 400), status: "queued", statusText: "Queued" };
      m.messages.unshift(row);
      queueOfflineMessage(dest, text, row);
      m.chat.text = "";
      if (st.wbOpen && st.tab === "mesh") renderMeshTab();
      return { ok: true, status: "queued", statusText: "Queued" };
    }
    meshChatDraft();
    if (to != null) m.chat.to = to;
    if (textArg != null) m.chat.text = textArg;
    const text = String(m.chat.text || "");
    const n = utf8len(text);
    if (!text.trim()) return { ok: false, reason: "empty" };
    if (n > meshMax()) return { ok: false, reason: "too_long" };
    let dest;
    try { dest = parseChatDest(m.chat.to); }
    catch (e) { return { ok: false, reason: "no_dest" }; }
    m.chat.sending = true;
    const row = { outgoing: true, at: Date.now(), t: nowTime(), ch: dest.label, dm: dest.kind === "dm", toId: dest.id || "", from: "You", text: plain(text).slice(0, 400), status: "sending", statusText: "Sending\u2026" };
    m.messages.unshift(row);
    if (m.messages.length > 300) m.messages.length = 300;
    renderMeshTab();
    await transmitMeshRow(row, dest, text, false);
    if (row.status !== "failed") m.chat.text = "";
    m.chat.sending = false;
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
    return { ok: row.status !== "failed", status: row.status, statusText: row.statusText };
  }
  function batteryText(b) { return Number.isFinite(b) ? (b > 100 ? "external power" : b + " %") : ""; }
  function signalText(n) {
    if (!n || n.own) return "";
    const out = [];
    if (Number.isFinite(n.snr)) out.push((n.snr > 0 ? "+" : "") + n.snr + " dB");
    if (Number.isFinite(n.rssi) && n.rssi !== 0) out.push(n.rssi + " dBm");
    return out.join(" / ");
  }
  function meshBadgeHtml(x) {
    if (!x.outgoing || !x.status) return x.statusText ? " <em>" + esc(x.statusText) + "</em>" : "";
    const b = root.GsaMeshChat && root.GsaMeshChat.ackBadge ? root.GsaMeshChat.ackBadge(x) : { text: x.statusText || "", cls: "" };
    return b.text ? ` <span class="gsr-mesh-ack ${esc(b.cls)}" data-mesh-ack="${esc(b.key)}">${esc(b.text)}</span>` : "";
  }
  function meshMessagesHtml(m) {
    const msgs = m.messages.slice(0, 100).map((x) => {
      const dest = x.outgoing && x.dm && !/^DM /.test(x.ch || "") ? "DM \u2192 " + x.ch : x.ch;
      const badge = x.dm ? ` <span class="gsr-mesh-dm">DM</span>` : "";
      return `<tr class="${x.outgoing ? "is-out" : ""}${x.dm ? " is-dm" : ""}"><td>${esc(x.t)}</td><td>${esc(dest)}${badge}</td><td>${esc(x.outgoing ? "You" : (x.from || x.fromId || ""))}</td><td class="gsr-msg">${esc(x.text)}${meshBadgeHtml(x)}</td></tr>`;
    }).join("");
    return `<h4 class="gsr-h">MESSAGES <em>${m.messages.length}</em></h4>` + (msgs ? `<div class="gsr-list" data-mesh-msglist>${tableHtml(["TIME", "TO / CHANNEL", "FROM", "MESSAGE"], msgs)}</div>` : `<p class="gsr-empty">No messages since connecting. New channel and direct messages your radio receives appear here. Messages you send show up with a delivery status.</p>`);
  }


  // ------------------------------------------------------------ GS-247 hop lines, ping / range test
  function hopName(n, fallback) { return (n && (n.shortName || n.longName)) || fallback || (n && n.id) || "?"; }
  function localHopLinks() {
    const m = st.mesh, out = [];
    if (!m.dev) return out;
    const own = m.myId ? m.nodes.get(m.myId) : null;
    const pos = ownMeshPosition();
    if (!pos) return out;
    const aName = hopName(own, (m.info && (m.info.name || m.info.nodeId)) || "My radio");
    const now = Date.now();
    for (const n of m.nodes.values()) {
      if (!n || n.own || n.id === m.myId || n.viaMqtt || !validGeo(n.lat, n.lon)) continue;
      if (n.heardAt && now - n.heardAt > MESH_NODE_TTL) continue;
      const ln = { id: "lhop-" + n.id, aName, bName: hopName(n, n.id), aLat: pos.lat, aLon: pos.lon, bLat: n.lat, bLon: n.lon, hops: n.hops };
      if (Number.isFinite(n.snr)) ln.snr = n.snr;
      if (Number.isFinite(n.rssi) && n.rssi) ln.rssi = n.rssi;
      out.push(ln);
    }
    return out;
  }
  function drawHopLines() {
    const Lr = L();
    if (!Lr || !Lr.setHopLines) return;
    const on = st.mesh.hopLines !== false;
    if (Lr.setHopLinesVisible) Lr.setHopLinesVisible(on);
    if (!on) return;
    if (st.layers.sitemesh) {
      const links = root.GsaMeshChat && root.GsaMeshChat.hopLinksFromPeers ? root.GsaMeshChat.hopLinksFromPeers(st.siteMesh.peers) : [];
      Lr.setHopLines("sitemesh", links);
    } else if (Lr.clearHopLines) Lr.clearHopLines("sitemesh");
    if (st.layers.mesh && st.mesh.dev) Lr.setHopLines("mesh", localHopLinks());
    else if (Lr.clearHopLines) Lr.clearHopLines("mesh");
  }
  function setHopLinesOn(on) {
    st.mesh.hopLines = Boolean(on);
    try { localStorage.setItem("gs-mesh-hop-lines", on ? "1" : "0"); } catch (e) { /* ignore */ }
    drawHopLines();
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
  }
  try { if (localStorage.getItem("gs-mesh-hop-lines") === "0") st.mesh.hopLines = false; } catch (e) { /* ignore */ }

  function hopDistText(a, b) {
    if (!L() || !validGeo(a.lat, a.lon) || !validGeo(b.lat, b.lon)) return "";
    const km = L().distanceKm(a, b);
    return km < 10 ? km.toFixed(1) + " km" : Math.round(km) + " km";
  }
  function pingRecord(id) {
    let p = st.mesh.pings.get(id);
    if (!p) { p = { id, text: "" }; st.mesh.pings.set(id, p); }
    return p;
  }
  function pingRefresh() { if (st.wbOpen && st.tab === "mesh") renderMeshTab(); }
  async function meshPing(id) {
    const m = st.mesh;
    if (!id) return null;
    const p = pingRecord(id);
    if (!m.dev || !m.sess) { p.text = "Connect a mesh radio to ping"; pingRefresh(); return p; }
    if (p.pending) return p;
    const n = m.nodes.get(id) || {};
    const name = n.longName || n.shortName || id;
    p.pending = true; p.text = "Pinging " + name + "\u2026"; p.sentAt = Date.now(); p.name = name;
    pingRefresh();
    try {
      if (m.dev.proto === "MeshCore") {
        const key = n.pubkey || "";
        if (String(key).length < 64) throw new Error("NO_DEST");
        p.prefix = String(key).slice(0, 12);
        await m.sess.sendStatusReq(key);
        p.sentAt = Date.now();
      } else {
        const num = parseInt(id[0] === "!" ? id.slice(1) : id, 16);
        if (!Number.isFinite(num)) throw new Error("NO_DEST");
        const hop = m.lora && m.lora.hopLimit != null ? m.lora.hopLimit : 3;
        const res = await m.sess.sendTrace({ to: num, hopLimit: hop });
        p.pktId = res.id; p.sentAt = Date.now();
      }
      clearTimeout(p.timer);
      p.timer = setTimeout(() => { if (p.pending) { p.pending = false; p.text = "No reply from " + name + " (timed out after 30 s)"; pingRefresh(); pingAllNext(); } }, 30000);
    } catch (e) {
      p.pending = false;
      const why = String((e && e.message) || e || "");
      p.text = why === "NOT_CONNECTED" ? "Mesh radio disconnected" : why === "NO_DEST" ? "No address for " + name : "Ping failed";
      pingRefresh();
    }
    return p;
  }
  function pingFinish(p, parts) {
    p.pending = false;
    clearTimeout(p.timer);
    p.text = parts.filter(Boolean).join(" \u00b7 ");
    p.at = Date.now();
    pingRefresh();
    pingAllNext();
  }
  function meshPingReply(e) {
    const m = st.mesh;
    let p = null;
    for (const x of m.pings.values()) if (x.pending && x.pktId === e.requestId) { p = x; break; }
    if (!p) return;
    const ms = Math.max(0, Date.now() - p.sentAt);
    const tr = e.trace || {};
    const back = Array.isArray(tr.routeBack) ? tr.routeBack.length : 0;
    const towards = Array.isArray(tr.route) ? tr.route.length : 0;
    const hops = Math.max(back, towards) + 1;
    let snr = null;
    const sb = (tr.snrBack || []).filter((x) => typeof x === "number");
    if (sb.length) snr = sb[sb.length - 1];
    else if (Number.isFinite(e.snr)) snr = e.snr;
    const n = m.nodes.get(p.id);
    if (n && Number.isFinite(e.rssi) && e.rssi) n.rssi = e.rssi;
    const own = ownMeshPosition();
    const dist = n && own ? hopDistText(own, n) : "";
    pingFinish(p, ["Pong from " + p.name, ms + " ms", snr != null ? "SNR " + (snr > 0 ? "+" : "") + snr + " dB" : "", Number.isFinite(e.rssi) && e.rssi ? "RSSI " + e.rssi + " dBm" : "", hops + (hops === 1 ? " hop" : " hops"), dist]);
  }
  function meshPingRouting(e) {
    if (!e.routing) return; // ACK from the mesh itself is not the traceroute reply
    for (const p of st.mesh.pings.values()) if (p.pending && p.pktId === e.requestId) { pingFinish(p, ["No reply from " + p.name, e.routingName || "Failed"]); }
  }
  function meshPingMcStatus(e) {
    const m = st.mesh;
    let p = null;
    for (const x of m.pings.values()) if (x.pending && x.prefix && e.fromPrefix && (x.prefix.slice(0, 8) === e.fromPrefix.slice(0, 8))) { p = x; break; }
    if (!p) return;
    const ms = Math.max(0, Date.now() - p.sentAt);
    const n = m.nodes.get(p.id);
    if (n) { if (Number.isFinite(e.voltage)) n.voltage = e.voltage; if (Number.isFinite(e.rssi)) n.rssi = e.rssi; if (n) meshPush(n); }
    const own = ownMeshPosition();
    const dist = n && own ? hopDistText(own, n) : "";
    const hops = n && Number.isFinite(n.hops) ? n.hops + 1 : null;
    pingFinish(p, ["Pong from " + p.name, ms + " ms", Number.isFinite(e.rssi) ? "RSSI " + e.rssi + " dBm" : "", hops ? hops + (hops === 1 ? " hop" : " hops") : "", Number.isFinite(e.voltage) ? e.voltage.toFixed(2) + " V" : "", dist]);
  }
  async function meshPingAll() {
    const m = st.mesh;
    if (!m.dev) { m.pingAll = "Connect a mesh radio to ping"; pingRefresh(); return; }
    const ids = Array.from(m.nodes.values()).filter((n) => !n.own && n.id !== m.myId && (m.dev.proto !== "MeshCore" || String(n.pubkey || "").length >= 64))
      .sort((a, b) => (b.heardAt || 0) - (a.heardAt || 0)).slice(0, 5).map((n) => n.id);
    if (!ids.length) { m.pingAll = "No nodes heard yet"; pingRefresh(); return; }
    m.pingQueue = ids;
    m.pingAll = "Pinging " + ids.length + (ids.length === 1 ? " node\u2026" : " nodes\u2026");
    pingRefresh();
    pingAllNext(true);
  }
  function pingAllNext(first) {
    const m = st.mesh;
    if (!m.pingQueue) return;
    if (!first && m.pingBusy) m.pingBusy = false;
    if (m.pingBusy) return;
    const id = m.pingQueue.shift();
    if (!id) { m.pingQueue = null; m.pingAll = "Range test finished"; pingRefresh(); setTimeout(() => { if (m.pingAll === "Range test finished") { m.pingAll = ""; pingRefresh(); } }, 8000); return; }
    m.pingBusy = true;
    meshPing(id).then(() => { const p = m.pings.get(id); if (p && !p.pending) { m.pingBusy = false; setTimeout(() => pingAllNext(true), 1500); } });
  }
  function meshDmPick(id) {
    if (!id) return;
    meshChatDraft();
    st.mesh.chat.to = "dm:" + id;
    const toSel = st.wb && st.wb.querySelector("[data-mesh-chat-to]");
    if (toSel && [...toSel.options].some((o) => o.value === st.mesh.chat.to)) toSel.value = st.mesh.chat.to;
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
    const sel = st.wb && st.wb.querySelector("[data-mesh-chat-text]");
    if (sel && sel.focus) sel.focus();
  }
  function hopLineCardHtml(item) {
    const q = { strong: "strong", medium: "medium", weak: "weak", unknown: "unknown (no SNR / RSSI reported)" }[item.quality] || "";
    return `<span data-sdr-card="${esc(item.id)}" hidden></span><p class="gsr-src">Mesh hop / signal line \u00b7 ${esc(item.sdrKind === "sitemesh" ? "SITE MESH RADIOS" : "LOCAL MESH NODES")}</p>` + rows([
      ["Link", (item.aName || "?") + " \u2194 " + (item.bName || "?")],
      ["SNR", Number.isFinite(item.snr) ? (item.snr > 0 ? "+" : "") + item.snr + " dB" : ""],
      ["RSSI", Number.isFinite(item.rssi) && item.rssi ? item.rssi + " dBm" : ""],
      ["Hops", Number.isFinite(item.hops) ? String(item.hops) : ""],
      ["Distance", Number.isFinite(item.distanceKm) ? (item.distanceKm < 10 ? item.distanceKm.toFixed(1) : Math.round(item.distanceKm)) + " km" : ""],
      ["Link quality", q],
    ]);
  }

  function renderMeshTab() {
    const pane = st.wb && st.wb.querySelector('[data-gsr-pane="mesh"]');
    if (!pane || st.tab !== "mesh") return;
    const m = st.mesh, d = m.dev, sup = meshSupport();
    const btn = `<button type="button" class="gsr-btn ${d ? "" : "gsr-primary"}" data-sdr-act="mesh-connect" ${!sup.ok || m.connecting ? "disabled" : ""}>${d ? "DISCONNECT MESH" : m.connecting ? "CONNECTING…" : "CONNECT MESH"}</button>`;
    let html = `<div class="gsr-row">${btn}</div><p class="gsr-hint gsr-mesh-src">${esc(meshSourceText())}</p>`;
    if (!sup.ok) html += `<p class="gsr-empty">${esc(sup.reason)}</p>`;
    if (m.message) html += `<p class="gsr-hint">${esc(m.message)}</p>`;
    if (!d) {
      html += `<p class="gsr-empty">${st.dev ? "Mesh nodes are coming from your SDR over the air (LOCAL MESH NODES). Chat is only available when a mesh radio is connected. Connect a Meshtastic or MeshCore radio to read its node list, channels and messages, and to send a text." : "Connect a Meshtastic or MeshCore radio by USB cable or Bluetooth to see its nodes on the map, read its messages, and send a text on a channel or as a direct message."}</p>`;
      html += `<p class="gsr-hint">Works in Chrome, Edge and Opera on a computer (USB or Bluetooth) and Chrome on Android (Bluetooth). Safari, Firefox and iPhone / iPad browsers can't connect to radios.</p>`;
      html += '<div class="gsr-row gsr-mesh-tools"><label class="gsr-check"><input type="checkbox" data-mesh-mqtt-feed ' + (st.mqtt.on ? "checked" : "") + '> Include Public MQTT Mesh Feed' + (st.mqtt.on ? ' <em class="gsr-mqtt-cnt">(' + (st.mqtt.loading ? "loading…" : st.mqtt.nodes.length) + ')</em>' : "") + '</label></div>';
      if (st.mqtt.error) html += '<p class="gsr-hint">' + esc(st.mqtt.error) + '</p>';
      html += offlineNoteHtml();
      if (m.messages.length) html += meshMessagesHtml(m);
      pane.innerHTML = html;
      return;
    }
    const lora = m.lora ? [["Region", m.lora.region], ["Preset", m.lora.preset], ["Hop limit", m.lora.hopLimit]] : [["Frequency", m.info.freq], ["LoRa", m.info.lora]];
    html += `<h4 class="gsr-h">RADIO</h4>` + rows([["Radio", d.name], ["Protocol", d.proto], ["Connection", d.transport === "ble" ? "Bluetooth" : d.transport === "serial" ? "USB cable" : "Simulated"], ["Node", m.info.nodeId], ["Name", m.info.name || (m.nodes.get(m.myId) || {}).longName], ["Hardware", m.info.hw], ["Firmware", m.info.firmware], ["Role", m.info.role || m.info.kind]].concat(lora, [["Nodes in radio", m.nodes.size], ["SDR mesh decodes skipped", st.dev ? m.otaSkipped : ""]]));
    const ch = m.channels.map((c) => `<tr><td>${esc(c.index)}</td><td>${esc(c.name)}</td><td>${esc(c.role || "")}</td></tr>`).join("");
    html += `<h4 class="gsr-h">CHANNELS</h4>` + (ch ? `<div class="gsr-list">${tableHtml(["#", "NAME", "ROLE"], ch)}</div>` : `<p class="gsr-empty">Reading channels…</p>`);
    const active = document.activeElement;
    const keep = active && active.closest && active.closest("[data-mesh-chat]");
    const caret = keep && "selectionStart" in active ? { start: active.selectionStart, end: active.selectionEnd, which: active.hasAttribute("data-mesh-chat-text") ? "text" : "to" } : null;
    meshChatDraft();
    if (!m.channels.length && m.chat.to === "ch:0") { /* default stays primary */ }
    html += `<h4 class="gsr-h">SEND A MESSAGE</h4><div class="gsr-chat" data-mesh-chat>` +
      `<div class="gsr-row gsr-mesh-dest"><label class="gsr-chat-to">Channel<select class="gsr-input" data-mesh-channel aria-label="LoRa channel for outgoing messages">${meshChannelOptions()}</select></label>` +
      `<label class="gsr-chat-to">To<select class="gsr-input" data-mesh-chat-to aria-label="Broadcast to all or direct message one node">${meshChatOptions()}</select></label></div>` +
      `<textarea class="gsr-input gsr-chat-text" data-mesh-chat-text rows="3" spellcheck="false" aria-label="Message text" placeholder="Type a message, then tap SEND."></textarea>` +
      `<div class="gsr-row"><span class="gsr-hint" data-mesh-chat-count></span><button type="button" class="gsr-btn gsr-primary" data-sdr-act="mesh-send">SEND</button></div>` +
      `<p class="gsr-hint">Messages go out through your mesh radio only when you tap SEND. They stay on this device and are never shared. Nothing is sent automatically, and radio settings are never changed.</p></div>`;
    html += offlineNoteHtml();
    html += meshMessagesHtml(m);
    const list = Array.from(m.nodes.values()).sort((a, b) => (b.own ? 1 : 0) - (a.own ? 1 : 0) || (b.heardAt || 0) - (a.heardAt || 0)).slice(0, 150);
    const nb = list.map((n) => {
      const canDm = !n.own && (m.dev.proto !== "MeshCore" || ((n.pubkey || n.pubkeyPrefix || "").length >= 12));
      const ping = m.pings.get(n.id);
      const acts = n.own ? "" : (canDm ? `<button type="button" class="gsr-btn gsr-mini" data-sdr-act="mesh-dm" data-node="${esc(n.id)}" title="Direct message this node">DM</button>` : "") +
        ` <button type="button" class="gsr-btn gsr-mini" data-sdr-act="mesh-ping" data-node="${esc(n.id)}" title="Ping / range test this node">PING</button>`;
      return `<tr data-mesh-node="${esc(n.id)}"><td>${esc((n.own ? "★ " : "") + (n.longName || n.shortName || n.id))}<br><small>${esc(n.id)}</small></td><td class="gsr-spark-cell"><div>${esc(batteryText(n.battery))}</div>${meshInlineSparkHtml(n.id, "battery")}</td><td>${esc(Number.isFinite(n.voltage) && n.voltage ? n.voltage.toFixed(2) + " V" : "")}</td><td>${esc(Number.isFinite(n.chUtil) ? n.chUtil.toFixed(1) + "%" : "")}</td><td>${esc(Number.isFinite(n.airUtilTx) ? n.airUtilTx.toFixed(1) + "%" : "")}</td><td class="gsr-spark-cell"><div>${esc(signalText(n))}</div>${meshInlineSparkHtml(n.id, "snr")}</td><td>${esc(n.hops != null ? n.hops : "")}</td><td>${esc(n.own ? "now" : agoLong(n.heardAt))}</td><td class="gsr-mesh-acts">${acts}${ping && ping.text ? `<br><small class="gsr-mesh-ping" data-mesh-ping-result="${esc(n.id)}">${esc(ping.text)}</small>` : ""}</td></tr>`;
    }).join("");
    html += `<div class="gsr-row gsr-mesh-tools"><label class="gsr-check"><input type="checkbox" data-mesh-hop-lines ${m.hopLines !== false ? "checked" : ""}> Show hop lines</label><label class="gsr-check"><input type="checkbox" data-mesh-mqtt-feed ${st.mqtt.on ? "checked" : ""}> Include Public MQTT Mesh Feed${st.mqtt.on ? " <em class=\"gsr-mqtt-cnt\">(" + (st.mqtt.loading ? "loading…" : st.mqtt.nodes.length) + ")</em>" : ""}</label><button type="button" class="gsr-btn gsr-mini" data-sdr-act="mesh-ping-all">PING MESH</button>${m.pingAll ? `<span class="gsr-hint" data-mesh-ping-all>${esc(m.pingAll)}</span>` : ""}</div>`;
    html += `<h4 class="gsr-h">NODES <em>${m.nodes.size}</em></h4><div class="gsr-list gsr-mesh-nodes">${tableHtml(["NAME", "BATTERY", "VOLTAGE", "CH UTIL", "AIR UTIL TX", "SNR / RSSI", "HOPS", "HEARD", "ACTIONS"], nb)}</div>`;
    html += `<p class="gsr-hint">Settings, position and reboot are never written to the radio. With SHARE LIVE FEED on, only node positions heard over the air in the last 15 minutes are shared (never message text, never your own node or anything within 2 km of it).</p>`;
    const top = pane.scrollTop;
    pane.innerHTML = html;
    pane.scrollTop = top;
    const to = pane.querySelector("[data-mesh-chat-to]");
    const tx = pane.querySelector("[data-mesh-chat-text]");
    if (to) {
      if (String(m.chat.to || "").slice(0, 3) === "ch:") { m.chat.channel = parseInt(String(m.chat.to).slice(3), 10) || 0; m.chat.to = "broadcast"; }
      const ok = [...to.options].some((o) => o.value === m.chat.to); to.value = ok ? m.chat.to : "broadcast"; m.chat.to = to.value;
    }
    const chSel = pane.querySelector("[data-mesh-channel]");
    if (chSel) { const want = String(Number.isFinite(m.chat.channel) ? m.chat.channel : 0); if ([...chSel.options].some((o) => o.value === want)) chSel.value = want; }
    if (tx) tx.value = m.chat.text || "";
    meshChatMeta();
    if (caret) {
      const el = caret.which === "text" ? tx : to;
      if (el && el.focus) { el.focus(); if ("selectionStart" in el) { el.selectionStart = caret.start; el.selectionEnd = caret.end; } }
    }
  }


  // ------------------------------------------------------------------ GS-249: Remote SDR (rtl_tcp / WS), Public MQTT Mesh Feed, Telemetry Sparklines
  const MQTT_KEY = "gs-mesh-mqtt-on";
  const MQTT_POLL_MS = 120000;
  const HIST_KEY = "gs-mesh-telemetry-hist-v1";
  const HIST_MAX_PTS = 48;
  const HIST_MAX_NODES = 80;
  const meshHist = new Map();

  function meshHistLoad() {
    try {
      const raw = localStorage.getItem(HIST_KEY);
      if (!raw) return;
      const obj = JSON.parse(raw);
      if (!obj || typeof obj !== "object") return;
      for (const k of Object.keys(obj)) {
        if (Array.isArray(obj[k])) meshHist.set(k, obj[k].slice(-HIST_MAX_PTS));
      }
    } catch (e) {}
  }
  let histSaveTimer = 0;
  function meshHistSave() {
    if (histSaveTimer) return;
    histSaveTimer = setTimeout(() => {
      histSaveTimer = 0;
      try {
        const out = {};
        const entries = Array.from(meshHist.entries()).slice(-HIST_MAX_NODES);
        for (const [k, v] of entries) out[k] = v.slice(-HIST_MAX_PTS);
        localStorage.setItem(HIST_KEY, JSON.stringify(out));
      } catch (e) {}
    }, 600);
  }
  meshHistLoad();

  function meshHistRecord(nodeId, sample, tsOverride) {
    if (!nodeId || !sample) return;
    const bat = Number.isFinite(sample.battery) && sample.battery >= 0 && sample.battery <= 101 ? Math.min(100, sample.battery) : null;
    const snr = Number.isFinite(sample.snr) ? Number(sample.snr.toFixed(1)) : null;
    const rssi = Number.isFinite(sample.rssi) && sample.rssi !== 0 ? Math.round(sample.rssi) : null;
    const volt = Number.isFinite(sample.voltage) && sample.voltage > 0 ? Number(sample.voltage.toFixed(2)) : null;
    const chUtil = Number.isFinite(sample.chUtil) ? Number(sample.chUtil.toFixed(1)) : null;
    const airUtilTx = Number.isFinite(sample.airUtilTx) ? Number(sample.airUtilTx.toFixed(2)) : null;
    if (bat === null && snr === null && rssi === null && volt === null && chUtil === null && airUtilTx === null) return;
    const t = tsOverride || Date.now();
    let arr = meshHist.get(nodeId);
    if (!arr) { arr = []; meshHist.set(nodeId, arr); }
    const last = arr.length ? arr[arr.length - 1] : null;
    if (last && Math.abs(t - last.t) < 5000 && last.battery === bat && last.snr === snr && last.rssi === rssi && last.voltage === volt) return;
    arr.push({ t, battery: bat, voltage: volt, snr, rssi, chUtil, airUtilTx });
    if (arr.length > HIST_MAX_PTS) arr.splice(0, arr.length - HIST_MAX_PTS);
    meshHistSave();
  }

  function meshSeedSimHistory() {
    if (!st.mesh.sim || !st.mesh.nodes.size) return;
    const now = Date.now();
    let idx = 0;
    for (const [id, n] of st.mesh.nodes) {
      const existing = meshHist.get(id);
      if (existing && existing.length >= 6) { idx += 1; continue; }
      const baseBat = Number.isFinite(n.battery) ? Math.min(100, n.battery) : (78 - (idx % 4) * 9);
      const baseSnr = Number.isFinite(n.snr) ? n.snr : (6.5 - (idx % 5) * 2.1);
      const baseVolt = Number.isFinite(n.voltage) && n.voltage > 0 ? n.voltage : Number((3.65 + (baseBat / 100) * 0.52).toFixed(2));
      const pts = [];
      for (let i = 9; i >= 0; i -= 1) {
        const wave = Math.sin((i + idx) * 0.9);
        const bat = Math.max(5, Math.min(100, Math.round(baseBat + i * 0.6 + wave * 1.5)));
        const snr = Number((baseSnr + wave * 1.8 - (i % 3 === 0 ? 0.6 : 0)).toFixed(1));
        const rssi = Math.round(-98 + snr * 1.8);
        pts.push({ t: now - i * 15 * 60e3, battery: bat, voltage: Number((baseVolt + i * 0.01).toFixed(2)), snr, rssi, chUtil: Number.isFinite(n.chUtil) ? n.chUtil : 4.2, airUtilTx: Number.isFinite(n.airUtilTx) ? n.airUtilTx : 1.1 });
      }
      meshHist.set(id, pts);
      idx += 1;
    }
    meshHistSave();
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
  }

  function meshSparklineSvg(values, opts) {
    const clean = (values || []).filter((v) => typeof v === "number" && Number.isFinite(v));
    if (clean.length < 2) return null;
    const o = opts || {};
    const w = o.width || 96, h = o.height || 24, pad = 2.5;
    const min = Math.min(...clean), max = Math.max(...clean);
    const cur = clean[clean.length - 1];
    const span = max - min;
    const lo = span < 0.01 ? min - 1 : min;
    const hi = span < 0.01 ? max + 1 : max;
    const pts = clean.map((v, i) => {
      const x = pad + (i / (clean.length - 1)) * (w - pad * 2);
      const y = pad + (1 - (v - lo) / (hi - lo)) * (h - pad * 2);
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });
    const poly = pts.map((pt) => pt[0] + "," + pt[1]).join(" ");
    const area = pts[0][0] + "," + (h - pad) + " " + poly + " " + pts[pts.length - 1][0] + "," + (h - pad);
    const last = pts[pts.length - 1];
    let stroke = o.color || "#38bdf8";
    if (o.kind === "battery") stroke = cur >= 50 ? "#22c55e" : cur >= 20 ? "#f59e0b" : "#ef4444";
    else if (o.kind === "snr") stroke = cur >= 5 ? "#22c55e" : cur >= -5 ? "#38bdf8" : "#f59e0b";
    const fmt = (v) => o.kind === "battery" ? Math.round(v) + "%" : (v > 0 ? "+" : "") + v.toFixed(1) + " dB";
    const svg = '<svg class="gsr-spark" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + esc((o.label || "History") + ": min " + fmt(min) + ", max " + fmt(max) + ", current " + fmt(cur)) + '">' +
      '<polygon points="' + area + '" fill="' + stroke + '" fill-opacity="0.16" />' +
      '<polyline points="' + poly + '" fill="none" stroke="' + stroke + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />' +
      '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="2.2" fill="' + stroke + '" /></svg>';
    return { svg, min, max, cur, count: clean.length, minText: fmt(min), maxText: fmt(max), curText: fmt(cur) };
  }

  function meshInlineSparkHtml(nodeId, field) {
    const arr = meshHist.get(nodeId) || [];
    const vals = arr.map((p) => p[field]).filter((v) => typeof v === "number" && Number.isFinite(v));
    const sp = meshSparklineSvg(vals, { width: 78, height: 20, kind: field, label: field === "battery" ? "Battery %" : "SNR dB" });
    if (!sp) return "";
    return '<div class="gsr-spark-inline" data-mesh-spark="' + esc(field) + '" title="' + esc("Min " + sp.minText + " · Max " + sp.maxText + " · Cur " + sp.curText + " (" + sp.count + " pts)") + '">' + sp.svg + '<span class="gsr-spark-meta">' + esc(sp.minText) + '–' + esc(sp.maxText) + ' · ' + sp.count + 'p</span></div>';
  }

  function meshCardSparklinesHtml(nodeId) {
    const arr = meshHist.get(nodeId) || [];
    const batVals = arr.map((p) => p.battery).filter((v) => typeof v === "number" && Number.isFinite(v));
    const snrVals = arr.map((p) => p.snr).filter((v) => typeof v === "number" && Number.isFinite(v));
    const bat = meshSparklineSvg(batVals, { width: 168, height: 34, kind: "battery", label: "Battery % history" });
    const snr = meshSparklineSvg(snrVals, { width: 168, height: 34, kind: "snr", label: "SNR history" });
    if (!bat && !snr) return "";
    const block = (title, sp, kind) => sp
      ? '<div class="gsr-card-spark" data-card-spark="' + kind + '"><div class="gsr-card-spark-head"><span>' + title + '</span><b>' + esc(sp.curText) + '</b></div>' + sp.svg + '<div class="gsr-card-spark-foot"><span>min ' + esc(sp.minText) + '</span><span>max ' + esc(sp.maxText) + '</span><span>' + sp.count + ' pts</span></div></div>'
      : "";
    return '<div class="gsr-card-sparks">' + block("BATTERY % HISTORY", bat, "battery") + block("SNR (dB) HISTORY", snr, "snr") + '</div>';
  }

  // ---- Remote SDR (rtl_tcp / WebSocket bridge)
  async function remoteConnectClick() {
    if (st.remote.connecting) return;
    if (st.dev && st.dev.remote) { await disconnect(); renderDevices(); return; }
    if (st.dev) { await disconnect(true); }
    const R = root.GsaSdrRemote;
    if (!R) { st.remote.error = "Remote SDR bridge module is not loaded."; renderDevices(); return; }
    const urlInput = st.wb && st.wb.querySelector("[data-remote-sdr-url]");
    const rateInput = st.wb && st.wb.querySelector("[data-remote-sdr-rate]");
    const url = (urlInput ? urlInput.value : st.remote.url || R.savedUrl()).trim();
    const rate = Number(rateInput ? rateInput.value : st.remote.rate || R.savedRate()) || 2048000;
    st.remote.url = url;
    st.remote.rate = rate;
    R.saveUrl(url);
    R.saveRate(rate);
    st.remote.connecting = true;
    st.remote.error = "";
    renderDevices();
    try {
      const drv = await D().connectRemote(url, {
        rate,
        onStatus: () => {
          const el = st.wb && st.wb.querySelector("[data-remote-sdr-status]");
          if (el && st.dev && st.dev.remote) {
            el.textContent = st.dev.statusSummary();
            el.classList.add("is-live");
            el.classList.remove("is-busy");
          }
        },
      });
      st.remote.connecting = false;
      st.rate = rate;
      await useDevice(drv);
      renderDevices();
    } catch (e) {
      st.remote.connecting = false;
      st.remote.error = e && e.message ? e.message : "Could not connect to Remote SDR.";
      addLog("Remote SDR failed: " + st.remote.error);
      renderDevices();
    }
  }
  function remoteDownloadClick() {
    if (!root.GsaSdrRemote) return;
    root.GsaSdrRemote.downloadBridgeScript();
    addLog("Downloaded rtl_tcp_ws_bridge.py");
  }

  // GS-248 fix: HF Digital Spots, Ham Repeaters and RF Coverage / Line of Sight rows in the visible
  // #welcome LAYERS menu (they already exist in the hidden sidebar #group-sdr). sdr-rf-layers.js owns
  // the clicks ([data-rf-layer], capture phase) and keeps aria-pressed / .on in sync.
  function rfLayersHtml(where) {
    if (where !== "picker") return "";
    const rows = [
      ["hfspots", "HF DIGITAL SPOTS (FT8/WSPR/CW)", "Live global HF digital propagation arcs and spots (FT8, WSPR, CW via WSPR.live, DXSummit, POTA)"],
      ["repeaters", "HAM REPEATERS (VHF/UHF)", "Live local and regional amateur radio repeaters (VHF/UHF FM, DMR, D-Star, Fusion) with one-click SDR tune and Scan Bank"],
      ["rfcov", "RF COVERAGE / LINE OF SIGHT", "Terrain-aware RF Line-of-Sight & Fresnel coverage polygon using live Open-Meteo DEM elevations"]
    ];
    return rows.map(([key, name, title]) => {
      let on = false;
      try { const r = root.GsaRfLayers && root.GsaRfLayers.state; if (r) on = key === "hfspots" ? r.hf.on : key === "repeaters" ? r.rep.on : r.cov.on; } catch (e) { on = false; }
      // data-welcome-sdr makes the row part of the welcome search and the category green-icon check.
      return '<button type="button" class="welcome-xl gsr-layer gsr-rf-layer' + (on ? " on" : "") + '" data-welcome-sdr="rf-' + key + '" data-rf-layer="' + key + '" aria-pressed="' + (on ? "true" : "false") + '" title="' + esc(title) + '">' +
        '<span class="welcome-layer-name">' + esc(name) + '</span><em class="welcome-xl-count" data-rf-count="' + key + '">—</em>' +
        '<span class="switch" aria-hidden="true"></span></button>';
    }).join("");
  }

  // ---- Optional Public MQTT Mesh Feed (Opt-In, OFF by default)
  function mqttLayerHtml(where) {
    const title = "Opt-in public Meshtastic MQTT internet feed (distinct cyan MQTT badges, OFF by default)";
    if (where === "picker") {
      return '<button type="button" class="welcome-xl gsr-layer" data-sdr-ui data-sdr-act="mqtt-toggle" aria-pressed="false" title="' + title + '">' +
        '<span class="welcome-layer-name">PUBLIC MQTT MESH FEED</span><em class="welcome-xl-count" data-sdr-mqtt-count>OFF</em>' +
        '<span class="switch" aria-hidden="true"></span></button>';
    }
    return '<button type="button" class="layer gsr-rail-layer" data-sdr-ui data-sdr-act="mqtt-toggle" aria-pressed="false" title="' + title + '">' +
      '<span class="layer-name"><span class="swatch" style="background:#22d3ee"></span> PUBLIC MQTT MESH FEED</span>' +
      '<span class="layer-meta"><em data-sdr-mqtt-count>OFF</em><span class="switch" aria-hidden="true"></span></span></button>';
  }

  function renderMqttControls() {
    const on = st.mqtt.on;
    for (const b of document.querySelectorAll('[data-sdr-act="mqtt-toggle"]')) {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.classList.toggle("on", on);
    }
    const label = !on ? "OFF" : st.mqtt.loading ? "…" : String(st.mqtt.nodes.length);
    setText("[data-sdr-mqtt-count]", label);
    for (const cb of document.querySelectorAll("[data-mesh-mqtt-feed]")) {
      if (cb.checked !== on) cb.checked = on;
    }
  }

  function mqttViewportQuery() {
    const v = viewerFn && viewerFn();
    const qs = new URLSearchParams({ limit: "250" });
    try {
      const rect = v && v.camera && v.camera.computeViewRectangle ? v.camera.computeViewRectangle() : null;
      const Cs = root.Cesium;
      if (rect && Cs && Cs.Math) {
        const minLat = Cs.Math.toDegrees(rect.south);
        const maxLat = Cs.Math.toDegrees(rect.north);
        const minLon = Cs.Math.toDegrees(rect.west);
        const maxLon = Cs.Math.toDegrees(rect.east);
        const latSpan = maxLat - minLat;
        if (Number.isFinite(latSpan) && latSpan > 0.5 && latSpan < 110) {
          qs.set("minLat", minLat.toFixed(3));
          qs.set("maxLat", maxLat.toFixed(3));
          qs.set("minLon", minLon.toFixed(3));
          qs.set("maxLon", maxLon.toFixed(3));
        }
      }
    } catch (e) {}
    return "/api/mesh-mqtt.php?" + qs.toString();
  }

  async function fetchMqttFeed() {
    if (!st.mqtt.on) return;
    st.mqtt.loading = true;
    st.mqtt.error = "";
    renderMqttControls();
    try {
      const res = await fetch(mqttViewportQuery(), { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!st.mqtt.on) return;
      if (!data || !data.ok || !Array.isArray(data.nodes)) {
        throw new Error((data && data.error) || "Public MQTT feed unavailable.");
      }
      st.mqtt.nodes = data.nodes;
      st.mqtt.total = data.totalAvailable || data.nodes.length;
      st.mqtt.source = data.source || "Public Meshtastic MQTT";
      st.mqtt.lastAt = Date.now();
      st.mqtt.loading = false;
      st.targets.mqtt.clear();
      if (L()) L().clear("mqtt");
      for (const n of data.nodes) {
        if (!Number.isFinite(n.lat) || !Number.isFinite(n.lon)) continue;
        const id = "mqtt:" + n.id;
        const item = {
          id,
          nodeId: n.id,
          lat: n.lat,
          lon: n.lon,
          longName: n.longName || "",
          shortName: n.shortName || "",
          hw: n.hw || "",
          role: n.role || "",
          alt: n.alt,
          battery: n.battery,
          voltage: n.voltage,
          chUtil: n.chUtil,
          airUtilTx: n.airUtilTx,
          topic: n.topic || "",
          heardAt: n.lastHeard ? n.lastHeard * 1000 : 0,
          source: st.mqtt.source,
          icon: "mqtt",
          name: n.longName || n.shortName || n.id,
          label: "MQTT · " + (n.shortName || n.longName || n.id),
        };
        st.targets.mqtt.set(id, item);
        if (L()) L().upsert("mqtt", item);
      }
      if (L()) L().show("mqtt", st.mqtt.on && !st.myDevices.on);
      addLog("Public MQTT Mesh: " + data.nodes.length + " nodes loaded (" + st.mqtt.source + ")");
    } catch (e) {
      st.mqtt.loading = false;
      st.mqtt.error = "Public MQTT Mesh feed error: " + (e && e.message ? e.message : "unreachable");
      addLog(st.mqtt.error);
    }
    renderMqttControls();
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
  }

  function setMqttFeed(on) {
    const next = Boolean(on);
    st.mqtt.on = next;
    try { localStorage.setItem(MQTT_KEY, next ? "1" : "0"); } catch (e) {}
    clearInterval(st.mqtt.timer);
    st.mqtt.timer = 0;
    if (!next) {
      st.mqtt.loading = false;
      st.mqtt.error = "";
      st.mqtt.nodes = [];
      st.targets.mqtt.clear();
      if (L()) { L().clear("mqtt"); L().show("mqtt", false); }
    } else {
      if (L()) L().show("mqtt", !st.myDevices.on);
      fetchMqttFeed();
      st.mqtt.timer = setInterval(fetchMqttFeed, MQTT_POLL_MS);
    }
    renderMqttControls();
    if (st.wbOpen && st.tab === "mesh") renderMeshTab();
    try { root.dispatchEvent(new CustomEvent("gs:mqtt-feed", { detail: { on: next, count: st.mqtt.nodes.length } })); } catch (e) {}
    return next;
  }

  function mqttCardHtml(item, t) {
    const src = '<span data-sdr-card="' + esc(item.id) + '" hidden></span><p class="gsr-src">Public Meshtastic MQTT feed · internet (not local RF)</p>';
    return src + rows([
      ["Node", t.nodeId],
      ["Long name", t.longName],
      ["Short name", t.shortName],
      ["Hardware", t.hw],
      ["Role", t.role],
      ["Battery", Number.isFinite(t.battery) ? (t.battery > 100 ? "external power" : t.battery + " %") : ""],
      ["Voltage", Number.isFinite(t.voltage) && t.voltage ? t.voltage.toFixed(2) + " V" : ""],
      ["Channel use", Number.isFinite(t.chUtil) ? t.chUtil.toFixed(1) + " %" : ""],
      ["Airtime (TX)", Number.isFinite(t.airUtilTx) ? t.airUtilTx.toFixed(2) + " %" : ""],
      ["Altitude", Number.isFinite(t.alt) && t.alt ? t.alt + " m" : ""],
      ["MQTT topic", t.topic],
      ["Last heard", t.heardAt ? agoLong(t.heardAt) : ""],
      ["Feed", t.source || "meshmap.net"],
    ]);
  }

  function myDevHtml(where) {
    const title = "Show only what your own plugged-in SDR or mesh radio picks up";
    if (where === "picker") {
      return `<button type="button" class="welcome-xl gsr-layer" data-sdr-ui data-sdr-act="mydev" aria-pressed="false" title="${title}">` +
        `<span class="welcome-layer-name">MY DEVICES ONLY</span><em class="welcome-xl-count" data-sdr-mydev-count>—</em>` +
        `<span class="switch" aria-hidden="true"></span></button>` +
        `<p class="gsr-note" data-sdr-ui data-sdr-mydev-sub>Show only what your own plugged-in SDR or mesh radio picks up.</p>` +
        `<p class="gsr-note" data-sdr-ui data-sdr-mydev-note hidden></p>`;
    }
    return `<button type="button" class="layer gsr-rail-layer" data-sdr-ui data-sdr-act="mydev" aria-pressed="false" title="${title}">` +
      `<span class="layer-name"><span class="swatch" style="background:#94a3b8"></span> MY DEVICES ONLY</span>` +
      `<span class="layer-meta"><em data-sdr-mydev-count>—</em><span class="switch" aria-hidden="true"></span></span></button>` +
      `<p class="sw-note gsr-note" data-sdr-ui data-sdr-mydev-note hidden></p>`;
  }
  function myDevicesCount() {
    if (!st.myDevices.on) return 0;
    let n = 0;
    for (const k of MAPKEYS) if (st.layers[k]) n += visibleTargets(k).length;
    return n;
  }
  function myDevicesNote() {
    if (!st.myDevices.on) return "";
    if (!st.dev && !st.mesh.dev) return "MY DEVICES ONLY is on. Internet, community and other layers are hidden. Connect an SDR or a mesh radio to see only what your own device picks up.";
    const localOn = MAPKEYS.some((k) => st.layers[k]);
    if (!localOn) return "MY DEVICES ONLY is on. Switch on a local layer such as LOCAL MESH NODES or LOCAL ADS-B AIRCRAFT to see pins from your radio.";
    if (!myDevicesCount()) return "MY DEVICES ONLY is on. Your radio is connected. Waiting for pins on the local layers you have switched on.";
    return "MY DEVICES ONLY is on. The globe is showing only what your own SDR or mesh radio picks up.";
  }
  function uniqueOn(sel, attr) {
    const out = [];
    for (const b of document.querySelectorAll(sel)) {
      const k = b.getAttribute(attr);
      if (k && b.getAttribute("aria-pressed") === "true" && out.indexOf(k) < 0) out.push(k);
    }
    return out;
  }
  function myDevicesClick() {
    if (st.myDevices.on) {
      const saved = st.myDevices.saved || { layers: [], xl: [], cf: [], scan: false };
      st.myDevices.on = false;
      st.myDevices.saved = null;
      document.body.classList.remove("gs-mydev-on");
      if (st.mqtt.on && L()) L().show("mqtt", true);
      const map = root.GsaMap;
      if (map && map.setScanVisible) map.setScanVisible(saved.scan);
      if (map && map.setLayer) for (const k of saved.layers) map.setLayer(k, true, { fly: false, force: true });
      if (root.GsaExtraLayers) for (const k of saved.xl) root.GsaExtraLayers.setActive(k, true);
      if (root.GsaCommunity) for (const k of saved.cf) root.GsaCommunity.setLayer(k, true);
      if (root.GsaWelcome && root.GsaWelcome.syncSwitches) root.GsaWelcome.syncSwitches();
      if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) root.GsaWelcome.syncCategoryIcons();
      addLog("MY DEVICES ONLY off: other layers restored");
      render();
      return;
    }
    const map = root.GsaMap;
    const saved = {
      layers: map && map.onKeys ? map.onKeys().slice() : uniqueOn("[data-layer-toggle][aria-pressed='true']", "data-layer-toggle"),
      xl: [],
      cf: [],
      scan: Boolean(map && map.scanVisible && map.scanVisible()),
    };
    for (const b of document.querySelectorAll("[data-welcome-xl][aria-pressed='true'], [data-xl-toggle][aria-pressed='true']")) {
      const k = b.getAttribute("data-welcome-xl") || b.getAttribute("data-xl-toggle");
      if (k && saved.xl.indexOf(k) < 0) saved.xl.push(k);
    }
    for (const b of document.querySelectorAll("[data-welcome-cf][aria-pressed='true'], [data-cf-toggle][aria-pressed='true']")) {
      const k = b.getAttribute("data-welcome-cf") || b.getAttribute("data-cf-toggle");
      if (k && saved.cf.indexOf(k) < 0) saved.cf.push(k);
    }
    st.myDevices.saved = saved;
    st.myDevices.on = true;
    if (L()) L().show("mqtt", false);
    document.body.classList.add("gs-mydev-on");
    if (map && map.closeGridIfOpen) map.closeGridIfOpen();
    if (saved.scan && map && map.setScanVisible) map.setScanVisible(false);
    if (map && map.setLayer) for (const k of saved.layers) map.setLayer(k, false, { fly: false, force: true });
    if (root.GsaExtraLayers) for (const k of saved.xl) root.GsaExtraLayers.setActive(k, false);
    if (root.GsaCommunity) for (const k of saved.cf) root.GsaCommunity.setLayer(k, false);
    if (root.GsaWelcome && root.GsaWelcome.syncSwitches) root.GsaWelcome.syncSwitches();
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) root.GsaWelcome.syncCategoryIcons();
    addLog("MY DEVICES ONLY on: hiding internet, community and other layers");
    render();
  }
  function renderMyDevices() {
    const on = st.myDevices.on;
    for (const b of document.querySelectorAll('[data-sdr-act="mydev"]')) {
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.classList.toggle("on", on);
    }
    let count = "—";
    if (on) count = (st.dev || st.mesh.dev) ? String(myDevicesCount()) : "NO RADIO";
    setText("[data-sdr-mydev-count]", count);
    const note = myDevicesNote();
    for (const n of document.querySelectorAll("[data-sdr-mydev-note]")) { n.hidden = !note; if (n.textContent !== note) n.textContent = note; }
  }
  function isForeignLayerClick(el) {
    if (!el || !el.closest) return false;
    if (el.closest("[data-sdr-ui], [data-welcome-sdr], [data-sdr-toggle], [data-sdr-act], #sdr-workbench, [data-cat-all='group-sdr'], [data-welcome-cat-all='group-sdr']")) return false;
    return Boolean(el.closest("[data-layer-toggle], [data-welcome-layer], [data-welcome-xl], [data-xl-toggle], [data-welcome-cf], [data-cf-toggle], [data-welcome-grid], [data-welcome-preset], [data-cat-all], [data-welcome-cat-all]"));
  }

  function onDocClick(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    const act = t.closest("[data-sdr-act]");
    if (act) {
      e.preventDefault();
      if (root.GsaWelcome && root.GsaWelcome.stopSpin) root.GsaWelcome.stopSpin();
      const a = act.dataset.sdrAct;
      if (a === "connect") connectClick();
      else if (a === "bias") biasClick();
      else if (a === "share") shareClick();
      else if (a === "mesh-connect") meshConnectClick();
      else if (a === "mesh-usb") meshConnect("serial");
      else if (a === "mesh-ble") meshConnect("ble");
      else if (a === "mesh-tab") openWorkbench("mesh");
      else if (a === "mesh-workbench") { if (st.wbOpen && st.tab === "mesh" && !(st.wb && st.wb.classList.contains("is-min"))) closeWorkbench(); else openWorkbench("mesh"); }
      else if (a === "mesh-send") meshSend();
      else if (a === "mesh-dm") meshDmPick(act.dataset.node);
      else if (a === "mesh-ping") meshPing(act.dataset.node);
      else if (a === "mesh-ping-all") meshPingAll();
      else if (a === "mydev") myDevicesClick();
      else if (a === "mqtt-toggle") setMqttFeed(!st.mqtt.on);
      else if (a === "remote-connect") remoteConnectClick();
      else if (a === "remote-download") remoteDownloadClick();
      else if (a === "workbench") { if (st.wbOpen && !(st.wb && st.wb.classList.contains("is-min"))) closeWorkbench(); else openWorkbench(); }
      else if (a === "field" && root.GsaRadioField) root.GsaRadioField.open();
      return;
    }
    const sw = t.closest("[data-sdr-toggle], [data-welcome-sdr]");
    if (sw && sw.hasAttribute("data-rf-layer")) return; // GS-248 RF rows: sdr-rf-layers.js handles them
    if (sw) { e.preventDefault(); const key = sw.dataset.sdrToggle || sw.dataset.welcomeSdr; setLayer(key, !st.layers[key]); }
  }
  let viewerFn = null;
  let started = false;
  function init(opts) {
    if (started) return;
    started = true;
    const v = opts && opts.viewer;
    viewerFn = typeof v === "function" ? v : () => v;
    if (L()) L().init({ viewer: viewerFn });
    if (root.GsaMeshChat && root.GsaMeshChat.install) { try { root.GsaMeshChat.install({ viewer: viewerFn }); } catch (e) { console.warn("Global chat init failed", e); } }
    buildRail();
    document.addEventListener("click", (e) => {
      if (!st.myDevices.on || !isForeignLayerClick(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      st.message = "MY DEVICES ONLY is on. Turn it off to show internet, community and other layers again.";
      st.msgKind = "";
      render();
    }, true);
    document.addEventListener("click", onDocClick);
    // The welcome picker is built lazily: refresh the SDR rows when its category opens (no USB calls).
    document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest('[data-welcome-toggle="sdr"]')) setTimeout(render, 0); });
    setInterval(() => { if (!st.dev && !st.mesh.dev) return; for (const k of MAPKEYS) if (k !== "sat" && st.layers[k] && st.targets[k].size) scheduleDraw(k); }, 5000);
    render();
  }

  // ------------------------------------------------------------------ QA hook (only with ?sdrtest=1 or localStorage gs_sdr_dev=1)
  const testWaiters = {};
  let testId = 0;
  function qaEnabled() {
    try { return /[?&]sdrtest=1\b/.test(root.location.search) || root.localStorage.getItem("gs_sdr_dev") === "1"; } catch (e) { return false; }
  }
  if (qaEnabled()) {
    root.__gsSdrTest = {
      connectSim: async (profile) => { if (st.dev) await disconnect(true); await useDevice(new (D().SimDevice)(profile || "hackrf")); return st.dev.name; },
      disconnect: () => disconnect(),
      feedIq: (buf) => onSamples(buf), // GS-241 QA: push a synthetic IQ buffer through the same path as USB samples
      connectMeshSim: async (proto, lat, lon) => {
        await loadScript("/mesh-device.js?v=" + V + "m247"); await loadScript("/mesh-sim.js?v=" + V);
        const rx = receiver();
        const sim = root.GsaMeshSim[proto === "meshcore" ? "meshcore" : "meshtastic"]({ lat: Number.isFinite(lat) ? lat : rx ? rx.lat : 29.76, lon: Number.isFinite(lon) ? lon : rx ? rx.lon : -95.37 });
        root.__gsMeshSimState = sim;
        await meshConnect("sim", { stream: sim.stream, transport: "sim", name: proto === "meshcore" ? "Simulated MeshCore radio" : "Simulated Meshtastic radio", sim });
        return st.mesh.dev ? st.mesh.dev.proto : st.mesh.message;
      },
      disconnectMesh: () => meshDisconnect(),
      mesh: () => ({ dev: st.mesh.dev, myId: st.mesh.myId, nodes: st.mesh.nodes.size, onMap: visibleTargets("mesh").filter((t) => t.src === "device").length, sdrMeshOnMap: visibleTargets("mesh").filter((t) => t.src === "sdr").length, messages: st.mesh.messages.map((x) => ({ ch: x.ch, from: x.from, text: x.text, outgoing: !!x.outgoing, status: x.status || "", statusText: x.statusText || "", pktId: x.pktId })), channels: st.mesh.channels, info: st.mesh.info, lora: st.mesh.lora, otaSkipped: st.mesh.otaSkipped, source: meshSourceText(), meshLive: isLive("mesh"), tuned: st.tuned, simSent: root.__gsMeshSimState ? root.__gsMeshSimState.sent : null, chat: { to: st.mesh.chat.to, text: st.mesh.chat.text, sending: st.mesh.chat.sending, hasUi: Boolean(st.wb && st.wb.querySelector("[data-mesh-chat]")), max: meshMax(), sendDisabled: Boolean(st.wb && st.wb.querySelector("[data-sdr-act=mesh-send]") && st.wb.querySelector("[data-sdr-act=mesh-send]").disabled) } }),
      sendMeshChat: (to, text) => meshSend(to, text),
      siteMesh: () => ({ peers: st.siteMesh.peers, onMap: visibleTargets("sitemesh").length, locSource: st.siteMesh.lastLocSource, gatewayId: st.siteMesh.gatewayId, siteGeo: st.siteMesh.siteGeo }),
      bridge: () => ({ wired: st.bridge.wired, txCount: st.bridge.txCount, rxCount: st.bridge.rxCount, queueLen: st.bridge.txQueue.length }),
      hopLines: () => ({ on: st.mesh.hopLines !== false, sitemesh: L() && L().hopLineList ? L().hopLineList("sitemesh") : [], mesh: L() && L().hopLineList ? L().hopLineList("mesh") : [] }),
      setHopLines: (on) => setHopLinesOn(on),
      ping: (id) => meshPing(id),
      pingAll: () => meshPingAll(),
      pings: () => Array.from(st.mesh.pings.values()).map((p) => ({ id: p.id, text: p.text, pending: !!p.pending })),
      offline: () => ({ queued: offlineCount(), bridgeQueued: st.bridge.offlineQ ? st.bridge.offlineQ.size() : 0, note: offlineNoteHtml() }),
      flushOffline: () => flushOfflineQueue(),
      postPresenceNow: () => postSiteMeshPresence(),
      fetchPeersNow: () => fetchSiteMeshPeers(),
      injectSiteGeo: (lat, lon) => { st.siteMesh.siteGeo = { lat, lon, at: Date.now() }; },
      triggerMeshEvent: (ev) => onMeshEvent(ev),
      injectSdrMesh: (m) => onMesh(m),
      setReceiver: (lat, lon, name) => setReceiver({ lat, lon, name: name || "Receiver pin" }),
      tune: (mhzValue, mode) => tune(Math.round(mhzValue * 1e6), { mode }),
      setLayer, openWorkbench, closeWorkbench, showTab, setMuted,
      state: () => ({ rxAmp: st.rxAmp !== false, devAmp: st.dev ? Boolean(st.dev.amp) : null, devBw: st.dev ? st.dev.bw || 0 : 0, connected: Boolean(st.dev), name: st.dev ? st.dev.name : "", tuned: st.tuned, center: st.center, rate: st.rate, mode: st.mode, layers: Object.assign({}, st.layers), counts: Object.fromEntries(Object.keys(st.targets).map((k) => [k, st.targets[k].size])), pagers: st.pagers.length, devices: st.devices.length, ble: st.ble.length, trains: st.trains.length, cells: st.cells.length, alerts: st.alerts.length, acars: st.acarsMsgs.length, bursts: st.bursts.length, act: st.act.length, atsc: Object.keys(st.atsc).length, hdSide: st.hdSide, sats: st.targets.sat.size, satSource: st.satInfo && st.satInfo.source, sweep: st.sweep ? { on: st.sweep.on, passes: st.sweep.passes } : null, zspan: st.zspan.length, tab: st.tab, liveKm: st.liveKm || 0, stats: Object.assign({}, st.stats), health: st.health }),
      targets: (k) => Array.from((st.targets[k] || new Map()).values()).map((t) => ({ id: t.id, name: t.name, lat: t.lat, lon: t.lon, alt: t.alt, landing: t.landing || null })),
      pagers: () => st.pagers.map((p) => ({ capcode: p.capcode, text: p.text, baud: p.baud })),
      devices: () => st.devices.map((d) => ({ kind: d.kind, fmt: d.fmt, id: d.id, kpa: d.kpa, tempC: d.tempC, humidity: d.humidity, detail: d.detail })),
      lists: () => ({ ble: st.ble.slice(0, 20), trains: st.trains.slice(0, 20), cells: st.cells.slice(0, 20), alerts: st.alerts.slice(0, 20), acars: st.acarsMsgs.slice(0, 20), pagers: st.pagers.slice(0, 20).map((p) => ({ proto: p.proto, capcode: p.capcode, text: p.text })), atsc: Object.values(st.atsc) }),
      startSweep: (a, b) => startSweep(a, b), stopSweep: () => stopSweep(),
      popup: (k, id) => { const t = st.targets[k] && st.targets[k].get(id); return t ? popupHtml(t) : ""; },
      screenOf: (k, id) => (L() ? L().screenOf(k, id) : null),
      frame: (points, o) => L() && L().frame(points, o),
      share: () => ({ on: st.share.on, sent: st.share.sent, lastCount: st.share.lastCount, note: shareNote(), items: shareItems() }),
      shareNow: () => shareTick(),
      myDevices: () => ({ on: st.myDevices.on, saved: st.myDevices.saved && { layers: st.myDevices.saved.layers.slice(), xl: st.myDevices.saved.xl.slice(), cf: st.myDevices.saved.cf.slice(), scan: st.myDevices.saved.scan }, note: myDevicesNote(), count: myDevicesCount() }),
      setMyDevices: (on) => { if (Boolean(on) !== st.myDevices.on) myDevicesClick(); return st.myDevices.on; },
    };
    root.__gsSdrInjectTestFrame = (frame) => {
      ensureWorker();
      const id = ++testId;
      return new Promise((resolve) => { testWaiters[id] = resolve; st.worker.postMessage({ t: "decode", id, frame }); setTimeout(() => { if (testWaiters[id]) { delete testWaiters[id]; resolve({ error: "timeout" }); } }, frame && frame.type === "selftest" ? 25000 : 6000); });
    };
  }

  // Host hooks for the TRANSMIT tab (sdr-tx.js): pause receive while the HackRF transmits,
  // then put it back on the frequency / sample rate it was receiving.
  let txSaved = null;
  root.GsaSdrTxHost = {
    workbench: () => st.wb,
    device: () => st.dev,
    log: (t) => addLog(t),
    pauseRx: async () => {
      const dev = st.dev; if (!dev) return;
      txSaved = { rate: st.rate, center: st.center };
      st.scan = false; if (st.sweep && st.sweep.on) st.sweep.on = false;
      await serial(async () => { try { await dev.stop(); } catch (e) { /* */ } });
    },
    resumeRx: async (dev) => {
      if (!dev || st.dev !== dev) { txSaved = null; return; }
      const saved = txSaved; txSaved = null;
      await serial(async () => {
        try {
          if (saved && saved.rate) { await dev.setSampleRate(saved.rate); await dev.setFrequency(saved.center); }
          await dev.start((buf) => onSamples(buf), (n, err) => onDrop(n, err));
          // GS-245: TX end turns the amp off; put the receive RF amp back to the shared setting.
          if (dev.kind === "hackrf" && dev.setAmp) { const want = st.rxAmp !== false; await dev.setAmp(want); dev._lastAmp = want; }
          if (dev.sim && st.worker) st.worker.postMessage({ t: "sim", on: true, rx: receiver() });
        } catch (e) { addLog("Receive restart after TX failed: " + D().friendlyError(e, dev.kind)); }
      });
      config();
    },
  };

  // Host hooks for the Scan Bank (sdr-scanbank.js, GS-229).
  root.GsaSdrScanHost = {
    workbench: () => st.wb,
    tab: () => st.tab,
    showTab: (t) => showTab(t),
    tune: (hz, mode) => { st.scan = false; return tune(hz, { mode: mode || undefined, quiet: true }); },
    hasDevice: () => Boolean(st.dev),
    signalActive: () => Boolean(st.dev) && st.squelch > -100 && st.level > st.squelch,
    stopOtherScans: () => { if (st.scan) { st.scan = false; clearTimeout(st.scanTimer); } },
    freqRows: () => fq.rows,
    tuned: () => ({ hz: st.tuned, mode: st.mode }),
    // GS-243: mixed analog + trunked Scan Bank
    trunkOptsForRow: (r) => (r && r.trunk ? trunkOptsForRow(r) : null),
    openTrunked: (o) => { const M = root.GsaSdrMayhem; if (M && M.openTrunked) M.openTrunked(Object.assign({}, o || {}, { background: true })); },
    stopTrunked: () => { const M = root.GsaSdrMayhem; if (M && M.stopTrunked && M.activeTrunked && M.activeTrunked()) M.stopTrunked(); },
    trunkRunning: () => { const M = root.GsaSdrMayhem; return Boolean(M && M.trunkRunning && M.trunkRunning()); },
    trunkActivity: () => { const M = root.GsaSdrMayhem; return M && M.trunkActivity ? M.trunkActivity() : null; },
    log: (t) => addLog(t),
  };
  root.GsaSdrMayhemHost = {
    workbench: () => st.wb,
    showTab: (t) => showTab(t),
    tune: (hz, opts) => { st.scan = false; return tune(hz, opts || { quiet: true }); },
    hasDevice: () => Boolean(st.dev),
    isHackrf: () => isHackrf(),
    isMuted: () => Boolean(st.muted),
    toggleMute: () => setMuted(!st.muted),
    radioInfo: () => ({ rate: st.rate || 2.4e6, center: st.center || 0, tuned: st.tuned || 0 }),
    // GS-245: Digital TV signal controls + waterfall jump.
    openWorkbenchTab: (t) => openWorkbench(t || "tuner"),
    gainInfo: () => ({ pct: st.gain, text: st.dev && st.dev.gainText ? st.dev.gainText : st.gain + "%" }),
    setGainPct: (p) => setGainPct(p),
    setAtscAmp: (on) => setAtscAmp(on),
    ampInfo: () => ({ supported: Boolean(st.dev && st.dev.kind === "hackrf" && st.dev.setAmp), on: st.dev && st.dev.kind === "hackrf" && !txBusy() ? Boolean(st.dev.amp) : st.rxAmp !== false, pref: st.rxAmp !== false, atscBand: atscBandNow(), bw: st.dev && st.dev.bw ? st.dev.bw : 0 }),
    playAudio: (pcm, rate, tg) => playAudio({ pcm, rate, open: true, decoded: true, tg: tg || "" }),
    decoderModeChanged,
    setMuted: (on) => setMuted(Boolean(on)),
    log: (t) => addLog(t),
  };

  root.GsaSdrExtrasHost = {
    workbench: () => st.wb,
    showTab: (t) => showTab(t),
    tune: (hz, mode) => { st.scan = false; return tune(hz, { mode: mode || undefined, quiet: true }); },
    hasDevice: () => Boolean(st.dev),
    isHackrf: () => isHackrf(),
    radioInfo: () => ({ rate: st.rate || 2.4e6, center: st.center || 0, tuned: st.tuned || 0, mode: st.mode }),
    setCtcss: (mode) => { st.ctcss = mode || "off"; config(); },
    getCtcss: () => st.ctcss || "off",
    receiver: () => receiver(),
    log: (t) => addLog(t),
  };

  root.GsaSdr = {
    setMqttFeed, mqttState: () => ({ on: st.mqtt.on, loading: st.mqtt.loading, count: st.mqtt.nodes.length, source: st.mqtt.source, error: st.mqtt.error }),
    connectRemote: async (url, opts) => { const drv = await D().connectRemote(url, opts); await useDevice(drv); renderDevices(); return drv; },
    meshHistory: (id) => (id ? (meshHist.get(id) || []).slice() : Object.fromEntries(meshHist.entries())),
    sparklineSvg: meshSparklineSvg, init, pick, popupHtml, clearAll, pickerHtml, railHtml, render, isOn: (k) => Boolean(st.layers[k]), openWorkbench, closeWorkbench, bandOf, get myDevicesOnly() { return Boolean(st.myDevices.on); } };
})(window);
