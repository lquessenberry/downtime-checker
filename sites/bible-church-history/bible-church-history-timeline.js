/* globalbiblehistory.app only — Play Timeline: Church History (AD 100 – Present) (GS-283).
 * Separate Play Timeline layer under Bible Timeline: turning on a Church History map layer never starts playback.
 * Steps chronologically through the 64 dated Church History pins across all 4 eras
 * (AD 100–600 → AD 600–1500 → AD 1500–1900 → AD 1900–Present), flying smoothly between pins,
 * with Play/Pause/Prev/Next/Speed controls and each pin's date, era and summary
 * (Scripture / Theological Context vs. What Happened (Historical Context)).
 * Reuses pin data from bible-church-history.js. Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-church-history-timeline";
  var KEY = "bch-play-church-history";
  var NAME = "Play Timeline: Church History (AD 100 – Present)";
  var DESC = "Play Church History step by step from Ignatius of Antioch (c. AD 107) to the present: 64 dated pins across Early Church, Fathers & Councils (AD 100–600), Medieval Church, Monasteries & Pre-Reformers (AD 600–1500), Reformation, Awakenings & Global Missions (AD 1500–1900) and Modern Church, Bible Translation & Israel (AD 1900–Present), flying smoothly from pin to pin with each pin's date, era and summary.";
  var CREDIT = "Sources: Bruce Gore, Church History and Highlights from the History of God's People. Dates are approximate. Zero outbound links.";
  var ORDER = ["bch-early-church-councils", "bch-medieval-pre-reformers", "bch-reformation-missions", "bch-modern-church"];
  var ERA_SHORT = {
    "bch-early-church-councils": "AD 100–600 · Early Church, Fathers & Councils",
    "bch-medieval-pre-reformers": "AD 600–1500 · Medieval Church & Pre-Reformers",
    "bch-reformation-missions": "AD 1500–1900 · Reformation, Awakenings & Global Missions",
    "bch-modern-church": "AD 1900–Present · Modern Church, Bible Translation & Israel"
  };
  var ERA_COLOR = {
    "bch-early-church-councils": "#f59e0b",
    "bch-medieval-pre-reformers": "#a855f7",
    "bch-reformation-missions": "#ef4444",
    "bch-modern-church": "#0ea5e9"
  };

  if (!REG.layers.some(function (x) { return x.key === KEY; })) {
    REG.layers.push({ key: KEY, name: NAME, group: "bible-timeline", sub: "Church History (AD 100 – Present)", kind: KIND, color: "#12b76a", count: 64, desc: DESC, credit: CREDIT });
  }

  function D() { return root.GsaBibleChurchHistory; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function startYear(p) {
    var m = String(p.date || "").match(/(\d{3,4})/);
    return m ? Number(m[1]) : 9999;
  }

  var steps = null;
  function allSteps() {
    if (steps && steps.length) return steps;
    var d = D();
    if (!d || !d.pins) return [];
    var list = [];
    ORDER.forEach(function (k, li) {
      (d.pins[k] || []).forEach(function (p, pi) {
        list.push({ pin: p, layerKey: k, layerOrder: li, pinOrder: pi, year: startYear(p) });
      });
    });
    list.sort(function (a, b) {
      return (a.year - b.year) || (a.layerOrder - b.layerOrder) || (a.pinOrder - b.pinOrder);
    });
    list.forEach(function (s, i) { s.n = i + 1; });
    steps = list;
    return steps;
  }

  var S = { viewer: null, on: false, panel: null, ents: [], index: 0, playing: false, speed: 1, follow: true, timer: 0, progress: 0, progTimer: 0 };

  function addEnt(opts) {
    var e = S.viewer.entities.add(opts);
    S.ents.push(e);
    return e;
  }
  function clearAll() {
    if (S.viewer && !S.viewer.isDestroyed()) {
      S.ents.forEach(function (e) { try { S.viewer.entities.remove(e); } catch (_) {} });
    }
    S.ents = [];
  }

  function build() {
    var Cesium = root.Cesium;
    var list = allSteps();
    if (!S.viewer || S.viewer.isDestroyed() || !Cesium) return;
    clearAll();
    list.forEach(function (s, i) {
      var p = s.pin;
      var col = Cesium.Color.fromCssColorString(p.color || ERA_COLOR[s.layerKey]);
      var e = addEnt({
        name: p.name + " · " + p.date,
        position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
        point: { pixelSize: 11, color: col.withAlpha(0.45), outlineColor: Cesium.Color.WHITE.withAlpha(0.6), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: {
          text: s.n + ". " + (p.short || p.name) + " (" + p.date + ")",
          font: "600 11px system-ui, sans-serif",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -18),
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 2.2e6)
        }
      });
      e._bchPlayStep = i;
      s.ent = e;
    });
    update();
  }

  function update() {
    var list = allSteps();
    if (!S.viewer || S.viewer.isDestroyed()) return;
    list.forEach(function (s, i) {
      var e = s.ent;
      if (!e) return;
      var Cesium = root.Cesium;
      var col = Cesium.Color.fromCssColorString(s.pin.color || ERA_COLOR[s.layerKey]);
      if (i === S.index) {
        e.point.pixelSize = 20;
        e.point.color = col;
        e.point.outlineColor = Cesium.Color.fromCssColorString("#fde68a");
        e.point.outlineWidth = 4;
        if (e.label) { e.label.show = true; e.label.font = "bold 13px system-ui, sans-serif"; e.label.fillColor = Cesium.Color.fromCssColorString("#fde68a"); }
      } else if (i < S.index) {
        e.point.pixelSize = 12;
        e.point.color = col;
        e.point.outlineColor = Cesium.Color.WHITE;
        e.point.outlineWidth = 2;
        if (e.label) { e.label.show = true; e.label.font = "600 11px system-ui, sans-serif"; e.label.fillColor = Cesium.Color.WHITE; }
      } else {
        e.point.pixelSize = 9;
        e.point.color = col.withAlpha(0.4);
        e.point.outlineColor = Cesium.Color.WHITE.withAlpha(0.5);
        e.point.outlineWidth = 1;
        if (e.label) e.label.show = false;
      }
    });
    if (S.viewer.scene && S.viewer.scene.requestRender) S.viewer.scene.requestRender();
    renderPanel();
  }

  // ---------------------------------------------------------------- camera
  function flyToStep(i, dur) {
    var Cesium = root.Cesium;
    var s = allSteps()[i];
    if (!s || !S.viewer || S.viewer.isDestroyed() || !Cesium) return;
    var p = s.pin;
    S.viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(p.lon, p.lat - 0.35, 420000),
      orientation: { heading: 0, pitch: Cesium.Math.toRadians(-85), roll: 0 },
      duration: dur == null ? 1.8 : dur
    });
  }

  // ---------------------------------------------------------------- playback
  var STEP_MS = 5200;
  function stopTimers() {
    if (S.timer) { root.clearTimeout(S.timer); S.timer = 0; }
    if (S.progTimer) { root.clearInterval(S.progTimer); S.progTimer = 0; }
  }
  function schedule() {
    stopTimers();
    if (!S.playing) return;
    var ms = STEP_MS / S.speed;
    var started = Date.now();
    S.progress = 0;
    S.progTimer = root.setInterval(function () {
      S.progress = clamp((Date.now() - started) / ms, 0, 1);
      var fill = S.panel && S.panel.querySelector("#bcht-dwell");
      if (fill) fill.style.width = Math.round(S.progress * 100) + "%";
    }, 80);
    S.timer = root.setTimeout(function () {
      S.timer = 0;
      var n = allSteps().length;
      if (S.index >= n - 1) { S.playing = false; stopTimers(); renderPanel(true); return; }
      goTo(S.index + 1, { keepPlaying: true });
    }, ms);
  }
  function play() {
    var n = allSteps().length;
    if (S.index >= n - 1) goTo(0, { keepPlaying: true });
    S.playing = true;
    schedule();
    renderPanel(true);
  }
  function pause() {
    S.playing = false;
    stopTimers();
    S.progress = 0;
    renderPanel(true);
  }
  function goTo(i, opts) {
    opts = opts || {};
    var n = allSteps().length;
    if (!n) return;
    S.index = clamp(i, 0, n - 1);
    if (!opts.keepPlaying) { S.playing = false; stopTimers(); }
    update();
    if (S.follow && !opts.noFly) flyToStep(S.index, opts.flyDur);
    if (opts.keepPlaying && S.playing) schedule();
    renderPanel(true);
  }
  function step(delta) { pause(); goTo(S.index + delta); }
  function reset() { pause(); goTo(0); }

  // ---------------------------------------------------------------- panel UI
  var topZ = 2400;
  function makeDraggable(panel, handle) {
    var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    handle.addEventListener("pointerdown", function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest("button, input, select, label")) return;
      if (panel.classList.contains("is-full")) return;
      dragging = true;
      panel.style.zIndex = String(++topZ);
      var rect = panel.getBoundingClientRect();
      sx = ev.clientX; sy = ev.clientY; ox = rect.left; oy = rect.top;
      panel.style.right = "auto"; panel.style.bottom = "auto";
      panel.style.left = ox + "px"; panel.style.top = oy + "px";
      if (handle.setPointerCapture) { try { handle.setPointerCapture(ev.pointerId); } catch (_) {} }
      ev.preventDefault();
    });
    handle.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      panel.style.left = Math.max(4, Math.min(window.innerWidth - 80, ox + (ev.clientX - sx))) + "px";
      panel.style.top = Math.max(4, Math.min(window.innerHeight - 44, oy + (ev.clientY - sy))) + "px";
    });
    function end() { dragging = false; }
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  function openPanel() {
    if (S.panel) { S.panel.classList.remove("is-hidden", "is-min"); return; }
    var el = document.createElement("section");
    el.className = "bcht-panel";
    el.id = "bcht-panel";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", NAME);
    el.style.zIndex = String(++topZ);
    el.innerHTML =
      '<header class="bcht-head">' +
        '<div class="bcht-title">' + esc(NAME) + '</div>' +
        '<div class="bcht-ctrls">' +
          '<button type="button" class="bcht-icon-btn bcht-min" title="Minimize" aria-label="Minimize">&minus;</button>' +
          '<button type="button" class="bcht-icon-btn bcht-full" title="Full Screen" aria-label="Full Screen">&#x26F6;</button>' +
          '<button type="button" class="bcht-icon-btn bcht-close" title="Close" aria-label="Close">&times;</button>' +
        '</div>' +
      '</header>' +
      '<div class="bcht-body">' +
        '<div class="bcht-row bcht-controls">' +
          '<button type="button" class="bcht-btn" id="bcht-prev" title="Previous pin">&#9198; Prev</button>' +
          '<button type="button" class="bcht-btn bcht-play" id="bcht-play">&#9654; Play</button>' +
          '<button type="button" class="bcht-btn" id="bcht-next" title="Next pin">Next &#9197;</button>' +
          '<button type="button" class="bcht-btn" id="bcht-reset" title="Back to c. AD 107">&#8634;</button>' +
          '<label class="bcht-lbl" for="bcht-speed">Speed</label>' +
          '<select id="bcht-speed" class="bcht-select"><option value="0.5">0.5x</option><option value="1" selected>1x</option><option value="2">2x</option><option value="4">4x</option></select>' +
        '</div>' +
        '<div class="bcht-scrub-wrap">' +
          '<input type="range" id="bcht-scrub" class="bcht-scrub" min="0" max="48" step="1" value="0" aria-label="Timeline position" />' +
          '<div class="bcht-dwell-track"><div class="bcht-dwell" id="bcht-dwell"></div></div>' +
          '<div class="bcht-marks"><span style="left:0%">AD 100</span><span style="left:26%">AD 600</span><span style="left:51%">AD 1500</span><span style="left:77%">AD 1900</span><span style="left:100%">Present</span></div>' +
        '</div>' +
        '<div class="bcht-row bcht-toggles"><label><input type="checkbox" id="bcht-follow" checked /> Follow Camera</label><span class="bcht-status" id="bcht-status">Paused</span></div>' +
        '<div class="bcht-stage" id="bcht-stage"></div>' +
        '<div class="bcht-readout" id="bcht-readout"></div>' +
        '<div class="bcht-legend">' +
          ORDER.map(function (k) { return '<span><i style="background:' + ERA_COLOR[k] + '"></i>' + esc(ERA_SHORT[k].split(" · ")[0]) + '</span>'; }).join("") +
        '</div>' +
        '<ol class="bcht-list" id="bcht-list"></ol>' +
      '</div>';
    document.body.appendChild(el);
    makeDraggable(el, el.querySelector(".bcht-head"));
    el.querySelector(".bcht-min").addEventListener("click", function () { el.classList.remove("is-full"); el.classList.toggle("is-min"); });
    el.querySelector(".bcht-full").addEventListener("click", function () { el.classList.remove("is-min"); el.classList.toggle("is-full"); });
    el.addEventListener("mousedown", function () { el.style.zIndex = String(++topZ); });
    el.querySelector(".bcht-close").addEventListener("click", function () {
      document.querySelectorAll('[data-xl-toggle="' + KEY + '"]').forEach(function (btn) {
        if (btn.getAttribute("aria-pressed") === "true") btn.click();
      });
      if (S.panel) { pause(); }
    });
    el.querySelector("#bcht-play").addEventListener("click", function () { if (S.playing) pause(); else play(); });
    el.querySelector("#bcht-prev").addEventListener("click", function () { step(-1); });
    el.querySelector("#bcht-next").addEventListener("click", function () { step(1); });
    el.querySelector("#bcht-reset").addEventListener("click", reset);
    el.querySelector("#bcht-speed").addEventListener("change", function (ev) { S.speed = Number(ev.target.value) || 1; if (S.playing) schedule(); });
    el.querySelector("#bcht-scrub").addEventListener("input", function (ev) {
      pause();
      goTo(Number(ev.target.value) || 0);
    });
    el.querySelector("#bcht-follow").addEventListener("change", function (ev) { S.follow = ev.target.checked; if (S.follow) flyToStep(S.index); });
    el.querySelector("#bcht-list").addEventListener("click", function (ev) {
      var li = ev.target.closest ? ev.target.closest("[data-bcht-step]") : null;
      if (!li) return;
      pause();
      goTo(Number(li.getAttribute("data-bcht-step")));
    });
    S.panel = el;
  }

  // Compact summary: Scripture / Theological Context vs. What Happened (Historical Context), no per-layer nav.
  function readoutHtml(p) {
    return '<div class="bch-compare">' +
      '<div class="bch-box bch-scripture"><div class="bch-box-title">&#128220; Scripture / Theological Context</div><div class="bch-ref">' + esc(p.sRef) + '</div><div class="bch-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bch-note">' + esc(p.sNote) + '</div>' : "") + '</div>' +
      '<div class="bch-box bch-history"><div class="bch-box-title">&#127963; What Happened (Historical Context)</div><div class="bch-hdate">' + esc(p.date) + '</div><div class="bch-htext">' + esc(p.hText) + '</div>' + (p.witnesses ? '<div class="bch-wit"><b>Witnesses:</b> ' + esc(p.witnesses) + '</div>' : "") + '</div>' +
      '</div>' +
      // GS-309: scene pictures in the Church History Play Timeline readout.
      (root.GsaBibleScenesHtml && p && p.id ? root.GsaBibleScenesHtml("bch:" + p.id) : "");
  }

  var lastSig = "";
  function renderPanel(force) {
    var el = S.panel, d = D();
    var list = allSteps();
    if (!el || !d || !list.length) return;
    var cur = S.index;
    var sig = [cur, S.playing, S.speed].join("|");
    if (!force && sig === lastSig) return;
    lastSig = sig;
    var s = list[cur];
    var p = s.pin;
    var playBtn = el.querySelector("#bcht-play");
    if (playBtn) playBtn.innerHTML = S.playing ? "&#10074;&#10074; Pause" : (cur >= list.length - 1 ? "&#9654; Replay" : "&#9654; Play");
    var status = el.querySelector("#bcht-status");
    if (status) { status.textContent = S.playing ? "Playing" : (cur >= list.length - 1 ? "Finished" : "Paused"); status.classList.toggle("is-playing", S.playing); }
    var scrub = el.querySelector("#bcht-scrub");
    if (scrub) { scrub.max = String(list.length - 1); scrub.value = String(cur); }
    var fill = el.querySelector("#bcht-dwell");
    if (fill && !S.playing) fill.style.width = "0%";
    var st = el.querySelector("#bcht-stage");
    if (st) {
      st.innerHTML = '<div class="bcht-stage-date">' + esc(p.date) + ' · Pin ' + s.n + ' of ' + list.length + '</div>' +
        '<div class="bcht-era" style="border-color:' + ERA_COLOR[s.layerKey] + '"><i style="background:' + ERA_COLOR[s.layerKey] + '"></i>' + esc(ERA_SHORT[s.layerKey]) + '</div>' +
        '<div class="bcht-stage-title">' + esc(p.name) + '</div>' +
        (p.place ? '<div class="bcht-place">' + esc(p.place) + '</div>' : "");
    }
    var ro = el.querySelector("#bcht-readout");
    if (ro) ro.innerHTML = readoutHtml(p);
    var listEl = el.querySelector("#bcht-list");
    if (listEl) {
      var html = "";
      var lastEra = "";
      list.forEach(function (q, i) {
        if (q.layerKey !== lastEra) {
          lastEra = q.layerKey;
          html += '<li class="bcht-era-head" style="color:' + ERA_COLOR[q.layerKey] + '">' + esc(ERA_SHORT[q.layerKey]) + '</li>';
        }
        var cls = "bcht-item" + (i <= cur ? " is-reached" : "") + (i === cur ? " is-active" : "");
        html += '<li class="' + cls + '" data-bcht-step="' + i + '"><span class="bcht-item-n">' + q.n + '.</span> <span class="bcht-item-date">' + esc(q.pin.date) + '</span> ' + esc(q.pin.name) + '</li>';
      });
      listEl.innerHTML = html;
      var act = listEl.querySelector(".bcht-item.is-active");
      // Scroll only the list itself (scrollIntoView would also scroll the panel body and hide the controls).
      if (act) {
        var top = act.offsetTop - listEl.offsetTop;
        if (top < listEl.scrollTop || top + act.offsetHeight > listEl.scrollTop + listEl.clientHeight) {
          listEl.scrollTop = Math.max(0, top - listEl.clientHeight / 2);
        }
      }
      var body = el.querySelector(".bcht-body");
      if (body) body.scrollTop = 0;
    }
  }

  // ---------------------------------------------------------------- clicks on timeline pins
  function bindClicks() {
    var Cesium = root.Cesium;
    if (S.handler || !S.viewer || !Cesium) return;
    S.handler = new Cesium.ScreenSpaceEventHandler(S.viewer.scene.canvas);
    S.handler.setInputAction(function (mv) {
      var hits = S.viewer.scene.drillPick(mv.position, 8) || [];
      for (var i = 0; i < hits.length; i++) {
        var ent = hits[i] && hits[i].id;
        if (ent && typeof ent._bchPlayStep === "number" && S.ents.indexOf(ent) >= 0) {
          pause();
          goTo(ent._bchPlayStep);
          return;
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }
  function unbindClicks() {
    if (S.handler) { try { S.handler.destroy(); } catch (_) {} S.handler = null; }
  }

  function resolveViewer(api) {
    if (api && typeof api.viewer === "function") { var v = api.viewer(); if (v) return v; }
    else if (api && api.viewer && typeof api.viewer.isDestroyed === "function") return api.viewer;
    if (root.viewer && typeof root.viewer.isDestroyed === "function") return root.viewer;
    return null;
  }

  var loader = {
    add: function (Lr, s, api) {
      S.viewer = resolveViewer(api);
      S.on = true;
      steps = null;
      openPanel();
      S.index = 0; S.playing = false;
      build();
      bindClicks();
      if (S.follow) flyToStep(0, 1.6);
      renderPanel(true);
      if (s) s.count = allSteps().length || 64;
      return { bcht: true, count: allSteps().length };
    },
    remove: function () {
      S.on = false;
      pause();
      clearAll();
      unbindClicks();
      if (S.panel && S.panel.parentNode) S.panel.parentNode.removeChild(S.panel);
      S.panel = null;
      lastSig = "";
      if (S.viewer && S.viewer.scene && S.viewer.scene.requestRender) S.viewer.scene.requestRender();
    }
  };

  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register(KIND, loader);
    registered = true;
  }
  register();
  document.addEventListener("DOMContentLoaded", register);

  root.GsaBibleChurchHistoryTimeline = {
    state: S, steps: allSteps, goTo: goTo, play: play, pause: pause,
    entityCount: function () { return S.ents.length; }
  };
})(window);
