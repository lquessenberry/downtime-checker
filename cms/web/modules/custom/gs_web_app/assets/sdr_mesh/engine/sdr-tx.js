/* SDR Workbench · TRANSMIT tab (GS-226). Legal HackRF transmit tools + audio preview.
 *
 * Four sub-modes, all for licensed amateur / ISM-band use or a 50 ohm dummy load:
 *   CW / MORSE BEACON, TONE / FM TEST TX, SSTV TEST CARD (Scottie 1 / Martin 1), BENCH OOK.
 * RF transmit over WebUSB needs a HackRF and the safety acknowledgement; it stops by itself
 * after the TX time limit (60 s) and on STOP TX, leaving the tab, closing the Workbench,
 * disconnecting the radio, hiding or closing the page, or any USB error. The HackRF is always
 * returned to transceiver mode OFF and then back to receive.
 * PREVIEW AUDIO works on any computer, with or without a radio.
 * No jamming, spoofing or replay of third-party devices is provided.
 */
(function (root) {
  "use strict";
  const TX_RATE = 2.0e6;          // HackRF TX sample rate (2 MS/s)
  const TX_LIMIT_S = 60;          // automatic continuous-TX limit
  const CHUNK_SAMPLES = 32768;    // 65536 bytes per bulk OUT transfer (multiple of 512)
  const AMP = 110;                // int8 full-scale used for TX samples
  const MODES = [["cw", "CW / MORSE"], ["fm", "TONE / FM"], ["sstv", "SSTV TEST CARD"], ["ook", "BENCH OOK"]];
  const PRESETS = [[146.52, "146.520 · 2 m HAM"], [446.0, "446.000 · 70 cm HAM"], [433.92, "433.920 · ISM"], [915.0, "915.000 · ISM"]];
  const MORSE = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", 0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.", "/": "-..-.", "?": "..--..", ".": ".-.-.-", ",": "--..--", "=": "-...-", "+": ".-.-.", "-": "-....-", "(": "-.--.", ")": "-.--.-", ":": "---...", "'": ".----.", "@": ".--.-." };
  const DTMF = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], A: [697, 1633], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], B: [770, 1633], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], C: [852, 1633], "*": [941, 1209], 0: [941, 1336], "#": [941, 1477], D: [941, 1633] };
  const CTCSS = [67.0, 71.9, 77.0, 88.5, 100.0, 110.9, 123.0, 131.8, 141.3, 151.4, 162.2, 173.8, 186.2, 203.5, 218.1, 250.3];

  const tx = {
    mode: "cw", built: false, safe: false, txvga: 12, amp: false,
    cw: { text: "CQ CQ DE TEST K", wpm: 18, freq: 146.52, tone: 700, repeat: false, interval: 5 },
    fm: { freq: 146.52, mode: "NFM", src: "tone", tone: 1000, tone2: 1500, dtmf: "123", ctcss: 100.0, pttLatch: false, pttDown: false },
    sstv: { freq: 144.5, mode: "scottie1", label: "TEST K", img: null, imgName: "" },
    ook: { freq: 433.92, bits: "1010101011001100", bps: 1000, repeat: 3 },
    busy: "", status: "Idle. Pick a mode, then PREVIEW AUDIO or TRANSMIT (HACKRF).", progress: 0, elapsed: 0,
    session: null, preview: null, mic: null, stats: { txSessions: 0, previewSessions: 0, bytesOut: 0, lastStop: "" },
  };
  const host = () => root.GsaSdrTxHost || null;
  const pane = () => { const h = host(); const wb = h && h.workbench(); return wb ? wb.querySelector('[data-gsr-pane="tx"]') : null; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function radioKind() {
    const h = host(); const dev = h && h.device();
    if (!dev) return "none";
    if (dev.kind === "hackrf" || (dev.sim && dev.version !== "R828D")) return "hackrf";
    return "rtl";
  }
  function radioNote() {
    const k = radioKind(); const h = host(); const dev = h && h.device();
    if (k === "hackrf") return (dev.sim ? "Simulated HackRF (test signal) connected: RF TX is simulated, nothing leaves the browser." : dev.name + " connected. RF transmit is available after the safety check.");
    if (k === "rtl") return (dev.name || "RTL-SDR") + " is receive-only. A HackRF is required for RF transmit. PREVIEW AUDIO still works on this computer.";
    return "No SDR connected. PREVIEW AUDIO works on any computer; RF transmit needs a HackRF connected with CONNECT SDR.";
  }
  function modeFreq() { return tx.mode === "cw" ? tx.cw.freq : tx.mode === "fm" ? tx.fm.freq : tx.mode === "sstv" ? tx.sstv.freq : tx.ook.freq; }

  // ------------------------------------------------------------------ UI
  function field(label, inner) { return '<label class="gsr-tx-field"><span>' + label + "</span>" + inner + "</label>"; }
  function num(attr, val, min, max, step) { return '<input class="gsr-input" type="number" inputmode="decimal" data-tx="' + attr + '" value="' + esc(val) + '" min="' + min + '" max="' + max + '" step="' + (step || "any") + '">'; }
  function freqBlock(val) {
    return '<div class="gsr-tx-grid">' + field("FREQUENCY (MHz)", num("freq", val, 1, 6000, 0.0001)) + "</div>" +
      '<div class="gsr-chips gsr-tx-presets">' + PRESETS.map(([f, l]) => '<button type="button" class="gsr-chip' + (Math.abs(f - val) < 1e-6 ? " on" : "") + '" data-tx-preset="' + f + '">' + l + "</button>").join("") + "</div>";
  }
  function modeHtml() {
    if (tx.mode === "cw") {
      const c = tx.cw;
      return freqBlock(c.freq) +
        field("MESSAGE / CALLSIGN", '<input class="gsr-input" type="text" maxlength="80" data-tx="cw-text" value="' + esc(c.text) + '" autocomplete="off" spellcheck="false">') +
        '<div class="gsr-tx-grid">' + field("SPEED (WPM, 5–35)", num("cw-wpm", c.wpm, 5, 35, 1)) + field("SIDETONE (Hz)", num("cw-tone", c.tone, 300, 1500, 10)) +
        field("REPEAT GAP (s)", num("cw-interval", c.interval, 1, 30, 1)) +
        '<label class="gsr-tx-check"><input type="checkbox" data-tx="cw-repeat"' + (c.repeat ? " checked" : "") + "><span>REPEAT until stopped</span></label></div>" +
        '<p class="gsr-tx-morse" data-tx-morse>' + esc(morseText(c.text)) + "</p>" +
        '<p class="gsr-hint">On-off keyed carrier (A1A). Identify with your callsign as your licence requires.</p>';
    }
    if (tx.mode === "fm") {
      const f = tx.fm;
      const srcs = [["tone", "SINGLE TONE"], ["dual", "DUAL TONE"], ["dtmf", "DTMF"], ["ctcss", "CTCSS"], ["mic", "LIVE MIC PTT"]];
      let extra = "";
      if (f.src === "tone") extra = field("TONE (Hz)", num("fm-tone", f.tone, 50, 4000, 10));
      else if (f.src === "dual") extra = field("TONE 1 (Hz)", num("fm-tone", f.tone, 50, 4000, 10)) + field("TONE 2 (Hz)", num("fm-tone2", f.tone2, 50, 4000, 10));
      else if (f.src === "dtmf") extra = '<div class="gsr-tx-wide">' + field("DTMF SEQUENCE", '<input class="gsr-input" type="text" maxlength="32" data-tx="fm-dtmf" value="' + esc(f.dtmf) + '" autocomplete="off">') +
        '<div class="gsr-tx-dtmf">' + ["1", "2", "3", "A", "4", "5", "6", "B", "7", "8", "9", "C", "*", "0", "#", "D"].map((k) => '<button type="button" class="gsr-chip" data-tx-dtmf="' + k + '">' + k + "</button>").join("") + "</div></div>";
      else if (f.src === "ctcss") extra = field("CTCSS TONE (Hz)", '<select class="gsr-input" data-tx="fm-ctcss">' + CTCSS.map((t) => '<option value="' + t + '"' + (t === f.ctcss ? " selected" : "") + ">" + t.toFixed(1) + "</option>").join("") + "</select>");
      else extra = '<div class="gsr-tx-wide gsr-row"><button type="button" class="gsr-btn gsr-tx-ptt" data-tx-ptt aria-pressed="' + (f.pttDown || f.pttLatch ? "true" : "false") + '">PUSH TO TALK (HOLD)</button>' +
        '<button type="button" class="gsr-btn" data-tx-act="ptt-latch" aria-pressed="' + (f.pttLatch ? "true" : "false") + '">' + (f.pttLatch ? "PTT LATCH: ON" : "PTT LATCH: OFF") + "</button></div>" +
        '<p class="gsr-hint gsr-tx-wide">Hold PUSH TO TALK (mouse, touch or Space) to send mic audio, or switch on PTT LATCH. Mic needs browser microphone permission (HTTPS).' + (tx.mic && tx.mic.error ? " " + esc(tx.mic.error) : "") + "</p>";
      return freqBlock(f.freq) +
        '<div class="gsr-seg gsr-tx-seg2" data-tx-fmmodes>' + ["NFM", "WFM"].map((m) => '<button type="button" data-tx-fmmode="' + m + '" aria-pressed="' + (f.mode === m ? "true" : "false") + '">' + (m === "NFM" ? "NFM ±5 kHz" : "WFM ±75 kHz") + "</button>").join("") + "</div>" +
        '<div class="gsr-chips gsr-tx-srcs">' + srcs.map(([id, l]) => '<button type="button" class="gsr-chip' + (f.src === id ? " on" : "") + '" data-tx-src="' + id + '">' + l + "</button>").join("") + "</div>" +
        '<div class="gsr-tx-grid">' + extra + "</div>";
    }
    if (tx.mode === "sstv") {
      const s = tx.sstv;
      return freqBlock(s.freq) +
        '<div class="gsr-seg gsr-tx-seg2">' + [["scottie1", "SCOTTIE 1"], ["martin1", "MARTIN 1"]].map(([id, l]) => '<button type="button" data-tx-sstvmode="' + id + '" aria-pressed="' + (s.mode === id ? "true" : "false") + '">' + l + "</button>").join("") + "</div>" +
        field("CALLSIGN / LABEL ON CARD", '<input class="gsr-input" type="text" maxlength="24" data-tx="sstv-label" value="' + esc(s.label) + '" autocomplete="off" spellcheck="false">') +
        '<div class="gsr-tx-grid">' + field("YOUR IMAGE (optional)", '<input class="gsr-input gsr-tx-file" type="file" accept="image/*" data-tx="sstv-file">') +
        '<div class="gsr-tx-field"><span>SOURCE</span><button type="button" class="gsr-btn" data-tx-act="sstv-bars"' + (s.img ? "" : " disabled") + ">USE COLOR BARS</button></div></div>" +
        '<div class="gsr-tx-canvas"><canvas data-tx-sstv width="320" height="256" aria-label="SSTV test card preview"></canvas></div>' +
        '<p class="gsr-hint">320 × 256 picture sent as FM audio tones (1500 Hz black – 2300 Hz white) with the VIS header. About ' + Math.round(sstvDuration(s.mode)) + " s" + (sstvDuration(s.mode) > TX_LIMIT_S ? " (longer than the " + TX_LIMIT_S + " s RF limit, so RF TX stops part-way; the audio preview plays it all)" : "") + ". " + (s.img ? "Image: " + esc(s.imgName) : "Built-in color-bar test card.") + "</p>";
    }
    const o = tx.ook;
    return freqBlock(o.freq) +
      field("BIT PATTERN (0 = carrier off, 1 = carrier on)", '<input class="gsr-input gsr-tx-bits" type="text" maxlength="512" data-tx="ook-bits" value="' + esc(o.bits) + '" autocomplete="off" spellcheck="false">') +
      '<div class="gsr-tx-grid">' + field("BIT RATE (bps, 100–20000)", num("ook-bps", o.bps, 100, 20000, 10)) + field("REPEAT COUNT (1–10)", num("ook-repeat", o.repeat, 1, 10, 1)) + "</div>" +
      '<div class="gsr-tx-canvas gsr-tx-wave"><canvas data-tx-ook width="640" height="120" aria-label="OOK waveform preview"></canvas></div>' +
      '<p class="gsr-hint">On-off keying for testing your own ISM-band receiver or sensor on the bench (dummy load or close range). Repeats are separated by 8 bit-times of silence.</p>';
  }
  function morseText(text) {
    return String(text || "").toUpperCase().split("").map((ch) => (ch === " " ? "/" : MORSE[ch] || "")).filter(Boolean).join(" ").replace(/\s*\/\s*/g, "   /   ");
  }
  function render(force) {
    const p = pane(); if (!p) return;
    if (!tx.built || force) {
      p.innerHTML =
        '<div class="gsr-tx-card">' +
        '<div class="gsr-dec-head"><strong>TRANSMIT · LEGAL HACKRF TX</strong><span class="gsr-dec-pill" data-tx-pill>IDLE</span></div>' +
        '<p class="gsr-hint" data-tx-radio></p>' +
        '<div class="gsr-chips gsr-tx-modes">' + MODES.map(([id, l]) => '<button type="button" class="gsr-chip" data-tx-mode="' + id + '">' + l + "</button>").join("") + "</div>" +
        '<div class="gsr-tx-mode" data-tx-modebody></div>' +
        '<div class="gsr-tx-safety">' +
        '<label class="gsr-tx-check gsr-tx-safe"><input type="checkbox" data-tx="safe"><span>Licensed ham/ISM band or 50Ω dummy load confirmed</span></label>' +
        '<div class="gsr-tx-grid">' + field("TX VGA GAIN (dB, 0–47)", num("txvga", tx.txvga, 0, 47, 1)) +
        '<label class="gsr-tx-check"><input type="checkbox" data-tx="amp"><span>RF AMP (+14 dB, default off)</span></label></div>' +
        '<p class="gsr-hint">RF transmit stops by itself after ' + TX_LIMIT_S + ' s. Only transmit where you are licensed or into a dummy load. No jamming, spoofing or replaying other people\'s devices.</p>' +
        "</div>" +
        '<div class="gsr-tx-actions">' +
        '<button type="button" class="gsr-btn" data-tx-act="preview">PREVIEW AUDIO</button>' +
        '<button type="button" class="gsr-btn gsr-primary" data-tx-act="tx">TRANSMIT (HACKRF)</button>' +
        '<button type="button" class="gsr-btn gsr-tx-stop" data-tx-act="stop">■ STOP TX</button>' +
        "</div>" +
        '<div class="gsr-tx-prog"><i data-tx-prog></i></div>' +
        '<p class="gsr-bar-msg" data-tx-status role="status"></p>' +
        "</div>";
      tx.built = true;
      if (!p.dataset.txWired) {
        p.dataset.txWired = "1";
        p.addEventListener("click", onClick);
        p.addEventListener("input", onInput);
        p.addEventListener("change", onChange);
        p.addEventListener("pointerdown", onPttDown);
        p.addEventListener("pointerup", onPttUp);
        p.addEventListener("pointercancel", onPttUp);
        p.addEventListener("pointerleave", onPttUp);
        p.addEventListener("keydown", (e) => { if (e.code === "Space" && e.target.matches("[data-tx-ptt]") && !e.repeat) { e.preventDefault(); ptt(true); } });
        p.addEventListener("keyup", (e) => { if (e.code === "Space" && e.target.matches("[data-tx-ptt]")) { e.preventDefault(); ptt(false); } });
      }
      renderMode();
    }
    update();
  }
  function renderMode() {
    const p = pane(); if (!p) return;
    for (const b of p.querySelectorAll("[data-tx-mode]")) b.classList.toggle("on", b.dataset.txMode === tx.mode);
    p.querySelector("[data-tx-modebody]").innerHTML = modeHtml();
    if (tx.mode === "sstv") drawSstv();
    if (tx.mode === "ook") drawOok();
  }
  function update() {
    const p = pane(); if (!p) return;
    const running = Boolean(tx.session || tx.preview);
    const k = radioKind();
    // The TRANSMIT pane is only built once that tab was opened; closing the Workbench before then
    // must not throw (it used to raise "Cannot set properties of null").
    if (!p.querySelector('[data-tx-act="tx"]')) return;
    const txBtn = p.querySelector('[data-tx-act="tx"]');
    txBtn.disabled = !tx.safe || k !== "hackrf" || running;
    txBtn.title = !tx.safe ? "Tick the safety acknowledgement first" : k !== "hackrf" ? "Connect a HackRF to transmit" : "";
    const pv = p.querySelector('[data-tx-act="preview"]');
    pv.disabled = running && !tx.preview;
    const stop = p.querySelector('[data-tx-act="stop"]');
    stop.disabled = !running;
    const pill = p.querySelector("[data-tx-pill]");
    const pillText = tx.session ? "● TX ON AIR" : tx.preview ? "PREVIEW" : "IDLE";
    if (pill.textContent !== pillText) pill.textContent = pillText;
    pill.classList.toggle("is-live", Boolean(tx.session));
    pill.classList.toggle("is-tx", Boolean(tx.session));
    const rn = p.querySelector("[data-tx-radio]"); const note = radioNote();
    if (rn.textContent !== note) rn.textContent = note;
    const stt = p.querySelector("[data-tx-status]");
    if (stt.textContent !== tx.status) stt.textContent = tx.status;
    p.querySelector("[data-tx-prog]").style.width = Math.round(Math.max(0, Math.min(1, tx.progress)) * 100) + "%";
    const safe = p.querySelector('[data-tx="safe"]'); if (safe.checked !== tx.safe) safe.checked = tx.safe;
  }
  function setStatus(s) { tx.status = s; update(); }

  function onClick(e) {
    const t = e.target;
    const m = t.closest("[data-tx-mode]");
    if (m) { if (tx.session || tx.preview) stopAll("mode changed"); tx.mode = m.dataset.txMode; renderMode(); update(); return; }
    const pr = t.closest("[data-tx-preset]");
    if (pr) { const f = Number(pr.dataset.txPreset); setFreq(f); renderMode(); return; }
    const fm = t.closest("[data-tx-fmmode]");
    if (fm) { tx.fm.mode = fm.dataset.txFmmode; renderMode(); return; }
    const src = t.closest("[data-tx-src]");
    if (src) { if (tx.session || tx.preview) stopAll("source changed"); tx.fm.src = src.dataset.txSrc; renderMode(); update(); return; }
    const dk = t.closest("[data-tx-dtmf]");
    if (dk) { tx.fm.dtmf = (tx.fm.dtmf + dk.dataset.txDtmf).slice(-32); const i = pane().querySelector('[data-tx="fm-dtmf"]'); if (i) i.value = tx.fm.dtmf; return; }
    const sm = t.closest("[data-tx-sstvmode]");
    if (sm) { tx.sstv.mode = sm.dataset.txSstvmode; renderMode(); return; }
    const a = t.closest("[data-tx-act]");
    if (!a) return;
    const act = a.dataset.txAct;
    if (act === "preview") preview();
    else if (act === "tx") transmit();
    else if (act === "stop") stopAll("STOP TX");
    else if (act === "ptt-latch") { tx.fm.pttLatch = !tx.fm.pttLatch; renderMode(); }
    else if (act === "sstv-bars") { tx.sstv.img = null; tx.sstv.imgName = ""; renderMode(); }
  }
  function setFreq(f) { if (tx.mode === "cw") tx.cw.freq = f; else if (tx.mode === "fm") tx.fm.freq = f; else if (tx.mode === "sstv") tx.sstv.freq = f; else tx.ook.freq = f; }
  function readField(t) {
    const k = t.dataset.tx; if (!k) return;
    const v = t.value;
    if (k === "freq") { const f = clamp(String(v).replace(",", "."), 1, 6000, modeFreq()); setFreq(f); for (const b of pane().querySelectorAll("[data-tx-preset]")) b.classList.toggle("on", Math.abs(Number(b.dataset.txPreset) - f) < 1e-6); }
    else if (k === "cw-text") { tx.cw.text = v; const m = pane().querySelector("[data-tx-morse]"); if (m) m.textContent = morseText(v); }
    else if (k === "cw-wpm") tx.cw.wpm = clamp(v, 5, 35, 18);
    else if (k === "cw-tone") tx.cw.tone = clamp(v, 300, 1500, 700);
    else if (k === "cw-interval") tx.cw.interval = clamp(v, 1, 30, 5);
    else if (k === "cw-repeat") tx.cw.repeat = t.checked;
    else if (k === "fm-tone") tx.fm.tone = clamp(v, 50, 4000, 1000);
    else if (k === "fm-tone2") tx.fm.tone2 = clamp(v, 50, 4000, 1500);
    else if (k === "fm-dtmf") { tx.fm.dtmf = String(v).toUpperCase().replace(/[^0-9A-D*#]/g, ""); }
    else if (k === "fm-ctcss") tx.fm.ctcss = Number(v) || 100;
    else if (k === "sstv-label") { tx.sstv.label = v; drawSstv(); }
    else if (k === "ook-bits") { tx.ook.bits = String(v).replace(/[^01]/g, ""); drawOok(); }
    else if (k === "ook-bps") { tx.ook.bps = clamp(v, 100, 20000, 1000); drawOok(); }
    else if (k === "ook-repeat") tx.ook.repeat = clamp(v, 1, 10, 3);
    else if (k === "safe") { tx.safe = t.checked; if (!tx.safe && tx.session) stopAll("safety check cleared"); update(); }
    else if (k === "txvga") tx.txvga = clamp(v, 0, 47, 12);
    else if (k === "amp") tx.amp = t.checked;
  }
  function onInput(e) { if (e.target.dataset && e.target.dataset.tx && e.target.type !== "file" && e.target.type !== "checkbox") readField(e.target); }
  function onChange(e) {
    const t = e.target; if (!t.dataset || !t.dataset.tx) return;
    if (t.dataset.tx === "sstv-file") { loadImage(t.files && t.files[0]); return; }
    readField(t);
    if (t.dataset.tx === "ook-bits") t.value = tx.ook.bits;
    if (t.dataset.tx === "fm-dtmf") t.value = tx.fm.dtmf;
  }
  function onPttDown(e) { if (e.target.closest("[data-tx-ptt]")) { e.preventDefault(); ptt(true); } }
  function onPttUp(e) { if (e.target.closest("[data-tx-ptt]")) ptt(false); }

  // ------------------------------------------------------------------ audio context
  let AC = null;
  function audio() {
    if (!AC) { const C = root.AudioContext || root.webkitAudioContext; if (!C) return null; AC = new C(); }
    if (AC.state === "suspended") AC.resume().catch(() => {});
    return AC;
  }

  // ------------------------------------------------------------------ signal generators
  // A generator yields mono audio samples in [-1, 1] at any sample rate through next(rate) and
  // says whether it is keyed on (for OOK / CW carrier keying). t is in seconds.
  function morsePlan(text, wpm, repeat, interval) {
    const dit = 1.2 / clamp(wpm, 5, 35, 18);
    const ev = []; let t = 0;
    const words = String(text || "").toUpperCase().trim().split(/\s+/).filter(Boolean);
    words.forEach((w, wi) => {
      for (const ch of w) {
        const code = MORSE[ch]; if (!code) continue;
        for (let i = 0; i < code.length; i += 1) {
          const len = code[i] === "-" ? 3 * dit : dit;
          ev.push([t, t + len]); t += len;
          if (i < code.length - 1) t += dit;
        }
        t += 3 * dit;
      }
      if (wi < words.length - 1) t += 4 * dit;
    });
    const total = t + dit;
    return { ev, total, cycle: total + (repeat ? Math.max(0.5, interval) : 0), repeat: Boolean(repeat) };
  }
  function cwGen(plan, tone) {
    const ramp = 0.004;
    return {
      duration: plan.repeat ? Infinity : plan.total,
      keyed: true,
      at(time) { // 0..1 envelope
        let tt = time;
        if (plan.repeat) tt = time % plan.cycle; else if (time > plan.total) return 0;
        // binary search
        let lo = 0, hi = plan.ev.length - 1;
        while (lo <= hi) { const mid = (lo + hi) >> 1; const [a, b] = plan.ev[mid]; if (tt < a) hi = mid - 1; else if (tt >= b) lo = mid + 1; else { const r = Math.min(1, (tt - a) / ramp, (b - tt) / ramp); return 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, r)); } }
        return 0;
      },
      tone,
    };
  }

  function fmAudioGen(f) {
    // returns { sample(t) -> audio, gate(t) -> bool, duration }
    if (f.src === "tone") return { sample: (t) => Math.sin(2 * Math.PI * f.tone * t), duration: Infinity };
    if (f.src === "dual") return { sample: (t) => 0.5 * Math.sin(2 * Math.PI * f.tone * t) + 0.5 * Math.sin(2 * Math.PI * f.tone2 * t), duration: Infinity };
    if (f.src === "ctcss") return { sample: (t) => 0.6 * Math.sin(2 * Math.PI * f.ctcss * t), duration: Infinity };
    if (f.src === "dtmf") {
      const seq = (f.dtmf || "").toUpperCase().split("").filter((c) => DTMF[c]);
      const on = 0.12, off = 0.06, step = on + off;
      const total = seq.length * step + 0.3;
      return {
        duration: total,
        sample: (t) => { const x = t % total; const i = Math.floor(x / step); if (i >= seq.length) return 0; if (x - i * step > on) return 0; const [a, b] = DTMF[seq[i]]; return 0.5 * Math.sin(2 * Math.PI * a * t) + 0.5 * Math.sin(2 * Math.PI * b * t); },
      };
    }
    return null;
  }

  // SSTV: builds a list of tone segments [duration, freq] (freq 0 = unused).
  const SSTV_MODES = {
    scottie1: { vis: 60, sync: 0.009, porch: 0.0015, scan: 0.13824, sep: 0, order: "scottie" },
    martin1: { vis: 44, sync: 0.004862, porch: 0.000572, scan: 0.146432, sep: 0.000572, order: "martin" },
  };
  function sstvSegments(mode) {
    const m = SSTV_MODES[mode] || SSTV_MODES.scottie1;
    const seg = [[0.3, 1900], [0.01, 1200], [0.3, 1900], [0.03, 1200]];
    let ones = 0;
    for (let b = 0; b < 7; b += 1) { const bit = (m.vis >> b) & 1; ones += bit; seg.push([0.03, bit ? 1100 : 1300]); }
    seg.push([0.03, ones % 2 ? 1100 : 1300]);
    seg.push([0.03, 1200]);
    const px = m.scan / 320;
    const line = (img, y, ch) => { for (let x = 0; x < 320; x += 1) { const v = img[(y * 320 + x) * 3 + ch]; seg.push([px, 1500 + (v / 255) * 800]); } };
    const img = sstvPixels();
    if (m.order === "scottie") {
      seg.push([m.sync, 1200]);
      for (let y = 0; y < 256; y += 1) {
        seg.push([m.porch, 1500]); line(img, y, 1);
        seg.push([m.porch, 1500]); line(img, y, 2);
        seg.push([m.sync, 1200]);
        seg.push([m.porch, 1500]); line(img, y, 0);
      }
    } else {
      for (let y = 0; y < 256; y += 1) {
        seg.push([m.sync, 1200]); seg.push([m.porch, 1500]);
        line(img, y, 1); seg.push([m.sep, 1500]);
        line(img, y, 2); seg.push([m.sep, 1500]);
        line(img, y, 0);
      }
    }
    // prefix sums
    const starts = new Float64Array(seg.length + 1);
    for (let i = 0; i < seg.length; i += 1) starts[i + 1] = starts[i] + seg[i][0];
    return { seg, starts, duration: starts[seg.length] };
  }
  function sstvDuration(mode) { const m = SSTV_MODES[mode] || SSTV_MODES.scottie1; return 1.0 + 256 * (m.order === "scottie" ? m.scan * 3 + m.porch * 3 + m.sync : m.scan * 3 + m.porch + m.sync + m.sep * 2) + 0.3; }
  function sstvCanvas() {
    const c = document.createElement("canvas"); c.width = 320; c.height = 256;
    const g = c.getContext("2d");
    const s = tx.sstv;
    if (s.img) {
      const iw = s.img.width, ih = s.img.height, sc = Math.max(320 / iw, 256 / ih);
      g.fillStyle = "#000"; g.fillRect(0, 0, 320, 256);
      g.drawImage(s.img, (320 - iw * sc) / 2, (256 - ih * sc) / 2, iw * sc, ih * sc);
    } else {
      const bars = ["#ffffff", "#ffff00", "#00ffff", "#00ff00", "#ff00ff", "#ff0000", "#0000ff", "#000000"];
      bars.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 40, 0, 40, 170); });
      const low = ["#0000ff", "#000000", "#ff00ff", "#000000", "#00ffff", "#000000", "#ffffff", "#000000"];
      low.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 40, 170, 40, 22); });
      for (let i = 0; i < 320; i += 1) { const v = Math.round((i / 319) * 255); g.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; g.fillRect(i, 192, 1, 18); }
      g.fillStyle = "#0b1117"; g.fillRect(0, 210, 320, 46);
    }
    // label strip
    g.fillStyle = "rgba(11,17,23,0.82)"; g.fillRect(0, 214, 320, 38);
    g.fillStyle = "#e2e8f0"; g.font = "bold 24px monospace"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(s.label || "").toUpperCase().slice(0, 24), 160, 233, 310);
    return c;
  }
  function sstvPixels() { return sstvCanvas().getContext("2d").getImageData(0, 0, 320, 256).data; }
  function drawSstv() { const p = pane(); const c = p && p.querySelector("[data-tx-sstv]"); if (!c) return; c.getContext("2d").drawImage(sstvCanvas(), 0, 0); tx.sstvDrawn = true; }
  function loadImage(file) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => { tx.sstv.img = im; tx.sstv.imgName = file.name; URL.revokeObjectURL(url); renderMode(); };
    im.onerror = () => { URL.revokeObjectURL(url); setStatus("That image could not be opened."); };
    im.src = url;
  }
  function sstvGen(plan) {
    let idx = 0;
    return {
      duration: plan.duration,
      freqAt(t) {
        if (t >= plan.duration) return 0;
        while (idx < plan.seg.length - 1 && t >= plan.starts[idx + 1]) idx += 1;
        while (idx > 0 && t < plan.starts[idx]) idx -= 1;
        return plan.seg[idx][1];
      },
    };
  }

  function ookPlan(o) {
    const bits = (o.bits || "").replace(/[^01]/g, "") || "0";
    return { bits, bps: clamp(o.bps, 100, 20000, 1000), repeat: clamp(o.repeat, 1, 10, 3), gap: 8 };
  }
  function ookAt(plan, t) {
    const bitT = 1 / plan.bps, frame = (plan.bits.length + plan.gap) * bitT;
    const r = Math.floor(t / frame); if (r >= plan.repeat) return 0;
    const i = Math.floor((t - r * frame) / bitT);
    return i < plan.bits.length && plan.bits[i] === "1" ? 1 : 0;
  }
  function ookDuration(plan) { return (plan.repeat * (plan.bits.length + plan.gap)) / plan.bps; }
  function drawOok() {
    const p = pane(); const c = p && p.querySelector("[data-tx-ook]"); if (!c) return;
    const g = c.getContext("2d"), W = c.width, H = c.height;
    g.fillStyle = "#0b1117"; g.fillRect(0, 0, W, H);
    const plan = ookPlan(tx.ook);
    const total = ookDuration(plan);
    g.strokeStyle = "rgba(148,163,184,0.16)"; for (let y = 0; y < H; y += H / 4) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
    g.strokeStyle = "#38bdf8"; g.lineWidth = 2; g.beginPath();
    const hi = 22, lo = H - 30;
    let prev = null;
    for (let x = 0; x < W; x += 1) {
      const v = ookAt(plan, ((x + 0.5) / W) * total) ? hi : lo;
      if (prev === null) g.moveTo(x, v); else { if (v !== prev) g.lineTo(x, v); g.lineTo(x, v); }
      prev = v;
    }
    g.stroke();
    g.fillStyle = "#94a3b8"; g.font = "12px monospace"; g.textAlign = "left";
    g.fillText(plan.bits.length + " bits · " + plan.bps + " bps · ×" + plan.repeat + " · " + total.toFixed(3) + " s", 6, H - 8);
    tx.ookDrawn = true;
  }

  // ------------------------------------------------------------------ renderers: audio preview + IQ
  // Build a "voice" object for the current mode: { duration, audio(t), iq(t) -> [i,q] or keyed carrier }.
  function makeVoice(rate, forIq) {
    if (tx.mode === "cw") {
      const plan = morsePlan(tx.cw.text, tx.cw.wpm, tx.cw.repeat, tx.cw.interval);
      const gen = cwGen(plan, tx.cw.tone);
      let ph = 0;
      return {
        duration: gen.duration, kind: "cw",
        audio(t) { return 0.6 * gen.at(t) * Math.sin(2 * Math.PI * gen.tone * t); },
        iqSample(t, out) { const e = gen.at(t); out[0] = e * AMP; out[1] = 0; },
        progress(t) { return plan.repeat ? (t % plan.cycle) / plan.cycle : Math.min(1, t / plan.total); },
        _ph: ph,
      };
    }
    if (tx.mode === "fm") {
      const f = tx.fm;
      const dev = f.mode === "WFM" ? 75e3 : 5e3;
      let phase = 0, lastT = -1;
      if (f.src === "mic") {
        const mic = tx.mic;
        return {
          duration: Infinity, kind: "mic",
          audio(t) { return micSample(mic, t); },
          iqSample(t, out, dt) { const a = (tx.fm.pttDown || tx.fm.pttLatch) ? micSample(mic, t) : 0; phase += 2 * Math.PI * dev * a * dt; out[0] = AMP * Math.cos(phase); out[1] = AMP * Math.sin(phase); },
          progress() { return 0; },
        };
      }
      const g = fmAudioGen(f) || fmAudioGen(Object.assign({}, f, { src: "tone" }));
      return {
        duration: g.duration, kind: "fm",
        audio(t) { return 0.6 * g.sample(t); },
        iqSample(t, out, dt) { phase += 2 * Math.PI * dev * Math.max(-1, Math.min(1, g.sample(t))) * dt; out[0] = AMP * Math.cos(phase); out[1] = AMP * Math.sin(phase); },
        progress(t) { return Number.isFinite(g.duration) ? Math.min(1, t / g.duration) : (t % 5) / 5; },
        _l: lastT,
      };
    }
    if (tx.mode === "sstv") {
      const plan = sstvSegments(tx.sstv.mode);
      const g = sstvGen(plan);
      let phase = 0, iqPhase = 0;
      return {
        duration: plan.duration, kind: "sstv",
        audio(t, dt) { const fr = g.freqAt(t); phase += 2 * Math.PI * fr * dt; return fr ? 0.6 * Math.sin(phase) : 0; },
        // NFM: the SSTV audio tone itself modulates the carrier (deviation 4 kHz).
        iqSample(t, out, dt) { const fr = g.freqAt(t); phase += 2 * Math.PI * fr * dt; iqPhase += 2 * Math.PI * 4000 * (fr ? Math.sin(phase) : 0) * dt; out[0] = AMP * Math.cos(iqPhase); out[1] = AMP * Math.sin(iqPhase); },
        progress(t) { return Math.min(1, t / plan.duration); },
      };
    }
    const plan = ookPlan(tx.ook);
    const dur = ookDuration(plan);
    let aph = 0;
    return {
      duration: dur, kind: "ook",
      audio(t, dt) { aph += 2 * Math.PI * 900 * dt; return 0.25 * ookAt(plan, t) * Math.sin(aph); },
      iqSample(t, out) { const e = ookAt(plan, t); out[0] = e * AMP; out[1] = 0; },
      progress(t) { return Math.min(1, t / dur); },
    };
  }

  // ------------------------------------------------------------------ mic
  function micSample(mic, t) {
    if (!mic || !mic.buf) return 0;
    // read the most recent audio, mapped by elapsed time within the ring
    const b = mic.buf; const n = b.length;
    const idx = Math.floor(t * mic.rate) % n;
    return b[(mic.offset + idx) % n] || 0;
  }
  async function ensureMic() {
    if (tx.mic && tx.mic.stream) return tx.mic;
    try {
      const stream = await root.navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
      const ac = audio();
      const src = ac.createMediaStreamSource(stream);
      const proc = ac.createScriptProcessor(2048, 1, 1);
      const ring = new Float32Array(ac.sampleRate * 2);
      const mic = { stream, src, proc, buf: ring, rate: ac.sampleRate, w: 0, offset: 0, error: "" };
      proc.onaudioprocess = (e) => { const d = e.inputBuffer.getChannelData(0); for (let i = 0; i < d.length; i += 1) { ring[mic.w] = d[i]; mic.w = (mic.w + 1) % ring.length; } };
      src.connect(proc); proc.connect(ac.destination);
      tx.mic = mic;
      return mic;
    } catch (e) {
      tx.mic = { error: "Microphone unavailable: " + ((e && e.message) || "permission denied") + "." };
      return null;
    }
  }
  function releaseMic() {
    const m = tx.mic; if (!m || !m.stream) return;
    try { m.proc.disconnect(); m.src.disconnect(); } catch (e) { /* */ }
    for (const tr of m.stream.getTracks()) tr.stop();
    tx.mic = null;
  }
  function ptt(down) {
    if (tx.mode !== "fm" || tx.fm.src !== "mic") return;
    tx.fm.pttDown = down;
    const b = pane() && pane().querySelector("[data-tx-ptt]"); if (b) b.setAttribute("aria-pressed", down || tx.fm.pttLatch ? "true" : "false");
  }

  // ------------------------------------------------------------------ PREVIEW AUDIO
  async function preview() {
    if (tx.preview || tx.session) return;
    const ac = audio(); if (!ac) { setStatus("Web Audio is not available in this browser."); return; }
    if (tx.mode === "fm" && tx.fm.src === "mic") { const m = await ensureMic(); renderMode(); if (!m) { setStatus(tx.mic.error); return; } }
    const voice = makeVoice(ac.sampleRate, false);
    const proc = ac.createScriptProcessor(2048, 0, 1);
    const gain = ac.createGain(); gain.gain.value = 0.8;
    let n = 0; const dt = 1 / ac.sampleRate;
    const started = ac.currentTime;
    const pv = { proc, gain, voice, timer: 0 };
    tx.preview = pv; tx.progress = 0; tx.stats.previewSessions += 1;
    proc.onaudioprocess = (e) => {
      const out = e.outputBuffer.getChannelData(0);
      for (let i = 0; i < out.length; i += 1) {
        const t = n * dt; n += 1;
        out[i] = (Number.isFinite(voice.duration) && t >= voice.duration) ? 0 : voice.audio(t, dt);
      }
    };
    proc.connect(gain); gain.connect(ac.destination);
    setStatus("Playing audio preview" + (voice.kind === "mic" ? " of the microphone (speak; PTT only affects RF)" : "") + "…");
    pv.timer = setInterval(() => {
      if (tx.preview !== pv) return;
      const t = ac.currentTime - started;
      tx.elapsed = t; tx.progress = voice.progress(t);
      if (Number.isFinite(voice.duration) && t >= voice.duration + 0.15) { stopPreview(); setStatus("Audio preview finished."); }
      else if (t > 180) { stopPreview(); setStatus("Audio preview stopped after 3 minutes."); }
      else update();
    }, 150);
    update();
  }
  function stopPreview() {
    const pv = tx.preview; if (!pv) return;
    tx.preview = null; clearInterval(pv.timer);
    try { pv.proc.onaudioprocess = null; pv.proc.disconnect(); pv.gain.disconnect(); } catch (e) { /* */ }
    tx.progress = 0; update();
  }

  // ------------------------------------------------------------------ HackRF TX over WebUSB
  function fillChunk(voice, stt, buf) {
    const dt = 1 / TX_RATE; const out = [0, 0];
    const n = buf.length >> 1;
    let done = false;
    for (let k = 0; k < n; k += 1) {
      const t = stt.n * dt;
      if (Number.isFinite(voice.duration) && t >= voice.duration) { buf[2 * k] = 0; buf[2 * k + 1] = 0; done = true; }
      else { voice.iqSample(t, out, dt); buf[2 * k] = Math.max(-127, Math.min(127, Math.round(out[0]))); buf[2 * k + 1] = Math.max(-127, Math.min(127, Math.round(out[1]))); }
      stt.n += 1;
    }
    return done;
  }
  async function transmit() {
    if (tx.session || tx.preview) { if (tx.preview) stopPreview(); else return; }
    const h = host(); const dev = h && h.device();
    if (!tx.safe) { setStatus("Tick “Licensed ham/ISM band or 50Ω dummy load confirmed” before RF transmit."); return; }
    if (radioKind() !== "hackrf") { setStatus(radioNote()); return; }
    const freq = Math.round(modeFreq() * 1e6);
    if (!(freq >= 1e6 && freq <= 6e9)) { setStatus("Frequency must be between 1 and 6000 MHz."); return; }
    if (tx.mode === "fm" && tx.fm.src === "mic") { const m = await ensureMic(); renderMode(); if (!m) { setStatus(tx.mic.error); return; } if (!tx.fm.pttLatch) tx.fm.pttLatch = false; }
    const voice = makeVoice(TX_RATE, true);
    const s = { dev, stop: false, reason: "", started: performance.now(), limit: TX_LIMIT_S, pending: [], sim: Boolean(dev.sim), usb: dev.dev, bytes: 0, timer: 0, done: false };
    tx.session = s; tx.stats.txSessions += 1; tx.progress = 0;
    setStatus("Starting HackRF transmit on " + (freq / 1e6).toFixed(4) + " MHz…");
    try {
      await h.pauseRx();
      if (s.stop) throw new Error("stopped");
      if (!s.sim) {
        dev.txAllowed = true;
        await dev.stop();
        await dev.setSampleRate(TX_RATE);
        await dev.setFrequency(freq);
        if (dev.setTxVgaGain) await dev.setTxVgaGain(tx.txvga);
        if (dev.setAmp) await dev.setAmp(tx.amp);
        if (dev.setBiasT) await dev.setBiasT(false);
        await dev.setTransceiverMode(2);
      }
      s.on = true;
      setStatus("● TRANSMITTING " + (freq / 1e6).toFixed(4) + " MHz · TX VGA " + tx.txvga + " dB" + (tx.amp ? " · RF amp on" : "") + " · auto-stop after " + TX_LIMIT_S + " s");
      s.timer = setInterval(() => {
        if (tx.session !== s) return;
        const el = (performance.now() - s.started) / 1000; tx.elapsed = el;
        tx.progress = voice.progress(el);
        if (el >= s.limit) { s.stop = true; s.reason = "TX time limit (" + TX_LIMIT_S + " s) reached"; }
        update();
      }, 200);
      const stt = { n: 0 };
      const depth = 4;
      while (!s.stop) {
        const buf = new Int8Array(CHUNK_SAMPLES * 2);
        const done = fillChunk(voice, stt, buf);
        if (!s.sim) {
          const p = s.usb.transferOut(2, buf).then((r) => { if (r && r.status && r.status !== "ok") throw new Error("USB " + r.status); });
          s.pending.push(p);
          if (s.pending.length >= depth) await s.pending.shift();
        } else {
          await sleep((CHUNK_SAMPLES / TX_RATE) * 1000 * depth / depth);
        }
        s.bytes += buf.length; tx.stats.bytesOut += buf.length;
        // keep real time roughly: don't queue too far ahead
        const sent = stt.n / TX_RATE, wall = (performance.now() - s.started) / 1000;
        if (sent - wall > 0.25) await sleep((sent - wall - 0.2) * 1000);
        if (voice.kind === "mic" && !tx.fm.pttDown && !tx.fm.pttLatch && s.micIdleSince == null) s.micIdleSince = performance.now();
        if (voice.kind === "mic" && (tx.fm.pttDown || tx.fm.pttLatch)) s.micIdleSince = null;
        if (done) { s.done = true; s.reason = s.reason || "Transmission finished"; break; }
      }
      if (s.pending.length) await Promise.all(s.pending).catch(() => {});
      // let the queued samples drain
      await sleep(150);
    } catch (e) {
      if (!s.reason) s.reason = s.stop ? "Stopped" : "TX error: " + ((e && e.message) || e);
    } finally {
      await endSession(s);
    }
  }
  async function endSession(s) {
    if (s.ended) return; s.ended = true;
    clearInterval(s.timer);
    const dev = s.dev;
    // ALWAYS leave TX: transceiver mode OFF, amp off, then back to receive.
    if (!s.sim && dev) {
      for (let i = 0; i < 2; i += 1) { try { await dev.setTransceiverMode(0); break; } catch (e) { await sleep(50); } }
      try { if (dev.setAmp) await dev.setAmp(false); } catch (e) { /* */ }
      dev.txAllowed = false;
    }
    if (tx.session === s) tx.session = null;
    tx.progress = 0;
    const h = host();
    try { if (h) await h.resumeRx(dev); } catch (e) { /* */ }
    const why = s.reason || (s.stop ? "Stopped" : "Transmission finished");
    tx.stats.lastStop = why;
    setStatus("TX stopped: " + why + ". HackRF back in receive mode.");
    const hh = host(); if (hh && hh.log) hh.log("TRANSMIT: " + why + " (" + (s.bytes / 2 / TX_RATE).toFixed(1) + " s of samples)");
  }
  function stopAll(reason) {
    if (tx.preview) { stopPreview(); setStatus("Audio preview stopped."); }
    const s = tx.session;
    if (s) { s.stop = true; s.reason = reason || "Stopped"; setStatus("Stopping TX…"); }
    if (tx.fm.pttDown) ptt(false);
    update();
  }

  // ------------------------------------------------------------------ wiring
  function wireGlobal() {
    if (tx.wiredGlobal) return; tx.wiredGlobal = true;
    root.addEventListener("pagehide", () => stopAll("page closed"));
    root.addEventListener("beforeunload", () => stopAll("page closed"));
    document.addEventListener("visibilitychange", () => { if (document.hidden && tx.session) stopAll("tab hidden"); });
    if (root.navigator && root.navigator.usb && root.navigator.usb.addEventListener) root.navigator.usb.addEventListener("disconnect", () => { if (tx.session) { tx.session.stop = true; tx.session.reason = "HackRF unplugged"; } });
  }
  function onShow() { wireGlobal(); render(false); }
  function onLeave() { if (tx.session) stopAll("left the TRANSMIT tab"); if (tx.preview) { stopPreview(); } }
  root.GsaSdrTx = {
    render: onShow, leave: onLeave, stopAll,
    state: () => ({ mode: tx.mode, safe: tx.safe, transmitting: Boolean(tx.session), previewing: Boolean(tx.preview), status: tx.status, radio: radioKind(), stats: Object.assign({}, tx.stats), sstvDrawn: Boolean(tx.sstvDrawn), ookDrawn: Boolean(tx.ookDrawn), limit: TX_LIMIT_S }),
    // test helpers (used by QA only)
    _morse: (t, w) => morsePlan(t, w, false, 0),
    _sstv: (m) => { const p = sstvSegments(m); return { duration: p.duration, segments: p.seg.length, head: p.seg.slice(0, 14) }; },
    _iq: (mode, n) => { const save = tx.mode; tx.mode = mode; const v = makeVoice(TX_RATE, true); tx.mode = save; const buf = new Int8Array(n * 2); fillChunk(v, { n: 0 }, buf); return Array.from(buf.slice(0, 40)); },
  };
})(window);
