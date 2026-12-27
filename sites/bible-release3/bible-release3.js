/* Global Bible History — Release 3: Archaeology, Languages, Early Church & Core Study Tools
 * Scope: globalbiblehistory.app ONLY. ZERO outbound links anywhere.
 * Every pin, polygon, discovery, and event is explicitly dated.
 * Every floating panel has Minimize (-), Full Screen (⛶), Close (×), and title-bar drag (desktop & mobile).
 * Play Timeline layers remain strictly separate — opening any layer or tool never auto-starts the timeline.
 */
(function (root) {
  "use strict";

  var KIND = "bible-release3";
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
    { key: "ba-archaeology", name: "Archaeological Discoveries & Inscriptions (30)", group: ARCH_GROUP, sub: "Archaeology & History", color: "#f59e0b",
      credit: "Curated Biblical Archaeology & Epigraphy Records",
      desc: "30 major dated Biblical archaeology finds & inscriptions with findspots, discovery years, and corroborated Scripture." },
    { key: "ba-table-of-nations", name: "Table of Nations (Genesis 10)", group: ARCH_GROUP, sub: "Archaeology & History", color: "#22c55e",
      credit: "Genesis 10 Historical Geography",
      desc: "Dated draped territories and settlement markers for the lineages of Shem, Ham, and Japheth (c. 2300–2000 BC)." },
    { key: "ba-languages", name: "Biblical Languages (Hebrew, Aramaic, Greek)", group: ARCH_GROUP, sub: "Archaeology & History", color: "#38bdf8",
      credit: "Biblical Semitic & Hellenistic Linguistics",
      desc: "Dated draped territories showing where Biblical Hebrew, Imperial/Biblical Aramaic, and Koine Greek were spoken and written." },
    { key: "ba-natural-events", name: "Earthquakes, Eclipses, Plagues & Famines", group: ARCH_GROUP, sub: "Archaeology & History", color: "#ef4444",
      credit: "Biblical Natural Events & Historical/Geological Records",
      desc: "28 dated natural events from Scripture cross-checked with archaeological, astronomical, and geological records." },
    { key: "ba-early-church", name: "Early Church, Councils & Fathers (AD 100–500)", group: ARCH_GROUP, sub: "Archaeology & History", color: "#a855f7",
      credit: "Early Church History & Ecumenical Councils",
      desc: "Post-Acts spread of Christianity, Ecumenical Councils (Nicaea, Constantinople, Ephesus, Chalcedon), and Early Church Fathers." },
    { key: "ba-manuscripts", name: "Bible Manuscript Discoveries", group: ARCH_GROUP, sub: "Archaeology & History", color: "#14b8a6",
      credit: "Biblical Manuscript Discovery Records",
      desc: "14 major dated manuscript finds: Dead Sea Scrolls, P52, Oxyrhynchus, Chester Beatty, Bodmer, Sinaiticus, Vaticanus, Aleppo & Leningrad." },
    { key: "btl-kjv-reader", name: "KJV Bible Reader (Built-in, Offline)", group: TOOLS_GROUP, sub: "Study Tools & Timelines", color: "#38bdf8",
      credit: "King James Version (1769, Public Domain)",
      desc: "Read all 66 books (31,102 verses) offline inside the site, search verses, click any Scripture reference on pins, and map places in any chapter." },
    { key: "btl-map-builder", name: "Custom Study / Sermon Map Builder & Text Mapper", group: TOOLS_GROUP, sub: "Study Tools & Timelines", color: "#22c55e",
      credit: "OpenBible.info Geocoding (CC BY 4.0) + Local Storage",
      desc: "Paste any Bible passage or sermon notes to auto-map places, build custom multi-stop maps, save locally, and export a clean PNG snapshot." },
    { key: "btl-weights-feasts", name: "Weights, Measures, Coins & Hebrew Feasts", group: TOOLS_GROUP, sub: "Study Tools & Timelines", color: "#f59e0b",
      credit: "Biblical Metrology & Leviticus 23 Sacred Calendar",
      desc: "Convert cubits, stadia, shekels, talents, ephahs, and denarii to modern units & wages, plus explore the 12 Hebrew months and Biblical Feasts." }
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
  var extraHandles = {};
  var panels = {};
  var toolEntities = {};
  var globePick = null;
  var globeHandler = null;
  var topZ = 1280;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^\$\{\}()|[\]\\]/g, "\\$&");
  }

  function fetchJson(url) {
    if (jsonCache[url]) return jsonCache[url];
    jsonCache[url] = fetch(url).then(function (r) {
      if (!r.ok) throw new Error("Failed to load " + url + " (" + r.status + ")");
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

  function getViewer() {
    var v = resolveViewer(null);
    if (v && !v.isDestroyed()) return v;
    return null;
  }

  function clearExtraEntities(key) {
    var h = extraHandles[key];
    var v = getViewer();
    if (h && h.entities && v && v.entities) {
      h.entities.forEach(function (e) {
        try { v.entities.remove(e); } catch (_) {}
      });
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    }
    delete extraHandles[key];
  }

  function clearToolEntities(key) {
    var list = toolEntities[key];
    var v = getViewer();
    if (list && v && v.entities) {
      list.forEach(function (e) {
        try { v.entities.remove(e); } catch (_) {}
      });
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    }
    toolEntities[key] = [];
  }

  function addToolEntity(key, spec) {
    var v = getViewer();
    if (!v || !v.entities) return null;
    if (!toolEntities[key]) toolEntities[key] = [];
    var ent = v.entities.add(spec);
    toolEntities[key].push(ent);
    return ent;
  }

  function applyPerPinColors(handle) {
    var Cesium = root.Cesium;
    if (!Cesium || !handle || !handle.points) return;
    var c = handle.points;
    for (var i = 0, n = c.length; i < n; i += 1) {
      var p = c.get(i);
      if (p && p.id && p.id.pinColor) {
        p.color = Cesium.Color.fromCssColorString(p.id.pinColor);
      }
    }
  }

  function flyToPoints(pts, minRange) {
    var v = getViewer();
    var Cesium = root.Cesium;
    if (!v || v.isDestroyed() || !Cesium || !pts || !pts.length || root.__gsaTimelineStepping) return;
    try {
      var c3 = [];
      for (var i = 0; i < pts.length; i += 1) {
        if (Number.isFinite(pts[i].lat) && Number.isFinite(pts[i].lon)) {
          c3.push(Cesium.Cartesian3.fromDegrees(pts[i].lon, pts[i].lat, 0));
        }
      }
      if (!c3.length) return;
      var sphere = Cesium.BoundingSphere.fromPoints(c3);
      var range = Math.max(sphere.radius * 2.5, minRange || 450000);
      if (range > 7500000) range = 5800000;
      v.camera.cancelFlight();
      v.camera.flyToBoundingSphere(sphere, {
        duration: 1.05,
        offset: new Cesium.HeadingPitchRange(0, -Math.PI / 2, range)
      });
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    } catch (_) {}
  }

  function flyToSingle(lat, lon, height) {
    var v = getViewer();
    if (!v || !root.Cesium) return;
    try {
      v.camera.flyTo({
        destination: root.Cesium.Cartesian3.fromDegrees(lon, lat, height || 220000),
        duration: 1.0
      });
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    } catch (_) {}
  }

  function ensureGlobePickHandler() {
    var v = getViewer();
    if (globeHandler || !v || !root.Cesium) return;
    var Cesium = root.Cesium;
    globeHandler = new Cesium.ScreenSpaceEventHandler(v.scene.canvas);
    globeHandler.setInputAction(function (movement) {
      var cv = getViewer();
      if (!globePick || !cv) return;
      var cart = cv.camera.pickEllipsoid(movement.position, cv.scene.globe.ellipsoid);
      if (!cart) return;
      var c = Cesium.Cartographic.fromCartesian(cart);
      var lat = Cesium.Math.toDegrees(c.latitude);
      var lon = Cesium.Math.toDegrees(c.longitude);
      globePick.onPick(lat, lon);
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }

  function setGlobePick(toolKey, onPick) {
    ensureGlobePickHandler();
    var v = getViewer();
    if (!toolKey || !onPick) {
      globePick = null;
      if (v && v.canvas) v.canvas.style.cursor = "";
      return;
    }
    globePick = { toolKey: toolKey, onPick: onPick };
    if (v && v.canvas) v.canvas.style.cursor = "crosshair";
  }

  /* =========================================================================
   * Shared Draggable / Minimizable / Full-Screenable / Closable Panel Factory
   * ========================================================================= */
  function makeDraggable(panel, handle) {
    var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    function start(ev) {
      if (ev.target && ev.target.closest && ev.target.closest("button, input, select, textarea")) return;
      if (panel.classList.contains("is-full")) return;
      var pt = ev.touches ? ev.touches[0] : ev;
      dragging = true;
      panel.style.zIndex = String(++topZ);
      var rect = panel.getBoundingClientRect();
      sx = pt.clientX; sy = pt.clientY;
      ox = rect.left; oy = rect.top;
      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.left = ox + "px";
      panel.style.top = oy + "px";
      ev.preventDefault();
    }
    function move(ev) {
      if (!dragging) return;
      var pt = ev.touches ? ev.touches[0] : ev;
      var nx = Math.max(4, Math.min(window.innerWidth - 90, ox + (pt.clientX - sx)));
      var ny = Math.max(4, Math.min(window.innerHeight - 44, oy + (pt.clientY - sy)));
      panel.style.left = nx + "px";
      panel.style.top = ny + "px";
    }
    function end() { dragging = false; }
    handle.addEventListener("mousedown", start);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", end);
    handle.addEventListener("touchstart", start, { passive: false });
    window.addEventListener("touchmove", move, { passive: true });
    window.addEventListener("touchend", end);
  }

  function createPanel(key, title, opts) {
    if (panels[key]) {
      panels[key].root.classList.remove("is-hidden");
      panels[key].root.style.zIndex = String(++topZ);
      return panels[key];
    }
    opts = opts || {};
    var el = document.createElement("div");
    el.id = "br3-panel-" + key;
    el.className = "btl-panel" + (opts.wide ? " btl-wide" : "");
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", title);
    el.style.zIndex = String(++topZ);
    el.innerHTML =
      '<div class="btl-head">' +
        '<span class="btl-title">' + esc(title) + '</span>' +
        '<span class="btl-actions">' +
          '<button type="button" class="btl-btn-icon btl-min" title="Minimize" aria-label="Minimize">&minus;</button>' +
          '<button type="button" class="btl-btn-icon btl-fs" title="Full Screen" aria-label="Full Screen">&#x26F6;</button>' +
          '<button type="button" class="btl-btn-icon btl-close" title="Close" aria-label="Close">&times;</button>' +
        '</span>' +
      '</div>' +
      '<div class="btl-body"></div>';
    document.body.appendChild(el);

    var head = el.querySelector(".btl-head");
    var body = el.querySelector(".btl-body");
    var minBtn = el.querySelector(".btl-min");
    var fsBtn = el.querySelector(".btl-fs");
    var closeBtn = el.querySelector(".btl-close");
    var st = { minimized: false, fullscreen: false };

    el.addEventListener("mousedown", function () { el.style.zIndex = String(++topZ); });
    makeDraggable(el, head);

    minBtn.addEventListener("click", function () {
      st.minimized = !st.minimized;
      if (st.minimized && st.fullscreen) {
        st.fullscreen = false;
        el.classList.remove("is-full");
      }
      el.classList.toggle("is-min", st.minimized);
      minBtn.innerHTML = st.minimized ? "+" : "&minus;";
      minBtn.title = st.minimized ? "Restore" : "Minimize";
    });

    fsBtn.addEventListener("click", function () {
      st.fullscreen = !st.fullscreen;
      if (st.fullscreen && st.minimized) {
        st.minimized = false;
        el.classList.remove("is-min");
        minBtn.innerHTML = "&minus;";
      }
      el.classList.toggle("is-full", st.fullscreen);
      fsBtn.title = st.fullscreen ? "Exit Full Screen" : "Full Screen";
    });

    closeBtn.addEventListener("click", function () {
      hidePanel(key);
      if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) {
        root.GsaExtraLayers.setActive(key, false);
      }
    });

    panels[key] = { root: el, body: body, state: st };
    return panels[key];
  }

  function hidePanel(key) {
    if (panels[key]) panels[key].root.classList.add("is-hidden");
    if (globePick && globePick.toolKey === key) setGlobePick(null, null);
    clearToolEntities(key);
  }

  /* =========================================================================
   * Scripture Reference Parser & Global Click-to-Open KJV Wiring
   * ========================================================================= */
  var BOOK_ALIASES = [
    ["Genesis", ["gen","ge","gn"]],
    ["Exodus", ["exod","exo","ex"]],
    ["Leviticus", ["lev","le","lv"]],
    ["Numbers", ["num","nu","nm","nb"]],
    ["Deuteronomy", ["deut","deu","dt"]],
    ["Joshua", ["josh","jos","jsh"]],
    ["Judges", ["judg","jdg","jg","jdgs"]],
    ["Ruth", ["ruth","rth","ru"]],
    ["1 Samuel", ["1 sam","1sam","1 sa","1sa","1sm"]],
    ["2 Samuel", ["2 sam","2sam","2 sa","2sa","2sm"]],
    ["1 Kings", ["1 kgs","1kgs","1 ki","1ki","1kg","1 kings","1kings"]],
    ["2 Kings", ["2 kgs","2kgs","2 ki","2ki","2kg","2 kings","2kings"]],
    ["1 Chronicles", ["1 chr","1chr","1 ch","1ch","1 chron","1chron"]],
    ["2 Chronicles", ["2 chr","2chr","2 ch","2ch","2 chron","2chron"]],
    ["Ezra", ["ezra","ezr"]],
    ["Nehemiah", ["neh","ne"]],
    ["Esther", ["esth","est","es"]],
    ["Job", ["job","jb"]],
    ["Psalms", ["ps","psa","psalm","psalms","pss"]],
    ["Proverbs", ["prov","pro","pr","prv"]],
    ["Ecclesiastes", ["eccl","ecc","ec","qoh"]],
    ["Song of Solomon", ["song","sos","so","cant","song of songs"]],
    ["Isaiah", ["isa","is"]],
    ["Jeremiah", ["jer","je","jr"]],
    ["Lamentations", ["lam","la"]],
    ["Ezekiel", ["ezek","eze","ezk"]],
    ["Daniel", ["dan","da","dn"]],
    ["Hosea", ["hos","ho"]],
    ["Joel", ["joel","joe","jl"]],
    ["Amos", ["amos","am"]],
    ["Obadiah", ["obad","ob"]],
    ["Jonah", ["jonah","jon","jnh"]],
    ["Micah", ["mic","mc"]],
    ["Nahum", ["nah","na"]],
    ["Habakkuk", ["hab","hb"]],
    ["Zephaniah", ["zeph","zep","zp"]],
    ["Haggai", ["hag","hg"]],
    ["Zechariah", ["zech","zec","zc"]],
    ["Malachi", ["mal","ml"]],
    ["Matthew", ["matt","mat","mt"]],
    ["Mark", ["mark","mrk","mk","mr"]],
    ["Luke", ["luke","luk","lk"]],
    ["John", ["john","joh","jn","jhn"]],
    ["Acts", ["acts","act","ac"]],
    ["Romans", ["rom","ro","rm"]],
    ["1 Corinthians", ["1 cor","1cor","1 co","1co"]],
    ["2 Corinthians", ["2 cor","2cor","2 co","2co"]],
    ["Galatians", ["gal","ga"]],
    ["Ephesians", ["eph","ep"]],
    ["Philippians", ["phil","php","pp"]],
    ["Colossians", ["col","co"]],
    ["1 Thessalonians", ["1 thess","1thess","1 th","1th","1 thes"]],
    ["2 Thessalonians", ["2 thess","2thess","2 th","2th","2 thes"]],
    ["1 Timothy", ["1 tim","1tim","1 ti","1ti"]],
    ["2 Timothy", ["2 tim","2tim","2 ti","2ti"]],
    ["Titus", ["titus","tit","ti"]],
    ["Philemon", ["phlm","phm","philem"]],
    ["Hebrews", ["heb","he"]],
    ["James", ["jas","jam","jm"]],
    ["1 Peter", ["1 pet","1pet","1 pe","1pe","1 pt"]],
    ["2 Peter", ["2 pet","2pet","2 pe","2pe","2 pt"]],
    ["1 John", ["1 john","1john","1 jn","1jn","1 jo"]],
    ["2 John", ["2 john","2john","2 jn","2jn","2 jo"]],
    ["3 John", ["3 john","3john","3 jn","3jn","3 jo"]],
    ["Jude", ["jude","jud","jd"]],
    ["Revelation", ["rev","re","rv","apoc"]]
  ];

  var ALIAS_MAP = {};
  var BOOK_PATTERN_PARTS = [];
  BOOK_ALIASES.forEach(function (entry, idx) {
    var canonical = entry[0];
    var list = [canonical.toLowerCase()].concat(entry[1]);
    list.forEach(function (a) {
      ALIAS_MAP[a.replace(/\./g, "").replace(/\s+/g, " ").trim()] = idx;
      BOOK_PATTERN_PARTS.push(escapeRegExp(a).replace(/ /g, "\\s+"));
    });
  });
  BOOK_PATTERN_PARTS.sort(function (a, b) { return b.length - a.length; });
  var VERSE_REGEX = new RegExp(
    "\\b(" + BOOK_PATTERN_PARTS.join("|") + ")\\.?\\s+(\\d{1,3})(?::(\\d{1,3})(?:[\u2013\u2014-](\\d{1,3})(?::(\\d{1,3}))?)?)?",
    "gi"
  );

  function parseVerseRef(refStr) {
    if (!refStr) return null;
    // Use a private copy: resetting the shared VERSE_REGEX.lastIndex here made the
    // Text Mapper's while (VERSE_REGEX.exec(...)) loop restart forever and froze the page.
    var re = new RegExp(VERSE_REGEX.source, VERSE_REGEX.flags);
    var m = re.exec(String(refStr));
    if (!m) return null;
    var key = m[1].toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim();
    var bIdx = ALIAS_MAP[key];
    if (bIdx == null) return null;
    var ch = Math.max(1, parseInt(m[2], 10) || 1);
    var vStart = m[3] ? Math.max(1, parseInt(m[3], 10) || 1) : 0;
    var vEnd = (m[4] && !m[5]) ? Math.max(vStart, parseInt(m[4], 10) || vStart) : vStart;
    return { bookIdx: bIdx, chapter: ch, vStart: vStart, vEnd: vEnd, label: m[0] };
  }

  function linkifyRefsHtml(rawText) {
    var str = String(rawText || "");
    var out = "";
    var last = 0;
    VERSE_REGEX.lastIndex = 0;
    var m;
    while ((m = VERSE_REGEX.exec(str)) !== null) {
      out += esc(str.slice(last, m.index));
      var matched = m[0];
      out += '<button type="button" class="gbh-vlink" data-gbh-verse="' + esc(matched) + '" title="Read ' + esc(matched) + ' in built-in KJV Bible Reader">' + esc(matched) + '</button>';
      last = m.index + matched.length;
    }
    out += esc(str.slice(last));
    return out;
  }

  function upgradeElementRefs(el) {
    if (!el || el.dataset.gbhRefUpgraded === "1") return;
    if (el.querySelector("button.gbh-vlink, input, select, textarea")) return;
    var txt = el.textContent || "";
    VERSE_REGEX.lastIndex = 0;
    if (!VERSE_REGEX.test(txt)) return;
    el.dataset.gbhRefUpgraded = "1";
    el.innerHTML = linkifyRefsHtml(txt);
  }

  function scanAndUpgradeRefs(rootNode) {
    var scope = rootNode && rootNode.querySelectorAll ? rootNode : document;
    var nodes = scope.querySelectorAll(".bf-ref, .ba-exp-item-ref, .btl-ref, .gsx-card-ref, .bt-ref");
    for (var i = 0; i < nodes.length; i += 1) {
      upgradeElementRefs(nodes[i]);
    }
  }

  document.addEventListener("click", function (ev) {
    var btn = ev.target && ev.target.closest && ev.target.closest("[data-gbh-verse]");
    if (!btn) return;
    ev.preventDefault();
    ev.stopPropagation();
    openKjvAtRef(btn.getAttribute("data-gbh-verse"));
  });

  var refScanTimer = null;
  function scheduleRefScan() {
    if (refScanTimer) return;
    refScanTimer = setTimeout(function () {
      refScanTimer = null;
      scanAndUpgradeRefs(document);
    }, 120);
  }
  if (typeof MutationObserver !== "undefined") {
    var mo = new MutationObserver(scheduleRefScan);
    document.addEventListener("DOMContentLoaded", function () {
      if (document.body) mo.observe(document.body, { childList: true, subtree: true });
      scheduleRefScan();
    });
    if (document.body) {
      mo.observe(document.body, { childList: true, subtree: true });
      scheduleRefScan();
    }
  }

  /* =========================================================================
   * TOOL 1: Built-in Public-Domain KJV Bible Reader (btl-kjv-reader)
   * ========================================================================= */
  var kjvUi = null;
  var pendingKjvRef = null;
  var kjvLoading = null;

  function openKjvAtRef(refStr) {
    pendingKjvRef = parseVerseRef(refStr);
    if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) {
      root.GsaExtraLayers.setActive("btl-kjv-reader", true);
    }
    if (kjvUi && kjvUi.ready && pendingKjvRef) {
      createPanel("btl-kjv-reader", "KJV Bible Reader (Public Domain · Offline)", { wide: true });
      kjvUi.goTo(pendingKjvRef.bookIdx, pendingKjvRef.chapter, pendingKjvRef.vStart, pendingKjvRef.vEnd);
    } else if (!kjvLoading) {
      openKjvReader(pendingKjvRef);
    }
  }

  root.GBH_OPEN_VERSE = openKjvAtRef;

  function openKjvReader(initialRef) {
    var key = "btl-kjv-reader";
    var panel = createPanel(key, "KJV Bible Reader (Public Domain · Offline)", { wide: true });
    if (initialRef) pendingKjvRef = initialRef;

    if (kjvUi && kjvUi.ready) {
      if (pendingKjvRef) kjvUi.goTo(pendingKjvRef.bookIdx, pendingKjvRef.chapter, pendingKjvRef.vStart, pendingKjvRef.vEnd);
      return Promise.resolve();
    }
    if (kjvLoading) return kjvLoading;

    panel.body.innerHTML = '<div class="btl-loading">Loading KJV Bible (66 books, 31,102 verses)...</div>';
    kjvLoading = fetchJson("/bible-release3/data/kjv.json").then(function (kjv) {
      kjvLoading = null;
      var ref = pendingKjvRef;
      var books = kjv.books || [];
      var curBook = (ref && ref.bookIdx != null) ? ref.bookIdx : 0;
      var curCh = (ref && ref.chapter) ? ref.chapter : 1;
      var hlStart = (ref && ref.vStart) ? ref.vStart : 0;
      var hlEnd = (ref && ref.vEnd) ? ref.vEnd : 0;

      panel.body.innerHTML =
        '<div class="br3-kjv-toolbar">' +
          '<select class="br3-kjv-book" aria-label="Bible Book"></select>' +
          '<select class="br3-kjv-ch" aria-label="Chapter"></select>' +
          '<button type="button" class="br3-btn br3-kjv-prev" title="Previous Chapter">&lsaquo; Prev</button>' +
          '<button type="button" class="br3-btn br3-kjv-next" title="Next Chapter">Next &rsaquo;</button>' +
          '<button type="button" class="br3-btn br3-btn-primary br3-kjv-map">Map Places in This Chapter</button>' +
          '<button type="button" class="br3-btn br3-kjv-speak" title="Read chapter aloud">Read Aloud</button>' +
          '<button type="button" class="br3-btn br3-kjv-speak-stop" title="Stop narration">Stop</button>' +
          '<select class="br3-kjv-rate" aria-label="Read Aloud Speed">' +
            '<option value="0.85">0.85&times;</option>' +
            '<option value="1.0" selected>1.0&times;</option>' +
            '<option value="1.2">1.2&times;</option>' +
          '</select>' +
        '</div>' +
        '<div class="br3-kjv-toolbar">' +
          '<input type="search" class="br3-kjv-search" placeholder="Search all 31,102 KJV verses (e.g., shepherd, Damascus, faith)..." aria-label="Search KJV Bible" />' +
          '<button type="button" class="br3-btn br3-btn-accent br3-kjv-find">Search</button>' +
          '<button type="button" class="br3-btn br3-kjv-clear" style="display:none">Back to Chapter</button>' +
        '</div>' +
        '<div class="br3-kjv-status br3-note" style="margin:0 0 6px 0;"></div>' +
        '<div class="br3-kjv-content"></div>' +
        '<div class="br3-note">King James Version (1769, Public Domain) · 100% offline inside globalbiblehistory.app · Zero outbound links.</div>';

      var bookSel = panel.body.querySelector(".br3-kjv-book");
      var chSel = panel.body.querySelector(".br3-kjv-ch");
      var prevBtn = panel.body.querySelector(".br3-kjv-prev");
      var nextBtn = panel.body.querySelector(".br3-kjv-next");
      var mapBtn = panel.body.querySelector(".br3-kjv-map");
      var speakBtn = panel.body.querySelector(".br3-kjv-speak");
      var speakStopBtn = panel.body.querySelector(".br3-kjv-speak-stop");
      var rateSel = panel.body.querySelector(".br3-kjv-rate");
      function stopKjvSpeech() {
        if (root.GBH_SPEAK && root.GBH_SPEAK.stop) root.GBH_SPEAK.stop();
        if (speakBtn) speakBtn.textContent = "Read Aloud";
      }
      var searchInp = panel.body.querySelector(".br3-kjv-search");
      var findBtn = panel.body.querySelector(".br3-kjv-find");
      var clearBtn = panel.body.querySelector(".br3-kjv-clear");
      var statusEl = panel.body.querySelector(".br3-kjv-status");
      var contentEl = panel.body.querySelector(".br3-kjv-content");

      bookSel.innerHTML = books.map(function (b, i) {
        return '<option value="' + i + '">' + esc(b[0]) + '</option>';
      }).join("");

      function populateChapters() {
        var chs = books[curBook][2];
        var opts = [];
        for (var i = 1; i <= chs.length; i += 1) {
          opts.push('<option value="' + i + '">Ch. ' + i + '</option>');
        }
        chSel.innerHTML = opts.join("");
        if (curCh > chs.length) curCh = 1;
        chSel.value = String(curCh);
      }

      function renderChapter() {
        stopKjvSpeech();
        clearBtn.style.display = "none";
        bookSel.value = String(curBook);
        populateChapters();
        var bName = books[curBook][0];
        var verses = books[curBook][2][curCh - 1] || [];
        statusEl.textContent = bName + " " + curCh + " (" + verses.length + " verses)" + (hlStart ? " · Highlighted v." + hlStart + (hlEnd > hlStart ? "–" + hlEnd : "") : "");
        var html = '<div class="br3-kjv-chapter">' + (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html("kjv-book|" + curBook, true) : "");
        for (var i = 0; i < verses.length; i += 1) {
          var vNum = i + 1;
          var isHit = hlStart > 0 && vNum >= hlStart && vNum <= (hlEnd || hlStart);
          html += '<div class="br3-kjv-verse' + (isHit ? ' is-hit' : '') + '" data-v="' + vNum + '">' +
            '<span class="br3-kjv-vnum">' + vNum + '</span>' + esc(verses[i]) + '</div>';
        }
        html += '</div>';
        contentEl.innerHTML = html;
        if (hlStart > 0) {
          var target = contentEl.querySelector('.br3-kjv-verse[data-v="' + hlStart + '"]');
          if (target && target.scrollIntoView) {
            setTimeout(function () { target.scrollIntoView({ block: "center", behavior: "smooth" }); }, 40);
          }
        }
      }

      function runSearch() {
        var q = (searchInp.value || "").trim().toLowerCase();
        if (!q) { renderChapter(); return; }
        var parsed = parseVerseRef(q);
        if (parsed) {
          curBook = parsed.bookIdx;
          curCh = parsed.chapter;
          hlStart = parsed.vStart;
          hlEnd = parsed.vEnd;
          renderChapter();
          return;
        }
        var hits = [];
        var maxHits = 120;
        for (var bi = 0; bi < books.length && hits.length < maxHits; bi += 1) {
          var chs = books[bi][2];
          for (var ci = 0; ci < chs.length && hits.length < maxHits; ci += 1) {
            var vs = chs[ci];
            for (var vi = 0; vi < vs.length && hits.length < maxHits; vi += 1) {
              if (vs[vi].toLowerCase().indexOf(q) !== -1) {
                hits.push({ bi: bi, ci: ci + 1, vi: vi + 1, name: books[bi][0], text: vs[vi] });
              }
            }
          }
        }
        clearBtn.style.display = "";
        statusEl.textContent = hits.length + (hits.length >= maxHits ? "+" : "") + ' matching verses for "' + searchInp.value.trim() + '" (click any result to read in context)';
        if (!hits.length) {
          contentEl.innerHTML = '<div class="br3-card">No KJV verses matched "' + esc(searchInp.value.trim()) + '". Try another word or a reference like John 3:16.</div>';
          return;
        }
        contentEl.innerHTML = '<div class="br3-kjv-search-hits">' + hits.map(function (h) {
          return '<button type="button" class="br3-kjv-hit-btn" data-bi="' + h.bi + '" data-ci="' + h.ci + '" data-vi="' + h.vi + '">' +
            '<div class="br3-kjv-hit-ref">' + esc(h.name + " " + h.ci + ":" + h.vi) + '</div>' +
            '<div>' + esc(h.text) + '</div></button>';
        }).join("") + '</div>';
      }

      function mapChapterPlaces() {
        var bName = books[curBook][0];
        statusEl.textContent = "Mapping Biblical places mentioned in " + bName + " " + curCh + "...";
        fetchJson("/bible-atlas/data/gazetteer.json").then(function (gaz) {
          var gBooks = gaz.books || [];
          var gIdx = -1;
          for (var i = 0; i < gBooks.length; i += 1) {
            if (gBooks[i][1].toLowerCase() === bName.toLowerCase()) { gIdx = i; break; }
          }
          clearToolEntities(key);
          var pts = [];
          var prefix = gIdx + ":" + curCh + ":";
          if (gIdx >= 0) {
            (gaz.places || []).forEach(function (p) {
              var vs = p.v || [];
              for (var j = 0; j < vs.length; j += 1) {
                if (String(vs[j]).indexOf(prefix) === 0) {
                  pts.push(p);
                  break;
                }
              }
            });
          }
          if (!pts.length) {
            statusEl.textContent = "No specific mapped places found in " + bName + " " + curCh + ".";
            return;
          }
          var Cesium = root.Cesium;
          var coords = [];
          pts.forEach(function (p) {
            coords.push({ lat: p.la, lon: p.lo });
            addToolEntity(key, {
              position: Cesium.Cartesian3.fromDegrees(p.lo, p.la),
              point: {
                pixelSize: 11,
                color: Cesium.Color.fromCssColorString("#38bdf8"),
                outlineColor: Cesium.Color.WHITE,
                outlineWidth: 2
              },
              label: {
                text: p.n + " (" + p.dl + ")",
                font: "bold 11px sans-serif",
                fillColor: Cesium.Color.WHITE,
                outlineColor: Cesium.Color.BLACK,
                outlineWidth: 3,
                style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                pixelOffset: new Cesium.Cartesian2(0, -14)
              }
            });
          });
          flyToPoints(coords, 280000);
          statusEl.textContent = "Plotted " + pts.length + " Biblical place" + (pts.length === 1 ? "" : "s") + " mentioned in " + bName + " " + curCh + " on the 3D globe.";
        });
      }

      bookSel.addEventListener("change", function () {
        curBook = parseInt(bookSel.value, 10) || 0;
        curCh = 1; hlStart = 0; hlEnd = 0;
        renderChapter();
      });
      chSel.addEventListener("change", function () {
        curCh = parseInt(chSel.value, 10) || 1;
        hlStart = 0; hlEnd = 0;
        renderChapter();
      });
      prevBtn.addEventListener("click", function () {
        if (curCh > 1) { curCh -= 1; }
        else if (curBook > 0) { curBook -= 1; curCh = books[curBook][2].length; }
        hlStart = 0; hlEnd = 0;
        renderChapter();
      });
      nextBtn.addEventListener("click", function () {
        if (curCh < books[curBook][2].length) { curCh += 1; }
        else if (curBook < books.length - 1) { curBook += 1; curCh = 1; }
        hlStart = 0; hlEnd = 0;
        renderChapter();
      });
      mapBtn.addEventListener("click", mapChapterPlaces);
      findBtn.addEventListener("click", runSearch);
      searchInp.addEventListener("keydown", function (e) { if (e.key === "Enter") runSearch(); });
      clearBtn.addEventListener("click", function () { searchInp.value = ""; renderChapter(); });
      if (speakBtn) {
        speakBtn.addEventListener("click", function () {
          if (!root.GBH_SPEAK || !root.GBH_SPEAK.supported()) return;
          var stNow = root.GBH_SPEAK.state();
          if (stNow.speaking) { root.GBH_SPEAK.togglePause(); return; }
          var bName = books[curBook][0];
          var verses = books[curBook][2][curCh - 1] || [];
          var text = bName + " chapter " + curCh + ". " + verses.join(" ");
          var rate = parseFloat(rateSel.value) || 1.0;
          root.GBH_SPEAK.speak(text, rate, function (s) {
            if (!s.speaking) speakBtn.textContent = "Read Aloud";
            else if (s.paused) speakBtn.textContent = "Resume";
            else speakBtn.textContent = "Pause";
          });
        });
      }
      if (speakStopBtn) speakStopBtn.addEventListener("click", stopKjvSpeech);
      var kjvCloseX = panel.root.querySelector(".br3-close");
      if (kjvCloseX) kjvCloseX.addEventListener("click", stopKjvSpeech);
      contentEl.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest && ev.target.closest(".br3-kjv-hit-btn");
        if (!btn) return;
        curBook = parseInt(btn.getAttribute("data-bi"), 10) || 0;
        curCh = parseInt(btn.getAttribute("data-ci"), 10) || 1;
        hlStart = parseInt(btn.getAttribute("data-vi"), 10) || 0;
        hlEnd = hlStart;
        renderChapter();
      });

      kjvUi = {
        ready: true,
        goTo: function (bi, ch, vs, ve) {
          curBook = Math.max(0, Math.min(books.length - 1, bi));
          curCh = Math.max(1, Math.min(books[curBook][2].length, ch));
          hlStart = vs || 0;
          hlEnd = ve || hlStart;
          renderChapter();
        }
      };

      renderChapter();
    });
    return kjvLoading;
  }

  /* =========================================================================
   * TOOL 2: Custom Study / Sermon Map Builder & Text Mapper (btl-map-builder)
   * ========================================================================= */
  var STORAGE_KEY = "gbh_custom_maps_v1";

  function loadSavedMaps() {
    try {
      var raw = root.localStorage && root.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) { return []; }
  }

  function saveMapsList(list) {
    try {
      if (root.localStorage) root.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
  }

  function openMapBuilder() {
    var key = "btl-map-builder";
    var panel = createPanel(key, "Custom Study / Sermon Map Builder & Text Mapper", { wide: true });
    if (panel.initialized) return Promise.resolve();

    panel.body.innerHTML = '<div class="btl-loading">Loading OpenBible 1,335-place gazetteer...</div>';
    return fetchJson("/bible-atlas/data/gazetteer.json").then(function (gaz) {
      panel.initialized = true;
      var places = gaz.places || [];
      var gBooks = gaz.books || [];
      var customStops = [
        { name: "Ur of the Chaldees", lat: 30.9628, lon: 46.1031, dateLabel: "c. 2091 BC", note: "Abraham called out of Ur (Gen 11:31)" },
        { name: "Haran", lat: 36.8650, lon: 39.0310, dateLabel: "c. 2091 BC", note: "God's covenant promise (Gen 12:1-4)" },
        { name: "Shechem", lat: 32.2138, lon: 35.2817, dateLabel: "c. 2091 BC", note: "First altar built in Canaan (Gen 12:6-7)" },
        { name: "Bethel", lat: 31.9306, lon: 35.2211, dateLabel: "c. 2091 BC", note: "Altar between Bethel and Ai (Gen 12:8)" }
      ];
      var lastMapped = [];
      var showRoute = true;
      var mapTitle = "Abraham's Call to Canaan (Gen 12)";

      panel.body.innerHTML =
        '<div class="br3-tabs">' +
          '<button type="button" class="br3-tab is-active" data-tab="mapper">Text Mapper</button>' +
          '<button type="button" class="br3-tab" data-tab="builder">Custom Map Builder &amp; PNG Export</button>' +
        '</div>' +
        '<div class="br3-pane" data-pane="mapper">' +
          '<textarea class="br3-textarea br3-tm-input" placeholder="Paste any Bible passage, sermon notes, or verse list (e.g., Acts 16:11-40 or Abraham traveled from Ur to Haran, Shechem, Bethel, and Hebron)...">Abraham traveled from Ur to Haran, Shechem, Bethel, and Hebron (Gen 12:1-9).</textarea>' +
          '<div class="br3-row">' +
            '<button type="button" class="br3-btn br3-btn-primary br3-tm-run">Map Passage</button>' +
            '<label style="font-size:11.5px;color:#cbd5e1;display:flex;align-items:center;gap:4px;"><input type="checkbox" class="br3-tm-route" checked /> Connect Route</label>' +
            '<button type="button" class="br3-btn br3-btn-accent br3-tm-send" style="display:none">Send to Map Builder &rarr;</button>' +
          '</div>' +
          '<div class="br3-row">' +
            '<span style="font-size:11px;color:#94a3b8;">Presets:</span>' +
            '<button type="button" class="br3-mini-btn br3-tm-preset" data-p="Acts 16:11-40 (Troas, Samothrace, Neapolis, Philippi, Thessalonica, Berea, Athens, Corinth)">Paul in Greece</button>' +
            '<button type="button" class="br3-mini-btn br3-tm-preset" data-p="Abraham traveled from Ur to Haran, Shechem, Bethel, and Hebron (Gen 12:1-9).">Abraham (Gen 12)</button>' +
            '<button type="button" class="br3-mini-btn br3-tm-preset" data-p="Elijah from Tishbe to Brook Cherith, Zarephath, Mount Carmel, Jezreel, Beersheba, and Mount Horeb (1 Kgs 17–19).">Elijah&#39;s Journey</button>' +
          '</div>' +
          '<div class="br3-tm-status br3-note" style="margin:4px 0;"></div>' +
          '<div class="br3-list br3-tm-results"></div>' +
        '</div>' +
        '<div class="br3-pane" data-pane="builder" style="display:none">' +
          '<div class="br3-row">' +
            '<input type="text" class="br3-input br3-mb-title" style="flex:1 1 200px;" value="' + esc(mapTitle) + '" placeholder="Study / Sermon Map Title" />' +
            '<label style="font-size:11.5px;color:#cbd5e1;display:flex;align-items:center;gap:4px;"><input type="checkbox" class="br3-mb-route" checked /> Route Line</label>' +
          '</div>' +
          '<div class="br3-row">' +
            '<input type="search" class="br3-input br3-mb-search" style="flex:1 1 160px;" placeholder="Add place from OpenBible (1,335)..." list="br3-places-dl" />' +
            '<datalist id="br3-places-dl"></datalist>' +
            '<button type="button" class="br3-btn br3-btn-primary br3-mb-add">+ Add Place</button>' +
            '<button type="button" class="br3-btn br3-btn-accent br3-mb-pick">Pick on Globe</button>' +
          '</div>' +
          '<div class="br3-row">' +
            '<button type="button" class="br3-btn br3-mb-save">Save Map</button>' +
            '<select class="br3-input br3-mb-saved" aria-label="Saved Maps"><option value="">Load Saved Map...</option></select>' +
            '<button type="button" class="br3-btn br3-btn-primary br3-mb-export">Export Snapshot (PNG)</button>' +
          '</div>' +
          '<div class="br3-mb-status br3-note" style="margin:3px 0;"></div>' +
          '<div class="br3-list br3-mb-stops"></div>' +
        '</div>';

      var tabs = panel.body.querySelectorAll(".br3-tab");
      var panes = panel.body.querySelectorAll(".br3-pane");
      var tmInput = panel.body.querySelector(".br3-tm-input");
      var tmRun = panel.body.querySelector(".br3-tm-run");
      var tmRoute = panel.body.querySelector(".br3-tm-route");
      var tmSend = panel.body.querySelector(".br3-tm-send");
      var tmStatus = panel.body.querySelector(".br3-tm-status");
      var tmResults = panel.body.querySelector(".br3-tm-results");

      var mbTitle = panel.body.querySelector(".br3-mb-title");
      var mbRoute = panel.body.querySelector(".br3-mb-route");
      var mbSearch = panel.body.querySelector(".br3-mb-search");
      var mbDatalist = panel.body.querySelector("#br3-places-dl");
      var mbAdd = panel.body.querySelector(".br3-mb-add");
      var mbPick = panel.body.querySelector(".br3-mb-pick");
      var mbSave = panel.body.querySelector(".br3-mb-save");
      var mbSaved = panel.body.querySelector(".br3-mb-saved");
      var mbExport = panel.body.querySelector(".br3-mb-export");
      var mbStatus = panel.body.querySelector(".br3-mb-status");
      var mbStopsEl = panel.body.querySelector(".br3-mb-stops");

      var sortedPlaces = places.slice().sort(function (a, b) { return (b.vc || 0) - (a.vc || 0); });
      mbDatalist.innerHTML = sortedPlaces.slice(0, 450).map(function (p) {
        return '<option value="' + esc(p.n) + '">' + esc(p.n + (p.mn ? " (" + p.mn + ")" : "")) + '</option>';
      }).join("");

      function drawStopsOnGlobe(stops, connect, colorHex) {
        clearToolEntities(key);
        if (!stops.length || !root.Cesium) return;
        var Cesium = root.Cesium;
        var flat = [];
        stops.forEach(function (st, idx) {
          flat.push(st.lon, st.lat);
          addToolEntity(key, {
            position: Cesium.Cartesian3.fromDegrees(st.lon, st.lat),
            point: {
              pixelSize: 12,
              color: Cesium.Color.fromCssColorString(colorHex || "#22c55e"),
              outlineColor: Cesium.Color.WHITE,
              outlineWidth: 2
            },
            label: {
              text: (idx + 1) + ". " + st.name,
              font: "bold 12px sans-serif",
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 3,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              pixelOffset: new Cesium.Cartesian2(0, -16)
            }
          });
        });
        if (connect && flat.length >= 4) {
          addToolEntity(key, {
            polyline: {
              positions: Cesium.Cartesian3.fromDegreesArray(flat),
              width: 3.5,
              clampToGround: true,
              material: Cesium.Color.fromCssColorString(colorHex || "#22c55e").withAlpha(0.88)
            }
          });
        }
        flyToPoints(stops, 320000);
      }

      function runTextMapper() {
        var text = (tmInput.value || "").trim();
        if (!text) return;
        var found = [];
        var seen = {};

        VERSE_REGEX.lastIndex = 0;
        var m;
        var refHits = [];
        while ((m = VERSE_REGEX.exec(text)) !== null) {
          var parsed = parseVerseRef(m[0]);
          if (parsed) refHits.push(parsed);
        }
        refHits.forEach(function (rh) {
          var bCanonical = BOOK_ALIASES[rh.bookIdx][0].toLowerCase();
          var gIdx = -1;
          for (var i = 0; i < gBooks.length; i += 1) {
            if (gBooks[i][1].toLowerCase() === bCanonical) { gIdx = i; break; }
          }
          if (gIdx < 0) return;
          var pref = gIdx + ":" + rh.chapter + ":";
          places.forEach(function (p) {
            if (seen[p.n]) return;
            var vs = p.v || [];
            for (var j = 0; j < vs.length; j += 1) {
              if (String(vs[j]).indexOf(pref) === 0) {
                seen[p.n] = true;
                found.push({ name: p.n, lat: p.la, lon: p.lo, dateLabel: p.dl, conf: p.c, modern: p.mn || "", note: "Cited in " + rh.label, pos: 999999 });
                break;
              }
            }
          });
        });

        var lower = text.toLowerCase();
        places.forEach(function (p) {
          if (seen[p.n]) return;
          var nm = (p.n || "").trim();
          if (nm.length < 2) return;
          var re = new RegExp("\\b" + escapeRegExp(nm) + "\\b", "i");
          var match = re.exec(text);
          if (match) {
            seen[p.n] = true;
            found.push({ name: p.n, lat: p.la, lon: p.lo, dateLabel: p.dl, conf: p.c, modern: p.mn || "", note: "Mentioned in passage", pos: match.index });
          } else if (p.mn && p.mn.length >= 4 && lower.indexOf(p.mn.toLowerCase()) !== -1) {
            seen[p.n] = true;
            found.push({ name: p.n, lat: p.la, lon: p.lo, dateLabel: p.dl, conf: p.c, modern: p.mn, note: "Modern site match (" + p.mn + ")", pos: lower.indexOf(p.mn.toLowerCase()) });
          }
        });

        found.sort(function (a, b) { return a.pos - b.pos; });
        lastMapped = found.slice(0, 45);
        if (!lastMapped.length) {
          tmStatus.textContent = "No Biblical places or verse citations detected. Try naming places like Jerusalem, Damascus, Ur, or references like Acts 16:11.";
          tmResults.innerHTML = "";
          tmSend.style.display = "none";
          return;
        }
        tmSend.style.display = "";
        tmStatus.textContent = "Detected " + lastMapped.length + " Biblical place" + (lastMapped.length === 1 ? "" : "s") + " and plotted them on the 3D globe.";
        drawStopsOnGlobe(lastMapped, tmRoute.checked, "#22c55e");
        tmResults.innerHTML = lastMapped.map(function (st, i) {
          return '<div class="br3-card">' +
            '<div class="br3-stop-head"><strong>' + (i + 1) + ". " + esc(st.name) + '</strong>' +
            '<button type="button" class="br3-mini-btn" data-fly="' + i + '">Fly To</button></div>' +
            (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.placeHtml(st.name, st.lat, st.lon, true) : "") +
            '<div style="color:#94a3b8;font-size:11px;">' + esc(st.dateLabel) + ' · ' + esc(st.conf) + (st.modern ? ' · Modern: ' + esc(st.modern) : '') + ' · ' + esc(st.note) + '</div>' +
          '</div>';
        }).join("");
      }

      function refreshSavedDropdown() {
        var list = loadSavedMaps();
        mbSaved.innerHTML = '<option value="">Load Saved Map (' + list.length + ')...</option>' +
          list.map(function (m, i) {
            return '<option value="' + i + '">' + esc(m.title + " (" + m.stops.length + " stops)") + '</option>';
          }).join("");
      }

      function renderBuilderStops(fly) {
        if (!customStops.length) {
          mbStopsEl.innerHTML = '<div class="br3-card">No stops yet. Search a place above or click "Pick on Globe".</div>';
          clearToolEntities(key);
          return;
        }
        mbStopsEl.innerHTML = customStops.map(function (st, i) {
          return '<div class="br3-card" data-idx="' + i + '">' +
            '<div class="br3-stop-head">' +
              '<strong>' + (i + 1) + ". " + esc(st.name) + ' <span style="font-weight:400;color:#7dd3fc;">(' + esc(st.dateLabel || "Dated") + ')</span></strong>' +
              (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.placeHtml(st.name, st.lat, st.lon, true) : "") +
              '<span class="br3-stop-actions">' +
                '<button type="button" class="br3-mini-btn" data-act="up">&uarr;</button>' +
                '<button type="button" class="br3-mini-btn" data-act="down">&darr;</button>' +
                '<button type="button" class="br3-mini-btn" data-act="fly">Fly</button>' +
                '<button type="button" class="br3-mini-btn br3-btn-danger" data-act="del">&times;</button>' +
              '</span>' +
            '</div>' +
            '<input type="text" class="br3-input br3-stop-note" style="width:100%;box-sizing:border-box;" value="' + esc(st.note || "") + '" placeholder="Add study or sermon note..." />' +
          '</div>';
        }).join("");
        if (fly !== false) drawStopsOnGlobe(customStops, showRoute, "#38bdf8");
      }

      function exportSnapshotPng() {
        var v = getViewer();
        if (!v || !v.scene) {
          mbStatus.textContent = "Globe viewer is not ready yet.";
          return;
        }
        mbStatus.textContent = "Rendering captioned PNG snapshot...";
        var titleText = (mbTitle.value || "Global Bible History Study Map").trim();
        var removePost = v.scene.postRender.addEventListener(function () {
          removePost();
          try {
            var src = v.scene.canvas;
            var w = src.width || 1280;
            var h = src.height || 720;
            var bannerH = 68;
            var footerH = Math.min(220, 42 + Math.ceil(customStops.length / 2) * 22);
            var out = document.createElement("canvas");
            out.width = w;
            out.height = h + bannerH + footerH;
            var ctx = out.getContext("2d");
            ctx.fillStyle = "#0b1120";
            ctx.fillRect(0, 0, out.width, out.height);
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(0, 0, w, bannerH);
            ctx.fillStyle = "#f8fafc";
            ctx.font = "bold 24px sans-serif";
            ctx.fillText(titleText, 24, 34);
            ctx.fillStyle = "#94a3b8";
            ctx.font = "14px sans-serif";
            ctx.fillText("globalbiblehistory.app · Custom Study / Sermon Map (" + customStops.length + " stops)", 24, 56);
            ctx.drawImage(src, 0, bannerH, w, h);
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(0, bannerH + h, w, footerH);
            ctx.fillStyle = "#38bdf8";
            ctx.font = "bold 14px sans-serif";
            ctx.fillText("MAP STOPS & STUDY NOTES", 24, bannerH + h + 24);
            ctx.fillStyle = "#e2e8f0";
            ctx.font = "13px sans-serif";
            var colW = Math.floor((w - 48) / 2);
            customStops.slice(0, 14).forEach(function (st, idx) {
              var col = idx % 2;
              var row = Math.floor(idx / 2);
              var line = (idx + 1) + ". " + st.name + " (" + (st.dateLabel || "") + ")" + (st.note ? " — " + st.note : "");
              if (line.length > 74) line = line.slice(0, 71) + "...";
              ctx.fillText(line, 24 + col * colW, bannerH + h + 46 + row * 22);
            });
            out.toBlob(function (blob) {
              if (!blob) { mbStatus.textContent = "Snapshot export failed."; return; }
              var url = URL.createObjectURL(blob);
              var a = document.createElement("a");
              a.href = url;
              a.download = titleText.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".png";
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
              mbStatus.textContent = "Exported PNG snapshot (" + w + "x" + out.height + " px) locally.";
            }, "image/png");
          } catch (err) {
            mbStatus.textContent = "Snapshot export error: " + (err && err.message ? err.message : err);
          }
        });
        v.render();
      }

      tabs.forEach(function (t) {
        t.addEventListener("click", function () {
          var target = t.getAttribute("data-tab");
          tabs.forEach(function (x) { x.classList.toggle("is-active", x === t); });
          panes.forEach(function (p) { p.style.display = p.getAttribute("data-pane") === target ? "" : "none"; });
          if (target === "builder") {
            refreshSavedDropdown();
            renderBuilderStops(true);
          }
        });
      });

      panel.body.querySelectorAll(".br3-tm-preset").forEach(function (btn) {
        btn.addEventListener("click", function () {
          tmInput.value = btn.getAttribute("data-p") || "";
          runTextMapper();
        });
      });

      tmRun.addEventListener("click", runTextMapper);
      tmRoute.addEventListener("change", function () {
        if (lastMapped.length) drawStopsOnGlobe(lastMapped, tmRoute.checked, "#22c55e");
      });
      tmResults.addEventListener("click", function (ev) {
        var b = ev.target && ev.target.closest && ev.target.closest("[data-fly]");
        if (!b) return;
        var st = lastMapped[parseInt(b.getAttribute("data-fly"), 10)];
        if (st) flyToSingle(st.lat, st.lon, 180000);
      });
      tmSend.addEventListener("click", function () {
        if (!lastMapped.length) return;
        customStops = lastMapped.map(function (st) {
          return { name: st.name, lat: st.lat, lon: st.lon, dateLabel: st.dateLabel, note: st.note };
        });
        tabs[1].click();
      });

      mbRoute.addEventListener("change", function () {
        showRoute = mbRoute.checked;
        drawStopsOnGlobe(customStops, showRoute, "#38bdf8");
      });

      mbAdd.addEventListener("click", function () {
        var q = (mbSearch.value || "").trim().toLowerCase();
        if (!q) return;
        var hit = places.find(function (p) { return p.n.toLowerCase() === q; }) ||
                  places.find(function (p) { return p.n.toLowerCase().indexOf(q) !== -1 || (p.mn && p.mn.toLowerCase().indexOf(q) !== -1); });
        if (!hit) { mbStatus.textContent = 'No place matched "' + mbSearch.value + '".'; return; }
        customStops.push({ name: hit.n, lat: hit.la, lon: hit.lo, dateLabel: hit.dl, note: "" });
        mbSearch.value = "";
        mbStatus.textContent = "Added " + hit.n + " (" + hit.dl + ").";
        renderBuilderStops(true);
      });

      var picking = false;
      mbPick.addEventListener("click", function () {
        picking = !picking;
        mbPick.textContent = picking ? "Cancel Globe Pick" : "Pick on Globe";
        if (picking) {
          mbStatus.textContent = "Click anywhere on the 3D globe to add a custom stop...";
          setGlobePick(key, function (lat, lon) {
            picking = false;
            mbPick.textContent = "Pick on Globe";
            setGlobePick(null, null);
            customStops.push({
              name: "Custom Stop (" + lat.toFixed(2) + ", " + lon.toFixed(2) + ")",
              lat: lat, lon: lon, dateLabel: "Custom Study Stop", note: ""
            });
            mbStatus.textContent = "Added custom globe stop at " + lat.toFixed(2) + ", " + lon.toFixed(2) + ".";
            renderBuilderStops(true);
          });
        } else {
          setGlobePick(null, null);
          mbStatus.textContent = "";
        }
      });

      mbStopsEl.addEventListener("click", function (ev) {
        var btn = ev.target && ev.target.closest && ev.target.closest("[data-act]");
        if (!btn) return;
        var card = btn.closest("[data-idx]");
        var idx = parseInt(card.getAttribute("data-idx"), 10);
        var act = btn.getAttribute("data-act");
        if (act === "up" && idx > 0) {
          var tmp = customStops[idx - 1]; customStops[idx - 1] = customStops[idx]; customStops[idx] = tmp;
          renderBuilderStops(true);
        } else if (act === "down" && idx < customStops.length - 1) {
          var tmp2 = customStops[idx + 1]; customStops[idx + 1] = customStops[idx]; customStops[idx] = tmp2;
          renderBuilderStops(true);
        } else if (act === "fly") {
          flyToSingle(customStops[idx].lat, customStops[idx].lon, 180000);
        } else if (act === "del") {
          customStops.splice(idx, 1);
          renderBuilderStops(true);
        }
      });
      mbStopsEl.addEventListener("input", function (ev) {
        if (!ev.target.classList.contains("br3-stop-note")) return;
        var card = ev.target.closest("[data-idx]");
        var idx = parseInt(card.getAttribute("data-idx"), 10);
        if (customStops[idx]) customStops[idx].note = ev.target.value;
      });

      mbSave.addEventListener("click", function () {
        var list = loadSavedMaps();
        var title = (mbTitle.value || "Untitled Study Map").trim();
        var existing = list.findIndex(function (m) { return m.title === title; });
        var rec = { title: title, savedAt: new Date().toISOString().slice(0, 10), stops: customStops };
        if (existing >= 0) list[existing] = rec; else list.unshift(rec);
        saveMapsList(list.slice(0, 25));
        refreshSavedDropdown();
        mbStatus.textContent = 'Saved "' + title + '" locally in your browser.';
      });
      mbSaved.addEventListener("change", function () {
        var idx = parseInt(mbSaved.value, 10);
        var list = loadSavedMaps();
        if (!Number.isFinite(idx) || !list[idx]) return;
        mbTitle.value = list[idx].title;
        customStops = list[idx].stops || [];
        renderBuilderStops(true);
        mbStatus.textContent = 'Loaded "' + list[idx].title + '".';
      });
      mbExport.addEventListener("click", exportSnapshotPng);

      refreshSavedDropdown();
      runTextMapper();
    });
  }

  /* =========================================================================
   * TOOL 3: Weights, Measures, Coins & Hebrew Feasts (btl-weights-feasts)
   * ========================================================================= */
  var UNITS = {
    length: [
      { id: "cubit", name: "Common Cubit (Amah)", metric: 0.4572, mUnit: "m", us: 1.5, usUnit: "ft (18 in)", wages: null, ref: "Gen 6:15; 1 Sam 17:4", note: "Elbow to middle fingertip; Noah's Ark was 300 × 50 × 30 cubits (450 × 75 × 45 ft)." },
      { id: "royal-cubit", name: "Royal / Long Cubit", metric: 0.518, mUnit: "m", us: 1.7, usUnit: "ft (20.4 in)", wages: null, ref: "Ezek 40:5; 2 Chr 3:3", note: "One common cubit plus a handbreadth; used for Ezekiel's temple measurements." },
      { id: "span", name: "Span (Zeret)", metric: 0.2286, mUnit: "m", us: 9.0, usUnit: "in", wages: null, ref: "Exod 28:16; 1 Sam 17:4", note: "Half a cubit; tip of thumb to tip of little finger (Goliath was 6 cubits and a span)." },
      { id: "handbreadth", name: "Handbreadth (Tepach)", metric: 0.0762, mUnit: "m", us: 3.0, usUnit: "in", wages: null, ref: "Exod 25:25; Ps 39:5", note: "Width of four fingers across the palm (1/6 of a cubit)." },
      { id: "reed", name: "Measuring Reed (Qaneh)", metric: 3.108, mUnit: "m", us: 10.2, usUnit: "ft", wages: null, ref: "Ezek 40:5; Rev 21:15", note: "Six royal cubits—the surveyor's rod in Ezekiel's temple vision." },
      { id: "stadium", name: "Stadium / Furlong (Stadion)", metric: 185, mUnit: "m", us: 607, usUnit: "ft (0.115 mi)", wages: null, ref: "Luke 24:13; John 11:18; Rev 21:16", note: "Greek racecourse length; Emmaus was 60 stadia (~7 mi) from Jerusalem; Bethany was 15 stadia (~1.7 mi)." },
      { id: "sabbath", name: "Sabbath Day's Journey", metric: 914, mUnit: "m", us: 0.57, usUnit: "mi (~3,000 ft)", wages: null, ref: "Acts 1:12; Josh 3:4", note: "2,000 cubits—the distance from Mount of Olives to Jerusalem." },
      { id: "roman-mile", name: "Roman Mile (Milion)", metric: 1480, mUnit: "m", us: 0.92, usUnit: "mi (4,854 ft)", wages: null, ref: "Matt 5:41", note: "1,000 Roman paces ('go with him two miles')." }
    ],
    weight: [
      { id: "gerah", name: "Gerah", metric: 0.57, mUnit: "g", us: 0.02, usUnit: "oz", wages: 0.2, ref: "Exod 30:13; Lev 27:25", note: "1/20 of a shekel—smallest Old Testament standard weight." },
      { id: "bekah", name: "Bekah (Half-Shekel)", metric: 5.7, mUnit: "g", us: 0.20, usUnit: "oz", wages: 2, ref: "Gen 24:22; Exod 38:26", note: "Annual sanctuary poll/atonement tax paid by every adult Israelite male." },
      { id: "shekel", name: "Shekel (Sanctuary Standard)", metric: 11.4, mUnit: "g", us: 0.402, usUnit: "oz", wages: 4, ref: "Gen 23:16; 1 Sam 17:5", note: "Standard Hebrew weight; 1 silver shekel ≈ 4 days' wages (Abraham bought Machpelah for 400 shekels)." },
      { id: "mina", name: "Mina (Maneh / Pound)", metric: 570, mUnit: "g", us: 1.257, usUnit: "lb", wages: 100, ref: "1 Kgs 10:17; Luke 19:13", note: "50 Hebrew shekels (OT) or 100 Greek drachmas (NT—about 3–4 months' wages)." },
      { id: "talent", name: "Talent (Kikkar)", metric: 34.2, mUnit: "kg", us: 75.4, usUnit: "lb", wages: 6000, ref: "Exod 25:39; Matt 18:24; Matt 25:15", note: "3,000 shekels (OT) or 6,000 denarii (NT)—roughly 16–20 years of a laborer's wages!" }
    ],
    volume: [
      { id: "log", name: "Log (Liquid)", metric: 0.31, mUnit: "L", us: 0.65, usUnit: "pt (10.4 fl oz)", wages: null, ref: "Lev 14:10", note: "Smallest Biblical liquid measure (1/12 of a hin)." },
      { id: "omer", name: "Omer (Dry)", metric: 2.2, mUnit: "L", us: 2.0, usUnit: "dry qt", wages: null, ref: "Exod 16:16, 36", note: "Daily ration of manna gathered per person in the wilderness (1/10 of an ephah)." },
      { id: "hin", name: "Hin (Liquid)", metric: 3.67, mUnit: "L", us: 0.97, usUnit: "gal", wages: null, ref: "Exod 29:40; Num 15:4", note: "1/6 of a bath; used for oil and wine drink offerings." },
      { id: "seah", name: "Seah (Dry)", metric: 7.33, mUnit: "L", us: 6.66, usUnit: "dry qt", wages: null, ref: "Gen 18:6; Matt 13:33", note: "1/3 of an ephah; Sarah baked with three seahs (~22 L) of fine flour for the visitors." },
      { id: "ephah", name: "Ephah (Dry) / Bath (Liquid)", metric: 22.0, mUnit: "L", us: 5.81, usUnit: "gal (0.62 bu)", wages: null, ref: "Ruth 2:17; 1 Kgs 7:26; Ezek 45:11", note: "Ruth gleaned about an ephah (~30 lb) of barley in one day; equal in volume to the liquid bath." },
      { id: "homer", name: "Homer / Kor (Dry or Liquid)", metric: 220, mUnit: "L", us: 58.1, usUnit: "gal (6.24 bu)", wages: null, ref: "Num 11:32; Hos 3:2; Luke 16:7", note: "10 ephahs or 10 baths—essentially a full donkey-load of grain or oil." }
    ],
    coins: [
      { id: "lepton", name: "Lepton (Widow's Mite)", metric: 0.0078, mUnit: "day's wage", us: 0.0625, usUnit: "hr wage (~4 min)", wages: 1/128, ref: "Mark 12:42; Luke 21:2", note: "Smallest bronze Judean coin; two leptons equaled one Roman quadrans." },
      { id: "assarion", name: "Assarion (Farthing)", metric: 0.0625, mUnit: "day's wage", us: 0.5, usUnit: "hr wage (~30 min)", wages: 1/16, ref: "Matt 10:29", note: "1/16 of a denarius—bought two sparrows in the marketplace." },
      { id: "denarius", name: "Denarius / Greek Drachma", metric: 3.9, mUnit: "g silver", us: 0.138, usUnit: "oz silver", wages: 1, ref: "Matt 20:2; Matt 22:19; Luke 15:8", note: "Standard daily wage of a Roman laborer or soldier; bearing Caesar's image ('Render unto Caesar')." },
      { id: "didrachma", name: "Didrachma (Temple Tax)", metric: 7.2, mUnit: "g silver", us: 0.25, usUnit: "oz silver", wages: 2, ref: "Matt 17:24", note: "Two days' wages—annual half-shekel Temple tax per adult." },
      { id: "stater", name: "Stater / Tyrian Shekel", metric: 14.2, mUnit: "g silver", us: 0.50, usUnit: "oz silver", wages: 4, ref: "Matt 17:27; Matt 26:15", note: "Four days' wages; paid the Temple tax for both Jesus and Peter. 30 silver shekels ≈ 120 days' wages (4 months)." },
      { id: "nt-talent", name: "Silver Talent (6,000 Denarii)", metric: 23.4, mUnit: "kg silver", us: 51.6, usUnit: "lb silver", wages: 6000, ref: "Matt 18:24; Matt 25:15-28", note: "6,000 days' wages (~16–20 years of full-time work)—illustrating the unpayable debt of 10,000 talents!" }
    ]
  };

  var HEBREW_MONTHS = [
    { num: 1, name: "Nisan (Abib)", greg: "Mar–Apr", season: "Spring · Barley Harvest", feasts: true },
    { num: 2, name: "Iyyar (Ziv)", greg: "Apr–May", season: "Late Spring · Dry Begins", feasts: false },
    { num: 3, name: "Sivan", greg: "May–Jun", season: "Early Summer · Wheat Harvest", feasts: true },
    { num: 4, name: "Tammuz", greg: "Jun–Jul", season: "Summer · Early Grapes", feasts: false },
    { num: 5, name: "Av", greg: "Jul–Aug", season: "Hot Summer · Figs & Olives", feasts: false },
    { num: 6, name: "Elul", greg: "Aug–Sep", season: "Late Summer · Grape Harvest", feasts: false },
    { num: 7, name: "Tishri (Ethanim)", greg: "Sep–Oct", season: "Autumn · Ingathering & Early Rain", feasts: true },
    { num: 8, name: "Cheshvan (Bul)", greg: "Oct–Nov", season: "Autumn · Plowing & Olive Press", feasts: false },
    { num: 9, name: "Kislev", greg: "Nov–Dec", season: "Early Winter · Sowing Grain", feasts: true },
    { num: 10, name: "Tevet", greg: "Dec–Jan", season: "Winter · Heavy Rains", feasts: false },
    { num: 11, name: "Shevat", greg: "Jan–Feb", season: "Late Winter · Almond Blossoms", feasts: false },
    { num: 12, name: "Adar", greg: "Feb–Mar", season: "Late Winter · Citrus & Latter Rain", feasts: true }
  ];

  var FEASTS = [
    { month: 1, name: "Passover (Pesach)", date: "14 Nisan (Mar–Apr)", ref: "Lev 23:5; Exod 12:1-14; 1 Cor 5:7", ot: "Commemorates Israel's deliverance from Egypt through the blood of the unblemished Passover lamb.", nt: "Fulfilled in Christ's crucifixion on Passover ('Christ our passover is sacrificed for us')." },
    { month: 1, name: "Feast of Unleavened Bread (Matzot)", date: "15–21 Nisan (Mar–Apr)", ref: "Lev 23:6-8; 1 Cor 5:8", ot: "Seven days eating unleavened bread, recalling Israel's hasty departure from Egypt and putting away sin/leaven.", nt: "Christ's sinless body buried in the tomb; believers walk in sincerity and truth." },
    { month: 1, name: "Feast of Firstfruits (Bikkurim)", date: "16 Nisan (Sunday after Sabbath)", ref: "Lev 23:9-14; 1 Cor 15:20-23", ot: "Waving the first sheaf of the spring barley harvest before the Lord.", nt: "Fulfilled on Resurrection Sunday—Christ risen as 'the firstfruits of them that slept'." },
    { month: 3, name: "Feast of Weeks / Pentecost (Shavuot)", date: "6 Sivan (50 days after Firstfruits · May–Jun)", ref: "Lev 23:15-21; Acts 2:1-4", ot: "Celebrating the wheat harvest and traditionally the giving of the Law at Mount Sinai.", nt: "Outpouring of the Holy Spirit in Jerusalem on 3,000 believers (Acts 2)." },
    { month: 7, name: "Feast of Trumpets (Yom Teruah / Rosh Hashanah)", date: "1 Tishri (Sep–Oct)", ref: "Lev 23:23-25; 1 Thess 4:16", ot: "Sacred day of blowing the shofar (ram's horn), ushering in the civil new year and Days of Awe.", nt: "Prophetic picture of the final trumpet gathering God's people." },
    { month: 7, name: "Day of Atonement (Yom Kippur)", date: "10 Tishri (Sep–Oct)", ref: "Lev 16:1-34; Lev 23:26-32; Heb 9:11-14", ot: "Most solemn fast day; the High Priest entered the Most Holy Place once a year to atone for Israel's sins.", nt: "Fulfilled by Christ our High Priest entering heaven once for all with His own blood." },
    { month: 7, name: "Feast of Tabernacles / Booths (Sukkot)", date: "15–21 Tishri (Sep–Oct)", ref: "Lev 23:33-43; John 7:37-38; Rev 21:3", ot: "Seven joyous days dwelling in leafy booths, remembering God's wilderness provision and celebrating the autumn harvest.", nt: "Jesus cried out at Sukkot 'If any man thirst, let him come unto me'; points to God dwelling with humanity." },
    { month: 9, name: "Hanukkah (Feast of Dedication)", date: "25 Kislev – 2 Tevet (Nov–Dec)", ref: "John 10:22-23", ot: "Celebrates the 164 BC rededication of the Jerusalem Temple under Judah Maccabee after Antiochus IV.", nt: "Jesus walked in Solomon's Porch during the Feast of Dedication declaring Himself the Light & Good Shepherd." },
    { month: 12, name: "Purim (Feast of Lots)", date: "14–15 Adar (Feb–Mar)", ref: "Esth 9:20-32", ot: "Celebrates the deliverance of the Jewish people across the Persian Empire through Queen Esther and Mordecai (c. 473 BC).", nt: "Enduring celebration of God's unseen providence over His covenant people." }
  ];

  function openWeightsFeasts() {
    var key = "btl-weights-feasts";
    var panel = createPanel(key, "Biblical Weights, Measures, Coins & Hebrew Feasts", { wide: true });
    if (panel.initialized) return Promise.resolve();
    panel.initialized = true;

    panel.body.innerHTML =
      '<div class="br3-tabs">' +
        '<button type="button" class="br3-tab is-active" data-tab="conv">Weights, Measures &amp; Coins</button>' +
        '<button type="button" class="br3-tab" data-tab="feasts">Hebrew Sacred Calendar &amp; Feasts</button>' +
      '</div>' +
      '<div class="br3-pane" data-pane="conv">' +
        '<div class="br3-row">' +
          '<select class="br3-input br3-wf-cat" aria-label="Measurement Category">' +
            '<option value="length">Length (Cubits, Stadia, Roman Mile)</option>' +
            '<option value="weight">Weight (Shekel, Mina, Talent)</option>' +
            '<option value="volume">Volume (Omer, Ephah, Bath, Homer)</option>' +
            '<option value="coins">Biblical Coins &amp; Wages (Denarius, Lepton, Talent)</option>' +
          '</select>' +
          '<input type="number" class="br3-input br3-wf-qty" value="1" min="0" step="any" style="width:92px;" aria-label="Quantity" />' +
          '<select class="br3-input br3-wf-unit" style="flex:1 1 180px;" aria-label="Biblical Unit"></select>' +
        '</div>' +
        '<div class="br3-wf-out"></div>' +
      '</div>' +
      '<div class="br3-pane" data-pane="feasts" style="display:none">' +
        '<div class="br3-note" style="margin:0 0 7px 0;">Click any of the 12 Hebrew months to filter its appointed feasts (amber border = feast month), or click "All Feasts".</div>' +
        '<div class="br3-month-strip"></div>' +
        '<div class="br3-row" style="margin-top:0;"><button type="button" class="br3-mini-btn br3-wf-all-feasts">Show All 9 Feasts</button><span class="br3-wf-month-info" style="font-size:11.5px;color:#7dd3fc;"></span></div>' +
        '<div class="br3-wf-feasts-list" style="max-height:280px;overflow-y:auto;"></div>' +
      '</div>';

    var tabs = panel.body.querySelectorAll(".br3-tab");
    var panes = panel.body.querySelectorAll(".br3-pane");
    var catSel = panel.body.querySelector(".br3-wf-cat");
    var qtyInp = panel.body.querySelector(".br3-wf-qty");
    var unitSel = panel.body.querySelector(".br3-wf-unit");
    var outEl = panel.body.querySelector(".br3-wf-out");
    var monthStrip = panel.body.querySelector(".br3-month-strip");
    var allFeastsBtn = panel.body.querySelector(".br3-wf-all-feasts");
    var monthInfo = panel.body.querySelector(".br3-wf-month-info");
    var feastsList = panel.body.querySelector(".br3-wf-feasts-list");

    function fmtNum(n) {
      if (!Number.isFinite(n)) return "0";
      if (Math.abs(n) >= 1000) return Math.round(n).toLocaleString();
      if (Math.abs(n) >= 10) return n.toFixed(1).replace(/\.0$/, "");
      if (Math.abs(n) >= 1) return n.toFixed(2).replace(/\.?0+$/, "");
      return n.toPrecision(3);
    }

    function populateUnits() {
      var list = UNITS[catSel.value] || [];
      unitSel.innerHTML = list.map(function (u, i) {
        return '<option value="' + i + '">' + esc(u.name) + '</option>';
      }).join("");
      renderConversion();
    }

    function renderConversion() {
      var list = UNITS[catSel.value] || [];
      var u = list[parseInt(unitSel.value, 10) || 0];
      if (!u) return;
      var q = Math.max(0, parseFloat(qtyInp.value) || 0);
      var mVal = q * u.metric;
      var usVal = q * u.us;
      var wageHtml = "";
      if (u.wages != null) {
        var days = q * u.wages;
        var years = days / 300;
        var wageText = days < 1 ? fmtNum(days * 12) + " hrs' labor" : (days >= 600 ? fmtNum(days) + " days (~" + fmtNum(years) + " yrs)" : fmtNum(days) + " days' wages");
        wageHtml = '<div class="br3-stat"><div class="br3-stat-k">Laborer Wages Context</div><div class="br3-stat-v">' + esc(wageText) + '</div></div>';
      }
      outEl.innerHTML =
        '<div class="br3-conv-grid">' +
          '<div class="br3-stat"><div class="br3-stat-k">Modern US Equivalent</div><div class="br3-stat-v">' + esc(fmtNum(usVal) + " " + u.usUnit) + '</div></div>' +
          '<div class="br3-stat"><div class="br3-stat-k">Metric Equivalent</div><div class="br3-stat-v">' + esc(fmtNum(mVal) + " " + u.mUnit) + '</div></div>' +
          wageHtml +
        '</div>' +
        '<div class="br3-card">' +
          (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html("btl-weights-feasts|unit|" + u.name, true) : "") +
          '<div style="margin-bottom:5px;"><strong>Biblical Context:</strong> ' + esc(u.note) + '</div>' +
          '<div><strong>Scripture:</strong> ' + linkifyRefsHtml(u.ref) + '</div>' +
        '</div>';
    }

    var activeMonth = 0;
    function renderFeasts() {
      var items = activeMonth ? FEASTS.filter(function (f) { return f.month === activeMonth; }) : FEASTS;
      if (activeMonth) {
        var m = HEBREW_MONTHS[activeMonth - 1];
        monthInfo.textContent = m.name + " (" + m.greg + ") · " + m.season;
      } else {
        monthInfo.textContent = "Showing all 7 Leviticus 23 Appointed Feasts + Hanukkah & Purim";
      }
      monthStrip.querySelectorAll(".br3-month-btn").forEach(function (b) {
        b.classList.toggle("is-active", parseInt(b.getAttribute("data-m"), 10) === activeMonth);
      });
      if (!items.length) {
        feastsList.innerHTML = '<div class="br3-card">No major annual Biblical feast falls in this month. Agricultural season: ' + esc(HEBREW_MONTHS[activeMonth - 1].season) + '.</div>';
        return;
      }
      feastsList.innerHTML = items.map(function (f) {
        return '<div class="br3-feast-card">' +
          '<div class="br3-feast-head"><span class="br3-feast-name">' + esc(f.name) + '</span><span class="br3-feast-date">' + esc(f.date) + '</span></div>' +
          (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html("btl-weights-feasts|feast|" + f.name, true) : "") +
          '<div><strong>OT Meaning:</strong> ' + esc(f.ot) + '</div>' +
          '<div><strong>NT Fulfillment:</strong> ' + esc(f.nt) + '</div>' +
          '<div style="margin-top:3px;"><strong>Scripture:</strong> ' + linkifyRefsHtml(f.ref) + '</div>' +
        '</div>';
      }).join("");
    }

    monthStrip.innerHTML = HEBREW_MONTHS.map(function (m) {
      return '<button type="button" class="br3-month-btn' + (m.feasts ? ' has-feast' : '') + '" data-m="' + m.num + '">' +
        '<strong>' + m.num + ". " + esc(m.name.split(" ")[0]) + '</strong>' +
        '<span class="br3-month-sub">' + esc(m.greg) + '</span>' + (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html("btl-weights-feasts|month|" + m.num, true) : "") + '</button>';
    }).join("");

    monthStrip.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest && ev.target.closest(".br3-month-btn");
      if (!b) return;
      var mNum = parseInt(b.getAttribute("data-m"), 10);
      activeMonth = (activeMonth === mNum) ? 0 : mNum;
      renderFeasts();
    });
    allFeastsBtn.addEventListener("click", function () { activeMonth = 0; renderFeasts(); });

    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        var target = t.getAttribute("data-tab");
        tabs.forEach(function (x) { x.classList.toggle("is-active", x === t); });
        panes.forEach(function (p) { p.style.display = p.getAttribute("data-pane") === target ? "" : "none"; });
      });
    });

    catSel.addEventListener("change", populateUnits);
    unitSel.addEventListener("change", renderConversion);
    qtyInp.addEventListener("input", renderConversion);

    populateUnits();
    renderFeasts();
    return Promise.resolve();
  }

  /* =========================================================================
   * MAP LAYERS (Archaeology, Table of Nations, Languages, Natural Events, Church, MSS)
   * ========================================================================= */
  function natColor(t) {
    if (t === "Earthquake") return "#ef4444";
    if (t === "Eclipse" || t === "Astronomical") return "#a855f7";
    if (t === "Plague") return "#f59e0b";
    if (t === "Famine") return "#eab308";
    return "#f97316";
  }

  function addLayer(Lr, s, api) {
    viewerRef = resolveViewer(api);
    var Cesium = root.Cesium;
    var key = Lr.key;

    if (key === "btl-kjv-reader") return openKjvReader(null).then(function () { return { toolKey: key, count: 1 }; });
    if (key === "btl-map-builder") return openMapBuilder().then(function () { return { toolKey: key, count: 1 }; });
    if (key === "btl-weights-feasts") return openWeightsFeasts().then(function () { return { toolKey: key, count: 1 }; });

    if (key === "ba-archaeology") {
      return fetchJson("/bible-release3/data/archaeology.json").then(function (data) {
        var items = (data.items || []).map(function (a) {
          return {
            lat: a.lat, lon: a.lon, name: a.name, place: a.place,
            category: a.category, discovered: a.discovered,
            yearStart: a.yearStart, yearEnd: a.yearEnd, dateLabel: a.dateLabel,
            ref: a.ref, desc: a.desc, pinColor: "#f59e0b", size: 10,
            br3Layer: key
          };
        });
        var h = api.drawPins(Lr, s, items);
        applyPerPinColors(h);
        flyToPoints(items, 700000);
        return h;
      });
    }

    if (key === "ba-table-of-nations") {
      return fetchJson("/bible-release3/data/nations-languages.json").then(function (data) {
        clearExtraEntities(key);
        var ents = [];
        var pins = [];
        (data.tableOfNations || []).forEach(function (t) {
          var col = Cesium.Color.fromCssColorString(t.color || "#22c55e");
          (t.rings || []).forEach(function (ring) {
            var flat = [];
            ring.forEach(function (pt) { flat.push(pt[1], pt[0]); });
            if (flat.length >= 6) {
              ents.push((getViewer() || viewerRef).entities.add({
                polygon: {
                  hierarchy: Cesium.Cartesian3.fromDegreesArray(flat),
                  material: col.withAlpha(0.22),
                  outline: true,
                  outlineColor: col.withAlpha(0.9),
                  classificationType: Cesium.ClassificationType.BOTH
                }
              }));
              ents.push((getViewer() || viewerRef).entities.add({
                polyline: {
                  positions: Cesium.Cartesian3.fromDegreesArray(flat),
                  width: 2.5,
                  clampToGround: true,
                  material: col.withAlpha(0.95)
                }
              }));
            }
          });
          pins.push({
            lat: t.lat, lon: t.lon, name: t.name, category: "Lineage of " + t.lineage,
            yearStart: t.yearStart, yearEnd: t.yearEnd, dateLabel: t.dateLabel,
            ref: t.ref, desc: t.desc, pinColor: t.color, size: 11, br3Layer: key
          });
        });
        (data.nationPins || []).forEach(function (np) {
          pins.push({
            lat: np.lat, lon: np.lon, name: np.name, category: "Lineage of " + np.lineage,
            yearStart: np.yearStart, yearEnd: np.yearEnd, dateLabel: np.dateLabel,
            ref: np.ref, desc: np.desc, pinColor: np.color, size: 9, br3Layer: key
          });
        });
        extraHandles[key] = { entities: ents };
        var h = api.drawPins(Lr, s, pins);
        applyPerPinColors(h);
        flyToPoints(pins, 2400000);
        return h;
      });
    }

    if (key === "ba-languages") {
      return fetchJson("/bible-release3/data/nations-languages.json").then(function (data) {
        clearExtraEntities(key);
        var ents = [];
        var pins = [];
        (data.languages || []).forEach(function (lg) {
          var col = Cesium.Color.fromCssColorString(lg.color || "#38bdf8");
          (lg.rings || []).forEach(function (ring) {
            var flat = [];
            ring.forEach(function (pt) { flat.push(pt[1], pt[0]); });
            if (flat.length >= 6) {
              ents.push((getViewer() || viewerRef).entities.add({
                polygon: {
                  hierarchy: Cesium.Cartesian3.fromDegreesArray(flat),
                  material: col.withAlpha(0.2),
                  outline: true,
                  outlineColor: col.withAlpha(0.92),
                  classificationType: Cesium.ClassificationType.BOTH
                }
              }));
              ents.push((getViewer() || viewerRef).entities.add({
                polyline: {
                  positions: Cesium.Cartesian3.fromDegreesArray(flat),
                  width: 2.5,
                  clampToGround: true,
                  material: col.withAlpha(0.95)
                }
              }));
            }
          });
          pins.push({
            lat: lg.lat, lon: lg.lon, name: lg.name, category: "Biblical Language · " + lg.lang,
            yearStart: lg.yearStart, yearEnd: lg.yearEnd, dateLabel: lg.dateLabel,
            ref: lg.ref, desc: lg.desc, pinColor: lg.color, size: 11, br3Layer: key
          });
        });
        extraHandles[key] = { entities: ents };
        var h = api.drawPins(Lr, s, pins);
        applyPerPinColors(h);
        flyToPoints(pins, 2200000);
        return h;
      });
    }

    if (key === "ba-natural-events") {
      return fetchJson("/bible-release3/data/natural-events.json").then(function (data) {
        var items = (data.events || []).map(function (ev) {
          return {
            lat: ev.lat, lon: ev.lon, name: ev.name, category: ev.type,
            yearStart: ev.yearStart, yearEnd: ev.yearEnd, dateLabel: ev.dateLabel,
            ref: ev.ref, desc: ev.desc, pinColor: natColor(ev.type), size: 10,
            br3Layer: key
          };
        });
        var h = api.drawPins(Lr, s, items);
        applyPerPinColors(h);
        flyToPoints(items, 900000);
        return h;
      });
    }

    if (key === "ba-early-church") {
      return fetchJson("/bible-release3/data/early-church.json").then(function (data) {
        var items = (data.church || []).map(function (c) {
          return {
            lat: c.lat, lon: c.lon, name: c.name, category: c.type,
            yearStart: c.yearStart, yearEnd: c.yearEnd, dateLabel: c.dateLabel,
            ref: c.ref, desc: c.desc,
            pinColor: c.type === "Ecumenical Council" ? "#fbbf24" : "#a855f7",
            size: c.type === "Ecumenical Council" ? 11 : 9,
            br3Layer: key
          };
        });
        var h = api.drawPins(Lr, s, items);
        applyPerPinColors(h);
        flyToPoints(items, 2600000);
        return h;
      });
    }

    if (key === "ba-manuscripts") {
      return fetchJson("/bible-release3/data/early-church.json").then(function (data) {
        var items = (data.manuscripts || []).map(function (ms) {
          return {
            lat: ms.lat, lon: ms.lon, name: ms.name, category: ms.type,
            discovered: ms.discovered,
            yearStart: ms.yearStart, yearEnd: ms.yearEnd, dateLabel: ms.dateLabel,
            ref: ms.ref, desc: ms.desc, pinColor: "#14b8a6", size: 10,
            br3Layer: key
          };
        });
        var h = api.drawPins(Lr, s, items);
        applyPerPinColors(h);
        flyToPoints(items, 1800000);
        return h;
      });
    }

    return Promise.resolve();
  }

  function removeLayer(Lr, s, api) {
    var key = Lr.key;
    if (key === "btl-kjv-reader" || key === "btl-map-builder" || key === "btl-weights-feasts") {
      if (key === "btl-kjv-reader" && root.GBH_SPEAK && root.GBH_SPEAK.stop) root.GBH_SPEAK.stop();
      hidePanel(key);
      return;
    }
    clearExtraEntities(key);
    if (api && api.removePins) api.removePins(Lr);
  }

  function popupHtml(item) {
    var def = defByKey[item.br3Layer || item.xlKey] || {};
    var out = [];
    out.push('<span class="bf-kicker be-kicker">' + esc((def.name || "Bible History").toUpperCase()) + "</span>");
    if (item.dateLabel) {
      out.push('<span class="bf-date-main be-date" data-year-start="' + esc(item.yearStart) + '" data-year-end="' + esc(item.yearEnd) + '">' + esc(item.dateLabel) + "</span>");
    }
    if (item.place) out.push('<span class="gsx-card-region">' + esc(item.place) + "</span>");
    if (item.category) out.push('<span class="ba-meta-row"><strong>Type:</strong> ' + esc(item.category) + (item.discovered ? ' · <strong>Discovered:</strong> ' + esc(item.discovered) : '') + "</span>");
    var pictureLayer = item.br3Layer || item.xlKey;
    if (root.GsaBibleScenesHtml && ["ba-archaeology", "ba-table-of-nations", "ba-natural-events", "ba-early-church", "ba-manuscripts", "ba-languages"].indexOf(pictureLayer) !== -1) {
      var picture = root.GsaBibleScenesHtml(pictureLayer + "|" + item.name);
      if (picture) out.push(picture);
    }
    if (item.desc) out.push('<span class="bf-text">' + esc(item.desc) + "</span>");
    if (item.ref) out.push('<span class="bf-ref">Scripture: ' + linkifyRefsHtml(item.ref) + "</span>");
    if (def.credit) out.push('<span class="gsx-card-credit">' + esc(def.credit) + "</span>");
    return out.map(function (x) { return "<br>" + x; }).join("");
  }

  var loader = { add: addLayer, remove: removeLayer, popupHtml: popupHtml };
  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register(KIND, loader);
    registered = true;
  }
  register();
  var tries = 0;
  var poll = setInterval(function () {
    register();
    if (registered || ++tries > 400) clearInterval(poll);
  }, 25);
  document.addEventListener("DOMContentLoaded", register);

  root.GsaBibleRelease3 = {
    kind: KIND,
    layers: LAYER_DEFS,
    openVerse: openKjvAtRef,
    parseVerseRef: parseVerseRef
  };
})(window);
