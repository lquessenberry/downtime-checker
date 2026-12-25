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
    { key: "bp-nebuchadnezzar-kingdoms", name: "Nebuchadnezzar's Kingdoms (Babylon → Papal Rome)", group: PROPHECY_GROUP, sub: "Daniel 2, 7, 8 & 11", color: "#eab308",
      desc: "Colored expanding territories with Scripture pins: Babylon, Medo-Persia (+ 3 ribs), Greece (+ 4 Diadochi), Rome, 10 Divided Kingdoms, 3 Plucked-Up Kingdoms (Heruli, Vandals, Ostrogoths), and Papal Rome (AD 538–1798)." },
    { key: "bp-rev-seven-eras", name: "Revelation: 7 Churches by Prophetic Era", group: PROPHECY_GROUP, sub: "Revelation 1–3 · AD 31–Present", color: "#a855f7",
      desc: "All 7 Churches of Asia Minor & Patmos mapped with colored church-history era rings (AD 31 to Present), dates, and clickable KJV Scripture." },
    { key: "bp-age-babylon-persia", name: "Daniel's Kingdoms: Babylon & Medo-Persia (606–331 BC)", group: "bible-era-4", sub: "Prophetic Empires", color: "#f59e0b",
      desc: "Colored expanding territories & Scripture pins for Babylon (Gold Head / Lion) and Medo-Persia (Silver Chest / Bear with 3 ribs: Lydia, Babylon, Egypt)." },
    { key: "bp-age-greece-diadochi", name: "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)", group: "bible-era-5", sub: "Prophetic Empires", color: "#f97316",
      desc: "Colored territories & Scripture pins for Alexander's empire (Bronze Belly / Leopard) and its 4 Diadochi divisions (Cassander, Lysimachus, Ptolemy, Seleucus)." },
    { key: "bp-age-rome-divided", name: "Daniel's Kingdoms: Rome, 10 Divisions & Papal Rome (168 BC–AD 1798)", group: "bible-era-6", sub: "Prophetic Empires", color: "#dc2626",
      desc: "Colored territories & Scripture pins for Imperial Rome, the 10 divided kingdoms, 3 plucked-up Arian kingdoms (Heruli, Vandals, Ostrogoths), and Papal Rome." },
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
      REG.layers.push({ key: d.key, kind: KIND, name: d.name, group: d.group, sub: d.sub, color: d.color, desc: d.desc });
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
      '<div class="br5-body"></div>';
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
            '<div class="br5-note">' + esc(pin.desc) + '</div>' +
            '<div class="br5-row">' +
              '<button type="button" class="br5-ref-btn" data-ref="' + esc(pin.scripture) + '">' + esc(pin.scripture) + '</button>' +
            '</div>' +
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
  function openRevSevenEras() {
    var key = "bp-rev-seven-eras";
    var p = createPanel(key, "Revelation: 7 Churches by Prophetic Era (AD 31–Present)", {
      onClose: function () { clearEntities(key); }
    });
    return fetchJson("/bible-release5/data/prophecy-kingdoms.json").then(function (data) {
      var list = data.sevenChurchesEras || [];
      clearEntities(key);
      var Cesium = root.Cesium;
      if (Cesium) {
        var lineFlat = [];
        list.forEach(function (c) {
          lineFlat.push(c.lon, c.lat);
          var col = Cesium.Color.fromCssColorString(c.color);
          addEntity(key, {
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

      p.body.innerHTML =
        '<div class="br5-note">Historicist prophetic church-history eras across Asia Minor (Revelation 1–3). Click any church to fly to it or open its KJV letter.</div>' +
        '<div class="br5-list" style="max-height:360px;">' +
          list.map(function (c, i) {
            return '<div class="br5-item" data-ci="' + i + '">' +
              '<div class="br5-row" style="justify-content:space-between;">' +
                '<span><span class="br5-swatch" style="background:' + esc(c.color) + ';margin-right:6px;"></span><b>' + esc(c.name) + '</b> — ' + esc(c.era) + '</span>' +
                '<span class="br5-badge is-purple">' + esc(c.dates) + '</span>' +
              '</div>' +
              '<div class="br5-note">Meaning: <i>' + esc(c.meaning) + '</i> · ' + esc(c.summary) + '</div>' +
              '<div><button type="button" class="br5-ref-btn" data-ref="' + esc(c.ref) + '">Read ' + esc(c.ref) + ' (KJV)</button></div>' +
            '</div>';
          }).join("") +
        '</div>';

      p.body.addEventListener("click", function (ev) {
        var rb = ev.target.closest("[data-ref]");
        if (rb) { ev.stopPropagation(); openVerse(rb.getAttribute("data-ref")); return; }
        var it = ev.target.closest("[data-ci]");
        if (it) {
          var c = list[Number(it.getAttribute("data-ci"))];
          if (c) flyTo(c.lat, c.lon, 320000, 1.0);
        }
      });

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
              description: "<b>" + esc(r.name) + "</b> (" + esc(r.dateLabel) + ")<br/>Scripture: " + esc(r.scripture) + "<br/>" + esc(r.summary)
            });
          });
          if (showPostSinai && data.postSinaiRoute) {
            var ps = data.postSinaiRoute;
            var pflat = [];
            ps.points.forEach(function (pt) { pflat.push(pt[0], pt[1]); });
            addEntity(key, {
              name: ps.name + " (" + ps.dateLabel + ")",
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
              drawPin(key, { name: "[DISPUTED] " + c.name, lat: c.lat, lon: c.lon, dateLabel: c.dateLabel, color: "#f59e0b", ref: c.ref, reason: c.reason }, 11);
            });
          }
          if (showRedSeaPins) {
            data.redSeaCandidates.forEach(function (c) {
              drawPin(key, { name: "[DISPUTED] Red Sea: " + c.name, lat: c.lat, lon: c.lon, dateLabel: c.dateLabel, color: "#38bdf8", ref: c.ref, reason: c.reason }, 10);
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
            drawPin(key, { name: s.label.replace(/^Step \d+:\s*/, ""), lat: s.to[1], lon: s.to[0], dateLabel: camp.dateLabel, color: s.color, ref: s.ref, desc: s.note }, isCur ? 13 : 9);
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
              '<div class="br5-note">' + esc(c.desc) + '</div>' +
              '<div><button type="button" class="br5-ref-btn" data-ref="' + esc(c.ref) + '">' + esc(c.ref) + '</button></div>' +
            '</div>';
          }).join("") +
          data.solomonDistricts.map(function (d, i) {
            return '<div class="br5-item" data-sd="' + i + '">' +
              '<div class="br5-row" style="justify-content:space-between;"><span><span class="br5-swatch" style="background:' + esc(d.color) + ';margin-right:6px;"></span><b>' + esc(d.name) + '</b></span>' +
              '<button type="button" class="br5-ref-btn" data-ref="' + esc(d.ref) + '">' + esc(d.ref) + '</button></div>' +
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
            name: (c.refuge ? "★ REFUGE: " : "") + c.name,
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
            '<div class="br5-row" style="justify-content:space-between;"><span class="br5-note">Tribe of ' + esc(c.tribe) + ' · ' + esc(c.dateLabel) + '</span>' +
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
              polyline: {
                positions: Cesium.Cartesian3.fromDegreesArray(flat),
                width: 6,
                clampToGround: true,
                material: new Cesium.PolylineArrowMaterialProperty(Cesium.Color.fromCssColorString(d.color))
              }
            });
            var last = d.points[d.points.length - 1];
            drawPin(key, { name: d.destName, lat: last[1], lon: last[0], dateLabel: d.dateLabel, color: d.color, ref: d.ref, desc: d.summary }, 12);
          }
        });
        listEl.innerHTML = filtered.map(function (d) {
          return '<div class="br5-item">' +
            '<div class="br5-row" style="justify-content:space-between;"><span><span class="br5-swatch" style="background:' + esc(d.color) + ';margin-right:6px;"></span><b>' + esc(d.name) + '</b></span><span class="br5-badge is-amber">' + esc(d.dateLabel) + '</span></div>' +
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
        drawPin(key, { name: lg.name + " · " + lg.base, lat: lg.lat, lon: lg.lon, dateLabel: lg.dateLabel, color: lg.color, ref: lg.ref, desc: lg.desc }, 12);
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
   * Extra-Layers Loader & Registration ({ add, remove } interface)
   * ========================================================================= */
  function addLayer(Lr, s, api) {
    viewerRef = resolveViewer(api);
    injectHebrewToggle();
    var key = Lr.key;
    var prom;
    if (key === "bp-nebuchadnezzar-kingdoms") {
      prom = openProphecyKingdoms(key, "Nebuchadnezzar's Kingdoms (Babylon → Papal Rome)", [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    } else if (key === "bp-age-babylon-persia") {
      prom = openProphecyKingdoms(key, "Daniel's Kingdoms: Babylon & Medo-Persia (606–331 BC)", [0, 1, 2, 3]);
    } else if (key === "bp-age-greece-diadochi") {
      prom = openProphecyKingdoms(key, "Daniel's Kingdoms: Greece & 4 Diadochi (331–168 BC)", [4, 5]);
    } else if (key === "bp-age-rome-divided") {
      prom = openProphecyKingdoms(key, "Daniel's Kingdoms: Rome, 10 Divisions & Papal Rome", [6, 7, 8]);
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

    return prom.then(function (res) {
      return { toolKey: key, count: (res && res.count) || 1 };
    });
  }

  function removeLayer(Lr) {
    var key = Lr.key;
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
