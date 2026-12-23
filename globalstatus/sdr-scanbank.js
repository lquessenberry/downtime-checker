/* SDR Workbench · Scan Bank (GS-229 / GS-232 perf).
 *
 * Adds one-click "+ SCAN" buttons to every WORLD FREQS result row and "ADD ALL TO SCAN" /
 * "SCAN BANK (N)" to the results bar. Saved channels live in localStorage and show in a
 * Scan Bank panel at the bottom of the WORLD FREQS, TUNER & WATERFALL and SPECTRUM & SEARCH
 * tabs. START SCAN steps the Workbench tuner through the saved channels at the chosen dwell
 * (works with or without an SDR; with an SDR connected it holds on a channel above squelch).
 */
(function (root) {
  "use strict";
  const KEY = "gsrScanBankV1";
  const BULK_CAP = 100;
  const DWELLS = [0.5, 1, 2, 3, 5];
  const HOLD_MAX_MS = 30000;
  const PANES = ["freqs", "tuner", "spectrum"];
  const TUNER_MODES = ["WFM", "NFM", "AM", "USB", "LSB"];

  const sb = { items: [], dwell: 1, scanning: false, idx: -1, timer: 0, runId: 0, holdStart: 0, holding: false, note: "", loaded: false, listVer: 0, open: {} };
  // GS-243: mixed analog + trunked scanning
  const TRUNK_DWELL_MS = 1900;      // dwell on a trunked control channel to catch voice grants
  const TRUNK_HANG_MS = 1500;       // keep holding this long after trunked voice drops (so replies aren't cut)
  const TRUNK_POLL_MS = 250;
  const TRUNK_HOLD_MAX_MS = 120000; // safety cap on one trunked hold
  sb.trunkOn = false;        // this Scan Bank started the trunked decoder (manual tune or scan)
  sb.trunkScan = false;      // ...and it was started by the scan loop
  sb.phase = "";             // trunk-dwell | trunk-hold | trunk-hang
  sb.lastVoice = 0; sb.voiceTg = "";
  const isTrunk = (c) => Boolean(c && c.trunked);

  const host = () => root.GsaSdrScanHost || null;
  const wb = () => { const h = host(); return h ? h.workbench() : document.getElementById("sdr-workbench"); };
  // GS-237: FREQUENCY SEARCH (the "freqs" pane) now lives in its own popup beside the Workbench.
  const freqPop = () => document.getElementById("sdr-freq-search-popup");
  const scope = () => [wb(), freqPop()].filter(Boolean);
  const paneFor = (p) => { for (const root of (p === "freqs" ? [freqPop(), wb()] : [wb()])) { const pane = root && root.querySelector('[data-gsr-pane="' + p + '"]'); if (pane) return pane; } return null; };
  const all = (sel) => scope().flatMap((r) => Array.from(r.querySelectorAll(sel)));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (m) => Number(m).toFixed(4).replace(/0$/, "");
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

  function keyOf(c) { return Number(c.mhz).toFixed(4) + "|" + String(c.mode || "").toUpperCase() + (c.trunked ? "|T" : ""); }
  function cleanTrunkOpts(o) {
    if (!o || typeof o !== "object") return null;
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
    return {
      hz: num(o.hz) || 0, label: String(o.label || ""), mode: String(o.mode || ""), proto: String(o.proto || ""), fromSearch: true,
      tgs: Array.isArray(o.tgs) ? o.tgs.slice(0, 600) : [],
      sysId: o.sysId == null ? undefined : o.sysId, site: String(o.site || ""), system: String(o.system || ""),
      ccs: Array.isArray(o.ccs) ? o.ccs.map(Number).filter((c) => c > 0) : [],
      inputMhz: num(o.inputMhz),
    };
  }
  function trunkProtoOf(c) {
    const o = (c && c.trunkOpts) || {};
    const u = String(o.proto || o.mode || (c && c.mode) || "").toUpperCase();
    if (/P25/.test(u)) return "P25";
    if (/DMR|MOTOTRBO/.test(u)) return "DMR";
    if (/NXDN/.test(u)) return "NXDN";
    if (/TETRA/.test(u)) return "TETRA";
    if (/EDACS/.test(u)) return "EDACS";
    if (/LTR/.test(u)) return "LTR";
    if (/SMART|TYPE II|MOTO/.test(u)) return "MOTOROLA";
    return "TRUNK";
  }
  function trunkHzOf(c) { const o = c && c.trunkOpts; return o && o.hz > 0 ? o.hz : Math.round(Number(c.mhz) * 1e6); }

  function load() {
    if (sb.loaded) return;
    sb.loaded = true;
    try {
      const raw = root.localStorage && root.localStorage.getItem(KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      const seen = new Set();
      sb.items = [];
      for (const it of (d && Array.isArray(d.items) ? d.items : [])) {
        const mhz = Number(it && it.mhz);
        if (!Number.isFinite(mhz) || mhz <= 0) continue;
        const c = { mhz, mode: String(it.mode || "NFM"), tune: TUNER_MODES.includes(it.tune) ? it.tune : "NFM", label: String(it.label || ""), desc: String(it.desc || ""), agency: String(it.agency || ""), tone: String(it.tone || ""), category: String(it.category || "") };
        if (it.trunked) { c.trunked = true; const to = cleanTrunkOpts(it.trunkOpts); if (to) c.trunkOpts = to; }
        const k = keyOf(c);
        if (seen.has(k)) continue;
        seen.add(k);
        sb.items.push(c);
      }
      if (d && DWELLS.includes(Number(d.dwell))) sb.dwell = Number(d.dwell);
      sb.listVer += 1;
    } catch (e) { /* corrupt or blocked storage: start empty */ }
  }
  function save() {
    try { if (root.localStorage) root.localStorage.setItem(KEY, JSON.stringify({ v: 1, dwell: sb.dwell, items: sb.items })); } catch (e) { /* private mode */ }
  }

  // Frequency-lookup row -> Scan Bank channel
  function fromRow(r) {
    const mode = String(r.label || r.mode || r.tune || "NFM");
    const c = { mhz: Number(r.mhz), mode, tune: TUNER_MODES.includes(r.tune) ? r.tune : "NFM", label: mode, desc: String(r.desc || ""), agency: String(r.agency || ""), tone: String(r.tone || ""), category: String(r.cat || "") };
    // GS-243: keep trunked metadata (protocol, site, control channels) with the saved entry.
    if (r && r.trunk) {
      c.trunked = true;
      const h = host();
      let o = null;
      try { o = h && h.trunkOptsForRow ? h.trunkOptsForRow(r) : null; } catch (e) { o = null; }
      if (!o) o = { hz: Math.round(Number(r.dlMhz || r.mhz) * 1e6), proto: r.proto || "", site: r.site || "", system: r.system || r.agency || "", sysId: r.sysId, ccs: (r.ccs || []).map((x) => Math.round(Number(x) * 1e6)), tgs: r.tgs || [] };
      c.trunkOpts = cleanTrunkOpts(o);
    }
    return c;
  }
  function findIdx(c) { const k = keyOf(c); return sb.items.findIndex((x) => keyOf(x) === k); }
  function has(r) { load(); return findIdx(fromRow(r)) >= 0; }
  function add(r, skipSave) {
    load();
    const c = fromRow(r);
    if (!Number.isFinite(c.mhz) || c.mhz <= 0 || findIdx(c) >= 0) return false;
    sb.items.push(c);
    sb.listVer += 1;
    if (!skipSave) save();
    return true;
  }
  function removeAt(i) {
    if (i < 0 || i >= sb.items.length) return;
    sb.items.splice(i, 1);
    sb.listVer += 1;
    if (sb.scanning) {
      if (!sb.items.length) stop("Scan Bank is empty.");
      else if (i < sb.idx) sb.idx -= 1;
      else if (i === sb.idx) { sb.idx -= 1; }
    }
    save();
  }
  function toggle(r) {
    load();
    const i = findIdx(fromRow(r));
    if (i >= 0) { removeAt(i); sb.note = "Removed " + fmt(r.mhz) + " MHz from Scan Bank."; return false; }
    add(r); sb.note = "Added " + fmt(r.mhz) + " MHz to Scan Bank (" + plural(sb.items.length, "channel") + ")."; return true;
  }
  function addAll(rows) {
    load();
    const list = (rows || []).slice(0, BULK_CAP);
    const seen = new Set(sb.items.map(keyOf));
    let added = 0, dup = 0;
    for (const r of list) {
      const c = fromRow(r);
      const k = keyOf(c);
      if (!Number.isFinite(c.mhz) || c.mhz <= 0 || seen.has(k)) { dup += 1; continue; }
      seen.add(k);
      sb.items.push(c);
      added += 1;
    }
    if (added) { sb.listVer += 1; save(); }
    let note = "Added " + plural(added, "frequency").replace("frequencys", "frequencies") + " to Scan Bank";
    if (dup) note += " (" + dup + " already saved)";
    if ((rows || []).length > BULK_CAP) note += " · first " + BULK_CAP + " of " + rows.length + " shown results; narrow the filters or add the rest by row";
    note += " · Scan Bank now has " + plural(sb.items.length, "channel") + ".";
    sb.note = note;
    return { added, dup, note };
  }

  // ------------------------------------------------------------------ scanning
  function chanText(c) {
    const who = [c.desc, c.agency && c.agency !== c.desc ? c.agency : ""].filter(Boolean).join(" · ");
    return fmt(c.mhz) + " MHz " + c.mode + (who ? " · " + who : "");
  }
  function tuneChan(c) {
    const h = host();
    if (!h || !h.tune) return Promise.resolve();
    try { return Promise.resolve(h.tune(Math.round(c.mhz * 1e6), c.tune)).catch(() => {}); }
    catch (e) { return Promise.resolve(); }
  }
  function stopTrunkIfOurs() {
    const h = host();
    if (sb.trunkOn && h && h.stopTrunked) { try { h.stopTrunked(); } catch (e) { /* */ } }
    sb.trunkOn = false; sb.trunkScan = false;
  }
  // GS-243: tune one Scan Bank entry. Trunked entries start the trunked decoder in the background
  // (current tab stays put); analog entries stop a Scan-Bank-started trunked decoder first.
  function tuneEntry(c, fromScan) {
    const h = host();
    if (isTrunk(c) && h && h.openTrunked) {
      const o = Object.assign({}, c.trunkOpts || {}, { hz: trunkHzOf(c) });
      try { h.openTrunked(o); } catch (e) { /* */ }
      sb.trunkOn = true; sb.trunkScan = Boolean(fromScan);
      return Promise.resolve();
    }
    if (sb.trunkOn || (h && h.trunkRunning && h.trunkRunning())) {
      if (h && h.stopTrunked) { try { h.stopTrunked(); } catch (e) { /* */ } }
      sb.trunkOn = false; sb.trunkScan = false;
    }
    return tuneChan(c);
  }
  function trunkVoice() {
    const h = host();
    const a = h && h.trunkActivity ? h.trunkActivity() : null;
    if (a && a.voice && a.tg) sb.voiceTg = a.tg;
    return a;
  }
  function advanceLater(runId, ms) { sb.timer = setTimeout(() => step(runId), ms); }
  async function step(runId) {
    clearTimeout(sb.timer);
    if (!sb.scanning || runId !== sb.runId) return;
    if (!sb.items.length) { stop("Scan Bank is empty."); return; }
    const h = host();
    const now = Date.now();
    const cur = sb.idx >= 0 ? sb.items[sb.idx] : null;
    if (cur && isTrunk(cur) && sb.trunkOn) {
      // Trunked entry: hold while a voice call is active, plus a short hang after it drops.
      const a = trunkVoice();
      const voice = Boolean(a && a.voice);
      if (voice) {
        if (!sb.holding) { sb.holding = true; sb.holdStart = now; }
        sb.lastVoice = now; sb.phase = "trunk-hold";
        updateLiveUI();
        if (now - sb.holdStart < TRUNK_HOLD_MAX_MS) { advanceLater(runId, TRUNK_POLL_MS); return; }
      } else if (sb.holding) {
        if (now - sb.lastVoice < TRUNK_HANG_MS && now - sb.holdStart < TRUNK_HOLD_MAX_MS) { sb.phase = "trunk-hang"; updateLiveUI(); advanceLater(runId, TRUNK_POLL_MS); return; }
      }
      sb.holding = false;
      if (sb.trunkDwell && Date.now() < sb.dwellEnd) { advanceLater(runId, TRUNK_POLL_MS); return; }
      sb.trunkDwell = false;
    } else if (sb.holding) {
      const active = h && h.signalActive && h.signalActive();
      if (active && now - sb.holdStart < HOLD_MAX_MS) { advanceLater(runId, 500); return; }
      sb.holding = false;
    } else if (cur && !isTrunk(cur) && h && h.signalActive && h.signalActive()) {
      sb.holding = true; sb.holdStart = now; updateLiveUI(); advanceLater(runId, 500); return;
    }
    sb.idx = (sb.idx + 1) % sb.items.length;
    const next = sb.items[sb.idx];
    sb.phase = isTrunk(next) ? "trunk-dwell" : "";
    sb.voiceTg = "";
    updateLiveUI();
    await tuneEntry(next, true);
    if (!sb.scanning || runId !== sb.runId) return;
    if (isTrunk(next)) {
      // Poll through the trunked dwell so a voice grant is caught as soon as it appears.
      sb.dwellEnd = Date.now() + TRUNK_DWELL_MS;
      advanceLater(runId, TRUNK_POLL_MS);
      sb.trunkDwell = true;
      return;
    }
    sb.trunkDwell = false;
    advanceLater(runId, Math.round(sb.dwell * 1000));
  }
  function start() {
    load();
    if (!sb.items.length) { sb.note = "Scan Bank is empty. Add frequencies with + SCAN in WORLD FREQS."; renderAll(); return; }
    const h = host();
    if (h && h.stopOtherScans) h.stopOtherScans();
    clearTimeout(sb.timer);
    sb.runId += 1;
    sb.scanning = true; sb.idx = -1; sb.holding = false; sb.trunkDwell = false; sb.phase = "";
    sb.note = "";
    if (h && h.log) h.log("Scan Bank: scanning " + plural(sb.items.length, "channel") + " at " + sb.dwell + " s each");
    renderAll();
    step(sb.runId);
  }
  function stop(note) {
    clearTimeout(sb.timer);
    sb.runId += 1;
    const was = sb.scanning;
    sb.scanning = false; sb.holding = false; sb.trunkDwell = false; sb.phase = "";
    // GS-243: stopping the scan while on a trunked entry stops the decoder the scan started (no stray audio).
    if (was && sb.trunkScan) stopTrunkIfOurs();
    if (was && note) sb.note = note;
    updateLiveUI();
  }

  // ------------------------------------------------------------------ rendering
  function rowBtnHtml(r, i) {
    const on = has(r);
    return '<button type="button" class="gsr-btn gsr-xs gsr-sb-add' + (on ? " is-in" : "") + '" data-freq-scan="' + i + '" aria-pressed="' + on + '" title="' + (on ? "Remove from Scan Bank" : "Add to Scan Bank") + '">' + (on ? "IN SCAN ✓" : "+ SCAN") + "</button>";
  }
  function resultsBarHtml(count) {
    load();
    const bulk = Math.min(count, BULK_CAP);
    return '<div class="gsr-sb-bar" data-sb-bar>' +
      '<button type="button" class="gsr-btn gsr-xs gsr-sb-bulk" data-sb-act="add-all" title="Add the current results (up to ' + BULK_CAP + ') to the Scan Bank">ADD ALL TO SCAN' + (count > BULK_CAP ? " (FIRST " + BULK_CAP + ")" : bulk ? " (" + bulk + ")" : "") + "</button>" +
      '<button type="button" class="gsr-btn gsr-xs gsr-sb-open" data-sb-act="open" title="Open the Scan Bank">SCAN BANK (' + sb.items.length + ")</button>" +
      (sb.note ? '<span class="gsr-sb-note" data-sb-note>' + esc(sb.note) + "</span>" : "") + "</div>";
  }
  function bannerText() {
    if (!sb.scanning || sb.idx < 0 || !sb.items[sb.idx]) return sb.scanning ? "SCANNING…" : "";
    const h = host();
    const dev = h && h.hasDevice && h.hasDevice();
    const c = sb.items[sb.idx];
    const pos = (sb.idx + 1) + "/" + sb.items.length;
    if (isTrunk(c)) {
      const proto = trunkProtoOf(c);
      const mhz = fmt(trunkHzOf(c) / 1e6);
      let t;
      if (sb.holding) t = "SCANNING " + pos + " · HOLDING VOICE" + (sb.voiceTg ? " · TG " + sb.voiceTg : "") + " · " + proto + " · " + mhz + " MHz" + (sb.phase === "trunk-hang" ? " · hang" : "");
      else t = "SCANNING " + pos + " · SCANNING TRUNKED · " + proto + " · " + mhz + " MHz";
      return t + (dev ? "" : " · no SDR connected (stepping the tuner)");
    }
    return "SCANNING " + pos + " · " + chanText(c) + (sb.holding ? " · HOLDING ON SIGNAL" : "") + (dev ? "" : " · no SDR connected (stepping the tuner)");
  }
  function panelHtml() {
    const n = sb.items.length;
    const cur = sb.scanning ? sb.idx : -1;
    const list = n ? '<ol class="gsr-sb-list" data-sb-list>' + sb.items.map((c, i) =>
      '<li class="gsr-sb-item' + (i === cur ? " is-cur" : "") + '" data-sb-item="' + i + '">' +
      '<b class="gsr-sb-mhz">' + esc(fmt(c.mhz)) + '</b><span class="gsr-freq-mode">' + esc(c.mode) + "</span>" + (c.trunked ? '<span class="gsr-sb-trunk" title="Trunked system: scanning runs the trunked decoder on its control channel">TRUNK · ' + esc(trunkProtoOf(c)) + "</span>" : "") + (c.tone ? '<span class="gsr-freq-tone">' + esc(c.tone) + "</span>" : "") +
      '<span class="gsr-sb-desc">' + esc([c.desc, c.agency && c.agency !== c.desc ? c.agency : ""].filter(Boolean).join(" · ") || "No description") + "</span>" +
      '<span class="gsr-sb-acts"><button type="button" class="gsr-btn gsr-xs" data-sb-tune="' + i + '">TUNE</button><button type="button" class="gsr-btn gsr-xs gsr-sb-x" data-sb-rm="' + i + '" aria-label="Remove ' + esc(fmt(c.mhz)) + ' MHz from Scan Bank" title="Remove">×</button></span></li>').join("") + "</ol>"
      : '<p class="gsr-empty">No channels saved yet. In WORLD FREQS, tap + SCAN on a frequency or ADD ALL TO SCAN.</p>';
    return '<section class="gsr-sb" data-sb-panel aria-label="Scan Bank">' +
      '<h4 class="gsr-h gsr-sb-h">SCAN BANK <em data-sb-count>(' + n + ")</em></h4>" +
      '<div class="gsr-sb-banner' + (sb.scanning ? " is-on" : "") + '" data-sb-banner role="status" aria-live="polite"' + (sb.scanning ? "" : " hidden") + ">" + esc(bannerText()) + "</div>" +
      '<div class="gsr-row gsr-wrap gsr-sb-ctl">' +
      '<button type="button" class="gsr-btn gsr-xs ' + (sb.scanning ? "gsr-warn" : "gsr-primary") + '" data-sb-toggle data-sb-act="' + (sb.scanning ? "stop" : "start") + '"' + (!n && !sb.scanning ? " disabled" : "") + ">" + (sb.scanning ? "STOP SCAN" : "START SCAN") + "</button>" +
      '<label class="gsr-mini gsr-sb-dwell">DWELL <select class="gsr-input" data-sb-dwell aria-label="Seconds per channel">' + DWELLS.map((d) => '<option value="' + d + '"' + (d === sb.dwell ? " selected" : "") + ">" + d.toFixed(1) + " s</option>").join("") + "</select></label>" +
      '<button type="button" class="gsr-btn gsr-xs" data-sb-act="prev"' + (n ? "" : " disabled") + ">◀ PREV</button>" +
      '<button type="button" class="gsr-btn gsr-xs" data-sb-act="next"' + (n ? "" : " disabled") + ">NEXT ▶</button>" +
      '<button type="button" class="gsr-btn gsr-xs" data-sb-act="copy"' + (n ? "" : " disabled") + ">COPY LIST</button>" +
      '<button type="button" class="gsr-btn gsr-xs" data-sb-act="clear"' + (n ? "" : " disabled") + ">CLEAR ALL</button>" +
      "</div>" +
      '<p class="gsr-hint gsr-sb-note2" data-sb-note2' + (!sb.scanning && sb.note ? "" : " hidden") + ">" + esc(!sb.scanning ? sb.note : "") + "</p>" +
      list +
      '<p class="gsr-hint">START SCAN steps the Workbench tuner through these channels at the chosen dwell. With an SDR connected it also retunes the radio and holds on a channel above the squelch. COPY LIST copies "MHz  Mode  Description" lines to your clipboard.</p>' +
      "</section>";
  }
  function ensureHosts() {
    const w = wb();
    if (!w) return [];
    const out = [];
    for (const p of PANES) {
      const pane = paneFor(p);
      if (!pane) continue;
      if (p === "freqs" && !pane.querySelector("[data-freq-results]")) continue; // not built yet
      let h = pane.querySelector(':scope > [data-sb-host]');
      if (!h) { h = document.createElement("div"); h.className = "gsr-sb-host"; h.dataset.sbHost = p; pane.appendChild(h); h._listVer = -1; h._curIdx = -1; }
      else if (h !== pane.lastElementChild && p !== "freqs") pane.appendChild(h);
      out.push(h);
    }
    return out;
  }
  // Fast O(1) in-place update for scan ticks — never rebuilds innerHTML or resets scroll.
  function updateLiveUI(hosts) {
    hosts = hosts || ensureHosts();
    const cur = sb.scanning ? sb.idx : -1;
    const bText = bannerText();
    const showNote = !sb.scanning && Boolean(sb.note);
    const n = sb.items.length;
    for (const h of hosts) {
      if (h._listVer !== sb.listVer || !h.firstElementChild) {
        h.innerHTML = panelHtml();
        h._listVer = sb.listVer;
        h._curIdx = cur;
        h._listEl = h.querySelector("[data-sb-list]");
        h._bannerEl = h.querySelector("[data-sb-banner]");
        h._toggleEl = h.querySelector("[data-sb-toggle]");
        h._noteEl = h.querySelector("[data-sb-note2]");
        h._dwellEl = h.querySelector("[data-sb-dwell]");
        continue;
      }
      const bn = h._bannerEl;
      if (bn) {
        if (bn.hidden === sb.scanning) bn.hidden = !sb.scanning;
        bn.classList.toggle("is-on", sb.scanning);
        if (bn.textContent !== bText) bn.textContent = bText;
      }
      const tg = h._toggleEl;
      if (tg) {
        const wantAct = sb.scanning ? "stop" : "start";
        if (tg.dataset.sbAct !== wantAct) {
          tg.dataset.sbAct = wantAct;
          tg.classList.toggle("gsr-warn", sb.scanning);
          tg.classList.toggle("gsr-primary", !sb.scanning);
          tg.textContent = sb.scanning ? "STOP SCAN" : "START SCAN";
        }
        const wantDis = !n && !sb.scanning;
        if (tg.disabled !== wantDis) tg.disabled = wantDis;
      }
      const nt = h._noteEl;
      if (nt) {
        if (nt.hidden === showNote) nt.hidden = !showNote;
        const txt = showNote ? sb.note : "";
        if (nt.textContent !== txt) nt.textContent = txt;
      }
      const dw = h._dwellEl;
      if (dw && Number(dw.value) !== sb.dwell) dw.value = String(sb.dwell);
      if (h._curIdx !== cur) {
        const listEl = h._listEl;
        if (listEl) {
          if (h._curIdx >= 0 && listEl.children[h._curIdx]) listEl.children[h._curIdx].classList.remove("is-cur");
          if (cur >= 0 && listEl.children[cur]) listEl.children[cur].classList.add("is-cur");
        }
        h._curIdx = cur;
      }
    }
  }
  function renderAll() {
    load();
    const hosts = ensureHosts();
    updateLiveUI(hosts);
    const w = wb();
    if (!w) return;
    const label = "SCAN BANK (" + sb.items.length + ")";
    for (const b of all("[data-sb-open-count], .gsr-sb-open")) {
      if (b.textContent !== label) b.textContent = label;
    }
  }
  function refreshRowButtons() {
    const w = wb();
    if (!w) return;
    const rows = (host() && host().freqRows && host().freqRows()) || [];
    for (const b of all("[data-freq-scan]")) {
      const r = rows[Number(b.dataset.freqScan)];
      if (!r) continue;
      const on = has(r);
      b.classList.toggle("is-in", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "IN SCAN ✓" : "+ SCAN";
      b.title = on ? "Remove from Scan Bank" : "Add to Scan Bank";
    }
    const bar = all("[data-sb-bar]")[0];
    if (bar) {
      const note = bar.querySelector("[data-sb-note]");
      if (sb.note && !note) bar.insertAdjacentHTML("beforeend", '<span class="gsr-sb-note" data-sb-note></span>');
      const n2 = bar.querySelector("[data-sb-note]");
      if (n2) n2.textContent = sb.note;
    }
  }
  function changed() { renderAll(); refreshRowButtons(); }

  function openPanel() {
    const w = wb();
    if (!w) return;
    const h = host();
    renderAll();
    let tab = h && h.tab ? h.tab() : "";
    const fp = freqPop();
    if (fp && !fp.hidden && !fp.classList.contains("is-min") && paneFor("freqs") && paneFor("freqs").querySelector("[data-sb-panel]")) tab = "freqs";
    else if (!PANES.includes(tab) || tab === "freqs") { if (h && h.showTab) h.showTab("tuner"); tab = "tuner"; }
    renderAll();
    setTimeout(() => {
      const pane = paneFor(tab);
      const p = pane && pane.querySelector("[data-sb-panel]");
      if (p && p.scrollIntoView) p.scrollIntoView({ block: "start", behavior: "smooth" });
      if (p) { p.classList.add("is-flash"); setTimeout(() => p.classList.remove("is-flash"), 1400); }
    }, 40);
  }
  function listText() {
    return sb.items.map((c) => fmt(c.mhz) + "  " + c.mode + "  " + [c.desc, c.agency && c.agency !== c.desc ? c.agency : ""].filter(Boolean).join(" · ") + (c.tone ? "  " + c.tone : "")).join("\n");
  }
  function copyText(text, btn) {
    const ok = () => { if (btn) { const old = btn.textContent; btn.textContent = "COPIED"; setTimeout(() => { btn.textContent = old; }, 1200); } };
    const fb = () => { try { const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); ok(); } catch (e) { /* ignore */ } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fb); else fb();
  }
  function manualStep(dir) {
    load();
    if (!sb.items.length) return;
    if (sb.scanning) stop();
    sb.idx = sb.idx < 0 ? (dir > 0 ? 0 : sb.items.length - 1) : (sb.idx + dir + sb.items.length) % sb.items.length;
    tuneEntry(sb.items[sb.idx], false);
    sb.note = "Tuned " + (sb.idx + 1) + "/" + sb.items.length + " · " + chanText(sb.items[sb.idx]);
    updateLiveUI();
  }

  // Returns true when the click was handled.
  function onClick(t) {
    if (!t || !t.closest) return false;
    const rs = t.closest("[data-freq-scan]");
    if (rs) {
      const rows = (host() && host().freqRows && host().freqRows()) || [];
      const r = rows[Number(rs.dataset.freqScan)];
      if (r) { toggle(r); changed(); }
      return true;
    }
    const rm = t.closest("[data-sb-rm]");
    if (rm) { removeAt(Number(rm.dataset.sbRm)); sb.note = "Removed 1 channel · " + plural(sb.items.length, "channel") + " left."; changed(); return true; }
    const tn = t.closest("[data-sb-tune]");
    if (tn) { const i = Number(tn.dataset.sbTune); const c = sb.items[i]; if (c) { if (sb.scanning) stop(); sb.idx = i; tuneEntry(c, false); sb.note = (isTrunk(c) ? "Trunked decoder on " : "Tuned ") + chanText(c); updateLiveUI(); } return true; }
    const act = t.closest("[data-sb-act]");
    if (!act) return false;
    const a = act.dataset.sbAct;
    if (a === "add-all") { const rows = (host() && host().freqRows && host().freqRows()) || []; addAll(rows); changed(); return true; }
    if (a === "open") { openPanel(); return true; }
    if (a === "start") { start(); return true; }
    if (a === "stop") { stop("Scan stopped."); return true; }
    if (a === "prev") { manualStep(-1); return true; }
    if (a === "next") { manualStep(1); return true; }
    if (a === "copy") { copyText(listText(), act); return true; }
    if (a === "clear") { stop(); stopTrunkIfOurs(); sb.items = []; sb.idx = -1; sb.listVer += 1; save(); sb.note = "Scan Bank cleared."; changed(); return true; }
    return true;
  }
  function onChange(t) {
    if (!t || !t.matches || !t.matches("[data-sb-dwell]")) return false;
    const d = Number(t.value);
    if (DWELLS.includes(d)) { sb.dwell = d; save(); }
    updateLiveUI();
    return true;
  }

  // Keep panels in sync across browser tabs.
  root.addEventListener && root.addEventListener("storage", (e) => { if (e.key === KEY) { sb.loaded = false; load(); changed(); } });

  root.GsaScanBank = {
    render: renderAll, onClick, onChange, rowBtnHtml, resultsBarHtml, open: openPanel,
    stop: (why) => { if (sb.scanning) stop(why || ""); },
    trunkDwellMs: TRUNK_DWELL_MS, trunkHangMs: TRUNK_HANG_MS,
    state: () => { load(); return { count: sb.items.length, scanning: sb.scanning, idx: sb.idx, dwell: sb.dwell, holding: sb.holding, note: sb.note, items: sb.items.map((c) => Object.assign({}, c)) }; },
    listText,
  };
  load();
})(window);
