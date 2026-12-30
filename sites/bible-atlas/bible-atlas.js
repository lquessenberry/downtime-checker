/* Global Bible History — Release 1 Bible Atlas Module
 * Scope: globalbiblehistory.app ONLY. ZERO outbound links anywhere.
 * Features:
 *   1. OpenBible.info Dated Gazetteer (1,335 places) + Confidence ratings + Competing candidate markers
 *   2. Book & Chapter Map Explorer (draggable, minimizable, full-screenable on desktop & mobile)
 *   3. Biblical Events by Type (6 dated layers: Parables, Covenants, Prophecies, Visions & Dreams, Divine Judgments, OT Miracles & Expanded Battles)
 *   4. Missing Person Journeys (6 dated journeys with polylines & numbered stops, incl. all 42 Wilderness Stations of Numbers 33)
 *   5. Ancient OT/NT & Roman Roads, Biblical Rivers/Seas/Waters, and Promised Land Covenant Boundaries
 */
(function (root) {
  "use strict";

  var KIND = "bible-atlas";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });

  var NEW_CATS = [
    { id: "bible-geography", label: "Bible Atlas · Gazetteer, Roads, Waters & Borders" },
    { id: "bible-events", label: "Biblical Events by Type" }
  ];
  NEW_CATS.forEach(function (c) {
    if (!REG.newGroups.some(function (g) { return g.id === c.id; })) {
      REG.newGroups.push({ id: c.id, label: c.label });
    }
  });

  var LAYER_DEFS = [
    // Bible Atlas: Gazetteer, Book Explorer, Roads, Waters, Covenant Boundaries
    { key: "ba-gazetteer", name: "All Bible Places (1,335 · Confidence)", group: "bible-geography", sub: "Bible Atlas", color: "#22c55e",
      desc: "All 1,335 geocoded Biblical places from OpenBible.info color-coded by site confidence (Known, Probable, Debated) with competing candidate sites.",
      credit: "Data: OpenBible.info Geocoding (CC BY 4.0)" },
    { key: "ba-book-explorer", name: "Book & Chapter Map Explorer", group: "bible-geography", sub: "Bible Atlas", color: "#38bdf8",
      desc: "Interactive explorer: pick any Bible book and chapter to highlight every place it mentions on the 3D globe.",
      credit: "Data: OpenBible.info Geocoding (CC BY 4.0)" },
    { key: "ba-roads", name: "Ancient OT/NT & Roman Roads", group: "bible-geography", sub: "Bible Atlas", color: "#f59e0b",
      desc: "Dated Biblical trade highways and Roman roads: Via Maris, King's Highway, Way of the Patriarchs, Way of Shur, Incense Route, Via Egnatia, Via Appia, Via Sebaste.",
      credit: "Data: OpenBible.info Geocoding (CC BY 4.0) & historical waypoints" },
    { key: "ba-waters", name: "Biblical Rivers, Seas & Waters", group: "bible-geography", sub: "Bible Atlas", color: "#0ea5e9",
      desc: "60 dated Biblical rivers, wadis, springs, and seas from OpenBible.info geometry.",
      credit: "Data: OpenBible.info Geocoding (CC BY 4.0)" },
    { key: "ba-land-bounds", name: "Promised Land Covenant Boundaries", group: "bible-geography", sub: "Bible Atlas", color: "#a855f7",
      desc: "Four dated covenant land boundaries: Abrahamic Grant (Gen 15), Mosaic Canaan (Num 34), David & Solomon's Kingdom, and Ezekiel's Restored Land (Ezek 47–48).",
      credit: "Data: Biblical geography & covenant boundary texts" },

    // Biblical Events by Type
    { key: "ba-ev-parables", name: "Parables of Jesus", group: "bible-events", sub: "Events by Type", color: "#38bdf8",
      desc: "23 dated parables taught by Jesus across Galilee, Judea, Perea, and Jerusalem with Gospel citations.",
      credit: "Data: Theographic Bible Metadata (CC BY-SA 4.0), BibleData (CC BY 4.0)" },
    { key: "ba-ev-covenants", name: "Biblical Covenants", group: "bible-events", sub: "Events by Type", color: "#f59e0b",
      desc: "13 dated redemptive covenants from Eden and Ararat to Sinai, Jerusalem, and the Upper Room.",
      credit: "Data: Theographic Bible Metadata (CC BY-SA 4.0), BibleData (CC BY 4.0)" },
    { key: "ba-ev-prophecies", name: "Major Prophecies", group: "bible-events", sub: "Events by Type", color: "#a855f7",
      desc: "25 dated Old and New Testament prophecies with locations and Scripture citations.",
      credit: "Data: Theographic Bible Metadata (CC BY-SA 4.0), BibleData (CC BY 4.0)" },
    { key: "ba-ev-visions", name: "Visions & Dreams", group: "bible-events", sub: "Events by Type", color: "#ec4899",
      desc: "25 dated Old and New Testament dreams, visions, and theophanies.",
      credit: "Data: Theographic Bible Metadata (CC BY-SA 4.0), BibleData (CC BY 4.0)" },
    { key: "ba-ev-judgments", name: "Divine Judgments", group: "bible-events", sub: "Events by Type", color: "#ef4444",
      desc: "26 dated Old and New Testament acts of divine judgment.",
      credit: "Data: Theographic Bible Metadata (CC BY-SA 4.0), BibleData (CC BY 4.0)" },
    { key: "ba-ev-miracles-battles", name: "OT Miracles & Expanded Biblical Battles", group: "bible-events", sub: "Events by Type", color: "#10b981",
      desc: "30 dated Old Testament miracles and expanded Biblical battles beyond the Philistine wars.",
      credit: "Data: Theographic Bible Metadata (CC BY-SA 4.0), BibleData (CC BY 4.0)" },

    // Missing Person Journeys (in their matching chronological era categories)
    { key: "ba-jrn-jacob", name: "Jacob's Flight & Return (c. 1929–1909 BC)", group: "bible-era-1", sub: "Patriarchs & Egypt", color: "#f59e0b",
      desc: "Jacob's 20-year exile from Beersheba to Haran and return via Gilead, Peniel, Shechem, Bethel, and Hebron.",
      credit: "Data: Genesis 28–35; OpenBible.info Geocoding (CC BY 4.0)" },
    { key: "ba-jrn-stations42", name: "42 Wilderness Stations (Numbers 33)", group: "bible-era-2", sub: "Exodus, Conquest & Judges", color: "#eab308",
      desc: "All 42 named encampments of Israel's 40-year Exodus journey from Rameses to the Plains of Moab (c. 1446–1406 BC).",
      credit: "Data: Numbers 33; OpenBible.info Geocoding (CC BY 4.0)" },
    { key: "ba-jrn-samson", name: "Samson & the Philistines (c. 1075–1055 BC)", group: "bible-era-2", sub: "Exodus, Conquest & Judges", color: "#f97316",
      desc: "Samson's life across Zorah, Timnah, Ashkelon, Lehi, Gaza, Hebron, and the Valley of Sorek.",
      credit: "Data: Judges 13–16; OpenBible.info Geocoding (CC BY 4.0)" },
    { key: "ba-jrn-david-saul", name: "David Fleeing Saul (c. 1020–1010 BC)", group: "bible-era-3", sub: "United Kingdom", color: "#ef4444",
      desc: "David's decade as a fugitive from Gibeah through Adullam, Keilah, Ziph, En-gedi, and Ziklag to Hebron.",
      credit: "Data: 1 Samuel 19–31; 2 Samuel 2; OpenBible.info Geocoding (CC BY 4.0)" },
    { key: "ba-jrn-gospel-harmony", name: "Gospel Harmony: 12 Phases of Jesus' Life", group: "biblical-footsteps", sub: "Life of Jesus", color: "#38bdf8",
      desc: "Chronological 12-phase harmony of Matthew, Mark, Luke, and John from Bethlehem to the Ascension (c. 5 BC – AD 33).",
      credit: "Data: Matthew, Mark, Luke & John; OpenBible.info Geocoding (CC BY 4.0)" },
    { key: "ba-jrn-peter", name: "Peter's Ministry Journeys (c. AD 30–64)", group: "bible-era-6", sub: "Early Church & Revelation", color: "#a855f7",
      desc: "Apostle Peter's ministry from Jerusalem through Samaria, Lydda, Joppa, Caesarea, Antioch, Asia Minor, and Rome.",
      credit: "Data: Acts 1–15; Galatians 2; 1–2 Peter; OpenBible.info Geocoding (CC BY 4.0)" }
  ];

  var defByKey = {};
  LAYER_DEFS.forEach(function (d) {
    defByKey[d.key] = d;
    REG.layers.push({
      key: d.key, name: d.name, group: d.group, sub: d.sub,
      kind: KIND, color: d.color, desc: d.desc, credit: d.credit
    });
  });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function confColor(c) {
    if (c === "Known") return "#22c55e";
    if (c === "Probable") return "#f59e0b";
    return "#ef4444";
  }
  function confClass(c) {
    if (c === "Known") return "ba-badge-known";
    if (c === "Probable") return "ba-badge-probable";
    return "ba-badge-debated";
  }

  var cache = {};
  function fetchJson(name) {
    if (cache[name]) return Promise.resolve(cache[name]);
    var url = "/bible-atlas/data/" + name + ".json";
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (data) {
      cache[name] = data;
      return data;
    });
  }

  var viewerRef = null;
  var extraHandles = {}; // key -> { entities: [] }
  var candEntities = []; // competing candidate uncertainty markers

  function clearEntities(key) {
    var h = extraHandles[key];
    if (!h) return;
    delete extraHandles[key];
    var v = viewerRef;
    if (!v || v.isDestroyed()) return;
    (h.entities || []).forEach(function (e) { v.entities.remove(e); });
    if (v.scene && v.scene.requestRender) v.scene.requestRender();
  }

  function clearCandidates() {
    var v = viewerRef;
    if (v && !v.isDestroyed()) {
      candEntities.forEach(function (e) { v.entities.remove(e); });
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    }
    candEntities = [];
  }

  function showCandidatesForPlace(place) {
    clearCandidates();
    var v = viewerRef;
    var Cesium = root.Cesium;
    if (!v || v.isDestroyed() || !Cesium || !place || !place.candidates || place.candidates.length < 2) return;
    var pts = [];
    place.candidates.forEach(function (cand, idx) {
      var pos = Cesium.Cartesian3.fromDegrees(cand.lon, cand.lat, 0);
      pts.push(pos);
      if (idx > 0) {
        var line = v.entities.add({
          polyline: {
            positions: [Cesium.Cartesian3.fromDegrees(place.lon, place.lat, 0), pos],
            width: 2.5,
            clampToGround: true,
            material: new Cesium.PolylineDashMaterialProperty({
              color: Cesium.Color.fromCssColorString("#f59e0b").withAlpha(0.9),
              dashLength: 12
            })
          }
        });
        candEntities.push(line);
      }
      var marker = v.entities.add({
        position: pos,
        point: {
          pixelSize: idx === 0 ? 13 : 10,
          color: Cesium.Color.fromCssColorString(idx === 0 ? "#22c55e" : "#f59e0b").withAlpha(0.85),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        },
        label: {
          text: (idx + 1) + ". " + cand.name + " (" + cand.score + ")",
          font: "bold 12px sans-serif",
          fillColor: Cesium.Color.fromCssColorString("#fef3c7"),
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(0, -16),
          disableDepthTestDistance: Number.POSITIVE_INFINITY
        }
      });
      candEntities.push(marker);
    });
    try {
      var sphere = Cesium.BoundingSphere.fromPoints(pts);
      var range = Math.max(sphere.radius * 3.2, 120000);
      v.camera.cancelFlight();
      v.camera.flyToBoundingSphere(sphere, {
        duration: 1.0,
        offset: new Cesium.HeadingPitchRange(0, -Math.PI / 2, range)
      });
    } catch (e) {}
    if (v.scene && v.scene.requestRender) v.scene.requestRender();
  }

  function flyToPoints(pts, minRange) {
    var v = viewerRef;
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
      var range = Math.max(sphere.radius * 2.6, minRange || 450000);
      if (range > 6500000) range = 4500000;
      v.camera.cancelFlight();
      v.camera.flyToBoundingSphere(sphere, {
        duration: 1.05,
        offset: new Cesium.HeadingPitchRange(0, -Math.PI / 2, range)
      });
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    } catch (e) {}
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

  function formatVerseRefs(gaz, rawRefs, maxCount) {
    var books = gaz.books || [];
    var out = [];
    var limit = maxCount || 12;
    for (var i = 0; i < rawRefs.length && out.length < limit; i += 1) {
      var parts = String(rawRefs[i]).split(":");
      var bidx = parseInt(parts[0], 10);
      var bname = books[bidx] ? books[bidx][0] : "?";
      out.push(bname + " " + parts[1] + ":" + parts[2]);
    }
    return out;
  }

  function mapGazetteerItems(gaz, rawPlaces, layerKey) {
    return rawPlaces.map(function (p) {
      return {
        lat: p.la,
        lon: p.lo,
        name: p.n,
        modernName: p.mn || "",
        altNames: p.an || [],
        placeType: p.t || "place",
        confidence: p.c,
        score: p.s,
        candidates: p.ca || [],
        books: p.b || [],
        rawVerses: p.v || [],
        verseCount: p.vc || 0,
        verseText: formatVerseRefs(gaz, p.v || [], 10).join("; "),
        yearStart: p.ys,
        yearEnd: p.ye,
        dateLabel: p.dl,
        pinColor: confColor(p.c),
        size: p.c === "Known" ? 8 : (p.c === "Probable" ? 7 : 7),
        baKind: "gazetteer",
        baLayer: layerKey
      };
    });
  }

  // =========================================================================
  // Book & Chapter Map Explorer (Draggable, Minimizable, Full-Screenable)
  // =========================================================================
  var expUi = null;
  var expState = {
    open: false,
    minimized: false,
    fullscreen: false,
    bookIdx: 0,
    chapter: "all",
    conf: "all",
    query: "",
    api: null,
    layerObj: null,
    layerState: null,
    gaz: null,
    currentItems: []
  };

  function makeDraggable(panel, handle) {
    var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    function start(ev) {
      if (expState.fullscreen) return;
      if (ev.target && ev.target.closest && ev.target.closest("button")) return;
      var pt = ev.touches ? ev.touches[0] : ev;
      var rect = panel.getBoundingClientRect();
      dragging = true;
      sx = pt.clientX;
      sy = pt.clientY;
      ox = rect.left;
      oy = rect.top;
      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.left = ox + "px";
      panel.style.top = oy + "px";
      ev.preventDefault();
    }
    function move(ev) {
      if (!dragging) return;
      var pt = ev.touches ? ev.touches[0] : ev;
      var nx = Math.max(4, Math.min(window.innerWidth - 80, ox + (pt.clientX - sx)));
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

  function ensureExplorerUi() {
    if (expUi) return expUi;
    var el = document.createElement("div");
    el.id = "ba-book-explorer-panel";
    el.className = "ba-explorer is-hidden";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", "Book & Chapter Map Explorer");
    el.innerHTML =
      '<div class="ba-exp-head">' +
        '<span class="ba-exp-title">Book &amp; Chapter Map Explorer</span>' +
        '<span class="ba-exp-actions">' +
          '<button type="button" class="ba-exp-btn ba-exp-min" title="Minimize" aria-label="Minimize">&minus;</button>' +
          '<button type="button" class="ba-exp-btn ba-exp-fs" title="Full Screen" aria-label="Full Screen">&#x26F6;</button>' +
          '<button type="button" class="ba-exp-btn ba-exp-close" title="Close" aria-label="Close">&times;</button>' +
        '</span>' +
      '</div>' +
      '<div class="ba-exp-body">' +
        '<div class="ba-exp-controls">' +
          '<select class="ba-exp-select ba-exp-book" aria-label="Select Bible Book"></select>' +
          '<select class="ba-exp-select ba-exp-chapter" aria-label="Select Chapter"><option value="all">All Chapters</option></select>' +
        '</div>' +
        '<input type="search" class="ba-exp-input ba-exp-search" placeholder="Filter places, modern names, or verses..." aria-label="Filter places" />' +
        '<div class="ba-exp-filters">' +
          '<button type="button" class="ba-exp-chip is-active" data-conf="all">All</button>' +
          '<button type="button" class="ba-exp-chip" data-conf="Known">Known</button>' +
          '<button type="button" class="ba-exp-chip" data-conf="Probable">Probable</button>' +
          '<button type="button" class="ba-exp-chip" data-conf="Debated">Debated</button>' +
        '</div>' +
        '<div class="ba-exp-summary">' +
          '<span class="ba-exp-count">Loading places...</span>' +
          '<button type="button" class="ba-exp-fly">Fit Globe</button>' +
        '</div>' +
        '<div class="ba-exp-list"></div>' +
        '<div class="ba-exp-credit">Data: OpenBible.info Geocoding (CC BY 4.0)</div>' +
      '</div>';
    document.body.appendChild(el);

    var ui = {
      root: el,
      head: el.querySelector(".ba-exp-head"),
      minBtn: el.querySelector(".ba-exp-min"),
      fsBtn: el.querySelector(".ba-exp-fs"),
      closeBtn: el.querySelector(".ba-exp-close"),
      bookSel: el.querySelector(".ba-exp-book"),
      chapSel: el.querySelector(".ba-exp-chapter"),
      searchInp: el.querySelector(".ba-exp-search"),
      chips: Array.prototype.slice.call(el.querySelectorAll(".ba-exp-chip")),
      countEl: el.querySelector(".ba-exp-count"),
      flyBtn: el.querySelector(".ba-exp-fly"),
      listEl: el.querySelector(".ba-exp-list")
    };

    makeDraggable(el, ui.head);

    ui.minBtn.addEventListener("click", function () {
      expState.minimized = !expState.minimized;
      if (expState.minimized && expState.fullscreen) {
        expState.fullscreen = false;
        el.classList.remove("is-full");
      }
      el.classList.toggle("is-min", expState.minimized);
      ui.minBtn.innerHTML = expState.minimized ? "+" : "&minus;";
      ui.minBtn.title = expState.minimized ? "Restore" : "Minimize";
    });

    ui.fsBtn.addEventListener("click", function () {
      expState.fullscreen = !expState.fullscreen;
      if (expState.fullscreen && expState.minimized) {
        expState.minimized = false;
        el.classList.remove("is-min");
        ui.minBtn.innerHTML = "&minus;";
      }
      el.classList.toggle("is-full", expState.fullscreen);
      ui.fsBtn.title = expState.fullscreen ? "Exit Full Screen" : "Full Screen";
    });

    ui.closeBtn.addEventListener("click", function () {
      if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) {
        root.GsaExtraLayers.setActive("ba-book-explorer", false);
      } else {
        closeExplorer();
      }
    });

    ui.bookSel.addEventListener("change", function () {
      expState.bookIdx = parseInt(ui.bookSel.value, 10) || 0;
      expState.chapter = "all";
      populateChapters();
      renderExplorerFilter(true);
    });

    ui.chapSel.addEventListener("change", function () {
      expState.chapter = ui.chapSel.value || "all";
      renderExplorerFilter(true);
    });

    ui.searchInp.addEventListener("input", function () {
      expState.query = (ui.searchInp.value || "").trim().toLowerCase();
      renderExplorerFilter(false);
    });

    ui.chips.forEach(function (btn) {
      btn.addEventListener("click", function () {
        expState.conf = btn.getAttribute("data-conf") || "all";
        ui.chips.forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        renderExplorerFilter(false);
      });
    });

    ui.flyBtn.addEventListener("click", function () {
      flyToPoints(expState.currentItems, 350000);
    });

    expUi = ui;
    return ui;
  }

  function populateBooks() {
    var ui = ensureExplorerUi();
    var gaz = expState.gaz;
    if (!gaz) return;
    var counts = {};
    gaz.places.forEach(function (p) {
      (p.b || []).forEach(function (bi) { counts[bi] = (counts[bi] || 0) + 1; });
    });
    var html = [];
    gaz.books.forEach(function (b, idx) {
      var c = counts[idx] || 0;
      if (c > 0) {
        html.push('<option value="' + idx + '">' + esc(b[1]) + " (" + c + " places)</option>");
      }
    });
    ui.bookSel.innerHTML = html.join("");
    ui.bookSel.value = String(expState.bookIdx);
    populateChapters();
  }

  function populateChapters() {
    var ui = ensureExplorerUi();
    var gaz = expState.gaz;
    if (!gaz) return;
    var bidx = expState.bookIdx;
    var chSet = {};
    gaz.places.forEach(function (p) {
      if ((p.b || []).indexOf(bidx) === -1) return;
      (p.v || []).forEach(function (vr) {
        var parts = String(vr).split(":");
        if (parseInt(parts[0], 10) === bidx) chSet[parseInt(parts[1], 10)] = true;
      });
    });
    var chs = Object.keys(chSet).map(function (k) { return parseInt(k, 10); }).sort(function (a, b) { return a - b; });
    var html = ['<option value="all">All Chapters (' + chs.length + ')</option>'];
    chs.forEach(function (ch) {
      html.push('<option value="' + ch + '">Chapter ' + ch + "</option>");
    });
    ui.chapSel.innerHTML = html.join("");
    ui.chapSel.value = expState.chapter;
  }

  function renderExplorerFilter(shouldFly) {
    var ui = ensureExplorerUi();
    var gaz = expState.gaz;
    if (!gaz || !expState.api || !expState.layerObj) return;
    var bidx = expState.bookIdx;
    var chFilter = expState.chapter;
    var confFilter = expState.conf;
    var q = expState.query;
    var bmeta = gaz.books[bidx] || ["?", "Book", -2000, 100];

    var matched = [];
    gaz.places.forEach(function (p) {
      if ((p.b || []).indexOf(bidx) === -1) return;
      if (confFilter !== "all" && p.c !== confFilter) return;
      var bookVerses = (p.v || []).filter(function (vr) {
        var parts = String(vr).split(":");
        if (parseInt(parts[0], 10) !== bidx) return false;
        if (chFilter !== "all" && parts[1] !== String(chFilter)) return false;
        return true;
      });
      if (!bookVerses.length) return;
      if (q) {
        var hay = (p.n + " " + (p.mn || "") + " " + (p.an || []).join(" ") + " " + (p.t || "")).toLowerCase();
        if (hay.indexOf(q) === -1) return;
      }
      matched.push({ place: p, verses: bookVerses });
    });

    var items = matched.map(function (m) {
      var p = m.place;
      var vtxt = formatVerseRefs(gaz, m.verses, 8).join("; ");
      return {
        lat: p.la, lon: p.lo, name: p.n, modernName: p.mn || "", altNames: p.an || [],
        placeType: p.t || "place", confidence: p.c, score: p.s, candidates: p.ca || [],
        books: p.b || [], rawVerses: m.verses, verseCount: m.verses.length, verseText: vtxt,
        yearStart: p.ys, yearEnd: p.ye, dateLabel: p.dl,
        pinColor: confColor(p.c), size: 10, baKind: "gazetteer", baLayer: "ba-book-explorer"
      };
    });

    expState.currentItems = items;
    var h = expState.api.drawPins(expState.layerObj, expState.layerState, items);
    applyPerPinColors(h);
    expState.layerState.handle = h;
    if (shouldFly && items.length) flyToPoints(items, 320000);

    var chLabel = chFilter === "all" ? "all chapters" : ("ch. " + chFilter);
    ui.countEl.textContent = items.length + " place" + (items.length === 1 ? "" : "s") + " in " + bmeta[1] + " (" + chLabel + ")";

    if (!items.length) {
      ui.listEl.innerHTML = '<div style="padding:14px;text-align:center;color:#94a3b8;font-size:12px;">No places match this filter.</div>';
      return;
    }

    ui.listEl.innerHTML = items.map(function (it, idx) {
      return '<button type="button" class="ba-exp-item" data-idx="' + idx + '">' +
        '<div class="ba-exp-item-top">' +
          '<span class="ba-exp-item-name">' + esc(it.name) + '</span>' +
          '<span class="ba-badge ' + confClass(it.confidence) + '">' + esc(it.confidence) + ' · ' + esc(it.score) + '</span>' +
        '</div>' +
        '<div class="ba-exp-item-mod">' +
          (it.modernName ? 'Modern: ' + esc(it.modernName) + ' · ' : '') + esc(it.dateLabel) +
        '</div>' +
        atlasPictureHtml(it,true) +
        '<div class="ba-exp-item-ref">' + esc(it.verseText) + '</div>' +
      '</button>';
    }).join("");

    Array.prototype.slice.call(ui.listEl.querySelectorAll(".ba-exp-item")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-idx"), 10);
        var it = expState.currentItems[idx];
        if (!it) return;
        flyToPoints([it], 140000);
        if (it.candidates && it.candidates.length >= 2 && it.confidence === "Debated") {
          showCandidatesForPlace(it);
        } else {
          clearCandidates();
        }
        if (root.GsaExtraLayers && root.GsaExtraLayers.showCard) {
          try { root.GsaExtraLayers.showCard(it); } catch (e) {}
        }
      });
    });
  }

  function closeExplorer() {
    expState.open = false;
    clearCandidates();
    if (expUi) expUi.root.classList.add("is-hidden");
  }

  // Global click delegation for "Show Competing Candidates" inside popups
  document.addEventListener("click", function (ev) {
    var btn = ev.target && ev.target.closest && ev.target.closest("[data-ba-show-cands]");
    if (!btn) return;
    var placeName = btn.getAttribute("data-ba-show-cands");
    var gaz = cache.gazetteer;
    if (!gaz) return;
    for (var i = 0; i < gaz.places.length; i += 1) {
      if (gaz.places[i].n === placeName) {
        var p = gaz.places[i];
        showCandidatesForPlace({ name: p.n, lat: p.la, lon: p.lo, candidates: p.ca || [] });
        break;
      }
    }
  });

  // =========================================================================
  // GsaExtraLayers Loader
  // =========================================================================
  var atlasPicData=null,atlasPicIndex=null,atlasPicPromise=null;
  function loadAtlasPictures(){
    if(!atlasPicPromise){
      atlasPicPromise=fetchJson('pictures').then(function(d){
        atlasPicData=d;atlasPicIndex=Object.create(null);
        d.names.split('|').forEach(function(n,i){atlasPicIndex[n]=i;});
        return d;
      }).catch(function(e){atlasPicPromise=null;delete cache.pictures;throw e;});
    }
    return atlasPicPromise;
  }
  function atlasPicture(item){
    if(!atlasPicData||!item)return null;
    var layer=item.baLayer||item.xlKey,v;
    if(item.baKind==='gazetteer'){
      var i=atlasPicIndex[item.name];
      if(i!=null)v=parseInt(atlasPicData.places[i],36);
    }else if(atlasPicData.layers[layer])v=atlasPicData.layers[layer][item.name];
    if(v==null||isNaN(v))return null;
    var im=atlasPicData.images[Math.floor(v/2)];
    if(!im)return null;
    return {src:'/bible-pictures/img/'+im[0],title:im[1],ref:'',caption:(v%2?'':'Regional view: ')+im[2]};
  }
  function atlasPictureHtml(item,compact){
    var p=atlasPicture(item);
    if(!p)return '';
    if(!compact&&root.GsaBibleScenePicHtml)return root.GsaBibleScenePicHtml(p).replace('<figure ','<figure data-ba-atlas-picture="1" ');
    return '<div data-ba-atlas-picture="1" class="ba-exp-picture"><img src="'+esc(p.src)+'" alt="'+esc(p.title)+'" loading="lazy" decoding="async"><span>'+esc(p.caption)+'</span></div>';
  }
  function addLayer(Lr,s,api){
    if(['ba-gazetteer','ba-book-explorer','ba-roads','ba-waters','ba-land-bounds'].indexOf(Lr.key)>=0){
      // Pictures are optional: if pictures.json fails or is malformed, still draw the atlas layer.
      return loadAtlasPictures().catch(function(){
        atlasPicData=null;atlasPicIndex=Object.create(null);
        return null;
      }).then(function(){return addAtlasLayer(Lr,s,api);});
    }
    return addAtlasLayer(Lr,s,api);
  }
  function addAtlasLayer(Lr, s, api) {
    viewerRef = api.viewer();
    var Cesium = root.Cesium;
    var key = Lr.key;

    if (key === "ba-gazetteer") {
      return fetchJson("gazetteer").then(function (gaz) {
        var items = mapGazetteerItems(gaz, gaz.places, key);
        var h = api.drawPins(Lr, s, items);
        applyPerPinColors(h);
        flyToPoints([{ lat: 31.8, lon: 35.2 }, { lat: 35.0, lon: 38.0 }, { lat: 30.0, lon: 31.5 }], 1900000);
        return h;
      });
    }

    if (key === "ba-book-explorer") {
      return fetchJson("gazetteer").then(function (gaz) {
        expState.gaz = gaz;
        expState.api = api;
        expState.layerObj = Lr;
        expState.layerState = s;
        expState.open = true;
        var ui = ensureExplorerUi();
        ui.root.classList.remove("is-hidden");
        if (root.GsaWelcome && root.GsaWelcome.close) {
          try { root.GsaWelcome.close(); } catch (e) {}
        }
        populateBooks();
        renderExplorerFilter(true);
        return s.handle || { explorer: true };
      });
    }

    if (key === "ba-roads") {
      return fetchJson("roads").then(function (data) {
        clearEntities(key);
        var ents = [];
        var pinItems = [];
        (data.roads || []).forEach(function (r) {
          var col = Cesium.Color.fromCssColorString(r.color || "#f59e0b").withAlpha(0.92);
          (r.lines || []).forEach(function (line) {
            var flat = [];
            line.forEach(function (pt) { flat.push(pt[1], pt[0]); });
            if (flat.length >= 4) {
              ents.push(viewerRef.entities.add({
                polyline: {
                  positions: Cesium.Cartesian3.fromDegreesArray(flat),
                  width: 3.5,
                  clampToGround: true,
                  material: col
                }
              }));
            }
          });
          if (r.lines && r.lines[0] && r.lines[0].length) {
            var mid = r.lines[0][Math.floor(r.lines[0].length / 2)];
            pinItems.push({
              lat: mid[0], lon: mid[1], name: r.name, placeType: r.kind,
              yearStart: r.yearStart, yearEnd: r.yearEnd, dateLabel: r.dateLabel,
              ref: r.ref, desc: r.desc, pinColor: r.color || "#f59e0b", size: 9,
              baKind: "road", baLayer: key
            });
          }
        });
        extraHandles[key] = { entities: ents };
        var h = api.drawPins(Lr, s, pinItems);
        applyPerPinColors(h);
        flyToPoints(pinItems, 1600000);
        return h;
      });
    }

    if (key === "ba-waters") {
      return fetchJson("waters").then(function (data) {
        clearEntities(key);
        var ents = [];
        var pinItems = [];
        var lineCol = Cesium.Color.fromCssColorString("#38bdf8").withAlpha(0.88);
        var polyFill = Cesium.Color.fromCssColorString("#0ea5e9").withAlpha(0.32);
        var polyOut = Cesium.Color.fromCssColorString("#7dd3fc").withAlpha(0.9);
        (data.waters || []).forEach(function (w) {
          var samplePt = null;
          (w.lines || []).forEach(function (line) {
            var flat = [];
            line.forEach(function (pt) { flat.push(pt[1], pt[0]); });
            if (flat.length >= 4) {
              if (!samplePt) samplePt = line[Math.floor(line.length / 2)];
              ents.push(viewerRef.entities.add({
                polyline: {
                  positions: Cesium.Cartesian3.fromDegreesArray(flat),
                  width: 3,
                  clampToGround: true,
                  material: lineCol
                }
              }));
            }
          });
          (w.polys || []).forEach(function (ring) {
            var flat = [];
            ring.forEach(function (pt) { flat.push(pt[1], pt[0]); });
            if (flat.length >= 6) {
              if (!samplePt) samplePt = ring[0];
              ents.push(viewerRef.entities.add({
                polygon: {
                  hierarchy: Cesium.Cartesian3.fromDegreesArray(flat),
                  material: polyFill,
                  outline: true,
                  outlineColor: polyOut,
                  classificationType: Cesium.ClassificationType.BOTH
                }
              }));
            }
          });
          if (samplePt) {
            pinItems.push({
              lat: samplePt[0], lon: samplePt[1], name: w.name, placeType: w.type,
              yearStart: w.yearStart, yearEnd: w.yearEnd, dateLabel: w.dateLabel,
              ref: w.ref, desc: "Biblical " + w.type + " from OpenBible.info geography.",
              pinColor: "#38bdf8", size: 8, baKind: "water", baLayer: key
            });
          }
        });
        extraHandles[key] = { entities: ents };
        var h = api.drawPins(Lr, s, pinItems);
        applyPerPinColors(h);
        flyToPoints([{ lat: 31.8, lon: 35.5 }, { lat: 34.0, lon: 38.0 }, { lat: 30.0, lon: 32.0 }], 1800000);
        return h;
      });
    }

    if (key === "ba-land-bounds") {
      return fetchJson("boundaries").then(function (data) {
        clearEntities(key);
        var ents = [];
        var pinItems = [];
        (data.boundaries || []).forEach(function (b) {
          var col = Cesium.Color.fromCssColorString(b.color || "#a855f7");
          (b.rings || []).forEach(function (ring) {
            var flat = [];
            ring.forEach(function (pt) { flat.push(pt[1], pt[0]); });
            if (flat.length >= 6) {
              ents.push(viewerRef.entities.add({
                polygon: {
                  hierarchy: Cesium.Cartesian3.fromDegreesArray(flat),
                  material: col.withAlpha(0.20),
                  classificationType: Cesium.ClassificationType.BOTH
                },
                polyline: {
                  positions: Cesium.Cartesian3.fromDegreesArray(flat),
                  width: 3,
                  clampToGround: true,
                  material: col.withAlpha(0.95)
                }
              }));
            }
          });
          pinItems.push({
            lat: b.center[0], lon: b.center[1], name: b.name, placeType: "Covenant Boundary",
            yearStart: b.yearStart, yearEnd: b.yearEnd, dateLabel: b.dateLabel,
            ref: b.ref, desc: b.summary, pinColor: b.color, size: 11,
            baKind: "boundary", baLayer: key
          });
        });
        extraHandles[key] = { entities: ents };
        var h = api.drawPins(Lr, s, pinItems);
        applyPerPinColors(h);
        flyToPoints([{ lat: 30.0, lon: 33.0 }, { lat: 36.0, lon: 40.0 }], 1600000);
        return h;
      });
    }

    if (key.indexOf("ba-ev-") === 0) {
      return fetchJson("events").then(function (data) {
        var evDef = data.layers && data.layers[key];
        if (!evDef) throw new Error("Missing event layer " + key);
        var items = (evDef.pins || []).map(function (p) {
          return {
            lat: p.lat, lon: p.lon, name: p.name, place: p.place,
            yearStart: p.yearStart, yearEnd: p.yearEnd, dateLabel: p.dateLabel,
            ref: p.ref, desc: p.desc, pinColor: evDef.color, size: 10,
            baKind: "event", baLayer: key
          };
        });
        var h = api.drawPins(Lr, s, items);
        applyPerPinColors(h);
        flyToPoints(items, 500000);
        return h;
      });
    }

    if (key.indexOf("ba-jrn-") === 0) {
      return fetchJson("journeys").then(function (data) {
        clearEntities(key);
        var jDef = data.journeys && data.journeys[key];
        if (!jDef) throw new Error("Missing journey " + key);
        var stops = jDef.stops || [];
        var flat = [];
        stops.forEach(function (st) { flat.push(st.lon, st.lat); });
        var ents = [];
        if (flat.length >= 4) {
          ents.push(viewerRef.entities.add({
            polyline: {
              positions: Cesium.Cartesian3.fromDegreesArray(flat),
              width: 3.5,
              clampToGround: true,
              material: Cesium.Color.fromCssColorString(jDef.color || "#38bdf8").withAlpha(0.92)
            }
          }));
        }
        extraHandles[key] = { entities: ents };
        var items = stops.map(function (st) {
          return {
            lat: st.lat, lon: st.lon, name: st.name,
            yearStart: st.yearStart, yearEnd: st.yearEnd, dateLabel: st.dateLabel,
            ref: st.ref, desc: st.desc, pinColor: jDef.color, size: 10,
            baKind: "journey", baLayer: key
          };
        });
        var h = api.drawPins(Lr, s, items);
        applyPerPinColors(h);
        flyToPoints(items, 420000);
        return h;
      });
    }

    return null;
  }

  function removeLayer(Lr, s, api) {
    if (Lr.key === "ba-book-explorer") closeExplorer();
    if (Lr.key === "ba-gazetteer") clearCandidates();
    clearEntities(Lr.key);
    api.removePins(Lr);
  }

  function popupHtml(item) {
    var def = defByKey[item.baLayer || item.xlKey] || {};
    var out = [];
    out.push('<span class="bf-kicker be-kicker">' + esc((def.name || "Bible Atlas").toUpperCase()) + "</span>");
    if (item.dateLabel) {
      out.push('<span class="bf-date-main be-date" data-year-start="' + esc(item.yearStart) + '" data-year-end="' + esc(item.yearEnd) + '">' + esc(item.dateLabel) + "</span>");
    }

    if (item.baKind === "gazetteer") {
      out.push('<span class="ba-meta-row"><span class="ba-badge ' + confClass(item.confidence) + '">' + esc(item.confidence) + " · Score " + esc(item.score) + "</span>" +
        (item.placeType ? "<strong>Type:</strong> " + esc(item.placeType) : "") + "</span>");
      if (item.modernName) {
        out.push('<span class="ba-meta-row"><strong>Modern Site:</strong> ' + esc(item.modernName) + "</span>");
      }
      if (item.altNames && item.altNames.length) {
        out.push('<span class="ba-meta-row"><strong>Alternate Spellings:</strong> ' + esc(item.altNames.join(", ")) + "</span>");
      }
      if (item.verseText) {
        var extra = item.verseCount > 10 ? " (+" + (item.verseCount - 10) + " more)" : "";
        out.push('<span class="bf-ref">Scripture (' + esc(item.verseCount) + '): ' + esc(item.verseText + extra) + "</span>");
      }
      if (item.candidates && item.candidates.length >= 2) {
        var cHtml = '<span class="ba-cand-box"><span class="ba-cand-title">Competing Candidate Sites (' + item.candidates.length + ')</span>';
        item.candidates.forEach(function (c, i) {
          cHtml += '<span class="ba-cand-item"><span>' + (i + 1) + ". " + esc(c.name) + '</span><span>' + esc(c.conf) + " (" + esc(c.score) + ")</span></span>";
        });
        cHtml += '<button type="button" class="ba-cand-btn" data-ba-show-cands="' + esc(item.name) + '">Highlight Candidates on Globe</button></span>';
        out.push(cHtml);
        if (item.confidence === "Debated") {
          setTimeout(function () { showCandidatesForPlace(item); }, 20);
        }
      }
      out.push('<span class="ba-legend"><span class="ba-legend-item"><i style="background:#22c55e"></i>Known</span><span class="ba-legend-item"><i style="background:#f59e0b"></i>Probable</span><span class="ba-legend-item"><i style="background:#ef4444"></i>Debated</span></span>');
    } else {
      if (item.place) out.push('<span class="gsx-card-region">' + esc(item.place) + "</span>");
      if (item.placeType) out.push('<span class="ba-meta-row"><strong>Category:</strong> ' + esc(item.placeType) + "</span>");
      if (item.desc) out.push('<span class="bf-text">' + esc(item.desc) + "</span>");
      if (item.ref) out.push('<span class="bf-ref">Scripture: ' + esc(item.ref) + "</span>");
    }

    var atlasPic=atlasPictureHtml(item,false);
    if(atlasPic)out.splice(1,0,atlasPic);

    if (((item.baLayer || item.xlKey) === "ba-jrn-gospel-harmony" || (item.baLayer || item.xlKey) === "ba-jrn-peter" || (item.baLayer || item.xlKey) === "ba-jrn-jacob" || (item.baLayer || item.xlKey) === "ba-jrn-stations42" || (item.baLayer || item.xlKey) === "ba-jrn-samson" || (item.baLayer || item.xlKey) === "ba-jrn-david-saul") && root.GsaBibleScenesHtml) {
      var harmonyPic = root.GsaBibleScenesHtml((item.baLayer || item.xlKey) + "|" + item.name);
      if (harmonyPic) out.splice(1, 0, harmonyPic);
    }
    var eventLayer = item.baLayer || item.xlKey;
    if (["ba-ev-covenants", "ba-ev-prophecies", "ba-ev-visions", "ba-ev-judgments", "ba-ev-miracles-battles"].indexOf(eventLayer) >= 0 && root.GsaBibleStudyPic) {
      var eventPic = root.GsaBibleStudyPic.eventHtml(eventLayer, item.name, false);
      if (eventPic) out.splice(1, 0, eventPic);
    }
    if (item.name === "Phase 1: Birth in Bethlehem" && root.GsaRev12BirthSkyHtml) out.push(root.GsaRev12BirthSkyHtml());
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

  root.GsaBibleAtlas = {
    kind: KIND,
    layers: LAYER_DEFS,
    fetchJson: fetchJson,
    loadPictures: loadAtlasPictures,
    picture: atlasPicture,
    showCandidatesForPlace: showCandidatesForPlace,
    clearCandidates: clearCandidates,
    openExplorer: function () {
      if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) {
        root.GsaExtraLayers.setActive("ba-book-explorer", true);
      }
    }
  };
})(window);
