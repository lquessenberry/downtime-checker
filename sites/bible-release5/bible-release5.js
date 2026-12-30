/* Global Bible History — Release 5: Prophecy, Competing Exodus Routes, Animated Battles & Bonus Atlas
 * Scope: globalbiblehistory.app ONLY. ZERO outbound links anywhere.
 * Every pin, route, battle, and territory is explicitly dated.
 * Every floating panel has Minimize (-), Full Screen (⛶), Close (×), and title-bar drag (desktop & mobile).
 * Play Timeline layers remain strictly separate — turning on any layer NEVER auto-starts the global timeline.
 */
(function (root) {
  "use strict";

  var KIND = "bible-release5";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });

  var PROPHECY_GROUP = "bible-prophecy";
  var TOOLS_GROUP = "bible-study-tools";

  if (!REG.newGroups.some(function (g) { return g.id === PROPHECY_GROUP; })) {
    REG.newGroups.unshift({ id: PROPHECY_GROUP, label: "Prophecy" });
  }
  if (!REG.newGroups.some(function (g) { return g.id === TOOLS_GROUP; })) {
    REG.newGroups.push({ id: TOOLS_GROUP, label: "Bible Study Tools & Timelines" });
  }

  var LAYER_DEFS = [
    { key: "bp-nebuchadnezzar-kingdoms", name: "Kingdoms of Prophecy (Daniel 2, 7, 8, 11 & Revelation 13, 17, 18)", group: PROPHECY_GROUP, sub: "Daniel 2, 7, 8 & 11 · Revelation 13, 17 & 18", color: "#eab308", yearStart: -605, yearEnd: 2026,
      desc: "Interactive Daniel 2 statue and kingdom timeline from Babylon to Christ's everlasting kingdom. Compare the First-Century and Historicist views individually or side by side." },
    { key: "bp-daniel-70-weeks", name: "Daniel's 70 Weeks (457 BC–AD 34 & AD 70)", group: PROPHECY_GROUP, sub: "Daniel 9:24–27 · Matthew 24 & Josephus", color: "#ef4444",
      desc: "Day-for-a-year 490-year timeline (457 BC Artaxerxes decree in Susa → AD 27 Jesus baptized → AD 31 Cross & New Covenant → AD 34 Stephen stoned → AD 66–70 Flight to Pella & Titus), with heavenly signs artwork & Matthew 24 vs. Josephus comparison." },
    { key: "bp-daniel-11-north-south", name: "Daniel 11: Kings of the North & South (539–164 BC)", group: PROPHECY_GROUP, sub: "Daniel 11:1–35 · Scripture vs. History", color: "#14b8a6",
      desc: "Scripture vs. History: eight dated stops from Persia and Alexander the Great through the Kings of the South (Egypt) and North (Syria) to Antiochus IV and the Maccabees." },
    { key: "bp-1260-prophecy", name: "The 1,260 Prophecy (Days vs. Years)", group: PROPHECY_GROUP, sub: "Daniel 12 · Revelation 11–13 · Days vs. Years", color: "#f97316", yearStart: 66, yearEnd: 1844,
      desc: "Compare the First-Century literal days (AD 67–70) and the Historicist day-year interpretation (AD 508–1843), individually or side by side. Separate from Daniel 9's 70 Weeks." },
    { key: "bp-jesus-fulfilled-prophecies", name: "Prophecies Fulfilled by Jesus", group: PROPHECY_GROUP, sub: "365 Old Testament Prophecies · New Testament Fulfillments", color: "#facc15", yearStart: -3, yearEnd: 2026,
      desc: "365 Old Testament prophecies and foreshadowings with their New Testament fulfillments, dated locations from Bethlehem to the ascension, and classic mathematical probability estimates." },
    { key: "bp-rev-seven-eras", name: "Seven Churches: Historical Cities & Church Ages", group: PROPHECY_GROUP, sub: "Revelation 1–3 · AD 30–Present", color: "#a855f7",
      desc: "All 7 Churches of Asia Minor & Patmos mapped. Compare the first-century cities and letters with the Church Ages of progressive decline, individually or side by side, with pictures and clickable KJV Scripture." },
    { key: "bp-age-babylon-persia", name: "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)", group: "bible-era-4", sub: "Prophetic Empires", color: "#f59e0b",
      desc: "Colored expanding territories & Scripture pins for Babylon (Gold Head / Lion) and Medo-Persia (Silver Chest / Bear with 3 ribs: Lydia, Babylon, Egypt)." },
    { key: "bp-age-greece-diadochi", name: "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)", group: "bible-era-5", sub: "Prophetic Empires", color: "#f97316",
      desc: "Colored territories & Scripture pins for Alexander's empire (Bronze Belly / Leopard) and its 4 Diadochi divisions (Cassander, Lysimachus, Ptolemy, Seleucus)." },
    { key: "bp-age-rome-divided", name: "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)", group: "bible-era-6", sub: "Prophetic Empires", color: "#dc2626",
      desc: "Colored territories & Scripture pins for Imperial Rome, the 10 divided kingdoms, 3 fallen Arian kingdoms (Heruli, Vandals, Ostrogoths), and Medieval Christendom." },
    { key: "bp-exodus-routes", name: "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)", group: "bible-era-2", sub: "Competing Routes", color: "#f59e0b",
      desc: "Compare 5 Exodus routes (Traditional, BibleMapper 11-Day Deut 1:2, Northern, Central, Midian/Saudi), disputed Mount Sinai & Red Sea pins, and day-by-day strip." },
    { key: "bp-battles-animated", name: "Biblical Battles & Military Campaigns (Animated · 31)", group: TOOLS_GROUP, sub: "Military History", color: "#ef4444",
      desc: "31 dated Biblical battles across 5 eras plus 5 multi-step animated military campaigns (Joshua/Jericho, Gideon, David, Babylon 586 BC, Titus AD 70)." },
    { key: "bp-solomon-districts", name: "Solomon's 12 Districts & Fortified Cities (c. 970–930 BC)", group: "bible-era-3", sub: "United Monarchy", color: "#38bdf8",
      desc: "12 colored administrative districts (1 Kings 4:7–19) plus Solomon's 6 fortified chariot cities (Hazor, Megiddo, Gezer, Lower Beth-horon, Baalath, Tamar)." },
    { key: "bp-levitical-cities", name: "48 Levitical Cities & 6 Cities of Refuge (c. 1400 BC)", group: "bible-era-2", sub: "Tribal Allotment", color: "#10b981",
      desc: "All 48 dated Levitical cities (Joshua 21) color-coded by clan (Kohath, Gershon, Merari) with the 6 Cities of Refuge highlighted." },
    { key: "bp-deportations", name: "Assyrian vs. Babylonian Deportations (734–586 BC)", group: "bible-era-4", sub: "Exile Routes", color: "#eab308",
      desc: "Side-by-side directional deportation arrows & exile settlements: Northern Israel to Assyria/Media (734–722 BC) vs. Judah to Babylon & Chebar Canal (605–586 BC)." },
    { key: "bp-roman-legions", name: "Roman Legions & Imperial Garrisons (AD 6–70)", group: "bible-era-6", sub: "Roman Judea", color: "#ef4444",
      desc: "Dated 1st-century Roman legion bases across Judea, Syria & Egypt (Legio X Fretensis, XII Fulminata, III Gallica, VI Ferrata, XV Apollinaris, V Macedonica)." }
  ];

  LAYER_DEFS.forEach(function (d) {
    if (!REG.layers.some(function (x) { return x.key === d.key; })) {
      var entry = { key: d.key, kind: KIND, name: d.name, group: d.group, sub: d.sub, color: d.color, desc: d.desc };
      if (typeof d.yearStart === "number") { entry.yearStart = d.yearStart; entry.yearEnd = d.yearEnd; }
      REG.layers.push(entry);
    }
  });

  var viewerRef = null;
  var jsonCache = {};
  var panels = {};
  var layerEntities = {};
  var timers = {};
  var topZ = 1350;
  var hebrewMode = false;
  var hebrewLookup = {};
  var hebrewEntities = [];

  /* =========================================================================
   * Core Utilities
   * ========================================================================= */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fetchJson(url) {
    if (jsonCache[url]) return jsonCache[url];
    jsonCache[url] = fetch(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " for " + url);
      return r.json();
    }).catch(function (err) {
      delete jsonCache[url];
      throw err;
    });
    return jsonCache[url];
  }

  function resolveViewer(api) {
    if (api && typeof api.viewer === "function") {
      var v = api.viewer();
      if (v) return v;
    } else if (api && api.viewer && typeof api.viewer.isDestroyed === "function") {
      return api.viewer;
    }
    if (viewerRef && typeof viewerRef.isDestroyed === "function") return viewerRef;
    if (root.viewer && typeof root.viewer.isDestroyed === "function") return root.viewer;
    return null;
  }

  function openVerse(ref) {
    if (!ref) return;
    var first = String(ref).split(";")[0].split(",")[0].trim();
    if (typeof root.GBH_OPEN_VERSE === "function") {
      root.GBH_OPEN_VERSE(first);
    }
  }

  function maybeHebrew(label) {
    if (!hebrewMode || !label) return label;
    var str = String(label);
    var keys = Object.keys(hebrewLookup);
    for (var i = 0; i < keys.length; i++) {
      var en = keys[i];
      if (str === en || str.indexOf(en + " ") === 0 || str.indexOf(en + "\n") === 0) {
        return str.replace(en, hebrewLookup[en]);
      }
    }
    return str;
  }

  function stopTimer(key) {
    if (timers[key]) {
      clearInterval(timers[key]);
      delete timers[key];
    }
  }

  function clearEntities(key) {
    var list = layerEntities[key];
    if (!list || !list.length) return;
    var v = resolveViewer(null);
    if (v && !v.isDestroyed()) {
      list.forEach(function (ent) {
        try { v.entities.remove(ent); } catch (_) {}
      });
    }
    layerEntities[key] = [];
  }

  function addEntity(key, opts) {
    var v = resolveViewer(null);
    if (!v || v.isDestroyed()) return null;
    if (!layerEntities[key]) layerEntities[key] = [];
    var ent = v.entities.add(opts);
    layerEntities[key].push(ent);
    return ent;
  }

  function flyTo(lat, lon, height, dur) {
    var v = resolveViewer(null);
    if (!v || v.isDestroyed() || !root.Cesium) return;
    var Cesium = root.Cesium;
    v.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(lon, lat, height || 2400000),
      orientation: { heading: 0, pitch: Cesium.Math.toRadians(-82), roll: 0 },
      duration: typeof dur === "number" ? dur : 1.15
    });
  }

  function drawTerritory(key, t, alphaOverride) {
    var Cesium = root.Cesium;
    if (!Cesium || !t.coords || t.coords.length < 3) return;
    var flat = [];
    for (var i = 0; i < t.coords.length; i++) {
      flat.push(t.coords[i][0], t.coords[i][1]);
    }
    var closed = flat.concat([t.coords[0][0], t.coords[0][1]]);
    var baseCol = Cesium.Color.fromCssColorString(t.color || "#38bdf8");
    var alpha = typeof alphaOverride === "number" ? alphaOverride : (typeof t.alpha === "number" ? t.alpha : 0.36);
    var lineAlpha = t.faded ? 0.35 : 0.96;

    addEntity(key, {
      name: t.name + (t.dateLabel ? " (" + t.dateLabel + ")" : ""),
      polygon: {
        hierarchy: new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArray(flat)),
        material: baseCol.withAlpha(alpha)
      },
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray(closed),
        width: t.plucked && !t.faded ? 3.2 : 2.3,
        material: baseCol.withAlpha(lineAlpha),
        clampToGround: true
      },
      description:
        "<div style='font-family:sans-serif;line-height:1.45'>" +
        "<b>" + esc(t.name) + "</b>" +
        (t.dateLabel ? " · <span>" + esc(t.dateLabel) + "</span>" : "") + "<br/>" +
        ((key === "bp-solomon-districts" || key === "bp-age-babylon-persia") && root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + t.name) : "") +
        (t.scripture || t.ref ? "Scripture: <b>" + esc(t.scripture || t.ref) + "</b><br/>" : "") +
        esc(t.desc || "") + "</div>"
    });

    if (t.center) {
      addEntity(key, {
        position: Cesium.Cartesian3.fromDegrees(t.center[1], t.center[0], 120),
        label: {
          text: maybeHebrew(t.shortName || t.name),
          font: (t.faded ? "600 10.5px" : "700 12px") + " 'Inter', system-ui, sans-serif",
          fillColor: t.faded ? Cesium.Color.fromCssColorString("#94a3b8") : Cesium.Color.WHITE,
          outlineColor: Cesium.Color.fromCssColorString("#081018"),
          outlineWidth: 3.5,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          verticalOrigin: Cesium.VerticalOrigin.CENTER,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        }
      });
    }
  }

  function drawPin(key, pin, size) {
    var Cesium = root.Cesium;
    if (!Cesium) return;
    var col = Cesium.Color.fromCssColorString(pin.color || "#38bdf8");
    var labelTxt = maybeHebrew(pin.name) + (pin.dateLabel ? " (" + pin.dateLabel + ")" : "");
    addEntity(key, {
      name: pin.name + (pin.dateLabel ? " · " + pin.dateLabel : ""),
      position: Cesium.Cartesian3.fromDegrees(pin.lon, pin.lat, 120),
      point: {
        pixelSize: size || 11,
        color: col,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      },
      label: {
        text: labelTxt,
        font: "700 11px system-ui, sans-serif",
        fillColor: Cesium.Color.fromCssColorString("#f8fafc"),
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -16),
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      },
      description:
        "<div style='font-family:sans-serif;line-height:1.45'>" +
        "<b>" + esc(pin.name) + "</b>" +
        (pin.dateLabel ? " (" + esc(pin.dateLabel) + ")" : "") + "<br/>" +
        ((key === "bp-age-greece-diadochi" || key === "bp-age-rome-divided" || key === "bp-roman-legions" || key === "bp-exodus-routes" || key === "bp-levitical-cities" || key === "bp-age-babylon-persia" || key === "bp-solomon-districts" || key === "bp-deportations") && root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + (pin.pictureName || pin.name)) : "") +
        (key === "bp-battles-animated" && root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html("bp-battles-animated|" + (pin.pictureCampaign ? "campaign|" + pin.pictureCampaign : pin.name), false) || (pin.pictureCampaign ? root.GsaBibleStudyPic.html("bp-battles-animated|" + pin.pictureCampaign, false) : "") : "") +
        (pin.scripture || pin.ref ? "Scripture: <b>" + esc(pin.scripture || pin.ref) + "</b><br/>" : "") +
        esc(pin.desc || pin.reason || pin.summary || "") + "</div>"
    });
  }

  /* =========================================================================
   * Draggable Floating Panel with Minimize, Full Screen & Close (Desktop+Mobile)
   * ========================================================================= */
  function makeDraggable(panel, handle) {
    var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    handle.addEventListener("pointerdown", function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest("button, input, select")) return;
      if (panel.classList.contains("is-full")) return;
      dragging = true;
      panel.style.zIndex = String(++topZ);
      var rect = panel.getBoundingClientRect();
      sx = ev.clientX; sy = ev.clientY;
      ox = rect.left; oy = rect.top;
      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.left = ox + "px";
      panel.style.top = oy + "px";
      if (handle.setPointerCapture) { try { handle.setPointerCapture(ev.pointerId); } catch (_) {} }
      ev.preventDefault();
    });
    handle.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      var nx = Math.max(4, Math.min(window.innerWidth - 80, ox + (ev.clientX - sx)));
      var ny = Math.max(4, Math.min(window.innerHeight - 44, oy + (ev.clientY - sy)));
      panel.style.left = nx + "px";
      panel.style.top = ny + "px";
    });
    function end() { dragging = false; }
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }

  function createPanel(key, title, opts) {
    opts = opts || {};
    if (panels[key]) {
      panels[key].root.classList.remove("is-hidden");
      panels[key].root.classList.remove("is-min");
      panels[key].root.style.zIndex = String(++topZ);
      return panels[key];
    }
    var el = document.createElement("section");
    el.id = "br5-panel-" + key;
    el.className = "br5-panel" + (opts.wide ? " br5-wide" : "");
    el.style.zIndex = String(++topZ);
    el.innerHTML =
      '<header class="br5-head">' +
        '<div class="br5-title">' + esc(title) + '</div>' +
        '<div class="br5-ctrls">' +
          '<button type="button" class="br5-icon-btn br5-min" title="Minimize" aria-label="Minimize">&minus;</button>' +
          '<button type="button" class="br5-icon-btn br5-full" title="Full Screen" aria-label="Full Screen">&#x26F6;</button>' +
          '<button type="button" class="br5-icon-btn br5-close" title="Close" aria-label="Close">&times;</button>' +
        '</div>' +
      '</header>' +
      '<div class="br5-body"><div class="br5-note br5-loading">Loading…</div></div>';
    document.body.appendChild(el);
    var head = el.querySelector(".br5-head");
    var body = el.querySelector(".br5-body");
    makeDraggable(el, head);

    el.querySelector(".br5-min").addEventListener("click", function () {
      el.classList.remove("is-full");
      el.classList.toggle("is-min");
    });
    el.querySelector(".br5-full").addEventListener("click", function () {
      el.classList.remove("is-min");
      el.classList.toggle("is-full");
    });
    el.querySelector(".br5-close").addEventListener("click", function () {
      el.classList.add("is-hidden");
      el.classList.remove("is-full");
      stopTimer(key);
      if (typeof opts.onClose === "function") opts.onClose();
      var btn = document.querySelector('[data-layer-toggle="' + key + '"]');
      if (btn && btn.getAttribute("aria-pressed") === "true") {
        btn.click();
      }
    });
    el.addEventListener("mousedown", function () { el.style.zIndex = String(++topZ); });

    var obj = { root: el, body: body };
    panels[key] = obj;
    return obj;
  }

  function hidePanel(key) {
    if (panels[key]) {
      panels[key].root.classList.add("is-hidden");
      panels[key].root.classList.remove("is-full");
    }
  }

  /* =========================================================================
   * 1. NEBUCHADNEZZAR'S KINGDOMS (Prophecy Flagship + Age-Category Subsets)
   * ========================================================================= */
  function openProphecyKingdoms(key, title, stageIndices, defaultTab) {
    var p = createPanel(key, title, {
      wide: key === "bp-nebuchadnezzar-kingdoms",
      onClose: function () { stopTimer(key); clearEntities(key); }
    });
    return fetchJson("/bible-release5/data/prophecy-kingdoms.json").then(function (data) {
      var stages = stageIndices.map(function (idx) { return data.stages[idx]; }).filter(Boolean);
      var curIdx = 0;
      var pluckedYear = 476; // 476, 493, 534, 538
      var activeTab = defaultTab || "map";

      p.body.innerHTML =
        '<div class="br5-tabs">' +
          '<button type="button" class="br5-btn is-primary br5-tab" data-tab="map">Expanding Kingdoms Map</button>' +
          '<button type="button" class="br5-btn br5-tab" data-tab="chart">Daniel 2 / 7 / 8 / 11 Chart</button>' +
        '</div>' +
        '<div class="br5-pane-map">' +
          '<div class="br5-card">' +
            '<div class="br5-row" style="justify-content:space-between;margin-bottom:6px;">' +
              '<div class="br5-row">' +
                '<button type="button" class="br5-btn br5-prev">&larr; Prev</button>' +
                '<button type="button" class="br5-btn is-green br5-play">&#9654; Play Expansion</button>' +
                '<button type="button" class="br5-btn br5-next">Next &rarr;</button>' +
              '</div>' +
              '<span class="br5-badge is-amber br5-stage-counter"></span>' +
            '</div>' +
            '<input type="range" class="br5-slider br5-stage-slider" min="0" max="' + (stages.length - 1) + '" value="0" />' +
            '<div class="br5-row br5-stage-pills" style="margin-top:6px;"></div>' +
          '</div>' +
          '<div class="br5-card br5-plucked-box" style="display:none;border-color:rgba(244,63,94,0.45);">' +
            '<div style="font-weight:800;color:#fda4af;margin-bottom:5px;">3 Plucked-Up Arian Kingdoms (Daniel 7:8, 20, 24) — Watch Them Fall:</div>' +
            '<div class="br5-row br5-plucked-btns">' +
              '<button type="button" class="br5-btn is-primary" data-yr="476">AD 476 · All 10</button>' +
              '<button type="button" class="br5-btn" data-yr="493">AD 493 · Heruli Fall</button>' +
              '<button type="button" class="br5-btn" data-yr="534">AD 534 · Vandals Fall</button>' +
              '<button type="button" class="br5-btn" data-yr="538">AD 538 · Ostrogoths Fall</button>' +
            '</div>' +
          '</div>' +
          '<div class="br5-card br5-stage-info"></div>' +
          '<div class="br5-list br5-pins-list"></div>' +
        '</div>' +
        '<div class="br5-pane-chart" style="display:none;">' +
          '<div class="br5-note" style="margin-bottom:6px;">Historicist Prophetic Comparison — click any verse to open in the built-in offline KJV Bible Reader.</div>' +
          '<table class="br5-table"><thead><tr><th>Kingdom &amp; Dates</th><th>Daniel 2</th><th>Daniel 7</th><th>Daniel 8</th><th>KJV</th></tr></thead><tbody>' +
            data.symbolChart.map(function (r) {
              return '<tr>' +
                '<td><span class="br5-swatch" style="background:' + esc(r.color) + ';margin-right:5px;"></span><b>' + esc(r.kingdom) + '</b><div class="br5-note">' + esc(r.dates) + '</div></td>' +
                '<td>' + esc(r.dan2) + '</td>' +
                '<td>' + esc(r.dan7) + '</td>' +
                '<td>' + esc(r.dan8) + '</td>' +
                '<td><button type="button" class="br5-ref-btn br5-chart-ref" data-ref="' + esc(r.ref) + '">' + esc(r.ref) + '</button></td>' +
              '</tr>';
            }).join("") +
          '</tbody></table>' +
        '</div>' +
        '<div class="br5-note">' + esc(data.credit) + '</div>';

      var mapPane = p.body.querySelector(".br5-pane-map");
      var chartPane = p.body.querySelector(".br5-pane-chart");
      var slider = p.body.querySelector(".br5-stage-slider");
      var counter = p.body.querySelector(".br5-stage-counter");
      var pills = p.body.querySelector(".br5-stage-pills");
      var pluckedBox = p.body.querySelector(".br5-plucked-box");
      var stageInfo = p.body.querySelector(".br5-stage-info");
      var pinsList = p.body.querySelector(".br5-pins-list");
      var playBtn = p.body.querySelector(".br5-play");

      pills.innerHTML = stages.map(function (st, i) {
        return '<button type="button" class="br5-btn" data-si="' + i + '" style="font-size:11px;padding:3px 7px;">' +
          '<span class="br5-swatch" style="background:' + esc(st.color) + '"></span>' + esc(st.era.split(" (")[0]) +
        '</button>';
      }).join("");

      function renderStage(idx, doFly) {
        curIdx = Math.max(0, Math.min(stages.length - 1, idx));
        slider.value = String(curIdx);
        var st = stages[curIdx];
        counter.textContent = "Stage " + (curIdx + 1) + " / " + stages.length + " · " + st.dateLabel;

        pills.querySelectorAll("button").forEach(function (b) {
          b.classList.toggle("is-primary", Number(b.getAttribute("data-si")) === curIdx);
        });

        var isTenStage = st.id === "ten-divisions-plucked";
        pluckedBox.style.display = isTenStage ? "block" : "none";

        stageInfo.innerHTML =
          '<div class="br5-row" style="justify-content:space-between;">' +
            '<b style="font-size:14.5px;color:#f8fafc;">' + esc(st.title) + '</b>' +
            '<span class="br5-badge is-purple">' + esc(st.dateLabel) + '</span>' +
          '</div>' +
          '<div class="br5-row" style="margin:5px 0;">' +
            '<span class="br5-badge is-amber">' + esc(st.statue) + '</span>' +
            '<span class="br5-badge">' + esc(st.beast) + '</span>' +
          '</div>' +
          ((key === "bp-age-greece-diadochi" || key === "bp-age-rome-divided" || key === "bp-age-babylon-persia") && root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + st.title) : "") +
          '<div class="br5-note" style="color:#e2e8f0;margin:4px 0 8px;">' + esc(st.summary) + '</div>' +
          '<div class="br5-row">' +
            st.scripture.split(";").map(function (ref) {
              var r = ref.trim();
              return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">Read ' + esc(r) + ' (KJV)</button>';
            }).join("") +
          '</div>';

        clearEntities(key);
        (st.territories || []).forEach(function (t) {
          var copy = Object.assign({}, t);
          if (isTenStage && t.plucked && t.fallYear && pluckedYear >= t.fallYear) {
            copy.faded = true;
            copy.color = "#64748b";
            copy.alpha = 0.11;
            copy.shortName = "✕ " + t.shortName.replace(/^✕\s*/, "").split("\n")[0] + "\n(Plucked Up AD " + t.fallYear + ")";
          }
          drawTerritory(key, copy);
        });
        (st.pins || []).forEach(function (pin) {
          drawPin(key, pin, 12);
        });

        pinsList.innerHTML = (st.pins || []).map(function (pin, pi) {
          return '<div class="br5-item" data-pi="' + pi + '">' +
            '<div class="br5-row" style="justify-content:space-between;">' +
              '<span><span class="br5-swatch" style="background:' + esc(pin.color) + ';margin-right:6px;"></span><b>' + esc(maybeHebrew(pin.name)) + '</b></span>' +
              '<span class="br5-badge is-green">' + esc(pin.dateLabel) + '</span>' +
            '</div>' +
            ((key === "bp-age-greece-diadochi" || key === "bp-age-rome-divided" || key === "bp-roman-legions" || key === "bp-exodus-routes" || key === "bp-levitical-cities" || key === "bp-age-babylon-persia" || key === "bp-solomon-districts" || key === "bp-deportations") && root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + (pin.pictureName || pin.name)) : "") +
            '<div class="br5-note">' + esc(pin.desc) + '</div>' +
            (pin.scripture ? '<div class="br5-row">' +
              '<button type="button" class="br5-ref-btn" data-ref="' + esc(pin.scripture) + '">' + esc(pin.scripture) + '</button>' +
            '</div>' : '') +
          '</div>';
        }).join("");

        if (doFly && st.camera) {
          flyTo(st.camera.lat, st.camera.lon, st.camera.height, 1.15);
        }
      }

      p.body.addEventListener("click", function (ev) {
        var refBtn = ev.target.closest("[data-ref]");
        if (refBtn) {
          ev.stopPropagation();
          openVerse(refBtn.getAttribute("data-ref"));
          return;
        }
        var tabBtn = ev.target.closest(".br5-tab");
        if (tabBtn) {
          activeTab = tabBtn.getAttribute("data-tab");
          p.body.querySelectorAll(".br5-tab").forEach(function (b) {
            b.classList.toggle("is-primary", b.getAttribute("data-tab") === activeTab);
          });
          mapPane.style.display = activeTab === "map" ? "block" : "none";
          chartPane.style.display = activeTab === "chart" ? "block" : "none";
          return;
        }
        var pill = ev.target.closest("[data-si]");
        if (pill) {
          stopTimer(key);
          playBtn.innerHTML = "&#9654; Play Expansion";
          renderStage(Number(pill.getAttribute("data-si")), true);
          return;
        }
        var yrBtn = ev.target.closest("[data-yr]");
        if (yrBtn) {
          pluckedYear = Number(yrBtn.getAttribute("data-yr"));
          p.body.querySelectorAll("[data-yr]").forEach(function (b) {
            b.classList.toggle("is-primary", Number(b.getAttribute("data-yr")) === pluckedYear);
          });
          renderStage(curIdx, false);
          return;
        }
        var item = ev.target.closest(".br5-item[data-pi]");
        if (item) {
          var pin = stages[curIdx].pins[Number(item.getAttribute("data-pi"))];
          if (pin) flyTo(pin.lat, pin.lon, 1100000, 1.0);
        }
      });

      slider.addEventListener("input", function () {
        stopTimer(key);
        playBtn.innerHTML = "&#9654; Play Expansion";
        renderStage(Number(slider.value), true);
      });
      p.body.querySelector(".br5-prev").addEventListener("click", function () {
        stopTimer(key);
        playBtn.innerHTML = "&#9654; Play Expansion";
        renderStage(curIdx - 1, true);
      });
      p.body.querySelector(".br5-next").addEventListener("click", function () {
        stopTimer(key);
        playBtn.innerHTML = "&#9654; Play Expansion";
        renderStage(curIdx + 1, true);
      });
      playBtn.addEventListener("click", function () {
        if (timers[key]) {
          stopTimer(key);
          playBtn.innerHTML = "&#9654; Play Expansion";
          return;
        }
        playBtn.innerHTML = "&#10074;&#10074; Pause";
        timers[key] = setInterval(function () {
          var next = (curIdx + 1) % stages.length;
          renderStage(next, true);
        }, 3200);
      });

      renderStage(0, true);
      return { count: stages.length };
    });
  }

  /* =========================================================================
   * 2. REVELATION: 7 CHURCHES BY PROPHETIC ERA (bp-rev-seven-eras)
   * ========================================================================= */
  function buildCityHistory(c) {
    if (!c || !c.cityHistory || !c.cityHistory.length) return "";
    var visuals = c.cityVisuals || [];
    return '<section class="brp-city-history">' +
      '<div class="brp-city-title">Scripture vs. 1st-Century City History</div>' +
      '<div class="brp-city-pairs">' +
        '<div class="brp-city-head">Scripture (KJV)</div><div class="brp-city-head">History &amp; Archaeology</div>' +
        c.cityHistory.map(function (h) {
          return '<div class="brp-city-verse"><button type="button" class="br5-ref-btn" data-ref="' + esc(h.ref) + '">' + esc(h.ref) + '</button>' +
            '<div>“' + esc(h.quote) + '”</div></div>' +
            '<div class="brp-city-fact"><b>' + esc(h.title) + '</b><div>' + esc(h.history) + '</div></div>';
        }).join("") +
      '</div>' +
      prophecyGallery(visuals, "brp-history brp-city-gallery") +
      (visuals.some(function (v) { return v.credit; }) ? '<details class="brp-city-credits"><summary>Image credits</summary>' + visuals.filter(function (v) { return v.credit; }).map(function (v) {
        return '<div>' + esc(v.caption) + ': ' + esc(v.credit) + '</div>';
      }).join("") + '</details>' : '') +
    '</section>';
  }

  function openRevSevenEras() {
    var key = "bp-rev-seven-eras";
    var p = createPanel(key, "Seven Churches: Historical Cities & Church Ages", {
      wide: true,
      onClose: function () { clearEntities(key); }
    });
    p.root.classList.add("gca-panel");
    return fetchJson("/bible-release5/data/prophecy-kingdoms.json?v=bh20261227n-338").then(function (data) {
      var list = data.sevenChurchesEras || [];
      var ages = data.churchAges;
      var G = root.GsaChurchAges;
      var view = "first";
      var markers = [];
      clearEntities(key);
      var Cesium = root.Cesium;
      if (Cesium) {
        var lineFlat = [];
        list.forEach(function (c) {
          lineFlat.push(c.lon, c.lat);
          var col = Cesium.Color.fromCssColorString(c.color);
          var ent = addEntity(key, {
            name: c.name + " · " + c.era + " (" + c.dates + ")",
            position: Cesium.Cartesian3.fromDegrees(c.lon, c.lat, 80),
            ellipse: {
              semiMajorAxis: (c.radiusKm || 50) * 1000,
              semiMinorAxis: (c.radiusKm || 50) * 1000,
              material: col.withAlpha(0.26),
              outline: true,
              outlineColor: col.withAlpha(0.95),
              outlineWidth: 2.2
            },
            point: { pixelSize: 10, color: col, outlineColor: Cesium.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
            label: {
              text: c.name + "\n" + c.dates,
              font: "700 11px system-ui, sans-serif",
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 3,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              pixelOffset: new Cesium.Cartesian2(0, -18),
              disableDepthTestDistance: Number.POSITIVE_INFINITY
            }
          });
          markers.push({ ent: ent, c: c });
        });
        addEntity(key, {
          polyline: {
            positions: Cesium.Cartesian3.fromDegreesArray(lineFlat),
            width: 2.5,
            clampToGround: true,
            material: Cesium.Color.fromCssColorString("#c084fc").withAlpha(0.85)
          }
        });
      }

      function render() {
        var html = '<div class="gca-root">' + G.switcher(view);
        if (view === "first") {
          html += '<div class="br5-note" style="margin-bottom:10px;">The seven churches of Asia Minor in the first century (Revelation 1–3). Click any church to fly to it or open its KJV letter.</div>' +
            G.pattern(ages) +
            '<div class="br5-list brp-churches">' +
            list.map(function (c, i) {
              var a = G.find(ages, c.name);
              return '<div class="br5-item" data-ci="' + i + '">' +
                '<div class="br5-row" style="justify-content:space-between;">' +
                  '<span><span class="br5-swatch" style="background:' + esc(c.color) + ';margin-right:6px;"></span><b>' + esc(c.name) + '</b>' + (a ? ' — ' + esc(a.focus) : ' — ' + esc(c.era)) + '</span>' +
                  '<span class="br5-badge is-purple">' + esc(a ? c.ref : c.dates) + '</span>' +
                '</div>' +
                '<div class="br5-note">Meaning: <i>' + esc(c.meaning) + '</i>' + (a ? '' : ' · ' + esc(c.summary)) + '</div>' +
                G.assessment(a) +
                buildHistoricalVisuals(c) +
                (c.detail ? '<div class="br5-note br5-seven-detail">' + esc(c.detail) + '</div>' : '') +
                buildCityHistory(c) +
                '<div><button type="button" class="br5-ref-btn" data-ref="' + esc(c.ref) + '">Read ' + esc(c.ref) + ' (KJV)</button></div>' +
              '</div>';
            }).join("") + '</div>';
        } else {
          html += G.decline(ages);
          if (view === "historicist") {
            html += '<p>' + esc(ages.intro) + '</p><div class="gca-list">' +
              ages.ages.map(function (a, i) {
                return '<div data-gca-church="' + esc(a.id) + '">' + G.age(a, i) + '</div>';
              }).join("") + '</div>';
          } else {
            html += '<div class="gca-list">' + list.map(function (c) {
              var a = G.find(ages, c.name);
              return a ? G.pair(c, a, ages.ages.indexOf(a)) : '';
            }).join("") + '</div>';
          }
        }
        html += '</div>';
        var scroll = p.body.scrollTop;
        p.body.innerHTML = html;
        p.body.scrollTop = scroll;
        markers.forEach(function (m) {
          if (!m.ent) return;
          var a = G.find(ages, m.c.name);
          var historical = view === "first" && a;
          m.ent.name = historical ? m.c.name + " · 1st-Century Church" : m.c.name + " · " + m.c.era + " (" + m.c.dates + ")";
          if (m.ent.label) m.ent.label.text = m.c.name + "\n" + (historical ? "1st Century" : m.c.dates);
        });
        unifiedRequestRender();
      }

      if (p.churchClick) p.body.removeEventListener("click", p.churchClick);
      p.churchClick = function (ev) {
        var vb = ev.target.closest("[data-gca-view]");
        if (vb) {
          ev.stopPropagation();
          view = vb.getAttribute("data-gca-view");
          render();
          p.body.scrollTop = 0;
          G.restoreFocus(p.body, view);
          return;
        }
        var jb = ev.target.closest("[data-gca-jump]");
        if (jb) { ev.stopPropagation(); G.jump(p.body, jb.getAttribute("data-gca-jump")); return; }
        var rb = ev.target.closest("[data-ref]");
        if (rb) { ev.stopPropagation(); openVerse(rb.getAttribute("data-ref")); return; }
        if (ev.target.closest(".brp-city-credits, .gca-credits")) { ev.stopPropagation(); return; }
        var it = ev.target.closest("[data-ci]");
        if (it) {
          var c = list[Number(it.getAttribute("data-ci"))];
          if (c) flyTo(c.lat, c.lon, 320000, 1.0);
        }
      };
      p.body.addEventListener("click", p.churchClick);

      render();
      flyTo(38.35, 27.90, 920000, 1.15);
      return { count: list.length };
    });
  }

  /* =========================================================================
   * 3. COMPETING EXODUS ROUTES & MOUNT SINAI LOCATIONS (bp-exodus-routes)
   * ========================================================================= */
  function openExodusRoutes() {
    var key = "bp-exodus-routes";
    var p = createPanel(key, "Proposed Exodus Routes & Mount Sinai Locations (c. 1446 BC)", {
      wide: true,
      onClose: function () { clearEntities(key); }
    });
    return fetchJson("/bible-release5/data/exodus-routes.json").then(function (data) {
      var enabled = {};
      data.routes.forEach(function (r) { enabled[r.id] = true; });
      var showPostSinai = true;
      var showSinaiPins = true;
      var showRedSeaPins = true;

      p.body.innerHTML =
        '<div class="br5-card">' +
          '<div style="font-weight:800;margin-bottom:6px;color:#fcd34d;">Toggle Competing Exodus Routes (c. 1446 BC):</div>' +
          '<div class="br5-row br5-ex-toggles">' +
            data.routes.map(function (r) {
              return '<button type="button" class="br5-btn is-primary" data-rid="' + esc(r.id) + '">' +
                '<span class="br5-swatch" style="background:' + esc(r.color) + '"></span>' + esc(r.shortName) +
              '</button>';
            }).join("") +
            '<button type="button" class="br5-btn is-green" data-extra="postSinai">Post-Sinai → Kadesh &amp; Moab</button>' +
            '<button type="button" class="br5-btn is-primary" data-extra="sinai">Mount Sinai Candidates (7)</button>' +
            '<button type="button" class="br5-btn is-primary" data-extra="redsea">Red Sea Candidates (4)</button>' +
          '</div>' +
        '</div>' +
        '<div class="br5-card">' +
          '<div style="font-weight:800;margin-bottom:5px;color:#7dd3fc;">Day-by-Day Travel Timeline Strip (Exod 12:6 → Num 33:3 → Exod 16:1 → Exod 19:1):</div>' +
          '<div class="br5-strip">' +
            data.dayByDayStrip.map(function (d, i) {
              return '<div class="br5-strip-card" data-di="' + i + '">' +
                '<div class="br5-badge is-amber" style="margin-bottom:4px;">' + esc(d.day) + '</div>' +
                '<div style="font-weight:700;font-size:12px;color:#f8fafc;">' + esc(d.event) + '</div>' +
                '<div class="br5-note" style="margin:3px 0 5px;">' + esc(d.dateLabel) + '</div>' +
                (root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + ('Day ' + d.day + ' — ' + (d.event.length > 70 ? d.event.slice(0, 69) + '…' : d.event))) : "") +
                '<button type="button" class="br5-ref-btn" data-ref="' + esc(d.ref) + '">' + esc(d.ref) + '</button>' +
              '</div>';
            }).join("") +
          '</div>' +
        '</div>' +
        '<div class="br5-list br5-ex-candidates"></div>' +
        '<div class="br5-note">' + esc(data.credit) + '</div>';

      var candList = p.body.querySelector(".br5-ex-candidates");

      function redraw() {
        clearEntities(key);
        var Cesium = root.Cesium;
        if (Cesium) {
          data.routes.forEach(function (r) {
            if (!enabled[r.id]) return;
            var flat = [];
            r.points.forEach(function (pt) { flat.push(pt[0], pt[1]); });
            addEntity(key, {
              name: r.name + " (" + r.dateLabel + ")",
              polyline: {
                positions: Cesium.Cartesian3.fromDegreesArray(flat),
                width: 4,
                clampToGround: true,
                material: new Cesium.PolylineArrowMaterialProperty(Cesium.Color.fromCssColorString(r.color))
              },
              description: "<b>" + esc(r.name) + "</b> (" + esc(r.dateLabel) + ")<br/>" + (root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + (r.name)) : "") + "Scripture: " + esc(r.scripture) + "<br/>" + esc(r.summary)
            });
          });
          if (showPostSinai && data.postSinaiRoute) {
            var ps = data.postSinaiRoute;
            var pflat = [];
            ps.points.forEach(function (pt) { pflat.push(pt[0], pt[1]); });
            addEntity(key, {
              name: ps.name + " (" + ps.dateLabel + ")",
              description: "<b>" + esc(ps.name) + "</b><br/>" + (root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + (ps.name)) : ""),
              polyline: {
                positions: Cesium.Cartesian3.fromDegreesArray(pflat),
                width: 3.5,
                clampToGround: true,
                material: new Cesium.PolylineDashMaterialProperty({ color: Cesium.Color.fromCssColorString(ps.color), dashLength: 16 })
              }
            });
          }
          if (showSinaiPins) {
            data.sinaiCandidates.forEach(function (c) {
              drawPin(key, { name: "[DISPUTED] " + c.name, pictureName: c.name, lat: c.lat, lon: c.lon, dateLabel: c.dateLabel, color: "#f59e0b", ref: c.ref, reason: c.reason }, 11);
            });
          }
          if (showRedSeaPins) {
            data.redSeaCandidates.forEach(function (c) {
              drawPin(key, { name: "[DISPUTED] Red Sea: " + c.name, pictureName: c.name, lat: c.lat, lon: c.lon, dateLabel: c.dateLabel, color: "#38bdf8", ref: c.ref, reason: c.reason }, 10);
            });
          }
        }

        var cards = [];
        data.sinaiCandidates.forEach(function (c) {
          cards.push({ kind: "Mount Sinai Candidate", badge: "DISPUTED", color: "#f59e0b", item: c });
        });
        data.redSeaCandidates.forEach(function (c) {
          cards.push({ kind: "Red Sea Crossing Candidate", badge: "DISPUTED", color: "#38bdf8", item: c });
        });
        candList.innerHTML = cards.map(function (x, i) {
          return '<div class="br5-item" data-exi="' + i + '">' +
            '<div class="br5-row" style="justify-content:space-between;">' +
              '<span><span class="br5-swatch" style="background:' + esc(x.color) + ';margin-right:6px;"></span><b>' + esc(x.item.name) + '</b></span>' +
              '<span class="br5-row"><span class="br5-badge is-red">' + esc(x.badge) + '</span><span class="br5-badge is-amber">' + esc(x.item.dateLabel) + '</span></span>' +
            '</div>' +
            (root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + (x.item.name)) : "") +
            '<div class="br5-note">' + esc(x.kind) + ': ' + esc(x.item.reason) + '</div>' +
            '<div><button type="button" class="br5-ref-btn" data-ref="' + esc(x.item.ref) + '">Read ' + esc(x.item.ref) + ' (KJV)</button></div>' +
          '</div>';
        }).join("");

        candList._cards = cards;
      }

      p.body.addEventListener("click", function (ev) {
        var rb = ev.target.closest("[data-ref]");
        if (rb) { ev.stopPropagation(); openVerse(rb.getAttribute("data-ref")); return; }
        var rid = ev.target.closest("[data-rid]");
        if (rid) {
          var id = rid.getAttribute("data-rid");
          enabled[id] = !enabled[id];
          rid.classList.toggle("is-primary", enabled[id]);
          redraw();
          return;
        }
        var ex = ev.target.closest("[data-extra]");
        if (ex) {
          var which = ex.getAttribute("data-extra");
          if (which === "postSinai") { showPostSinai = !showPostSinai; ex.classList.toggle("is-green", showPostSinai); }
          if (which === "sinai") { showSinaiPins = !showSinaiPins; ex.classList.toggle("is-primary", showSinaiPins); }
          if (which === "redsea") { showRedSeaPins = !showRedSeaPins; ex.classList.toggle("is-primary", showRedSeaPins); }
          redraw();
          return;
        }
        var dc = ev.target.closest("[data-di]");
        if (dc) {
          var d = data.dayByDayStrip[Number(dc.getAttribute("data-di"))];
          if (d) flyTo(d.lat, d.lon, 450000, 1.0);
          return;
        }
        var exi = ev.target.closest("[data-exi]");
        if (exi && candList._cards) {
          var item = candList._cards[Number(exi.getAttribute("data-exi"))].item;
          if (item) flyTo(item.lat, item.lon, 320000, 1.0);
        }
      });

      redraw();
      flyTo(29.85, 33.70, 1150000, 1.15);
      return { count: data.routes.length + data.sinaiCandidates.length + data.redSeaCandidates.length };
    });
  }

  /* =========================================================================
   * 4. ANIMATED BIBLICAL BATTLES & MILITARY CAMPAIGNS (bp-battles-animated)
   * ========================================================================= */
  function openBattlesAnimated() {
    var key = "bp-battles-animated";
    var p = createPanel(key, "Biblical Battles & Animated Military Campaigns (31 Battles)", {
      wide: true,
      onClose: function () { stopTimer(key); clearEntities(key); }
    });
    return fetchJson("/bible-release5/data/battles-campaigns.json").then(function (data) {
      var battles = data.battles || [];
      var campaigns = data.campaigns || [];
      var activeTab = "campaigns";
      var activeEra = "All";
      var campIdx = 0;
      var stepIdx = 0;

      var eras = ["All", "Exodus & Conquest", "Judges", "Saul & David", "Divided Kingdom", "Empires & Roman Era"];

      p.body.innerHTML =
        '<div class="br5-tabs">' +
          '<button type="button" class="br5-btn is-primary br5-btab" data-btab="campaigns">Animated Campaigns (5)</button>' +
          '<button type="button" class="br5-btn br5-btab" data-btab="all">All 31 Dated Battles</button>' +
        '</div>' +
        '<div class="br5-pane-camp">' +
          '<div class="br5-row br5-camp-sel" style="margin-bottom:8px;">' +
            campaigns.map(function (c, i) {
              return '<button type="button" class="br5-btn' + (i === 0 ? ' is-primary' : '') + '" data-ci="' + i + '">' + esc(c.name.split(" (")[0]) + '</button>';
            }).join("") +
          '</div>' +
          '<div class="br5-card br5-camp-ctrl">' +
            '<div class="br5-row" style="justify-content:space-between;margin-bottom:6px;">' +
              '<div class="br5-row">' +
                '<button type="button" class="br5-btn br5-cprev">&larr; Step</button>' +
                '<button type="button" class="br5-btn is-green br5-cplay">&#9654; Play Campaign</button>' +
                '<button type="button" class="br5-btn br5-cnext">Step &rarr;</button>' +
              '</div>' +
              '<span class="br5-badge is-red br5-cstatus"></span>' +
            '</div>' +
            '<div class="br5-camp-detail"></div>' +
          '</div>' +
          '<div class="br5-list br5-camp-steps" style="margin-top:8px;"></div>' +
        '</div>' +
        '<div class="br5-pane-all" style="display:none;">' +
          '<div class="br5-row br5-era-pills" style="margin-bottom:8px;">' +
            eras.map(function (e) {
              return '<button type="button" class="br5-btn' + (e === "All" ? ' is-primary' : '') + '" data-era="' + esc(e) + '">' + esc(e) + '</button>';
            }).join("") +
          '</div>' +
          '<div class="br5-list br5-battles-list" style="max-height:330px;"></div>' +
        '</div>' +
        '<div class="br5-note">' + esc(data.credit) + '</div>';

      var campPane = p.body.querySelector(".br5-pane-camp");
      var allPane = p.body.querySelector(".br5-pane-all");
      var cStatus = p.body.querySelector(".br5-cstatus");
      var cDetail = p.body.querySelector(".br5-camp-detail");
      var cSteps = p.body.querySelector(".br5-camp-steps");
      var cPlay = p.body.querySelector(".br5-cplay");
      var bList = p.body.querySelector(".br5-battles-list");

      function renderCampaign(ci, si, doFly) {
        campIdx = ci;
        var camp = campaigns[campIdx];
        stepIdx = Math.max(0, Math.min(camp.steps.length - 1, si));
        var st = camp.steps[stepIdx];

        p.body.querySelectorAll(".br5-camp-sel button").forEach(function (b) {
          b.classList.toggle("is-primary", Number(b.getAttribute("data-ci")) === campIdx);
        });
        cStatus.textContent = "Step " + (stepIdx + 1) + " / " + camp.steps.length + " · " + camp.dateLabel;
        cDetail.innerHTML =
          '<div style="font-weight:800;font-size:14px;color:#f8fafc;">' + esc(camp.name) + ' (' + esc(camp.dateLabel) + ')</div>' +
          (root.GsaBibleStudyPic ? (root.GsaBibleStudyPic.html("bp-battles-animated|campaign|" + camp.name, false) || root.GsaBibleStudyPic.html("bp-battles-animated|" + camp.name, false)) : "") +
          '<div class="br5-row" style="margin:5px 0;">' +
            '<span class="br5-badge ' + (st.type === "retreat" ? 'is-purple' : 'is-red') + '">' + (st.type === "retreat" ? "RETREAT VECTOR" : "ATTACK VECTOR") + '</span>' +
            '<b style="color:#fcd34d;">' + esc(st.label) + '</b>' +
          '</div>' +
          '<div class="br5-note" style="color:#e2e8f0;margin-bottom:6px;">' + esc(st.note) + '</div>' +
          '<button type="button" class="br5-ref-btn" data-ref="' + esc(st.ref) + '">Read ' + esc(st.ref) + ' (KJV)</button>';

        cSteps.innerHTML = camp.steps.map(function (s, idx) {
          return '<div class="br5-item' + (idx === stepIdx ? ' is-selected' : '') + '" data-st="' + idx + '">' +
            '<div class="br5-row" style="justify-content:space-between;">' +
              '<span><span class="br5-swatch" style="background:' + esc(s.color) + ';margin-right:6px;"></span><b>' + esc(s.label) + '</b></span>' +
              '<span class="br5-badge ' + (s.type === "retreat" ? 'is-purple' : 'is-amber') + '">' + esc(s.type.toUpperCase()) + '</span>' +
            '</div>' +
            '<div class="br5-note">' + esc(s.note) + '</div>' +
          '</div>';
        }).join("");

        clearEntities(key);
        var Cesium = root.Cesium;
        if (Cesium) {
          // Plot all campaign arrows up to current step (current step brightest & widest)
          for (var i = 0; i <= stepIdx; i++) {
            var s = camp.steps[i];
            var isCur = i === stepIdx;
            var col = Cesium.Color.fromCssColorString(s.color);
            addEntity(key, {
              name: s.label,
              polyline: {
                positions: Cesium.Cartesian3.fromDegreesArray([s.from[0], s.from[1], s.to[0], s.to[1]]),
                width: isCur ? 10 : 5,
                clampToGround: true,
                material: new Cesium.PolylineArrowMaterialProperty(isCur ? col : col.withAlpha(0.55))
              }
            });
            drawPin(key, { pictureCampaign: camp.name, name: s.label.replace(/^Step \d+:\s*/, ""), lat: s.to[1], lon: s.to[0], dateLabel: camp.dateLabel, color: s.color, ref: s.ref, desc: s.note }, isCur ? 13 : 9);
          }
        }
        if (doFly && camp.camera) {
          flyTo(camp.camera.lat, camp.camera.lon, camp.camera.height, 1.0);
        }
      }

      function renderAllBattles(doFly) {
        clearEntities(key);
        var filtered = battles.filter(function (b) { return activeEra === "All" || b.era === activeEra; });
        filtered.forEach(function (b) {
          drawPin(key, { name: b.name, lat: b.lat, lon: b.lon, dateLabel: b.dateLabel, color: b.color, ref: b.ref, desc: b.summary }, 11);
        });
        bList.innerHTML = filtered.map(function (b, idx) {
          return '<div class="br5-item" data-bi="' + idx + '">' +
            '<div class="br5-row" style="justify-content:space-between;">' +
              '<span><span class="br5-swatch" style="background:' + esc(b.color) + ';margin-right:6px;"></span><b>' + esc(b.name) + '</b></span>' +
              '<span class="br5-badge is-red">' + esc(b.dateLabel) + '</span>' +
            '</div>' +
            (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html("bp-battles-animated|" + b.name, true) : "") +
            '<div class="br5-note">' + esc(b.era) + ' · ' + esc(b.summary) + '</div>' +
            '<div><button type="button" class="br5-ref-btn" data-ref="' + esc(b.ref) + '">Read ' + esc(b.ref) + ' (KJV)</button></div>' +
          '</div>';
        }).join("");
        bList._filtered = filtered;
        if (doFly) flyTo(32.10, 35.35, 580000, 1.0);
      }

      p.body.addEventListener("click", function (ev) {
        var rb = ev.target.closest("[data-ref]");
        if (rb) { ev.stopPropagation(); openVerse(rb.getAttribute("data-ref")); return; }
        var tb = ev.target.closest(".br5-btab");
        if (tb) {
          stopTimer(key);
          cPlay.innerHTML = "&#9654; Play Campaign";
          activeTab = tb.getAttribute("data-btab");
          p.body.querySelectorAll(".br5-btab").forEach(function (b) {
            b.classList.toggle("is-primary", b.getAttribute("data-btab") === activeTab);
          });
          campPane.style.display = activeTab === "campaigns" ? "block" : "none";
          allPane.style.display = activeTab === "all" ? "block" : "none";
          if (activeTab === "campaigns") renderCampaign(campIdx, stepIdx, true);
          else renderAllBattles(true);
          return;
        }
        var ciBtn = ev.target.closest("[data-ci]");
        if (ciBtn) {
          stopTimer(key);
          cPlay.innerHTML = "&#9654; Play Campaign";
          renderCampaign(Number(ciBtn.getAttribute("data-ci")), 0, true);
          return;
        }
        var stBtn = ev.target.closest("[data-st]");
        if (stBtn) {
          stopTimer(key);
          cPlay.innerHTML = "&#9654; Play Campaign";
          renderCampaign(campIdx, Number(stBtn.getAttribute("data-st")), false);
          return;
        }
        var eraBtn = ev.target.closest("[data-era]");
        if (eraBtn) {
          activeEra = eraBtn.getAttribute("data-era");
          p.body.querySelectorAll("[data-era]").forEach(function (b) {
            b.classList.toggle("is-primary", b.getAttribute("data-era") === activeEra);
          });
          renderAllBattles(false);
          return;
        }
        var bi = ev.target.closest("[data-bi]");
        if (bi && bList._filtered) {
          var b = bList._filtered[Number(bi.getAttribute("data-bi"))];
          if (b) flyTo(b.lat, b.lon, 210000, 0.9);
        }
      });

      p.body.querySelector(".br5-cprev").addEventListener("click", function () {
        stopTimer(key); cPlay.innerHTML = "&#9654; Play Campaign";
        renderCampaign(campIdx, stepIdx - 1, false);
      });
      p.body.querySelector(".br5-cnext").addEventListener("click", function () {
        stopTimer(key); cPlay.innerHTML = "&#9654; Play Campaign";
        renderCampaign(campIdx, stepIdx + 1, false);
      });
      cPlay.addEventListener("click", function () {
        if (timers[key]) {
          stopTimer(key);
          cPlay.innerHTML = "&#9654; Play Campaign";
          return;
        }
        cPlay.innerHTML = "&#10074;&#10074; Pause";
        timers[key] = setInterval(function () {
          var camp = campaigns[campIdx];
          var next = (stepIdx + 1) % camp.steps.length;
          renderCampaign(campIdx, next, false);
        }, 2100);
      });

      renderCampaign(0, 0, true);
      return { count: battles.length };
    });
  }

  /* =========================================================================
   * 5. BONUS ATLAS LAYERS (Solomon Districts, 48 Levitical, Deportations, Legions)
   * ========================================================================= */
  function openSolomonDistricts() {
    var key = "bp-solomon-districts";
    var p = createPanel(key, "Solomon's 12 Districts & 6 Fortified Cities (c. 970–930 BC)", {
      onClose: function () { clearEntities(key); }
    });
    return fetchJson("/bible-release5/data/bonus-atlas.json").then(function (data) {
      clearEntities(key);
      data.solomonDistricts.forEach(function (d) { drawTerritory(key, d, 0.34); });
      data.fortifiedCities.forEach(function (c) {
        drawPin(key, { name: c.name, lat: c.lat, lon: c.lon, dateLabel: c.dateLabel, color: "#facc15", ref: c.ref, desc: c.desc }, 12);
      });
      p.body.innerHTML =
        '<div class="br5-note">12 colored administrative supply districts (1 Kings 4:7–19) and 6 fortified chariot cities (1 Kings 9:15–19).</div>' +
        '<div class="br5-list" style="max-height:330px;">' +
          data.fortifiedCities.map(function (c, i) {
            return '<div class="br5-item" data-fc="' + i + '">' +
              '<div class="br5-row" style="justify-content:space-between;"><b>' + esc(c.name) + '</b><span class="br5-badge is-amber">' + esc(c.dateLabel) + '</span></div>' +
              (root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + c.name) : "") +
              '<div class="br5-note">' + esc(c.desc) + '</div>' +
              '<div><button type="button" class="br5-ref-btn" data-ref="' + esc(c.ref) + '">' + esc(c.ref) + '</button></div>' +
            '</div>';
          }).join("") +
          data.solomonDistricts.map(function (d, i) {
            return '<div class="br5-item" data-sd="' + i + '">' +
              '<div class="br5-row" style="justify-content:space-between;"><span><span class="br5-swatch" style="background:' + esc(d.color) + ';margin-right:6px;"></span><b>' + esc(d.name) + '</b></span>' +
              '<button type="button" class="br5-ref-btn" data-ref="' + esc(d.ref) + '">' + esc(d.ref) + '</button></div>' +
              (root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + d.name) : "") +
            '</div>';
          }).join("") +
        '</div>';

      p.body.addEventListener("click", function (ev) {
        var rb = ev.target.closest("[data-ref]");
        if (rb) { ev.stopPropagation(); openVerse(rb.getAttribute("data-ref")); return; }
        var fc = ev.target.closest("[data-fc]");
        if (fc) { var c = data.fortifiedCities[Number(fc.getAttribute("data-fc"))]; if (c) flyTo(c.lat, c.lon, 200000, 0.9); return; }
        var sd = ev.target.closest("[data-sd]");
        if (sd) { var d = data.solomonDistricts[Number(sd.getAttribute("data-sd"))]; if (d) flyTo(d.center[0], d.center[1], 260000, 0.9); }
      });

      flyTo(32.25, 35.40, 460000, 1.1);
      return { count: data.solomonDistricts.length + data.fortifiedCities.length };
    });
  }

  function openLeviticalCities() {
    var key = "bp-levitical-cities";
    var p = createPanel(key, "48 Levitical Cities & 6 Cities of Refuge (Joshua 21 · c. 1400 BC)", {
      onClose: function () { clearEntities(key); }
    });
    return fetchJson("/bible-release5/data/bonus-atlas.json").then(function (data) {
      var cities = data.leviticalCities || [];
      var clanFilter = "All";
      function clanColor(clan) {
        if (clan.indexOf("Kohath") === 0) return "#f59e0b";
        if (clan === "Gershon") return "#38bdf8";
        return "#10b981";
      }

      p.body.innerHTML =
        '<div class="br5-row br5-lev-filters">' +
          '<button type="button" class="br5-btn is-primary" data-cl="All">All 48 Cities</button>' +
          '<button type="button" class="br5-btn" data-cl="Refuge">6 Cities of Refuge</button>' +
          '<button type="button" class="br5-btn" data-cl="Kohath">Kohath (23)</button>' +
          '<button type="button" class="br5-btn" data-cl="Gershon">Gershon (13)</button>' +
          '<button type="button" class="br5-btn" data-cl="Merari">Merari (12)</button>' +
        '</div>' +
        '<div class="br5-list br5-lev-list" style="max-height:330px;"></div>';

      var listEl = p.body.querySelector(".br5-lev-list");

      function render() {
        clearEntities(key);
        var Cesium = root.Cesium;
        var filtered = cities.filter(function (c) {
          if (clanFilter === "All") return true;
          if (clanFilter === "Refuge") return !!c.refuge;
          return c.clan.indexOf(clanFilter) === 0;
        });
        filtered.forEach(function (c) {
          var col = clanColor(c.clan);
          drawPin(key, {
            name: (c.refuge ? "★ REFUGE: " : "") + c.name, pictureName: c.name,
            lat: c.lat, lon: c.lon, dateLabel: c.dateLabel,
            color: c.refuge ? "#f43f5e" : col,
            ref: c.ref, desc: c.clan + " · Tribe of " + c.tribe
          }, c.refuge ? 13 : 9);
          if (c.refuge && Cesium) {
            addEntity(key, {
              position: Cesium.Cartesian3.fromDegrees(c.lon, c.lat, 50),
              ellipse: {
                semiMajorAxis: 14000, semiMinorAxis: 14000,
                material: Cesium.Color.fromCssColorString("#f43f5e").withAlpha(0.22),
                outline: true, outlineColor: Cesium.Color.fromCssColorString("#fda4af"), outlineWidth: 2
              }
            });
          }
        });
        listEl.innerHTML = filtered.map(function (c, i) {
          return '<div class="br5-item" data-li="' + i + '">' +
            '<div class="br5-row" style="justify-content:space-between;">' +
              '<span><span class="br5-swatch" style="background:' + esc(c.refuge ? "#f43f5e" : clanColor(c.clan)) + ';margin-right:6px;"></span><b>' + esc(maybeHebrew(c.name)) + '</b></span>' +
              '<span class="br5-row">' + (c.refuge ? '<span class="br5-badge is-red">CITY OF REFUGE</span>' : '') + '<span class="br5-badge">' + esc(c.clan) + '</span></span>' +
            '</div>' +
            (root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + (c.name)) : "") + '<div class="br5-row" style="justify-content:space-between;"><span class="br5-note">Tribe of ' + esc(c.tribe) + ' · ' + esc(c.dateLabel) + '</span>' +
            '<button type="button" class="br5-ref-btn" data-ref="' + esc(c.ref) + '">' + esc(c.ref) + '</button></div>' +
          '</div>';
        }).join("");
        listEl._filtered = filtered;
      }

      p.body.addEventListener("click", function (ev) {
        var rb = ev.target.closest("[data-ref]");
        if (rb) { ev.stopPropagation(); openVerse(rb.getAttribute("data-ref")); return; }
        var cl = ev.target.closest("[data-cl]");
        if (cl) {
          clanFilter = cl.getAttribute("data-cl");
          p.body.querySelectorAll("[data-cl]").forEach(function (b) { b.classList.toggle("is-primary", b.getAttribute("data-cl") === clanFilter); });
          render();
          return;
        }
        var li = ev.target.closest("[data-li]");
        if (li && listEl._filtered) {
          var c = listEl._filtered[Number(li.getAttribute("data-li"))];
          if (c) flyTo(c.lat, c.lon, 180000, 0.9);
        }
      });

      render();
      flyTo(32.15, 35.35, 480000, 1.1);
      return { count: cities.length };
    });
  }

  function openDeportations() {
    var key = "bp-deportations";
    var p = createPanel(key, "Assyrian vs. Babylonian Deportations (734–586 BC)", {
      onClose: function () { clearEntities(key); }
    });
    return fetchJson("/bible-release5/data/bonus-atlas.json").then(function (data) {
      var mode = "Both";
      p.body.innerHTML =
        '<div class="br5-row">' +
          '<button type="button" class="br5-btn is-primary" data-dm="Both">Side-by-Side (Both)</button>' +
          '<button type="button" class="br5-btn" data-dm="Assyria">Assyrian (734–722 BC)</button>' +
          '<button type="button" class="br5-btn" data-dm="Babylon">Babylonian (605–586 BC)</button>' +
        '</div>' +
        '<div class="br5-list br5-dep-list" style="max-height:300px;"></div>';

      var listEl = p.body.querySelector(".br5-dep-list");
      function render() {
        clearEntities(key);
        var Cesium = root.Cesium;
        var filtered = data.deportations.filter(function (d) { return mode === "Both" || d.empire === mode; });
        filtered.forEach(function (d) {
          if (Cesium) {
            var flat = [];
            d.points.forEach(function (pt) { flat.push(pt[0], pt[1]); });
            addEntity(key, {
              name: d.name,
              description: "<b>" + esc(d.name) + "</b><br/>" + (root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + d.name) : "") + esc(d.summary),
              polyline: {
                positions: Cesium.Cartesian3.fromDegreesArray(flat),
                width: 6,
                clampToGround: true,
                material: new Cesium.PolylineArrowMaterialProperty(Cesium.Color.fromCssColorString(d.color))
              }
            });
            var last = d.points[d.points.length - 1];
            drawPin(key, { name: d.destName, pictureName: d.name, lat: last[1], lon: last[0], dateLabel: d.dateLabel, color: d.color, ref: d.ref, desc: d.summary }, 12);
          }
        });
        listEl.innerHTML = filtered.map(function (d) {
          return '<div class="br5-item">' +
            '<div class="br5-row" style="justify-content:space-between;"><span><span class="br5-swatch" style="background:' + esc(d.color) + ';margin-right:6px;"></span><b>' + esc(d.name) + '</b></span><span class="br5-badge is-amber">' + esc(d.dateLabel) + '</span></div>' +
            (root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + d.name) : "") +
            '<div class="br5-note">' + esc(d.summary) + '</div>' +
            '<div><button type="button" class="br5-ref-btn" data-ref="' + esc(d.ref) + '">Read ' + esc(d.ref) + ' (KJV)</button></div>' +
          '</div>';
        }).join("");
      }

      p.body.addEventListener("click", function (ev) {
        var rb = ev.target.closest("[data-ref]");
        if (rb) { ev.stopPropagation(); openVerse(rb.getAttribute("data-ref")); return; }
        var dm = ev.target.closest("[data-dm]");
        if (dm) {
          mode = dm.getAttribute("data-dm");
          p.body.querySelectorAll("[data-dm]").forEach(function (b) { b.classList.toggle("is-primary", b.getAttribute("data-dm") === mode); });
          render();
        }
      });

      render();
      flyTo(34.0, 40.5, 2800000, 1.15);
      return { count: data.deportations.length };
    });
  }

  function openRomanLegions() {
    var key = "bp-roman-legions";
    var p = createPanel(key, "Roman Legions & Imperial Garrisons (AD 6–70)", {
      onClose: function () { clearEntities(key); }
    });
    return fetchJson("/bible-release5/data/bonus-atlas.json").then(function (data) {
      clearEntities(key);
      var Cesium = root.Cesium;
      data.romanLegions.forEach(function (lg) {
        drawPin(key, { name: lg.name + " · " + lg.base, pictureName: lg.name, lat: lg.lat, lon: lg.lon, dateLabel: lg.dateLabel, color: lg.color, ref: lg.ref, desc: lg.desc }, 12);
        if (Cesium) {
          var col = Cesium.Color.fromCssColorString(lg.color);
          addEntity(key, {
            position: Cesium.Cartesian3.fromDegrees(lg.lon, lg.lat, 50),
            ellipse: {
              semiMajorAxis: 45000, semiMinorAxis: 45000,
              material: col.withAlpha(0.18),
              outline: true, outlineColor: col.withAlpha(0.85), outlineWidth: 2
            }
          });
        }
      });
      p.body.innerHTML =
        '<div class="br5-note">First-century Roman imperial legion bases across Judea, Syria &amp; Egypt during the Gospel and Apostolic era.</div>' +
        '<div class="br5-list" style="max-height:330px;">' +
          data.romanLegions.map(function (lg, i) {
            return '<div class="br5-item" data-lgi="' + i + '">' +
              '<div class="br5-row" style="justify-content:space-between;"><span><span class="br5-swatch" style="background:' + esc(lg.color) + ';margin-right:6px;"></span><b>' + esc(lg.name) + '</b></span><span class="br5-badge is-red">' + esc(lg.dateLabel) + '</span></div>' +
              (root.GsaBibleScenesHtml ? root.GsaBibleScenesHtml(key + "|" + lg.name) : "") +
              '<div class="br5-note">Base: ' + esc(lg.base) + ' · ' + esc(lg.desc) + '</div>' +
              '<div><button type="button" class="br5-ref-btn" data-ref="' + esc(lg.ref) + '">Read ' + esc(lg.ref) + ' (KJV)</button></div>' +
            '</div>';
          }).join("") +
        '</div>';

      p.body.addEventListener("click", function (ev) {
        var rb = ev.target.closest("[data-ref]");
        if (rb) { ev.stopPropagation(); openVerse(rb.getAttribute("data-ref")); return; }
        var lgi = ev.target.closest("[data-lgi]");
        if (lgi) {
          var lg = data.romanLegions[Number(lgi.getAttribute("data-lgi"))];
          if (lg) flyTo(lg.lat, lg.lon, 520000, 1.0);
        }
      });

      flyTo(33.5, 34.5, 1950000, 1.15);
      return { count: data.romanLegions.length };
    });
  }

  /* =========================================================================
   * 6. ANCIENT / HEBREW PLACE-NAME TOGGLE (Global + Layers Drawer Button)
   * ========================================================================= */
  function clearHebrewLabels() {
    var v = resolveViewer(null);
    if (v && !v.isDestroyed()) {
      hebrewEntities.forEach(function (ent) { try { v.entities.remove(ent); } catch (_) {} });
    }
    hebrewEntities = [];
  }

  function applyHebrewMode(on) {
    hebrewMode = !!on;
    root.GBH_HEBREW_NAMES = hebrewMode;
    var btn = document.getElementById("br5-hebrew-toggle-btn");
    if (btn) {
      btn.classList.toggle("is-on", hebrewMode);
      btn.setAttribute("aria-pressed", hebrewMode ? "true" : "false");
      btn.querySelector(".br5-heb-state").textContent = hebrewMode ? "ON (Hebrew / Ancient)" : "OFF (English)";
    }
    clearHebrewLabels();
    if (!hebrewMode) return;
    fetchJson("/bible-release5/data/bonus-atlas.json").then(function (data) {
      var list = data.hebrewNames || [];
      list.forEach(function (item) { hebrewLookup[item.en] = item.he; });
      var v = resolveViewer(null);
      var Cesium = root.Cesium;
      if (!v || v.isDestroyed() || !Cesium) return;
      list.forEach(function (item) {
        var ent = v.entities.add({
          name: item.en + " / " + item.he,
          position: Cesium.Cartesian3.fromDegrees(item.lon, item.lat, 150),
          label: {
            text: item.he,
            font: "700 11.5px system-ui, sans-serif",
            fillColor: Cesium.Color.fromCssColorString("#fde68a"),
            outlineColor: Cesium.Color.fromCssColorString("#081018"),
            outlineWidth: 3.5,
            style: Cesium.LabelStyle.FILL_AND_OUTLINE,
            pixelOffset: new Cesium.Cartesian2(0, 14),
            disableDepthTestDistance: Number.POSITIVE_INFINITY
          }
        });
        hebrewEntities.push(ent);
      });
    });
  }

  root.GBH_TOGGLE_HEBREW_NAMES = function () { applyHebrewMode(!hebrewMode); };

  function injectHebrewToggle() {
    if (document.getElementById("br5-hebrew-toggle-btn")) return;
    var drawer = document.querySelector("#layers-drawer, .layers-panel, .drawer-body, .layers-list");
    if (!drawer) return;
    var btn = document.createElement("button");
    btn.id = "br5-hebrew-toggle-btn";
    btn.type = "button";
    btn.className = "br5-hebrew-toggle";
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = '<span>&#x05D0; Ancient / Hebrew Place Names</span><span class="br5-heb-state">OFF (English)</span>';
    btn.addEventListener("click", function () { applyHebrewMode(!hebrewMode); });
    drawer.insertBefore(btn, drawer.firstChild);
  }


  /* =========================================================================
   * 1B. DANIEL'S 70 WEEKS (457 BC–AD 34 & AD 70) + MATTHEW 24 vs. JOSEPHUS
   * ========================================================================= */
  function buildHeavenlySignsSvg(compact) {
    var h = compact ? 150 : 210;
    return (
      '<div class="br5-sky-scene-wrap">' +
      '<svg class="br5-sky-scene-svg" viewBox="0 0 720 ' + h + '" role="img" aria-label="Sign of the Lord: Angels and heavenly chariots fighting in the sky over Jerusalem, sword-shaped star, 3 AM Temple light, and believers fleeing to Pella">' +
      '<defs>' +
        '<linearGradient id="d70-sky" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#040714"/>' +
          '<stop offset="48%" stop-color="#171233"/>' +
          '<stop offset="82%" stop-color="#3b1829"/>' +
          '<stop offset="100%" stop-color="#1e0f17"/>' +
        '</linearGradient>' +
        '<radialGradient id="d70-glory" cx="50%" cy="32%" r="45%">' +
          '<stop offset="0%" stop-color="#fde047" stop-opacity="0.45"/>' +
          '<stop offset="55%" stop-color="#f59e0b" stop-opacity="0.16"/>' +
          '<stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<radialGradient id="d70-temple-glow" cx="50%" cy="100%" r="55%">' +
          '<stop offset="0%" stop-color="#fef08a" stop-opacity="0.72"/>' +
          '<stop offset="45%" stop-color="#f97316" stop-opacity="0.32"/>' +
          '<stop offset="100%" stop-color="#f97316" stop-opacity="0"/>' +
        '</radialGradient>' +
        '<linearGradient id="d70-sword" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#ffffff"/>' +
          '<stop offset="45%" stop-color="#fde047"/>' +
          '<stop offset="100%" stop-color="#fb923c" stop-opacity="0.15"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect x="0" y="0" width="720" height="' + h + '" fill="url(#d70-sky)"/>' +
      '<rect x="0" y="0" width="720" height="' + h + '" fill="url(#d70-glory)"/>' +
      /* Stars */
      '<g fill="#fef9c3" opacity="0.75">' +
        '<circle cx="42" cy="22" r="1.2"/><circle cx="115" cy="14" r="1.5"/><circle cx="198" cy="28" r="1.1"/>' +
        '<circle cx="290" cy="16" r="1.3"/><circle cx="445" cy="19" r="1.4"/><circle cx="535" cy="14" r="1.2"/>' +
        '<circle cx="615" cy="26" r="1.5"/><circle cx="685" cy="18" r="1.2"/>' +
      '</g>' +
      /* Dramatic Twilight Clouds */
      '<g opacity="0.52">' +
        '<ellipse cx="145" cy="' + (h * 0.42) + '" rx="125" ry="26" fill="#2e1d4a"/>' +
        '<ellipse cx="360" cy="' + (h * 0.36) + '" rx="170" ry="30" fill="#3f214f"/>' +
        '<ellipse cx="585" cy="' + (h * 0.44) + '" rx="130" ry="25" fill="#2e1d4a"/>' +
      '</g>' +
      /* Sword-Shaped Star / Comet Hanging Over Jerusalem (Wars 6.5.3) */
      '<g transform="translate(360, 12)">' +
        '<polygon points="0,0 -4,14 -1.5,58 0,68 1.5,58 4,14" fill="url(#d70-sword)"/>' +
        '<rect x="-12" y="13" width="24" height="3.2" rx="1.5" fill="#fef08a"/>' +
        '<circle cx="0" cy="14.5" r="5" fill="#ffffff" opacity="0.9"/>' +
        '<circle cx="0" cy="14.5" r="12" fill="#fde047" opacity="0.28"/>' +
        '<text x="18" y="17" fill="#fde68a" font-size="9.5" font-weight="700">Sword-Shaped Star (1 Yr)</text>' +
      '</g>' +
      /* Left Heavenly Host: Winged Angels & Fiery Chariot Charging Right */
      '<g transform="translate(76, ' + (compact ? 26 : 44) + ')">' +
        /* Radiant Motion Trails */
        '<path d="M-30,38 Q40,30 128,36" stroke="#fde047" stroke-width="2" stroke-opacity="0.45" fill="none"/>' +
        '<path d="M-15,48 Q55,44 138,44" stroke="#38bdf8" stroke-width="1.5" stroke-opacity="0.4" fill="none"/>' +
        /* Angel 1 (Left Winged Warrior with Flaming Sword) */
        '<g transform="translate(55, 8)">' +
          '<path d="M12,18 C-10,-2 -28,2 -22,20 C-10,16 0,20 10,24 Z" fill="#fef08a" opacity="0.88"/>' +
          '<path d="M16,18 C2,-6 -12,-8 -14,10 C-2,12 6,16 14,22 Z" fill="#ffffff" opacity="0.72"/>' +
          '<circle cx="18" cy="12" r="5" fill="#fef9c3"/>' +
          '<path d="M14,18 L24,18 L28,38 L10,38 Z" fill="#f59e0b"/>' +
          '<line x1="25" y1="22" x2="54" y2="8" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>' +
          '<line x1="25" y1="22" x2="54" y2="8" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/>' +
        '</g>' +
        /* Angel 2 + Chariot of Fire */
        '<g transform="translate(128, 18)">' +
          '<path d="M8,16 C-12,-4 -26,2 -18,18 C-8,14 0,18 8,22 Z" fill="#fde68a" opacity="0.85"/>' +
          '<circle cx="14" cy="10" r="4.5" fill="#ffffff"/>' +
          '<path d="M8,16 L22,16 L25,30 L5,30 Z" fill="#eab308"/>' +
          '<path d="M2,28 L34,24 L42,35 L0,35 Z" fill="#fb923c" stroke="#fef08a" stroke-width="1.2"/>' +
          '<circle cx="10" cy="36" r="6" fill="none" stroke="#fde047" stroke-width="2"/>' +
          '<circle cx="30" cy="36" r="6" fill="none" stroke="#fde047" stroke-width="2"/>' +
          /* Winged Steed Silhouette */
          '<path d="M40,32 Q54,18 68,24 Q74,28 66,35 L52,36 Z" fill="#fef08a" opacity="0.88"/>' +
          '<line x1="22" y1="18" x2="58" y2="12" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>' +
        '</g>' +
      '</g>' +
      /* Center Radiant Flash (Clash of Heavenly Armies in the Clouds) */
      '<g transform="translate(360, ' + (compact ? 62 : 90) + ')">' +
        '<circle cx="0" cy="0" r="22" fill="#fde047" opacity="0.22"/>' +
        '<circle cx="0" cy="0" r="9" fill="#ffffff" opacity="0.72"/>' +
        '<path d="M-24,0 L24,0 M0,-20 L0,20 M-15,-14 L15,14 M-15,14 L15,-14" stroke="#fef08a" stroke-width="1.6" opacity="0.85"/>' +
      '</g>' +
      /* Right Heavenly Host: Armed Battalions & Winged Angels Meeting in the Clouds */
      '<g transform="translate(465, ' + (compact ? 26 : 44) + ')">' +
        '<path d="M175,38 Q105,30 15,36" stroke="#fb923c" stroke-width="2" stroke-opacity="0.48" fill="none"/>' +
        /* Angel 3 (Right Winged Warrior Facing Left) */
        '<g transform="translate(102, 8)">' +
          '<path d="M14,18 C36,-2 54,2 48,20 C36,16 26,20 16,24 Z" fill="#fef08a" opacity="0.88"/>' +
          '<path d="M10,18 C24,-6 38,-8 40,10 C28,12 20,16 12,22 Z" fill="#ffffff" opacity="0.72"/>' +
          '<circle cx="8" cy="12" r="5" fill="#fef9c3"/>' +
          '<path d="M2,18 L12,18 L16,38 L-2,38 Z" fill="#f97316"/>' +
          '<line x1="2" y1="22" x2="-28" y2="8" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>' +
          '<line x1="2" y1="22" x2="-28" y2="8" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round"/>' +
        '</g>' +
        /* Chariot 2 Facing Left */
        '<g transform="translate(14, 18)">' +
          '<path d="M58,16 C78,-4 92,2 84,18 C74,14 66,18 58,22 Z" fill="#fde68a" opacity="0.85"/>' +
          '<circle cx="52" cy="10" r="4.5" fill="#ffffff"/>' +
          '<path d="M44,16 L58,16 L60,30 L40,30 Z" fill="#f59e0b"/>' +
          '<path d="M32,24 L64,28 L66,35 L24,35 Z" fill="#ef4444" stroke="#fde047" stroke-width="1.2"/>' +
          '<circle cx="36" cy="36" r="6" fill="none" stroke="#fde047" stroke-width="2"/>' +
          '<circle cx="56" cy="36" r="6" fill="none" stroke="#fde047" stroke-width="2"/>' +
          '<path d="M26,32 Q12,18 -2,24 Q-8,28 0,35 L14,36 Z" fill="#fef08a" opacity="0.88"/>' +
          '<line x1="44" y1="18" x2="8" y2="12" stroke="#fca5a5" stroke-width="2.2" stroke-linecap="round"/>' +
        '</g>' +
      '</g>' +
      /* 3 AM Radiant Light Around Herod's Temple + City Silhouette */
      '<ellipse cx="360" cy="' + h + '" rx="175" ry="62" fill="url(#d70-temple-glow)"/>' +
      /* Distant Mountains of Pella (Right Horizon) */
      '<path d="M510,' + h + ' L570,' + (h - 34) + ' L620,' + (h - 22) + ' L675,' + (h - 42) + ' L720,' + (h - 24) + ' L720,' + h + ' Z" fill="#0f2922" stroke="#22c55e" stroke-opacity="0.45" stroke-width="1"/>' +
      '<text x="615" y="' + (h - 46) + '" text-anchor="middle" fill="#86efac" font-size="9.5" font-weight="700">Mountains of Pella (Saved)</text>' +
      /* Escape Arrow from Jerusalem to Pella */
      '<path d="M446,' + (h - 16) + ' Q512,' + (h - 32) + ' 575,' + (h - 22) + '" stroke="#22c55e" stroke-width="2" stroke-dasharray="5 3" fill="none"/>' +
      /* Jerusalem Walls & Herod's Temple Silhouette (Center) */
      '<g transform="translate(238, ' + (h - 52) + ')">' +
        '<rect x="0" y="30" width="244" height="22" fill="#0b1120" stroke="#f59e0b" stroke-opacity="0.4"/>' +
        /* Outer Portico Colonnades */
        '<rect x="24" y="20" width="196" height="12" fill="#1e293b" stroke="#fbbf24" stroke-opacity="0.5"/>' +
        /* Inner Sanctuary & Golden Porch */
        '<rect x="88" y="2" width="68" height="28" fill="#1e1b2e" stroke="#fde047" stroke-width="1.4"/>' +
        '<polygon points="84,2 122,-10 160,2" fill="#f59e0b" opacity="0.85"/>' +
        /* Open Eastern Bronze Gate (Glowing) */
        '<rect x="115" y="14" width="14" height="16" fill="#fef08a"/>' +
        '<text x="122" y="45" text-anchor="middle" fill="#fde68a" font-size="9.5" font-weight="800">HEROD\u2019S TEMPLE · 3 AM LIGHT &amp; OPEN BRONZE GATE</text>' +
      '</g>' +
      /* Caption Tag Left */
      '<text x="12" y="18" fill="#e2e8f0" font-size="10.5" font-weight="800">SIGN OF THE LORD IN THE SKY (MATTHEW 24:30 · JOSEPHUS, WARS 6.5.3)</text>' +
      '<text x="12" y="31" fill="#fde68a" font-size="9.5">Angels, chariots &amp; armed battalions seen fighting among the clouds over Jerusalem</text>' +
      '</svg>' +
      '<div class="br5-sky-scene-cap">' +
        '<b>Eyewitness Heavenly Signs (AD 66–70):</b> Sword-shaped comet over Jerusalem for 1 year · 3 AM light shining around the altar · 20-man eastern bronze gate opening on its own · Chariots &amp; armored hosts fighting in the clouds across the whole country · Believers heeding <b>Matthew 24:15–16</b> and fleeing east to the mountains of Pella.' +
      '</div>' +
      '</div>'
    );
  }

  function build70WeeksSvg(milestones, activeIdx, prevIdx) {
    // Matches the classic 70-weeks arc diagram with explicit day-for-a-year math + AD 66–70 epilogue.
    // GS-270: the chart animates live with the map pins. Arcs/symbols stay dim until the timeline
    // reaches their end milestone, then light up and draw in; a gold progress rail runs 457 BC -> active step.
    if (typeof prevIdx !== "number") prevIdx = activeIdx;
    var nodes = [
      { idx: 0, x: 56,  date: "457 BC",   line1: "Artaxerxes", line2: "Decree (Susa)", col: "#f59e0b" },
      { idx: 1, x: 138, date: "408 BC",   line1: "City & Temple", line2: "Restored", col: "#38bdf8" },
      { idx: 2, x: 356, date: "AD 27",    line1: "Jesus Starts", line2: "Ministry (Baptized)", col: "#3b82f6" },
      { idx: 3, x: 432, date: "AD 31",    line1: "Jesus Cut Off", line2: "(Crucified)", col: "#ef4444", cross: true },
      { idx: 4, x: 508, date: "AD 34",    line1: "Stephen",    line2: "Stoned", col: "#a855f7" },
      { idx: 5, x: 604, date: "Nov AD 66", line1: "Abomination", line2: "Warning Sign", col: "#2dd4bf", epilogue: true },
      { idx: 6, x: 690, date: "Aug AD 70", line1: "City & Sanctuary", line2: "Destroyed", col: "#2dd4bf", epilogue: true }
    ];
    var yAxis = 152;
    // A piece that lights up at step "at": dim before, lit after; draws in when it is newly reached.
    function part(at, inner, extra) {
      var lit = activeIdx >= at;
      var drawing = lit && prevIdx < at && prevIdx !== activeIdx;
      return '<g class="br5-70w-part ' + (lit ? "is-lit" : "is-dim") + (drawing ? " is-drawing" : "") + (extra ? " " + extra : "") + '">' + inner + '</g>';
    }
    function arc(d, stroke, w, dash) {
      return '<path class="br5-70w-arc" pathLength="1" d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + w + '"' + (dash ? ' data-dash="' + dash + '"' : "") + '/>';
    }
    var prevX = nodes[Math.max(0, Math.min(6, prevIdx))].x;
    var activeX = nodes[Math.max(0, Math.min(6, activeIdx))].x;
    var svg =
      '<div class="br5-70w-svg-wrap">' +
      '<svg class="br5-70w-svg" viewBox="0 0 740 245" role="img" aria-label="Daniel 9 70 Weeks Prophecy Timeline: 457 BC to AD 34 plus AD 66 to 70 epilogue">' +
      /* Overarching Red Arc: 490 yrs (70 weeks) 457 BC -> AD 34 */
      part(4,
        arc("M 56 152 A 226 118 0 0 1 508 152", "#ef4444", "3.2") +
        '<text x="282" y="22" text-anchor="middle" fill="#fca5a5" font-size="13" font-weight="800">490 yrs (70 weeks = 490 prophetic days)</text>' +
        '<text x="282" y="36" text-anchor="middle" fill="#94a3b8" font-size="10">457 BC + AD 34 − 1 (no year zero) = 490 literal years · Num 14:34; Ezek 4:6</text>') +
      /* Blue Left Arc: 483 yrs (69 weeks) 457 BC -> AD 27 */
      part(2,
        arc("M 56 152 A 150 68 0 0 1 356 152", "#38bdf8", "2.8") +
        '<text x="206" y="75" text-anchor="middle" fill="#7dd3fc" font-size="12" font-weight="800">483 yrs (69 weeks)</text>') +
      /* Sub-brackets: 7 wks (49 yrs) + 62 wks (434 yrs) */
      part(1,
        arc("M 56 152 A 41 24 0 0 1 138 152", "#0ea5e9", "1.8", "4 2") +
        '<text x="97" y="122" text-anchor="middle" fill="#bae6fd" font-size="9.5" font-weight="700">7 wks (49 yrs)</text>') +
      part(2,
        arc("M 138 152 A 109 36 0 0 1 356 152", "#60a5fa", "1.8", "4 2") +
        '<text x="247" y="110" text-anchor="middle" fill="#bfdbfe" font-size="10" font-weight="700">62 wks (434 yrs)</text>') +
      /* Blue Right Arc: 7 yrs (1 week) AD 27 -> AD 34 */
      part(4,
        arc("M 356 152 A 76 54 0 0 1 508 152", "#60a5fa", "2.8") +
        '<text x="432" y="90" text-anchor="middle" fill="#93c5fd" font-size="11.5" font-weight="800">7 yrs (1 week)</text>') +
      /* Two 3.5-year half-week sub-arcs */
      part(3,
        arc("M 356 152 A 38 22 0 0 1 432 152", "#a855f7", "2") +
        '<text x="394" y="170" text-anchor="middle" fill="#e9d5ff" font-size="10" font-weight="700">3½ yrs</text>') +
      part(4,
        arc("M 432 152 A 38 22 0 0 1 508 152", "#a855f7", "2") +
        '<text x="470" y="170" text-anchor="middle" fill="#e9d5ff" font-size="10" font-weight="700">3½ yrs</text>') +
      /* Crisp Cross at AD 31 (Midst of the 70th Week) */
      part(3,
        '<g stroke="#fde047" stroke-width="3.4" stroke-linecap="round">' +
          '<line x1="432" y1="103" x2="432" y2="152"/>' +
          '<line x1="418" y1="117" x2="446" y2="117"/>' +
        '</g>', "br5-70w-cross") +
      /* Main Timeline Bar: the 70 Weeks end at AD 34; later events are a separate segment. */
      '<rect x="552" y="8" width="184" height="230" rx="8" fill="rgba(45,212,191,0.08)" stroke="rgba(45,212,191,0.35)" stroke-dasharray="5 4"/>' +
      '<line class="br5-70w-ghost" x1="28" y1="' + yAxis + '" x2="508" y2="' + yAxis + '" stroke="rgba(255,255,255,0.16)" stroke-width="4.5" stroke-linecap="round"/>' +
      '<line class="br5-70w-progress" x1="56" y1="' + yAxis + '" x2="508" y2="' + yAxis + '" stroke="#fde68a" stroke-width="4.5" stroke-linecap="round" pathLength="1"' +
        ' data-from="' + ((Math.min(prevX, 508) - 56) / 452).toFixed(4) + '" data-to="' + ((Math.min(activeX, 508) - 56) / 452).toFixed(4) + '"/>' +
      /* Divider after AD 34 and dashed connector to the aftermath */
      '<line x1="508" y1="' + yAxis + '" x2="690" y2="' + yAxis + '" stroke="#2dd4bf" stroke-width="2.5" stroke-dasharray="6 5"/>' +
      '<line x1="546" y1="8" x2="546" y2="238" stroke="#fde047" stroke-width="2.5"/>' +
      '<text x="644" y="30" text-anchor="middle" fill="#5eead4" font-size="12" font-weight="800">After the 70 Weeks</text>' +
      '<text x="644" y="45" text-anchor="middle" fill="#99f6e4" font-size="10.5" font-weight="700">Dan 9:26–27 Aftermath</text>' +
      '<text x="644" y="62" text-anchor="middle" fill="#cbd5e1" font-size="10">Separate from 457 BC–AD 34</text>' +
      '<rect x="558" y="88" width="172" height="43" rx="6" fill="rgba(120,83,14,0.35)" stroke="rgba(250,204,21,0.65)"/>' +
      '<text x="644" y="104" text-anchor="middle" fill="#fde047" font-size="10" font-weight="800">AD 34: END OF 70 WEEKS</text>' +
      '<text x="644" y="120" text-anchor="middle" fill="#fde68a" font-size="10" font-weight="700">490 YEARS COMPLETE</text>';

    nodes.forEach(function (n) {
      var isActive = n.idx === activeIdx;
      var state = isActive ? " is-active" : (n.idx < activeIdx ? " is-reached" : " is-future");
      var tickBottom = n.cross ? 196 : 182;
      var labelY = n.cross ? 210 : 197;
      svg +=
        '<g class="br5-70w-node' + state + '" data-d70-idx="' + n.idx + '">' +
          '<line x1="' + n.x + '" y1="138" x2="' + n.x + '" y2="' + tickBottom + '" stroke="' + (isActive ? '#fde047' : n.col) + '" stroke-width="' + (isActive ? 3 : 2.2) + '"/>' +
          (isActive ? '<circle class="br5-70w-halo" cx="' + n.x + '" cy="' + yAxis + '" r="9" fill="none" stroke="#fde047" stroke-width="2.2"/>' +
            '<circle class="br5-70w-ring" cx="' + n.x + '" cy="' + yAxis + '" r="11" fill="none" stroke="#fde047" stroke-width="1.6" stroke-opacity="0.9"/>' : '') +
          '<circle class="node-dot" cx="' + n.x + '" cy="' + yAxis + '" r="' + (isActive ? 7.5 : 5.5) + '" fill="' + n.col + '" stroke="' + (isActive ? '#fde047' : '#ffffff') + '" stroke-width="2"/>' +
          '<text x="' + n.x + '" y="' + labelY + '" text-anchor="middle" fill="' + (isActive ? '#fde047' : '#f8fafc') + '" font-size="11" font-weight="800">' + esc(n.date) + '</text>' +
          '<text x="' + n.x + '" y="' + (labelY + 13) + '" text-anchor="middle" fill="' + (isActive ? '#fde047' : (n.epilogue ? '#5eead4' : '#fca5a5')) + '" font-size="9.5" font-weight="700">' + esc(n.line1) + '</text>' +
          '<text x="' + n.x + '" y="' + (labelY + 24) + '" text-anchor="middle" fill="' + (isActive ? '#fde047' : (n.epilogue ? '#5eead4' : '#fca5a5')) + '" font-size="9.5" font-weight="700">' + esc(n.line2) + '</text>' +
        '</g>';
    });

    svg += '</svg></div>';
    svg += build70WeeksAftermath(milestones, activeIdx);
    return svg;
  }

  function build70WeeksAftermath(milestones, activeIdx) {
    var entries = [
      { idx: 5, title: "Nov AD 66 — Abomination of Desolation Warning Sign",
        text: "Cestius Gallus surrounds Jerusalem with Roman armies carrying eagle standards, then withdraws. Christians recognize the sign in Matthew 24:15 and Luke 21:20–21 and flee to Pella (Eusebius, Church History 3.5.3)." },
      { idx: 6, title: "Aug AD 70 — Destruction of the City & Sanctuary",
        text: "Zealots profane the Temple (AD 67–68), and the daily sacrifice ceases in July AD 70. In August AD 70 Titus burns the Second Temple, and Roman soldiers sacrifice to their eagle standards in the Temple court — fulfilling Daniel 9:26: “the people of the prince that shall come shall destroy the city and the sanctuary.”" }
    ];
    return '<section class="br5-70w-after" aria-label="After the 70 Weeks">' +
      '<div class="br5-70w-end"><span>AD 34 · Stephen — END OF THE 70 WEEKS (490 YEARS COMPLETE)</span></div>' +
      '<div class="br5-70w-after-panel">' +
        '<div class="br5-70w-after-title">After the 70 Weeks (Dan 9:26–27 Aftermath)</div>' +
        '<div class="br5-note">AD 66–70 · A separate, later period, beginning more than 30 years after the 70 weeks ended.</div>' +
        entries.map(function (e) {
          return '<button type="button" class="br5-70w-after-stop' + (activeIdx === e.idx ? ' is-selected' : '') + '" data-pick="' + e.idx + '" aria-pressed="' + (activeIdx === e.idx ? 'true' : 'false') + '">' +
            '<strong>' + esc(e.title) + '</strong><span>' + esc(e.text) + '</span></button>';
        }).join("") +
      '</div></section>';
  }

  // GS-270: run the progress-rail and arc draw-in transitions right after the chart is put in the DOM.
  function animate70WeeksSvg(host) {
    var svg = host && host.querySelector(".br5-70w-svg");
    if (!svg) return;
    var reduce = false;
    try { reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { /* old browser */ }
    var rail = svg.querySelector(".br5-70w-progress");
    var draws = [];
    if (rail) {
      var from = parseFloat(rail.getAttribute("data-from")) || 0;
      var to = parseFloat(rail.getAttribute("data-to")) || 0;
      rail.style.strokeDasharray = "1 1";
      rail.style.strokeDashoffset = String(1 - (reduce ? to : from));
      draws.push(function () { rail.style.strokeDashoffset = String(1 - to); });
    }
    svg.querySelectorAll(".br5-70w-part").forEach(function (g) {
      var drawing = g.classList.contains("is-drawing") && !reduce;
      g.querySelectorAll(".br5-70w-arc").forEach(function (pth) {
        var dash = pth.getAttribute("data-dash");
        if (dash) {
          // Dashed sub-brackets keep their dash pattern; they fade in with the group instead.
          pth.setAttribute("stroke-dasharray", dash);
          return;
        }
        pth.style.strokeDasharray = "1 1";
        pth.style.strokeDashoffset = drawing ? "1" : "0";
        if (drawing) draws.push(function () { pth.style.strokeDashoffset = "0"; });
      });
    });
    if (!draws.length) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        draws.forEach(function (fn) { fn(); });
      });
    });
  }

  // GS-306: each 70 Weeks step shows its own Daniel 9:24-27 verse (in timeline order) and explanation.
  function buildStepVerse70w(m) {
    if (!m || !m.verseText) return "";
    return '<div class="br5-70w-verse" style="margin:6px 0;padding:8px 10px;border-radius:7px;background:rgba(120,83,14,0.22);border:1px solid rgba(250,204,21,0.45);border-left:4px solid #fde047;">' +
      '<div style="font-weight:800;color:#fde68a;font-size:12.5px;">&#128220; ' + esc(m.verseLabel || "Bible Verse for This Step") + '</div>' +
      '<div style="margin-top:4px;color:#fef9c3;font-style:italic;line-height:1.5;">' + esc(m.verseText) + '</div>' +
      (m.verseRef ? '<div style="margin-top:3px;color:#93c5fd;font-size:11.5px;font-weight:700;">' + esc(m.verseRef) + '</div>' : '') +
      (m.verseExplain ? '<div style="margin-top:5px;color:#e2e8f0;line-height:1.45;"><b>Explanation:</b> ' + esc(m.verseExplain) + '</div>' : '') +
    '</div>';
  }

  function buildHistoricalVisuals(m) {
    return m && m.historicalVisuals ? prophecyGallery(m.historicalVisuals, "brp-history") : "";
  }

  function buildHistoricalThumb(m) {
    var im = m && m.historicalVisuals && m.historicalVisuals[0];
    if (!im) return "";
    return '<img class="brp-thumb brp-' + esc(im.kind || "art") + '" src="' + esc(im.src) + '" alt="' + esc(im.caption) +
      '" title="' + esc(im.caption) + '" width="42" height="42" loading="lazy" decoding="async">';
  }

  function buildStepPic70w(m) {
    var one = root.GsaBibleScenePicHtml;
    if (!one || !m || !m.scenePic) return "";
    return one(m.scenePic);
  }

  // GS-288: Hebrew Word Study — Daniel 9:27 (v'higbir berit larabbim): the "He" is the same Mashiach of vv. 25-26, Jesus.
  function buildHebrewStudy70w(m) {
    var hs = m && m.hebrewStudy;
    if (!hs) return "";
    return '<div class="br5-70w-hebrew">' +
      '<div class="br5-70w-hebrew-title">' + esc(hs.title) + '</div>' +
      '<div class="br5-70w-hebrew-phrase"><span class="br5-70w-hebrew-he" dir="rtl" lang="he">' + esc(hs.phrase) + '</span>' +
        '<span class="br5-70w-hebrew-tr">(<i>' + esc(hs.translit) + '</i> — ' + esc(hs.gloss) + ')</span></div>' +
      '<ul class="br5-70w-hebrew-list">' +
        (hs.items || []).map(function (it) {
          return '<li><b>' + esc(it.word) + '</b> (<span class="br5-70w-hebrew-he" dir="rtl" lang="he">' + esc(it.hebrew) + '</span>): ' + esc(it.text) + '</li>';
        }).join("") +
      '</ul>' +
    '</div>';
  }

  // GS-288: what "he shall cause the sacrifice and the offering to cease" (Daniel 9:27) means at the Cross (AD 31).
  function buildSacrificeCease70w(m) {
    var sc = m && m.sacrificeCease;
    if (!sc) return "";
    return '<div class="br5-70w-cease">' +
      '<div class="br5-70w-cease-title">' + esc(sc.title) + '</div>' +
      '<div class="br5-70w-cease-intro">' + esc(sc.intro) + '</div>' +
      '<ul class="br5-70w-cease-list">' +
        (sc.items || []).map(function (it) {
          return '<li><b>' + esc(it.label) + ':</b> ' + esc(it.text) +
            (it.quote ? '<div class="br5-70w-cease-quote">' + esc(it.quote) + '</div>' : '') + '</li>';
        }).join("") +
      '</ul>' +
      '<div class="br5-row" style="margin-top:5px;">' +
        (sc.refs || []).map(function (r) {
          return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">&#128214; ' + esc(r) + '</button>';
        }).join("") +
      '</div>' +
    '</div>';
  }

  // Shared explanation shown in Daniel's 70 Weeks and both 1,260 interpretations.
  function buildSeparatePeriodsNote() {
    var proofs = [
      ["Opposite starting events:", "Daniel 9 (9:25) starts at the decree to rebuild Jerusalem (Artaxerxes, 457 BC); Daniel 12 (12:11) starts when the daily sacrifice is taken away and the abomination of desolation is set up.", ["Daniel 9:25", "Daniel 12:11"]],
      ["Opposite purpose:", "Daniel 9:24, 27 is about Jesus finishing redemption — confirming the New Covenant (AD 27–34) and ending the need for Temple sacrifices at the Cross in the middle of the week (AD 31); Daniel 12:7 is about judgment and scattering the power of the holy people.", ["Daniel 9:24", "Daniel 9:27", "Daniel 12:7"]],
      ["Jesus placed Daniel's abomination after His ministry:", "Near the end of His 3½-year ministry, Jesus pointed ahead to Daniel's “abomination of desolation” when armies surround Jerusalem (Matthew 24:15; Luke 21:20) — proving it was not His 70th-week ministry.", ["Matthew 24:15", "Luke 21:20"]],
      ["Different structure and sequence (Daniel 9:26; Matthew 22:6–7):", "Daniel 9 has no +30 or +45 extensions and ends cleanly in AD 34 (Stephen); afterward, just as Jesus described in Matthew 22:6–7, the King sends His armies and burns the city (AD 67–70).", ["Daniel 9:26", "Matthew 22:6-7"]]
    ];
    return '<aside class="br5-separate-periods" aria-label="Two separate prophetic periods">' +
      '<div class="br5-separate-title">Why Daniel\'s 70 Weeks &amp; the 1,260 / 1,290 Days Are Two Separate Periods</div>' +
      '<ol>' + proofs.map(function (x) {
        return '<li><strong>' + esc(x[0]) + '</strong> ' + esc(x[1]) +
          '<div class="br5-row br5-separate-refs">' + x[2].map(function (r) {
            return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">' + esc(r) + '</button>';
          }).join("") + '</div></li>';
      }).join("") + '</ol></aside>';
  }

  // Study note for Daniel's 70 Weeks and the First-Century View only.
  function buildAbominationNote() {
    var points = [
      ["Luke explains Matthew in plain words:",
       "Compare Matthew 24:15–16, “the abomination of desolation… stand in the holy place,” with Luke 21:20–21, “Jerusalem compassed with armies.” In this reading, Luke explains the sign as pagan Roman legions standing on the holy ground around Jerusalem with their idolatrous standards of the eagle and the emperor.",
       ["Matthew 24:15-16", "Luke 21:20-21"]],
      ["The warning sign before AD 70 (November AD 66):",
       "Cestius Gallus, the Roman governor of Syria, surrounded Jerusalem with the 12th Legion, attacked the Temple wall, and then inexplicably withdrew (Josephus, Jewish War 2.19.5–7). Eusebius (Church History 3.5.3) records that the Christians of Jerusalem left for Pella, across the Jordan. This view understands their flight as a response to Jesus's sign, before Titus sealed the city in AD 70.",
       ["Luke 21:21"]],
      ["Abominations inside the Temple (AD 67–70):",
       "During the civil war (AD 67–68), Zealot factions turned the Temple into a fortress, shed blood inside the sanctuary, and installed an unqualified high priest (Josephus, Jewish War 4.3). Then in August AD 70, Titus's soldiers brought their pagan eagle standards into the burning Temple court and sacrificed to them (Jewish War 6.6.1).",
       ["Daniel 9:26", "Daniel 11:31"]]
    ];
    return '<aside class="br5-separate-periods br5-abomination-note" aria-label="What was the abomination of desolation?">' +
      '<div class="br5-separate-title">What Was the Abomination of Desolation? (Matt 24:15 · Luke 21:20)</div>' +
      '<div class="br5-abomination-timing">Study note · AD 66–70: These events happened AFTER the 70th week ended in AD 34. They are not part of the 457 BC–AD 34 timeline of Daniel\'s 70 Weeks.</div>' +
      '<ol>' + points.map(function (x) {
        return '<li><strong>' + esc(x[0]) + '</strong> ' + esc(x[1]) +
          '<div class="br5-row br5-separate-refs">' + x[2].map(function (r) {
            return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">' + esc(r) + '</button>';
          }).join("") + '</div></li>';
      }).join("") + '</ol></aside>';
  }

  // Historical & mathematical notes — Daniel's 70 Weeks only.
  function build70WeeksHistoricalNotes() {
    return '<aside class="br5-separate-periods br5-70w-history-notes" aria-label="Historical and Mathematical Notes">' +
      '<div class="br5-separate-title">Historical &amp; Mathematical Notes</div>' +
      '<ol>' +
        '<li><strong>The Talmudic Warning (<em>Babylonian Talmud, Sanhedrin 97b</em>):</strong>' +
          '<blockquote class="br5-quote" style="margin:5px 0;">“Blasted be the bones of those who calculate the end.” — Rabbi Samuel bar Nahmani in the name of Rabbi Jonathan</blockquote>' +
          'The Talmud warns against calculating the end, explaining that people would lose hope if a calculated date passed without the Messiah coming. Some Christian readers also connect this warning with Daniel 9, noting that its timetable points to the first century, before the Second Temple fell; the Talmud itself does not give that reason.' +
        '</li>' +
        '<li><strong>Messiah Had to Come Before AD 70 (Daniel 9:26):</strong> ' +
          'Daniel 9:26 states that the Messiah is cut off <strong>before</strong> the city and sanctuary are destroyed. Since the Second Temple was destroyed in <strong>August AD 70</strong>, no one born after AD 70 can fulfill Daniel 9\'s timeline.' +
          '<div class="br5-row br5-separate-refs"><button type="button" class="br5-ref-btn" data-ref="Daniel 9:26">Daniel 9:26</button></div>' +
        '</li>' +
        '<li><strong>Mathematical Odds Against Chance:</strong>' +
          '<ul style="margin:5px 0 0;padding-left:20px;">' +
            '<li><strong>Daniel 9\'s timing alone:</strong> An illustrative estimate considers the timing of Messiah\'s appearance within a 500-year window, His death at the 3½-year midpoint, and the permanent destruction of the Temple afterward. Treating these as independent, it suggests odds by pure chance of roughly <strong>1 in 10,000 to 1 in 100,000</strong>. This range is an approximation, not a formal calculation.</li>' +
            '<li><strong>Combined with other Old Testament Messianic prophecies — a classic mathematical probability estimate:</strong> A classic probability calculation estimated the odds of one man fulfilling just <strong>8 specific Messianic prophecies</strong> by chance (including birth in Bethlehem, 30 pieces of silver, and pierced hands and feet) at <strong>1 in 10<sup>17</sup> (1 in 100 quadrillion)</strong>. He illustrated this as covering the entire state of Texas two feet deep in silver dollars, marking one coin, and picking that coin blindfolded on the first try.</li>' +
          '</ul>' +
        '</li>' +
      '</ol></aside>';
  }

  function openDaniel70Weeks() {
    var key = "bp-daniel-70-weeks";
    var p = createPanel(key, "Daniel's 70 Weeks (457 BC–AD 34 & AD 70)", { wide: true });
    return fetchJson("/bible-release5/data/daniel-70-weeks.json?v=bh20261227i-335").then(function (data) {
      var activeTab = "timeline";
      var activeIdx = 0;
      var prevIdx = 0; // GS-270: where the chart progress rail animates from

      function renderGlobe() {
        clearEntities(key);
        var Cesium = root.Cesium;
        if (!Cesium) return;
        // Draw glowing geodesic connecting routes (Susa -> Jerusalem, Jerusalem -> Pella, Jordan -> Jerusalem)
        (data.routes || []).forEach(function (rt) {
          var flat = [];
          rt.points.forEach(function (pt) { flat.push(pt[0], pt[1]); });
          var col = Cesium.Color.fromCssColorString(rt.color || "#f59e0b");
          addEntity(key, {
            name: rt.name,
            polyline: {
              positions: Cesium.Cartesian3.fromDegreesArray(flat),
              width: rt.width || 3.2,
              material: new Cesium.PolylineGlowMaterialProperty({ glowPower: 0.24, color: col }),
              clampToGround: true
            },
            description: "<div style='font-family:sans-serif;line-height:1.45'><b>" + esc(rt.name) + "</b> (" + esc(rt.dateLabel) + ")<br/>" + esc(rt.desc) + "</div>"
          });
        });
        // Draw all 7 dated pins
        (data.milestones || []).forEach(function (m, idx) {
          drawPin(key, {
            name: m.step + ". " + m.shortLabel,
            dateLabel: m.dateLabel,
            lat: m.lat,
            lon: m.lon,
            color: m.color,
            scripture: (m.refs || []).join("; "),
            desc: m.mathBadge + " — " + m.summary + (m.covenantNote ? " " + m.covenantNote : "")
          }, idx === activeIdx ? 15 : 11);
        });
      }

      function focusMilestone(idx, doFly) {
        var nextIdx = Math.max(0, Math.min(data.milestones.length - 1, idx));
        if (nextIdx !== activeIdx) prevIdx = activeIdx;
        activeIdx = nextIdx;
        renderGlobe();
        renderUi();
        if (doFly) {
          var m = data.milestones[activeIdx];
          if (m) flyTo(m.lat, m.lon, m.height || 750000, 1.05);
        }
      }

      function renderUi() {
        var m = data.milestones[activeIdx] || data.milestones[0];
        var rule = data.prophecyRule || {};
        var html =
          '<div class="br5-tabs">' +
            '<button type="button" class="br5-btn ' + (activeTab === "timeline" ? "is-primary" : "") + '" data-tab="timeline">70 Weeks Timeline &amp; Globe Pins</button>' +
            '<button type="button" class="br5-btn ' + (activeTab === "compare" ? "is-primary" : "") + '" data-tab="compare">Matthew 24 vs. Josephus (' + data.comparisons.length + ')</button>' +
          '</div>';

        if (activeTab === "timeline") {
          // Day-for-a-year Prophecy Math strip
          html +=
            '<div class="br5-70w-math-banner">' +
              '<div class="br5-row" style="justify-content:space-between;">' +
                '<strong style="color:#fde047;">' + esc(rule.title) + '</strong>' +
                '<div class="br5-row">' +
                  (rule.refs || []).map(function (r) {
                    return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">' + esc(r) + '</button>';
                  }).join("") +
                '</div>' +
              '</div>' +
              '<div class="br5-note" style="color:#e2e8f0;margin-top:3px;">' + esc(rule.formula) + '</div>' +
              '<div class="br5-70w-math-grid">' +
                (rule.breakdown || []).map(function (b) {
                  return '<div class="br5-70w-math-pill" style="border-left-color:' + esc(b.color) + ';">' +
                    '<strong style="color:#f8fafc;">' + esc(b.label) + ':</strong> <span style="color:#cbd5e1;">' + esc(b.calc) + '</span>' +
                    '<div style="color:#94a3b8;font-size:10.5px;">' + esc(b.span) + '</div>' +
                  '</div>';
                }).join("") +
              '</div>' +
            '</div>';

          // Interactive SVG Timeline Chart
          html += build70WeeksSvg(data.milestones, activeIdx, prevIdx);

          // Prev / Play / Next Stepper + Overview button
          html +=
            '<div class="br5-row">' +
              '<button type="button" class="br5-btn" data-act="prev">&#9664; Prev</button>' +
              '<button type="button" class="br5-btn is-green" data-act="play">' + (timers[key] ? "&#9208; Pause Tour" : "&#9654; Play 70 Weeks") + '</button>' +
              '<button type="button" class="br5-btn" data-act="next">Next &#9654;</button>' +
              '<button type="button" class="br5-btn" data-act="overview">View Susa → Pella</button>' +
              '<span class="br5-badge is-amber">Step ' + (activeIdx + 1) + ' / ' + data.milestones.length + '</span>' +
            '</div>';

          html += buildSeparatePeriodsNote();

          // Selected Milestone Detail Card
          html +=
            '<div class="br5-card" style="border-color:' + esc(m.color) + ';">' +
              '<div class="br5-row" style="justify-content:space-between;">' +
                '<strong style="color:#f8fafc;font-size:13.5px;">' + esc(m.dateLabel + " — " + m.name) + '</strong>' +
                '<span class="br5-badge is-amber">' + esc(m.mathBadge) + '</span>' +
              '</div>' +
              buildHistoricalVisuals(m) +
              buildStepVerse70w(m) +
              (m.covenantNote ? '<div class="br5-70w-covenant">' + esc(m.covenantNote) + '</div>' : '') +
              '<div class="br5-note" style="color:#fde68a;margin-top:4px;"><b>Prophecy Math:</b> ' + esc(m.mathFormula) + '</div>' +
              '<div class="br5-note" style="color:#94a3b8;margin-top:2px;"><b>Location:</b> ' + esc(m.place) + '</div>' +
              '<p style="margin:6px 0 6px;color:#e2e8f0;line-height:1.45;">' + esc(m.summary) + '</p>' +
              (m.extraNote ? '<div style="padding:7px 9px;border-radius:7px;background:rgba(30,41,59,0.85);border-left:3px solid ' + esc(m.color) + ';color:#cbd5e1;font-size:12px;line-height:1.45;margin-bottom:6px;">' + esc(m.extraNote) + '</div>' : '') +
              buildHebrewStudy70w(m) +
              (m.hebrewSummary ? '<div class="br5-70w-hebrew is-summary">' + esc(m.hebrewSummary) + '</div>' : '') +
              buildSacrificeCease70w(m) +
              buildStepPic70w(m) +
              '<div class="br5-row">' +
                (m.refs || []).map(function (r) {
                  return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">&#128214; ' + esc(r) + '</button>';
                }).join("") +
              '</div>' +
            '</div>';

          html += buildAbominationNote();
          html += build70WeeksHistoricalNotes();

          // Compact Heavenly Signs artwork banner when viewing AD 66–70 milestones
          if (activeIdx >= 5) {
            html += buildHeavenlySignsSvg(true);
          }

          // All 7 Dated Milestone Cards List
          html += '<div class="br5-list">' + data.milestones.map(function (item, idx) {
            return (idx === 5 ? '<div class="br5-70w-end"><span>END OF THE 70 WEEKS (490 YEARS COMPLETE)</span></div><div class="br5-70w-after-title">After the 70 Weeks (Dan 9:26–27 Aftermath)</div>' : '') +
              '<div class="br5-item ' + (idx === activeIdx ? 'is-selected' : '') + '" data-pick="' + idx + '">' +
              '<div class="br5-row" style="justify-content:space-between;">' +
                '<div><span class="br5-swatch" style="background:' + esc(item.color) + ';margin-right:6px;"></span><strong>' + esc(item.dateLabel + " · " + item.shortLabel) + '</strong></div>' +
                '<span class="br5-badge">' + esc(item.mathBadge) + '</span>' +
              '</div>' +
              '<div class="brp-table-cell">' + buildHistoricalThumb(item) + '<div class="br5-note">' + esc(item.place) + ' · ' + esc((item.refs || []).slice(0, 3).join(", ")) + '</div></div>' +
              (item.covenantNote ? '<div class="br5-70w-covenant is-compact">' + esc(item.covenantNote) + '</div>' : '') +
            '</div>';
          }).join("") + '</div>';
        } else {
          // Tab 2: Matthew 24 vs. Josephus Side-by-Side Comparison + Dramatic Heavenly Signs Artwork
          html += buildHeavenlySignsSvg(false);
          html +=
            '<div class="br5-card" style="border-color:rgba(56,189,248,0.4);">' +
              '<strong style="color:#7dd3fc;">How Matthew 24 Describes the AD 70 Destruction of the Temple</strong>' +
              '<div class="br5-note" style="color:#cbd5e1;margin-top:4px;">When the disciples pointed to the Temple buildings, Jesus answered them directly in <b>Matthew 24</b>. Compare Jesus\u2019s exact KJV words (left) directly beside Jewish historian <b>Flavius Josephus\u2019s eyewitness account</b> in <i>Wars of the Jews</i> (right). Click any Scripture button to read it in the built-in offline KJV Bible Reader.</div>' +
            '</div>';

          html += data.comparisons.map(function (c) {
            return '<div class="br5-compare-card">' +
              '<div class="br5-row" style="justify-content:space-between;">' +
                '<strong style="color:#f8fafc;font-size:13px;">' + esc(c.topic) + '</strong>' +
                '<span class="br5-badge is-amber">' + esc(c.badge) + '</span>' +
              '</div>' +
              buildHistoricalVisuals(c) +
              '<div class="br5-compare-grid">' +
                '<div class="br5-col-scripture">' +
                  '<div class="br5-col-label" style="color:#7dd3fc;">What Matthew 24 Said (KJV)</div>' +
                  '<p class="br5-quote">“' + esc(c.matthewQuote) + '”</p>' +
                  '<div class="br5-row">' +
                    (c.refs || []).map(function (r) {
                      return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">&#128214; ' + esc(r) + '</button>';
                    }).join("") +
                  '</div>' +
                '</div>' +
                '<div class="br5-col-josephus">' +
                  '<div class="br5-col-label" style="color:#fcd34d;">Josephus\u2019s Matching Eyewitness Account</div>' +
                  '<div style="color:#e2e8f0;font-size:12px;line-height:1.45;margin-bottom:5px;">' + esc(c.josephusText) + '</div>' +
                  '<div style="color:#fde68a;font-size:11px;font-weight:700;">' + esc(c.josephusCitation) + '</div>' +
                '</div>' +
              '</div>' +
            '</div>';
          }).join("");
        }

        if (activeTab !== "timeline") html += buildSeparatePeriodsNote();
        html += '<div class="br5-note">' + esc(data.credit) + '</div>';
        p.body.innerHTML = html;
        if (activeTab === "timeline") animate70WeeksSvg(p.body);
        prevIdx = activeIdx;

        // Wire tabs
        p.body.querySelectorAll("[data-tab]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            activeTab = btn.getAttribute("data-tab");
            renderUi();
          });
        });
        // Wire KJV Reader buttons
        p.body.querySelectorAll("[data-ref]").forEach(function (btn) {
          btn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            openVerse(btn.getAttribute("data-ref"));
          });
        });
        // Wire SVG milestone clicks
        p.body.querySelectorAll("[data-d70-idx]").forEach(function (node) {
          node.addEventListener("click", function () {
            stopTimer(key);
            focusMilestone(parseInt(node.getAttribute("data-d70-idx"), 10), true);
          });
        });
        // Wire list item clicks
        p.body.querySelectorAll("[data-pick]").forEach(function (el) {
          el.addEventListener("click", function () {
            stopTimer(key);
            focusMilestone(parseInt(el.getAttribute("data-pick"), 10), true);
          });
        });
        // Wire Prev / Play / Next / Overview
        p.body.querySelectorAll("[data-act]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var act = btn.getAttribute("data-act");
            if (act === "prev") {
              stopTimer(key);
              focusMilestone((activeIdx + data.milestones.length - 1) % data.milestones.length, true);
            } else if (act === "next") {
              stopTimer(key);
              focusMilestone((activeIdx + 1) % data.milestones.length, true);
            } else if (act === "overview") {
              stopTimer(key);
              flyTo(32.1, 41.6, 2600000, 1.15);
            } else if (act === "play") {
              if (timers[key]) {
                stopTimer(key);
                renderUi();
              } else {
                timers[key] = setInterval(function () {
                  focusMilestone((activeIdx + 1) % data.milestones.length, true);
                }, 4200);
                renderUi();
              }
            }
          });
        });
      }

      renderGlobe();
      renderUi();
      flyTo(32.1, 41.6, 2600000, 1.15);
      return { count: data.milestones.length + (data.routes ? data.routes.length : 0) };
    });
  }

  /* =========================================================================
   * 1,260 Days — First-Century View & 1,260 Years — Historicist View
   * Two separate interpretations, using the same timeline as Daniel's 70 Weeks.
   * ========================================================================= */
  var prophecy1260State = {};

  function build1260Svg(data, activeIdx, prevIdx) {
    var ms = data.milestones;
    var n = ms.length;
    var yAxis = 160;
    var xs = ms.map(function (_, i) {
      return n === 1 ? 370 : Math.round(62 + i * (616 / (n - 1)));
    });
    function part(at, inner) {
      var lit = activeIdx >= at;
      var drawing = lit && prevIdx < at && prevIdx !== activeIdx;
      return '<g class="br5-70w-part ' + (lit ? "is-lit" : "is-dim") + (drawing ? " is-drawing" : "") + '">' + inner + '</g>';
    }
    var svg =
      '<div class="br5-70w-svg-wrap">' +
      '<svg class="br5-70w-svg" viewBox="0 0 740 250" role="group" aria-label="' + esc(data.title) + ' timeline">';

    (data.arcs || []).forEach(function (a) {
      var x1 = xs[a.from], x2 = xs[a.to];
      var mid = (x1 + x2) / 2;
      var top = yAxis - a.h;
      var d;
      if (a.bracket) {
        // Offset shared vertical edges slightly so nested periods remain distinguishable.
        var inset = a.h >= 130 ? 0 : (a.h >= 90 ? 6 : 12);
        var l = x1 + inset, r = x2 - (a.h === 64 ? 6 : 0);
        d = "M " + l + " " + yAxis + " L " + l + " " + (top + 8) +
            " Q " + l + " " + top + " " + (l + 8) + " " + top +
            " L " + (r - 8) + " " + top +
            " Q " + r + " " + top + " " + r + " " + (top + 8) +
            " L " + r + " " + yAxis;
      } else {
        d = "M " + x1 + " " + yAxis + " Q " + mid + " " + (yAxis - 2 * a.h) + " " + x2 + " " + yAxis;
      }
      var inner = '<path class="br5-70w-arc" pathLength="1" d="' + d + '" fill="none" stroke="' + a.color + '" stroke-width="' + (a.h > 50 ? 2.6 : 2) + '"/>';
      if (a.label) {
        var ly = a.bracket ? top + 16 : top - 6;
        inner += '<text x="' + mid + '" y="' + ly + '" text-anchor="middle" fill="' + a.fill + '" font-size="12" font-weight="800" stroke="#0b1220" stroke-width="4" paint-order="stroke" stroke-linejoin="round">' + esc(a.label) + '</text>';
      }
      svg += part(a.to, inner);
    });

    var start = xs[0], end = xs[n - 1];
    svg +=
      '<line class="br5-70w-ghost" x1="28" y1="' + yAxis + '" x2="712" y2="' + yAxis + '" stroke="rgba(255,255,255,0.16)" stroke-width="4.5" stroke-linecap="round"/>' +
      '<line class="br5-70w-progress" x1="' + start + '" y1="' + yAxis + '" x2="' + end + '" y2="' + yAxis + '" stroke="#fde68a" stroke-width="4.5" stroke-linecap="round" pathLength="1"' +
      ' data-from="' + ((xs[prevIdx] - start) / (end - start)).toFixed(4) + '" data-to="' + ((xs[activeIdx] - start) / (end - start)).toFixed(4) + '"/>';

    ms.forEach(function (m, i) {
      var isActive = i === activeIdx;
      var state = isActive ? " is-active" : (i < activeIdx ? " is-reached" : " is-future");
      var x = xs[i];
      svg +=
        '<g class="br5-70w-node' + state + '" data-p1260-idx="' + i + '" role="button" tabindex="0" aria-label="' + esc(m.dateLabel + " — " + m.shortLabel) + '">' +
          '<rect x="' + (x - (n > 6 ? 44 : 55)) + '" y="144" width="' + (n > 6 ? 88 : 110) + '" height="96" fill="transparent"/>' +
          '<line x1="' + x + '" y1="146" x2="' + x + '" y2="188" stroke="' + (isActive ? "#fde047" : m.color) + '" stroke-width="' + (isActive ? 3 : 2.2) + '"/>' +
          (isActive ? '<circle class="br5-70w-halo" cx="' + x + '" cy="' + yAxis + '" r="9" fill="none" stroke="#fde047" stroke-width="2.2"/>' +
            '<circle class="br5-70w-ring" cx="' + x + '" cy="' + yAxis + '" r="11" fill="none" stroke="#fde047" stroke-width="1.6" stroke-opacity="0.9"/>' : '') +
          '<circle class="node-dot" cx="' + x + '" cy="' + yAxis + '" r="' + (isActive ? 7.5 : 5.5) + '" fill="' + m.color + '" stroke="' + (isActive ? "#fde047" : "#ffffff") + '" stroke-width="2"/>' +
          '<text x="' + x + '" y="203" text-anchor="middle" fill="' + (isActive ? "#fde047" : "#f8fafc") + '" font-size="11" font-weight="800">' + esc(m.chartDate) + '</text>' +
          '<text x="' + x + '" y="217" text-anchor="middle" fill="' + (isActive ? "#fde047" : "#fca5a5") + '" font-size="10" font-weight="700">' + esc(m.line1) + '</text>' +
          '<text x="' + x + '" y="230" text-anchor="middle" fill="' + (isActive ? "#fde047" : "#fca5a5") + '" font-size="10" font-weight="700">' + esc(m.line2) + '</text>' +
        '</g>';
    });
    return svg + '</svg></div>';
  }

  function close1260Layer(key) {
    stopTimer(key);
    clearEntities(key);
    var st = prophecy1260State[key];
    if (st) {
      st.closed = true;
      if (st.unbind) st.unbind();
      delete prophecy1260State[key];
    }
  }

  function buildDaniel11Html(data, def, activeIdx, prevIdx, key, summaryOpen) {
    var m = data.milestones[activeIdx];
    var rule = data.rule;
    function refs(list) {
      return (list || []).map(function (r) {
        return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">' + esc(r) + '</button>';
      }).join("");
    }
    return '<div class="br5-card" style="border-color:' + esc(def.color) + ';">' +
        '<div class="br5-note" style="color:#e2e8f0;line-height:1.45;">' + esc(data.intro) + '</div>' +
        '<div class="br5-note" style="color:#fde68a;margin-top:5px;line-height:1.45;">' + esc(data.separation) + '</div>' +
      '</div>' +
      '<div class="br5-70w-math-banner">' +
        '<div class="br5-row" style="justify-content:space-between;">' +
          '<strong style="color:#fde047;">' + esc(rule.title) + '</strong>' +
          '<div class="br5-row">' + refs(rule.refs) + '</div>' +
        '</div>' +
        '<div class="br5-note" style="color:#e2e8f0;margin-top:3px;">' + esc(rule.formula) + '</div>' +
        '<div class="br5-70w-math-grid">' +
          rule.breakdown.map(function (b) {
            return '<div class="br5-70w-math-pill" style="border-left-color:' + esc(b.color) + ';">' +
              '<strong style="color:#f8fafc;">' + esc(b.label) + ':</strong> <span style="color:#cbd5e1;">' + esc(b.calc) + '</span>' +
              '<div style="color:#94a3b8;font-size:10.5px;">' + esc(b.span) + '</div>' +
            '</div>';
          }).join("") +
        '</div>' +
      '</div>' +
      build1260Svg(data, activeIdx, prevIdx) +
      '<div class="br5-row">' +
        '<button type="button" class="br5-btn" data-act="prev">&#9664; Prev</button>' +
        '<button type="button" class="br5-btn is-green" data-act="play">' + (timers[key] ? "&#9208; Pause Tour" : "&#9654; Play Timeline") + '</button>' +
        '<button type="button" class="br5-btn" data-act="next">Next &#9654;</button>' +
        '<button type="button" class="br5-btn" data-act="overview">' + esc(data.overview.label) + '</button>' +
        '<span class="br5-badge is-amber">Step ' + (activeIdx + 1) + ' / ' + data.milestones.length + '</span>' +
      '</div>' +
      '<div class="br5-card br5-d11-step" style="border-color:' + esc(m.color) + ';">' +
        '<div class="br5-row br5-d11-heading" style="justify-content:space-between;">' +
          '<strong style="color:#f8fafc;font-size:13.5px;">' + esc(m.dateLabel + " — " + m.name) + '</strong>' +
          '<span class="br5-badge is-amber">' + esc(m.verseLabel) + '</span>' +
        '</div>' +
        '<div class="br5-d11-compare">' +
          '<div class="br5-col-scripture br5-d11-col">' +
            '<div class="br5-col-label">Scripture (Daniel 11)</div>' +
            '<div class="br5-d11-ref">' + esc(m.verseLabel) + ' · KJV</div>' +
            '<div class="br5-d11-when">Given to Daniel c. 536 BC</div>' +
            '<blockquote class="br5-d11-quote">' + esc(m.verseText) + '</blockquote>' +
            '<p>' + esc(m.scripture) + '</p>' +
          '</div>' +
          '<div class="br5-col-josephus br5-d11-col">' +
            '<div class="br5-col-label">Verified History</div>' +
            '<div class="br5-d11-ref br5-d11-history-date">' + esc(m.dateLabel) + '</div>' +
            '<div class="br5-d11-meta"><b>Rulers:</b> ' + esc(m.rulers) + '</div>' +
            '<div class="br5-d11-meta"><b>Location:</b> ' + esc(m.place) + '</div>' +
            '<p>' + esc(m.history) + '</p>' +
          '</div>' +
        '</div>' +
        (m.extraNote ? '<div class="br5-d11-extra" style="border-left-color:' + esc(m.color) + ';">' + esc(m.extraNote) + '</div>' : '') +
        (m.visuals && m.visuals.length ? '<div class="brp-d11"><div class="bru-list-title">Rulers &amp; Historical Evidence</div>' + prophecyGallery(m.visuals, "brp-rulers") + '</div>' : '') +
        buildStepPic70w(m) +
        '<div class="br5-row">' + refs(m.refs) + '</div>' +
      '</div>' +
      '<div class="br5-card br5-d11-summary">' +
        '<div class="br5-row" style="justify-content:space-between;">' +
          '<strong style="color:#f8fafc;font-size:13.5px;">Scripture vs. History Summary Table</strong>' +
          '<button type="button" class="br5-btn" data-act="summary" aria-expanded="' + (summaryOpen ? "true" : "false") + '">' + (summaryOpen ? "Hide Table" : "Show Table") + '</button>' +
        '</div>' +
        '<div class="br5-d11-table-wrap"' + (summaryOpen ? '' : ' hidden') + '>' +
          '<table class="br5-d11-table">' +
            '<thead><tr><th scope="col">Scripture</th><th scope="col">Verified History</th></tr></thead>' +
            '<tbody>' + data.milestones.map(function (item, idx) {
              return '<tr class="' + (idx === activeIdx ? "is-selected" : "") + '" data-pick="' + idx + '" role="button" tabindex="0" aria-label="' + esc(item.dateLabel + " — " + item.name) + '"' + (idx === activeIdx ? ' aria-current="step"' : '') + '>' +
                '<td><div class="brp-table-cell">' + (item.visuals && item.visuals[0] ? '<img class="brp-thumb brp-' + esc(item.visuals[0].kind || "art") + '" src="' + esc(item.visuals[0].src) + '" alt="' + esc(item.visuals[0].caption) + '" title="' + esc(item.visuals[0].caption) + '" width="44" height="44" loading="lazy" decoding="async">' : '') +
                '<div><strong class="br5-d11-ref">' + esc(item.step + ". " + item.verseLabel) + '</strong><div>' + esc(item.shortScripture) + '</div></div></div></td>' +
                '<td><strong class="br5-d11-history-date">' + esc(item.dateLabel) + '</strong><div>' + esc(item.shortHistory) + '</div></td>' +
              '</tr>';
            }).join("") + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>' +
      data.notes.map(function (n) {
        return '<div class="br5-separate-periods br5-d11-note">' +
          '<div class="br5-separate-title">' + esc(n.title) + '</div>' +
          n.paragraphs.map(function (para) {
            return '<p>' + (para.label ? '<strong>' + esc(para.label) + ':</strong> ' : '') + esc(para.text) + '</p>';
          }).join("") +
          '<div class="br5-row br5-separate-refs">' + refs(n.refs) + '</div>' +
        '</div>';
      }).join("") +
      '<div class="br5-note">' + esc(data.credit) + '</div>';
  }

  function openProphecy1260(key) {
    var def = LAYER_DEFS.filter(function (d) { return d.key === key; })[0];
    close1260Layer(key);
    var state = { closed: false, unbind: null };
    prophecy1260State[key] = state;
    var p = createPanel(key, def.name, {
      wide: true,
      onClose: function () {
        close1260Layer(key);
        if (root.GsaExtraLayers && root.GsaExtraLayers.isOn && root.GsaExtraLayers.isOn(key)) {
          root.GsaExtraLayers.setActive(key, false);
        }
      }
    });

    return fetchJson((key === "bp-daniel-11-north-south" ? "/bible-release5/data/prophecy-daniel11.json?v=" + UNIFIED_VERSION : "/bible-release5/data/prophecy-1260.json?v=bh20261227i-335")).then(function (all) {
      if (state.closed) return { count: 0 };
      var data = all[key];
      var activeIdx = 0;
      var prevIdx = 0;

      function mark(ent, idx) {
        if (ent) ent._p1260 = { key: key, idx: idx };
        return ent;
      }

      function renderGlobe() {
        clearEntities(key);
        var Cesium = root.Cesium;
        if (!Cesium) return;
        (data.routes || []).forEach(function (rt) {
          var flat = [];
          rt.points.forEach(function (pt) { flat.push(pt[0], pt[1]); });
          var active = rt.to === activeIdx;
          var col = Cesium.Color.fromCssColorString(active ? "#fde047" : (rt.color || "#f59e0b"));
          if (key === "bp-daniel-11-north-south" && !active) col = col.withAlpha(0.28);
          addEntity(key, {
            name: rt.name + " (" + rt.dateLabel + ")",
            polyline: {
              positions: Cesium.Cartesian3.fromDegreesArray(flat),
              width: active ? 5 : 3.2,
              material: new Cesium.PolylineGlowMaterialProperty({ glowPower: 0.24, color: col }),
              clampToGround: true
            },
            description: "<div style='font-family:sans-serif;line-height:1.45'><b>" + esc(rt.name) + "</b> (" + esc(rt.dateLabel) + ")<br/>" + esc(rt.desc) + "</div>"
          });
        });

        data.milestones.forEach(function (m, idx) {
          var pins = [{
            name: m.step + ". " + m.shortLabel,
            dateLabel: m.dateLabel,
            lat: m.lat,
            lon: m.lon,
            labelOffset: m.labelOffset
          }].concat((m.secondary || []).map(function (s) {
            return {
              name: m.step + ". " + s.name,
              dateLabel: s.dateLabel,
              lat: s.lat,
              lon: s.lon,
              labelOffset: s.labelOffset
            };
          }));
          pins.forEach(function (pin, pinIdx) {
            var active = idx === activeIdx;
            var off = pin.labelOffset || [0, -16];
            var showLabel = true;
            if (key === "bp-daniel-11-north-south" && !active) {
              // Keep every dated pin, but avoid stacking labels at shared cities.
              if (pinIdx > 0) return;
              var near = function (q) { return Math.abs(q.lat - pin.lat) < 0.8 && Math.abs(q.lon - pin.lon) < 0.8; };
              var current = data.milestones[activeIdx];
              if ([current].concat(current.secondary || []).some(near)) showLabel = false;
              if (data.milestones.slice(0, idx).some(near)) showLabel = false;
            }
            var ent = addEntity(key, {
              name: pin.name + " · " + pin.dateLabel,
              position: Cesium.Cartesian3.fromDegrees(pin.lon, pin.lat, 120),
              point: {
                pixelSize: active ? 16 : 11,
                color: Cesium.Color.fromCssColorString(m.color),
                outlineColor: Cesium.Color.fromCssColorString(active ? "#fde047" : "#ffffff"),
                outlineWidth: active ? 3 : 2,
                disableDepthTestDistance: Number.POSITIVE_INFINITY
              },
              label: {
                text: pin.name + " (" + pin.dateLabel + ")",
                show: showLabel,
                font: "700 11px system-ui, sans-serif",
                fillColor: Cesium.Color.fromCssColorString(active ? "#fde047" : "#f8fafc"),
                outlineColor: Cesium.Color.BLACK,
                outlineWidth: 3,
                style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                pixelOffset: new Cesium.Cartesian2(off[0], off[1]),
                disableDepthTestDistance: Number.POSITIVE_INFINITY
              },
              description: "<div style='font-family:sans-serif;line-height:1.45'><b>" + esc(pin.name) + "</b> (" + esc(pin.dateLabel) + ")<br/>" +
                "Scripture: <b>" + esc((m.refs || []).join("; ")) + "</b><br/>" + esc(m.summary) + "</div>"
            });
            mark(ent, idx);
          });
        });
        var v = resolveViewer(null);
        if (v && v.scene && v.scene.requestRender) v.scene.requestRender();
      }

      function focusMilestone(idx, doFly) {
        if (state.closed || !isFinite(idx)) return;
        var nextIdx = Math.max(0, Math.min(data.milestones.length - 1, idx));
        if (nextIdx !== activeIdx) prevIdx = activeIdx;
        activeIdx = nextIdx;
        renderGlobe();
        renderUi();
        if (doFly) {
          var m = data.milestones[activeIdx];
          flyTo(m.lat, m.lon, m.height || 750000, 1.05);
        }
      }

      function renderUi() {
        var m = data.milestones[activeIdx];
        var rule = data.rule;
        var scroll = p.body.scrollTop;
        var oldWrap = p.body.querySelector(".br5-70w-svg-wrap");
        var chartScroll = oldWrap ? oldWrap.scrollLeft : 0;
        var html;
        if (key === "bp-daniel-11-north-south") {
          html = buildDaniel11Html(data, def, activeIdx, prevIdx, key, state.summaryOpen !== false);
        } else {
          html =
          '<div class="br5-card" style="border-color:' + esc(def.color) + ';">' +
            '<div class="br5-note" style="color:#e2e8f0;line-height:1.45;">' + esc(data.intro) + '</div>' +
            '<div class="br5-note" style="color:#fde68a;margin-top:5px;line-height:1.45;">' + esc(data.separation) + '</div>' +
          '</div>' +
          '<div class="br5-70w-math-banner">' +
            '<div class="br5-row" style="justify-content:space-between;">' +
              '<strong style="color:#fde047;">' + esc(rule.title) + '</strong>' +
              '<div class="br5-row">' +
                rule.refs.map(function (r) {
                  return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">' + esc(r) + '</button>';
                }).join("") +
              '</div>' +
            '</div>' +
            '<div class="br5-note" style="color:#e2e8f0;margin-top:3px;">' + esc(rule.formula) + '</div>' +
            '<div class="br5-70w-math-grid">' +
              rule.breakdown.map(function (b) {
                return '<div class="br5-70w-math-pill" style="border-left-color:' + esc(b.color) + ';">' +
                  '<strong style="color:#f8fafc;">' + esc(b.label) + ':</strong> <span style="color:#cbd5e1;">' + esc(b.calc) + '</span>' +
                  '<div style="color:#94a3b8;font-size:10.5px;">' + esc(b.span) + '</div>' +
                '</div>';
              }).join("") +
            '</div>' +
          '</div>' +
          build1260Svg(data, activeIdx, prevIdx) +
          '<div class="br5-row">' +
            '<button type="button" class="br5-btn" data-act="prev">&#9664; Prev</button>' +
            '<button type="button" class="br5-btn is-green" data-act="play">' + (timers[key] ? "&#9208; Pause Tour" : "&#9654; Play Timeline") + '</button>' +
            '<button type="button" class="br5-btn" data-act="next">Next &#9654;</button>' +
            '<button type="button" class="br5-btn" data-act="overview">' + esc(data.overview.label) + '</button>' +
            '<span class="br5-badge is-amber">Step ' + (activeIdx + 1) + ' / ' + data.milestones.length + '</span>' +
          '</div>' +
          buildSeparatePeriodsNote() +
          '<div class="br5-card" style="border-color:' + esc(m.color) + ';">' +
            '<div class="br5-row" style="justify-content:space-between;">' +
              '<strong style="color:#f8fafc;font-size:13.5px;">' + esc(m.dateLabel + " — " + m.name) + '</strong>' +
              '<span class="br5-badge is-amber">' + esc(m.mathBadge) + '</span>' +
            '</div>' +
            buildHistoricalVisuals(m) +
            buildStepVerse70w(m) +
            '<div class="br5-note" style="color:#fde68a;margin-top:4px;"><b>Prophecy Math:</b> ' + esc(m.mathFormula) + '</div>' +
            '<div class="br5-note" style="color:#94a3b8;margin-top:2px;"><b>Location:</b> ' + esc(m.place) + '</div>' +
            '<p style="margin:6px 0 6px;color:#e2e8f0;line-height:1.45;">' + esc(m.summary) + '</p>' +
            (m.extraNote ? '<div style="padding:7px 9px;border-radius:7px;background:rgba(30,41,59,0.85);border-left:3px solid ' + esc(m.color) + ';color:#cbd5e1;font-size:12px;line-height:1.45;margin-bottom:6px;">' + esc(m.extraNote) + '</div>' : '') +
            buildStepPic70w(m) +
            '<div class="br5-row">' +
              (m.refs || []).map(function (r) {
                return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">&#128214; ' + esc(r) + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +
          (key === "bp-1260-days-first-century" ? buildAbominationNote() : "") +
          '<div class="br5-list">' + data.milestones.map(function (item, idx) {
            return '<div class="br5-item ' + (idx === activeIdx ? "is-selected" : "") + '" data-pick="' + idx + '" role="button" tabindex="0">' +
              '<div class="br5-row" style="justify-content:space-between;">' +
                '<div><span class="br5-swatch" style="background:' + esc(item.color) + ';margin-right:6px;"></span><strong>' + esc(item.dateLabel + " · " + item.shortLabel) + '</strong></div>' +
                '<span class="br5-badge">' + esc(item.mathBadge) + '</span>' +
              '</div>' +
              '<div class="br5-note">' + esc(item.place) + ' · ' + esc((item.refs || []).slice(0, 3).join(", ")) + '</div>' +
            '</div>';
          }).join("") + '</div>' +
          '<div class="br5-note">' + esc(data.credit) + '</div>';
        }

        p.body.innerHTML = html;
        p.body.scrollTop = scroll;
        var wrap = p.body.querySelector(".br5-70w-svg-wrap");
        if (wrap) {
          wrap.scrollLeft = chartScroll;
          if (key === "bp-daniel-11-north-south" && wrap.scrollWidth > wrap.clientWidth) {
            var activeNode = wrap.querySelector(".br5-70w-node.is-active");
            if (activeNode) {
              var wr = wrap.getBoundingClientRect(), nr = activeNode.getBoundingClientRect();
              if (nr.left < wr.left || nr.right > wr.right) {
                wrap.scrollLeft += (nr.left + nr.right) / 2 - (wr.left + wr.right) / 2;
              }
            }
          }
        }
        animate70WeeksSvg(p.body);
        prevIdx = activeIdx;

        p.body.querySelectorAll("[data-ref]").forEach(function (btn) {
          btn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            openVerse(btn.getAttribute("data-ref"));
          });
        });
        p.body.querySelectorAll("[data-p1260-idx], [data-pick]").forEach(function (node) {
          function choose() {
            stopTimer(key);
            var raw = node.hasAttribute("data-p1260-idx") ? node.getAttribute("data-p1260-idx") : node.getAttribute("data-pick");
            focusMilestone(parseInt(raw, 10), true);
          }
          node.addEventListener("click", choose);
          node.addEventListener("keydown", function (ev) {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              choose();
            }
          });
        });
        p.body.querySelectorAll("[data-act]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var act = btn.getAttribute("data-act");
            var len = data.milestones.length;
            if (act === "prev") {
              stopTimer(key);
              focusMilestone((activeIdx + len - 1) % len, true);
            } else if (act === "next") {
              stopTimer(key);
              focusMilestone((activeIdx + 1) % len, true);
            } else if (act === "summary") {
              state.summaryOpen = state.summaryOpen === false;
              renderUi();
            } else if (act === "overview") {
              stopTimer(key);
              renderUi();
              flyTo(data.overview.lat, data.overview.lon, data.overview.height, 1.15);
            } else if (act === "play") {
              if (timers[key]) {
                stopTimer(key);
                renderUi();
              } else {
                timers[key] = setInterval(function () {
                  focusMilestone((activeIdx + 1) % len, true);
                }, 4200);
                renderUi();
              }
            }
          });
        });
      }

      var v = resolveViewer(null);
      if (v && v.scene && v.scene.canvas) {
        var canvas = v.scene.canvas;
        var down = null;
        function onDown(ev) { down = { x: ev.clientX, y: ev.clientY }; }
        function onClick(ev) {
          if (state.closed) return;
          if (down && Math.abs(ev.clientX - down.x) + Math.abs(ev.clientY - down.y) > 8) return;
          var rect = canvas.getBoundingClientRect();
          var Cesium = root.Cesium;
          if (!Cesium) return;
          var pos = new Cesium.Cartesian2(ev.clientX - rect.left, ev.clientY - rect.top);
          var hits = [];
          try { hits = v.scene.drillPick(pos, 10) || []; } catch (_) { hits = []; }
          for (var i = 0; i < hits.length; i++) {
            var ent = hits[i] && hits[i].id;
            if (ent && ent._p1260 && ent._p1260.key === key) {
              stopTimer(key);
              p.root.classList.remove("is-hidden", "is-min");
              focusMilestone(ent._p1260.idx, true);
              break;
            }
          }
        }
        canvas.addEventListener("pointerdown", onDown);
        canvas.addEventListener("click", onClick);
        state.unbind = function () {
          canvas.removeEventListener("pointerdown", onDown);
          canvas.removeEventListener("click", onClick);
          state.unbind = null;
        };
      }

      renderGlobe();
      renderUi();
      flyTo(data.overview.lat, data.overview.lon, data.overview.height, 1.15);
      return { count: data.milestones.length + data.routes.length };
    });
  }

  /* =========================================================================
   * Unified Prophecy Comparisons — Kingdoms of Prophecy & The 1,260 Prophecy
   * ========================================================================= */
  var UNIFIED_1260 = "bp-1260-prophecy";
  var UNIFIED_VERSION = "bh20261227f-332";
  var VIEW_COLORS = { first: "#f97316", historicist: "#a855f7" };

  function unifiedRefs(refs) {
    return (refs || []).map(function (r) {
      return '<button type="button" class="br5-ref-btn" data-ref="' + esc(r) + '">' + esc(r) + '</button>';
    }).join("");
  }

  function unifiedSwitch(view, labels) {
    labels = labels || ["First-Century", "Historicist", "Side by Side"];
    return '<div class="bru-views" role="group" aria-label="Interpretation view">' +
      ["first", "historicist", "both"].map(function (v, i) {
        return '<button type="button" class="bru-view bru-' + v + (view === v ? ' is-active' : '') +
          '" data-uview="' + v + '" aria-pressed="' + (view === v) + '">' + esc(labels[i]) + '</button>';
      }).join("") + '</div>';
  }

  function unifiedLegend() {
    return '<div class="bru-legend"><span><i style="background:' + VIEW_COLORS.first + '"></i>First-Century</span>' +
      '<span><i style="background:' + VIEW_COLORS.historicist + '"></i>Historicist</span></div>';
  }

  function openUnifiedShell(key) {
    var def = LAYER_DEFS.filter(function (d) { return d.key === key; })[0];
    close1260Layer(key);
    var state = { closed: false, unbind: null };
    prophecy1260State[key] = state;
    var p = createPanel(key, def.name, {
      wide: true,
      onClose: function () {
        close1260Layer(key);
        if (root.GsaExtraLayers && root.GsaExtraLayers.isOn && root.GsaExtraLayers.isOn(key)) {
          root.GsaExtraLayers.setActive(key, false);
        }
      }
    });
    p.root.classList.add("bru-panel");
    p.body.onclick = null;
    p.body.onkeydown = null;
    return { p: p, state: state, def: def };
  }

  function bindUnified(key, shell, handler) {
    var p = shell.p, state = shell.state;
    p.body.onclick = function (ev) {
      if (state.closed) return;
      var ref = ev.target.closest("[data-ref]");
      if (ref && p.body.contains(ref)) {
        ev.stopPropagation();
        openVerse(ref.getAttribute("data-ref"));
        return;
      }
      var vb = ev.target.closest("[data-uview]");
      if (vb && p.body.contains(vb)) {
        handler("view:" + vb.getAttribute("data-uview"), vb);
        return;
      }
      var target = ev.target.closest("[data-u]");
      if (target && p.body.contains(target)) handler(target.getAttribute("data-u"), target);
    };
    p.body.onkeydown = function (ev) {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      var target = ev.target.closest('[data-u][role="button"]');
      if (target && p.body.contains(target)) {
        ev.preventDefault();
        handler(target.getAttribute("data-u"), target);
      }
    };
    var v = resolveViewer(null);
    if (v && v.scene && v.scene.canvas) {
      var canvas = v.scene.canvas, down = null;
      function onDown(ev) { down = { x: ev.clientX, y: ev.clientY }; }
      function onClick(ev) {
        if (state.closed) return;
        if (down && Math.abs(ev.clientX - down.x) + Math.abs(ev.clientY - down.y) > 8) return;
        var Cesium = root.Cesium;
        if (!Cesium) return;
        var rect = canvas.getBoundingClientRect();
        var hits = [];
        try { hits = v.scene.drillPick(new Cesium.Cartesian2(ev.clientX - rect.left, ev.clientY - rect.top), 10) || []; } catch (_) {}
        for (var i = 0; i < hits.length; i++) {
          var ent = hits[i] && hits[i].id;
          if (ent && ent._bru && ent._bru.key === key) {
            p.root.classList.remove("is-hidden", "is-min");
            handler(ent._bru.action, null, true);
            break;
          }
        }
      }
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("click", onClick);
      state.unbind = function () {
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("click", onClick);
        state.unbind = null;
      };
    }
  }

  function unifiedRoute(key, rt, color, active) {
    var Cesium = root.Cesium;
    if (!Cesium || !rt.points || rt.points.length < 2) return;
    var flat = [];
    rt.points.forEach(function (pt) { flat.push(pt[0], pt[1]); });
    var col = Cesium.Color.fromCssColorString(color);
    var ent = addEntity(key, {
      name: rt.name + " (" + rt.dateLabel + ")",
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray(flat),
        width: active ? 4.5 : 2.5,
        material: new Cesium.PolylineGlowMaterialProperty({ glowPower: 0.22, color: active ? col : col.withAlpha(0.45) }),
        clampToGround: true
      },
      description: "<div><b>" + esc(rt.name) + "</b> (" + esc(rt.dateLabel) + ")<br/>" + esc(rt.desc || "") + "</div>"
    });
    if (ent) ent._bruDate = { dateLabel: rt.dateLabel, yearStart: rt.yearStart, yearEnd: rt.yearEnd };
    return ent;
  }

  function unifiedPin(key, pin, color, active, action, showLabel, offset) {
    var Cesium = root.Cesium;
    if (!Cesium) return;
    var off = offset || pin.labelOffset || [0, -16];
    var ent = addEntity(key, {
      name: pin.name + " · " + pin.dateLabel,
      position: Cesium.Cartesian3.fromDegrees(pin.lon, pin.lat, 120),
      point: {
        pixelSize: active ? 14 : 10,
        color: Cesium.Color.fromCssColorString(color),
        outlineColor: Cesium.Color.fromCssColorString(active ? "#fde047" : "#ffffff"),
        outlineWidth: active ? 3 : 1.5,
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      },
      label: {
        text: maybeHebrew(pin.name) + " (" + pin.dateLabel + ")",
        show: showLabel !== false,
        font: "700 11px system-ui, sans-serif",
        fillColor: Cesium.Color.fromCssColorString(active ? "#fde047" : "#f8fafc"),
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(off[0], off[1]),
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      },
      description: "<div><b>" + esc(pin.name) + "</b> (" + esc(pin.dateLabel) + ")<br/>" +
        (pin.scripture ? "Scripture: <b>" + esc(pin.scripture) + "</b><br/>" : "") +
        esc(pin.desc || pin.summary || "") + "</div>"
    });
    if (ent) {
      ent._bru = { key: key, action: action };
      ent._bruDate = { dateLabel: pin.dateLabel, yearStart: pin.yearStart, yearEnd: pin.yearEnd };
    }
    return ent;
  }

  function unifiedRender(p, html) {
    var scroll = p.body.scrollTop;
    var active = document.activeElement;
    var focus = active && p.body.contains(active) ? (active.getAttribute("data-u") || active.getAttribute("data-uview")) : null;
    var focusAttr = active && active.hasAttribute && active.hasAttribute("data-uview") ? "data-uview" : "data-u";
    p.body.innerHTML = html;
    p.body.scrollTop = scroll;
    if (focus) {
      var nodes = p.body.querySelectorAll("[" + focusAttr + "]");
      for (var i = 0; i < nodes.length; i++) {
        if (nodes[i].getAttribute(focusAttr) === focus) {
          try { nodes[i].focus({ preventScroll: true }); } catch (_) {}
          break;
        }
      }
    }
  }

  function unifiedRequestRender() {
    var v = resolveViewer(null);
    if (v && v.scene && v.scene.requestRender) v.scene.requestRender();
  }

  function prophecyGallery(items, extraClass) {
    items = (items || []).filter(Boolean);
    if (!items.length) return "";
    return '<div class="brp-gallery' + (extraClass ? ' ' + extraClass : '') + '">' + items.map(function (im) {
      return '<figure class="brp-figure brp-' + esc(im.kind || "art") + '">' +
        '<img src="' + esc(im.src) + '" alt="' + esc(im.caption) + '" width="' + esc(im.width) + '" height="' + esc(im.height) +
        '" loading="lazy" decoding="async"><figcaption>' + esc(im.caption) + '</figcaption></figure>';
    }).join("") + '</div>';
  }

  function buildKingdomStatue(view, parts, selected) {
    var feetSub = view === "first" ? "Rome & Jerusalem, AD 70" : view === "historicist" ? "Divided Europe & Papal Rome" : "Rome AD 70 / Divided Europe";
    var stoneSub = view === "first" ? "Christ’s Everlasting Kingdom" : view === "historicist" ? "Second Coming of Christ" : "First Coming / Second Coming";
    // Boundaries measured from the 1152 × 1728 photograph, as percentages of its height.
    var bands = [
      { part: "head", top: 0, bottom: 20, title: "Head of Gold", sub: "Babylon", color: "#facc15" },
      { part: "chest", top: 20, bottom: 34, title: "Silver Chest & Arms", sub: "Medo-Persia", color: "#e2e8f0" },
      { part: "belly", top: 34, bottom: 63.5, title: "Bronze Belly & Thighs", sub: "Greece", color: "#fb923c" },
      { part: "legs", top: 63.5, bottom: 83.5, title: "Legs of Iron", sub: "Imperial / Pagan Rome", color: "#cbd5e1" },
      { part: "feet", top: 83.5, bottom: 100, title: "Iron & Clay Feet", sub: feetSub, color: "#fdba74" }
    ];
    var photo = "/bible-release5/img/daniel2-statue.jpg";
    var svg = '<div class="bru-photo-stage" role="group" aria-label="Interactive statue of Daniel 2">' +
      '<div class="bru-photo"><img class="bru-photo-base" src="' + photo + '" width="960" height="1440" alt="Daniel 2 statue: gold head, silver chest and arms, bronze belly and thighs, iron legs, and iron and clay feet">';
    bands.forEach(function (b) {
      var on = parts.indexOf(b.part) !== -1;
      var label = b.title + " — " + b.sub;
      if (on) {
        svg += '<div class="bru-photo-glow-wrap" aria-hidden="true" style="--metal:' + b.color + '"><img class="bru-photo-glow" src="/bible-release5/img/daniel2-statue-highlight.webp" width="960" height="1440" alt="" style="clip-path:inset(' + b.top + '% 0 ' + (100 - b.bottom) + '% 0)"></div>';
      }
      svg += '<button type="button" class="bru-photo-band bru-photo-' + b.part + (on ? ' is-lit' : '') + '" data-u="statue:' + b.part +
        '" aria-label="' + esc(label) + '" aria-pressed="' + on + '" title="' + esc(label) + '" style="--metal:' + b.color +
        ';top:' + b.top + '%;height:' + (b.bottom - b.top) + '%"></button>';
      svg += '<button type="button" class="bru-photo-label' + (on ? ' is-lit' : '') + '" data-u="statue:' + b.part +
        '" tabindex="-1" aria-hidden="true" style="--metal:' + b.color + ';top:' + (b.part === "feet" ? 86.5 : (b.top + b.bottom) / 2) + '%"><strong>' +
        esc(b.title) + '</strong><small>' + esc(b.sub) + '</small></button>';
    });
    var stoneOn = parts.indexOf("stone") !== -1;
    svg += '</div><button type="button" class="bru-photo-stone' + (stoneOn ? ' is-lit' : '') +
      '" data-u="statue:stone" aria-pressed="' + stoneOn + '" aria-label="The Stone — Everlasting Kingdom">' +
      '<span class="bru-stone-icon" aria-hidden="true"></span><span><strong>The Stone — Everlasting Kingdom</strong><small>' +
      esc(stoneSub) + '</small></span></button></div>';

    var badges = '<div class="bru-statue-badges">';
    if (view === "first" || view === "both") {
      badges += '<button type="button" class="bru-indicator bru-first' + (selected.indexOf("jerusalem") !== -1 ? ' is-lit' : '') +
        '" data-u="indicator:jerusalem">Imperial Rome / AD 70 Jerusalem</button>';
    }
    if (view === "historicist" || view === "both") {
      badges += '<button type="button" class="bru-indicator bru-historicist' + (selected.indexOf("papal") !== -1 ? ' is-lit' : '') +
        '" data-u="indicator:papal">Papal Rome / Rev 13–18</button>';
    }
    badges += '</div>';
    return '<div class="bru-statue-wrap">' + svg + badges + '<div class="br5-note bru-center">Select any part of the statue to go to its kingdom.</div></div>';
  }

  function openUnifiedKingdoms(key) {
    var shell = openUnifiedShell(key), p = shell.p, state = shell.state;
    return fetchJson("/bible-release5/data/prophecy-kingdoms-unified.json?v=" + UNIFIED_VERSION).then(function (data) {
      if (state.closed) return { count: 0 };
      var view = "first", chapter = "all";
      var sel = { first: "babylon", historicist: "babylon" };
      var detail = -1, lastView = "first", extraPin = null;

      function activeViews() { return view === "both" ? ["first", "historicist"] : [view]; }
      function entry(v, id, ch) {
        var o = data.overrides[v] && data.overrides[v][id];
        if (o && o[ch]) return o[ch];
        return data.stops[id].chapters[ch] || null;
      }
      function relevant(v, id) {
        return chapter === "all" || !!entry(v, id, chapter);
      }
      function visible(v) {
        return data.views[v].stops.filter(function (id) { return relevant(v, id); });
      }
      function counterpart(id, from, to) {
        if (from === to) return id;
        if (data.views[to].stops.indexOf(id) !== -1) return id;
        if (id === "jerusalem") return sel.historicist === "papal" ? "papal" : "divided";
        if (id === "divided" || id === "papal") return "jerusalem";
        if (id === "stone-first") return "stone-historicist";
        if (id === "stone-historicist") return "stone-first";
        return data.views[to].stops[0];
      }
      function choose(v, id) {
        sel[v] = id;
        var other = v === "first" ? "historicist" : "first";
        sel[other] = counterpart(id, v, other);
        lastView = v;
        detail = -1;
        extraPin = null;
      }
      function statueTarget(v, part) {
        var map = { head: "babylon", chest: "persia", belly: "greece", legs: "rome",
          feet: v === "first" ? "jerusalem" : "divided",
          stone: v === "first" ? "stone-first" : "stone-historicist" };
        if (part === "feet" && v === "historicist" && chapter !== "all" && !relevant(v, "divided") && relevant(v, "papal")) return "papal";
        return map[part];
      }
      function flyCurrent(v) {
        v = v || (view === "both" ? lastView : view);
        if (detail >= 0) {
          var d = data.daniel11[detail];
          flyTo(d.lat, d.lon, d.height, 1.1);
          return;
        }
        var s = data.stops[sel[v]];
        flyTo(s.camera.lat, s.camera.lon, s.camera.height, 1.1);
      }

      function renderGlobe() {
        clearEntities(key);
        var Cesium = root.Cesium;
        if (!Cesium) return;
        var drawnTerr = {}, drawnRoutes = {}, placed = [];
        activeViews().forEach(function (v) {
          var id = sel[v], s = data.stops[id];
          var both = view === "both";
          var shared = ["babylon", "persia", "greece", "rome"].indexOf(id) !== -1;
          var color = both && !shared ? VIEW_COLORS[v] : s.color;
          var d = detail >= 0 ? data.daniel11[detail] : null;

          if (!d) {
            s.territories.forEach(function (t) {
              var tk = t.id || t.name;
              if (drawnTerr[tk]) return;
              drawnTerr[tk] = true;
              var copy = Object.assign({}, t);
              if (both && !shared) copy.color = VIEW_COLORS[v];
              drawTerritory(key, copy);
            });
          }

          data.routes[v].forEach(function (rt) {
            if (chapter !== "all" && (!relevant(v, rt.from) || !relevant(v, rt.to))) return;
            var rk = rt.from + ">" + rt.to;
            if (drawnRoutes[rk]) return;
            drawnRoutes[rk] = true;
            unifiedRoute(key, rt, both ? VIEW_COLORS[v] : data.stops[rt.to].color, !d && rt.to === id);
          });

          var routes = d ? d.routes : s.routes;
          routes.forEach(function (rt) {
            var rk = "in:" + id + ":" + rt.name;
            if (drawnRoutes[rk]) return;
            drawnRoutes[rk] = true;
            unifiedRoute(key, rt, color, true);
          });

          var pins = d ? d.pins : s.pins;
          pins.forEach(function (pin, i) {
            var pk = id + ":" + i;
            if (drawnRoutes[pk]) return;
            drawnRoutes[pk] = true;
            var near = placed.some(function (q) {
              return Math.abs(q.lat - pin.lat) < 0.65 && Math.abs(q.lon - pin.lon) < 0.65;
            });
            placed.push(pin);
            unifiedPin(key, pin, color, i === 0, "pin:" + v + ":" + i, !near);
          });
          if (extraPin) {
            unifiedPin(key, extraPin, VIEW_COLORS[v], true, "noop", true);
          }
        });
        unifiedRequestRender();
      }

      function timeline(v) {
        var ids = visible(v);
        var html = '<div class="bru-timeline" aria-label="' + esc(data.views[v].name) + ' timeline">';
        if (view === "both") html += '<div class="bru-col-title bru-text-' + v + '">' + esc(data.views[v].name) + '</div>';
        ids.forEach(function (id, i) {
          var s = data.stops[id];
          var on = sel[v] === id;
          html += '<button type="button" class="bru-stop' + (on ? ' is-selected' : '') + '" data-u="stop:' + v + ':' + id +
            '" aria-pressed="' + on + '" style="--stop:' + esc(view === "both" && i >= 0 && ["jerusalem","divided","papal","stone-first","stone-historicist"].indexOf(id) !== -1 ? VIEW_COLORS[v] : s.color) + '">' +
            '<span class="bru-dot"></span>' + thumb(s.visuals) + '<span><strong>' + esc(view === "both" ? s.short : s.name) + '</strong><small>' + esc(s.dateLabel) + '</small></span></button>';
        });
        return html + '</div>';
      }

      function visuals(keys) {
        return (keys || []).map(function (k) { return data.visuals && data.visuals[k]; }).filter(Boolean);
      }
      function thumb(keys) {
        var im = visuals(keys)[0];
        return im ? '<img class="brp-thumb brp-' + esc(im.kind || "art") + '" src="' + esc(im.src) + '" alt="" width="44" height="44" loading="lazy" decoding="async">' : "";
      }
      function entryHtml(ch, e) {
        var c = data.chapters.filter(function (x) { return x.id === ch; })[0];
        return '<div class="bru-entry"><div class="bru-entry-head"><strong>' + esc(c ? c.name : ch) + '</strong><span>' + esc(e.label) + '</span></div>' +
          prophecyGallery(visuals(e.visuals), "brp-verse") +
          '<div class="bru-scripture"><b>Scripture</b><q>' + esc(e.quote) + '</q>' +
          (e.scripture ? '<p>' + esc(e.scripture) + '</p>' : '') + '</div>' +
          '<div class="bru-history"><b>History</b><p>' + esc(e.history) + '</p></div>' +
          '<div class="br5-row">' + unifiedRefs(e.refs) + '</div></div>';
      }

      function details(v) {
        var id = sel[v], s = data.stops[id], vd = data.views[v];
        var html = '<section class="bru-detail bru-border-' + v + '">' +
          '<div class="bru-col-title bru-text-' + v + '">' + esc(vd.name) + '</div>' +
          '<div class="br5-note">' + esc(vd.subtitle) + '</div>' +
          '<h3>' + esc(s.name) + '</h3><span class="br5-badge is-amber">' + esc(s.dateLabel) + '</span>';

        if (detail >= 0) {
          var d = data.daniel11[detail];
          html += '<h4>Scripture vs. History — ' + esc(d.name) + ' (' + esc(d.dateLabel) + ')</h4>' + entryHtml("dan11", d.entry);
        } else {
          html += prophecyGallery(visuals(s.visuals), "brp-kingdom") + '<p class="bru-summary">' + esc(s.history) + '</p><h4>Scripture vs. History</h4>';
          var chs = chapter === "all" ? data.chapters.slice(1).map(function (c) { return c.id; }) : [chapter];
          var count = 0;
          chs.forEach(function (ch) {
            var e = entry(v, id, ch);
            if (e) { html += entryHtml(ch, e); count++; }
          });
          if (!count) html += '<p class="br5-note">This chapter does not describe a separate event for this stop in this view.</p>';
        }

        if (id === "jerusalem" && (chapter === "all" || chapter === "rev17")) {
          html += '<div class="bru-list-title">The Seven Kings — Revelation 17:10</div><ol class="bru-kings">' +
            data.caesars.map(function (c) {
              return '<li class="' + (c.n === 6 ? 'is-current' : '') + '"><b>' + esc(c.name) + '</b><span>' + esc(c.dateLabel) + '</span><em>' + esc(c.status) + '</em></li>';
            }).join("") + '</ol>';
        }
        if (id === "papal" && (chapter === "all" || chapter === "rev17")) {
          html += '<div class="bru-list-title">The Seven Heads — Revelation 17:9–10</div><ol class="bru-kings">' +
            data.sevenHeads.map(function (h, i) {
              return '<li><button type="button" data-u="head:' + i + '"><b>' + esc(h.name) + '</b><span>' + esc(h.dateLabel) + '</span></button></li>';
            }).join("") + '</ol>';
        }

        var pins = detail >= 0 ? data.daniel11[detail].pins : s.pins;
        html += '<div class="bru-list-title">Dated Map Locations</div><div class="bru-pins">' +
          pins.map(function (pin, i) {
            return '<button type="button" class="br5-btn" data-u="pin:' + v + ':' + i + '">' + esc(pin.name) + ' <span class="bru-pin-date">' + esc(pin.dateLabel) + '</span></button>';
          }).join("") + '</div>';
        if (s.territories.length && detail < 0) {
          html += '<details class="bru-territories"><summary>Territories shown on the map</summary><ul>' +
            s.territories.map(function (t) { return '<li>' + esc(t.name) + (t.name.indexOf(t.dateLabel) === -1 ? ' (' + esc(t.dateLabel) + ')' : '') + '</li>'; }).join("") +
            '</ul></details>';
        }
        return html + '</section>';
      }

      function renderUi() {
        var vs = activeViews();
        var selected = vs.map(function (v) { return sel[v]; });
        var parts = selected.map(function (id) { return data.stops[id].part; });
        var html = '<div class="bru-controls"><div class="bru-chapters" role="group" aria-label="Chapter filter">' +
          data.chapters.map(function (c) {
            return '<button type="button" class="bru-pill' + (chapter === c.id ? ' is-active' : '') + '" data-u="chapter:' + c.id +
              '" aria-pressed="' + (chapter === c.id) + '">' + esc(c.name) + '</button>';
          }).join("") + '</div>' + unifiedSwitch(view) + '</div>';

        html += '<div class="bru-overview"><div class="br5-card bru-statue-card">' + buildKingdomStatue(view, parts, selected) + '</div>' +
          '<div class="br5-card bru-timeline-card"><div class="bru-heading"><strong>Kingdom Timeline</strong><div class="br5-row">' +
          '<button type="button" class="br5-btn" data-u="prev" aria-label="Previous kingdom">&#9664;</button>' +
          '<button type="button" class="br5-btn" data-u="next" aria-label="Next kingdom">&#9654;</button></div></div>' +
          (view === "both" ? '<div class="bru-two">' + timeline("first") + timeline("historicist") + '</div>' : timeline(view)) +
          (view === "both" ? unifiedLegend() + '<div class="br5-note">Shared ancient kingdoms retain their statue colors on the map.</div>' : '') +
          '<p class="br5-note">' + esc(data.intro) + '</p></div></div>';

        if (chapter === "dan11") {
          html += '<div class="br5-card"><div class="bru-heading"><strong>Daniel 11 — Eight Detailed Stops (539–164 BC)</strong></div>' +
            '<div class="bru-d11">' + data.daniel11.map(function (d, i) {
              return '<button type="button" class="bru-stop' + (detail === i ? ' is-selected' : '') + '" style="--stop:#14b8a6" data-u="d11:' + i + '">' + thumb(d.entry.visuals) + '<span><strong>' +
                esc((i + 1) + ". " + d.name) + '</strong><small>' + esc(d.dateLabel + " · " + d.entry.label) + '</small></span></button>';
            }).join("") + '</div></div>';
        }
        html += view === "both" ? '<div class="bru-two bru-comparison">' + details("first") + details("historicist") + '</div>' : details(view);
        html += '<div class="br5-note">' + esc(data.credit) + '</div>';
        unifiedRender(p, html);
      }

      function update(fly, v) {
        renderGlobe();
        renderUi();
        if (fly) flyCurrent(v);
      }

      function handler(action, target, fromMap) {
        var a = action.split(":");
        if (a[0] === "chapter") {
          chapter = a[1];
          detail = -1; extraPin = null;
          var changed = false;
          ["first", "historicist"].forEach(function (v) {
            var ids = visible(v);
            if (ids.length && ids.indexOf(sel[v]) === -1) {
              // Start Revelation filters at the stop where that chapter's main subject appears.
              var preferred = ids[0];
              if (chapter === "rev13" || chapter === "rev17" || chapter === "rev18") {
                preferred = v === "first" ? "jerusalem" : "papal";
                if (ids.indexOf(preferred) === -1) preferred = ids[0];
              }
              sel[v] = preferred;
              changed = true;
            }
          });
          if (view !== "both") {
            var other = view === "first" ? "historicist" : "first";
            sel[other] = counterpart(sel[view], view, other);
          }
          update(changed);
        } else if (a[0] === "view") {
          var next = a[1];
          if (view !== "both" && next !== "both") {
            var id = counterpart(sel[view], view, next);
            sel[next] = id;
          } else if (view === "both" && next !== "both") {
            // Keep the selection already shown in that column.
          } else if (view !== "both" && next === "both") {
            var o = view === "first" ? "historicist" : "first";
            sel[o] = counterpart(sel[view], view, o);
            lastView = view;
          }
          view = next;
          extraPin = null;
          update(true);
        } else if (a[0] === "stop") {
          choose(a[1], a[2]);
          update(true, a[1]);
        } else if (a[0] === "statue" || a[0] === "indicator") {
          var base = view === "both" ? (a[0] === "indicator" ? (a[1] === "papal" ? "historicist" : "first") : lastView) : view;
          var targetId = a[0] === "indicator" ? a[1] : statueTarget(base, a[1]);
          if (a[0] === "indicator" && view !== "both") {
            // The indicator always belongs to the displayed view.
            base = view;
          }
          choose(base, targetId);
          if (a[0] === "statue" && view === "both") {
            sel.first = statueTarget("first", a[1]);
            sel.historicist = statueTarget("historicist", a[1]);
          }
          if (!activeViews().some(function (v) { return relevant(v, sel[v]); })) chapter = "all";
          update(true, base);
        } else if (a[0] === "prev" || a[0] === "next") {
          var v = view === "both" ? lastView : view;
          var ids = visible(v);
          var idx = ids.indexOf(sel[v]);
          idx = (idx + (a[0] === "next" ? 1 : -1) + ids.length) % ids.length;
          choose(v, ids[idx]);
          update(true, v);
        } else if (a[0] === "d11") {
          var di = Number(a[1]), d = data.daniel11[di];
          choose(view === "both" ? lastView : view, d.stop);
          detail = di;
          update(true);
        } else if (a[0] === "pin") {
          var pv = a[1], pi = Number(a[2]);
          var pins = detail >= 0 ? data.daniel11[detail].pins : data.stops[sel[pv]].pins;
          var pin = pins[pi];
          if (pin) flyTo(pin.lat, pin.lon, 1300000, 1.0);
        } else if (a[0] === "head") {
          var h = data.sevenHeads[Number(a[1])];
          extraPin = { name: h.n + ". " + h.name + " — " + h.place, lat: h.lat, lon: h.lon, dateLabel: h.dateLabel,
            yearStart: h.yearStart, yearEnd: h.yearEnd, scripture: "Revelation 17:9-10", desc: "Historicist reading of the seven heads." };
          renderGlobe();
          flyTo(h.lat, h.lon, 2200000, 1.0);
        }
      }

      bindUnified(key, shell, handler);
      return finishUnifiedKingdoms();

      function finishUnifiedKingdoms() {
        renderGlobe();
        renderUi();
        flyCurrent();
        return { count: Object.keys(data.stops).length };
      }
    });
  }
  function openUnified1260(key) {
    var shell = openUnifiedShell(key), p = shell.p, state = shell.state;
    return fetchJson("/bible-release5/data/prophecy-1260.json?v=bh20261227i-335").then(function (all) {
      if (state.closed) return { count: 0 };
      var sets = { first: all["bp-1260-days-first-century"], historicist: all["bp-1260-years-historicist"] };
      var view = "first", idx = { first: 0, historicist: 0 }, lastView = "first";

      function activeViews() { return view === "both" ? ["first", "historicist"] : [view]; }

      function renderGlobe() {
        clearEntities(key);
        if (!root.Cesium) return;
        var placed = [];
        activeViews().forEach(function (v) {
          var data = sets[v];
          data.routes.forEach(function (rt) {
            unifiedRoute(key, rt, view === "both" ? VIEW_COLORS[v] : rt.color, rt.to === idx[v]);
          });
        });
        // Draw the selected stops first so their labels take priority.
        var queue = [];
        activeViews().forEach(function (v) {
          sets[v].milestones.forEach(function (m, i) {
            var color = view === "both" ? VIEW_COLORS[v] : m.color;
            var prefix = view === "both" ? (v === "first" ? "Days " : "Years ") : "";
            var pins = [{ name: prefix + m.step + ". " + m.shortLabel, dateLabel: m.dateLabel, lat: m.lat, lon: m.lon,
              yearStart: m.yearStart, yearEnd: m.yearEnd, labelOffset: m.labelOffset, scripture: (m.refs || []).join("; "), desc: m.summary }]
              .concat((m.secondary || []).map(function (s) {
                return Object.assign({}, s, { name: prefix + m.step + ". " + s.name, scripture: (m.refs || []).join("; "), desc: m.summary });
              }));
            pins.forEach(function (pin) {
              queue.push({ pin: pin, color: color, active: i === idx[v], action: "pick:" + v + ":" + i, v: v });
            });
          });
        });
        queue.sort(function (a, b) { return Number(b.active) - Number(a.active); });
        queue.forEach(function (q) {
          var near = placed.some(function (o) {
            return o.v === q.v && Math.abs(o.pin.lat - q.pin.lat) < 0.12 && Math.abs(o.pin.lon - q.pin.lon) < 0.12;
          });
          placed.push(q);
          var off = q.pin.labelOffset || [0, -16];
          if (view === "both" && q.v === "historicist") off = [0, 20];
          unifiedPin(key, q.pin, q.color, q.active, q.action, !near, off);
        });
        unifiedRequestRender();
      }

      function milestoneDetail(v) {
        var m = sets[v].milestones[idx[v]];
        var color = view === "both" ? VIEW_COLORS[v] : m.color;
        return '<div class="bru-entry bru-1260-detail" style="border-left:3px solid ' + esc(color) + '">' +
          '<div class="bru-entry-head"><strong>' + esc(m.dateLabel + " — " + m.name) + '</strong></div>' +
          '<span class="br5-badge is-amber">' + esc(m.mathBadge) + '</span>' +
          buildHistoricalVisuals(m) +
          buildStepVerse70w(m) +
          '<div class="br5-note"><b>Prophecy Math:</b> ' + esc(m.mathFormula) + '</div>' +
          '<div class="br5-note"><b>Location:</b> ' + esc(m.place) + '</div>' +
          '<p class="bru-summary">' + esc(m.summary) + '</p>' +
          (m.extraNote ? '<p class="br5-note">' + esc(m.extraNote) + '</p>' : '') +
          buildStepPic70w(m) +
          '<div class="br5-row">' + unifiedRefs(m.refs) + '</div></div>';
      }

      function column(v) {
        var data = sets[v], rule = data.rule;
        var color = VIEW_COLORS[v];
        var html = '<section class="bru-detail bru-border-' + v + '">' +
          '<div class="bru-col-title bru-text-' + v + '">' + esc(data.title) + '</div>' +
          '<p class="bru-summary">' + esc(data.intro) + '</p>' +
          '<div class="bru-entry"><strong>' + esc(rule.title) + '</strong><p class="bru-summary">' + esc(rule.formula) + '</p>' +
          '<div class="br5-row">' + unifiedRefs(rule.refs) + '</div>' +
          '<div class="bru-math">' + rule.breakdown.map(function (b) {
            return '<div style="border-left-color:' + esc(b.color) + '"><b>' + esc(b.label) + ':</b> ' + esc(b.calc) +
              '<div class="br5-note">' + esc(b.span) + '</div></div>';
          }).join("") + '</div></div>';

        if (view !== "both") html += build1260Svg(data, idx[v], idx[v]).replace(/data-p1260-idx="(\d+)"/g, 'data-u="pick:' + v + ':$1"');

        html += '<div class="bru-heading"><strong>Timeline</strong><button type="button" class="br5-btn" data-u="overview:' + v + '">' + esc(data.overview.label) + '</button></div>';
        html += '<div class="bru-timeline">' + data.milestones.map(function (m, i) {
          var c = view === "both" ? color : m.color;
          return '<button type="button" class="bru-stop' + (idx[v] === i ? ' is-selected' : '') + '" style="--stop:' + esc(c) +
            '" data-u="pick:' + v + ':' + i + '" aria-pressed="' + (idx[v] === i) + '"><span class="bru-dot"></span>' + buildHistoricalThumb(m) + '<span><strong>' +
            esc(m.step + ". " + m.dateLabel + " · " + m.shortLabel) + '</strong><small>' + esc(m.place) + ' · ' + esc(m.mathBadge) + '</small></span></button>';
        }).join("") + '</div>';
        html += milestoneDetail(v);
        if (v === "first") html += buildAbominationNote();
        html += '<div class="br5-note">' + esc(data.credit) + '</div></section>';
        return html;
      }

      function renderUi() {
        var html = '<div class="bru-controls">' +
          unifiedSwitch(view, ["First-Century (AD 67–70)", "Historicist (AD 508–1843)", "Side by Side"]) +
          '<div class="br5-row bru-tour"><button type="button" class="br5-btn" data-u="prev">&#9664; Prev</button>' +
          '<button type="button" class="br5-btn is-green" data-u="play">' + (timers[key] ? "&#9208; Pause Tour" : "&#9654; Play Timeline") + '</button>' +
          '<button type="button" class="br5-btn" data-u="next">Next &#9654;</button>' +
          (view === "both" ? '<button type="button" class="br5-btn" data-u="overview:both">View Both Regions</button>' : '') +
          '</div></div>';
        if (view === "both") html += unifiedLegend();
        html += view === "both" ? '<div class="bru-two bru-comparison">' + column("first") + column("historicist") + '</div>' : column(view);
        html += '<div class="br5-note">Separate period: Daniel 9’s 70th Week (AD 27–34) — Jesus’s ministry, the Cross in AD 31, and Stephen in AD 34. Both interpretations are shown in this layer for comparison.</div>';
        html += buildSeparatePeriodsNote();
        unifiedRender(p, html);
        if (view !== "both") animate70WeeksSvg(p.body);
      }

      function fly(v) {
        var m = sets[v].milestones[idx[v]];
        flyTo(m.lat, m.lon, m.height || 750000, 1.05);
      }
      function overview(v) {
        if (v === "both") flyTo(39, 19, 11500000, 1.15);
        else {
          var o = sets[v].overview;
          flyTo(o.lat, o.lon, o.height, 1.15);
        }
      }
      function step(dir) {
        var v = view === "both" ? lastView : view;
        var n = sets[v].milestones.length;
        idx[v] = (idx[v] + dir + n) % n;
        renderGlobe(); renderUi(); fly(v);
      }
      function handler(action) {
        var a = action.split(":");
        if (a[0] === "play") {
          if (timers[key]) stopTimer(key);
          else timers[key] = setInterval(function () { if (!state.closed) step(1); }, 4200);
          renderUi();
          return;
        }
        stopTimer(key);
        if (a[0] === "view") {
          view = a[1];
          if (view !== "both") lastView = view;
          renderGlobe(); renderUi(); overview(view);
        } else if (a[0] === "pick") {
          idx[a[1]] = Number(a[2]);
          lastView = a[1];
          renderGlobe(); renderUi(); fly(a[1]);
        } else if (a[0] === "prev") step(-1);
        else if (a[0] === "next") step(1);
        else if (a[0] === "overview") {
          renderUi();
          overview(a[1]);
        }
      }
      bindUnified(key, shell, handler);
      renderGlobe(); renderUi(); overview(view);
      return { count: sets.first.milestones.length + sets.historicist.milestones.length };
    });
  }


  /* =========================================================================
   * Prophecies Fulfilled by Jesus
   * ========================================================================= */
  var JESUS_PROPHECY_KEY = "bp-jesus-fulfilled-prophecies";

  function openJesusProphecies(key) {
    var shell = openUnifiedShell(key), p = shell.p, state = shell.state;
    return fetchJson("/bible-release5/data/prophecy-jesus-fulfilled.json?v=" + "bh20261227g-333").then(function (data) {
      if (state.closed) return { count: 0 };
      var category = "all", location = "", query = "";
      var cats = {}, locs = {};
      data.categories.forEach(function (c) { cats[c.id] = c; });
      data.locations.forEach(function (l) { locs[l.id] = l; });

      function norm(s) {
        return String(s == null ? "" : s).toLowerCase()
          .replace(/[–—]/g, "-")
          .replace(/[’‘]/g, "'")
          .replace(/\bpsalms\b/g, "psalm")
          .replace(/\b([123])(?:st|nd|rd)\b/g, "$1")
          .replace(/#/g, " ")
          .replace(/\s+/g, " ").trim();
      }
      var index = data.prophecies.map(function (e) {
        var l = e.location ? locs[e.location] : null;
        return norm([e.number, e.ot, e.prophecy, e.otText, e.nt, e.ntText, e.fulfillment,
          e.dateLabel, cats[e.category].name, l ? l.name : "", e.note || "",
          (e.relatedRefs || []).join(" ")].join(" "));
      });

      function refButtons(display, refs) {
        if (!refs || !refs.length) return esc(display);
        var parts = String(display).split(";").map(function (x) { return x.trim(); }).filter(Boolean);
        var cursor = 0;
        return parts.map(function (part) {
          var ref = refs[Math.min(cursor, refs.length - 1)];
          cursor += part.split(",").length;
          return '<button type="button" class="br5-ref-btn" data-ref="' + esc(ref) + '" title="Read in the built-in Bible reader">' + esc(part) + '</button>';
        }).join("");
      }

      var rowCache = {};
      function row(e) {
        if (rowCache[e.number]) return rowCache[e.number];
        var c = cats[e.category], l = e.location ? locs[e.location] : null;
        var ntRefs;
        if (/^(All of Revelation|Acts \(whole book\)|New Testament)$/.test(e.nt)) {
          ntRefs = '<span class="brj-general">' + esc(e.nt) + '</span><span class="brj-related">Related:</span>' + unifiedRefs(e.ntRefs);
        } else if (e.number === 251) {
          ntRefs = unifiedRefs(e.ntRefs);
        } else {
          ntRefs = refButtons(e.nt, e.ntRefs);
        }
        rowCache[e.number] =
          '<div class="brj-tr" role="row" data-prophecy="' + e.number + '" style="--brj-color:' + esc(c.color) + '">' +
            '<div class="brj-num" role="cell"><span>' + e.number + '</span></div>' +
            '<div class="brj-ot" role="cell"><div class="brj-mobile-label">Old Testament Prophecy</div>' +
              '<div class="brj-refs">' + refButtons(e.ot, e.otRefs) + '</div>' +
              '<div class="brj-summary">' + esc(e.prophecy) + '</div>' +
              '<div class="brj-verse">“' + esc(e.otText) + '”</div>' +
            '</div>' +
            '<div class="brj-nt" role="cell"><div class="brj-mobile-label">New Testament Fulfillment</div>' +
              '<div class="brj-refs">' + ntRefs + '</div>' +
              '<div class="brj-summary">' + esc(e.fulfillment) + '</div>' +
              '<div class="brj-meta"><span class="brj-date">' + esc(e.dateLabel) + '</span>' +
                (l ? '<button type="button" class="brj-place" data-u="loc:' + esc(l.id) + '">' + esc(l.name) + '</button>' : '') +
              '</div>' +
              '<div class="brj-verse">' + (e.ntTextRef ? '<b>Related passage (' + esc(e.ntTextRef) + '):</b> ' : '') + '“' + esc(e.ntText) + '”</div>' +
              (e.note ? '<div class="brj-citation">Citation note: ' + esc(e.note) + (e.relatedRefs ? ' ' + unifiedRefs(e.relatedRefs) : '') + '</div>' : '') +
            '</div>' +
          '</div>';
        return rowCache[e.number];
      }

      var prob = data.probability;
      p.body.innerHTML =
        '<div class="brj">' +
          '<div class="brj-hero"><img src="' + esc(data.header.image) + '" alt="' + esc(data.header.alt) + '">' +
            '<div><div class="brj-eyebrow">' + data.count + ' Old Testament prophecies &amp; New Testament fulfillments</div>' +
            '<div class="brj-hero-text">' + esc(data.header.caption) + '</div></div></div>' +
          '<details class="brj-prob" open><summary>' + esc(prob.title) + '</summary>' +
            '<div class="brj-prob-grid">' + prob.cards.map(function (c) {
              return '<div class="brj-prob-card"><div class="brj-prob-label">' + esc(c.label) + '</div>' +
                '<div class="brj-prob-value">' + esc(c.value) + '</div>' +
                '<div class="brj-prob-detail">' + esc(c.detail) + '</div>' +
                '<p>' + esc(c.explanation) + '</p></div>';
            }).join("") + '</div>' +
            '<p class="brj-prob-summary">' + esc(prob.summary) + '</p>' +
            '<details class="brj-sub"><summary>How the estimate was calculated</summary><p>' + esc(prob.calculation) + '</p><p>' + esc(prob.caveat) + '</p></details>' +
          '</details>' +
          '<details class="brj-map" open><summary>Fulfillment Locations <span>(' + data.locations.length + ' dated map pins)</span></summary>' +
            '<div class="brj-locations">' +
              '<button type="button" class="brj-location" data-u="overview"><b>Show all locations</b><span>3 BC–AD 31</span></button>' +
              data.locations.map(function (l, i) {
                return '<button type="button" class="brj-location" data-u="loc:' + esc(l.id) + '" aria-pressed="false" style="--brj-color:' + esc(l.color) + '">' +
                  '<b><i>' + (i + 1) + '</i>' + esc(l.name) + '</b><span>' + esc(l.dateLabel) + ' · ' + l.count + (l.count === 1 ? ' prophecy' : ' prophecies') + '</span></button>';
              }).join("") +
            '</div><p class="br5-note">' + esc(data.chronology) + '</p>' +
          '</details>' +
          '<div class="brj-selected" hidden></div>' +
          '<div class="brj-controls">' +
            '<div class="brj-searchrow"><input type="search" class="brj-search" placeholder="Search Isaiah, Psalm 22, Matthew 27, Bethlehem…" aria-label="Search prophecies and fulfillments" autocomplete="off">' +
              '<select class="brj-sort" aria-label="Sort prophecies"><option value="number">Original order</option><option value="stage">Life stage order</option></select></div>' +
            '<div class="brj-cats" role="group" aria-label="Filter by life stage">' +
              '<button type="button" class="bru-pill is-active" data-u="cat:all" aria-pressed="true">All (' + data.count + ')</button>' +
              data.categories.map(function (c) {
                return '<button type="button" class="bru-pill" data-u="cat:' + esc(c.id) + '" aria-pressed="false">' + esc(c.name) + ' (' + c.count + ')</button>';
              }).join("") +
            '</div>' +
          '</div>' +
          '<div class="brj-status"><span class="brj-count" aria-live="polite"></span><button type="button" class="br5-btn brj-reset" data-u="reset" hidden>Clear filters</button></div>' +
          '<div class="brj-table" role="table" aria-label="Old Testament prophecies and New Testament fulfillments">' +
            '<div class="brj-th" role="row"><div role="columnheader">#</div><div role="columnheader">Old Testament Prophecy</div><div role="columnheader">New Testament Fulfillment</div></div>' +
            '<div class="brj-rows" role="rowgroup"></div>' +
          '</div>' +
          '<div class="brj-empty br5-note" hidden>No prophecies match these filters. Try another word or clear the filters.</div>' +
          '<p class="br5-note">' + esc(data.source) + ' Select any Scripture reference to read it in the built-in Bible reader.</p>' +
        '</div>';

      var host = p.body.querySelector(".brj");
      var rowsEl = host.querySelector(".brj-rows");
      var search = host.querySelector(".brj-search");
      var sort = host.querySelector(".brj-sort");
      var selectedEl = host.querySelector(".brj-selected");
      var stageOrder = {};
      data.categories.forEach(function (c, i) { stageOrder[c.id] = i; });

      function renderList() {
        var terms = norm(query).split(" ").filter(Boolean);
        var scriptureQuery = /^((?:[123] )?[a-z]+(?: of [a-z]+)?) (\d+)(?::(\d+))?$/.exec(norm(query));
        var bookNames = {};
        data.prophecies.forEach(function (e) {
          e.otRefs.concat(e.ntRefs).forEach(function (r) {
            var m = /^(.+?) \d+:/.exec(r);
            if (m) bookNames[norm(m[1])] = true;
          });
        });
        var exact = /^#?\s*\d+$/.test(query.trim()) ? parseInt(query.replace(/\D/g, ""), 10) : null;
        var list = data.prophecies.filter(function (e, i) {
          if (category !== "all" && e.category !== category) return false;
          if (location && e.location !== location) return false;
          if (exact !== null && e.number === exact) return true;
          if (scriptureQuery && bookNames[scriptureQuery[1]]) {
            var wanted = scriptureQuery[1] + " " + scriptureQuery[2] + ":";
            var refs = e.otRefs.concat(e.ntRefs, e.relatedRefs || []).map(norm);
            return refs.some(function (r) {
              if (r.indexOf(wanted) !== 0) return false;
              if (!scriptureQuery[3]) return true;
              var range = r.slice(wanted.length).split("-").map(Number);
              var v = Number(scriptureQuery[3]);
              return v >= range[0] && v <= (range[1] || range[0]);
            });
          }
          return terms.every(function (t) {
            // Avoid matching Psalm 2 inside Psalm 22, or Matthew 2 inside Matthew 27.
            if (/\d/.test(t)) {
              var hay = index[i], pos = hay.indexOf(t);
              while (pos !== -1) {
                var before = pos > 0 ? hay.charAt(pos - 1) : "";
                var after = hay.charAt(pos + t.length);
                if (!/\d/.test(before) && !/\d/.test(after)) return true;
                pos = hay.indexOf(t, pos + 1);
              }
              return false;
            }
            return index[i].indexOf(t) !== -1;
          });
        });
        if (sort.value === "stage") {
          list.sort(function (a, b) { return stageOrder[a.category] - stageOrder[b.category] || a.number - b.number; });
        }
        rowsEl.innerHTML = list.map(row).join("");
        host.querySelector(".brj-count").textContent = "Showing " + list.length + " of " + data.count + " prophecies" +
          (location ? " · " + locs[location].name : "");
        host.querySelector(".brj-empty").hidden = list.length !== 0;
        host.querySelector(".brj-table").hidden = list.length === 0;
        host.querySelector(".brj-reset").hidden = !(category !== "all" || location || query);
        host.querySelectorAll("[data-u]").forEach(function (b) {
          var a = b.getAttribute("data-u");
          if (b.classList.contains("bru-pill")) {
            var on = a === "cat:" + category;
            b.classList.toggle("is-active", on);
            b.setAttribute("aria-pressed", String(on));
          } else if (b.classList.contains("brj-location")) {
            var active = a === "loc:" + location;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", String(active));
          }
        });
      }

      function renderMap() {
        clearEntities(key);
        var Cesium = root.Cesium;
        data.locations.forEach(function (l) {
          var active = location === l.id;
          var ent = unifiedPin(key, l, l.color, active, "loc:" + l.id, true);
          if (!ent) return;
          if (ent.properties === undefined || ent.properties) {
            try {
              ent.properties = new Cesium.PropertyBag({ dateLabel: l.dateLabel, yearStart: l.yearStart, yearEnd: l.yearEnd });
            } catch (_) {}
          }
          var jerusalem = l.flyHeight < 10000;
          if (ent.label && Cesium.HorizontalOrigin) {
            var overviewLabels = {
              galilee: ["right", 12, -14],
              nazareth: ["left", -12, -4],
              samaria: ["left", -12, 0],
              jordan: ["right", 12, -8],
              golgotha: ["left", -12, -12],
              bethlehem: ["right", 12, 14],
              egypt: ["right", 12, 0]
            };
            var placement = overviewLabels[l.id];
            if (placement) {
              ent.label.horizontalOrigin = placement[0] === "left" ? Cesium.HorizontalOrigin.RIGHT : Cesium.HorizontalOrigin.LEFT;
              ent.label.verticalOrigin = Cesium.VerticalOrigin.CENTER;
              ent.label.pixelOffset = new Cesium.Cartesian2(placement[1], placement[2]);
            }
          }
          if (ent.label && Cesium.DistanceDisplayCondition) {
            if (active) {
              // Keep the selected location visible at every distance.
            } else if (jerusalem && l.id !== "golgotha") {
              ent.label.distanceDisplayCondition = new Cesium.DistanceDisplayCondition(0, 7000);
            } else if (l.id === "golgotha") {
              ent.label.text = "Jerusalem (AD 31)";
            }
          }
          if (location && !active && ent.point) {
            ent.point.color = Cesium.Color.fromCssColorString(l.color).withAlpha(0.45);
          }
        });
        unifiedRequestRender();
      }

      // Use distinct labels for the Golgotha pin when the camera is close to Jerusalem.
      var cameraViewer = resolveViewer(null);
      function updateJerusalemLabel() {
        if (state.closed || !cameraViewer || cameraViewer.isDestroyed()) return;
        var list = layerEntities[key] || [];
        var height = 0;
        try { height = cameraViewer.camera.positionCartographic.height; } catch (_) { return; }
        list.forEach(function (ent) {
          if (ent._bru && ent._bru.action === "loc:golgotha" && ent.label) {
            var l = locs.golgotha;
            var txt = height < 12000 || location === "golgotha"
              ? maybeHebrew(l.name) + " (" + l.dateLabel + ")"
              : "Jerusalem (AD 31)";
            if (!ent._brjLabel || ent._brjLabel !== txt) {
              ent.label.text = txt;
              ent._brjLabel = txt;
            }
          }
        });
      }

      function flyJesus(lat, lon, height, dur) {
        try { if (root.GsaWelcome && root.GsaWelcome.releaseCamera) root.GsaWelcome.releaseCamera(); } catch (_) {}
        flyTo(lat, lon, height, dur);
      }

      function overview() {
        flyJesus(31.65, 33.65, 1450000, 1.2);
      }

      function showSelected() {
        if (!location) {
          selectedEl.hidden = true;
          selectedEl.innerHTML = "";
          return;
        }
        var l = locs[location];
        selectedEl.hidden = false;
        selectedEl.style.setProperty("--brj-color", l.color);
        selectedEl.innerHTML =
          '<img src="' + esc(l.image) + '" alt="' + esc(l.name) + '">' +
          '<div><div class="brj-selected-title">' + esc(l.name) + ' <span>' + esc(l.dateLabel) + '</span></div>' +
          '<div>' + esc(l.desc) + '</div><div class="br5-note">' + esc(l.scripture) + '</div>' +
          '<div class="br5-row"><button type="button" class="br5-btn" data-u="map">View on map</button>' +
          '<button type="button" class="br5-btn" data-u="clearloc">Show all prophecies</button></div></div>';
      }

      function selectLocation(id) {
        if (!locs[id]) return;
        location = id;
        category = "all";
        query = "";
        search.value = "";
        var l = locs[id];
        flyJesus(l.lat, l.lon, l.flyHeight, 1.15);
        renderMap();
        updateJerusalemLabel();
        showSelected();
        renderList();
        selectedEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }

      bindUnified(key, shell, function (action) {
        if (action.indexOf("loc:") === 0) {
          selectLocation(action.slice(4));
        } else if (action.indexOf("cat:") === 0) {
          category = action.slice(4);
          renderList();
        } else if (action === "overview" || action === "reset" || action === "clearloc") {
          location = "";
          if (action !== "clearloc") {
            category = "all";
            query = "";
            search.value = "";
          }
          if (action === "overview") overview();
          renderMap();
          updateJerusalemLabel();
          showSelected();
          renderList();
        } else if (action === "map") {
          var l = locs[location];
          if (l) flyJesus(l.lat, l.lon, l.flyHeight, 1.0);
          p.root.classList.remove("is-full");
          p.root.classList.add("is-min");
        }
      });

      if (cameraViewer && cameraViewer.camera && cameraViewer.camera.changed) {
        cameraViewer.camera.changed.addEventListener(updateJerusalemLabel);
        var previousUnbind = state.unbind;
        state.unbind = function () {
          if (previousUnbind) previousUnbind();
          try { cameraViewer.camera.changed.removeEventListener(updateJerusalemLabel); } catch (_) {}
          state.unbind = null;
        };
      }

      search.addEventListener("input", function () {
        query = search.value;
        renderList();
      });
      search.addEventListener("keydown", function (ev) { ev.stopPropagation(); });
      sort.addEventListener("change", renderList);

      renderMap();
      renderList();
      p.body.scrollTop = 0;
      overview();
      return { count: data.locations.length };
    });
  }

  /* =========================================================================
   * Extra-Layers Loader & Registration ({ add, remove } interface)
   * ========================================================================= */
  function addLayer(Lr, s, api) {
    viewerRef = resolveViewer(api);
    injectHebrewToggle();
    var key = Lr.key;
    var prom;
    if (key === "bp-nebuchadnezzar-kingdoms") {
      prom = openUnifiedKingdoms(key);
    } else if (key === "bp-daniel-70-weeks") {
      prom = openDaniel70Weeks();
    } else if (key === JESUS_PROPHECY_KEY) {
      prom = openJesusProphecies(key);
    } else if (key === UNIFIED_1260) {
      prom = openUnified1260(key);
    } else if (key === "bp-1260-days-first-century" || key === "bp-1260-years-historicist" || key === "bp-daniel-11-north-south") {
      prom = openProphecy1260(key);
    } else if (key === "bp-age-babylon-persia") {
      prom = openProphecyKingdoms(key, "Daniel's Kingdoms: Babylon & Medo-Persia (605–331 BC)", [0, 1, 2, 3]);
    } else if (key === "bp-age-greece-diadochi") {
      prom = openProphecyKingdoms(key, "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)", [4, 5]);
    } else if (key === "bp-age-rome-divided") {
      prom = openProphecyKingdoms(key, "Daniel's Kingdoms: Rome, 10 Divisions & Medieval Christendom (168 BC–AD 1500)", [6, 7, 8]);
    } else if (key === "bp-rev-seven-eras") {
      prom = openRevSevenEras();
    } else if (key === "bp-exodus-routes") {
      prom = openExodusRoutes();
    } else if (key === "bp-battles-animated") {
      prom = openBattlesAnimated();
    } else if (key === "bp-solomon-districts") {
      prom = openSolomonDistricts();
    } else if (key === "bp-levitical-cities") {
      prom = openLeviticalCities();
    } else if (key === "bp-deportations") {
      prom = openDeportations();
    } else if (key === "bp-roman-legions") {
      prom = openRomanLegions();
    } else {
      prom = Promise.resolve({ count: 0 });
    }

    prom = Promise.resolve(prom).catch(function (err) {
      var pnl = panels[key];
      if (pnl && pnl.body && pnl.body.querySelector(".br5-loading")) {
        pnl.body.innerHTML = '<div class="br5-note br5-load-error">Could not load the data for this panel. Switch the layer off and on to try again.</div>';
      }
      throw err;
    });
    return prom.then(function (res) {
      return { toolKey: key, count: (res && res.count) || 1 };
    });
  }

  function removeLayer(Lr) {
    var key = Lr.key;
    if (key === JESUS_PROPHECY_KEY || key === UNIFIED_1260 || key === "bp-nebuchadnezzar-kingdoms" || key === "bp-1260-days-first-century" || key === "bp-1260-years-historicist" || key === "bp-daniel-11-north-south") close1260Layer(key);
    stopTimer(key);
    hidePanel(key);
    clearEntities(key);
  }

  var loader = { add: addLayer, remove: removeLayer };
  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register(KIND, loader);
    registered = true;
    injectHebrewToggle();
  }
  register();
  if (!registered) {
    var tries = 0;
    var poll = setInterval(function () {
      register();
      if (registered || ++tries > 400) clearInterval(poll);
    }, 25);
    document.addEventListener("DOMContentLoaded", function () { register(); injectHebrewToggle(); });
  }

  root.GsaBibleRelease5 = {
    kind: KIND,
    layers: LAYER_DEFS,
    toggleHebrewNames: root.GBH_TOGGLE_HEBREW_NAMES
  };
})(window);
