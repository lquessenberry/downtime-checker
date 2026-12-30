/* SDR Workbench · Mayhem Mobile Client-Side Decoders (GS-238)
 *
 * Pure client-side Web Worker decoders bundled from RocketGod-git/mayhem-mobile (GPL-3.0):
 *  - TRUNKED (Dispatch): P25 Ph1/2, DMR / Capacity Plus, NXDN, TETRA, Motorola Smartnet/Type II,
 *    EDACS, LTR, MPT-1327 with built-in IMBE/AMBE/ACELP voice synthesis.
 *  - DIGITAL TV (ATSC): US RF Ch 2-36 channel scanner (saved in localStorage), PSIP virtual
 *    channels & EPG guide, live MPEG-2 I-frame viewer, Pop-Out draggable TV window, and
 *    Full Screen watch mode.
 *  - SATELLITES: NOAA APT, Meteor-M LRPT, ISS SSTV live image canvas (+ Save PNG), and
 *    G3RUH / Geoscan telemetry.
 *
 * Zero COOP/COEP, zero SharedArrayBuffer, zero external popups. Auto-caches the worker
 * script in the browser as soon as SDR Workbench opens so decoding is ready immediately.
 */
(function (root) {
  "use strict";

  const WORKER_VER = "20261223mm1";
  const WORKER_URL = "/sdr-mayhem-worker.js?v=" + WORKER_VER;
  const CACHE_NAME = "gsr-mayhem-decoder-v1";
  const ATSC_STORE_KEY = "gsrAtscFoundV1";

  // US ATSC RF channels 2-36 (6 MHz wide each, center = lo + 3 MHz)
  const ATSC_CHANNELS = (() => {
    const out = [];
    for (let ch = 2; ch <= 4; ch++) out.push({ ch, lo: 54e6 + (ch - 2) * 6e6, center: 57e6 + (ch - 2) * 6e6, band: "VHF-LO" });
    for (let ch = 5; ch <= 6; ch++) out.push({ ch, lo: 76e6 + (ch - 5) * 6e6, center: 79e6 + (ch - 5) * 6e6, band: "VHF-LO" });
    for (let ch = 7; ch <= 13; ch++) out.push({ ch, lo: 174e6 + (ch - 7) * 6e6, center: 177e6 + (ch - 7) * 6e6, band: "VHF-HI" });
    for (let ch = 14; ch <= 36; ch++) out.push({ ch, lo: 470e6 + (ch - 14) * 6e6, center: 473e6 + (ch - 14) * 6e6, band: "UHF" });
    return out;
  })();

  const SAT_PRESETS = [
    { id: "noaa15", name: "NOAA-15", hz: 137.620e6, mode: "apt", desc: "137.620 MHz · APT" },
    { id: "noaa18", name: "NOAA-18", hz: 137.9125e6, mode: "apt", desc: "137.9125 MHz · APT" },
    { id: "noaa19", name: "NOAA-19", hz: 137.100e6, mode: "apt", desc: "137.100 MHz · APT" },
    { id: "m23", name: "METEOR-M2-3", hz: 137.900e6, mode: "lrpt", desc: "137.900 MHz · LRPT" },
    { id: "m24", name: "METEOR-M2-4", hz: 137.900e6, mode: "lrpt", desc: "137.900 MHz · LRPT" },
    { id: "iss", name: "ISS SSTV", hz: 145.800e6, mode: "sstv", desc: "145.800 MHz · SSTV" },
    { id: "geoscan", name: "GEOSCAN", hz: 436.200e6, mode: "geoscan", desc: "436.200 MHz · 9600 FSK" },
    { id: "g3ruh", name: "CUBESAT", hz: 437.800e6, mode: "g3ruh", desc: "437.800 MHz · G3RUH" },
  ];

  const TRUNK_PROTOS = [
    ["AUTO", "Auto-Detect All"],
    ["P25", "P25 Phase 1 & 2"],
    ["DMR", "DMR / Capacity Plus"],
    ["NXDN", "NXDN 48 / 96"],
    ["TETRA", "TETRA"],
    ["SMARTNET", "Motorola Smartnet / Type II"],
    ["EDACS", "EDACS"],
    ["LTR", "LTR / Passport"],
    ["MPT1327", "MPT-1327"],
  ];

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtMhz = (hz) => (Number(hz) / 1e6).toFixed(4);
  const host = () => root.GsaSdrMayhemHost || null;

  const st = {
    cacheState: "idle", // idle | caching | cached | error
    worker: null,
    workerReady: false,
    workerVersion: "",
    activeMode: "idle", // idle | trunked | atsc | apt | lrpt | sstv | g3ruh | geoscan
    buffers: 0,

    // Trunked (Dispatch) state
    trunkHz: 851.0125e6,
    trunkProto: "AUTO",
    trunkSysLabel: "",
    // GS-241: site info from the Frequency Search TRUNK row
    trunkSite: null, // { proto, site, system, sysId, ccs:[hz], inputMhz }
    trunkCcIdx: 0,
    trunkStartedAt: 0,
    trunkAltTimer: 0,
    trunkAltNote: "",
    trunkBuffersAtStart: 0,
    trunkNotice: "",
    trunkRunning: false,
    trunkSnap: null,
    trunkVu: { key: "", db: -90 },
    trunkVuAt: 0,
    // GS-243: last decoded trunked voice audio frame (for mixed Scan Bank hold)
    trunkAudioAt: 0,
    trunkAudioCount: 0,
    trunkHold: "",
    trunkSkip: new Set(),
    tgNames: {}, // "tgId" -> "Agency / Talkgroup Name"
    trunkLog: [],

    // TV & Sats tab sub-mode
    tvSatSub: "tv", // "tv" | "sat"

    // ATSC Digital TV state
    atscCh: 8,
    atscRunning: false,
    atscScanning: false,
    atscScanIdx: -1,
    atscScanTimer: 0,
    atscScanRunId: 0,
    atscScanNote: "",
    atscSnap: null,
    atscSelectedSub: "", // "ch8/3"
    atscFound: [], // persisted in localStorage
    atscLastStill: null, // { key, w, h, dar, complete, mbs, total, rgba }
    tvPop: null,
    tvFsActive: false,

    // Satellite state
    satPreset: "noaa19",
    satHz: 137.100e6,
    satMode: "apt",
    satRunning: false,
    satLines: 0,
    satStatsText: "",
    satLog: [],
    satCanvasBuf: null, // offscreen canvas for persistent APT/LRPT/SSTV image
    satCanvasW: 640,
    satCanvasH: 480,
  };

  function loadFoundAtsc() {
    try {
      const raw = root.localStorage.getItem(ATSC_STORE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) st.atscFound = arr.filter((x) => x && Number.isFinite(x.ch));
      }
    } catch (e) { /* ignore */ }
  }
  function saveFoundAtsc() {
    try {
      root.localStorage.setItem(ATSC_STORE_KEY, JSON.stringify(st.atscFound.slice(0, 60)));
    } catch (e) { /* ignore */ }
  }
  loadFoundAtsc();

  // ------------------------------------------------------------------ Auto-Cache & Lazy Worker
  function prefetch() {
    if (st.cacheState === "caching" || st.cacheState === "cached") return Promise.resolve(true);
    st.cacheState = "caching";
    renderAll();
    const doFetch = async () => {
      try {
        if (root.caches && root.caches.open) {
          const cache = await root.caches.open(CACHE_NAME);
          const hit = await cache.match(WORKER_URL);
          if (!hit) {
            const resp = await fetch(WORKER_URL, { cache: "force-cache" });
            if (resp && resp.ok) await cache.put(WORKER_URL, resp.clone());
          }
        } else {
          await fetch(WORKER_URL, { cache: "force-cache" });
        }
        st.cacheState = "cached";
      } catch (e) {
        st.cacheState = "cached"; // HTTP cache still handles Worker load
      }
      renderAll();
      warmWorker().catch(() => {});
      return true;
    };
    return doFetch();
  }

  function ensureWorker() {
    if (st.worker) return st.worker;
    const w = new Worker(WORKER_URL);
    st.worker = w;
    w.onmessage = (e) => onWorkerMsg(e.data || {});
    w.onerror = (err) => {
      const msg = (err && err.message) || "Worker error";
      st.workerError = msg;
      updateHeaderPill();
      const h = host();
      if (h && h.log) h.log("Mayhem decoder: " + msg);
    };
    return w;
  }

  function warmWorker() {
    return new Promise((resolve) => {
      const w = ensureWorker();
      if (st.workerReady) { resolve({ ready: true, version: st.workerVersion, cached: st.cacheState }); return; }
      const onReady = (e) => {
        if (e.data && e.data.type === "ready") {
          w.removeEventListener("message", onReady);
          resolve({ ready: true, version: e.data.version || "", cached: st.cacheState });
        }
      };
      w.addEventListener("message", onReady);
      w.postMessage({ type: "ping" });
      setTimeout(() => {
        w.removeEventListener("message", onReady);
        resolve({ ready: st.workerReady, version: st.workerVersion, cached: st.cacheState });
      }, 4000);
    });
  }

  function postWorker(msg, transfer) {
    const w = ensureWorker();
    if (transfer && transfer.length) w.postMessage(msg, transfer);
    else w.postMessage(msg);
  }

  function isActive() {
    return st.activeMode !== "idle" && Boolean(st.worker);
  }

  // GS-241: tell the host when decoder mode changes so it silences / restores the analog demod.
  let lastActiveNotified = false;
  function notifyModeChange() {
    const a = isActive();
    if (a === lastActiveNotified) return;
    lastActiveNotified = a;
    const h = host();
    if (h && h.decoderModeChanged) h.decoderModeChanged(a);
  }

  function updateHeaderPill() {
    const el = document.querySelector("#sdr-workbench [data-gsr-decpill]");
    if (!el) return;
    let text = "", cls = "gsr-dec-pill gsr-wb-decpill";
    if (st.workerError) { text = "DECODER ERROR"; }
    else if (isActive()) { text = "DECODER LIVE · " + (st.activeMode === "trunked" ? "TRUNKED" : st.activeMode === "atsc" ? "DIGITAL TV" : "SATELLITE"); cls += " is-live"; }
    else if (st.workerReady) { text = "DECODER READY (LOCAL CACHE)"; cls += " is-cached"; }
    else if (st.cacheState === "caching" || st.cacheState === "cached") { text = "LOADING DECODER…"; }
    el.hidden = !text;
    if (el.textContent !== text) el.textContent = text;
    if (el.className !== cls) el.className = cls;
    el.title = "Built-in decoders (Trunked, Digital TV, Satellites) run on this device from the browser cache. Nothing is installed or sent to a server.";
  }

  function onSamples(buf, fmt) {
    if (!isActive() || !buf) return;
    const h = host();
    const info = h && h.radioInfo ? h.radioInfo() : { rate: 2.4e6, center: 0 };
    const copy = buf.slice(0);
    postWorker({ type: "iq", buf: copy, fmt: fmt || "s8", rate: info.rate || 2.4e6, centerHz: info.center || 0 }, [copy]);
  }

  function onMuteChange(muted) {
    if (st.worker) {
      postWorker({ type: "config", audioOn: !muted });
    }
    syncTvMuteButtons();
  }

  function onRadioDisconnect() {
    if (st.atscScanning) stopAtscScan();
    if (st.trunkRunning) stopTrunked();
    if (st.atscRunning) stopAtsc();
    if (st.satRunning) stopSat();
    renderAll();
  }

  // ------------------------------------------------------------------ Worker Messages
  function onWorkerMsg(m) {
    switch (m.type) {
      case "ready":
        st.workerReady = true;
        st.workerVersion = m.version || "";
        if (st.cacheState !== "cached") st.cacheState = "cached";
        renderAll();
        break;
      case "stats":
        st.buffers = m.buffers || 0;
        break;
      case "audio": {
        const h = host();
        st.audioFrames = (st.audioFrames || 0) + 1;
        if (st.activeMode === "trunked") { st.trunkAudioAt = Date.now(); st.trunkAudioCount += 1; }
        const activeTg = st.activeMode === "trunked" && st.trunkSnap && st.trunkSnap.active ? (st.trunkSnap.active.tg || st.trunkSnap.active.id || "") : "";
        if (h && h.playAudio && m.pcm) h.playAudio(m.pcm, m.rate || 48000, activeTg ? String(activeTg) : "");
        break;
      }
      case "fleetVu":
        st.trunkVu = { key: m.key || "", db: Number.isFinite(m.db) ? m.db : -90 };
        st.trunkVuAt = Date.now();
        updateTrunkVuDom();
        break;
      case "fleet":
        st.trunkSnap = m;
        recordTrunkLog(m);
        renderTrunked();
        break;
      case "atsc":
        st.atscSnap = m;
        updateFoundAtscFromSnap(m);
        renderTvSats();
        renderTvPopup();
        break;
      case "atscStill":
        st.atscLastStill = m;
        drawAtscStill(m);
        renderTvSats();
        renderTvPopup();
        break;
      case "apt":
        drawAptRow(m.row, m.line);
        break;
      case "lrpt":
        drawLrptStrip(m);
        break;
      case "lrptStats":
        if (m.stats) {
          const s = m.stats;
          st.satStatsText = (s.lock ? "LOCKED" : "SEARCHING") + " · frames " + (s.frames || 0) + " · RS " + (s.rs || 0) + " · BER " + ((s.ber || 0) * 100).toFixed(2) + "%";
          renderTvSats();
        }
        break;
      case "sstv":
        drawSstvRows(m);
        break;
      case "satPacket": {
        const txt = m.text || (m.data ? JSON.stringify(m.data).slice(0, 140) : "");
        if (txt) {
          st.satLog.unshift({ t: new Date().toTimeString().slice(0, 8), kind: (m.kind || "SAT").toUpperCase(), text: txt });
          if (st.satLog.length > 50) st.satLog.length = 50;
          renderTvSats();
        }
        break;
      }
    }
  }

  function recordTrunkLog(snap) {
    const calls = (snap && snap.calls) || [];
    for (const c of calls) {
      if (!c || !c.key) continue;
      const existing = st.trunkLog.find((r) => r.key === c.key);
      const tgStr = c.tg != null ? String(c.tg) : "";
      const row = {
        key: c.key,
        t: new Date().toTimeString().slice(0, 8),
        proto: c.proto || "",
        tg: tgStr,
        tgName: st.tgNames[tgStr] || c.tgLabel || "",
        src: c.src != null && c.src > 0 ? String(c.src) : "",
        hz: c.hz || 0,
        enc: Boolean(c.enc),
        active: Boolean(c.active),
        audio: Boolean(c.audio),
      };
      if (existing) Object.assign(existing, row);
      else st.trunkLog.unshift(row);
    }
    if (st.trunkLog.length > 60) st.trunkLog.length = 60;
  }

  // ------------------------------------------------------------------ Trunked (Dispatch) Actions
  async function startTrunked(opts) {
    opts = opts || {};
    stopAtscScan();
    clearTimeout(st.trunkAltTimer);
    st.atscRunning = false;
    st.satRunning = false;
    st.trunkRunning = true;
    st.activeMode = "trunked";
    st.trunkNotice = "";
    const h = host();
    const hasDev = h && h.hasDevice && h.hasDevice();
    if (!hasDev) {
      st.trunkRunning = false;
      st.activeMode = "idle";
      st.trunkNotice = "No SDR connected yet. Connect a HackRF or RTL-SDR, then press START DISPATCH.";
      notifyModeChange();
      renderAll();
      return;
    }
    const isHr = h && h.isHackrf && h.isHackrf();
    const rate = isHr ? 4.0e6 : 2.4e6;
    const center = st.trunkHz - 250e3; // offset 250 kHz off DC spike
    if (h.tune) {
      await h.tune(st.trunkHz, { rate, center, mode: "NFM", quiet: true });
    }
    // GS-241: starting the trunked decoder turns decoded voice on (the analog NFM demod stays muted meanwhile).
    if (opts.unmute && h.setMuted && h.isMuted && h.isMuted()) h.setMuted(false);
    const muted = h && h.isMuted ? h.isMuted() : true;
    ensureWorker();
    postWorker({
      type: "mode",
      mode: "trunked",
      rate,
      centerHz: center,
      audioOn: !muted,
      prefs: buildTrunkPrefs(),
    });
    st.trunkStartedAt = Date.now();
    st.trunkBuffersAtStart = st.buffers;
    if (h && h.log) h.log("Trunked Dispatch started at " + fmtMhz(st.trunkHz) + " MHz (" + st.trunkProto + ")");
    scheduleAltCcCheck();
    renderAll();
  }

  // GS-241: if the chosen control channel never locks, step to the site's alternate control channels.
  function trunkLocked() {
    const snap = st.trunkSnap;
    const systems = (snap && snap.systems) || [];
    return systems.length > 0;
  }
  function scheduleAltCcCheck() {
    clearTimeout(st.trunkAltTimer);
    const site = st.trunkSite;
    if (!site || !Array.isArray(site.ccs) || site.ccs.length < 2) return;
    st.trunkAltTimer = setTimeout(() => {
      if (!st.trunkRunning || trunkLocked()) return;
      const list = site.ccs;
      if (st.trunkCcIdx >= list.length - 1 || st.trunkCcIdx >= 5) {
        st.trunkAltNote = "No control-channel lock on " + list.slice(0, st.trunkCcIdx + 1).map(fmtMhz).join(", ") + " MHz. Check antenna/gain, or pick a control channel below.";
        renderTrunked();
        return;
      }
      st.trunkCcIdx += 1;
      const next = list[st.trunkCcIdx];
      st.trunkAltNote = "No lock on previous control channel · trying alternate " + fmtMhz(next) + " MHz";
      st.trunkHz = next;
      startTrunked({ unmute: false });
    }, 12000);
  }

  function stopTrunked() {
    clearTimeout(st.trunkAltTimer);
    st.trunkRunning = false;
    if (st.activeMode === "trunked") {
      st.activeMode = "idle";
      if (st.worker) postWorker({ type: "mode", mode: "idle" });
    }
    notifyModeChange();
    renderAll();
  }

  // GS-243: live voice activity for mixed analog + trunked Scan Bank scanning.
  const VOICE_RECENT_MS = 700;
  function trunkActivity() {
    const now = Date.now();
    const snap = st.trunkSnap;
    const calls = (snap && snap.calls) || [];
    const act = calls.find((c) => c && c.active && !c.enc) || null;
    const audioRecent = st.trunkAudioAt > 0 && now - st.trunkAudioAt < VOICE_RECENT_MS;
    const vuRecent = Boolean(st.trunkVu && st.trunkVu.key) && st.trunkVu.db > -45 && now - st.trunkVuAt < VOICE_RECENT_MS;
    const voice = st.trunkRunning && (Boolean(act) || audioRecent || vuRecent);
    let c = act;
    if (!c && snap && snap.playing) c = calls.find((x) => x && x.key === snap.playing) || null;
    if (!c && st.trunkVu && st.trunkVu.key) c = calls.find((x) => x && x.key === st.trunkVu.key) || null;
    const tg = c && c.tg != null ? String(c.tg) : "";
    return {
      running: Boolean(st.trunkRunning), activeMode: st.activeMode,
      voice: Boolean(voice), callActive: Boolean(act), audioRecent, vuRecent,
      tg, tgName: tg ? (st.tgNames[tg] || (c && c.tgLabel) || "") : "",
      locked: trunkLocked(), proto: st.trunkProto, hz: st.trunkHz,
      audioCount: st.trunkAudioCount,
    };
  }

  function buildTrunkPrefs() {
    return { mute: Array.from(st.trunkSkip), hold: st.trunkHold || "", prio: [] };
  }

  function openTrunked(opts) {
    opts = opts || {};
    if (Number.isFinite(opts.hz) && opts.hz > 0) st.trunkHz = opts.hz;
    if (opts.label) st.trunkSysLabel = String(opts.label);
    if (opts.fromSearch) st.tgNames = {};
    const ccs = Array.isArray(opts.ccs) ? opts.ccs.filter((c) => Number.isFinite(c) && c > 0) : [];
    st.trunkSite = (ccs.length || opts.sysId != null || opts.site || opts.proto) ? { proto: opts.proto || "", site: opts.site || "", system: opts.system || "", sysId: opts.sysId, ccs, inputMhz: opts.inputMhz || null } : null;
    st.trunkCcIdx = Math.max(0, ccs.indexOf(st.trunkHz));
    st.trunkAltNote = "";
    if (opts.proto || opts.mode) {
      const u = String(opts.proto || opts.mode).toUpperCase();
      if (/P25/.test(u)) st.trunkProto = "P25";
      else if (/DMR|MOTOTRBO|CAP/.test(u)) st.trunkProto = "DMR";
      else if (/NXDN/.test(u)) st.trunkProto = "NXDN";
      else if (/TETRA/.test(u)) st.trunkProto = "TETRA";
      else if (/SMART|TYPE II|MOTO/.test(u)) st.trunkProto = "SMARTNET";
      else if (/EDACS/.test(u)) st.trunkProto = "EDACS";
      else if (/LTR/.test(u)) st.trunkProto = "LTR";
      else if (/MPT/.test(u)) st.trunkProto = "MPT1327";
      else st.trunkProto = "AUTO";
    }
    if (Array.isArray(opts.tgs)) {
      for (const t of opts.tgs) {
        if (t && t[0] != null && t[1]) st.tgNames[String(t[0])] = String(t[1]);
      }
    }
    const h = host();
    // GS-243: Scan Bank mixed scanning starts the decoder in the background without leaving the user's tab.
    if (!(opts.background) && h && h.showTab) h.showTab("trunked");
    prefetch();
    if (h && h.hasDevice && h.hasDevice()) {
      startTrunked({ unmute: true });
    } else {
      st.trunkNotice = "Tuned TRUNKED to " + fmtMhz(st.trunkHz) + " MHz. No SDR connected yet: connect a HackRF or RTL-SDR, then press START DISPATCH.";
      renderTrunked();
    }
  }

  function pickControlChannel(hz) {
    if (!Number.isFinite(hz) || hz <= 0) return;
    st.trunkHz = hz;
    if (st.trunkSite) st.trunkCcIdx = Math.max(0, st.trunkSite.ccs.indexOf(hz));
    st.trunkAltNote = "";
    startTrunked({ unmute: true });
  }

  // ------------------------------------------------------------------ ATSC Digital TV Actions
  function atscChannelObj(ch) {
    return ATSC_CHANNELS.find((c) => c.ch === Number(ch)) || ATSC_CHANNELS[6]; // default Ch 8
  }

  async function tuneAtscChannel(ch, keepScan) {
    if (!keepScan) { stopAtscScan(); st.atscScanNote = ""; }
    const c = atscChannelObj(ch);
    st.atscCh = c.ch;
    st.trunkRunning = false;
    st.satRunning = false;
    st.atscRunning = true;
    st.activeMode = "atsc";
    st.atscLastStill = null;

    const h = host();
    const hasDev = h && h.hasDevice && h.hasDevice();
    const isHr = h && h.isHackrf && h.isHackrf();
    const rate = isHr ? 8.0e6 : 2.4e6;
    if (hasDev && h.tune) {
      await h.tune(c.center, { rate, center: c.center, mode: "WFM", quiet: true });
    }
    ensureWorker();
    postWorker({ type: "mode", mode: "atsc", rate, centerHz: c.center, audioOn: false });
    if (!keepScan && h && h.log) h.log("ATSC Digital TV tuned RF Ch " + c.ch + " (" + (c.center / 1e6).toFixed(1) + " MHz)");
    renderAll();
  }

  function stopAtsc() {
    stopAtscScan();
    st.atscRunning = false;
    if (st.activeMode === "atsc") {
      st.activeMode = "idle";
      if (st.worker) postWorker({ type: "mode", mode: "idle" });
    }
    renderAll();
  }

  function updateFoundAtscFromSnap(snap) {
    if (!snap || !Array.isArray(snap.stations)) return;
    let changed = false;
    for (const s of snap.stations) {
      if (!s || !s.ch) continue;
      if (!s.pilotOk && !(s.subs && s.subs.length)) continue;
      const subs = (s.subs || []).map((sub) => ({
        key: sub.key,
        num: (sub.major || s.ch) + "." + (sub.minor || 1),
        name: sub.name || ("Ch " + s.ch),
        program: sub.program,
        now: sub.now ? sub.now.title : "",
        next: sub.next ? sub.next.title : "",
        video: sub.video || "",
      }));
      const entry = {
        ch: s.ch,
        center: s.centerHz || atscChannelObj(s.ch).center,
        band: s.band || atscChannelObj(s.ch).band,
        pilotDb: Number.isFinite(s.pilotDb) ? Math.round(s.pilotDb * 10) / 10 : 0,
        snrDb: Number.isFinite(s.snrDb) ? Math.round(s.snrDb * 10) / 10 : null,
        name: s.tvName || (subs[0] ? subs[0].name : ("RF Ch " + s.ch)),
        subs,
        lastMs: Date.now(),
      };
      const idx = st.atscFound.findIndex((x) => x.ch === s.ch);
      if (idx >= 0) st.atscFound[idx] = entry;
      else st.atscFound.push(entry);
      changed = true;
    }
    if (changed) {
      st.atscFound.sort((a, b) => a.ch - b.ch);
      saveFoundAtsc();
    }
  }

  function startAtscScan(priorityChs) {
    if (st.atscScanning) { stopAtscScan(); if (!Array.isArray(priorityChs) || !priorityChs.length) return; }
    const priSet = new Set((Array.isArray(priorityChs) ? priorityChs : []).map(Number).filter((x) => x >= 2 && x <= 36));
    const scanOrder = priSet.size
      ? ATSC_CHANNELS.filter((c) => priSet.has(c.ch)).concat(ATSC_CHANNELS.filter((c) => !priSet.has(c.ch)))
      : ATSC_CHANNELS;
    st.atscScanning = true;
    st.atscScanIdx = -1;
    st.atscScanRunId += 1;
    const runId = st.atscScanRunId;
    st.atscScanNote = priSet.size ? "Scanning " + priSet.size + " local tower channel(s) first, then RF Ch 2–36…" : "Starting US ATSC scan (RF Ch 2–36)…";
    ensureWorker();
    const step = async () => {
      if (!st.atscScanning || st.atscScanRunId !== runId) return;
      st.atscScanIdx += 1;
      if (st.atscScanIdx >= scanOrder.length) {
        st.atscScanning = false;
        st.atscScanNote = "Scan complete · " + st.atscFound.length + " channel" + (st.atscFound.length === 1 ? "" : "s") + " found.";
        renderAll();
        return;
      }
      const c = scanOrder[st.atscScanIdx];
      st.atscScanNote = "Scanning RF Ch " + c.ch + " (" + (c.center / 1e6).toFixed(1) + " MHz · " + c.band + ") · " + (st.atscScanIdx + 1) + "/" + scanOrder.length;
      await tuneAtscChannel(c.ch, true);
      if (!st.atscScanning || st.atscScanRunId !== runId) return;
      const h = host();
      const dwell = (h && h.hasDevice && h.hasDevice()) ? 2200 : 250;
      st.atscScanTimer = setTimeout(() => {
        if (!st.atscScanning || st.atscScanRunId !== runId) return;
        // If pilot locked on this channel, linger 2.5s extra to capture PSIP virtual channels
        const cur = st.atscSnap && (st.atscSnap.stations || []).find((x) => x.ch === c.ch);
        if (cur && cur.pilotOk && (!cur.subs || !cur.subs.length)) {
          st.atscScanNote = "Pilot locked on RF Ch " + c.ch + " — reading PSIP guide…";
          renderTvSats();
          st.atscScanTimer = setTimeout(step, 2600);
        } else {
          step();
        }
      }, dwell);
    };
    step();
    renderAll();
  }

  function stopAtscScan() {
    // GS-245: a stopped scan never leaves "Scanning RF Ch 34 ... 33/35" stuck on the TV tab.
    if (st.atscScanning) st.atscScanNote = "";
    st.atscScanning = false;
    clearTimeout(st.atscScanTimer);
    st.atscScanTimer = 0;
  }

  // ------------------------------------------------------------------ GS-245: live ATSC signal telemetry
  function atscSignalNow() {
    const snap = st.atscSnap;
    if (!snap || !st.atscRunning) return null;
    const row = (snap.stations || []).find((x) => x && x.ch === st.atscCh) || null;
    const here = snap.here && snap.here.ch === st.atscCh ? snap.here : null;
    if (!row && !here) return { ch: st.atscCh, pilotOk: false, none: true };
    const out = Object.assign({}, row || {}, here || {});
    if (row) {
      out.rs = row.rs; out.packets = row.packets; out.badPackets = row.badPackets;
      out.subs = row.subs; out.tvName = row.tvName || out.tvName;
      if (!Number.isFinite(out.snrDb) && Number.isFinite(row.snrDb)) out.snrDb = row.snrDb;
      if (!Number.isFinite(out.sliceSnrDb) && Number.isFinite(row.sliceSnrDb)) out.sliceSnrDb = row.sliceSnrDb;
      if (here) out.pilotOk = here.pilotOk;
    }
    out.capability = snap.capability;
    return out;
  }
  function dbTxt(v, signed) {
    if (!Number.isFinite(v)) return "—";
    return (signed && v > 0 ? "+" : "") + v.toFixed(1) + " dB";
  }
  function atscStatusText() {
    const c = atscChannelObj(st.atscCh);
    if (!st.atscRunning) return "Pick a channel or click SCAN CHANNELS to watch Digital TV";
    const sig = atscSignalNow();
    if (!sig || sig.none) return "Tuning RF Ch " + c.ch + " (" + (c.center / 1e6).toFixed(1) + " MHz)…";
    const name = sig.tvName ? " · " + sig.tvName : "";
    if (Number.isFinite(sig.snrDb) && (sig.sync || sig.syncMs > 0)) return "RF Ch " + c.ch + name + " · SNR " + sig.snrDb.toFixed(1) + " dB";
    if (sig.pilotOk) return "RF Ch " + c.ch + name + " · Pilot Locked";
    return "RF Ch " + c.ch + name + " · Searching 8-VSB pilot…";
  }
  function atscMeterHtml() {
    const sig = atscSignalNow();
    const h = host();
    const hasDev = Boolean(h && h.hasDevice && h.hasDevice());
    let pilot = NaN, top = NaN, snr = NaN, level = 0, state = "idle", note = "";
    if (!st.atscRunning) { note = hasDev ? "TV stopped" : "Connect your SDR to receive TV"; }
    else if (!sig || sig.none) { state = "search"; note = "Waiting for samples…"; }
    else {
      pilot = sig.pilotDb; top = sig.topDb;
      snr = Number.isFinite(sig.snrDb) ? sig.snrDb : sig.sliceSnrDb;
      if (Number.isFinite(snr) && snr >= 15) state = "video";
      else if (sig.pilotOk) state = "pilot";
      else state = "search";
      if (Number.isFinite(snr)) level = Math.max(0, Math.min(100, (snr / 25) * 100));
      else if (sig.pilotOk && Number.isFinite(pilot)) level = Math.max(0, Math.min(100, (pilot / 20) * 100));
      else if (Number.isFinite(top)) level = Math.max(0, Math.min(100, (top / 20) * 100));
      if (sig.capability === "pilot") note = "Pilot detect only (video needs HackRF 8 MS/s)";
      else if (state === "video") note = "Strong enough for video";
      else if (state === "pilot") note = "Pilot locked · video needs ~15 dB SNR";
      else note = "Aim antenna / raise gain · video needs ~15 dB SNR";
    }
    const rs = sig && sig.rs ? sig.rs : null;
    const rsTxt = rs ? (rs.ok || 0) + " ok · " + (rs.corrected || 0) + " fixed · " + (rs.failed || 0) + " bad" : "—";
    const pkTxt = sig && Number.isFinite(sig.packets) ? String(sig.packets) + (sig.badPackets ? " (" + sig.badPackets + " bad)" : "") : "—";
    return '<div class="gsr-tv-meter is-' + state + '" data-tv-meter>' +
      '<div class="gsr-tv-meter-top"><span>SIGNAL · RF Ch ' + st.atscCh + '</span><b data-tv-meter-note>' + esc(note) + "</b></div>" +
      '<div class="gsr-tv-sigbar" role="meter" aria-label="ATSC signal strength" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(level) + '"><i style="width:' + level.toFixed(0) + '%"></i><em class="gsr-tv-sigmark" title="~15 dB SNR needed for video"></em></div>' +
      '<div class="gsr-tv-meter-grid">' +
        "<span>PILOT <b>" + (sig && sig.pilotOk ? dbTxt(pilot, true) : "—") + "</b></span>" +
        "<span>CHANNEL <b>" + dbTxt(top, true) + "</b></span>" +
        "<span>8-VSB SNR <b>" + dbTxt(snr, false) + "</b></span>" +
        "<span>SYNC <b>" + (sig && (sig.sync || sig.syncMs > 0) ? "YES" : "NO") + "</b></span>" +
        "<span>RS <b>" + esc(rsTxt) + "</b></span>" +
        "<span>PACKETS <b>" + esc(pkTxt) + "</b></span>" +
      "</div></div>";
  }
  function atscRxControlsHtml() {
    const h = host();
    const amp = h && h.ampInfo ? h.ampInfo() : { supported: false, on: false, pref: true };
    const g = h && h.gainInfo ? h.gainInfo() : { pct: 62, text: "" };
    const isHr = Boolean(h && h.isHackrf && h.isHackrf());
    const hasDev = Boolean(h && h.hasDevice && h.hasDevice());
    const ampOn = Boolean(amp.pref);
    return '<div class="gsr-tv-rx" data-tv-rx>' +
      '<button type="button" class="gsr-btn gsr-xs gsr-tv-amp' + (ampOn ? " is-on" : "") + '" data-mayhem="tv-amp" aria-pressed="' + (ampOn ? "true" : "false") + '" title="HackRF +14 dB RF amplifier (on by default for Digital TV)"' + (hasDev && !isHr ? " disabled" : "") + ">RF AMP: " + (ampOn ? "ON" : "OFF") + "</button>" +
      '<label class="gsr-tv-gain"><span>GAIN <b data-tv-gainv>' + esc(g.text || g.pct + "%") + '</b></span><input type="range" min="0" max="100" step="1" value="' + g.pct + '" data-tv-gain aria-label="Receiver gain"></label>' +
      '<button type="button" class="gsr-btn gsr-xs" data-mayhem="tv-waterfall" title="Show the live spectrum and waterfall in SDR Workbench">SHOW WATERFALL</button>' +
    "</div>";
  }
  function updateAtscMetersDom() {
    const html = atscMeterHtml();
    for (const el of Array.from(document.querySelectorAll("[data-tv-meter]"))) {
      if (el.closest("#sdr-tv-popup") && st.tvPop && st.tvPop.hidden) continue;
      el.outerHTML = html;
    }
    const h = host();
    const g = h && h.gainInfo ? h.gainInfo() : null;
    const amp = h && h.ampInfo ? h.ampInfo() : null;
    const isHr = Boolean(h && h.isHackrf && h.isHackrf());
    const hasDev = Boolean(h && h.hasDevice && h.hasDevice());
    for (const rx of document.querySelectorAll("[data-tv-rx]")) {
      const sl = rx.querySelector("[data-tv-gain]");
      if (g && sl && document.activeElement !== sl) sl.value = String(g.pct);
      const gv = rx.querySelector("[data-tv-gainv]");
      if (g && gv) gv.textContent = g.text || g.pct + "%";
      const ab = rx.querySelector('[data-mayhem="tv-amp"]');
      if (ab && amp) {
        const on = Boolean(amp.pref);
        ab.textContent = "RF AMP: " + (on ? "ON" : "OFF");
        ab.setAttribute("aria-pressed", on ? "true" : "false");
        ab.classList.toggle("is-on", on);
        ab.disabled = hasDev && !isHr;
      }
    }
  }
  function showWaterfallFromTv() {
    const h = host();
    if (h && h.openWorkbenchTab) h.openWorkbenchTab("tuner");
    else if (h && h.showTab) h.showTab("tuner");
    const wb = document.getElementById("sdr-workbench");
    if (!st.tvPop || st.tvPop.hidden) openTvPopup();
    const pop = st.tvPop;
    if (wb && pop && window.innerWidth > 800 && !pop.classList.contains("gsa-dragged")) placeTvPopupBeside(wb);
  }

  function drawAtscStill(m) {
    if (!m || !m.rgba || !m.w || !m.h) return;
    if (st.atscSelectedSub && m.key && m.key !== st.atscSelectedSub) return;
    for (const cv of document.querySelectorAll("[data-mayhem-tv-canvas]")) {
      if (cv.width !== m.w || cv.height !== m.h) {
        cv.width = m.w;
        cv.height = m.h;
      }
      const ctx = cv.getContext("2d");
      if (!ctx) continue;
      const img = new ImageData(new Uint8ClampedArray(m.rgba), m.w, m.h);
      ctx.putImageData(img, 0, 0);
    }
  }

  // ------------------------------------------------------------------ Pop-Out TV Viewer & Full Screen
  function buildTvPopup() {
    if (st.tvPop) return st.tvPop;
    const pop = document.createElement("section");
    pop.id = "sdr-tv-popup";
    pop.className = "gsr-wb gsr-tvpop";
    pop.hidden = true;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Digital TV Viewer");
    pop.setAttribute("data-map-popup", "");
    pop.innerHTML =
      '<header class="gsr-wb-head">' +
        '<div class="gsr-wb-title"><strong>DIGITAL TV VIEWER</strong><span class="gsr-tv-sub" data-tvpop-sub>ATSC · RF Ch 8</span></div>' +
        '<div class="gsr-wb-acts">' +
          '<button type="button" class="gsr-btn gsr-xs gsr-wb-mute" data-tvpop="mute" aria-pressed="true" title="Unmute audio">AUDIO MUTED</button>' +
          '<button type="button" class="gsr-wb-min" data-tvpop="min" aria-label="Minimize Digital TV" aria-expanded="true" title="Minimize">−</button>' +
          '<button type="button" class="gsr-wb-close" data-tvpop="close" aria-label="Close Digital TV">×</button>' +
        '</div>' +
      '</header>' +
      '<div class="gsr-tvpop-body">' +
        '<div class="gsr-tv-stage" data-tv-fs-wrap>' +
          '<canvas class="gsr-tv-canvas" data-mayhem-tv-canvas width="640" height="360"></canvas>' +
          '<div class="gsr-tv-osd" data-tvpop-osd>Tune or scan an ATSC channel to watch</div>' +
          '<div class="gsr-tv-fsbar">' +
            '<button type="button" class="gsr-btn gsr-xs" data-mayhem="tv-fs">FULL SCREEN</button>' +
            '<button type="button" class="gsr-btn gsr-xs" data-mayhem="tv-scan-btn">SCAN CHANNELS</button>' +
          '</div>' +
        '</div>' +
        '<div data-tvpop-meter>' + atscMeterHtml() + '</div>' +
        atscRxControlsHtml() +
        '<div class="gsr-tv-subs" data-tvpop-subs></div>' +
        '<div class="gsr-tv-scan" data-tvpop-scan hidden></div>' +
      '</div>';
    // GS-245: a real floating window on <body>, not inside the stage / SDR Workbench box.
    document.body.appendChild(pop);
    st.tvPop = pop;
    pop.addEventListener("click", onClick);
    pop.addEventListener("input", onTvGainInput);
    pop.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); closeTvPopup(); } });
    pop.querySelector(".gsr-wb-head").addEventListener("click", (e) => {
      if (pop.classList.contains("is-min") && !e.target.closest("button")) setTvPopupMin(false);
    });
    if (root.GsaDragPopups && root.GsaDragPopups.attach) root.GsaDragPopups.attach(pop);
    if (root.GsaFullscreenPopups && root.GsaFullscreenPopups.attach) root.GsaFullscreenPopups.attach(pop);
    syncTvMuteButtons();
    return pop;
  }

  // GS-245: put Pop-Out TV beside SDR Workbench (left of it when there is room, else right),
  // so it never covers the TUNER & WATERFALL view. Skipped once the user has dragged it.
  function placeTvPopupBeside(wb) {
    const pop = st.tvPop;
    if (!pop || pop.classList.contains("gsa-popup-fs")) return;
    // Docked Digital TV stays in the one-page flow.
    if (pop.classList.contains("sdr-onepage-popup")) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    pop.style.setProperty("position", "fixed", "important");
    pop.style.setProperty("right", "auto", "important");
    pop.style.setProperty("bottom", "auto", "important");
    if (vw <= 800) {
      pop.style.setProperty("left", "6px", "important");
      pop.style.setProperty("top", "6px", "important");
      pop.style.setProperty("width", (vw - 12) + "px", "important");
      return;
    }
    const gap = 12;
    let wbr = wb && !wb.hidden ? wb.getBoundingClientRect() : null;
    const want = Math.min(600, vw - 24);
    pop.style.removeProperty("width");
    let left = gap, top = wbr ? Math.max(gap, wbr.top) : 64;
    if (wbr) {
      const spaceLeft = wbr.left - gap * 2;
      const spaceRight = vw - wbr.right - gap * 2;
      if (spaceLeft >= 380) {
        const w = Math.min(want, spaceLeft);
        pop.style.setProperty("width", Math.round(w) + "px", "important");
        left = wbr.left - gap - w;
      } else if (spaceRight >= 380) {
        const w = Math.min(want, spaceRight);
        pop.style.setProperty("width", Math.round(w) + "px", "important");
        left = wbr.right + gap;
      } else {
        pop.style.setProperty("width", Math.round(want) + "px", "important");
        left = gap;
      }
    } else {
      pop.style.setProperty("width", Math.round(want) + "px", "important");
      left = Math.max(gap, (vw - want) / 2 - 120);
    }
    const ph = pop.getBoundingClientRect().height || 420;
    if (top + ph > vh - gap) top = Math.max(gap, vh - gap - ph);
    pop.style.setProperty("left", Math.round(Math.max(gap, left)) + "px", "important");
    pop.style.setProperty("top", Math.round(top) + "px", "important");
  }

  function openTvPopup() {
    const pop = buildTvPopup();
    pop.hidden = false;
    pop.classList.remove("is-min");
    if (!pop.classList.contains("gsa-dragged")) placeTvPopupBeside(document.getElementById("sdr-workbench"));
    renderTvPopup();
    if (st.atscLastStill) drawAtscStill(st.atscLastStill);
  }

  function closeTvPopup() {
    if (!st.tvPop) return;
    if (st.tvPop.classList.contains("gsa-popup-fs") && root.GsaFullscreenPopups) root.GsaFullscreenPopups.exit();
    st.tvPop.hidden = true;
    st.tvPop.classList.remove("is-min");
  }

  function setTvPopupMin(on) {
    const pop = buildTvPopup();
    on = Boolean(on);
    if (on && pop.classList.contains("gsa-popup-fs") && root.GsaFullscreenPopups) root.GsaFullscreenPopups.exit();
    pop.classList.toggle("is-min", on);
    const b = pop.querySelector('[data-tvpop="min"]');
    if (b) { b.textContent = on ? "+" : "−"; b.setAttribute("aria-expanded", on ? "false" : "true"); }
  }

  function toggleTvFullscreen(btn) {
    const wrap = (btn && btn.closest("[data-tv-fs-wrap]")) || document.querySelector("[data-tv-fs-wrap]");
    if (!wrap) return;
    const isFs = Boolean(document.fullscreenElement === wrap || wrap.classList.contains("is-tv-fs"));
    if (isFs) {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      wrap.classList.remove("is-tv-fs");
      st.tvFsActive = false;
      syncTvFsButtons();
      return;
    }
    if (wrap.requestFullscreen) {
      wrap.requestFullscreen().then(() => {
        st.tvFsActive = true;
        syncTvFsButtons();
      }).catch(() => {
        wrap.classList.add("is-tv-fs");
        st.tvFsActive = true;
        syncTvFsButtons();
      });
    } else {
      wrap.classList.add("is-tv-fs");
      st.tvFsActive = true;
      syncTvFsButtons();
    }
  }

  function syncTvFsButtons() {
    for (const b of document.querySelectorAll('[data-mayhem="tv-fs"]')) {
      const wrap = b.closest("[data-tv-fs-wrap]");
      const active = Boolean(wrap && (document.fullscreenElement === wrap || wrap.classList.contains("is-tv-fs")));
      b.textContent = active ? "EXIT FULL SCREEN" : "FULL SCREEN";
    }
  }

  document.addEventListener("fullscreenchange", () => {
    st.tvFsActive = Boolean(document.fullscreenElement);
    syncTvFsButtons();
  });

  function syncTvMuteButtons() {
    const h = host();
    const muted = h && h.isMuted ? h.isMuted() : true;
    const hasDev = h && h.hasDevice ? h.hasDevice() : false;
    const label = muted ? "AUDIO MUTED" : "AUDIO ON";
    for (const b of document.querySelectorAll('[data-tvpop="mute"]')) {
      b.textContent = label;
      b.setAttribute("aria-pressed", muted ? "true" : "false");
      b.classList.toggle("is-audio-on", !muted);
      b.disabled = !hasDev;
    }
  }

  // ------------------------------------------------------------------ Satellite Actions & Image Canvas
  function ensureSatCanvas(w, h) {
    if (!st.satCanvasBuf) {
      st.satCanvasBuf = document.createElement("canvas");
      st.satCanvasBuf.width = w;
      st.satCanvasBuf.height = h;
      const ctx = st.satCanvasBuf.getContext("2d");
      if (ctx) { ctx.fillStyle = "#060b12"; ctx.fillRect(0, 0, w, h); }
    }
    return st.satCanvasBuf;
  }

  function clearSatCanvas() {
    st.satLines = 0;
    st.satCanvasBuf = null;
    for (const cv of document.querySelectorAll("[data-mayhem-sat-canvas]")) {
      const ctx = cv.getContext("2d");
      if (ctx) { ctx.fillStyle = "#060b12"; ctx.fillRect(0, 0, cv.width, cv.height); }
    }
  }

  function blitSatToDom() {
    if (!st.satCanvasBuf) return;
    for (const cv of document.querySelectorAll("[data-mayhem-sat-canvas]")) {
      if (cv.width !== st.satCanvasBuf.width || cv.height !== st.satCanvasBuf.height) {
        cv.width = st.satCanvasBuf.width;
        cv.height = st.satCanvasBuf.height;
      }
      const ctx = cv.getContext("2d");
      if (ctx) ctx.drawImage(st.satCanvasBuf, 0, 0);
    }
  }

  function drawAptRow(row, line) {
    if (!row || !row.length) return;
    const w = row.length;
    const cv = ensureSatCanvas(w, Math.max(300, (line || 0) + 1));
    if (cv.width !== w || (line || 0) >= cv.height) {
      const next = document.createElement("canvas");
      next.width = w;
      next.height = Math.max(cv.height, (line || 0) + 120);
      const nctx = next.getContext("2d");
      if (nctx) { nctx.fillStyle = "#060b12"; nctx.fillRect(0, 0, next.width, next.height); nctx.drawImage(cv, 0, 0); }
      st.satCanvasBuf = next;
    }
    const ctx = st.satCanvasBuf.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(w, 1);
    for (let i = 0; i < w; i++) {
      const v = row[i];
      img.data[i * 4] = v;
      img.data[i * 4 + 1] = v;
      img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, line || st.satLines);
    st.satLines += 1;
    st.satStatsText = "APT · " + st.satLines + " lines received";
    blitSatToDom();
  }

  function drawLrptStrip(m) {
    if (!m || !m.pixels) return;
    const w = 1568;
    const y = Math.max(0, m.line || 0);
    const cv = ensureSatCanvas(w, Math.max(320, y + 64));
    if (y + 16 >= cv.height) {
      const next = document.createElement("canvas");
      next.width = w;
      next.height = y + 160;
      const nctx = next.getContext("2d");
      if (nctx) { nctx.fillStyle = "#060b12"; nctx.fillRect(0, 0, next.width, next.height); nctx.drawImage(cv, 0, 0); }
      st.satCanvasBuf = next;
    }
    const ctx = st.satCanvasBuf.getContext("2d");
    if (!ctx) return;
    const x0 = m.x || 0;
    const px = m.pixels;
    const stripW = Math.min(px.length >> 3, w - x0);
    if (stripW <= 0) return;
    const img = ctx.createImageData(stripW, 8);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < stripW; c++) {
        const v = px[r * stripW + c] || 0;
        const idx = (r * stripW + c) * 4;
        img.data[idx] = v; img.data[idx + 1] = v; img.data[idx + 2] = v; img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, x0, y);
    st.satLines = Math.max(st.satLines, y + 8);
    blitSatToDom();
  }

  function drawSstvRows(m) {
    if (!m || !m.rows || !m.width || !m.height) return;
    const cv = ensureSatCanvas(m.width, m.height);
    if (cv.width !== m.width || cv.height !== m.height) {
      cv.width = m.width;
      cv.height = m.height;
    }
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const rowCount = Math.max(1, Math.floor(m.rows.length / (m.width * 4)));
    const img = new ImageData(new Uint8ClampedArray(m.rows), m.width, rowCount);
    ctx.putImageData(img, 0, m.y || 0);
    st.satLines = Math.max(st.satLines, (m.y || 0) + rowCount);
    st.satStatsText = "SSTV (" + (m.mode || "auto") + ") · line " + st.satLines + "/" + m.height;
    blitSatToDom();
  }

  async function startSat() {
    stopAtscScan();
    st.trunkRunning = false;
    st.atscRunning = false;
    st.satRunning = true;
    st.activeMode = st.satMode;
    const rate = 1_920_000;
    const offsetHz = 120_000;
    const center = st.satHz - offsetHz;
    const h = host();
    if (h && h.hasDevice && h.hasDevice() && h.tune) {
      await h.tune(st.satHz, { rate, center, mode: "NFM", quiet: true });
    }
    const muted = h && h.isMuted ? h.isMuted() : true;
    ensureWorker();
    postWorker({
      type: "mode",
      mode: st.satMode,
      rate,
      centerHz: center,
      offsetHz,
      audioOn: !muted,
    });
    if (h && h.log) h.log("Satellite decoder started: " + st.satMode.toUpperCase() + " at " + fmtMhz(st.satHz) + " MHz");
    renderAll();
  }

  function stopSat() {
    st.satRunning = false;
    if (st.activeMode === st.satMode || ["apt", "lrpt", "sstv", "g3ruh", "geoscan"].includes(st.activeMode)) {
      st.activeMode = "idle";
      if (st.worker) postWorker({ type: "mode", mode: "idle" });
    }
    renderAll();
  }

  function saveSatPng() {
    if (!st.satCanvasBuf) return;
    const a = document.createElement("a");
    a.download = "sdr-sat-" + st.satMode + "-" + Date.now() + ".png";
    a.href = st.satCanvasBuf.toDataURL("image/png");
    a.click();
  }

  // ------------------------------------------------------------------ Rendering
  function statusPillHtml(running) {
    if (running) return '<span class="gsr-dec-pill is-live">DECODING LIVE</span>';
    if (st.cacheState === "cached" || st.workerReady) return '<span class="gsr-dec-pill is-cached">DECODER CACHED · READY</span>';
    if (st.cacheState === "caching") return '<span class="gsr-dec-pill">CACHING DECODER…</span>';
    return '<span class="gsr-dec-pill">READY</span>';
  }

  function updateTrunkVuDom() {
    const el = document.querySelector("[data-mayhem-vu]");
    if (!el) return;
    const pct = Math.max(0, Math.min(100, Math.round((st.trunkVu.db + 65) * 1.8)));
    el.style.width = pct + "%";
  }

  function renderTrunked() {
    const pane = document.querySelector('#sdr-workbench [data-gsr-pane="trunked"]');
    if (!pane || pane.hidden) return;
    const h = host();
    const hasDev = h && h.hasDevice && h.hasDevice();
    const isHr = h && h.isHackrf && h.isHackrf();
    const snap = st.trunkSnap;
    const systems = (snap && snap.systems) || [];
    const calls = (snap && snap.calls) || [];
    const activeCall = calls.find((c) => c.active) || calls[0] || null;
    const encSkipped = calls.filter((c) => c.enc).length;

    const site = st.trunkSite;
    const ccHtml = site && site.ccs && site.ccs.length
      ? '<div class="gsr-mayhem-ccs" data-mayhem-ccs><span class="gsr-hint">CONTROL CHANNELS:</span> ' + site.ccs.slice(0, 24).map((c, i) =>
          '<button type="button" class="gsr-btn gsr-xs' + (Math.abs(c - st.trunkHz) < 600 ? " is-on gsr-primary" : "") + '" data-mayhem="trunk-cc" data-hz="' + c + '" title="' + (i === 0 ? "Primary control channel" : "Alternate control channel") + '">' + (i === 0 ? "CC " : "ALT ") + esc(fmtMhz(c)) + "</button>").join(" ") + "</div>"
      : "";
    const protoOpts = TRUNK_PROTOS.map(([v, lbl]) =>
      '<option value="' + esc(v) + '"' + (st.trunkProto === v ? " selected" : "") + ">" + esc(lbl) + "</option>"
    ).join("");

    const sysHtml = systems.length
      ? systems.slice(0, 6).map((s) =>
          '<span class="gsr-mayhem-chip"><b>' + esc(s.proto || "SYS") + "</b> " + esc(s.label || ("ID " + s.sysId)) + (s.trunk ? " · " + esc(s.trunk) : "") + " · " + (s.grants || 0) + " grants</span>"
        ).join("")
      : '<span class="gsr-hint">' + (st.trunkRunning ? (hasDev ? "Listening for P25 / DMR / NXDN / TETRA / Smartnet control channel…" : "Connect a HackRF or RTL-SDR to feed live IQ into the decoder.") : "Enter a control channel or click TUNE on any trunked row in Frequency Search.") + "</span>";

    const logRows = st.trunkLog.length
      ? st.trunkLog.slice(0, 40).map((r) => {
          const held = st.trunkHold && st.trunkHold === r.tg;
          const skipped = st.trunkSkip.has(r.tg);
          return '<tr class="' + (r.active ? "is-live" : "") + (r.enc ? " is-enc" : "") + '">' +
            "<td>" + esc(r.t) + "</td>" +
            "<td><b>" + esc(r.tg || "—") + "</b>" + (r.tgName ? '<div class="gsr-sub">' + esc(r.tgName) + "</div>" : "") + "</td>" +
            "<td>" + esc(r.proto || "—") + (r.enc ? ' <span class="gsr-enc-tag">ENC SKIP</span>' : "") + "</td>" +
            "<td>" + (r.hz ? esc(fmtMhz(r.hz)) : "—") + "</td>" +
            "<td>" + (r.tg ? '<button type="button" class="gsr-btn gsr-xs' + (held ? " is-on" : "") + '" data-mayhem="tg-hold" data-tg="' + esc(r.tg) + '">' + (held ? "HELD" : "HOLD") + '</button> <button type="button" class="gsr-btn gsr-xs' + (skipped ? " gsr-warn" : "") + '" data-mayhem="tg-skip" data-tg="' + esc(r.tg) + '">' + (skipped ? "UNSKIP" : "SKIP") + "</button>" : "") + "</td>" +
          "</tr>";
        }).join("")
      : '<tr><td colspan="5" class="gsr-empty">No trunked calls decoded yet.</td></tr>';

    pane.innerHTML =
      '<div class="gsr-dec-card">' +
        '<div class="gsr-dec-head"><strong>TRUNKED RADIO (DISPATCH)</strong>' + statusPillHtml(st.trunkRunning) + "</div>" +
        (st.trunkSysLabel ? '<div class="gsr-mayhem-syslbl">Selected: <b>' + esc(st.trunkSysLabel) + "</b>" + (site && site.proto ? " · " + esc(site.proto) : "") + (site && site.sysId != null && site.sysId !== "" ? " · Site ID " + esc(site.sysId) : "") + (Object.keys(st.tgNames).length ? " · " + Object.keys(st.tgNames).length + " talkgroup names loaded" : "") + (site && site.inputMhz ? " · " + esc(Number(site.inputMhz).toFixed(4)) + " is the repeater input; listening on the downlink " + esc(fmtMhz(st.trunkHz)) + " MHz" : "") + "</div>" : "") +
        (ccHtml) +
        (st.trunkNotice ? '<div class="gsr-mayhem-notice" data-mayhem-notice>' + esc(st.trunkNotice) + "</div>" : "") +
        (st.trunkAltNote ? '<div class="gsr-mayhem-notice">' + esc(st.trunkAltNote) + "</div>" : "") +
        '<div class="gsr-mayhem-form">' +
          '<label class="gsr-field"><span>CONTROL CHANNEL (MHz)</span><input type="text" class="gsr-inp" data-mayhem-in="trunk-hz" value="' + esc(fmtMhz(st.trunkHz)) + '" inputmode="decimal" /></label>' +
          '<label class="gsr-field"><span>SYSTEM</span><select class="gsr-inp" data-mayhem-in="trunk-proto">' + protoOpts + "</select></label>" +
        "</div>" +
        '<div class="gsr-row">' +
          '<button type="button" class="gsr-btn gsr-primary" data-mayhem="trunk-toggle">' + (st.trunkRunning ? "STOP DISPATCH" : "START DISPATCH") + "</button>" +
          '<button type="button" class="gsr-btn" data-mayhem="trunk-clear">CLEAR LOG</button>' +
          (!hasDev ? '<button type="button" class="gsr-btn" data-gsr="connect-sdr">CONNECT SDR</button>' : "") +
        "</div>" +
        '<div class="gsr-mayhem-banner">' +
          '<div class="gsr-mayhem-call">' +
            (activeCall
              ? '<b>ACTIVE CALL:</b> TG ' + esc(activeCall.tg) + (st.tgNames[String(activeCall.tg)] ? " (" + esc(st.tgNames[String(activeCall.tg)]) + ")" : "") + (activeCall.src ? " · UID " + esc(activeCall.src) : "") + (activeCall.enc ? " · ENCRYPTED (SKIPPED)" : "")
              : "<b>VOICE:</b> Waiting for unencrypted grant" + (encSkipped ? " (" + encSkipped + " encrypted skipped)" : "")) +
          "</div>" +
          '<div class="gsr-vu-track"><div class="gsr-vu-fill" data-mayhem-vu></div></div>' +
        "</div>" +
        '<div class="gsr-mayhem-chips">' + sysHtml + "</div>" +
        '<div class="gsr-mayhem-tblwrap"><table class="gsr-table"><thead><tr><th>Time</th><th>Talkgroup</th><th>Mode</th><th>MHz</th><th>Filter</th></tr></thead><tbody>' + logRows + "</tbody></table></div>" +
        '<p class="gsr-hint">Runs 100% locally on your computer in a cached Web Worker (Mayhem Mobile GPL-3.0). ' + (isHr ? "HackRF wide span follows control + voice channels simultaneously." : "HackRF (4+ MHz span) follows wide sites; RTL-SDR (~2.4 MHz) follows calls inside its span.") + " Encrypted calls are detected and skipped automatically.</p>" +
      "</div>";
    updateTrunkVuDom();
  }

  function renderTvSats() {
    const pane = document.querySelector('#sdr-workbench [data-gsr-pane="tvsats"]');
    if (!pane || pane.hidden) return;
    const h = host();
    const hasDev = h && h.hasDevice && h.hasDevice();
    const isHr = h && h.isHackrf && h.isHackrf();
    const running = st.tvSatSub === "tv" ? (st.atscRunning || st.atscScanning) : st.satRunning;

    let body = "";
    if (st.tvSatSub === "tv") {
      const chOpts = ATSC_CHANNELS.map((c) =>
        '<option value="' + c.ch + '"' + (c.ch === st.atscCh ? " selected" : "") + ">RF Ch " + c.ch + " · " + (c.center / 1e6).toFixed(1) + " MHz (" + c.band + ")</option>"
      ).join("");
      const curStation = st.atscSnap && (st.atscSnap.stations || []).find((s) => s.ch === st.atscCh);
      const curSubs = (curStation && curStation.subs) || (st.atscFound.find((x) => x.ch === st.atscCh)?.subs) || [];
      const scanPct = st.atscScanning && st.atscScanIdx >= 0 ? Math.round(((st.atscScanIdx + 1) / ATSC_CHANNELS.length) * 100) : 0;

      const subBtns = curSubs.length
        ? '<div class="gsr-tv-subs">' + curSubs.map((sub) => {
            const num = sub.num || ((sub.major || st.atscCh) + "." + (sub.minor || 1));
            const active = st.atscSelectedSub === sub.key || (!st.atscSelectedSub && curSubs[0] === sub);
            return '<button type="button" class="gsr-btn gsr-xs' + (active ? " gsr-primary" : "") + '" data-mayhem="tv-sub" data-sub="' + esc(sub.key) + '">' + esc(num) + " " + esc(sub.name || "") + "</button>";
          }).join("") + "</div>"
        : "";

      const foundHtml = st.atscFound.length
        ? '<div class="gsr-tv-found">' + st.atscFound.map((f) => {
            const subTxt = (f.subs || []).map((x) => x.num + (x.name ? " " + x.name : "")).slice(0, 4).join(" · ");
            const nowTxt = (f.subs || []).find((x) => x.now)?.now || "";
            return '<div class="gsr-tv-card' + (f.ch === st.atscCh && st.atscRunning ? " is-live" : "") + '">' +
              '<div class="gsr-tv-card-main"><b>RF Ch ' + f.ch + " · " + esc(f.name) + "</b><span>" + (f.center / 1e6).toFixed(1) + " MHz" + (f.snrDb != null ? " · SNR " + f.snrDb + " dB" : " · Pilot " + f.pilotDb + " dB") + "</span></div>" +
              (subTxt ? '<div class="gsr-tv-card-sub">' + esc(subTxt) + "</div>" : "") +
              (nowTxt ? '<div class="gsr-tv-card-epg">NOW: ' + esc(nowTxt) + "</div>" : "") +
              '<button type="button" class="gsr-btn gsr-xs gsr-primary" data-mayhem="tv-watch" data-ch="' + f.ch + '">WATCH</button>' +
            "</div>";
          }).join("") + "</div>"
        : '<div class="gsr-empty">No saved Digital TV channels yet. Click SCAN CHANNELS (2–36) to scan your area.</div>';

      const sigNow = atscSignalNow();
      const osdText = !st.atscRunning && !curStation
        ? "Pick a channel or click SCAN CHANNELS to watch Digital TV"
        : (st.atscRunning ? atscStatusText() : ("RF Ch " + curStation.ch + (curStation.tvName ? " · " + curStation.tvName : "")));
      void sigNow;
      // GS-245: don't rebuild the pane (and drop the drag) while the TV gain slider is being moved.
      const act = document.activeElement;
      if (pane.querySelector("[data-tv-meter]") && act && act.matches && act.matches("[data-tv-gain]") && pane.contains(act)) {
        const osdEl = pane.querySelector(".gsr-tv-osd");
        if (osdEl) osdEl.textContent = osdText;
        updateAtscMetersDom();
        return;
      }

      body =
        '<div class="gsr-mayhem-form">' +
          '<label class="gsr-field"><span>US ATSC CHANNEL (2–36)</span><select class="gsr-inp" data-mayhem-in="atsc-ch">' + chOpts + "</select></label>" +
        "</div>" +
        '<div class="gsr-row">' +
          '<button type="button" class="gsr-btn gsr-primary" data-mayhem="tv-toggle">' + (st.atscRunning && !st.atscScanning ? "STOP TV" : "WATCH CHANNEL") + "</button>" +
          '<button type="button" class="gsr-btn' + (st.atscScanning ? " gsr-warn" : "") + '" data-mayhem="tv-scan-btn">' + (st.atscScanning ? "STOP SCAN" : "SCAN CHANNELS (2–36)") + "</button>" +
          '<button type="button" class="gsr-btn" data-mayhem="tv-popout">POP OUT TV</button>' +
          (!hasDev ? '<button type="button" class="gsr-btn" data-gsr="connect-sdr">CONNECT SDR</button>' : "") +
        "</div>" +
        (st.atscScanning || st.atscScanNote
          ? '<div class="gsr-scan-prog"><div class="gsr-scan-bar" style="width:' + scanPct + '%"></div><span>' + esc(st.atscScanNote) + "</span></div>"
          : "") +
        '<div class="gsr-tv-stage" data-tv-fs-wrap>' +
          '<canvas class="gsr-tv-canvas" data-mayhem-tv-canvas width="640" height="360"></canvas>' +
          '<div class="gsr-tv-osd">' + esc(osdText) + "</div>" +
          '<div class="gsr-tv-fsbar">' +
            '<button type="button" class="gsr-btn gsr-xs" data-mayhem="tv-fs">' + (st.tvFsActive ? "EXIT FULL SCREEN" : "FULL SCREEN") + "</button>" +
            '<button type="button" class="gsr-btn gsr-xs" data-mayhem="tv-popout">POP OUT</button>' +
          "</div>" +
        "</div>" +
        atscMeterHtml() +
        atscRxControlsHtml() +
        subBtns +
        '<div class="gsr-dec-subhead"><span>FOUND CHANNELS (' + st.atscFound.length + ')</span>' + (st.atscFound.length ? '<button type="button" class="gsr-btn gsr-xs" data-mayhem="tv-clear-found">CLEAR SAVED</button>' : "") + "</div>" +
        foundHtml +
        '<div data-gsr-local-tv></div>' +
        '<p class="gsr-hint">Full 6 MHz ATSC 8-VSB demodulation, PSIP guide, and live MPEG-2 I-frame pictures require HackRF (8 MS/s). ' + (hasDev && !isHr ? "RTL-SDR (2.4 MS/s) detects ATSC pilot carriers." : "Frames refresh automatically in the browser worker as MPEG-2 intra-pictures arrive.") + "</p>";
    } else if (st.tvSatSub === "fpv") {
      body = '<div data-gsr-fpv-pane></div>';
    } else {
      const presetsHtml = SAT_PRESETS.map((p) =>
        '<button type="button" class="gsr-btn gsr-xs' + (st.satPreset === p.id ? " gsr-primary" : "") + '" data-mayhem="sat-preset" data-id="' + esc(p.id) + '">' + esc(p.name) + " · " + esc(p.mode.toUpperCase()) + "</button>"
      ).join("");
      const satLogHtml = st.satLog.length
        ? '<ul class="gsr-sat-log">' + st.satLog.slice(0, 20).map((r) => "<li><b>" + esc(r.t) + " [" + esc(r.kind) + "]</b> " + esc(r.text) + "</li>").join("") + "</ul>"
        : "";

      body =
        '<div class="gsr-sat-presets">' + presetsHtml + "</div>" +
        '<div class="gsr-mayhem-form">' +
          '<label class="gsr-field"><span>FREQUENCY (MHz)</span><input type="text" class="gsr-inp" data-mayhem-in="sat-hz" value="' + esc(fmtMhz(st.satHz)) + '" inputmode="decimal" /></label>' +
          '<label class="gsr-field"><span>DECODER</span><select class="gsr-inp" data-mayhem-in="sat-mode">' +
            '<option value="apt"' + (st.satMode === "apt" ? " selected" : "") + ">NOAA APT Weather Image</option>" +
            '<option value="lrpt"' + (st.satMode === "lrpt" ? " selected" : "") + ">Meteor-M LRPT Weather Image</option>" +
            '<option value="sstv"' + (st.satMode === "sstv" ? " selected" : "") + ">ISS / Ham SSTV Image</option>" +
            '<option value="geoscan"' + (st.satMode === "geoscan" ? " selected" : "") + ">Geoscan 9600 FSK</option>" +
            '<option value="g3ruh"' + (st.satMode === "g3ruh" ? " selected" : "") + ">G3RUH 9600 CubeSat Telemetry</option>" +
          "</select></label>" +
        "</div>" +
        '<div class="gsr-row">' +
          '<button type="button" class="gsr-btn gsr-primary" data-mayhem="sat-toggle">' + (st.satRunning ? "STOP SATELLITE" : "START SATELLITE") + "</button>" +
          '<button type="button" class="gsr-btn" data-mayhem="sat-save"' + (st.satLines ? "" : " disabled") + ">SAVE PNG</button>" +
          '<button type="button" class="gsr-btn" data-mayhem="sat-clear">CLEAR</button>' +
          (!hasDev ? '<button type="button" class="gsr-btn" data-gsr="connect-sdr">CONNECT SDR</button>' : "") +
        "</div>" +
        (st.satStatsText ? '<div class="gsr-mayhem-banner">' + esc(st.satStatsText) + "</div>" : "") +
        '<div class="gsr-sat-stage"><canvas class="gsr-sat-canvas" data-mayhem-sat-canvas width="640" height="320"></canvas></div>' +
        satLogHtml +
        '<p class="gsr-hint">Live weather satellite image lines (NOAA APT / Meteor-M LRPT) and ISS SSTV frames render directly on your computer as the pass comes overhead.</p>';
    }

    pane.innerHTML =
      '<div class="gsr-dec-card">' +
        '<div class="gsr-dec-head"><strong>DIGITAL TV &amp; SATELLITES</strong>' + statusPillHtml(running) + "</div>" +
        '<div class="gsr-subtabs">' +
          '<button type="button" class="gsr-btn gsr-xs' + (st.tvSatSub === "tv" ? " gsr-primary" : "") + '" data-mayhem="sub-tv">DIGITAL TV (ATSC)</button>' +
          '<button type="button" class="gsr-btn gsr-xs' + (st.tvSatSub === "sat" ? " gsr-primary" : "") + '" data-mayhem="sub-sat">SATELLITES (APT · LRPT · SSTV)</button>' +
          '<button type="button" class="gsr-btn gsr-xs' + (st.tvSatSub === "fpv" ? " gsr-primary" : "") + '" data-mayhem="sub-fpv">ANALOG VIDEO / FPV</button>' +
        "</div>" +
        body +
      "</div>";

    if (st.tvSatSub === "tv" && st.atscLastStill) drawAtscStill(st.atscLastStill);
    if (st.tvSatSub === "tv") { updateAtscMetersDom(); if (root.GsaSdrExtras) root.GsaSdrExtras.renderLocalTvHelper(pane.querySelector("[data-gsr-local-tv]")); }
    if (st.tvSatSub === "fpv" && root.GsaSdrExtras) root.GsaSdrExtras.renderFpvPane(pane.querySelector("[data-gsr-fpv-pane]"));
    if (st.tvSatSub === "sat") blitSatToDom();
  }

  function renderTvPopup() {
    if (!st.tvPop || st.tvPop.hidden) return;
    const c = atscChannelObj(st.atscCh);
    const sub = st.tvPop.querySelector("[data-tvpop-sub]");
    const osd = st.tvPop.querySelector("[data-tvpop-osd]");
    const subsEl = st.tvPop.querySelector("[data-tvpop-subs]");
    const sig = atscSignalNow();
    const curStation = sig && !sig.none ? sig : (st.atscSnap && (st.atscSnap.stations || []).find((s) => s.ch === st.atscCh)) || null;
    if (sub) sub.textContent = "ATSC · RF Ch " + c.ch + " (" + (c.center / 1e6).toFixed(1) + " MHz)";
    if (osd) {
      osd.textContent = st.atscRunning ? atscStatusText() : "Click SCAN CHANNELS or select a channel in TV & SATS";
    }
    // GS-245: window buttons in SDR Workbench order: minimize, full screen, close.
    const acts = st.tvPop.querySelector(".gsr-wb-acts");
    const fsB = acts && acts.querySelector(".gsa-fs-btn"), minB = acts && acts.querySelector(".gsr-wb-min"), closeB = acts && acts.querySelector(".gsr-wb-close");
    if (fsB && minB && closeB && !(minB.nextElementSibling === fsB && fsB.nextElementSibling === closeB)) {
      acts.insertBefore(minB, fsB);
      acts.insertBefore(fsB, closeB);
    }
    const mh = st.tvPop.querySelector("[data-tvpop-meter]");
    if (mh && mh.innerHTML !== atscMeterHtml()) mh.innerHTML = atscMeterHtml();
    const sc = st.tvPop.querySelector("[data-tvpop-scan]");
    if (sc) { sc.hidden = !(st.atscScanning && st.atscScanNote); sc.textContent = st.atscScanning ? st.atscScanNote : ""; }
    if (subsEl) {
      const curSubs = (curStation && curStation.subs) || (st.atscFound.find((x) => x.ch === st.atscCh)?.subs) || [];
      subsEl.innerHTML = curSubs.map((x) => {
        const num = x.num || ((x.major || st.atscCh) + "." + (x.minor || 1));
        return '<button type="button" class="gsr-btn gsr-xs' + (st.atscSelectedSub === x.key ? " gsr-primary" : "") + '" data-mayhem="tv-sub" data-sub="' + esc(x.key) + '">' + esc(num) + " " + esc(x.name || "") + "</button>";
      }).join("");
    }
    syncTvMuteButtons();
    syncTvFsButtons();
    updateAtscMetersDom();
  }

  function renderAll() {
    notifyModeChange();
    updateHeaderPill();
    renderTrunked();
    renderTvSats();
    renderTvPopup();
  }

  // ------------------------------------------------------------------ Event Delegation
  function onClick(e) {
    const tvPopAct = e.target.closest && e.target.closest("[data-tvpop]");
    if (tvPopAct) {
      const a = tvPopAct.dataset.tvpop;
      if (a === "close") closeTvPopup();
      else if (a === "min") setTvPopupMin(!st.tvPop.classList.contains("is-min"));
      else if (a === "mute") { const h = host(); if (h && h.toggleMute) h.toggleMute(); }
      return;
    }
    const btn = e.target.closest && e.target.closest("[data-mayhem]");
    if (!btn) return;
    const act = btn.dataset.mayhem;
    if (act === "trunk-toggle") {
      if (st.trunkRunning) stopTrunked(); else startTrunked({ unmute: true });
    } else if (act === "trunk-cc") {
      pickControlChannel(Math.round(Number(btn.dataset.hz)));
    } else if (act === "trunk-clear") {
      st.trunkLog = [];
      st.trunkSnap = null;
      if (st.worker) postWorker({ type: "fleet", cmd: "clear" });
      renderTrunked();
    } else if (act === "tg-hold") {
      const tg = btn.dataset.tg || "";
      st.trunkHold = st.trunkHold === tg ? "" : tg;
      if (st.worker) postWorker({ type: "fleet", cmd: "prefs", prefs: buildTrunkPrefs() });
      renderTrunked();
    } else if (act === "tg-skip") {
      const tg = btn.dataset.tg || "";
      if (st.trunkSkip.has(tg)) st.trunkSkip.delete(tg); else st.trunkSkip.add(tg);
      if (st.worker) postWorker({ type: "fleet", cmd: "prefs", prefs: buildTrunkPrefs() });
      renderTrunked();
    } else if (act === "sub-tv") {
      st.tvSatSub = "tv";
      renderTvSats();
    } else if (act === "sub-sat") {
      st.tvSatSub = "sat";
      renderTvSats();
    } else if (act === "sub-fpv") {
      st.tvSatSub = "fpv";
      renderTvSats();
    } else if (act === "tv-toggle") {
      if (st.atscRunning && !st.atscScanning) stopAtsc();
      else tuneAtscChannel(st.atscCh, false);
    } else if (act === "tv-scan-btn") {
      if (st.atscScanning) stopAtscScan();
      else startAtscScan();
      renderTvSats();
    } else if (act === "tv-watch") {
      tuneAtscChannel(Number(btn.dataset.ch), false);
    } else if (act === "tv-sub") {
      st.atscSelectedSub = btn.dataset.sub || "";
      renderTvSats();
      renderTvPopup();
    } else if (act === "tv-popout") {
      openTvPopup();
    } else if (act === "tv-waterfall") {
      showWaterfallFromTv();
    } else if (act === "tv-amp") {
      const h = host();
      const amp = h && h.ampInfo ? h.ampInfo() : { on: false, pref: true };
      const isHr = Boolean(h && h.isHackrf && h.isHackrf());
      const cur = Boolean(amp.pref);
      if (h && h.setAtscAmp) Promise.resolve(h.setAtscAmp(!cur)).then(() => updateAtscMetersDom());
      updateAtscMetersDom();
    } else if (act === "tv-fs") {
      toggleTvFullscreen(btn);
    } else if (act === "tv-clear-found") {
      st.atscFound = [];
      saveFoundAtsc();
      renderTvSats();
    } else if (act === "sat-preset") {
      const p = SAT_PRESETS.find((x) => x.id === btn.dataset.id);
      if (p) {
        st.satPreset = p.id;
        st.satHz = p.hz;
        st.satMode = p.mode;
        if (st.satRunning) startSat(); else renderTvSats();
      }
    } else if (act === "sat-toggle") {
      if (st.satRunning) stopSat(); else startSat();
    } else if (act === "sat-save") {
      saveSatPng();
    } else if (act === "sat-clear") {
      clearSatCanvas();
      st.satLog = [];
      st.satStatsText = "";
      renderTvSats();
    }
  }

  function onChange(e) {
    const inp = e.target.closest && e.target.closest("[data-mayhem-in]");
    if (!inp) return;
    const k = inp.dataset.mayhemIn;
    if (k === "trunk-hz") {
      const v = parseFloat(inp.value);
      if (Number.isFinite(v) && v > 0.1 && v < 6000) {
        st.trunkHz = Math.round(v * 1e6);
        if (st.trunkSite && !st.trunkSite.ccs.includes(st.trunkHz)) { st.trunkSite = null; st.trunkAltNote = ""; }
        if (st.trunkRunning) startTrunked({ unmute: false });
      }
    } else if (k === "trunk-proto") {
      st.trunkProto = inp.value || "AUTO";
    } else if (k === "atsc-ch") {
      st.atscCh = Number(inp.value) || 8;
      if (st.atscScanning) tuneAtscChannel(st.atscCh, false); // GS-245: picking a channel ends the scan
      else if (st.atscRunning) tuneAtscChannel(st.atscCh, false);
      else { st.atscScanNote = ""; renderTvSats(); renderTvPopup(); }
    } else if (k === "sat-hz") {
      const v = parseFloat(inp.value);
      if (Number.isFinite(v) && v > 1 && v < 6000) st.satHz = Math.round(v * 1e6);
    } else if (k === "sat-mode") {
      st.satMode = inp.value || "apt";
      if (st.satRunning) startSat();
    }
  }

  function attach(wbEl) {
    if (!wbEl || wbEl._gsrMayhemBound) return;
    wbEl._gsrMayhemBound = true;
    wbEl.addEventListener("click", onClick);
    wbEl.addEventListener("change", onChange);
    wbEl.addEventListener("input", onTvGainInput);
  }

  // GS-245: TV tab / Pop-Out TV gain slider drives the same gain as TUNER & WATERFALL.
  function onTvGainInput(e) {
    const t = e.target;
    if (!t || !t.matches || !t.matches("[data-tv-gain]")) return;
    const h = host();
    if (h && h.setGainPct) h.setGainPct(Number(t.value));
    const g = h && h.gainInfo ? h.gainInfo() : null;
    for (const sl of document.querySelectorAll("[data-tv-gain]")) {
      if (sl !== t) sl.value = t.value;
      const gv = sl.parentElement && sl.parentElement.querySelector("[data-tv-gainv]");
      if (gv) gv.textContent = g && g.text ? g.text : t.value + "%";
    }
  }

  root.GsaSdrMayhem = {
    prefetch,
    warmWorker,
    attach,
    renderTrunked,
    renderTvSats,
    openTrunked,
    stopTrunked,
    trunkActivity,
    trunkRunning: () => Boolean(st.trunkRunning),
    activeTrunked: () => st.activeMode === "trunked",
    openTvPopup,
    startAtscScan,
    tuneAtscChannel,
    stopAll: () => { if (st.trunkRunning) stopTrunked(); if (st.atscScanning) stopAtscScan(); if (st.atscRunning) stopAtsc(); if (st.satRunning) stopSat(); },
    isActive,
    onSamples,
    onMuteChange,
    onRadioDisconnect,
    state: () => ({
      cacheState: st.cacheState,
      workerReady: st.workerReady,
      workerVersion: st.workerVersion,
      activeMode: st.activeMode,
      trunkHz: st.trunkHz,
      trunkProto: st.trunkProto,
      atscCh: st.atscCh,
      atscFoundCount: st.atscFound.length,
      satMode: st.satMode,
      buffers: st.buffers,
    }),
  };
})(window);
