/* sdr-mesh.app · CB Scanner inside the one-page SDR Workbench (receive only).
 * 40 US CB channels, scan with hold / skip / lockout, squelch, dwell time, priority
 * channel and a hit log. AM, USB and LSB are demodulated to audio in the browser from
 * the IQ samples of the user's own radio (HackRF / PortaPack / RTL-SDR) through the
 * existing workbench driver (GsaSdrDriver) and its WebUSB connection. Nothing here transmits.
 * Labels read the CMS site catalog (data-cb-* on #sdr-onepage-labels); the text here is fallback only.
 */
(function () {
  "use strict";
  if (window.SdrCbScanner) return;

  // US CB channels 1-40 (MHz). Channels 23/24/25 are out of order in the standard table.
  var CH = [26.965, 26.975, 26.985, 27.005, 27.015, 27.025, 27.035, 27.055, 27.065, 27.075,
            27.085, 27.105, 27.115, 27.125, 27.135, 27.155, 27.165, 27.175, 27.185, 27.205,
            27.215, 27.225, 27.255, 27.235, 27.245, 27.265, 27.275, 27.285, 27.295, 27.305,
            27.315, 27.325, 27.335, 27.345, 27.355, 27.365, 27.375, 27.385, 27.395, 27.405];
  var CENTER = 27.185e6; // channel 19, middle of the band
  var RATE = 2400000;

  function label(key, fallback) {
    var el = document.getElementById("sdr-onepage-labels");
    var v = el && el.getAttribute("data-cb-" + key);
    return v && v.trim() ? v.trim() : fallback;
  }
  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  var S = {
    dev: null, borrowed: false, source: "", running: false, scanning: false, hold: false,
    mode: "AM", squelch: -45, dwell: 300, priority: 9, usePriority: true,
    lockout: {}, cur: 19, listen: 19, step: 0, sinceStep: 0, open: false, hits: [],
    level: -120, levels: new Array(40).fill(-120), audio: null, audioNext: 0, muted: false,
    synth: null, synthTimer: null, rate: RATE, lastPriority: 0, heldBySignal: false, ui: null
  };

  // ---------------------------------------------------------------- DSP
  // Per-channel mixer + cascaded one-pole low-pass (~5 kHz) gives channel power and audio.
  function Chan(idx, rate) {
    this.idx = idx;
    this.w = -2 * Math.PI * (CH[idx] * 1e6 - CENTER) / rate;
    this.ph = 0;
    var fc = 5000;
    this.a = 1 - Math.exp(-2 * Math.PI * fc / rate);
    this.i1 = 0; this.q1 = 0; this.i2 = 0; this.q2 = 0;
    this.pow = 0; this.n = 0;
    this.dec = Math.max(1, Math.round(rate / 12000));
    this.dc = 0; this.prevI = 0; this.prevQ = 0;
    this.out = [];
  }
  Chan.prototype.reset = function () { this.pow = 0; this.n = 0; };
  Chan.prototype.push = function (I, Q, wantAudio, mode) {
    this.ph += this.w;
    if (this.ph > Math.PI) this.ph -= 2 * Math.PI; else if (this.ph < -Math.PI) this.ph += 2 * Math.PI;
    var c = Math.cos(this.ph), s = Math.sin(this.ph);
    var i = I * c - Q * s, q = I * s + Q * c;
    this.i1 += this.a * (i - this.i1); this.q1 += this.a * (q - this.q1);
    this.i2 += this.a * (this.i1 - this.i2); this.q2 += this.a * (this.q1 - this.q2);
    this.pow += this.i2 * this.i2 + this.q2 * this.q2; this.n++;
    if (!wantAudio) return;
    this.k = (this.k || 0) + 1;
    if (this.k < this.dec) return;
    this.k = 0;
    var x;
    if (mode === "AM") {
      var m = Math.sqrt(this.i2 * this.i2 + this.q2 * this.q2);
      this.dc += 0.002 * (m - this.dc);
      x = (m - this.dc) * 3;
    } else {
      // SSB phasing: I +/- quadrature difference keeps the upper (+) or lower (-) sideband.
      var dq = this.q2 - this.prevQ;
      x = (mode === "USB" ? this.i2 + dq * 1.3 : this.i2 - dq * 1.3) * 3;
    }
    this.prevI = this.i2; this.prevQ = this.q2;
    this.out.push(Math.max(-1, Math.min(1, x)));
  };
  Chan.prototype.db = function () { return this.n ? 10 * Math.log10(this.pow / this.n + 1e-12) : -120; };

  var chans = [], noiseFloor = -90;
  function buildChans(rate) { chans = CH.map(function (_, i) { return new Chan(i, rate); }); }

  function onIq(buf, fmt) {
    if (!S.running) return;
    var u8 = fmt === "u8";
    var a = u8 ? new Uint8Array(buf) : new Int8Array(buf);
    var n = a.length >> 1;
    var listen = S.listen - 1;
    for (var k = 0; k < n; k++) {
      var I = u8 ? (a[2 * k] - 127.5) / 127.5 : a[2 * k] / 128;
      var Q = u8 ? (a[2 * k + 1] - 127.5) / 127.5 : a[2 * k + 1] / 128;
      for (var c = 0; c < 40; c++) chans[c].push(I, Q, c === listen, S.mode);
    }
    var levels = [];
    for (var j = 0; j < 40; j++) { levels[j] = chans[j].db(); chans[j].reset(); }
    S.levels = levels;
    S.level = levels[listen];
    var sorted = levels.slice().sort(function (x, y) { return x - y; });
    noiseFloor = sorted[10];
    playAudio(chans[listen].out);
    chans[listen].out = [];
    scanTick(n / S.rate * 1000);
    renderLive();
  }

  function playAudio(samples) {
    if (!samples.length || S.muted) return;
    var ac = S.audio;
    if (!ac) return;
    var buf = ac.createBuffer(1, samples.length, Math.round(S.rate / chans[0].dec));
    buf.copyToChannel(Float32Array.from(samples), 0);
    var src = ac.createBufferSource();
    src.buffer = buf; src.connect(ac.destination);
    var now = ac.currentTime;
    if (S.audioNext < now + 0.05 || S.audioNext > now + 0.8) S.audioNext = now + 0.15;
    src.start(S.audioNext);
    S.audioNext += buf.duration;
  }
  function ensureAudio() {
    if (S.audio) { if (S.audio.state === "suspended") S.audio.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) S.audio = new AC({ latencyHint: "interactive" });
  }

  // ---------------------------------------------------------------- scan logic
  function active(ch) { return S.levels[ch - 1] >= S.squelch; }
  function nextChannel(from) {
    for (var k = 1; k <= 40; k++) {
      var c = ((from - 1 + k) % 40) + 1;
      if (!S.lockout[c]) return c;
    }
    return from;
  }
  function logHit(ch) {
    var last = S.lastHit && S.lastHit.ch === ch && Date.now() - S.lastHit.t < 3000 ? S.lastHit : null;
    if (last) { last.level = Math.max(last.level, S.level); renderLog(); return; }
    var h = { ch: ch, t: Date.now(), level: S.levels[ch - 1] };
    S.lastHit = h;
    S.hits.unshift(h);
    if (S.hits.length > 100) S.hits.pop();
    renderLog();
  }
  function tune(ch) { S.cur = ch; S.listen = ch; S.sinceStep = 0; S.heldBySignal = false; renderChannels(); }

  function scanTick(ms) {
    if (!S.scanning) {
      if (active(S.listen)) logHit(S.listen);
      return;
    }
    S.sinceStep += ms;
    // Priority channel: check it often; jump to it when it is busy.
    if (S.usePriority && S.priority && S.priority !== S.cur && !S.lockout[S.priority]) {
      S.lastPriority += ms;
      if (S.lastPriority > 500) {
        S.lastPriority = 0;
        if (active(S.priority)) { tune(S.priority); S.heldBySignal = true; logHit(S.priority); return; }
      }
    }
    if (active(S.cur)) {
      if (!S.heldBySignal) { S.heldBySignal = true; logHit(S.cur); }
      S.sinceStep = 0; // hold while the signal is above squelch
      return;
    }
    if (S.heldBySignal) { S.heldBySignal = false; S.sinceStep = 0; S.hang = 800; return; }
    if (S.hang > 0) { S.hang -= ms; return; } // short hang so brief pauses don't move on
    if (S.hold) return;
    if (S.sinceStep >= S.dwell) tune(nextChannel(S.cur));
  }

  // ---------------------------------------------------------------- radio (reuses the workbench driver)
  function host() { return window.GsaSdrTxHost || null; }
  function driver() { return window.GsaSdrDriver || null; }
  function setStatus(t) { var el = S.ui && S.ui.querySelector("[data-cb-status]"); if (el) el.textContent = t; }

  async function connectRadio() {
    var D = driver();
    if (!D) { setStatus(label("nodriver", "The radio driver is not loaded on this page.")); return; }
    var sup = D.support();
    if (!sup.ok) { setStatus(sup.reason); return; }
    ensureAudio();
    try {
      var shared = host() && host().device && host().device();
      if (shared && !shared.sim) {
        S.dev = shared; S.borrowed = true;
        await host().pauseRx();
      } else {
        var granted = await D.granted();
        var drv = granted.length ? await D.openDevice(granted[0]) : await D.request();
        if (drv && drv.portapack) {
          setStatus(label("portapack", "PortaPack: switch it to HackRF mode, then connect again."));
          if (D.portapackSwitchUsb) { try { await D.portapackSwitchUsb(drv.dev); } catch (e) {} }
          var hr = await D.waitForHackrf(8000).catch(function () { return null; });
          if (!hr) return;
          drv = await D.openDevice(hr);
        }
        S.dev = drv; S.borrowed = false;
      }
      S.rate = RATE;
      await S.dev.setSampleRate(RATE);
      await S.dev.setFrequency(CENTER);
      if (S.dev.setGain) await S.dev.setGain(60);
      buildChans(RATE);
      S.source = S.dev.name || "SDR";
      S.running = true;
      await S.dev.start(function (buf) { onIq(buf, S.dev.fmt); }, function () {});
      setStatus(label("connected", "Receiving from") + " " + S.source + (S.dev.kind === "rtl" ? ". " + label("rtl", RTL_NOTE) : ""));
      renderButtons();
    } catch (e) {
      setStatus(D.friendlyError ? D.friendlyError(e, S.dev && S.dev.kind) : String(e && e.message || e));
    }
  }

  async function stopRadio() {
    S.running = false; S.scanning = false;
    stopSynth();
    if (S.dev) {
      try { await S.dev.stop(); } catch (e) {}
      if (S.borrowed && host() && host().resumeRx) { try { await host().resumeRx(S.dev); } catch (e) {} }
      else { try { await S.dev.close(); } catch (e) {} }
    }
    S.dev = null; S.borrowed = false;
    setStatus(label("stopped", "Stopped."));
    renderButtons();
  }

  // ---------------------------------------------------------------- synthetic IQ test signal (no hardware)
  // Builds IQ blocks with an AM carrier (1 kHz tone) on one channel and an SSB tone on another.
  var synthState = { ph: {}, t: 0 };
  function synthBlock(n) {
    var out = new Int8Array(n * 2);
    var amCh = S.synthAm || 9, ssbCh = S.synthSsb || 36;
    var wAm = 2 * Math.PI * (CH[amCh - 1] * 1e6 - CENTER) / RATE;
    var wSsb = 2 * Math.PI * (CH[ssbCh - 1] * 1e6 + 1500 - CENTER) / RATE; // USB tone 1.5 kHz above carrier
    for (var k = 0; k < n; k++) {
      var t = synthState.t++;
      var tone = Math.sin(2 * Math.PI * 1000 * t / RATE);
      var amp = 0.25 * (1 + 0.6 * tone);
      var I = amp * Math.cos(wAm * t) + 0.2 * Math.cos(wSsb * t);
      var Q = amp * Math.sin(wAm * t) + 0.2 * Math.sin(wSsb * t);
      I += (Math.random() - 0.5) * 0.01; Q += (Math.random() - 0.5) * 0.01;
      out[2 * k] = Math.round(Math.max(-1, Math.min(1, I)) * 120);
      out[2 * k + 1] = Math.round(Math.max(-1, Math.min(1, Q)) * 120);
    }
    return out.buffer;
  }
  function startSynth() {
    ensureAudio();
    S.rate = RATE;
    buildChans(RATE);
    synthState.t = 0;
    S.running = true; S.source = "test";
    S.synthTimer = setInterval(function () { onIq(synthBlock(Math.round(RATE * 0.05)), "s8"); }, 50);
    setStatus(label("teston", "Test signal on: AM tone on channel 9, USB tone on channel 36. No radio needed."));
    renderButtons();
  }
  function stopSynth() { if (S.synthTimer) { clearInterval(S.synthTimer); S.synthTimer = null; } }

  var RTL_NOTE = "RTL-SDR: 27 MHz is below the range of many RTL-SDR tuners, so it needs direct sampling or an upconverter.";

  // ---------------------------------------------------------------- UI
  function build() {
    if (S.ui) return S.ui;
    var box = document.createElement("section");
    box.id = "sdr-cb-scanner";
    box.className = "sdr-cb";
    box.hidden = true;
    box.setAttribute("aria-labelledby", "sdr-cb-title");
    var grid = CH.map(function (f, i) {
      var c = i + 1;
      var tag = c === 9 ? '<small>' + esc(label("emergency", "Emergency")) + '</small>' : c === 19 ? '<small>' + esc(label("highway", "Highway")) + '</small>' : "";
      return '<button type="button" class="sdr-cb-ch' + (c === 9 || c === 19 ? " is-special" : "") + '" data-cb-ch="' + c + '" aria-pressed="false"><b>' + c + '</b><span>' + f.toFixed(3) + '</span>' + tag + '</button>';
    }).join("");
    var pri = CH.map(function (_, i) { return '<option value="' + (i + 1) + '"' + (i + 1 === 9 ? " selected" : "") + '>' + (i + 1) + '</option>'; }).join("");
    box.innerHTML =
      '<div class="sdr-cb-head"><h3 id="sdr-cb-title">' + esc(label("title", "CB Scanner")) + '</h3>' +
        '<span class="sdr-cb-rx">' + esc(label("rxonly", "Receive only")) + '</span>' +
        '<button type="button" class="gsr-btn" data-cb-close>' + esc(label("close", "Close CB Scanner")) + '</button></div>' +
      '<p class="sdr-cb-note">' + esc(label("intro", "Scans the 40 US CB channels (26.965–27.405 MHz) with your own HackRF, PortaPack or RTL-SDR and plays AM, USB or LSB audio on this device.")) + '</p>' +
      '<p class="sdr-cb-note sdr-cb-warn">' + esc(label("ios", "iPhone and iPad browsers (and Safari) can't use WebUSB, so they can't connect a radio. Use Chrome or Edge on a computer or an Android phone. The test signal works everywhere.")) + '</p>' +
      '<p class="sdr-cb-note">' + esc(label("rtl", RTL_NOTE)) + '</p>' +
      '<div class="sdr-cb-row">' +
        '<button type="button" class="gsr-btn" data-cb-connect>' + esc(label("connect", "Connect radio")) + '</button>' +
        '<button type="button" class="gsr-btn" data-cb-test>' + esc(label("test", "Use test signal")) + '</button>' +
        '<button type="button" class="gsr-btn" data-cb-stop>' + esc(label("stop", "Stop")) + '</button>' +
      '</div>' +
      '<p class="sdr-cb-status" data-cb-status role="status">' + esc(label("idle", "Not receiving.")) + '</p>' +
      '<div class="sdr-cb-readout"><span data-cb-cur>19</span><small data-cb-freq>27.185 MHz</small><meter min="-100" max="0" value="-100" data-cb-meter></meter><small data-cb-level></small></div>' +
      '<div class="sdr-cb-row" role="group" aria-label="Mode">' +
        ["AM", "USB", "LSB"].map(function (m) { return '<button type="button" class="gsr-btn sdr-cb-mode" data-cb-mode="' + m + '" aria-pressed="' + (m === "AM") + '">' + m + '</button>'; }).join("") +
      '</div>' +
      '<div class="sdr-cb-row">' +
        '<button type="button" class="gsr-btn" data-cb-scan aria-pressed="false">' + esc(label("scan", "Start scan")) + '</button>' +
        '<button type="button" class="gsr-btn" data-cb-hold aria-pressed="false">' + esc(label("hold", "Hold")) + '</button>' +
        '<button type="button" class="gsr-btn" data-cb-skip>' + esc(label("skip", "Skip")) + '</button>' +
        '<button type="button" class="gsr-btn" data-cb-lockout aria-pressed="false">' + esc(label("lockout", "Lockout")) + '</button>' +
        '<button type="button" class="gsr-btn" data-cb-mute aria-pressed="false">' + esc(label("mute", "Mute")) + '</button>' +
      '</div>' +
      '<div class="sdr-cb-controls">' +
        '<label>' + esc(label("squelch", "Squelch")) + ' <input type="range" min="-90" max="-10" step="1" value="-45" data-cb-squelch> <output data-cb-squelch-v>-45 dB</output></label>' +
        '<label>' + esc(label("dwell", "Dwell time")) + ' <input type="range" min="100" max="3000" step="50" value="300" data-cb-dwell> <output data-cb-dwell-v>300 ms</output></label>' +
        '<label><input type="checkbox" data-cb-usepri checked> ' + esc(label("priority", "Priority channel")) + ' <select data-cb-pri>' + pri + '</select></label>' +
      '</div>' +
      '<div class="sdr-cb-grid" role="group" aria-label="CB channels">' + grid + '</div>' +
      '<div class="sdr-cb-log"><div class="sdr-cb-log-head"><h4>' + esc(label("hitlog", "Hit log")) + '</h4><button type="button" class="gsr-btn" data-cb-clearlog>' + esc(label("clear", "Clear")) + '</button></div>' +
        '<table><thead><tr><th>' + esc(label("channel", "Channel")) + '</th><th>' + esc(label("time", "Time")) + '</th><th>' + esc(label("level", "Signal level")) + '</th></tr></thead><tbody data-cb-log><tr><td colspan="3">' + esc(label("nohits", "No hits yet.")) + '</td></tr></tbody></table></div>';
    S.ui = box;
    wire(box);
    return box;
  }

  function renderChannels() {
    if (!S.ui) return;
    S.ui.querySelectorAll("[data-cb-ch]").forEach(function (b) {
      var c = Number(b.getAttribute("data-cb-ch"));
      b.classList.toggle("is-current", c === S.cur);
      b.classList.toggle("is-lockout", Boolean(S.lockout[c]));
      b.classList.toggle("is-busy", S.running && S.levels[c - 1] >= S.squelch);
      b.classList.toggle("is-priority", S.usePriority && c === S.priority);
      b.setAttribute("aria-pressed", String(c === S.cur));
    });
    var cur = S.ui.querySelector("[data-cb-cur]");
    if (cur) cur.textContent = String(S.cur) + (S.cur === 9 ? " · " + label("emergency", "Emergency") : S.cur === 19 ? " · " + label("highway", "Highway") : "");
    var f = S.ui.querySelector("[data-cb-freq]");
    if (f) f.textContent = CH[S.cur - 1].toFixed(3) + " MHz · " + S.mode;
    var lo = S.ui.querySelector("[data-cb-lockout]");
    if (lo) lo.setAttribute("aria-pressed", String(Boolean(S.lockout[S.cur])));
  }
  var lastLive = 0;
  function renderLive() {
    var now = Date.now();
    if (now - lastLive < 150 || !S.ui) return;
    lastLive = now;
    var m = S.ui.querySelector("[data-cb-meter]");
    if (m) m.value = Math.max(-100, Math.min(0, S.level));
    var l = S.ui.querySelector("[data-cb-level]");
    if (l) l.textContent = S.running ? S.level.toFixed(0) + " dB" : "";
    renderChannels();
  }
  function renderLog() {
    var tb = S.ui && S.ui.querySelector("[data-cb-log]");
    if (!tb) return;
    if (!S.hits.length) { tb.innerHTML = '<tr><td colspan="3">' + esc(label("nohits", "No hits yet.")) + '</td></tr>'; return; }
    tb.innerHTML = S.hits.map(function (h) {
      return "<tr><td>" + h.ch + " · " + CH[h.ch - 1].toFixed(3) + "</td><td>" + new Date(h.t).toLocaleTimeString() + "</td><td>" + h.level.toFixed(0) + " dB</td></tr>";
    }).join("");
  }
  function renderButtons() {
    if (!S.ui) return;
    var sc = S.ui.querySelector("[data-cb-scan]");
    sc.setAttribute("aria-pressed", String(S.scanning));
    sc.textContent = S.scanning ? label("stopscan", "Stop scan") : label("scan", "Start scan");
    S.ui.querySelector("[data-cb-hold]").setAttribute("aria-pressed", String(S.hold));
    S.ui.querySelector("[data-cb-test]").setAttribute("aria-pressed", String(Boolean(S.synthTimer)));
  }

  function wire(box) {
    box.addEventListener("click", function (ev) {
      var t = ev.target.closest("button");
      if (!t) return;
      if (t.hasAttribute("data-cb-close")) { close(); return; }
      if (t.hasAttribute("data-cb-connect")) { connectRadio(); return; }
      if (t.hasAttribute("data-cb-test")) {
        if (S.synthTimer) { stopSynth(); S.running = false; S.scanning = false; setStatus(label("stopped", "Stopped.")); }
        else { if (S.dev) stopRadio(); startSynth(); }
        renderButtons(); return;
      }
      if (t.hasAttribute("data-cb-stop")) { stopRadio(); return; }
      if (t.hasAttribute("data-cb-mode")) {
        S.mode = t.getAttribute("data-cb-mode");
        box.querySelectorAll("[data-cb-mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === t)); });
        renderChannels(); return;
      }
      if (t.hasAttribute("data-cb-scan")) {
        ensureAudio();
        S.scanning = !S.scanning;
        if (S.scanning) { S.sinceStep = 0; if (S.lockout[S.cur]) tune(nextChannel(S.cur)); }
        renderButtons(); return;
      }
      if (t.hasAttribute("data-cb-hold")) { S.hold = !S.hold; renderButtons(); return; }
      if (t.hasAttribute("data-cb-skip")) { S.hold = false; tune(nextChannel(S.cur)); renderButtons(); return; }
      if (t.hasAttribute("data-cb-lockout")) {
        S.lockout[S.cur] = !S.lockout[S.cur];
        if (S.lockout[S.cur] && S.scanning) tune(nextChannel(S.cur));
        renderChannels(); return;
      }
      if (t.hasAttribute("data-cb-mute")) { S.muted = !S.muted; t.setAttribute("aria-pressed", String(S.muted)); return; }
      if (t.hasAttribute("data-cb-clearlog")) { S.hits = []; S.lastHit = null; renderLog(); return; }
      if (t.hasAttribute("data-cb-ch")) { S.hold = true; tune(Number(t.getAttribute("data-cb-ch"))); renderButtons(); return; }
    });
    box.addEventListener("input", function (ev) {
      var t = ev.target;
      if (t.hasAttribute("data-cb-squelch")) { S.squelch = Number(t.value); box.querySelector("[data-cb-squelch-v]").textContent = t.value + " dB"; }
      if (t.hasAttribute("data-cb-dwell")) { S.dwell = Number(t.value); box.querySelector("[data-cb-dwell-v]").textContent = t.value + " ms"; }
      if (t.hasAttribute("data-cb-pri")) { S.priority = Number(t.value); renderChannels(); }
      if (t.hasAttribute("data-cb-usepri")) { S.usePriority = t.checked; renderChannels(); }
    });
  }

  function place() {
    var wbSlot = document.querySelector("#sdr-onepage [data-onepage-wb]");
    var box = build();
    if (wbSlot && box.parentElement !== wbSlot) wbSlot.appendChild(box);
    var wb = document.getElementById("sdr-workbench");
    var head = wb && wb.querySelector(".gsr-wb-head");
    if (head && !head.querySelector("[data-cb-open]")) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "rf-btn sdr-cb-open";
      b.setAttribute("data-cb-open", "");
      b.textContent = label("title", "CB Scanner");
      b.setAttribute("aria-controls", "sdr-cb-scanner");
      b.setAttribute("aria-expanded", String(S.open));
      b.addEventListener("click", function () { if (S.open) close(); else open(); });
      var mute = head.querySelector(".gsr-wb-mute");
      head.insertBefore(b, mute || null);
    }
  }
  function open() {
    place();
    S.open = true;
    S.ui.hidden = false;
    var b = document.querySelector("[data-cb-open]");
    if (b) { b.setAttribute("aria-expanded", "true"); b.classList.add("is-on"); }
    renderChannels();
    S.ui.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  function close() {
    S.open = false;
    if (S.ui) S.ui.hidden = true;
    var b = document.querySelector("[data-cb-open]");
    if (b) { b.setAttribute("aria-expanded", "false"); b.classList.remove("is-on"); }
    if (S.running) stopRadio();
  }

  // Keep the button and panel in the one-page workbench while it is open.
  var pending = false;
  function sync() {
    pending = false;
    var sec = document.getElementById("sdr-onepage");
    if (sec && !sec.hidden) place();
    else if (S.open) close();
  }
  function schedule() { if (!pending) { pending = true; setTimeout(sync, 50); } }
  // A slow poll keeps the button in place without adding another page-wide observer.
  setInterval(sync, 700);
  window.SdrCbScanner = { open: open, close: close, state: S, channels: CH, feed: onIq, synthBlock: synthBlock };
  schedule();
})();
