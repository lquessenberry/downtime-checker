/* globalbiblehistory.app only — Play Timeline: Fall of Jerusalem (AD 64–74) (GS-275).
 * Separate Play Timeline layer: turning on the map pins layer never starts playback.
 * Steps chronologically through the dated stages (July AD 64 → AD 71–81), animating
 * crimson Roman advances, emerald Christian escape routes, amber refugee inflow and siege rings,
 * with a live What Scripture Said vs. What Happened (Historical Fulfillment) readout.
 * Reuses pin/route data from bible-fall-jerusalem.js. Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-fall-jerusalem-timeline";
  var KEYS = ["fj-play-fall-jerusalem"];
  var DESC = "Play the Fall of Jerusalem step by step from Nero's persecution (July AD 64) to the Arch of Titus (AD 71–81): animated Roman advances, the surrounding of Jerusalem, the Christians leaving before Rome returned, the sign of the Son of man in the sky, wars and rumors of wars, the famine and worst tribulation, and the Temple burned, each stage with What Scripture Said vs. What Happened (Historical Fulfillment).";
  var CREDIT = "Sources: Bruce Gore lectures; Josephus; Tacitus; Eusebius; Arch of Titus. Zero outbound links.";

  [
    { key: "fj-play-fall-jerusalem", name: "Play Timeline: Fall of Jerusalem (AD 64–74)", group: "bible-timeline", sub: "Fall of Jerusalem & First Jewish–Roman War" },
  ].forEach(function (def) {
    if (REG.layers.some(function (x) { return x.key === def.key; })) return;
    REG.layers.push({ key: def.key, name: def.name, group: def.group, sub: def.sub, kind: KIND, color: "#ef4444", count: 23, desc: DESC, credit: CREDIT });
  });

  function D() { return root.GsaBibleFallJerusalem; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var S = { viewer: null, on: {}, panel: null, ents: [], routes: {}, pins: {}, rings: {}, t: 0, playing: false, speed: 1, follow: true, raf: 0, lastTs: 0, userMoved: false, lastStage: -1 };

  function stageIndex() {
    var n = D().pins.length;
    return clamp(Math.floor(S.t * n), 0, n - 1);
  }
  function stageFrac() {
    var n = D().pins.length;
    var x = S.t * n;
    var i = stageIndex();
    if (S.t >= 1) return 1;
    return clamp(x - i, 0, 1);
  }

  function addEnt(opts) {
    var e = S.viewer.entities.add(opts);
    S.ents.push(e);
    return e;
  }

  function clearAll() {
    if (S.viewer && !S.viewer.isDestroyed()) {
      S.ents.forEach(function (e) { try { S.viewer.entities.remove(e); } catch (_) {} });
    }
    S.ents = []; S.routes = {}; S.pins = {}; S.rings = {};
  }

  function build() {
    var Cesium = root.Cesium, d = D();
    if (!S.viewer || S.viewer.isDestroyed() || !Cesium || !d) return;
    clearAll();
    d.pins.forEach(function (p, i) {
      var col = Cesium.Color.fromCssColorString(p.color);
      var e = addEnt({
        name: p.name + " · " + p.date,
        position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
        point: { pixelSize: p.highlight ? 17 : 12, color: col, outlineColor: p.highlight ? Cesium.Color.fromCssColorString("#fde68a") : Cesium.Color.WHITE, outlineWidth: p.highlight ? 3 : 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: {
          text: p.n + ". " + (p.short || p.name) + " (" + p.date + ")",
          font: (p.highlight ? "bold 12px" : "600 11px") + " system-ui, sans-serif",
          fillColor: p.highlight ? Cesium.Color.fromCssColorString("#fde68a") : Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1.3e6),
                  pixelOffset: new Cesium.Cartesian2(p.labelOffset ? p.labelOffset[0] : 0, p.labelOffset ? p.labelOffset[1] : -18),
        horizontalOrigin: Cesium.HorizontalOrigin[p.labelH || "CENTER"],
        verticalOrigin: Cesium.VerticalOrigin[p.labelV || "BOTTOM"],
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        }
      });
      e._fjStage = i;
    var numE = addEnt({
      position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
      label: { text: String(p.n), font: "bold 12px system-ui, sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -12), verticalOrigin: Cesium.VerticalOrigin.BOTTOM, disableDepthTestDistance: Number.POSITIVE_INFINITY, distanceDisplayCondition: new Cesium.DistanceDisplayCondition(1.3e6, 4.0e7) }
    });

      e._fjPin = p.id;
      S.pins[p.id] = e;
      e._fjNum = numE;
    });
    d.routes.forEach(function (r) {
      var idx = d.pins.findIndex(function (p) { return p.id === r.stage; });
      var prog = { f: 0 };
      var col = Cesium.Color.fromCssColorString(d.routeColors[r.kind]).withAlpha(0.92);
      var e = addEnt({
        name: r.label,
        polyline: {
          positions: new Cesium.CallbackProperty(function () {
            var pts = d.slicePath(r.path, prog.f);
            var flat = [];
            pts.forEach(function (pt) { flat.push(pt[1], pt[0]); });
            if (pts.length < 2) { flat.push(r.path[0][1] + 0.0001, r.path[0][0]); }
            return Cesium.Cartesian3.fromDegreesArray(flat);
          }, false),
          width: r.kind === "roman" ? 7 : 6,
          clampToGround: true,
          material: r.sea ? new Cesium.PolylineDashMaterialProperty({ color: col, dashLength: 16 }) : new Cesium.PolylineArrowMaterialProperty(col)
        }
      });
      e._fjStage = idx;
      S.routes[r.id] = { ent: e, prog: prog, stage: idx };
    });
    d.rings.forEach(function (ring) {
      var idx = d.pins.findIndex(function (p) { return p.id === ring.stage; });
      var e = addEnt({
        name: ring.label,
        position: Cesium.Cartesian3.fromDegrees(ring.lon, ring.lat),
        ellipse: { semiMajorAxis: ring.r, semiMinorAxis: ring.r, material: Cesium.Color.fromCssColorString("#ef4444").withAlpha(0.14), outline: true, outlineColor: Cesium.Color.fromCssColorString("#fca5a5"), outlineWidth: 3, height: 0 }
      });
      e._fjStage = idx;
      S.rings[ring.id] = e;
    });
    update();
  }

  function update() {
    var d = D();
    if (!d || !S.viewer || S.viewer.isDestroyed()) return;
    var cur = stageIndex();
    var frac = stageFrac();
    d.pins.forEach(function (p, i) {
      var e = S.pins[p.id];
      if (!e) return;
      e.show = i <= cur;
      if (e._fjNum) e._fjNum.show = i <= cur;
      var active = i === cur;
      e.point.pixelSize = active ? (p.highlight ? 22 : 17) : (p.highlight ? 16 : 11);
    });
    Object.keys(S.routes).forEach(function (id) {
      var r = S.routes[id];
      if (cur > r.stage) { r.ent.show = true; r.prog.f = 1; }
      else if (cur === r.stage) { r.prog.f = clamp(frac * 1.6, 0.02, 1); r.ent.show = true; }
      else { r.ent.show = false; r.prog.f = 0; }
    });
    Object.keys(S.rings).forEach(function (id) {
      var e = S.rings[id];
      e.show = cur >= e._fjStage;
    });
    if (S.viewer.scene && S.viewer.scene.requestRender) S.viewer.scene.requestRender();
    renderPanel();
    if (cur !== S.lastStage) {
      S.lastStage = cur;
      if (S.follow && !S.userMoved) frameStage(cur);
    }
  }

  // ---------------------------------------------------------------- camera
  function flyRect(w, s, e, n, dur) {
    var Cesium = root.Cesium;
    if (!S.viewer || S.viewer.isDestroyed() || !Cesium) return;
    var lon = (w + e) / 2, lat = (s + n) / 2;
    var spanKm = Math.max((n - s) * 111, (e - w) * 111 * Math.cos(lat * Math.PI / 180));
    var h = Math.max(2500, spanKm * 1000 * 1.15);
    S.viewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(lon, lat, h), orientation: { heading: 0, pitch: Cesium.Math.toRadians(-88), roll: 0 }, duration: dur == null ? 1.5 : dur });
  }
  function frameStage(i) {
    var p = D().pins[i];
    if (!p) return;
    if (p.id === "rome-fire" || p.id === "arch" || p.id === "wars-rumors") { flyRect(12.30, 41.80, 12.66, 41.98, 1.5); return; }
    if (p.id === "patmos") { flyRect(26.30, 37.18, 26.80, 37.45, 1.5); return; }
    if (p.id === "escape") { flyRect(28.8, 30.4, 37.2, 36.8, 1.6); return; }
    if (p.id === "galilee" || p.id === "jotapata" || p.id === "tarichaeae" || p.id === "tabor" || p.id === "gamla") { flyRect(34.6, 31.4, 36.2, 33.5, 1.5); return; }
    if (p.id === "machaerus" || p.id === "masada") { flyRect(35.15, 31.2, 35.8, 31.75, 1.5); return; }
    if (p.id === "beth-horon") { flyRect(35.02, 31.72, 35.32, 31.95, 1.4); return; }
    if (p.id === "caesarea") { flyRect(34.70, 32.30, 35.35, 32.70, 1.4); return; }
    if (p.lon > 34 && p.lon < 36 && p.lat > 31 && p.lat < 32.2) { flyRect(35.17, 31.735, 35.29, 31.815, 1.4); return; }
    flyRect(10.0, 27.0, 39.0, 44.5, 1.5);
  }

  // ---------------------------------------------------------------- playback
  var STAGE_SECONDS = 6;
  function tick(ts) {
    S.raf = 0;
    if (!S.playing) return;
    if (!S.lastTs) S.lastTs = ts;
    var dt = (ts - S.lastTs) / 1000;
    S.lastTs = ts;
    var n = D().pins.length;
    S.t = clamp(S.t + dt * S.speed / (STAGE_SECONDS * n), 0, 1);
    update();
    if (S.t >= 1) { S.playing = false; renderPanel(true); return; }
    S.raf = root.requestAnimationFrame(tick);
  }
  function play() {
    if (S.t >= 1) S.t = 0;
    S.playing = true; S.lastTs = 0;
    if (!S.raf) S.raf = root.requestAnimationFrame(tick);
    renderPanel(true);
  }
  function pause() {
    S.playing = false;
    if (S.raf) root.cancelAnimationFrame(S.raf);
    S.raf = 0;
    renderPanel(true);
  }
  function gotoStage(i) {
    var n = D().pins.length;
    i = clamp(i, 0, n - 1);
    S.t = i === n - 1 ? 1 : (i + 0.7) / n;
    S.userMoved = false;
    update();
    renderPanel(true);
  }
  function step(delta) { pause(); gotoStage(stageIndex() + delta); }
  function reset() { pause(); S.t = 0; S.userMoved = false; S.lastStage = -1; update(); }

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
    el.className = "fjt-panel";
    el.id = "fjt-panel";
    el.style.zIndex = String(++topZ);
    el.innerHTML =
      '<header class="fjt-head">' +
        '<div class="fjt-title">Play Timeline: Fall of Jerusalem (AD 64–74)</div>' +
        '<div class="fjt-ctrls">' +
          '<button type="button" class="fjt-icon-btn fjt-min" title="Minimize" aria-label="Minimize">&minus;</button>' +
          '<button type="button" class="fjt-icon-btn fjt-full" title="Full Screen" aria-label="Full Screen">&#x26F6;</button>' +
          '<button type="button" class="fjt-icon-btn fjt-close" title="Close" aria-label="Close">&times;</button>' +
        '</div>' +
      '</header>' +
      '<div class="fjt-body">' +
        '<div class="fjt-row fjt-controls">' +
          '<button type="button" class="fjt-btn" id="fjt-prev" title="Previous stage">&#9198; Prev</button>' +
          '<button type="button" class="fjt-btn fjt-play" id="fjt-play">&#9654; Play</button>' +
          '<button type="button" class="fjt-btn" id="fjt-next" title="Next stage">Next &#9197;</button>' +
          '<button type="button" class="fjt-btn" id="fjt-reset" title="Back to July AD 64">&#8634;</button>' +
          '<label class="fjt-lbl" for="fjt-speed">Speed</label>' +
          '<select id="fjt-speed" class="fjt-select"><option value="0.5">0.5x</option><option value="1" selected>1x</option><option value="2">2x</option><option value="4">4x</option></select>' +
        '</div>' +
        '<div class="fjt-scrub-wrap">' +
          '<input type="range" id="fjt-scrub" class="fjt-scrub" min="0" max="1000" value="0" aria-label="Timeline position" />' +
          '<div class="fjt-marks"><span style="left:0%">AD 64</span><span style="left:33%">AD 66</span><span style="left:60%">AD 68–69</span><span style="left:80%">AD 70</span><span style="left:100%">AD 74</span></div>' +
        '</div>' +
        '<div class="fjt-row fjt-toggles"><label><input type="checkbox" id="fjt-follow" checked /> Follow Camera</label></div>' +
        (D() && D().olivetButtonHtml ? '<div class="fjt-row fjt-olivet-row">' + D().olivetButtonHtml("fjt-olivet-btn") + '</div>' : "") +
        '<div class="fjt-stage" id="fjt-stage"></div>' +
        '<div class="fjt-readout" id="fjt-readout"></div>' +
        '<div class="fjt-legend"><span><i style="background:#ef4444"></i>Roman advances</span><span><i style="background:#22c55e"></i>Christians leaving</span><span><i style="background:#f59e0b"></i>Refugees into Jerusalem</span></div>' +
        '<ol class="fjt-list" id="fjt-list"></ol>' +
      '</div>';
    document.body.appendChild(el);
    makeDraggable(el, el.querySelector(".fjt-head"));
    el.querySelector(".fjt-min").addEventListener("click", function () { el.classList.remove("is-full"); el.classList.toggle("is-min"); });
    el.querySelector(".fjt-full").addEventListener("click", function () { el.classList.remove("is-min"); el.classList.toggle("is-full"); });
    el.addEventListener("mousedown", function () { el.style.zIndex = String(++topZ); });
    el.querySelector(".fjt-close").addEventListener("click", function () {
      KEYS.forEach(function (k) {
        document.querySelectorAll('[data-xl-toggle="' + k + '"]').forEach(function (btn) {
          if (btn.getAttribute("aria-pressed") === "true") btn.click();
        });
      });
    });
    el.querySelector("#fjt-play").addEventListener("click", function () { if (S.playing) pause(); else play(); });
    el.querySelector("#fjt-prev").addEventListener("click", function () { step(-1); });
    el.querySelector("#fjt-next").addEventListener("click", function () { step(1); });
    el.querySelector("#fjt-reset").addEventListener("click", reset);
    el.querySelector("#fjt-speed").addEventListener("change", function (ev) { S.speed = Number(ev.target.value) || 1; });
    el.querySelector("#fjt-scrub").addEventListener("input", function (ev) {
      S.t = clamp(Number(ev.target.value) / 1000, 0, 1);
      update();
    });
    el.querySelector("#fjt-follow").addEventListener("change", function (ev) { S.follow = ev.target.checked; S.userMoved = false; if (S.follow) frameStage(stageIndex()); });
    el.querySelector("#fjt-list").addEventListener("click", function (ev) {
      var li = ev.target.closest ? ev.target.closest("[data-fjt-stage]") : null;
      if (!li) return;
      pause();
      gotoStage(Number(li.getAttribute("data-fjt-stage")));
    });
    S.panel = el;
  }

  var lastSig = "";
  function renderPanel(force) {
    var el = S.panel, d = D();
    if (!el || !d) return;
    var cur = stageIndex();
    var sig = [cur, S.playing, Math.round(S.t * 1000)].join("|");
    if (!force && sig === lastSig) return;
    lastSig = sig;
    var p = d.pins[cur];
    var playBtn = el.querySelector("#fjt-play");
    if (playBtn) playBtn.innerHTML = S.playing ? "&#10074;&#10074; Pause" : (S.t >= 1 ? "&#9654; Replay" : "&#9654; Play");
    var scrub = el.querySelector("#fjt-scrub");
    if (scrub) scrub.value = String(Math.round(S.t * 1000));
    var st = el.querySelector("#fjt-stage");
    if (st) {
      st.innerHTML = '<div class="fjt-stage-date">' + esc(p.date) + ' · Stage ' + p.n + ' of ' + d.pins.length + '</div>' +
        '<div class="fjt-stage-title">' + esc(p.name) + '</div>' +
        (p.highlight ? '<div class="fj-highlight-badge">&#9733; Highlight: ' + esc(p.highlight) + '</div>' : "");
    }
    var ro = el.querySelector("#fjt-readout");
    if (ro) ro.innerHTML = d.cardHtml(p, { nav: false, badge: false });
    var list = el.querySelector("#fjt-list");
    if (list) {
      list.innerHTML = d.pins.map(function (q, i) {
        var cls = "fjt-item" + (i <= cur ? " is-reached" : "") + (i === cur ? " is-active" : "") + (q.highlight ? " is-hl" : "");
        return '<li class="' + cls + '" data-fjt-stage="' + i + '"><span class="fjt-item-date">' + esc(q.date) + '</span> ' + esc(q.name) + (q.highlight ? ' <span class="fjt-star">&#9733;</span>' : "") + '</li>';
      }).join("");
    }
  }

  // ---------------------------------------------------------------- clicks on stage pins
  function bindClicks() {
    var Cesium = root.Cesium;
    if (S.handler || !S.viewer || !Cesium) return;
    S.handler = new Cesium.ScreenSpaceEventHandler(S.viewer.scene.canvas);
    S.handler.setInputAction(function (mv) {
      var hits = S.viewer.scene.drillPick(mv.position, 8) || [];
      for (var i = 0; i < hits.length; i++) {
        var ent = hits[i] && hits[i].id;
        if (ent && ent._fjPin && ent.show && S.ents.indexOf(ent) >= 0) {
          var idx = D().pins.findIndex(function (p) { return p.id === ent._fjPin; });
          if (idx >= 0) { pause(); gotoStage(idx); }
          return;
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
    var canvas = S.viewer.scene.canvas;
    S._userMove = function () { if (S.playing || S.t > 0) S.userMoved = true; };
    canvas.addEventListener("pointerdown", S._userMove, { passive: true });
    canvas.addEventListener("wheel", S._userMove, { passive: true });
  }
  function unbindClicks() {
    if (S.handler) { try { S.handler.destroy(); } catch (_) {} S.handler = null; }
    if (S.viewer && S.viewer.scene && S._userMove) {
      S.viewer.scene.canvas.removeEventListener("pointerdown", S._userMove);
      S.viewer.scene.canvas.removeEventListener("wheel", S._userMove);
    }
    S._userMove = null;
  }

  function resolveViewer(api) {
    if (api && typeof api.viewer === "function") { var v = api.viewer(); if (v) return v; }
    else if (api && api.viewer && typeof api.viewer.isDestroyed === "function") return api.viewer;
    if (root.viewer && typeof root.viewer.isDestroyed === "function") return root.viewer;
    return null;
  }
  function anyOn() { return KEYS.some(function (k) { return S.on[k]; }); }

  var loader = {
    add: function (Lr, s, api) {
      S.viewer = resolveViewer(api);
      S.on[Lr.key] = true;
      var others = KEYS.filter(function (k) { return k !== Lr.key && S.on[k]; });
      openPanel();
      if (!others.length) {
        S.t = 0; S.playing = false; S.userMoved = false; S.lastStage = -1;
        build();
        bindClicks();
      }
      renderPanel(true);
      if (D() && D().setOlivetSource) D().setOlivetSource("timeline:" + Lr.key, true);
      if (s) s.count = D() ? D().pins.length : 15;
      return { fjt: true };
    },
    remove: function (Lr) {
      S.on[Lr.key] = false;
      if (D() && D().setOlivetSource) D().setOlivetSource("timeline:" + Lr.key, false);
      if (anyOn()) return;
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

  root.GsaBibleFallJerusalemTimeline = {
    state: S, setTime: function (t) { S.t = clamp(t, 0, 1); update(); }, gotoStage: gotoStage,
    play: play, pause: pause, stageIndex: stageIndex, entityCount: function () { return S.ents.length; }
  };
})(window);
