/* Global Bible History — Release 4: 3D Landmarks, Visualizers & Interactive Learning
 * Scope: globalbiblehistory.app ONLY. ZERO outbound links anywhere.
 * Every pin, landmark, prophecy, climate zone, and quiz item is explicitly dated.
 * Every floating panel has Minimize (-), Full Screen (⛶), Close (×), and title-bar drag (desktop & mobile).
 * Play Timeline layers remain strictly separate — opening any layer or tool never auto-starts the timeline.
 */
(function (root) {
  "use strict";

  var KIND = "bible-release4";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });

  var ARCH_GROUP = "bible-archaeology";
  var TOOLS_GROUP = "bible-study-tools";

  if (!REG.newGroups.some(function (g) { return g.id === ARCH_GROUP; })) {
    REG.newGroups.push({ id: ARCH_GROUP, label: "Archaeology, Languages & Church History" });
  }
  if (!REG.newGroups.some(function (g) { return g.id === TOOLS_GROUP; })) {
    REG.newGroups.push({ id: TOOLS_GROUP, label: "Bible Study Tools & Timelines" });
  }

  var LAYER_DEFS = [
    { key: "ba-3d-landmarks", name: "3D Biblical Architecture & Landmarks (5)", group: ARCH_GROUP, sub: "3D Models", color: "#f59e0b",
      credit: "Curated 3D Biblical Architecture Reconstructions",
      desc: "Procedural 3D models on the globe: Tabernacle (Shiloh), Solomon's Temple, Herod's Temple, Qumran & Caves, and Capernaum Synagogue & Peter's House." },
    { key: "ba-climate-seasons", name: "Biblical Climate, Seasons & Harvests", group: ARCH_GROUP, sub: "Geography & Climate", color: "#22c55e",
      credit: "Ancient Near Eastern Climate & Leviticus 23 Agricultural Calendar",
      desc: "Dated rainfall/desert climate overlays across the Biblical World with an interactive 6-season harvest calendar tied to Scripture." },
    { key: "btl-cross-refs", name: "Scripture Cross-Reference Arcs (66 Books)", group: TOOLS_GROUP, sub: "Visualizers", color: "#38bdf8",
      credit: "Curated 66-Book OT-to-NT Cross-References",
      desc: "Interactive 66-book semicircular arc chart linking Old Testament prophecies & themes to New Testament fulfillments with built-in KJV Reader." },
    { key: "btl-prophecy-fly", name: "Prophecy Fulfillment Fly-Between (22)", group: TOOLS_GROUP, sub: "Visualizers", color: "#a855f7",
      credit: "Dated Biblical Prophecy & NT Fulfillment Records",
      desc: "22 dated OT prophecy -> NT fulfillment pairs with glowing 3D geodesic arcs and animated globe camera flights between origin and fulfillment." },
    { key: "btl-sky-view", name: "Ancient Sky View over Jerusalem", group: TOOLS_GROUP, sub: "Visualizers", color: "#60a5fa",
      credit: "Astronomical Sky Model for Jerusalem (31.7767°N, 35.2345°E)",
      desc: "Interactive star dome, constellations, planets, moon phases & eclipses over Jerusalem (2200 BC – AD 100) including Star of Bethlehem & AD 33 Passover." },
    { key: "btl-geo-quiz", name: "Bible Geography Quiz Mode (3D Globe)", group: TOOLS_GROUP, sub: "Interactive Learning", color: "#10b981",
      credit: "40 Dated Biblical Geography Quiz Prompts",
      desc: "Click directly on the 3D globe to locate 40 dated Biblical places across Old Testament, Gospels, and Acts with distance scoring and KJV citations." }
  ];

  var defByKey = {};
  LAYER_DEFS.forEach(function (d) {
    defByKey[d.key] = d;
    if (!REG.layers.some(function (x) { return x.key === d.key; })) {
      REG.layers.push({ key: d.key, kind: KIND, name: d.name, group: d.group, sub: d.sub, color: d.color, desc: d.desc });
    }
  });

  var viewerRef = null;
  var jsonCache = {};
  var panels = {};
  var layerEntities = {};
  var layerMeta = {};
  var topZ = 1320;
  var quizClickHandler = null;
  var prophecyTimer = null;

  /* =========================================================================
   * Built-in Browser Read-Aloud Speech Helper (Zero external APIs/links)
   * ========================================================================= */
  var speakState = { speaking: false, paused: false, rate: 1.0, onChange: null };

  function notifySpeak() {
    if (typeof speakState.onChange === "function") {
      try { speakState.onChange(speakState); } catch (_) {}
    }
  }

  function stopSpeech() {
    if (root.speechSynthesis) {
      try { root.speechSynthesis.cancel(); } catch (_) {}
    }
    speakState.speaking = false;
    speakState.paused = false;
    notifySpeak();
  }

  function speakText(text, rate, onChange) {
    if (!root.speechSynthesis || typeof root.SpeechSynthesisUtterance === "undefined") {
      return false;
    }
    stopSpeech();
    speakState.onChange = onChange || null;
    speakState.rate = rate || 1.0;
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return false;
    var utt = new root.SpeechSynthesisUtterance(clean);
    utt.lang = "en-US";
    utt.rate = speakState.rate;
    utt.onstart = function () { speakState.speaking = true; speakState.paused = false; notifySpeak(); };
    utt.onend = function () { speakState.speaking = false; speakState.paused = false; notifySpeak(); };
    utt.onerror = function () { speakState.speaking = false; speakState.paused = false; notifySpeak(); };
    speakState.speaking = true;
    speakState.paused = false;
    notifySpeak();
    try { root.speechSynthesis.speak(utt); } catch (_) { stopSpeech(); return false; }
    return true;
  }

  function togglePauseSpeech() {
    if (!root.speechSynthesis || !speakState.speaking) return;
    try {
      if (speakState.paused) {
        root.speechSynthesis.resume();
        speakState.paused = false;
      } else {
        root.speechSynthesis.pause();
        speakState.paused = true;
      }
      notifySpeak();
    } catch (_) {}
  }

  root.GBH_SPEAK = {
    supported: function () { return Boolean(root.speechSynthesis && typeof root.SpeechSynthesisUtterance !== "undefined"); },
    speak: speakText,
    stop: stopSpeech,
    togglePause: togglePauseSpeech,
    state: function () { return { speaking: speakState.speaking, paused: speakState.paused, rate: speakState.rate }; }
  };

  /* =========================================================================
   * Core Utilities & Viewer Resolution (matches PR #752 fix)
   * ========================================================================= */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fetchJson(url) {
    if (jsonCache[url]) return jsonCache[url];
    jsonCache[url] = fetch(url).then(function (r) {
      if (!r.ok) throw new Error("Failed to load " + url + " (" + r.status + ")");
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

  function flyTo(lat, lon, height, pitchDeg, headingDeg, dur) {
    var v = resolveViewer(null);
    if (!v || v.isDestroyed() || !root.Cesium) return;
    var Cesium = root.Cesium;
    var h = height || 450000;
    var p = typeof pitchDeg === "number" ? pitchDeg : -75;
    var hd = typeof headingDeg === "number" ? headingDeg : 0;
    if (p > -70 && h < 5000) {
      // Oblique close-up lookAt for 3D landmarks
      var target = Cesium.Cartesian3.fromDegrees(lon, lat, 0);
      var offset = new Cesium.HeadingPitchRange(
        Cesium.Math.toRadians(hd),
        Cesium.Math.toRadians(p),
        h
      );
      v.camera.flyToBoundingSphere(new Cesium.BoundingSphere(target, 20), {
        offset: offset,
        duration: typeof dur === "number" ? dur : 1.4
      });
    } else {
      v.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(lon, lat, h),
        orientation: {
          heading: Cesium.Math.toRadians(hd),
          pitch: Cesium.Math.toRadians(p),
          roll: 0
        },
        duration: typeof dur === "number" ? dur : 1.3
      });
    }
  }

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
    el.id = "br4-panel-" + key;
    el.className = "br4-panel" + (opts.wide ? " br4-wide" : "");
    el.style.zIndex = String(++topZ);
    el.innerHTML =
      '<header class="br4-head">' +
        '<div class="br4-title">' + esc(title) + '</div>' +
        '<div class="br4-ctrls">' +
          '<button type="button" class="br4-icon-btn br4-min" title="Minimize" aria-label="Minimize">&minus;</button>' +
          '<button type="button" class="br4-icon-btn br4-full" title="Full Screen" aria-label="Full Screen">&#x26F6;</button>' +
          '<button type="button" class="br4-icon-btn br4-close" title="Close" aria-label="Close">&times;</button>' +
        '</div>' +
      '</header>' +
      '<div class="br4-body"><div class="br4-note br4-loading">Loading…</div></div>';
    document.body.appendChild(el);
    var head = el.querySelector(".br4-head");
    var body = el.querySelector(".br4-body");
    var minBtn = el.querySelector(".br4-min");
    var fullBtn = el.querySelector(".br4-full");
    var closeBtn = el.querySelector(".br4-close");

    makeDraggable(el, head);
    el.addEventListener("pointerdown", function () { el.style.zIndex = String(++topZ); });

    minBtn.addEventListener("click", function () {
      if (el.classList.contains("is-full")) el.classList.remove("is-full");
      el.classList.toggle("is-min");
    });
    fullBtn.addEventListener("click", function () {
      el.classList.remove("is-min");
      el.classList.toggle("is-full");
      fullBtn.title = el.classList.contains("is-full") ? "Exit Full Screen" : "Full Screen";
      if (typeof opts.onResize === "function") opts.onResize();
    });
    closeBtn.addEventListener("click", function () {
      el.classList.add("is-hidden");
      if (typeof opts.onClose === "function") opts.onClose();
      if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) {
        try { root.GsaExtraLayers.setActive(key, false); } catch (_) {}
      }
    });

    var p = { root: el, body: body, inited: false };
    panels[key] = p;
    return p;
  }

  function hidePanel(key) {
    if (panels[key]) panels[key].root.classList.add("is-hidden");
  }

  /* =========================================================================
   * 1. 3D BIBLICAL ARCHITECTURE & LANDMARKS (ba-3d-landmarks)
   * ========================================================================= */
  function buildBoxDegrees(lat, lon, dxM, dyM, wM, lM) {
    var mPerDegLat = 111320;
    var mPerDegLon = 111320 * Math.cos(lat * Math.PI / 180);
    var cLat = lat + dyM / mPerDegLat;
    var cLon = lon + dxM / mPerDegLon;
    var hw = (wM / 2) / mPerDegLon;
    var hl = (lM / 2) / mPerDegLat;
    return [
      cLon - hw, cLat - hl,
      cLon + hw, cLat - hl,
      cLon + hw, cLat + hl,
      cLon - hw, cLat + hl
    ];
  }

  function render3DLandmarkOnGlobe(site) {
    var key = "ba-3d-landmarks";
    var Cesium = root.Cesium;
    if (!Cesium) return;
    clearEntities(key);
    // Render all 5 site marker pins + full 3D extruded model for the selected site
    site.parts.forEach(function (part) {
      var degs = buildBoxDegrees(site.lat, site.lon, part.dx, part.dy, part.w, part.l);
      var col = Cesium.Color.fromCssColorString(part.color || "#e2e8f0").withAlpha(part.alpha || 0.95);
      addEntity(key, {
        name: site.name + " — " + part.label + " (" + site.dateLabel + ")",
        polygon: {
          hierarchy: Cesium.Cartesian3.fromDegreesArray(degs),
          height: part.baseH || 0,
          extrudedHeight: (part.baseH || 0) + (part.h || 5),
          material: col,
          outline: true,
          outlineColor: Cesium.Color.fromCssColorString("#0f172a").withAlpha(0.75)
        },
        description:
          "<div style='font-family:sans-serif;line-height:1.45'>" +
          "<b>" + esc(part.label) + "</b><br/>" +
          "<span>" + esc(site.name) + " · " + esc(site.dateLabel) + "</span><br/>" +
          "<span>Location: " + esc(site.location) + "</span><br/>" +
          "<span>Scripture: " + esc(site.scripture) + "</span>" +
          "</div>"
      });
    });
    // High-visibility floating site label above the 3D complex
    addEntity(key, {
      name: site.name + " (" + site.dateLabel + ")",
      position: Cesium.Cartesian3.fromDegrees(site.lon, site.lat, 55),
      point: {
        pixelSize: 10,
        color: Cesium.Color.fromCssColorString("#f59e0b"),
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2
      },
      label: {
        text: site.name + " (" + site.dateLabel + ")",
        font: "bold 13px sans-serif",
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -18),
        disableDepthTestDistance: Number.POSITIVE_INFINITY
      }
    });
  }

  function open3DLandmarks() {
    var key = "ba-3d-landmarks";
    var p = createPanel(key, "3D Biblical Architecture & Landmarks (5 Sites)", {
      onClose: function () { clearEntities(key); }
    });
    return fetchJson("/bible-release4/data/landmarks-3d.json").then(function (data) {
      var sites = data.sites || [];
      var curIdx = 1; // Default to Solomon's Temple on first open
      p.body.innerHTML =
        '<div class="br4-row br4-3d-btns">' +
          sites.map(function (s, i) {
            return '<button type="button" class="br4-btn' + (i === curIdx ? ' is-primary' : '') + '" data-idx="' + i + '">' + esc(s.name.split(" (")[0]) + '</button>';
          }).join("") +
        '</div>' +
        '<div class="br4-card br4-3d-detail"></div>' +
        '<div class="br4-note">' + esc(data.credit) + '</div>';

      var btnWrap = p.body.querySelector(".br4-3d-btns");
      var detail = p.body.querySelector(".br4-3d-detail");

      function selectSite(idx, doFly) {
        curIdx = idx;
        var s = sites[idx];
        btnWrap.querySelectorAll("button").forEach(function (b) {
          b.classList.toggle("is-primary", Number(b.getAttribute("data-idx")) === idx);
        });
        render3DLandmarkOnGlobe(s);
        // Also place clickable overview pins for the other 4 sites so the whole layer is visible from space
        var Cesium = root.Cesium;
        if (Cesium) {
          sites.forEach(function (other, oi) {
            if (oi === idx) return;
            addEntity(key, {
              name: other.name + " (" + other.dateLabel + ")",
              position: Cesium.Cartesian3.fromDegrees(other.lon, other.lat, 12),
              point: { pixelSize: 9, color: Cesium.Color.fromCssColorString("#fbbf24"), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
              label: {
                text: other.name.split(" (")[0] + " (" + other.dateLabel + ")",
                font: "bold 11px sans-serif",
                fillColor: Cesium.Color.fromCssColorString("#fef3c7"),
                outlineColor: Cesium.Color.BLACK,
                outlineWidth: 2,
                style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                pixelOffset: new Cesium.Cartesian2(0, -14)
              }
            });
          });
        }
        detail.innerHTML =
          '<div class="br4-row" style="justify-content:space-between;">' +
            '<span class="br4-badge is-amber">' + esc(s.dateLabel) + '</span>' +
            '<span class="br4-badge">' + esc(s.era) + '</span>' +
          '</div>' +
          '<div style="font-size:15px;font-weight:800;color:#f8fafc;margin-top:6px;">' + esc(s.name) + '</div>' +
          '<div class="br4-note" style="margin-top:2px;"><b>Location:</b> ' + esc(s.location) + '</div>' +
          '<div class="br4-note"><b>Scale:</b> ' + esc(s.dimensions) + '</div>' +
          '<p style="margin:8px 0 6px;line-height:1.45;color:#e2e8f0;">' + esc(s.summary) + '</p>' +
          '<ul style="margin:4px 0 8px 18px;padding:0;color:#cbd5e1;font-size:12px;line-height:1.45;">' +
            s.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join("") +
          '</ul>' +
          '<div class="br4-row">' +
            '<button type="button" class="br4-btn is-green br4-fly-3d">Fly to 3D Model</button>' +
            '<button type="button" class="br4-ref-btn br4-open-ref" data-ref="' + esc(s.scripture) + '">Read ' + esc(s.scripture.split(";")[0]) + ' (KJV)</button>' +
          '</div>';
        detail.querySelector(".br4-fly-3d").addEventListener("click", function () {
          flyTo(s.lat, s.lon, s.cameraRange || 340, s.cameraPitch || -34, s.cameraHeading || 35, 1.4);
        });
        detail.querySelector(".br4-open-ref").addEventListener("click", function () {
          openVerse(s.scripture);
        });
        if (doFly) {
          flyTo(s.lat, s.lon, s.cameraRange || 340, s.cameraPitch || -34, s.cameraHeading || 35, 1.4);
        }
      }

      btnWrap.addEventListener("click", function (ev) {
        var b = ev.target.closest("button[data-idx]");
        if (!b) return;
        selectSite(Number(b.getAttribute("data-idx")), true);
      });

      selectSite(curIdx, true);
      return { count: sites.length };
    });
  }

  /* =========================================================================
   * 2. SCRIPTURE CROSS-REFERENCE ARCS VISUALIZER (btl-cross-refs)
   * ========================================================================= */
  var THEME_COLORS = {
    "Messianic": "#f59e0b",
    "Covenants": "#22c55e",
    "Exodus Echoes": "#38bdf8",
    "Prophets -> Gospels": "#a855f7",
    "Psalms -> NT": "#ec4899",
    "Creation -> New Creation": "#14b8a6"
  };

  function openCrossRefs() {
    var key = "btl-cross-refs";
    var p = createPanel(key, "Scripture Cross-Reference Arcs (66 Books · OT ↔ NT)", { wide: true });
    return fetchJson("/bible-release4/data/cross-refs.json").then(function (data) {
      var books = data.books || [];
      var arcs = data.arcs || [];
      var themes = data.themes || ["All Themes"];
      var activeTheme = "All Themes";
      var activeBook = -1;
      var selectedArc = arcs[0];

      p.body.innerHTML =
        '<div class="br4-row">' +
          '<select class="br4-select br4-cr-theme" aria-label="Filter by Theme">' +
            themes.map(function (t) { return '<option value="' + esc(t) + '">' + esc(t) + '</option>'; }).join("") +
          '</select>' +
          '<select class="br4-select br4-cr-book" aria-label="Filter by Bible Book">' +
            '<option value="-1">All 66 Books (Genesis → Revelation)</option>' +
            books.map(function (b, i) { return '<option value="' + i + '">' + (i + 1) + '. ' + esc(b[0]) + ' (' + b[2] + ')</option>'; }).join("") +
          '</select>' +
          '<span class="br4-badge br4-cr-count"></span>' +
        '</div>' +
        '<div class="br4-svg-wrap br4-cr-svg"></div>' +
        '<div class="br4-card br4-cr-card"></div>' +
        '<div class="br4-list br4-cr-list"></div>' +
        '<div class="br4-note">' + esc(data.credit) + '</div>';

      var themeSel = p.body.querySelector(".br4-cr-theme");
      var bookSel = p.body.querySelector(".br4-cr-book");
      var countEl = p.body.querySelector(".br4-cr-count");
      var svgWrap = p.body.querySelector(".br4-cr-svg");
      var cardEl = p.body.querySelector(".br4-cr-card");
      var listEl = p.body.querySelector(".br4-cr-list");

      function renderCard(arc) {
        if (!arc) {
          cardEl.innerHTML = '<div class="br4-note">Select an arc or item below to inspect both passages.</div>';
          return;
        }
        var col = THEME_COLORS[arc.theme] || "#38bdf8";
        cardEl.innerHTML =
          '<div class="br4-row" style="justify-content:space-between;">' +
            '<span class="br4-badge" style="border-color:' + col + ';color:' + col + ';">' + esc(arc.theme) + '</span>' +
            '<span class="br4-badge is-amber">' + esc(arc.dateLabel) + '</span>' +
          '</div>' +
          '<div style="font-size:14px;font-weight:800;color:#f8fafc;margin-top:6px;">' + esc(arc.title) + '</div>' +
          '<div class="br4-note" style="color:#e2e8f0;margin:5px 0 8px;">' + esc(arc.note) + '</div>' +
          '<div class="br4-row">' +
            '<button type="button" class="br4-ref-btn br4-cr-ot">Open OT: ' + esc(arc.fromRef) + '</button>' +
            '<span style="color:#94a3b8;">&rarr;</span>' +
            '<button type="button" class="br4-ref-btn br4-cr-nt">Open NT: ' + esc(arc.toRef) + '</button>' +
          '</div>';
        cardEl.querySelector(".br4-cr-ot").addEventListener("click", function () { openVerse(arc.fromRef); });
        cardEl.querySelector(".br4-cr-nt").addEventListener("click", function () { openVerse(arc.toRef); });
      }

      function render() {
        var filtered = arcs.filter(function (a) {
          if (activeTheme !== "All Themes" && a.theme !== activeTheme) return false;
          if (activeBook >= 0 && a.from !== activeBook && a.to !== activeBook) return false;
          return true;
        });
        countEl.textContent = filtered.length + " cross-reference arcs";
        if (filtered.length && filtered.indexOf(selectedArc) < 0) selectedArc = filtered[0];

        var W = 710, H = 245, padX = 14, baseY = 204;
        var step = (W - padX * 2) / (books.length - 1);
        var parts = ['<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" style="min-width:560px;display:block;" role="img" aria-label="66-Book Scripture Cross-Reference Arcs">'];
        // OT / NT divider line between Malachi (38) and Matthew (39)
        var divX = padX + 38.5 * step;
        parts.push('<line x1="' + divX.toFixed(1) + '" y1="12" x2="' + divX.toFixed(1) + '" y2="' + (baseY + 26) + '" stroke="rgba(248,250,252,0.22)" stroke-dasharray="4 3" />');
        parts.push('<text x="' + (divX - 8).toFixed(1) + '" y="22" text-anchor="end" fill="#94a3b8" font-size="10" font-weight="700">OLD TESTAMENT (39)</text>');
        parts.push('<text x="' + (divX + 8).toFixed(1) + '" y="22" text-anchor="start" fill="#7dd3fc" font-size="10" font-weight="700">NEW TESTAMENT (27)</text>');

        // Arcs
        filtered.forEach(function (a, i) {
          var x1 = padX + a.from * step;
          var x2 = padX + a.to * step;
          var midX = (x1 + x2) / 2;
          var span = Math.abs(x2 - x1);
          var peakY = Math.max(24, baseY - Math.min(176, span * 0.34 + 28));
          var isSel = a === selectedArc;
          var col = THEME_COLORS[a.theme] || "#38bdf8";
          parts.push(
            '<path class="br4-arc-path" data-i="' + i + '" d="M ' + x1.toFixed(1) + ' ' + baseY +
            ' Q ' + midX.toFixed(1) + ' ' + peakY.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + baseY + '" ' +
            'fill="none" stroke="' + col + '" stroke-width="' + (isSel ? 3.2 : 1.5) + '" ' +
            'stroke-opacity="' + (isSel ? 1 : 0.58) + '" style="cursor:pointer;">' +
            '<title>' + esc(a.fromRef + " → " + a.toRef + " (" + a.title + ")") + '</title></path>'
          );
        });

        // 66 book bars along baseline
        books.forEach(function (b, i) {
          var x = padX + i * step;
          var isOT = b[2] === "OT";
          var isHit = selectedArc && (selectedArc.from === i || selectedArc.to === i);
          parts.push('<rect x="' + (x - 3.5).toFixed(1) + '" y="' + (baseY + 2) + '" width="7" height="' + (isHit ? 11 : 7) + '" rx="1.5" fill="' + (isHit ? "#fbbf24" : (isOT ? "#475569" : "#0284c7")) + '"><title>' + esc(b[0]) + '</title></rect>');
          if (i % 5 === 0 || i === 38 || i === 39 || i === 65) {
            parts.push('<text x="' + x.toFixed(1) + '" y="' + (baseY + 25) + '" text-anchor="middle" fill="#cbd5e1" font-size="9">' + esc(b[1]) + '</text>');
          }
        });
        parts.push('</svg>');
        svgWrap.innerHTML = parts.join("");

        svgWrap.querySelectorAll(".br4-arc-path").forEach(function (pathEl) {
          pathEl.addEventListener("click", function () {
            selectedArc = filtered[Number(pathEl.getAttribute("data-i"))];
            render();
          });
        });

        renderCard(selectedArc);

        listEl.innerHTML = filtered.map(function (a, i) {
          var isSel = a === selectedArc;
          return '<div class="br4-list-item' + (isSel ? ' is-selected' : '') + '" data-i="' + i + '">' +
            '<div><b>' + esc(a.fromRef) + ' &rarr; ' + esc(a.toRef) + '</b> <span class="br4-note">· ' + esc(a.title) + '</span></div>' +
            '<span class="br4-badge">' + esc(a.theme) + '</span>' +
          '</div>';
        }).join("");
        listEl.querySelectorAll(".br4-list-item").forEach(function (row) {
          row.addEventListener("click", function () {
            selectedArc = filtered[Number(row.getAttribute("data-i"))];
            render();
          });
        });
      }

      themeSel.addEventListener("change", function () { activeTheme = themeSel.value; render(); });
      bookSel.addEventListener("change", function () { activeBook = Number(bookSel.value); render(); });
      render();
      return { count: arcs.length };
    });
  }

  /* =========================================================================
   * 3. PROPHECY FULFILLMENT FLY-BETWEEN (btl-prophecy-fly)
   * ========================================================================= */
  function buildElevatedArc(lat1, lon1, lat2, lon2, steps) {
    var Cesium = root.Cesium;
    var pts = [];
    var dLat = (lat2 - lat1) * 111.32;
    var dLon = (lon2 - lon1) * 111.32 * Math.cos(((lat1 + lat2) / 2) * Math.PI / 180);
    var distKm = Math.sqrt(dLat * dLat + dLon * dLon);
    var peakH = Math.max(1800, Math.min(280000, distKm * 260));
    for (var i = 0; i <= steps; i += 1) {
      var t = i / steps;
      var lat = lat1 + (lat2 - lat1) * t;
      var lon = lon1 + (lon2 - lon1) * t;
      var h = Math.sin(Math.PI * t) * peakH + 120;
      pts.push(Cesium.Cartesian3.fromDegrees(lon, lat, h));
    }
    return { pts: pts, distKm: distKm };
  }

  function openProphecyFly() {
    var key = "btl-prophecy-fly";
    var p = createPanel(key, "Prophecy Fulfillment Fly-Between (22 Dated Pairs)", {
      onClose: function () {
        if (prophecyTimer) { clearInterval(prophecyTimer); prophecyTimer = null; }
        clearEntities(key);
      }
    });
    return fetchJson("/bible-release4/data/prophecy-fly.json").then(function (data) {
      var pairs = data.pairs || [];
      var idx = 0;

      p.body.innerHTML =
        '<div class="br4-row">' +
          '<select class="br4-select br4-pf-sel" style="flex:1;min-width:200px;" aria-label="Select Prophecy Pair">' +
            pairs.map(function (pr, i) { return '<option value="' + i + '">' + (i + 1) + '. ' + esc(pr.title) + ' (' + esc(pr.otDate) + ' → ' + esc(pr.ntDate) + ')</option>'; }).join("") +
          '</select>' +
        '</div>' +
        '<div class="br4-card br4-pf-card"></div>' +
        '<div class="br4-row" style="justify-content:space-between;">' +
          '<button type="button" class="br4-btn br4-pf-prev">&larr; Prev</button>' +
          '<button type="button" class="br4-btn is-primary br4-pf-fly">Animate Fly-Between</button>' +
          '<button type="button" class="br4-btn is-green br4-pf-play">Auto-Tour</button>' +
          '<button type="button" class="br4-btn br4-pf-next">Next &rarr;</button>' +
        '</div>' +
        '<div class="br4-note">' + esc(data.credit) + '</div>';

      var sel = p.body.querySelector(".br4-pf-sel");
      var card = p.body.querySelector(".br4-pf-card");
      var prevBtn = p.body.querySelector(".br4-pf-prev");
      var flyBtn = p.body.querySelector(".br4-pf-fly");
      var playBtn = p.body.querySelector(".br4-pf-play");
      var nextBtn = p.body.querySelector(".br4-pf-next");

      function stopTour() {
        if (prophecyTimer) { clearInterval(prophecyTimer); prophecyTimer = null; }
        playBtn.textContent = "Auto-Tour";
      }

      function showPair(i, animate) {
        idx = (i + pairs.length) % pairs.length;
        sel.value = String(idx);
        var pr = pairs[idx];
        clearEntities(key);
        var Cesium = root.Cesium;
        var arcInfo = { distKm: 0 };
        if (Cesium) {
          arcInfo = buildElevatedArc(pr.otLat, pr.otLon, pr.ntLat, pr.ntLon, 36);
          addEntity(key, {
            name: pr.title + " Arc",
            polyline: {
              positions: arcInfo.pts,
              width: 4,
              material: new Cesium.PolylineGlowMaterialProperty({
                glowPower: 0.25,
                color: Cesium.Color.fromCssColorString("#c084fc")
              })
            }
          });
          addEntity(key, {
            name: "OT Prophecy: " + pr.otRef + " (" + pr.otDate + ")",
            position: Cesium.Cartesian3.fromDegrees(pr.otLon, pr.otLat, 80),
            point: { pixelSize: 13, color: Cesium.Color.fromCssColorString("#f59e0b"), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
            label: {
              text: "OT · " + pr.otRef + " (" + pr.otDate + ")",
              font: "bold 12px sans-serif",
              fillColor: Cesium.Color.fromCssColorString("#fde68a"),
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 3,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              pixelOffset: new Cesium.Cartesian2(0, -18),
              disableDepthTestDistance: Number.POSITIVE_INFINITY
            }
          });
          addEntity(key, {
            name: "NT Fulfillment: " + pr.ntRef + " (" + pr.ntDate + ")",
            position: Cesium.Cartesian3.fromDegrees(pr.ntLon, pr.ntLat, 80),
            point: { pixelSize: 14, color: Cesium.Color.fromCssColorString("#22c55e"), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
            label: {
              text: "NT · " + pr.ntRef + " (" + pr.ntDate + ")",
              font: "bold 12px sans-serif",
              fillColor: Cesium.Color.fromCssColorString("#86efac"),
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 3,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              pixelOffset: new Cesium.Cartesian2(0, 18),
              disableDepthTestDistance: Number.POSITIVE_INFINITY
            }
          });

          if (animate) {
            var midLat = (pr.otLat + pr.ntLat) / 2;
            var midLon = (pr.otLon + pr.ntLon) / 2;
            var spanH = Math.max(12000, Math.min(1800000, arcInfo.distKm * 2400 + 25000));
            flyTo(pr.otLat, pr.otLon, Math.min(spanH, 320000), -58, 0, 1.0);
            setTimeout(function () {
              if (panels[key] && !panels[key].root.classList.contains("is-hidden")) {
                flyTo(midLat, midLon, spanH, -62, 0, 1.4);
              }
            }, 1150);
          }
        }

        card.innerHTML =
          '<div class="br4-row" style="justify-content:space-between;">' +
            '<span class="br4-badge is-purple">Pair ' + (idx + 1) + ' / ' + pairs.length + '</span>' +
            '<span class="br4-badge is-amber">Time Span: ' + esc(pr.spanYears) + '</span>' +
          '</div>' +
          '<div style="font-size:15px;font-weight:800;color:#f8fafc;margin-top:6px;">' + esc(pr.title) + '</div>' +
          '<div style="margin-top:8px;padding:7px 9px;border-left:3px solid #f59e0b;background:rgba(245,158,11,0.08);border-radius:4px;">' +
            '<div style="font-size:11.5px;color:#fcd34d;font-weight:700;">OT PROPHECY · ' + esc(pr.otDate) + ' · ' + esc(pr.otPlace) + '</div>' +
            '<div style="font-size:12.5px;color:#f1f5f9;margin:3px 0;">&ldquo;' + esc(pr.otText) + '&rdquo;</div>' +
            '<button type="button" class="br4-ref-btn br4-pf-ot">Read ' + esc(pr.otRef) + ' (KJV)</button>' +
          '</div>' +
          '<div style="margin-top:8px;padding:7px 9px;border-left:3px solid #22c55e;background:rgba(34,197,94,0.08);border-radius:4px;">' +
            '<div style="font-size:11.5px;color:#86efac;font-weight:700;">FULFILLMENT · ' + esc(pr.ntDate) + ' · ' + esc(pr.ntPlace) + '</div>' +
            '<div style="font-size:12.5px;color:#f1f5f9;margin:3px 0;">&ldquo;' + esc(pr.ntText) + '&rdquo;</div>' +
            '<button type="button" class="br4-ref-btn br4-pf-nt">Read ' + esc(pr.ntRef) + ' (KJV)</button>' +
          '</div>' +
          '<div class="br4-note" style="margin-top:6px;">' + esc(pr.note) + '</div>' +
          (pr.id === "p01" && root.GsaRev12BirthSkyHtml ? root.GsaRev12BirthSkyHtml() : "");

        card.querySelector(".br4-pf-ot").addEventListener("click", function () { openVerse(pr.otRef); });
        card.querySelector(".br4-pf-nt").addEventListener("click", function () { openVerse(pr.ntRef); });
      }

      sel.addEventListener("change", function () { stopTour(); showPair(Number(sel.value), true); });
      prevBtn.addEventListener("click", function () { stopTour(); showPair(idx - 1, true); });
      nextBtn.addEventListener("click", function () { stopTour(); showPair(idx + 1, true); });
      flyBtn.addEventListener("click", function () { showPair(idx, true); });
      playBtn.addEventListener("click", function () {
        if (prophecyTimer) { stopTour(); return; }
        playBtn.textContent = "Pause Tour";
        prophecyTimer = setInterval(function () { showPair(idx + 1, true); }, 5500);
      });

      showPair(0, true);
      return { count: pairs.length };
    });
  }

  /* =========================================================================
   * 4. ANCIENT SKY VIEW OVER JERUSALEM (btl-sky-view)
   * ========================================================================= */
  var SKY_PRESETS = [
    { id: "star-bethlehem", name: "Star of Bethlehem (Jupiter–Venus Conjunction)", year: -2, month: 6, day: 17, hour: 20.5, ref: "Matthew 2:2", lat: 31.7054, lon: 35.2024,
      note: "June 17, 2 BC (evening, ~8:30 PM over Judea): Jupiter and Venus merged visually in Leo (near Regulus) so closely they appeared as a single brilliant beacon in the western sky." },
    { id: "crucifixion-moon", name: "Crucifixion Passover Full Moon & Lunar Eclipse", year: 33, month: 4, day: 3, hour: 19.25, ref: "Acts 2:20", lat: 31.7767, lon: 35.2345,
      note: "April 3, AD 33 (14 Nisan, ~7:15 PM over Jerusalem): A partial lunar eclipse turned the rising Passover full moon blood-red above the Mount of Olives (NASA eclipse catalog)." },
    { id: "bur-sagale", name: "Assyrian Bur-Sagale Solar Eclipse (Amos 8:9)", year: -763, month: 6, day: 15, hour: 10.25, ref: "Amos 8:9", lat: 36.3594, lon: 43.1528,
      note: "June 15, 763 BC (~10:15 AM): The famous Assyrian eponym solar eclipse anchoring Old Testament chronology in the era of Jeroboam II and the prophet Amos." },
    { id: "hezekiah-sundial", name: "Hezekiah's Sundial / Steps of Ahaz", year: -701, month: 5, day: 10, hour: 14.5, ref: "2 Kings 20:9", lat: 31.7767, lon: 35.2345,
      note: "c. 701 BC (~2:30 PM over Jerusalem): During Sennacherib's campaign, Isaiah announced the miraculous sign of the shadow retreating ten steps on the dial of Ahaz." },
    { id: "hebron-stars", name: "Abrahamic Covenant Night Sky over Hebron", year: -2066, month: 9, day: 20, hour: 22.0, ref: "Genesis 15:5", lat: 31.5247, lon: 35.1107,
      note: "c. 2066 BC (~10:00 PM over Hebron): 'Look now toward heaven, and tell the stars, if thou be able to number them: So shall thy seed be.' Due to axial precession, Thuban/Kochab stood near the north celestial pole." }
  ];

  var BRIGHT_STARS = [
    ["Sirius", 6.75, -16.7, -1.46, "#bae6fd"], ["Arcturus", 14.26, 19.2, -0.05, "#fde68a"],
    ["Vega", 18.62, 38.8, 0.03, "#e0f2fe"], ["Capella", 5.28, 46.0, 0.08, "#fef08a"],
    ["Rigel", 5.24, -8.2, 0.13, "#bae6fd"], ["Procyon", 7.65, 5.2, 0.34, "#fef9c3"],
    ["Betelgeuse", 5.92, 7.4, 0.42, "#fca5a5"], ["Altair", 19.85, 8.9, 0.76, "#e0f2fe"],
    ["Aldebaran", 4.60, 16.5, 0.86, "#fdba74"], ["Spica", 13.42, -11.2, 0.97, "#bae6fd"],
    ["Antares", 16.49, -26.4, 0.96, "#f87171"], ["Pollux", 7.76, 28.0, 1.14, "#fde68a"],
    ["Fomalhaut", 22.96, -29.6, 1.16, "#e0f2fe"], ["Deneb", 20.69, 45.3, 1.25, "#e0f2fe"],
    ["Regulus", 10.14, 12.0, 1.35, "#bae6fd"], ["Castor", 7.58, 31.9, 1.58, "#e0f2fe"],
    ["Bellatrix", 5.42, 6.3, 1.64, "#bae6fd"], ["Alnilam", 5.60, -1.2, 1.69, "#bae6fd"],
    ["Dubhe", 11.06, 61.8, 1.79, "#fde68a"], ["Alioth", 12.90, 56.0, 1.77, "#f8fafc"],
    ["Alkaid", 13.79, 49.3, 1.86, "#bae6fd"], ["Polaris", 2.53, 89.3, 1.98, "#fef08a"],
    ["Kochab", 14.85, 74.2, 2.08, "#fdba74"], ["Pleiades", 3.79, 24.1, 1.60, "#93c5fd"]
  ];

  function julianDay(y, m, d, hr) {
    var yr = y < 0 ? y + 1 : y; // astronomical year (1 BC = 0, 2 BC = -1)
    var mo = m;
    if (mo <= 2) { yr -= 1; mo += 12; }
    var a = Math.floor(yr / 100);
    var b = (y > 1582) ? (2 - a + Math.floor(a / 4)) : 0;
    return Math.floor(365.25 * (yr + 4716)) + Math.floor(30.6001 * (mo + 1)) + d + b - 1524.5 + (hr - 2.35) / 24;
  }

  function raDecToAltAz(raHr, decDeg, latDeg, lstDeg) {
    var ha = (lstDeg - raHr * 15) * Math.PI / 180;
    var dec = decDeg * Math.PI / 180;
    var lat = latDeg * Math.PI / 180;
    var sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
    var alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
    var cosAz = (Math.sin(dec) - Math.sin(alt) * Math.sin(lat)) / (Math.cos(alt) * Math.cos(lat) + 1e-9);
    var az = Math.acos(Math.max(-1, Math.min(1, cosAz)));
    if (Math.sin(ha) > 0) az = 2 * Math.PI - az;
    return { altDeg: alt * 180 / Math.PI, azDeg: az * 180 / Math.PI };
  }

  function formatYear(y) { return y < 0 ? Math.abs(y) + " BC" : "AD " + y; }

  function openSkyView() {
    var key = "btl-sky-view";
    var p = createPanel(key, "Ancient Sky View over Jerusalem (2200 BC – AD 100)");
    var state = { year: -2, month: 6, day: 17, hour: 20.5, presetId: "star-bethlehem" };

    p.body.innerHTML =
      '<div class="br4-row">' +
        '<select class="br4-select br4-sky-preset" style="flex:1;" aria-label="Biblical Celestial Preset">' +
          SKY_PRESETS.map(function (pr) { return '<option value="' + pr.id + '">' + esc(pr.name) + '</option>'; }).join("") +
        '</select>' +
      '</div>' +
      '<canvas class="br4-sky-canvas" width="440" height="440"></canvas>' +
      '<div class="br4-card">' +
        '<div class="br4-row" style="justify-content:space-between;margin-bottom:6px;">' +
          '<span class="br4-badge is-amber br4-sky-date"></span>' +
          '<span class="br4-badge br4-sky-phase"></span>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
          '<label class="br4-note">Year: <b class="br4-sky-yval"></b><input type="range" class="br4-sky-year" min="-2200" max="100" value="-2" style="width:100%;" /></label>' +
          '<label class="br4-note">Local Hour (Jerusalem): <b class="br4-sky-hval"></b><input type="range" class="br4-sky-hour" min="0" max="23.5" step="0.5" value="20.5" style="width:100%;" /></label>' +
        '</div>' +
        '<div class="br4-note br4-sky-note" style="color:#e2e8f0;margin-top:6px;"></div>' +
        '<div class="br4-row" style="margin-top:8px;">' +
          '<button type="button" class="br4-btn is-green br4-sky-fly">Fly Globe to Site</button>' +
          '<button type="button" class="br4-ref-btn br4-sky-ref"></button>' +
        '</div>' +
      '</div>' +
      '<div class="br4-note">Astronomical sky projection for Jerusalem (31.78°N, 35.23°E) with axial precession & lunar phase model · Zero outbound links.</div>';

    var presetSel = p.body.querySelector(".br4-sky-preset");
    var canvas = p.body.querySelector(".br4-sky-canvas");
    var ctx = canvas.getContext("2d");
    var dateBadge = p.body.querySelector(".br4-sky-date");
    var phaseBadge = p.body.querySelector(".br4-sky-phase");
    var ySlider = p.body.querySelector(".br4-sky-year");
    var hSlider = p.body.querySelector(".br4-sky-hour");
    var yVal = p.body.querySelector(".br4-sky-yval");
    var hVal = p.body.querySelector(".br4-sky-hval");
    var noteEl = p.body.querySelector(".br4-sky-note");
    var flyBtn = p.body.querySelector(".br4-sky-fly");
    var refBtn = p.body.querySelector(".br4-sky-ref");

    function getPreset() {
      return SKY_PRESETS.filter(function (x) { return x.id === state.presetId; })[0] || SKY_PRESETS[0];
    }

    function drawSky() {
      var pr = getPreset();
      var lat = pr ? pr.lat : 31.7767;
      var lon = pr ? pr.lon : 35.2345;
      var jd = julianDay(state.year === 0 ? 1 : state.year, state.month, state.day, state.hour);
      var dJ2000 = jd - 2451545.0;
      var lstDeg = (280.46061837 + 360.98564736629 * dJ2000 + lon) % 360;
      if (lstDeg < 0) lstDeg += 360;

      // Approximate Sun longitude & RA/Dec
      var sunMeanLon = (280.46 + 0.9856474 * dJ2000) % 360;
      var sunAnom = ((357.528 + 0.9856003 * dJ2000) % 360) * Math.PI / 180;
      var sunLon = (sunMeanLon + 1.915 * Math.sin(sunAnom)) * Math.PI / 180;
      var eps = 23.44 * Math.PI / 180;
      var sunRa = Math.atan2(Math.cos(eps) * Math.sin(sunLon), Math.cos(sunLon)) * 12 / Math.PI;
      if (sunRa < 0) sunRa += 24;
      var sunDec = Math.asin(Math.sin(eps) * Math.sin(sunLon)) * 180 / Math.PI;
      var sunPos = raDecToAltAz(sunRa, sunDec, lat, lstDeg);

      // Moon phase & position
      var synodic = ((jd - 2451550.1) / 29.530588853) % 1;
      if (synodic < 0) synodic += 1;
      var isCrucifixionEclipse = (state.year === 33 && state.month === 4 && state.day === 3);
      var isBurSagale = (state.year === -763 && state.month === 6 && state.day === 15);
      var moonRa = (sunRa + synodic * 24) % 24;
      var moonDec = sunDec * Math.cos(synodic * 2 * Math.PI);
      if (isCrucifixionEclipse) { moonRa = (sunRa + 12) % 24; moonDec = -sunDec; }
      var moonPos = raDecToAltAz(moonRa, moonDec, lat, lstDeg);

      var W = canvas.width, H = canvas.height, cx = W / 2, cy = H / 2, R = W * 0.45;
      ctx.clearRect(0, 0, W, H);

      // Sky background gradient based on Sun altitude
      var grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, R);
      if (isBurSagale && Math.abs(state.hour - 10.25) < 1.0) {
        grad.addColorStop(0, "#0b1120");
        grad.addColorStop(1, "#1e1b4b");
      } else if (sunPos.altDeg > 6) {
        grad.addColorStop(0, "#0ea5e9");
        grad.addColorStop(1, "#0369a1");
      } else if (sunPos.altDeg > -8) {
        grad.addColorStop(0, "#1e3a8a");
        grad.addColorStop(1, "#7c2d12");
      } else {
        grad.addColorStop(0, "#020617");
        grad.addColorStop(1, "#0f172a");
      }
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Altitude circles
      ctx.strokeStyle = "rgba(148,163,184,0.18)";
      ctx.lineWidth = 1;
      [0.33, 0.66, 1.0].forEach(function (f) {
        ctx.beginPath();
        ctx.arc(cx, cy, R * f, 0, Math.PI * 2);
        ctx.stroke();
      });

      function proj(altDeg, azDeg) {
        var r = ((90 - altDeg) / 90) * R;
        var rad = (azDeg - 90) * Math.PI / 180;
        // Sky view looking up: East is left, West is right when North is top
        return { x: cx - r * Math.sin(azDeg * Math.PI / 180), y: cy - r * Math.cos(azDeg * Math.PI / 180), rad: rad };
      }

      // Ecliptic curve
      ctx.beginPath();
      ctx.strokeStyle = "rgba(245,158,11,0.32)";
      ctx.setLineDash([4, 4]);
      var started = false;
      for (var deg = 0; deg <= 360; deg += 10) {
        var lam = deg * Math.PI / 180;
        var eRa = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) * 12 / Math.PI;
        if (eRa < 0) eRa += 24;
        var eDec = Math.asin(Math.sin(eps) * Math.sin(lam)) * 180 / Math.PI;
        var ep = raDecToAltAz(eRa, eDec, lat, lstDeg);
        if (ep.altDeg >= 0) {
          var xy = proj(ep.altDeg, ep.azDeg);
          if (!started) { ctx.moveTo(xy.x, xy.y); started = true; } else ctx.lineTo(xy.x, xy.y);
        } else { started = false; }
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Precession shift in RA (approx 50.3"/yr)
      var centuriesFromJ2000 = (state.year - 2000) / 100;
      var raShiftHr = (centuriesFromJ2000 * 1.396) / 15;

      // Bright stars (visible at night or solar eclipse)
      var showStars = sunPos.altDeg < 2 || (isBurSagale && Math.abs(state.hour - 10.25) < 1.0);
      if (showStars) {
        BRIGHT_STARS.forEach(function (st) {
          var sRa = (st[1] + raShiftHr + 24) % 24;
          var pos = raDecToAltAz(sRa, st[2], lat, lstDeg);
          if (pos.altDeg <= 1) return;
          var xy = proj(pos.altDeg, pos.azDeg);
          var sz = Math.max(1.8, 4.2 - st[3] * 1.0);
          ctx.beginPath();
          ctx.arc(xy.x, xy.y, sz, 0, Math.PI * 2);
          ctx.fillStyle = st[4];
          ctx.fill();
          if (st[3] < 1.3 || st[0] === "Polaris" || st[0] === "Pleiades" || st[0] === "Regulus") {
            ctx.fillStyle = "rgba(226,232,240,0.82)";
            ctx.font = "10px sans-serif";
            ctx.fillText(st[0], xy.x + 5, xy.y + 3);
          }
        });
      }

      // Special Star of Bethlehem Jupiter–Venus conjunction marker
      if (state.year === -2 && state.month === 6) {
        var jPos = raDecToAltAz((10.14 + raShiftHr + 24) % 24, 12.6, lat, lstDeg);
        if (jPos.altDeg > -2) {
          var jxy = proj(Math.max(4, jPos.altDeg), jPos.azDeg);
          var glow = ctx.createRadialGradient(jxy.x, jxy.y, 1, jxy.x, jxy.y, 18);
          glow.addColorStop(0, "rgba(254,249,195,1)");
          glow.addColorStop(0.4, "rgba(251,191,36,0.75)");
          glow.addColorStop(1, "rgba(251,191,36,0)");
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(jxy.x, jxy.y, 18, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fef08a";
          ctx.font = "bold 11px sans-serif";
          ctx.fillText("Jupiter + Venus Conjunction", jxy.x - 55, jxy.y - 16);
        }
      }

      // Sun (with Bur-Sagale total solar eclipse corona!)
      if (sunPos.altDeg > -2) {
        var sxy = proj(Math.max(2, sunPos.altDeg), sunPos.azDeg);
        if (isBurSagale && Math.abs(state.hour - 10.25) < 1.0) {
          ctx.beginPath(); ctx.arc(sxy.x, sxy.y, 14, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(254,240,138,0.45)"; ctx.fill();
          ctx.beginPath(); ctx.arc(sxy.x, sxy.y, 9, 0, Math.PI * 2);
          ctx.fillStyle = "#020617"; ctx.fill();
          ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = "#fde68a"; ctx.font = "bold 11px sans-serif";
          ctx.fillText("Total Solar Eclipse (763 BC)", sxy.x + 14, sxy.y + 4);
        } else {
          ctx.beginPath(); ctx.arc(sxy.x, sxy.y, 10, 0, Math.PI * 2);
          ctx.fillStyle = "#fde047"; ctx.fill();
          ctx.fillStyle = "#fef9c3"; ctx.font = "bold 11px sans-serif";
          ctx.fillText("Sun", sxy.x + 13, sxy.y + 4);
        }
      }

      // Moon
      if (moonPos.altDeg > 0 || isCrucifixionEclipse) {
        var mAlt = isCrucifixionEclipse ? Math.max(8, moonPos.altDeg) : moonPos.altDeg;
        var mAz = isCrucifixionEclipse ? 102 : moonPos.azDeg;
        var mxy = proj(mAlt, mAz);
        ctx.beginPath(); ctx.arc(mxy.x, mxy.y, 8, 0, Math.PI * 2);
        ctx.fillStyle = isCrucifixionEclipse ? "#dc2626" : "#e2e8f0";
        ctx.fill();
        ctx.fillStyle = isCrucifixionEclipse ? "#fca5a5" : "#cbd5e1";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText(isCrucifixionEclipse ? "Passover Blood Moon Eclipse" : "Moon", mxy.x + 11, mxy.y + 4);
      }

      // Compass labels
      ctx.fillStyle = "#7dd3fc";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("N", cx, cy - R - 6);
      ctx.fillText("S", cx, cy + R + 14);
      ctx.fillText("E", cx - R - 10, cy + 4);
      ctx.fillText("W", cx + R + 10, cy + 4);
      ctx.textAlign = "left";

      var hh = Math.floor(state.hour);
      var mm = Math.round((state.hour - hh) * 60);
      var hrStr = (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm;
      dateBadge.textContent = formatYear(state.year) + " · Month " + state.month + " Day " + state.day + " · " + hrStr;
      var phaseName = isCrucifixionEclipse ? "Blood Moon Eclipse (14 Nisan)" :
        (synodic < 0.08 || synodic > 0.92) ? "New Moon" :
        (synodic < 0.42) ? "Waxing Moon" :
        (synodic < 0.58) ? "Full Moon" : "Waning Moon";
      phaseBadge.textContent = phaseName;
      yVal.textContent = formatYear(state.year);
      hVal.textContent = hrStr;
      noteEl.textContent = pr ? pr.note : "Custom sky simulation over Jerusalem.";
      refBtn.textContent = "Read " + (pr ? pr.ref : "Psalm 19:1") + " (KJV)";
    }

    presetSel.addEventListener("change", function () {
      state.presetId = presetSel.value;
      var pr = getPreset();
      state.year = pr.year; state.month = pr.month; state.day = pr.day; state.hour = pr.hour;
      ySlider.value = String(pr.year);
      hSlider.value = String(pr.hour);
      drawSky();
    });
    ySlider.addEventListener("input", function () {
      var v = Number(ySlider.value);
      state.year = v === 0 ? 1 : v;
      drawSky();
    });
    hSlider.addEventListener("input", function () {
      state.hour = Number(hSlider.value);
      drawSky();
    });
    flyBtn.addEventListener("click", function () {
      var pr = getPreset();
      flyTo(pr.lat, pr.lon, 180000, -68, 0, 1.3);
    });
    refBtn.addEventListener("click", function () {
      var pr = getPreset();
      openVerse(pr ? pr.ref : "Psalm 19:1");
    });

    drawSky();
    return Promise.resolve({ count: SKY_PRESETS.length });
  }

  /* =========================================================================
   * 5. BIBLE GEOGRAPHY QUIZ MODE (btl-geo-quiz)
   * ========================================================================= */
  function haversineKm(lat1, lon1, lat2, lon2) {
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLon = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function detachQuizClick() {
    if (quizClickHandler) {
      try { quizClickHandler.destroy(); } catch (_) {}
      quizClickHandler = null;
    }
  }

  function openGeoQuiz() {
    var key = "btl-geo-quiz";
    var p = createPanel(key, "Bible Geography Quiz Mode — Find It on the 3D Globe", {
      onClose: function () {
        detachQuizClick();
        clearEntities(key);
      }
    });
    return fetchJson("/bible-release4/data/quiz-climate.json").then(function (data) {
      var allQ = data.quiz || [];
      var deck = [];
      var round = 0;
      var score = 0;
      var streak = 0;
      var awaitingGuess = false;

      p.body.innerHTML =
        '<div class="br4-row">' +
          '<select class="br4-select br4-qz-era" aria-label="Quiz Era">' +
            '<option value="All">All Eras (40 Sites)</option>' +
            '<option value="Old Testament">Old Testament</option>' +
            '<option value="Gospels & Jesus">Gospels &amp; Jesus</option>' +
            '<option value="Acts & Paul">Acts &amp; Paul</option>' +
          '</select>' +
          '<select class="br4-select br4-qz-diff" aria-label="Difficulty">' +
            '<option value="All">All Difficulties</option>' +
            '<option value="Easy">Easy</option>' +
            '<option value="Medium">Medium</option>' +
            '<option value="Hard">Hard</option>' +
          '</select>' +
          '<button type="button" class="br4-btn is-green br4-qz-start">New 10-Round Quiz</button>' +
        '</div>' +
        '<div class="br4-stat-grid">' +
          '<div class="br4-stat"><b class="br4-qz-round">1 / 10</b><span>Round</span></div>' +
          '<div class="br4-stat"><b class="br4-qz-score">0</b><span>Points</span></div>' +
          '<div class="br4-stat"><b class="br4-qz-streak">0</b><span>Streak (&lt;150 km)</span></div>' +
        '</div>' +
        '<div class="br4-card br4-qz-prompt"></div>' +
        '<div class="br4-card br4-qz-result" style="display:none;"></div>' +
        '<div class="br4-note">' + esc(data.credit) + '</div>';

      var eraSel = p.body.querySelector(".br4-qz-era");
      var diffSel = p.body.querySelector(".br4-qz-diff");
      var startBtn = p.body.querySelector(".br4-qz-start");
      var roundEl = p.body.querySelector(".br4-qz-round");
      var scoreEl = p.body.querySelector(".br4-qz-score");
      var streakEl = p.body.querySelector(".br4-qz-streak");
      var promptEl = p.body.querySelector(".br4-qz-prompt");
      var resultEl = p.body.querySelector(".br4-qz-result");

      function updateStats() {
        roundEl.textContent = Math.min(round + 1, deck.length) + " / " + deck.length;
        scoreEl.textContent = String(score);
        streakEl.textContent = String(streak);
      }

      function showRound() {
        clearEntities(key);
        resultEl.style.display = "none";
        if (round >= deck.length) {
          awaitingGuess = false;
          promptEl.innerHTML =
            '<div style="font-size:16px;font-weight:800;color:#86efac;">Quiz Complete!</div>' +
            '<div style="font-size:13.5px;color:#f8fafc;margin:6px 0;">Final Score: <b>' + score + '</b> / ' + (deck.length * 1000) + ' points</div>' +
            '<div class="br4-note">Pick another era or difficulty above and click New 10-Round Quiz to play again.</div>';
          return;
        }
        awaitingGuess = true;
        updateStats();
        var q = deck[round];
        promptEl.innerHTML =
          '<div class="br4-row" style="justify-content:space-between;">' +
            '<span class="br4-badge is-amber">' + esc(q.dateLabel) + '</span>' +
            '<span class="br4-badge">' + esc(q.era) + ' · ' + esc(q.diff) + '</span>' +
          '</div>' +
          '<div style="font-size:14.5px;font-weight:800;color:#f8fafc;margin-top:6px;">Click on the 3D Globe to find this Biblical site:</div>' +
          '<div style="font-size:13px;color:#e2e8f0;margin-top:5px;line-height:1.45;">' + esc(q.clue) + '</div>' +
          '<div class="br4-row" style="margin-top:8px;">' +
            '<button type="button" class="br4-btn br4-qz-reveal">Reveal Answer</button>' +
          '</div>';
        promptEl.querySelector(".br4-qz-reveal").addEventListener("click", function () {
          if (!awaitingGuess) return;
          handleGuess(null, null);
        });
      }

      function handleGuess(gLat, gLon) {
        if (!awaitingGuess || round >= deck.length) return;
        awaitingGuess = false;
        var q = deck[round];
        var distKm = (gLat != null && gLon != null) ? haversineKm(gLat, gLon, q.lat, q.lon) : null;
        var pts = distKm == null ? 0 : Math.round(1000 * Math.exp(-distKm / 320));
        score += pts;
        if (distKm != null && distKm <= 150) streak += 1; else streak = 0;
        updateStats();

        var Cesium = root.Cesium;
        if (Cesium) {
          if (gLat != null && gLon != null) {
            addEntity(key, {
              name: "Your Guess",
              position: Cesium.Cartesian3.fromDegrees(gLon, gLat, 80),
              point: { pixelSize: 11, color: Cesium.Color.fromCssColorString("#f59e0b"), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
              label: { text: "Your Guess", font: "bold 11px sans-serif", fillColor: Cesium.Color.fromCssColorString("#fde68a"), outlineColor: Cesium.Color.BLACK, outlineWidth: 2, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -15) }
            });
            addEntity(key, {
              polyline: {
                positions: Cesium.Cartesian3.fromDegreesArray([gLon, gLat, q.lon, q.lat]),
                width: 3,
                clampToGround: true,
                material: Cesium.Color.fromCssColorString("#38bdf8")
              }
            });
          }
          addEntity(key, {
            name: q.name + " (" + q.dateLabel + ")",
            position: Cesium.Cartesian3.fromDegrees(q.lon, q.lat, 80),
            point: { pixelSize: 14, color: Cesium.Color.fromCssColorString("#22c55e"), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
            label: { text: q.name + " (" + q.dateLabel + ")", font: "bold 12px sans-serif", fillColor: Cesium.Color.fromCssColorString("#86efac"), outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -18), disableDepthTestDistance: Number.POSITIVE_INFINITY }
          });
        }

        var distText = distKm == null
          ? "Answer revealed (+0 pts)"
          : Math.round(distKm) + " km (" + Math.round(distKm * 0.621371) + " mi) away · +" + pts + " pts";

        resultEl.style.display = "block";
        resultEl.innerHTML =
          '<div class="br4-row" style="justify-content:space-between;">' +
            '<b style="font-size:14px;color:#86efac;">' + esc(q.name) + ' (' + esc(q.dateLabel) + ')</b>' +
            '<span class="br4-badge is-green">' + esc(distText) + '</span>' +
          '</div>' +
          '<div class="br4-note" style="color:#e2e8f0;margin:6px 0;">' + esc(q.fact) + '</div>' +
          '<div class="br4-row">' +
            '<button type="button" class="br4-ref-btn br4-qz-ref">Read ' + esc(q.ref) + ' (KJV)</button>' +
            '<button type="button" class="br4-btn is-primary br4-qz-next">' + (round + 1 < deck.length ? 'Next Round &rarr;' : 'See Final Score') + '</button>' +
          '</div>';
        resultEl.querySelector(".br4-qz-ref").addEventListener("click", function () { openVerse(q.ref); });
        resultEl.querySelector(".br4-qz-next").addEventListener("click", function () { round += 1; showRound(); });
      }

      function attachClick() {
        detachQuizClick();
        var v = resolveViewer(null);
        var Cesium = root.Cesium;
        if (!v || v.isDestroyed() || !Cesium) return;
        quizClickHandler = new Cesium.ScreenSpaceEventHandler(v.scene.canvas);
        quizClickHandler.setInputAction(function (click) {
          if (!awaitingGuess) return;
          var cart = v.camera.pickEllipsoid(click.position, v.scene.globe.ellipsoid);
          if (!cart) return;
          var ll = Cesium.Cartographic.fromCartesian(cart);
          handleGuess(Cesium.Math.toDegrees(ll.latitude), Cesium.Math.toDegrees(ll.longitude));
        }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
      }

      function startQuiz() {
        var era = eraSel.value;
        var diff = diffSel.value;
        var pool = allQ.filter(function (q) {
          if (era !== "All" && q.era !== era) return false;
          if (diff !== "All" && q.diff !== diff) return false;
          return true;
        });
        if (pool.length < 3) pool = allQ.slice();
        // Shuffle pool
        deck = pool.slice().sort(function () { return Math.random() - 0.5; }).slice(0, Math.min(10, pool.length));
        round = 0; score = 0; streak = 0;
        attachClick();
        flyTo(33.5, 34.0, 2200000, -82, 0, 1.2);
        showRound();
      }

      startBtn.addEventListener("click", startQuiz);
      eraSel.addEventListener("change", startQuiz);
      diffSel.addEventListener("change", startQuiz);
      startQuiz();
      return { count: allQ.length };
    });
  }

  /* =========================================================================
   * 6. BIBLICAL CLIMATE, SEASONS & HARVESTS (ba-climate-seasons)
   * ========================================================================= */
  function openClimateSeasons() {
    var key = "ba-climate-seasons";
    var p = createPanel(key, "Biblical Climate, Seasons & Harvest Calendar", {
      onClose: function () { clearEntities(key); }
    });
    return fetchJson("/bible-release4/data/quiz-climate.json").then(function (data) {
      var zones = data.climateZones || [];
      var seasons = data.seasons || [];
      var activeSeasonIdx = 2; // Barley Harvest & Passover default

      p.body.innerHTML =
        '<div class="br4-row br4-cl-seasons">' +
          seasons.map(function (s, i) {
            return '<button type="button" class="br4-btn' + (i === activeSeasonIdx ? ' is-primary' : '') + '" data-i="' + i + '">' + esc(s.name.split(" &")[0].split(" /")[0]) + '</button>';
          }).join("") +
        '</div>' +
        '<div class="br4-card br4-cl-season-card"></div>' +
        '<div class="br4-list br4-cl-zones"></div>' +
        '<div class="br4-note">' + esc(data.credit) + '</div>';

      var seasonBtns = p.body.querySelector(".br4-cl-seasons");
      var seasonCard = p.body.querySelector(".br4-cl-season-card");
      var zoneList = p.body.querySelector(".br4-cl-zones");

      function renderSeason(sIdx, doFly) {
        activeSeasonIdx = sIdx;
        var s = seasons[sIdx];
        seasonBtns.querySelectorAll("button").forEach(function (b) {
          b.classList.toggle("is-primary", Number(b.getAttribute("data-i")) === sIdx);
        });
        seasonCard.innerHTML =
          '<div class="br4-row" style="justify-content:space-between;">' +
            '<span class="br4-badge is-green">' + esc(s.months) + '</span>' +
            '<span class="br4-badge is-amber">' + esc(s.hebrew) + '</span>' +
          '</div>' +
          '<div style="font-size:14.5px;font-weight:800;color:#f8fafc;margin-top:6px;">' + esc(s.name) + '</div>' +
          '<div class="br4-note" style="color:#e2e8f0;margin:5px 0 8px;">' + esc(s.desc) + '</div>' +
          '<button type="button" class="br4-ref-btn br4-cl-ref">Read ' + esc(s.ref.split(";")[0]) + ' (KJV)</button>';
        seasonCard.querySelector(".br4-cl-ref").addEventListener("click", function () { openVerse(s.ref); });

        clearEntities(key);
        var Cesium = root.Cesium;
        if (Cesium) {
          zones.forEach(function (z) {
            var isAct = s.activeZones.indexOf(z.id) >= 0;
            var flat = [];
            var sumLat = 0, sumLon = 0;
            z.coords.forEach(function (pt) { flat.push(pt[0], pt[1]); sumLon += pt[0]; sumLat += pt[1]; });
            var cLon = sumLon / z.coords.length, cLat = sumLat / z.coords.length;
            var col = Cesium.Color.fromCssColorString(z.color || "#22c55e");
            addEntity(key, {
              name: z.name + " (" + z.dateLabel + ")",
              polygon: {
                hierarchy: Cesium.Cartesian3.fromDegreesArray(flat),
                material: col.withAlpha(isAct ? 0.34 : 0.14),
                outline: true,
                outlineColor: col.withAlpha(isAct ? 0.95 : 0.45),
                outlineWidth: isAct ? 3 : 1
              },
              description:
                "<div style='font-family:sans-serif;line-height:1.45'>" +
                "<b>" + esc(z.name) + "</b> (" + esc(z.dateLabel) + ")<br/>" +
                "Rainfall: " + esc(z.rainfall) + " · Elevation: " + esc(z.elevation) + "<br/>" +
                "Crops: " + esc(z.crops) + "<br/>" +
                "Scripture: " + esc(z.ref) + "<br/>" +
                esc(z.summary) + "</div>"
            });
            addEntity(key, {
              position: Cesium.Cartesian3.fromDegrees(cLon, cLat, 50),
              label: {
                text: z.name.split(" (")[0] + " · " + z.rainfall,
                font: (isAct ? "bold 11.5px" : "10.5px") + " sans-serif",
                fillColor: isAct ? Cesium.Color.WHITE : Cesium.Color.fromCssColorString("#cbd5e1"),
                outlineColor: Cesium.Color.BLACK,
                outlineWidth: 2,
                style: Cesium.LabelStyle.FILL_AND_OUTLINE
              }
            });
          });
        }

        zoneList.innerHTML = zones.map(function (z) {
          var isAct = s.activeZones.indexOf(z.id) >= 0;
          return '<div class="br4-list-item' + (isAct ? ' is-selected' : '') + '">' +
            '<div><b style="color:' + esc(z.color) + ';">' + esc(z.name) + '</b> <span class="br4-note">(' + esc(z.dateLabel) + ')</span>' +
              '<div class="br4-note">Rain: ' + esc(z.rainfall) + ' · Elev: ' + esc(z.elevation) + ' · Crops: ' + esc(z.crops) + '</div></div>' +
            (isAct ? '<span class="br4-badge is-green">Peak Season</span>' : '') +
          '</div>';
        }).join("");

        if (doFly) flyTo(32.3, 37.8, 1750000, -82, 0, 1.2);
      }

      seasonBtns.addEventListener("click", function (ev) {
        var b = ev.target.closest("button[data-i]");
        if (!b) return;
        renderSeason(Number(b.getAttribute("data-i")), false);
      });

      renderSeason(activeSeasonIdx, true);
      return { count: zones.length };
    });
  }

  /* =========================================================================
   * Extra-Layers Loader & Registration ({ add, remove } interface)
   * ========================================================================= */
  function addLayer(Lr, s, api) {
    viewerRef = resolveViewer(api);
    var key = Lr.key;
    var prom;
    if (key === "ba-3d-landmarks") prom = open3DLandmarks();
    else if (key === "ba-climate-seasons") prom = openClimateSeasons();
    else if (key === "btl-cross-refs") prom = openCrossRefs();
    else if (key === "btl-prophecy-fly") prom = openProphecyFly();
    else if (key === "btl-sky-view") prom = openSkyView();
    else if (key === "btl-geo-quiz") prom = openGeoQuiz();
    else prom = Promise.resolve({ count: 0 });

    prom = Promise.resolve(prom).catch(function (err) {
      var pnl = panels[key];
      if (pnl && pnl.body && pnl.body.querySelector(".br4-loading")) {
        pnl.body.innerHTML = '<div class="br4-note br4-load-error">Could not load the data for this panel. Switch the layer off and on to try again.</div>';
      }
      throw err;
    });
    return prom.then(function (res) {
      layerMeta[key] = res;
      return { toolKey: key, count: (res && res.count) || 1 };
    });
  }

  function removeLayer(Lr) {
    var key = Lr.key;
    hidePanel(key);
    clearEntities(key);
    if (key === "btl-geo-quiz") detachQuizClick();
    if (key === "btl-prophecy-fly" && prophecyTimer) { clearInterval(prophecyTimer); prophecyTimer = null; }
  }

  var loader = { add: addLayer, remove: removeLayer };
  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register(KIND, loader);
    registered = true;
  }
  register();
  if (!registered) {
    var tries = 0;
    var poll = setInterval(function () {
      register();
      if (registered || ++tries > 400) clearInterval(poll);
    }, 25);
    document.addEventListener("DOMContentLoaded", register);
  }

  root.GsaBibleRelease4 = {
    kind: KIND,
    layers: LAYER_DEFS,
    speak: root.GBH_SPEAK
  };
})(window);
