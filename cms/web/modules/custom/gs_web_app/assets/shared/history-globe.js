/* Draws the stops of one history atlas item as pins on the 3D globe.
 * Runs inside /globe (added by the front door) or on the page that frames it. */
(function () {
  "use strict";
  var frame = document.getElementById("hg-frame");
  var W = window;
  var q = new URLSearchParams(frame ? frame.src.split("?")[1] : location.search);
  var id = q.get("atlas"), site = q.get("atlas_site");
  if (!id || !site || window.__gsHistoryGlobe) return;
  window.__gsHistoryGlobe = true;
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var lines = function (t) { return String(t || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); };
  var cols = function (t) { return t.split("|").map(function (s) { return s.trim(); }); };
  var opts = function (t) { var o = {}; lines(t).forEach(function (l) { var m = /^([a-z0-9_]+)\s*=\s*(.+)$/.exec(l); if (m) o[m[1]] = m[2].trim(); }); return o; };
  var S = { globe_back: "Back to the entry", globe_stops: "stops on the globe", globe_loading: "Loading the globe…", globe_failed: "The globe could not be loaded.", prev: "Previous", next: "Next", close: "Close", fit: "Show all", commanders: "Commanders", casualties: "Forces and casualties", undated: "Date not recorded", pin_active: "#22c55e", stop_color: "#fbbf24" };
  var get = function (u) { return fetch(u, { credentials: "same-origin" }).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); };
  var back = "/app/?entry=" + encodeURIComponent(id) + (q.get("atlas_country") ? "&country=" + encodeURIComponent(q.get("atlas_country")) : "");

  var panel = document.createElement("section");
  panel.className = "hg-panel"; panel.id = "hg-panel"; panel.setAttribute("aria-label", "Stops on the globe");
  panel.innerHTML = '<p class="hg-meta">' + esc(S.globe_loading) + "</p>";
  document.body.appendChild(panel);

  function fail() { panel.innerHTML = '<p class="hg-meta">' + esc(S.globe_failed) + '</p><a class="hg-btn" href="' + esc(back) + '">' + esc(S.globe_back) + "</a>"; }

  /* The globe keeps its viewer private; its extra-layers API lends it out. */
  function findViewer() {
    try {
      if (frame) W = frame.contentWindow;
      if (!W || !W.Cesium) return null;
      if (W.GsaMap && W.GsaMap.viewer) { var g = W.GsaMap.viewer(); if (g) return g; }
      var X = W.GsaExtraLayers, L0 = X && X.registry && X.registry.layers[0];
      if (!L0 || !X.register || !X.popupHtml) return null;
      var api = null, kind = L0.kind;
      X.register("gs-history-probe", { popupHtml: function (i, o, a) { api = a; return ""; } });
      L0.kind = "gs-history-probe";
      try { X.popupHtml({ xlKey: L0.key }, { list: true }); } finally { L0.kind = kind; }
      return api && api.viewer();
    } catch (e) { return null; }
  }
  function viewer() {
    return new Promise(function (ok, no) {
      var t0 = Date.now();
      (function look() { var v = findViewer(); if (v) ok(v); else if (Date.now() - t0 > 60000) no(new Error("no viewer")); else setTimeout(look, 250); })();
    });
  }
  var data = get("/app/history-atlas.json?site=" + encodeURIComponent(site) + "&id=" + encodeURIComponent(id))
    .catch(function () { return get("/modules/custom/gs_web_app/seed/history_atlas/atlas.json").then(function (d) { return { items: d.items.filter(function (i) { return i.site === site; }) }; }); });

  Promise.all([data, viewer()]).then(function (r) { start(r[0], r[1]); }).catch(function (e) { console.warn(e); fail(); });

  function start(doc, v) {
    var C = W.Cesium, it = null;
    doc.items.forEach(function (i) { if (i.kind === "settings") Object.assign(S, opts(i.options)); else if (i.id === id) it = i; });
    if (!it) throw new Error("missing item");
    var pick = q.get("atlas_pick") ? q.get("atlas_pick").split(",").map(Number) : null;
    var all = lines(it.timeline).map(function (l, n) { var c = cols(l); return { n: n, date: c[0], title: c[1], place: c[2], lat: c[3] ? Number(c[3]) : NaN, lon: c[4] ? Number(c[4]) : NaN, text: c[5], cmd: c[6], cas: c[7] }; });
    var steps = (pick ? pick.map(function (n) { return all[n]; }) : all).filter(function (s) { return s && s.title && isFinite(s.lat) && isFinite(s.lon); });
    if (!steps.length) throw new Error("no stops");
    var title = it.title, date = it.date || "";
    lines(it.involvement).forEach(function (l) { var c = cols(l); if (c[0] === q.get("atlas_country")) { date = c[3] || date; title = c[4] || title; } });
    document.title = title;

    var col = function (k, d) { return C.Color.fromCssColorString(/^#[0-9a-f]{3,8}$/i.test(S[k]) ? S[k] : d); };
    var base = col("stop_color", "#fbbf24"), hot = col("pin_active", "#22c55e");
    var ds = new C.CustomDataSource("gs-history-atlas");
    var pos = steps.map(function (s) { return C.Cartesian3.fromDegrees(s.lon, s.lat, 0); });
    var ents = steps.map(function (s, i) {
      return ds.entities.add({ id: "gs-ha-" + i, name: s.title, position: pos[i],
        point: { pixelSize: 12, color: base, outlineColor: C.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: { text: String(i + 1), font: "bold 13px system-ui, sans-serif", fillColor: C.Color.WHITE, outlineColor: C.Color.BLACK, outlineWidth: 3, style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, -17), disableDepthTestDistance: Number.POSITIVE_INFINITY, translucencyByDistance: steps.length > 14 ? new C.NearFarScalar(3000000, 1, 6000000, 0) : undefined } });
    });
    if (opts(it.options).order === "route" && pos.length > 1) ds.entities.add({ polyline: { positions: pos, width: 2, material: base } });
    v.dataSources.add(ds);
    var redraw = function () { v.scene.requestRender(); };

    // Frame the main group of pins when only one or two lie far away.
    var near = function (a, b) { return C.Cartesian3.distance(a, b) < 2500000; };
    var core = pos.map(function (a) { return pos.filter(function (b) { return near(a, b); }); }).sort(function (a, b) { return b.length - a.length; })[0];
    var whole = C.BoundingSphere.fromPoints(pos);
    var sphere = (core.length >= pos.length * 0.8 || whole.radius > 4500000) ? C.BoundingSphere.fromPoints(core) : whole;
    var home = C.Cartographic.fromCartesian(sphere.center);
    var narrow = v.scene.canvas.clientWidth < v.scene.canvas.clientHeight ? 1.5 : 1;
    var homeView = { lat: C.Math.toDegrees(home.latitude), lon: C.Math.toDegrees(home.longitude), z: Math.max(sphere === whole || whole.radius <= 4500000 ? 500000 : 9000000, Math.min(16000000, sphere.radius * 3.6 * narrow)) };
    var touched = false;
    function look(la, lo, z, dur) {
      try { var G = W.GsaWelcome; if (G && G.releaseCamera) G.releaseCamera(); if (G && G.stopSpin) G.stopSpin(); } catch (e) {}
      var o = { destination: C.Cartesian3.fromDegrees(lo, la, z), orientation: { heading: 0, pitch: -Math.PI / 2, roll: 0 } };
      v.camera.cancelFlight();
      if (dur) { o.duration = dur; v.camera.flyTo(o); } else v.camera.setView(o);
      redraw();
    }

    panel.dataset.pins = String(steps.length);
    panel.innerHTML = '<div class="hg-head"><div><h1>' + esc(title) + '</h1><p class="hg-meta">' + esc([date, steps.length + " " + S.globe_stops].filter(Boolean).join(" · ")) + '</p></div><button type="button" class="hg-x" data-hg="fold" aria-expanded="true" aria-label="' + esc(S.close) + '">–</button></div>' +
      '<div class="hg-body"><div class="hg-step" aria-live="polite"></div><div class="hg-ctl"><button type="button" class="hg-btn" data-hg="prev" aria-label="' + esc(S.prev) + '">←</button><span class="hg-count"></span><button type="button" class="hg-btn" data-hg="next" aria-label="' + esc(S.next) + '">→</button><button type="button" class="hg-btn" data-hg="fit">' + esc(S.fit) + '</button></div>' +
      '<ol class="hg-list">' + steps.map(function (s, i) { return '<li><button type="button" data-i="' + i + '"><b>' + (i + 1) + "</b><span>" + esc(s.title) + "<small>" + esc(s.date || S.undated) + "</small></span></button></li>"; }).join("") + "</ol>" +
      '<a class="hg-btn hg-back" href="' + esc(back) + '">← ' + esc(S.globe_back) + "</a></div>";
    var $ = function (s) { return panel.querySelector(s); };
    var cur = -1;
    function show(i, move) {
      if (cur >= 0) { ents[cur].point.color = base; ents[cur].point.pixelSize = 12; }
      cur = i;
      var s = steps[i];
      if (s) { ents[i].point.color = hot; ents[i].point.pixelSize = 18; }
      $(".hg-step").innerHTML = s ? '<p class="hg-meta">' + esc([s.date || S.undated, s.place].filter(Boolean).join(" · ")) + "</p><h2>" + esc(s.title) + "</h2>" + (s.text ? "<p>" + esc(s.text) + "</p>" : "") +
        (s.cmd ? "<p><b>" + esc(S.commanders) + ":</b> " + esc(s.cmd) + "</p>" : "") + (s.cas ? "<p><b>" + esc(S.casualties) + ":</b> " + esc(s.cas) + "</p>" : "") : "";
      $(".hg-count").textContent = s ? (i + 1) + " / " + steps.length : "– / " + steps.length;
      $('[data-hg="prev"]').disabled = i <= 0; $('[data-hg="next"]').disabled = i >= steps.length - 1;
      Array.prototype.forEach.call(panel.querySelectorAll("[data-i]"), function (b, n) { if (n === i) { b.setAttribute("aria-current", "step"); var ol = $(".hg-list"); ol.scrollTop = Math.max(0, b.parentNode.offsetTop - ol.clientHeight / 2); } else b.removeAttribute("aria-current"); });
      if (move && s) { touched = true; look(s.lat, s.lon, Math.min(homeView.z, 900000), 1); }
      redraw();
    }
    panel.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var k = b.getAttribute("data-hg");
      if (b.hasAttribute("data-i")) show(Number(b.getAttribute("data-i")), true);
      else if (k === "prev") show(cur - 1, true);
      else if (k === "next") show(cur + 1, true);
      else if (k === "fit") { touched = true; show(-1); look(homeView.lat, homeView.lon, homeView.z, 1); }
      else if (k === "fold") { var f = panel.classList.toggle("hg-folded"); b.textContent = f ? "+" : "–"; b.setAttribute("aria-expanded", String(!f)); }
    });
    var h = new C.ScreenSpaceEventHandler(v.scene.canvas);
    h.setInputAction(function (ev) {
      var p = v.scene.pick(ev.position), pid = p && p.id && p.id.id;
      if (typeof pid === "string" && pid.indexOf("gs-ha-") === 0) show(Number(pid.slice(6)), false);
    }, C.ScreenSpaceEventType.LEFT_CLICK);
    ["pointerdown", "wheel"].forEach(function (t) { v.scene.canvas.addEventListener(t, function () { touched = true; }, true); });
    if (frame) W.document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (a && /^\/(?!globe)/.test(a.getAttribute("href"))) a.setAttribute("target", "_top");
    }, true);

    var first = -1;
    steps.forEach(function (s, i) { if (String(s.n) === q.get("atlas_stop")) first = i; });
    show(first, false);
    var settle = function () { if (touched) return; if (first >= 0) look(steps[first].lat, steps[first].lon, 400000); else look(homeView.lat, homeView.lon, homeView.z); };
    // The globe may still be finishing its own opening move.
    [0, 1500, 4000].forEach(function (ms) { setTimeout(settle, ms); });
  }
})();
