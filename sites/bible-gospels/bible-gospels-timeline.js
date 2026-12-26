/* globalbiblehistory.app only — Play Timeline: Life of Jesus (3 BC – AD 31) (GS-296).
 * Separate Play Timeline layer under Bible Timeline: turning on a Gospels map layer never starts playback.
 * Steps chronologically through 34 dated stops from Sept 11, 3 BC (Bethlehem · Feast of Trumpets / Rev 12:1–5),
 * Egypt & Nazareth, AD 27 (Jordan Baptism · Dan 9:25), Galilean & Judean Miracles & Parables (AD 27–31),
 * Passion Week in Jerusalem (AD 31 · Dan 9:26–27), Resurrection Morning, Emmaus Road, and Ascension (AD 31).
 * Reuses pin & route data from bible-gospels.js. Zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });
  if (!REG.layers) return;

  var KIND = "bible-gospels-timeline";
  var KEY = "bg-play-life-of-jesus";
  var NAME = "Play Timeline: Life of Jesus (3 BC – AD 31)";
  var DESC = "Play the Life of Jesus step by step from His birth in Bethlehem (Sept 11, 3 BC · Feast of Trumpets / Rev 12:1–5), Flight to Egypt, Nazareth, and Jordan Baptism (AD 27 · Dan 9:25), through 18 Miracles & Parables across Galilee, Samaria, Perea, and Judea, and all 12 day-by-day Passion Week, Resurrection, and Ascension stops in Jerusalem (AD 31 · Dan 9:26–27).";
  var CREDIT = "Sources: Matthew, Mark, Luke, John; Bruce Gore Gospel series (Matthew, Mark, Luke, John). Chronology: Birth Sept 11, 3 BC; Baptism AD 27; Crucifixion & Ascension AD 31. Zero outbound links.";

  if (!REG.layers.some(function (x) { return x.key === KEY; })) {
    REG.layers.push({
      key: KEY,
      name: NAME,
      group: "bible-timeline",
      sub: "Life of Jesus (Sept 11, 3 BC – AD 31)",
      kind: KIND,
      color: "#12b76a",
      count: 34,
      desc: DESC,
      credit: CREDIT
    });
  }

  var ERA_COLORS = {
    "birth": "#fbbf24",
    "ministry": "#f59e0b",
    "passion": "#ef4444",
    "risen": "#22c55e"
  };
  var ERA_LABELS = {
    "birth": "Sept 11, 3 BC – AD 27 · Birth, Boyhood & Baptism",
    "ministry": "AD 27–31 · Miracles & Parables Across Israel",
    "passion": "AD 31 · Passion Week in Jerusalem",
    "risen": "AD 31 · Resurrection, Emmaus & Ascension"
  };

  // Opening 4 foundational Life of Jesus stops before the 18 Miracles & Parables and 12 Passion Week pins
  var OPENING_STOPS = [
    {
      id: "tl-bethlehem-birth",
      short: "Bethlehem · Birth of Jesus",
      lat: 31.7054, lon: 35.2024, color: "#fbbf24",
      name: "Bethlehem — Birth of Jesus (Feast of Trumpets / Tishri 1)",
      date: "Sept 11, 3 BC",
      place: "Bethlehem of Judea, 5 miles south of Jerusalem",
      sRef: "Luke 2:1–20; Micah 5:2; Revelation 12:1–5",
      sQuote: "“For unto you is born this day in the city of David a Saviour, which is Christ the Lord.” (Luke 2:11)",
      sNote: "On Tishri 1 (Sept 11, 3 BC), the Feast of Trumpets, the sun stood in Virgo with the crescent moon at her feet and Jupiter–Regulus in Leo (Rev 12:1–5), while shepherds watched their flocks by night in the warm autumn fields.",
      hText: "Born in Bethlehem during the census decree, fulfilling Micah 5:2. A Sept 11, 3 BC birth makes Jesus 29 turning 30 at His fall AD 27 baptism (Luke 3:23), aligning with Daniel 9:25's 69 weeks from 457 BC to AD 27.",
      witnesses: "Luke 2; Matthew 1–2; Revelation 12:1–5; Bruce Gore, Gospel of Luke",
      eraKey: "birth",
      flyAlt: 42000
    },
    {
      id: "tl-egypt-flight",
      short: "Egypt · Flight & Return",
      lat: 30.1290, lon: 31.3075, color: "#fbbf24",
      name: "Egypt (Heliopolis / Memphis) — Flight from Herod & Return to Nazareth",
      date: "c. 2–1 BC",
      place: "Nile Delta / Memphis region, Egypt",
      sRef: "Matthew 2:13–23; Hosea 11:1",
      sQuote: "“Out of Egypt have I called my son.” (Matt 2:15; Hos 11:1)",
      sNote: "Warned in a dream after the Magi's visit, Joseph took Mary and the child Jesus to Egypt until Herod's death, recapitulating Israel's Exodus story.",
      hText: "Following the well-traveled coastal Via Maris into Egypt where a large Jewish community lived, the Holy Family remained safe until an angel announced Herod's death and directed them back to Nazareth in Galilee.",
      witnesses: "Matthew 2:13–23; Bruce Gore, Gospel of Matthew",
      eraKey: "birth",
      flyAlt: 360000
    },
    {
      id: "tl-nazareth-temple",
      short: "Nazareth & Temple · Age 12",
      lat: 32.7022, lon: 35.2978, color: "#fbbf24",
      name: "Nazareth & Jerusalem Temple — Boyhood & Passover at Age Twelve",
      date: "c. AD 9",
      place: "Nazareth of Galilee & Jerusalem Temple Courts",
      sRef: "Luke 2:40–52",
      sQuote: "“Wist ye not that I must be about my Father's business?... And Jesus increased in wisdom and stature, and in favour with God and man.” (Luke 2:49, 52)",
      sNote: "At age twelve Jesus amazed the Temple teachers with His understanding of Scripture while submitting faithfully to Joseph and Mary in Nazareth.",
      hText: "Raised in the quiet hilltop village of Nazareth as a carpenter (tekton), Jesus traveled each year with His family to Jerusalem for Passover, demonstrating early His conscious identity as the Son of God.",
      witnesses: "Luke 2:40–52; Bruce Gore, Gospel of Luke",
      eraKey: "birth",
      flyAlt: 55000
    },
    {
      id: "tl-jordan-baptism",
      short: "Jordan River · Baptism & Temptation",
      lat: 31.8367, lon: 35.5469, color: "#38bdf8",
      name: "Bethany Beyond the Jordan — Baptism & 40-Day Temptation (Dan 9:25)",
      date: "AD 27",
      place: "Bethabara / Al-Maghtas, Jordan River & Judean Wilderness",
      sRef: "Luke 3:1, 21–23; Matthew 3:13–4:11; Daniel 9:25",
      sQuote: "“This is my beloved Son, in whom I am well pleased.” (Matt 3:17)",
      sNote: "In the fifteenth year of Tiberius (AD 27)—exactly 483 years (69 prophetic weeks) from Artaxerxes's 457 BC decree (Dan 9:25)—the Spirit descended upon Jesus as Messiah and He overcame Satan in the wilderness with Scripture.",
      hText: "Baptized by John at the Jordan River near Jericho, Jesus inaugurated His 3.5-year public ministry (AD 27–31) and immediately fasted 40 days in the Judean wilderness, prevailing where Adam and Israel had failed.",
      witnesses: "Matthew 3–4; Luke 3–4; John 1:28–34; Daniel 9:25; Bruce Gore, Gospel of Luke & Mark",
      eraKey: "birth",
      flyAlt: 48000
    }
  ];

  function D() { return root.GsaBibleGospels; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var steps = null;
  function allSteps() {
    if (steps && steps.length) return steps;
    var d = D();
    if (!d || !d.pins) return [];
    var list = [];
    OPENING_STOPS.forEach(function (p) {
      list.push({ pin: p, eraKey: p.eraKey });
    });
    (d.pins["bg-miracles-parables"] || []).forEach(function (p) {
      list.push({ pin: p, eraKey: "ministry" });
    });
    (d.pins["bg-passion-week"] || []).forEach(function (p, i) {
      list.push({ pin: p, eraKey: i >= 9 ? "risen" : "passion" });
    });
    list.forEach(function (s, i) { s.n = i + 1; });
    steps = list;
    return steps;
  }

  var S = {
    viewer: null, on: false, panel: null, ents: [], routeEnts: [],
    index: 0, playing: false, speed: 1, follow: true,
    timer: 0, progress: 0, progTimer: 0, handler: null
  };

  function addEnt(opts) {
    var e = S.viewer.entities.add(opts);
    S.ents.push(e);
    return e;
  }
  function clearAll() {
    if (S.viewer && !S.viewer.isDestroyed()) {
      S.ents.forEach(function (e) { try { S.viewer.entities.remove(e); } catch (_) {} });
      S.routeEnts.forEach(function (e) { try { S.viewer.entities.remove(e); } catch (_) {} });
    }
    S.ents = [];
    S.routeEnts = [];
  }

  function build() {
    var Cesium = root.Cesium;
    var list = allSteps();
    if (!S.viewer || S.viewer.isDestroyed() || !Cesium) return;
    clearAll();

    // Add Passion Week connecting route polyline (shown once timeline reaches Passion Week)
    var d = D();
    if (d && d.routes && d.routes["bg-passion-week"]) {
      d.routes["bg-passion-week"].forEach(function (r) {
        var flat = [];
        r.path.forEach(function (pt) { flat.push(pt[1], pt[0]); });
        var col = Cesium.Color.fromCssColorString(r.color).withAlpha(0.88);
        var re = S.viewer.entities.add({
          name: r.label,
          show: false,
          polyline: {
            positions: Cesium.Cartesian3.fromDegreesArray(flat),
            width: 4,
            clampToGround: true,
            material: r.dashed
              ? new Cesium.PolylineDashMaterialProperty({ color: col, dashLength: 14 })
              : new Cesium.PolylineArrowMaterialProperty(col)
          }
        });
        S.routeEnts.push(re);
      });
    }

    list.forEach(function (s, i) {
      var p = s.pin;
      var col = Cesium.Color.fromCssColorString(p.color || ERA_COLORS[s.eraKey]);
      var e = addEnt({
        name: p.name + " · " + p.date,
        position: Cesium.Cartesian3.fromDegrees(p.lon, p.lat),
        point: {
          pixelSize: 11,
          color: col.withAlpha(0.45),
          outlineColor: Cesium.Color.WHITE.withAlpha(0.6),
          outlineWidth: 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        },
        label: {
          text: s.n + ". " + (p.short || p.name) + " (" + p.date + ")",
          font: "600 11px system-ui, sans-serif",
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -18),
          verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1.5e6)
        }
      });
      e._bgPlayStep = i;
      s.ent = e;
    });
    update();
  }

  function update() {
    var list = allSteps();
    if (!S.viewer || S.viewer.isDestroyed()) return;
    var Cesium = root.Cesium;
    var inPassion = S.index >= 22;
    S.routeEnts.forEach(function (re) { re.show = inPassion; });
    list.forEach(function (s, i) {
      var e = s.ent;
      if (!e) return;
      var col = Cesium.Color.fromCssColorString(s.pin.color || ERA_COLORS[s.eraKey]);
      if (i === S.index) {
        e.point.pixelSize = 20;
        e.point.color = col;
        e.point.outlineColor = Cesium.Color.fromCssColorString("#fde68a");
        e.point.outlineWidth = 4;
        if (e.label) { e.label.show = true; e.label.font = "bold 13px system-ui, sans-serif"; e.label.fillColor = Cesium.Color.fromCssColorString("#fde68a"); }
      } else if (i < S.index) {
        e.point.pixelSize = 11;
        e.point.color = col;
        e.point.outlineColor = Cesium.Color.WHITE;
        e.point.outlineWidth = 2;
        if (e.label) { e.label.show = false; }
      } else {
        e.point.pixelSize = 8;
        e.point.color = col.withAlpha(0.35);
        e.point.outlineColor = Cesium.Color.WHITE.withAlpha(0.45);
        e.point.outlineWidth = 1;
        if (e.label) e.label.show = false;
      }
    });
    if (S.viewer.scene && S.viewer.scene.requestRender) S.viewer.scene.requestRender();
    renderPanel();
  }

  function flyToStep(i, dur) {
    var Cesium = root.Cesium;
    var s = allSteps()[i];
    if (!s || !S.viewer || S.viewer.isDestroyed() || !Cesium) return;
    var p = s.pin;
    var alt = p.flyAlt || (s.eraKey === "passion" || s.eraKey === "risen" ? 3200 : 48000);
    S.viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(p.lon, p.lat, alt),
      orientation: { heading: 0, pitch: Cesium.Math.toRadians(-86), roll: 0 },
      duration: dur == null ? 1.5 : dur
    });
  }

  var STEP_MS = 5400;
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
      var fill = S.panel && S.panel.querySelector("#bgt-dwell");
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

  var topZ = 2420;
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
    el.className = "bgt-panel";
    el.id = "bgt-panel";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", NAME);
    el.style.zIndex = String(++topZ);
    // Clean [fullscreen][minimize][close] popup header
    el.innerHTML =
      '<header class="bgt-head">' +
        '<div class="bgt-title">' + esc(NAME) + '</div>' +
        '<div class="bgt-ctrls">' +
          '<button type="button" class="bgt-icon-btn bgt-full" title="Full Screen" aria-label="Full Screen">&#x26F6;</button>' +
          '<button type="button" class="bgt-icon-btn bgt-min" title="Minimize" aria-label="Minimize">&minus;</button>' +
          '<button type="button" class="bgt-icon-btn bgt-close" title="Close" aria-label="Close">&times;</button>' +
        '</div>' +
      '</header>' +
      '<div class="bgt-body">' +
        '<div class="bgt-row bgt-controls">' +
          '<button type="button" class="bgt-btn" id="bgt-prev" title="Previous stop">&#9198; Prev</button>' +
          '<button type="button" class="bgt-btn bgt-play" id="bgt-play">&#9654; Play</button>' +
          '<button type="button" class="bgt-btn" id="bgt-next" title="Next stop">Next &#9197;</button>' +
          '<button type="button" class="bgt-btn" id="bgt-reset" title="Reset to Sept 11, 3 BC">&#8634;</button>' +
          '<label class="bgt-lbl" for="bgt-speed">Speed</label>' +
          '<select id="bgt-speed" class="bgt-select"><option value="0.5">0.5x</option><option value="1" selected>1x</option><option value="2">2x</option><option value="4">4x</option></select>' +
        '</div>' +
        '<div class="bgt-scrub-wrap">' +
          '<input type="range" id="bgt-scrub" class="bgt-scrub" min="0" max="33" step="1" value="0" aria-label="Life of Jesus timeline position" />' +
          '<div class="bgt-dwell-track"><div class="bgt-dwell" id="bgt-dwell"></div></div>' +
          '<div class="bgt-marks">' +
            '<span style="left:0%">Sept 11, 3 BC</span>' +
            '<span style="left:28%">AD 27</span>' +
            '<span style="left:50%">AD 28–30</span>' +
            '<span style="left:74%">Passion AD 31</span>' +
            '<span style="left:100%">Ascension</span>' +
          '</div>' +
        '</div>' +
        '<div class="bgt-row bgt-toggles">' +
          '<label><input type="checkbox" id="bgt-follow" checked /> Follow Camera</label>' +
          '<span class="bgt-status" id="bgt-status">Paused</span>' +
        '</div>' +
        '<div class="bgt-stage" id="bgt-stage"></div>' +
        '<div class="bgt-readout" id="bgt-readout"></div>' +
        '<div class="bgt-legend">' +
          '<span><i style="background:' + ERA_COLORS.birth + '"></i>3 BC–AD 27</span>' +
          '<span><i style="background:' + ERA_COLORS.ministry + '"></i>Miracles &amp; Parables</span>' +
          '<span><i style="background:' + ERA_COLORS.passion + '"></i>Passion Week</span>' +
          '<span><i style="background:' + ERA_COLORS.risen + '"></i>Resurrection &amp; Ascension</span>' +
        '</div>' +
        '<ol class="bgt-list" id="bgt-list"></ol>' +
      '</div>';

    document.body.appendChild(el);
    makeDraggable(el, el.querySelector(".bgt-head"));
    el.querySelector(".bgt-full").addEventListener("click", function () {
      el.classList.remove("is-min");
      el.classList.toggle("is-full");
    });
    el.querySelector(".bgt-min").addEventListener("click", function () {
      el.classList.remove("is-full");
      el.classList.toggle("is-min");
    });
    el.addEventListener("mousedown", function () { el.style.zIndex = String(++topZ); });
    el.querySelector(".bgt-close").addEventListener("click", function () {
      document.querySelectorAll('[data-xl-toggle="' + KEY + '"]').forEach(function (btn) {
        if (btn.getAttribute("aria-pressed") === "true") btn.click();
      });
      if (S.panel) { pause(); }
    });
    el.querySelector("#bgt-play").addEventListener("click", function () { if (S.playing) pause(); else play(); });
    el.querySelector("#bgt-prev").addEventListener("click", function () { step(-1); });
    el.querySelector("#bgt-next").addEventListener("click", function () { step(1); });
    el.querySelector("#bgt-reset").addEventListener("click", reset);
    el.querySelector("#bgt-speed").addEventListener("change", function (ev) {
      S.speed = Number(ev.target.value) || 1;
      if (S.playing) schedule();
    });
    el.querySelector("#bgt-scrub").addEventListener("input", function (ev) {
      pause();
      goTo(Number(ev.target.value) || 0, { flyDur: 0.7 });
    });
    el.querySelector("#bgt-follow").addEventListener("change", function (ev) {
      S.follow = !!ev.target.checked;
    });
    el.querySelector("#bgt-list").addEventListener("click", function (ev) {
      var li = ev.target && ev.target.closest ? ev.target.closest("[data-bgt-step]") : null;
      if (!li) return;
      pause();
      goTo(Number(li.getAttribute("data-bgt-step")) || 0);
    });
    S.panel = el;
  }

  function readoutHtml(p) {
    return '<div class="bg-compare">' +
      '<div class="bg-box bg-scripture"><div class="bg-box-title">&#128220; Gospel Scripture &amp; Theology</div><div class="bg-ref">' + esc(p.sRef) + '</div><div class="bg-quote">' + esc(p.sQuote) + '</div>' + (p.sNote ? '<div class="bg-note">' + esc(p.sNote) + '</div>' : "") + '</div>' +
      '<div class="bg-box bg-history"><div class="bg-box-title">&#127963; Historical &amp; Geographic Setting</div><div class="bg-hdate">' + esc(p.date) + '</div><div class="bg-htext">' + esc(p.hText) + '</div>' + (p.witnesses ? '<div class="bg-wit"><b>Sources:</b> ' + esc(p.witnesses) + '</div>' : "") + '</div>' +
      '</div>';
  }

  var lastSig = "";
  function renderPanel(force) {
    var el = S.panel;
    var list = allSteps();
    if (!el || !list.length) return;
    var cur = S.index;
    var sig = [cur, S.playing, S.speed].join("|");
    if (!force && sig === lastSig) return;
    lastSig = sig;
    var s = list[cur];
    var p = s.pin;
    var playBtn = el.querySelector("#bgt-play");
    if (playBtn) playBtn.innerHTML = S.playing ? "&#10074;&#10074; Pause" : (cur >= list.length - 1 ? "&#9654; Replay" : "&#9654; Play");
    var status = el.querySelector("#bgt-status");
    if (status) {
      status.textContent = S.playing ? "Playing" : (cur >= list.length - 1 ? "Finished" : "Paused");
      status.classList.toggle("is-playing", S.playing);
    }
    var scrub = el.querySelector("#bgt-scrub");
    if (scrub) { scrub.max = String(list.length - 1); scrub.value = String(cur); }
    var fill = el.querySelector("#bgt-dwell");
    if (fill && !S.playing) fill.style.width = "0%";
    var st = el.querySelector("#bgt-stage");
    if (st) {
      st.innerHTML =
        '<div class="bgt-stage-date">' + esc(p.date) + ' · Stop ' + s.n + ' of ' + list.length + '</div>' +
        '<div class="bgt-era" style="border-color:' + ERA_COLORS[s.eraKey] + '"><i style="background:' + ERA_COLORS[s.eraKey] + '"></i>' + esc(ERA_LABELS[s.eraKey]) + '</div>' +
        '<div class="bgt-stage-title">' + esc(p.name) + '</div>' +
        (p.place ? '<div class="bgt-place">' + esc(p.place) + '</div>' : "");
    }
    var ro = el.querySelector("#bgt-readout");
    if (ro) ro.innerHTML = readoutHtml(p) + (D() && D().scenePicHtml ? D().scenePicHtml(p) : "") + (p.id === "tl-bethlehem-birth" && root.GsaRev12BirthSkyHtml ? root.GsaRev12BirthSkyHtml() : "");
    var listEl = el.querySelector("#bgt-list");
    if (listEl) {
      var html = "";
      var lastEra = "";
      list.forEach(function (q, i) {
        if (q.eraKey !== lastEra) {
          lastEra = q.eraKey;
          html += '<li class="bgt-era-head" style="color:' + ERA_COLORS[q.eraKey] + '">' + esc(ERA_LABELS[q.eraKey]) + '</li>';
        }
        var cls = "bgt-item" + (i <= cur ? " is-reached" : "") + (i === cur ? " is-active" : "");
        html += '<li class="' + cls + '" data-bgt-step="' + i + '"><span class="bgt-item-n">' + q.n + '.</span> <span class="bgt-item-date">' + esc(q.pin.date) + '</span> ' + esc(q.pin.short || q.pin.name) + '</li>';
      });
      listEl.innerHTML = html;
      var act = listEl.querySelector(".bgt-item.is-active");
      if (act) {
        var top = act.offsetTop - listEl.offsetTop;
        if (top < listEl.scrollTop || top + act.offsetHeight > listEl.scrollTop + listEl.clientHeight) {
          listEl.scrollTop = Math.max(0, top - listEl.clientHeight / 2);
        }
      }
      var body = el.querySelector(".bgt-body");
      if (body) body.scrollTop = 0;
    }
  }

  function bindClicks() {
    var Cesium = root.Cesium;
    if (S.handler || !S.viewer || !Cesium) return;
    S.handler = new Cesium.ScreenSpaceEventHandler(S.viewer.scene.canvas);
    S.handler.setInputAction(function (mv) {
      var hits = S.viewer.scene.drillPick(mv.position, 8) || [];
      for (var i = 0; i < hits.length; i++) {
        var ent = hits[i] && hits[i].id;
        if (ent && typeof ent._bgPlayStep === "number" && S.ents.indexOf(ent) >= 0) {
          pause();
          goTo(ent._bgPlayStep);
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
      S.index = 0;
      S.playing = false;
      build();
      bindClicks();
      if (S.follow) flyToStep(0, 1.4);
      renderPanel(true);
      if (s) s.count = allSteps().length || 34;
      return { bgt: true, count: allSteps().length };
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

  root.GsaBibleGospelsTimeline = {
    state: S,
    steps: allSteps,
    goTo: goTo,
    play: play,
    pause: pause,
    entityCount: function () { return S.ents.length; }
  };
})(window);
