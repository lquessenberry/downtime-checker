/* Global Bible History — Release 2: Bible Study Tools & Timelines
 * Scope: globalbiblehistory.app ONLY. ZERO outbound links anywhere.
 * Every pin, event, reign, and tour stop is explicitly dated.
 * Every floating panel has Minimize (-), Full Screen (⛶), Close (×), and title-bar drag (desktop & mobile).
 * Play Timeline layers remain strictly separate — opening any tool never auto-starts the timeline.
 */
(function (root) {
  "use strict";

  var KIND = "bible-tools";
  var REG = root.GSX_REGISTRY || (root.GSX_REGISTRY = { layers: [], newGroups: [] });

  var CAT_ID = "bible-study-tools";
  if (!REG.newGroups.some(function (g) { return g.id === CAT_ID; })) {
    REG.newGroups.push({ id: CAT_ID, label: "Bible Study Tools & Timelines" });
  }

  var LAYER_DEFS = [
    { key: "btl-kings-prophets", name: "Kings & Prophets Synchronism", group: CAT_ID, sub: "Study Tools & Timelines", color: "#22c55e",
      desc: "Side-by-side Israel & Judah kings (1050–586 BC) with dynasties, co-regencies, Did Right/Did Evil ratings, and aligned prophets." },
    { key: "btl-parallel-timeline", name: "Parallel Bible & World History Timeline", group: CAT_ID, sub: "Study Tools & Timelines", color: "#38bdf8",
      desc: "Synchronized 4-track timeline (4004 BC – Present) comparing Biblical Eras, Reigns, Bible Books Written, and World Empires." },
    { key: "btl-genealogy", name: "Genealogy & Lifespan Overlap Bars", group: CAT_ID, sub: "Study Tools & Timelines", color: "#a855f7",
      desc: "Family trees (Matthew vs. Luke, 12 Tribes, House of David, Herodians), BFS Connection Finder across 2,500+ Biblical people, and scaled Genesis 5 & 11 lifespan overlap bars." },
    { key: "btl-distance", name: "Distance & Travel-Time Calculator", group: CAT_ID, sub: "Study Tools & Timelines", color: "#f59e0b",
      desc: "Measure geodesic and ancient road distances between any Biblical places or globe clicks with On Foot, Donkey/Caravan, Mounted, and Ship travel times." },
    { key: "btl-elevation", name: "3D Elevation Cross-Section Profile", group: CAT_ID, sub: "Study Tools & Timelines", color: "#10b981",
      desc: "Interactive terrain cross-section between Biblical landmarks (Jericho → Jerusalem, Med Sea → Dead Sea, Mt. Hermon → Galilee, or custom globe clicks)." },
    { key: "btl-smart-search", name: "Smart Search (Verse, Topic, Modern & 30 km)", group: CAT_ID, sub: "Study Tools & Timelines", color: "#06b6d4",
      desc: "Search 1,335 Biblical places, modern site names (Tell Balata), 8,742 verse mentions, and topics with Nearby Biblical Places within 30 km." },
    { key: "btl-guided-stories", name: "Guided Study & Kids Story Mode", group: CAT_ID, sub: "Study Tools & Timelines", color: "#f43f5e",
      desc: "Step-by-step interactive 3D tours: Kids 'Start at the Beginning' (20 stops), Life of Jesus (12 sessions), Footsteps of Paul, and Where God Dwells." },
    { key: "btl-tabernacle-priesthood", name: "Tabernacle & Priesthood Study Tool", group: CAT_ID, sub: "Study Tools & Timelines", color: "#f59e0b",
      desc: "Walk through the Tabernacle built at Mount Sinai (c. 1445 BC): Outer Court (Gate, Brazen Altar, Laver), Holy Place (Lampstand, Showbread, Incense Altar), and Most Holy Place (Veil, Ark, Mercy Seat, Day of Atonement), with how each points to Christ as Great High Priest (Hebrews 4–10)." },
    { key: "btl-messianic-prophecies", name: "Messianic Prophecies Fulfilled", group: CAT_ID, sub: "Study Tools & Timelines", color: "#a855f7",
      desc: "27 classic Old Testament prophecies of the Messiah side by side with their New Testament fulfillments, grouped by Lineage & Birth, Ministry & Character, Betrayal & Trial, Crucifixion & Burial, and Resurrection & Ascension. Filterable and searchable, with KJV reading buttons." },
    { key: "btl-revelation-ot-roots", name: "Old Testament Roots of Revelation", group: CAT_ID, sub: "Study Tools & Timelines", color: "#f97316",
      desc: "32 Revelation symbols set beside their Old Testament roots, grouped by Sanctuary & Worship, Creation & Eden, Exodus & Plagues, Prophets & Kingdoms, and New Jerusalem: lampstands, living creatures, the slain Lamb, hidden manna, the tree of life, the plagues, Daniel's beasts, Babylon, and the river of life. Scripture-to-Scripture study with category filters, search and KJV reading buttons." },
    { key: "btl-seven-churches-compare", name: "Seven Churches Side-by-Side Study Table", group: CAT_ID, sub: "Study Tools & Timelines", color: "#eab308",
      desc: "Revelation 2–3 side by side: Ephesus, Smyrna, Pergamum, Thyatira, Sardis, Philadelphia and Laodicea compared by city and first-century setting, Christ's title, commendation, warning or reproof, call to action, and promise to overcomers. Focus on one church for class, with search and KJV reading buttons." },
    { key: "btl-image-gallery", name: "Bible Image Gallery", group: CAT_ID, sub: "Study Tools & Timelines", color: "#ec4899",
      desc: "Browse and search every Bible painting on the site by era or topic. Open a full-screen slideshow with auto-play, or show a painting's pin on the map." },
    { key: "btl-presentation-mode", name: "Presentation Mode + Laser Pointer", group: CAT_ID, sub: "Study Tools & Timelines", color: "#ef4444",
      desc: "Hide the menus for a clean TV or projector view. Use a red laser pointer or a spotlight to teach; press Escape to exit." },
    { key: "btl-jesus-genealogy", name: "Genealogy of Jesus: Matthew vs. Luke", group: CAT_ID, sub: "Study Tools & Timelines", color: "#a855f7",
      desc: "Side-by-side family tree and comparison table of Matthew 1 and Luke 3, from Adam and Abraham through David to Jesus, with the women Matthew names and an explanation of the two lines." },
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
  var toolEntities = {};
  var globeClickMode = null; // { toolKey, onPick(lat, lon) }
  var globeClickHandler = null;
  var topZ = 1220;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtYear(y) {
    y = Math.round(Number(y) || 0);
    if (y < 0) return Math.abs(y) + " BC";
    if (y === 0) return "1 BC";
    return "AD " + y;
  }

  function fetchJson(url) {
    if (jsonCache[url]) return jsonCache[url];
    jsonCache[url] = fetch(url).then(function (r) {
      if (!r.ok) throw new Error("Failed to load " + url + " (" + r.status + ")");
      return r.json();
    });
    return jsonCache[url];
  }

  function clearToolEntities(key) {
    var list = toolEntities[key];
    if (list && viewerRef && viewerRef.entities) {
      list.forEach(function (e) {
        try { viewerRef.entities.remove(e); } catch (_) {}
      });
    }
    toolEntities[key] = [];
  }

  function addToolEntity(key, spec) {
    if (!viewerRef || !viewerRef.entities) return null;
    if (!toolEntities[key]) toolEntities[key] = [];
    var ent = viewerRef.entities.add(spec);
    toolEntities[key].push(ent);
    return ent;
  }

  function flyTo(lat, lon, height) {
    if (!viewerRef || !root.Cesium) return;
    try {
      viewerRef.camera.flyTo({
        destination: root.Cesium.Cartesian3.fromDegrees(lon, lat, height || 180000),
        duration: 1.1
      });
    } catch (_) {}
  }

  function flyToBounds(points, minHeight) {
    if (!viewerRef || !root.Cesium || !points || !points.length) return;
    if (points.length === 1) {
      flyTo(points[0].lat, points[0].lon, minHeight || 200000);
      return;
    }
    var minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;
    points.forEach(function (p) {
      if (p.lat < minLat) minLat = p.lat;
      if (p.lat > maxLat) maxLat = p.lat;
      if (p.lon < minLon) minLon = p.lon;
      if (p.lon > maxLon) maxLon = p.lon;
    });
    var cLat = (minLat + maxLat) / 2;
    var cLon = (minLon + maxLon) / 2;
    var span = Math.max(maxLat - minLat, maxLon - minLon);
    var h = Math.max(minHeight || 160000, span * 165000);
    flyTo(cLat, cLon, Math.min(h, 5500000));
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    var R = 6371.0088;
    var toRad = Math.PI / 180;
    var dLat = (lat2 - lat1) * toRad;
    var dLon = (lon2 - lon1) * toRad;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function ensureGlobeClickHandler() {
    if (globeClickHandler || !viewerRef || !root.Cesium) return;
    var Cesium = root.Cesium;
    globeClickHandler = new Cesium.ScreenSpaceEventHandler(viewerRef.scene.canvas);
    globeClickHandler.setInputAction(function (movement) {
      if (!globeClickMode) return;
      var cart = viewerRef.camera.pickEllipsoid(movement.position, viewerRef.scene.globe.ellipsoid);
      if (!cart) return;
      var c = Cesium.Cartographic.fromCartesian(cart);
      var lat = Cesium.Math.toDegrees(c.latitude);
      var lon = Cesium.Math.toDegrees(c.longitude);
      globeClickMode.onPick(lat, lon);
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
  }

  function setGlobePickMode(toolKey, onPick) {
    ensureGlobeClickHandler();
    if (!toolKey || !onPick) {
      globeClickMode = null;
      if (viewerRef && viewerRef.canvas) viewerRef.canvas.style.cursor = "";
      return;
    }
    globeClickMode = { toolKey: toolKey, onPick: onPick };
    if (viewerRef && viewerRef.canvas) viewerRef.canvas.style.cursor = "crosshair";
  }

  /* =========================================================================
   * Shared Draggable, Minimizable, Full-Screenable, Closable Panel Factory
   * ========================================================================= */
  function makeDraggable(panel, handle) {
    var dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    function start(ev) {
      if (ev.target && ev.target.closest && ev.target.closest("button, input, select")) return;
      if (panel.classList.contains("is-full")) return;
      var pt = ev.touches ? ev.touches[0] : ev;
      dragging = true;
      panel.style.zIndex = String(++topZ);
      var rect = panel.getBoundingClientRect();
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
    el.id = "btl-panel-" + key;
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
      if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) {
        root.GsaExtraLayers.setActive(key, false);
      } else {
        hidePanel(key);
      }
    });

    var p = { root: el, head: head, body: body, state: st };
    panels[key] = p;
    return p;
  }

  function hidePanel(key) {
    if (panels[key]) panels[key].root.classList.add("is-hidden");
    clearToolEntities(key);
    if (globeClickMode && globeClickMode.toolKey === key) setGlobePickMode(null, null);
  }

  /* =========================================================================
   * TOOL 1: Kings & Prophets Side-by-Side Synchronism (1050–586 BC)
   * ========================================================================= */
  var kpTimer = null;
  function studyPic(key, compact) {
    return root.GsaBibleStudyPic ? root.GsaBibleStudyPic.html(key, compact !== false) : "";
  }
  function studyPlacePic(name, lat, lon) {
    return root.GsaBibleStudyPic ? root.GsaBibleStudyPic.placeHtml(name, lat, lon, true) : "";
  }
  function searchPic(rec) {
    if (!root.GsaBibleStudyPic) return "";
    if (rec.picLayer) {
      var h = root.GsaBibleStudyPic.eventHtml(rec.picLayer, rec.name, true);
      if (h) return h;
    }
    return studyPlacePic(rec.kind === "Place" ? rec.name : "", rec.lat, rec.lon);
  }

  function openKingsProphets() {
    var key = "btl-kings-prophets";
    var p = createPanel(key, "Kings & Prophets Synchronism (1050–586 BC)", { wide: true });
    if (p.inited) return Promise.resolve();
    p.body.innerHTML = '<div class="btl-meta">Loading Kings &amp; Prophets synchronism...</div>';

    return fetchJson("/bible-tools/data/kings-prophets.json").then(function (data) {
      p.inited = true;
      var curYear = -860; // Elijah & Ahab / Jehoshaphat highlight on open

      p.body.innerHTML =
        '<div class="btl-kp-bar">' +
          '<button type="button" class="btl-btn is-green btl-kp-play">Play</button>' +
          '<input type="range" class="btl-kp-slider" min="-1050" max="-586" step="1" value="' + curYear + '" aria-label="Select Year BC" />' +
          '<span class="btl-kp-year">' + fmtYear(curYear) + '</span>' +
        '</div>' +
        '<div class="btl-card btl-kp-active-box"></div>' +
        '<div class="btl-kp-grid">' +
          '<div><div class="btl-kp-col-title">Northern Kingdom: Israel (19 Kings · 931–722 BC)</div><div class="btl-kp-list btl-kp-israel"></div></div>' +
          '<div><div class="btl-kp-col-title">Southern Kingdom: Judah (20 Rulers · 931–586 BC)</div><div class="btl-kp-list btl-kp-judah"></div></div>' +
        '</div>' +
        '<div class="btl-credit">' + esc(data.credit) + '</div>';

      var playBtn = p.body.querySelector(".btl-kp-play");
      var slider = p.body.querySelector(".btl-kp-slider");
      var yearEl = p.body.querySelector(".btl-kp-year");
      var activeBox = p.body.querySelector(".btl-kp-active-box");
      var isrEl = p.body.querySelector(".btl-kp-israel");
      var judEl = p.body.querySelector(".btl-kp-judah");

      function ratingClass(r) {
        if (r === "Did Right") return "btl-badge-right";
        if (r === "Did Evil") return "btl-badge-evil";
        return "btl-badge-mixed";
      }

      function highlightCapitals(caps, shouldFly) {
        clearToolEntities(key);
        if (!viewerRef || !root.Cesium) return;
        var Cesium = root.Cesium;
        var pts = [];
        Object.keys(caps).forEach(function (cname) {
          var ll = data.capitals[cname];
          if (!ll) return;
          pts.push({ lat: ll[0], lon: ll[1] });
          addToolEntity(key, {
            position: Cesium.Cartesian3.fromDegrees(ll[1], ll[0]),
            point: {
              pixelSize: 13,
              color: Cesium.Color.fromCssColorString(caps[cname].color || "#22c55e"),
              outlineColor: Cesium.Color.WHITE,
              outlineWidth: 2
            },
            label: {
              text: cname + " (" + caps[cname].label + ")",
              font: "bold 12px sans-serif",
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 3,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              pixelOffset: new Cesium.Cartesian2(0, -16)
            }
          });
        });
        if (shouldFly && pts.length) flyToBounds(pts, 280000);
      }

      function renderYear(y, shouldFly) {
        curYear = y;
        slider.value = String(y);
        yearEl.textContent = fmtYear(y);

        var actUnited = data.united.filter(function (k) { return y >= k.ys && y <= k.ye; });
        var actIsr = data.israel.filter(function (k) { return y >= k.ys && y <= k.ye; });
        var actJud = data.judah.filter(function (k) { return y >= k.ys && y <= k.ye; });
        var actPro = data.prophets.filter(function (pr) { return y >= pr.ys && y <= pr.ye; });

        var caps = {};
        var html = '<div style="font-size:12px;font-weight:700;color:#f8fafc;margin-bottom:5px;">Active at ' + esc(fmtYear(y)) + '</div>';
        if (actUnited.length) {
          actUnited.forEach(function (k) {
            caps[k.capital] = { color: "#f59e0b", label: k.name + " · " + k.dateLabel };
            html += '<div class="btl-meta"><strong>United Monarchy:</strong> ' + esc(k.name) + ' (' + esc(k.dateLabel) + ') <span class="btl-badge ' + ratingClass(k.rating) + '">' + esc(k.rating) + '</span> · ' + esc(k.dynasty) + '</div>';
          });
        } else {
          html += '<div class="btl-meta"><strong>Israel:</strong> ' + (actIsr.length ? actIsr.map(function (k) {
            caps[k.capital] = { color: "#ef4444", label: k.name + " · " + k.dateLabel };
            return esc(k.name) + ' (' + esc(k.dateLabel) + ') <span class="btl-badge ' + ratingClass(k.rating) + '">' + esc(k.rating) + '</span>';
          }).join(" / ") : (y > -722 ? "Exiled to Assyria (722 BC)" : "—")) + '</div>';
          html += '<div class="btl-meta" style="margin-top:3px;"><strong>Judah:</strong> ' + (actJud.length ? actJud.map(function (k) {
            caps[k.capital] = { color: "#38bdf8", label: k.name + " · " + k.dateLabel };
            return esc(k.name) + ' (' + esc(k.dateLabel) + ') <span class="btl-badge ' + ratingClass(k.rating) + '">' + esc(k.rating) + '</span>';
          }).join(" / ") : "—") + '</div>';
        }
        if (actPro.length) {
          html += '<div class="btl-kp-prophets" style="margin-top:6px;">' + actPro.map(function (pr) {
            if (!caps[pr.capital]) caps[pr.capital] = { color: "#a855f7", label: "Prophet " + pr.name + " · " + pr.dateLabel };
            return '<span class="btl-badge btl-badge-prophet" title="' + esc(pr.note + " (" + pr.ref + ")") + '">Prophet ' + esc(pr.name) + ' (' + esc(pr.dateLabel) + ')</span>';
          }).join("") + '</div>';
        }
        var activePictures = actUnited.concat(actIsr, actJud, actPro);
        var seenPictures = {};
        html += '<div style="display:flex;flex-wrap:wrap;gap:6px;">' + activePictures.map(function (k) {
          if (seenPictures[k.name]) return "";
          seenPictures[k.name] = true;
          return '<div style="flex:1 1 120px;min-width:0;"><strong>' + esc(k.name) + '</strong>' + studyPic("btl-kings-prophets|" + k.name) + '</div>';
        }).join("") + '</div>';
        activeBox.innerHTML = html;

        function renderCol(list, el, accent) {
          el.innerHTML = list.map(function (k) {
            var active = y >= k.ys && y <= k.ye;
            return '<button type="button" class="btl-card btl-card-btn' + (active ? " is-highlight" : "") + '" data-ys="' + k.ys + '" data-cap="' + esc(k.capital) + '">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:5px;">' +
                '<strong style="font-size:12.5px;color:' + (active ? "#86efac" : "#f8fafc") + ';">' + esc(k.name) + '</strong>' +
                '<span class="btl-badge ' + ratingClass(k.rating) + '">' + esc(k.rating) + '</span>' +
              '</div>' +
              '<div class="btl-meta">' + esc(k.dateLabel) + ' · ' + esc(k.dynasty) + ' · Capital: ' + esc(k.capital) + '</div>' +
              (k.coreg ? '<div class="btl-meta" style="color:#fcd34d;">Co-regency / Rival: ' + esc(k.coreg) + '</div>' : '') +
              studyPic("btl-kings-prophets|" + k.name) +
              '<div class="btl-note">' + esc(k.note) + '</div>' +
              '<div class="btl-ref">' + esc(k.ref) + '</div>' +
            '</button>';
          }).join("");
          el.querySelectorAll("button").forEach(function (btn) {
            btn.addEventListener("click", function () {
              var ny = parseInt(btn.getAttribute("data-ys"), 10);
              var cap = btn.getAttribute("data-cap");
              renderYear(ny, false);
              var ll = data.capitals[cap];
              if (ll) flyTo(ll[0], ll[1], 160000);
            });
          });
        }

        renderCol(data.united.concat(data.israel), isrEl, "#ef4444");
        renderCol(data.judah, judEl, "#38bdf8");
        highlightCapitals(caps, shouldFly);
      }

      slider.addEventListener("input", function () {
        renderYear(parseInt(slider.value, 10), false);
      });

      playBtn.addEventListener("click", function () {
        if (kpTimer) {
          clearInterval(kpTimer);
          kpTimer = null;
          playBtn.textContent = "Play";
          return;
        }
        playBtn.textContent = "Pause";
        kpTimer = setInterval(function () {
          var next = curYear + 5;
          if (next > -586) next = -1050;
          renderYear(next, false);
        }, 650);
      });

      renderYear(curYear, true);
    });
  }

  /* =========================================================================
   * TOOL 2: Parallel Bible + World History Multi-Track Timeline (4004 BC – Present)
   * ========================================================================= */
  function openParallelTimeline() {
    var key = "btl-parallel-timeline";
    var p = createPanel(key, "Parallel Bible & World History Timeline (4004 BC – Present)", { wide: true });
    if (p.inited) return Promise.resolve();
    p.body.innerHTML = '<div class="btl-meta">Loading multi-track timeline...</div>';

    return fetchJson("/bible-tools/data/parallel-timeline.json").then(function (data) {
      p.inited = true;
      var zoom = 2;
      var badgeFilter = "all";

      p.body.innerHTML =
        '<div class="btl-row" style="justify-content:space-between;">' +
          '<div class="btl-row">' +
            '<button type="button" class="btl-tab is-active" data-bf="all">All Dates</button>' +
            '<button type="button" class="btl-tab" data-bf="Timeline Chronology">Timeline Chronology</button>' +
            '<button type="button" class="btl-tab" data-bf="Historical Estimate">Historical Estimate</button>' +
            '<button type="button" class="btl-tab" data-bf="Debated">Debated</button>' +
          '</div>' +
          '<div class="btl-row">' +
            '<button type="button" class="btl-btn is-muted btl-pt-z" data-z="1">1×</button>' +
            '<button type="button" class="btl-btn is-active btl-pt-z" data-z="2">2×</button>' +
            '<button type="button" class="btl-btn is-muted btl-pt-z" data-z="4">4×</button>' +
            '<button type="button" class="btl-btn btl-pt-jump" data-jump="start" title="Scroll to Creation">Creation</button>' +
            '<button type="button" class="btl-btn btl-pt-jump" data-jump="post100" title="Scroll to the AD 100 – Present Church History bands">AD 100 – Present</button>' +
          '</div>' +
        '</div>' +
        '<div class="btl-pt-band-legend" aria-label="Church History era bands, AD 100 to Present">' + (Array.isArray(data.churchBands) ? data.churchBands : []).map(function (b) {
          return '<span><i style="background:' + b.color + '"></i>' + esc(b.label) + studyPic("btl-parallel-church|" + b.label) + '</span>';
        }).join("") + '</div>' +
        '<div class="btl-pt-wrap"></div>' +
        '<div class="btl-card btl-pt-detail"><div class="btl-meta">Click any timeline bar to fly the 3D globe to its region and view dated details.</div></div>' +
        '<div class="btl-credit">' + esc(data.credit) + '</div>';

      var wrap = p.body.querySelector(".btl-pt-wrap");
      var detail = p.body.querySelector(".btl-pt-detail");

      function badgeCls(b) {
        if (b === "Timeline Chronology") return "btl-badge-chron";
        if (b === "Debated") return "btl-badge-debated";
        return "btl-badge-est";
      }

      var trackMeta = [
        { id: "eras", label: "Biblical Eras & Key Events", color: "#2563eb" },
        { id: "reigns", label: "Reigns, Judges & Rulers", color: "#16a34a" },
        { id: "books", label: "Bible Books Written", color: "#9333ea" },
        { id: "world", label: "World Empires & History", color: "#d97706" }
      ];

      function selectItem(it, col) {
        detail.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<strong style="font-size:13px;color:#f8fafc;">' + esc(it.name) + '</strong>' +
            '<span class="btl-badge ' + badgeCls(it.badge) + '">' + esc(it.badge) + '</span>' +
          '</div>' +
          '<div class="btl-meta">' + esc(it.dl) + ' · ' + esc(it.region) + '</div>' +
          studyPic("btl-parallel-timeline|" + it.name, false) +
          '<div class="btl-note">' + esc(it.summary) + '</div>' +
          (it.ref ? '<div class="btl-ref">Scripture: ' + esc(it.ref) + '</div>' : '') +
          (it.name === "Birth of Jesus in Bethlehem" && root.GsaRev12BirthSkyHtml ? root.GsaRev12BirthSkyHtml() : "");

        clearToolEntities(key);
        if (viewerRef && root.Cesium && typeof it.lat === "number") {
          var Cesium = root.Cesium;
          addToolEntity(key, {
            position: Cesium.Cartesian3.fromDegrees(it.lon, it.lat),
            point: { pixelSize: 13, color: Cesium.Color.fromCssColorString(col), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
            label: {
              text: it.name + " (" + it.dl + ")",
              font: "bold 12px sans-serif",
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 3,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              pixelOffset: new Cesium.Cartesian2(0, -16)
            }
          });
          flyTo(it.lat, it.lon, 1100000);
        }
      }

      function render() {
        var minY = data.minYear, maxY = data.maxYear;
        var span = maxY - minY;
        var widthPx = Math.round(920 * zoom);
        function xOf(y) { return Math.max(0, Math.min(widthPx - 6, ((y - minY) / span) * widthPx)); }

        var ticks = [-4000, -3500, -3000, -2500, -2000, -1500, -1000, -500, 0, 100, 500, 1000, 1500, 1900, 2026];
        var html = '<div style="width:' + widthPx + 'px;">';
        html += '<div class="btl-pt-axis">' + ticks.map(function (t) {
          return '<span class="btl-pt-tick" style="left:' + xOf(t) + 'px;">' + esc(t === 0 ? "1 BC/AD" : (t >= 2026 ? "Present" : fmtYear(t))) + '</span>';
        }).join("") + '</div>';

        // GS-283: four dated Church History era bands from AD 100 to Present.
        var bands = Array.isArray(data.churchBands) ? data.churchBands : [];
        if (bands.length) {
          html += '<div class="btl-pt-bands" aria-label="Church History era bands, AD 100 to Present">' + bands.map(function (b) {
            var l = xOf(b.ys), r = xOf(b.ye);
            var shortLabel = String(b.label).split(" · ")[0];
            return '<span class="btl-pt-band" data-band-start="' + b.ys + '" style="left:' + l + 'px;width:' + Math.max(4, r - l) + 'px;background:' + b.color + ';" title="' + esc(b.label) + '">' + esc(shortLabel) + '</span>';
          }).join("") + '</div>';
        }

        var clickMap = [];
        trackMeta.forEach(function (tm) {
          var items = (data.tracks[tm.id] || []).filter(function (it) {
            return badgeFilter === "all" || it.badge === badgeFilter;
          });
          // Simple greedy row packing so bars don't overlap visually
          var rowEnds = [];
          var placed = items.map(function (it) {
            var left = xOf(it.ys);
            var w = Math.max(92, xOf(it.ye) - left);
            var row = 0;
            while (rowEnds[row] && rowEnds[row] > left - 4) row++;
            rowEnds[row] = left + w;
            return { it: it, left: left, w: w, row: row };
          });
          var laneH = Math.max(30, rowEnds.length * 28 + 4);
          html += '<div class="btl-pt-track"><div class="btl-pt-track-label">' + esc(tm.label) + ' (' + items.length + ')</div>';
          html += '<div class="btl-pt-lane" style="height:' + laneH + 'px;">';
          placed.forEach(function (pl) {
            var idx = clickMap.length;
            clickMap.push({ it: pl.it, col: tm.color });
            html += '<button type="button" class="btl-pt-bar" data-idx="' + idx + '" style="left:' + pl.left + 'px;top:' + (pl.row * 28 + 2) + 'px;width:' + pl.w + 'px;background:' + tm.color + ';" title="' + esc(pl.it.name + " · " + pl.it.dl + " · " + pl.it.badge) + '">' + esc(pl.it.name) + ' (' + esc(pl.it.dl) + ')</button>';
          });
          html += '</div></div>';
        });
        html += '</div>';
        wrap.innerHTML = html;

        wrap.querySelectorAll(".btl-pt-bar").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var rec = clickMap[parseInt(btn.getAttribute("data-idx"), 10)];
            if (rec) selectItem(rec.it, rec.col);
          });
        });
      }

      p.body.querySelectorAll("[data-bf]").forEach(function (b) {
        b.addEventListener("click", function () {
          badgeFilter = b.getAttribute("data-bf");
          p.body.querySelectorAll("[data-bf]").forEach(function (x) { x.classList.toggle("is-active", x === b); });
          render();
        });
      });
      p.body.querySelectorAll(".btl-pt-jump").forEach(function (b) {
        b.addEventListener("click", function () {
          if (b.getAttribute("data-jump") === "post100") {
            var inner = wrap.firstElementChild;
            var innerW = inner ? inner.offsetWidth : wrap.scrollWidth;
            var frac = (100 - data.minYear) / (data.maxYear - data.minYear);
            wrap.scrollLeft = Math.max(0, Math.round(frac * innerW) - 12);
          } else {
            wrap.scrollLeft = 0;
          }
        });
      });
      p.body.querySelectorAll(".btl-pt-z").forEach(function (b) {
        b.addEventListener("click", function () {
          zoom = parseInt(b.getAttribute("data-z"), 10) || 2;
          p.body.querySelectorAll(".btl-pt-z").forEach(function (x) {
            x.classList.toggle("is-active", x === b);
            x.classList.toggle("is-muted", x !== b);
          });
          render();
        });
      });

      render();
      // Scroll to ~1500 BC–AD 100 where density is richest
      wrap.scrollLeft = Math.round(wrap.scrollWidth * 0.45);
    });
  }

  /* =========================================================================
   * TOOL 3: Genealogy & Lifespan Overlap Bars
   * ========================================================================= */
  function openGenealogy() {
    var key = "btl-genealogy";
    var p = createPanel(key, "Genealogy & Lifespan Overlap Bars", { wide: true });
    if (p.inited) return Promise.resolve();
    p.body.innerHTML = '<div class="btl-meta">Loading 2,500+ Biblical people &amp; lifespans...</div>';

    return fetchJson("/bible-tools/data/genealogy.json").then(function (data) {
      p.inited = true;
      var activeTab = "trees";
      var activeLineage = data.lineages[0].id;

      // Build name index for fast lookup
      var people = data.people; // [id, dispName, altNames, sex, desc]
      var edges = data.edges;   // [[toIdx, relType, ref], ...]
      var byId = {};
      people.forEach(function (pr, i) { byId[pr[0]] = i; });

      function findPersonIdx(query) {
        var q = String(query || "").trim().toLowerCase();
        if (!q) return -1;
        if (byId[query] !== undefined) return byId[query];
        for (var i = 0; i < people.length; i++) {
          if (people[i][1].toLowerCase() === q) return i;
        }
        for (var j = 0; j < people.length; j++) {
          var alts = people[j][2] || [];
          for (var k = 0; k < alts.length; k++) {
            if (alts[k].toLowerCase() === q) return j;
          }
        }
        for (var m = 0; m < people.length; m++) {
          if (people[m][1].toLowerCase().indexOf(q) === 0) return m;
        }
        for (var n = 0; n < people.length; n++) {
          if (people[n][1].toLowerCase().indexOf(q) !== -1) return n;
        }
        return -1;
      }

      function bfsPath(srcIdx, dstIdx) {
        if (srcIdx < 0 || dstIdx < 0) return null;
        if (srcIdx === dstIdx) return [{ idx: srcIdx, rel: null, ref: "" }];
        var q = [srcIdx];
        var prev = {};
        prev[srcIdx] = null;
        var head = 0;
        while (head < q.length) {
          var cur = q[head++];
          var elist = edges[cur] || [];
          for (var i = 0; i < elist.length; i++) {
            var nxt = elist[i][0];
            if (prev[nxt] !== undefined) continue;
            prev[nxt] = { from: cur, rel: elist[i][1], ref: elist[i][2] };
            if (nxt === dstIdx) {
              var chain = [];
              var node = dstIdx;
              while (node !== null) {
                var info = prev[node];
                chain.push({ idx: node, rel: info ? info.rel : null, ref: info ? info.ref : "" });
                node = info ? info.from : null;
              }
              return chain.reverse();
            }
            q.push(nxt);
          }
        }
        return null;
      }

      var topNames = ["Adam", "Eve", "Noah", "Shem", "Abraham", "Sarah", "Isaac", "Jacob (Israel)", "Joseph (Son of Jacob)", "Judah", "Moses", "Aaron", "Ruth", "Boaz", "King Saul", "King David", "King Solomon", "Hezekiah", "Josiah", "Esther", "Mary (Mother of Jesus)", "Joseph (Husband of Mary)", "John the Baptist", "Jesus of Nazareth", "Peter", "Paul", "Herod the Great"];
      var datalistHtml = '<datalist id="btl-gen-names">' + topNames.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("") + '</datalist>';

      p.body.innerHTML =
        datalistHtml +
        '<div class="btl-tabs">' +
          '<button type="button" class="btl-tab is-active" data-gtab="trees">Family Trees &amp; Connection Finder</button>' +
          '<button type="button" class="btl-tab" data-gtab="lifespans">Scaled Lifespan Overlap Bars (Gen 5 &amp; 11)</button>' +
        '</div>' +
        '<div class="btl-gen-pane-trees"></div>' +
        '<div class="btl-gen-pane-life" style="display:none;"></div>' +
        '<div class="btl-credit">' + esc(data.credit) + '</div>';

      var treesPane = p.body.querySelector(".btl-gen-pane-trees");
      var lifePane = p.body.querySelector(".btl-gen-pane-life");

      function renderTrees() {
        var lin = data.lineages.find(function (l) { return l.id === activeLineage; }) || data.lineages[0];
        treesPane.innerHTML =
          '<div class="btl-card" style="margin-bottom:8px;">' +
            '<div style="font-size:12px;font-weight:700;color:#86efac;margin-bottom:5px;">Find Shortest Biblical Connection (BFS across ' + people.length.toLocaleString() + ' people)</div>' +
            '<div class="btl-row">' +
              '<input type="text" class="btl-input btl-gen-from" list="btl-gen-names" value="Ruth" placeholder="From person (e.g. Adam, Ruth)..." aria-label="From person" />' +
              '<span style="color:#94a3b8;font-weight:700;">&rarr;</span>' +
              '<input type="text" class="btl-input btl-gen-to" list="btl-gen-names" value="Jesus of Nazareth" placeholder="To person (e.g. David, Jesus)..." aria-label="To person" />' +
              '<button type="button" class="btl-btn is-green btl-gen-go">Find Path</button>' +
            '</div>' +
            '<div class="btl-row" style="margin-top:6px;">' +
              '<button type="button" class="btl-btn is-muted btl-gen-pre" data-a="Adam" data-b="Jesus of Nazareth">Adam &rarr; Jesus</button>' +
              '<button type="button" class="btl-btn is-muted btl-gen-pre" data-a="Ruth" data-b="King David">Ruth &rarr; David</button>' +
              '<button type="button" class="btl-btn is-muted btl-gen-pre" data-a="Abraham" data-b="Paul">Abraham &rarr; Paul</button>' +
              '<button type="button" class="btl-btn is-muted btl-gen-pre" data-a="Moses" data-b="Aaron">Moses &rarr; Aaron</button>' +
            '</div>' +
            '<div class="btl-gen-result" style="margin-top:7px;"></div>' +
          '</div>' +
          '<div class="btl-row" style="margin-bottom:6px;">' +
            '<select class="btl-select btl-gen-lin-sel" aria-label="Select Key Lineage">' +
              data.lineages.map(function (l) {
                return '<option value="' + esc(l.id) + '"' + (l.id === lin.id ? " selected" : "") + '>' + esc(l.title) + ' (' + esc(l.dateLabel) + ')</option>';
              }).join("") +
            '</select>' +
          '</div>' +
          '<div class="btl-card">' +
            '<div style="font-size:12.5px;font-weight:700;color:#f8fafc;">' + esc(lin.title) + ' <span class="btl-badge btl-badge-chron">' + esc(lin.dateLabel) + '</span></div>' +
            studyPic("btl-genealogy|" + lin.title, false) +
            '<div class="btl-note">' + esc(lin.summary) + '</div>' +
            '<div class="btl-ref">' + esc(lin.ref) + '</div>' +
            lin.branches.map(function (br) {
              return '<div style="margin-top:8px;">' +
                '<div style="font-size:11px;font-weight:700;color:#93c5fd;text-transform:uppercase;margin-bottom:4px;">' + esc(br.label) + '</div>' +
                '<div style="display:flex;flex-wrap:wrap;gap:5px;">' +
                  br.nodes.map(function (nd) {
                    return '<div class="btl-gen-node" title="' + esc(nd.note) + '">' + esc(nd.name) + '<div style="font-size:10px;font-weight:500;color:#94a3b8;">' + esc(nd.date) + '</div></div>';
                  }).join("") +
                '</div>' +
              '</div>';
            }).join("") +
          '</div>';

        var fromInp = treesPane.querySelector(".btl-gen-from");
        var toInp = treesPane.querySelector(".btl-gen-to");
        var resEl = treesPane.querySelector(".btl-gen-result");

        function runFind() {
          var i1 = findPersonIdx(fromInp.value);
          var i2 = findPersonIdx(toInp.value);
          if (i1 < 0 || i2 < 0) {
            resEl.innerHTML = '<div class="btl-meta" style="color:#fca5a5;">Could not find ' + esc(i1 < 0 ? fromInp.value : toInp.value) + '. Try Adam, Abraham, Ruth, King David, Mary (Mother of Jesus), Jesus of Nazareth, or Paul.</div>';
            return;
          }
          var chain = bfsPath(i1, i2);
          if (!chain) {
            resEl.innerHTML = '<div class="btl-meta" style="color:#fcd34d;">No direct family/scriptural edge chain found between ' + esc(people[i1][1]) + ' and ' + esc(people[i2][1]) + '.</div>';
            return;
          }
          var html = '<div class="btl-meta" style="margin-bottom:4px;color:#86efac;">Shortest path: <strong>' + (chain.length - 1) + ' step' + (chain.length - 1 === 1 ? "" : "s") + '</strong></div><div class="btl-gen-chain">';
          chain.forEach(function (step, idx) {
            if (idx > 0) {
              html += '<span class="btl-gen-edge">&rarr; ' + esc(step.rel) + (step.ref ? ' (' + esc(step.ref) + ')' : '') + ' &rarr;</span>';
            }
            html += '<span class="btl-gen-node">' + esc(people[step.idx][1]) + (root.GsaBibleStudyPic ? root.GsaBibleStudyPic.personHtml(step.idx) : "") + '</span>';
          });
          html += '</div>';
          resEl.innerHTML = html;
        }

        treesPane.querySelector(".btl-gen-go").addEventListener("click", runFind);
        treesPane.querySelectorAll(".btl-gen-pre").forEach(function (b) {
          b.addEventListener("click", function () {
            fromInp.value = b.getAttribute("data-a");
            toInp.value = b.getAttribute("data-b");
            runFind();
          });
        });
        treesPane.querySelector(".btl-gen-lin-sel").addEventListener("change", function (ev) {
          activeLineage = ev.target.value;
          renderTrees();
        });
        runFind();
      }

      function renderLifespans() {
        var maxAM = 2300;
        var floodPct = ((data.floodAM / maxAM) * 100).toFixed(2);
        var html =
          '<div class="btl-meta" style="margin-bottom:5px;">Scaled Genesis 5 &amp; 11 Patriarchs (Anno Mundi 0–2255 · c. 4004–1749 BC). Blue line = <strong>The Flood (AM ' + data.floodAM + ' / c. ' + data.floodBC + ' BC)</strong>. Click any bar to see who overlapped.</div>' +
          '<div class="btl-life-wrap">';
        data.lifespans.forEach(function (lf, idx) {
          var leftPct = ((lf.birthAM / maxAM) * 100).toFixed(2);
          var widthPct = Math.max(1.5, ((lf.lifespan / maxAM) * 100)).toFixed(2);
          var barCol = lf.birthAM < data.floodAM && lf.deathAM > data.floodAM ? "#38bdf8" : (lf.birthAM < data.floodAM ? "#22c55e" : "#f59e0b");
          html +=
            '<div class="btl-life-row" data-lidx="' + idx + '" title="' + esc(lf.name + ": " + lf.lifespan + " yrs · " + lf.dateLabel) + '">' +
              '<span style="font-weight:700;color:#f8fafc;">' + esc(lf.name) + '</span>' +
              '<div class="btl-life-track">' +
                '<div class="btl-life-bar" style="left:' + leftPct + '%;width:' + widthPct + '%;background:' + barCol + ';"></div>' +
                '<div class="btl-life-flood" style="left:' + floodPct + '%;"></div>' +
              '</div>' +
              '<span style="text-align:right;color:#94a3b8;">' + lf.lifespan + 'y</span>' +
            '</div>';
        });
        html += '</div><div class="btl-card btl-life-detail" style="margin-top:7px;"></div>';
        lifePane.innerHTML = html;

        var det = lifePane.querySelector(".btl-life-detail");
        function showOverlap(idx) {
          var lf = data.lifespans[idx];
          var ov = data.lifespans.filter(function (o) {
            return o.name !== lf.name && o.birthAM <= lf.deathAM && o.deathAM >= lf.birthAM;
          }).map(function (o) {
            var yrs = Math.min(lf.deathAM, o.deathAM) - Math.max(lf.birthAM, o.birthAM);
            return o.name + " (" + yrs + " yrs)";
          });
          det.innerHTML =
            '<div style="font-size:12.5px;font-weight:700;color:#f8fafc;">' + esc(lf.name) + ' — ' + lf.lifespan + ' years <span class="btl-badge btl-badge-chron">' + esc(lf.dateLabel) + '</span></div>' +
            studyPic("btl-genealogy-lifespans|" + lf.name, false) +
            '<div class="btl-note">' + esc(lf.note) + ' (' + esc(lf.ref) + ')</div>' +
            '<div class="btl-meta" style="margin-top:4px;"><strong>Lived at the same time as (' + ov.length + '):</strong> ' + esc(ov.join(", ")) + '</div>';
        }
        lifePane.querySelectorAll(".btl-life-row").forEach(function (row) {
          row.addEventListener("click", function () {
            showOverlap(parseInt(row.getAttribute("data-lidx"), 10));
          });
        });
        showOverlap(9); // Highlight Noah by default
      }

      p.body.querySelectorAll("[data-gtab]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeTab = btn.getAttribute("data-gtab");
          p.body.querySelectorAll("[data-gtab]").forEach(function (x) { x.classList.toggle("is-active", x === btn); });
          treesPane.style.display = activeTab === "trees" ? "" : "none";
          lifePane.style.display = activeTab === "lifespans" ? "" : "none";
        });
      });

      renderTrees();
      renderLifespans();
    });
  }

  /* =========================================================================
   * TOOL 4: Distance & Travel-Time Calculator
   * ========================================================================= */
  function openDistanceCalc() {
    var key = "btl-distance";
    var p = createPanel(key, "Distance & Travel-Time Calculator");
    if (p.inited) return Promise.resolve();
    p.body.innerHTML = '<div class="btl-meta">Loading 1,335 Biblical places...</div>';

    return fetchJson("/bible-atlas/data/gazetteer.json").then(function (gaz) {
      p.inited = true;
      var places = gaz.places || [];
      var waypoints = [
        { name: "Nazareth", lat: 32.702, lon: 35.298, dl: "c. 6 BC – AD 30" },
        { name: "Bethlehem", lat: 31.7054, lon: 35.2024, dl: "c. 1130 BC – AD 5" }
      ];
      var picking = false;

      var dlOpts = places.slice(0, 400).map(function (pl) { return '<option value="' + esc(pl.n) + '">'; }).join("");
      p.body.innerHTML =
        '<datalist id="btl-dist-places">' + dlOpts + '</datalist>' +
        '<div class="btl-row">' +
          '<input type="text" class="btl-input btl-dist-add-inp" list="btl-dist-places" placeholder="Add Biblical place (e.g. Jerusalem, Jericho, Damascus)..." aria-label="Add Biblical place" />' +
          '<button type="button" class="btl-btn is-green btl-dist-add-btn">Add Stop</button>' +
        '</div>' +
        '<div class="btl-row">' +
          '<button type="button" class="btl-btn btl-dist-pick">Pick on Globe</button>' +
          '<button type="button" class="btl-btn is-muted btl-dist-pre" data-r="naz-beth">Nazareth &rarr; Bethlehem</button>' +
          '<button type="button" class="btl-btn is-muted btl-dist-pre" data-r="jer-dam">Jerusalem &rarr; Damascus</button>' +
          '<button type="button" class="btl-btn is-muted btl-dist-clear">Clear</button>' +
        '</div>' +
        '<div class="btl-card btl-dist-stops"></div>' +
        '<div class="btl-dist-grid btl-dist-stats"></div>' +
        '<div class="btl-credit">Data: OpenBible.info Geocoding (CC BY 4.0) · Ancient road factor 1.22×</div>';

      var inp = p.body.querySelector(".btl-dist-add-inp");
      var pickBtn = p.body.querySelector(".btl-dist-pick");
      var stopsEl = p.body.querySelector(".btl-dist-stops");
      var statsEl = p.body.querySelector(".btl-dist-stats");

      function renderRoute(shouldFly) {
        clearToolEntities(key);
        var totalKm = 0;
        var flat = [];
        for (var i = 0; i < waypoints.length; i++) {
          flat.push(waypoints[i].lon, waypoints[i].lat);
          if (i > 0) {
            totalKm += haversineKm(waypoints[i - 1].lat, waypoints[i - 1].lon, waypoints[i].lat, waypoints[i].lon);
          }
        }
        var totalMi = totalKm * 0.621371;
        var roadKm = totalKm * 1.22;
        var roadMi = totalMi * 1.22;

        if (viewerRef && root.Cesium && waypoints.length) {
          var Cesium = root.Cesium;
          if (flat.length >= 4) {
            addToolEntity(key, {
              polyline: {
                positions: Cesium.Cartesian3.fromDegreesArray(flat),
                width: 4,
                clampToGround: true,
                material: Cesium.Color.fromCssColorString("#f59e0b").withAlpha(0.95)
              }
            });
          }
          waypoints.forEach(function (w, idx) {
            addToolEntity(key, {
              position: Cesium.Cartesian3.fromDegrees(w.lon, w.lat),
              point: { pixelSize: 11, color: Cesium.Color.fromCssColorString("#22c55e"), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
              label: {
                text: (idx + 1) + ". " + w.name,
                font: "bold 12px sans-serif",
                fillColor: Cesium.Color.WHITE,
                outlineColor: Cesium.Color.BLACK,
                outlineWidth: 3,
                style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                pixelOffset: new Cesium.Cartesian2(0, -15)
              }
            });
          });
          if (shouldFly) flyToBounds(waypoints, 180000);
        }

        stopsEl.innerHTML = waypoints.length
          ? '<div style="font-size:11.5px;font-weight:700;color:#93c5fd;margin-bottom:4px;">Route Waypoints (' + waypoints.length + ')</div>' +
            waypoints.map(function (w, idx) {
              return '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;padding:2px 0;">' +
                '<span><strong>' + (idx + 1) + '. ' + esc(w.name) + '</strong> <span style="color:#94a3b8;">(' + w.lat.toFixed(3) + ', ' + w.lon.toFixed(3) + (w.dl ? ' · ' + esc(w.dl) : '') + ')</span>' + studyPlacePic(w.name, w.lat, w.lon) + '</span>' +
                '<button type="button" class="btl-btn is-muted" style="padding:2px 6px;font-size:10.5px;" data-rm="' + idx + '">&times;</button>' +
              '</div>';
            }).join("")
          : '<div class="btl-meta">Add 2+ Biblical places or click "Pick on Globe" to measure distance &amp; travel time.</div>';

        stopsEl.querySelectorAll("[data-rm]").forEach(function (b) {
          b.addEventListener("click", function () {
            waypoints.splice(parseInt(b.getAttribute("data-rm"), 10), 1);
            renderRoute(false);
          });
        });

        function days(mi, rate) {
          if (mi <= 0) return "0 days";
          var d = mi / rate;
          return d < 1 ? (d * 10).toFixed(1) + " hrs" : d.toFixed(1) + " days";
        }

        statsEl.innerHTML =
          '<div class="btl-stat-box"><div class="btl-stat-label">Straight-Line Distance</div><div class="btl-stat-val">' + totalMi.toFixed(1) + ' mi</div><div class="btl-stat-sub">' + totalKm.toFixed(1) + ' km (geodesic)</div></div>' +
          '<div class="btl-stat-box"><div class="btl-stat-label">Est. Ancient Road</div><div class="btl-stat-val">' + roadMi.toFixed(1) + ' mi</div><div class="btl-stat-sub">' + roadKm.toFixed(1) + ' km (1.22× terrain)</div></div>' +
          '<div class="btl-stat-box"><div class="btl-stat-label">On Foot (~18 mi/day)</div><div class="btl-stat-val">' + days(roadMi, 18) + '</div><div class="btl-stat-sub">Pilgrim / traveler pace</div></div>' +
          '<div class="btl-stat-box"><div class="btl-stat-label">Donkey / Caravan (~14 mi/day)</div><div class="btl-stat-val">' + days(roadMi, 14) + '</div><div class="btl-stat-sub">Family / pack caravan</div></div>' +
          '<div class="btl-stat-box"><div class="btl-stat-label">Mounted / Chariot (~35 mi/day)</div><div class="btl-stat-val">' + days(roadMi, 35) + '</div><div class="btl-stat-sub">Royal courier / cavalry</div></div>' +
          '<div class="btl-stat-box"><div class="btl-stat-label">Ancient Ship (~75 mi/day)</div><div class="btl-stat-val">' + days(totalMi, 75) + '</div><div class="btl-stat-sub">Mediterranean sailing avg</div></div>';
      }

      p.body.querySelector(".btl-dist-add-btn").addEventListener("click", function () {
        var q = (inp.value || "").trim().toLowerCase();
        if (!q) return;
        var hit = places.find(function (pl) { return pl.n.toLowerCase() === q; }) ||
                  places.find(function (pl) { return (pl.mn || "").toLowerCase() === q; }) ||
                  places.find(function (pl) { return pl.n.toLowerCase().indexOf(q) !== -1; });
        if (!hit) return;
        waypoints.push({ name: hit.n, lat: hit.la, lon: hit.lo, dl: hit.dl || "" });
        inp.value = "";
        renderRoute(true);
      });

      pickBtn.addEventListener("click", function () {
        picking = !picking;
        pickBtn.classList.toggle("is-active", picking);
        pickBtn.textContent = picking ? "Picking on Globe (Click Map)..." : "Pick on Globe";
        if (picking) {
          setGlobePickMode(key, function (lat, lon) {
            waypoints.push({ name: "Globe Pt " + (waypoints.length + 1), lat: lat, lon: lon, dl: "Custom point" });
            renderRoute(false);
          });
        } else {
          setGlobePickMode(null, null);
        }
      });

      p.body.querySelectorAll(".btl-dist-pre").forEach(function (b) {
        b.addEventListener("click", function () {
          var r = b.getAttribute("data-r");
          if (r === "naz-beth") {
            waypoints = [
              { name: "Nazareth", lat: 32.702, lon: 35.298, dl: "c. 6 BC – AD 30" },
              { name: "Bethlehem", lat: 31.7054, lon: 35.2024, dl: "c. 1130 BC – AD 5" }
            ];
          } else {
            waypoints = [
              { name: "Jerusalem", lat: 31.7767, lon: 35.2345, dl: "c. 1000 BC – AD 70" },
              { name: "Damascus", lat: 33.5138, lon: 36.2765, dl: "c. 2000 BC – AD 37" }
            ];
          }
          renderRoute(true);
        });
      });

      p.body.querySelector(".btl-dist-clear").addEventListener("click", function () {
        waypoints = [];
        renderRoute(false);
      });

      renderRoute(true);
    });
  }

  /* =========================================================================
   * TOOL 5: 3D Elevation Cross-Section Profile
   * ========================================================================= */
  // Anchored real-world Levant/Biblical elevations (meters above/below sea level)
  var ELEV_ANCHORS = [
    { name: "Dead Sea", lat: 31.50, lon: 35.48, m: -430 },
    { name: "Dead Sea North", lat: 31.74, lon: 35.50, m: -430 },
    { name: "Jericho", lat: 31.871, lon: 35.444, m: -258 },
    { name: "Jordan Valley Mid", lat: 32.25, lon: 35.55, m: -310 },
    { name: "Beth-shan Valley", lat: 32.50, lon: 35.50, m: -120 },
    { name: "Sea of Galilee", lat: 32.82, lon: 35.58, m: -214 },
    { name: "Capernaum", lat: 32.88, lon: 35.575, m: -205 },
    { name: "Hula Valley", lat: 33.10, lon: 35.61, m: 70 },
    { name: "Dan", lat: 33.249, lon: 35.652, m: 200 },
    { name: "Mount Hermon", lat: 33.416, lon: 35.857, m: 2814 },
    { name: "Mount Hermon Slope", lat: 33.33, lon: 35.75, m: 1350 },
    { name: "Jerusalem", lat: 31.7767, lon: 35.2345, m: 754 },
    { name: "Mount of Olives", lat: 31.7788, lon: 35.2452, m: 826 },
    { name: "Ma'ale Adumim Pass", lat: 31.815, lon: 35.33, m: 320 },
    { name: "Bethlehem", lat: 31.7054, lon: 35.2024, m: 775 },
    { name: "Hebron", lat: 31.5326, lon: 35.0998, m: 930 },
    { name: "Beersheba", lat: 31.252, lon: 34.791, m: 280 },
    { name: "Bethel", lat: 31.9306, lon: 35.2219, m: 880 },
    { name: "Shiloh", lat: 32.0556, lon: 35.2897, m: 715 },
    { name: "Shechem / Mt. Gerizim", lat: 32.2139, lon: 35.2819, m: 680 },
    { name: "Samaria", lat: 32.2764, lon: 35.1956, m: 430 },
    { name: "Jezreel Valley", lat: 32.60, lon: 35.25, m: 65 },
    { name: "Nazareth", lat: 32.702, lon: 35.298, m: 347 },
    { name: "Mount Tabor", lat: 32.687, lon: 35.390, m: 575 },
    { name: "Mount Carmel", lat: 32.74, lon: 35.03, m: 546 },
    { name: "Safed / Upper Galilee", lat: 32.965, lon: 35.496, m: 850 },
    { name: "Caesarea Maritima", lat: 32.500, lon: 34.890, m: 5 },
    { name: "Joppa / Med Coast", lat: 32.054, lon: 34.752, m: 12 },
    { name: "Mediterranean Coast (Ashdod)", lat: 31.80, lon: 34.64, m: 0 },
    { name: "Mediterranean Sea", lat: 31.78, lon: 34.45, m: 0 },
    { name: "Shephelah Foothills", lat: 31.75, lon: 34.96, m: 290 },
    { name: "Latrun / Emmaus", lat: 31.838, lon: 34.980, m: 260 },
    { name: "Mount Nebo", lat: 31.768, lon: 35.725, m: 817 },
    { name: "Amman (Rabbah)", lat: 31.954, lon: 35.934, m: 800 },
    { name: "Damascus", lat: 33.513, lon: 36.276, m: 680 },
    { name: "Mount Sinai", lat: 28.539, lon: 33.975, m: 2285 }
  ];

  function estimateElevationM(lat, lon) {
    // Mediterranean Sea check west of Levant coastline
    if (lon < 34.62 && lat > 31.2 && lat < 33.5) return 0;
    var num = 0, den = 0;
    for (var i = 0; i < ELEV_ANCHORS.length; i++) {
      var a = ELEV_ANCHORS[i];
      var d = haversineKm(lat, lon, a.lat, a.lon);
      if (d < 0.8) return a.m;
      var w = 1 / Math.pow(d, 2.35);
      num += w * a.m;
      den += w;
    }
    return Math.round(den > 0 ? num / den : 120);
  }

  var ELEV_PRESETS = [
    { id: "jericho-jerusalem", name: "Jericho to Jerusalem", dateLabel: "Luke 10:30 · c. AD 29",
      pts: [{ name: "Jericho (-258 m)", lat: 31.871, lon: 35.444 }, { name: "Ma'ale Adumim", lat: 31.815, lon: 35.33 }, { name: "Mount of Olives", lat: 31.7788, lon: 35.2452 }, { name: "Jerusalem (+754 m)", lat: 31.7767, lon: 35.2345 }] },
    { id: "med-deadsea", name: "Mediterranean Sea to Dead Sea", dateLabel: "Cross-Section of Judea",
      pts: [{ name: "Mediterranean (0 m)", lat: 31.78, lon: 34.63 }, { name: "Shephelah", lat: 31.76, lon: 34.96 }, { name: "Jerusalem (+754 m)", lat: 31.7767, lon: 35.2345 }, { name: "Dead Sea (-430 m)", lat: 31.74, lon: 35.50 }] },
    { id: "nazareth-jerusalem", name: "Nazareth to Jerusalem", dateLabel: "Luke 2:41 · Pilgrim Route",
      pts: [{ name: "Nazareth (+347 m)", lat: 32.702, lon: 35.298 }, { name: "Jezreel Valley", lat: 32.60, lon: 35.25 }, { name: "Shechem", lat: 32.2139, lon: 35.2819 }, { name: "Bethel", lat: 31.9306, lon: 35.2219 }, { name: "Jerusalem (+754 m)", lat: 31.7767, lon: 35.2345 }] },
    { id: "hermon-galilee", name: "Mount Hermon to Sea of Galilee", dateLabel: "Jordan River Headwaters",
      pts: [{ name: "Mt. Hermon (+2,814 m)", lat: 33.416, lon: 35.857 }, { name: "Dan", lat: 33.249, lon: 35.652 }, { name: "Hula Valley", lat: 33.10, lon: 35.61 }, { name: "Sea of Galilee (-214 m)", lat: 32.82, lon: 35.58 }] },
    { id: "caesarea-jerusalem", name: "Caesarea to Jerusalem", dateLabel: "Acts 21:8–15 · c. AD 57",
      pts: [{ name: "Caesarea (+5 m)", lat: 32.500, lon: 34.890 }, { name: "Joppa Plain", lat: 32.054, lon: 34.80 }, { name: "Emmaus Pass", lat: 31.838, lon: 34.980 }, { name: "Jerusalem (+754 m)", lat: 31.7767, lon: 35.2345 }] }
  ];

  function openElevationProfile() {
    var key = "btl-elevation";
    var p = createPanel(key, "3D Elevation Cross-Section Profile", { wide: true });
    if (p.inited) return Promise.resolve();
    p.inited = true;

    var customPts = [];
    var picking = false;
    var hoverEntity = null;

    p.body.innerHTML =
      '<div class="btl-row">' +
        '<select class="btl-select btl-elev-sel" aria-label="Select Biblical Elevation Preset">' +
          ELEV_PRESETS.map(function (pr) { return '<option value="' + esc(pr.id) + '">' + esc(pr.name) + ' (' + esc(pr.dateLabel) + ')</option>'; }).join("") +
        '</select>' +
        '<button type="button" class="btl-btn btl-elev-pick">Click 2+ Points on Globe</button>' +
      '</div>' +
      '<div class="btl-elev-svg-wrap"><svg class="btl-elev-svg" viewBox="0 0 620 195" preserveAspectRatio="none"></svg></div>' +
      '<div class="btl-meta btl-elev-hover">Hover over the chart to track elevation along the 3D globe path.</div>' +
      '<div class="btl-dist-grid btl-elev-stats"></div>' +
      '<div class="btl-credit">Levant &amp; Biblical Terrain Elevation Model (Dead Sea −430 m to Mt. Hermon +2,814 m)</div>';

    var sel = p.body.querySelector(".btl-elev-sel");
    var pickBtn = p.body.querySelector(".btl-elev-pick");
    var svg = p.body.querySelector(".btl-elev-svg");
    var hoverEl = p.body.querySelector(".btl-elev-hover");
    var statsEl = p.body.querySelector(".btl-elev-stats");

    function samplePath(pts) {
      var samples = [];
      var totalKm = 0;
      var stepsPerSeg = Math.max(12, Math.floor(60 / Math.max(1, pts.length - 1)));
      for (var s = 0; s < pts.length - 1; s++) {
        var a = pts[s], b = pts[s + 1];
        var segKm = haversineKm(a.lat, a.lon, b.lat, b.lon);
        for (var k = 0; k <= stepsPerSeg; k++) {
          if (s > 0 && k === 0) continue;
          var t = k / stepsPerSeg;
          var lat = a.lat + (b.lat - a.lat) * t;
          var lon = a.lon + (b.lon - a.lon) * t;
          var distKm = totalKm + segKm * t;
          samples.push({ lat: lat, lon: lon, distKm: distKm, elevM: estimateElevationM(lat, lon) });
        }
        totalKm += segKm;
      }
      return { samples: samples, totalKm: totalKm };
    }

    function renderProfile(pts, labelTitle, shouldFly) {
      if (!pts || pts.length < 2) return;
      clearToolEntities(key);
      hoverEntity = null;
      var prof = samplePath(pts);
      var samples = prof.samples;
      var totalKm = prof.totalKm;
      var totalMi = totalKm * 0.621371;

      var minM = Infinity, maxM = -Infinity, ascent = 0, descent = 0;
      samples.forEach(function (sp, idx) {
        if (sp.elevM < minM) minM = sp.elevM;
        if (sp.elevM > maxM) maxM = sp.elevM;
        if (idx > 0) {
          var diff = sp.elevM - samples[idx - 1].elevM;
          if (diff > 0) ascent += diff; else descent += Math.abs(diff);
        }
      });

      // Draw 3D globe line & endpoints
      if (viewerRef && root.Cesium) {
        var Cesium = root.Cesium;
        var flat = [];
        pts.forEach(function (pt) { flat.push(pt.lon, pt.lat); });
        addToolEntity(key, {
          polyline: {
            positions: Cesium.Cartesian3.fromDegreesArray(flat),
            width: 4,
            clampToGround: true,
            material: Cesium.Color.fromCssColorString("#10b981").withAlpha(0.95)
          }
        });
        [pts[0], pts[pts.length - 1]].forEach(function (ep, idx) {
          addToolEntity(key, {
            position: Cesium.Cartesian3.fromDegrees(ep.lon, ep.lat),
            point: { pixelSize: 11, color: Cesium.Color.fromCssColorString(idx === 0 ? "#38bdf8" : "#22c55e"), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
            label: {
              text: ep.name || (idx === 0 ? "Start" : "End"),
              font: "bold 12px sans-serif",
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 3,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              pixelOffset: new Cesium.Cartesian2(0, -15)
            }
          });
        });
        if (shouldFly) flyToBounds(pts, 120000);
      }

      // Render SVG Cross-Section
      var W = 620, H = 195, padL = 48, padR = 14, padT = 16, padB = 26;
      var plotW = W - padL - padR, plotH = H - padT - padB;
      var lo = Math.min(minM, 0) - 80;
      var hi = Math.max(maxM, 100) + 80;
      function xOf(dkm) { return padL + (dkm / Math.max(0.01, totalKm)) * plotW; }
      function yOf(m) { return padT + (1 - (m - lo) / (hi - lo)) * plotH; }

      var polyPts = samples.map(function (sp) { return xOf(sp.distKm).toFixed(1) + "," + yOf(sp.elevM).toFixed(1); });
      var areaPath = "M " + xOf(0).toFixed(1) + "," + (padT + plotH) + " L " + polyPts.join(" L ") + " L " + xOf(totalKm).toFixed(1) + "," + (padT + plotH) + " Z";
      var linePath = "M " + polyPts.join(" L ");
      var seaY = yOf(0).toFixed(1);

      svg.innerHTML =
        '<defs><linearGradient id="btlElevGrad" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#10b981" stop-opacity="0.55"/>' +
          '<stop offset="100%" stop-color="#0f172a" stop-opacity="0.1"/>' +
        '</linearGradient></defs>' +
        '<line x1="' + padL + '" y1="' + seaY + '" x2="' + (W - padR) + '" y2="' + seaY + '" stroke="#38bdf8" stroke-dasharray="5,4" stroke-width="1.3"/>' +
        '<text x="' + (padL + 4) + '" y="' + (parseFloat(seaY) - 4) + '" fill="#7dd3fc" font-size="10">Sea Level (0 m / 0 ft)</text>' +
        '<path d="' + areaPath + '" fill="url(#btlElevGrad)"/>' +
        '<path d="' + linePath + '" fill="none" stroke="#34d399" stroke-width="2.5"/>' +
        '<text x="4" y="' + (padT + 8) + '" fill="#cbd5e1" font-size="10">' + Math.round(maxM) + ' m</text>' +
        '<text x="4" y="' + (padT + plotH) + '" fill="#cbd5e1" font-size="10">' + Math.round(minM) + ' m</text>' +
        '<text x="' + padL + '" y="' + (H - 6) + '" fill="#94a3b8" font-size="10">' + esc(pts[0].name || "Start") + '</text>' +
        '<text x="' + (W - padR) + '" y="' + (H - 6) + '" text-anchor="end" fill="#94a3b8" font-size="10">' + esc(pts[pts.length - 1].name || "End") + ' (' + totalMi.toFixed(1) + ' mi)</text>' +
        '<circle class="btl-elev-dot" cx="-10" cy="-10" r="5" fill="#fbbf24" stroke="#fff" stroke-width="1.5"/>';

      var dot = svg.querySelector(".btl-elev-dot");
      svg.onmousemove = function (ev) {
        var rect = svg.getBoundingClientRect();
        var relX = ((ev.clientX - rect.left) / rect.width) * W;
        var ratio = Math.max(0, Math.min(1, (relX - padL) / plotW));
        var idx = Math.min(samples.length - 1, Math.round(ratio * (samples.length - 1)));
        var sp = samples[idx];
        dot.setAttribute("cx", xOf(sp.distKm).toFixed(1));
        dot.setAttribute("cy", yOf(sp.elevM).toFixed(1));
        var ft = Math.round(sp.elevM * 3.28084);
        hoverEl.innerHTML = '<strong>' + esc(labelTitle) + ':</strong> ' + (sp.distKm * 0.621371).toFixed(1) + ' mi (' + sp.distKm.toFixed(1) + ' km) · Elevation: <strong style="color:#34d399;">' + sp.elevM + ' m (' + ft + ' ft)</strong>';
        if (viewerRef && root.Cesium) {
          var Cesium = root.Cesium;
          var pos = Cesium.Cartesian3.fromDegrees(sp.lon, sp.lat);
          if (!hoverEntity) {
            hoverEntity = addToolEntity(key, {
              position: pos,
              point: { pixelSize: 13, color: Cesium.Color.GOLD, outlineColor: Cesium.Color.BLACK, outlineWidth: 2 }
            });
          } else {
            hoverEntity.position = pos;
          }
        }
      };

      statsEl.innerHTML =
        '<div class="btl-stat-box"><div class="btl-stat-label">Total Distance</div><div class="btl-stat-val">' + totalMi.toFixed(1) + ' mi</div><div class="btl-stat-sub">' + totalKm.toFixed(1) + ' km</div></div>' +
        '<div class="btl-stat-box"><div class="btl-stat-label">Elevation Range</div><div class="btl-stat-val">' + minM + ' m to ' + maxM + ' m</div><div class="btl-stat-sub">' + Math.round(minM * 3.28084) + ' ft to ' + Math.round(maxM * 3.28084) + ' ft</div></div>' +
        '<div class="btl-stat-box"><div class="btl-stat-label">Total Ascent</div><div class="btl-stat-val">+' + Math.round(ascent) + ' m</div><div class="btl-stat-sub">+' + Math.round(ascent * 3.28084) + ' ft climb</div></div>' +
        '<div style="grid-column:1 / -1;display:flex;flex-wrap:wrap;gap:8px;">' + pts.map(function (pt) {
        var h = studyPic("btl-elevation|" + pt.name) || studyPlacePic(pt.name || "", pt.lat, pt.lon);
        return '<div style="flex:1 1 140px;min-width:0;"><strong>' + esc(pt.name || "") + '</strong>' + h + '</div>';
      }).join("") + '</div>' +
        '<div class="btl-stat-box"><div class="btl-stat-label">Total Descent</div><div class="btl-stat-val">−' + Math.round(descent) + ' m</div><div class="btl-stat-sub">−' + Math.round(descent * 3.28084) + ' ft drop</div></div>';
    }

    sel.addEventListener("change", function () {
      var pr = ELEV_PRESETS.find(function (x) { return x.id === sel.value; }) || ELEV_PRESETS[0];
      renderProfile(pr.pts, pr.name, true);
    });

    pickBtn.addEventListener("click", function () {
      picking = !picking;
      pickBtn.classList.toggle("is-active", picking);
      pickBtn.textContent = picking ? "Click 2+ Points on Globe (Active)..." : "Click 2+ Points on Globe";
      if (picking) {
        customPts = [];
        setGlobePickMode(key, function (lat, lon) {
          customPts.push({ name: "Pt " + (customPts.length + 1), lat: lat, lon: lon });
          if (customPts.length >= 2) renderProfile(customPts, "Custom Globe Profile", false);
        });
      } else {
        setGlobePickMode(null, null);
      }
    });

    renderProfile(ELEV_PRESETS[0].pts, ELEV_PRESETS[0].name, true);
    return Promise.resolve();
  }

  /* =========================================================================
   * TOOL 6: Smart Search (Verse, Topic, Ancient/Modern Names & Nearby 30 km)
   * ========================================================================= */
  function openSmartSearch() {
    var key = "btl-smart-search";
    var p = createPanel(key, "Smart Search · Verse, Topic, Modern & 30 km", { wide: true });
    if (p.inited) return Promise.resolve();
    p.body.innerHTML = '<div class="btl-meta">Indexing 1,335 places, 8,742 verses &amp; events...</div>';

    return Promise.all([
      fetchJson("/bible-atlas/data/gazetteer.json"),
      fetchJson("/bible-atlas/data/events.json"),
      fetchJson("/bible-atlas/data/journeys.json")
    ]).then(function (all) {
      p.inited = true;
      var gaz = all[0];
      var evData = all[1];
      var jrnData = all[2];
      var books = gaz.books || [];
      var places = gaz.places || [];

      function expandVerse(vr) {
        var parts = String(vr).split(":");
        var b = books[parseInt(parts[0], 10)];
        return (b ? b[1] : "Book") + " " + parts[1] + ":" + parts[2];
      }

      // Build unified search index
      var records = [];
      places.forEach(function (pl) {
        var vList = (pl.v || []).map(expandVerse);
        records.push({
          kind: "Place",
          name: pl.n,
          modern: pl.mn || "",
          alts: pl.an || [],
          lat: pl.la,
          lon: pl.lo,
          conf: pl.c || "Known",
          score: pl.s || 0,
          dl: pl.dl || "Biblical Era",
          type: pl.t || "site",
          verses: vList,
          vc: pl.vc || vList.length,
          search: (pl.n + " " + (pl.mn || "") + " " + (pl.an || []).join(" ") + " " + (pl.t || "") + " " + vList.slice(0, 40).join(" ")).toLowerCase()
        });
      });

      Object.keys(evData.layers || {}).forEach(function (lk) {
        var lay = evData.layers[lk];
        (lay.pins || []).forEach(function (pin) {
          records.push({
            picLayer: lk,
            kind: "Event",
            name: pin.name,
            modern: pin.place || "",
            alts: [],
            lat: pin.lat,
            lon: pin.lon,
            conf: "Known",
            dl: pin.dateLabel || "Biblical Era",
            type: lay.name || "Biblical Event",
            ref: pin.ref || "",
            desc: pin.desc || "",
            verses: pin.ref ? [pin.ref] : [],
            vc: 1,
            search: (pin.name + " " + (pin.place || "") + " " + (pin.ref || "") + " " + (pin.desc || "") + " " + (lay.name || "")).toLowerCase()
          });
        });
      });

      Object.keys(jrnData.journeys || {}).forEach(function (jk) {
        var j = jrnData.journeys[jk];
        (j.stops || []).forEach(function (st) {
          records.push({
            picLayer: jk,
            kind: "Journey Stop",
            name: st.name,
            modern: j.name || "",
            alts: [],
            lat: st.lat,
            lon: st.lon,
            conf: "Known",
            dl: st.dateLabel || "Biblical Era",
            type: j.name || "Journey",
            ref: st.ref || "",
            desc: st.desc || "",
            verses: st.ref ? [st.ref] : [],
            vc: 1,
            search: (st.name + " " + (st.ref || "") + " " + (st.desc || "") + " " + (j.name || "")).toLowerCase()
          });
        });
      });

      p.body.innerHTML =
        '<div class="btl-row">' +
          '<input type="search" class="btl-input btl-ss-inp" placeholder="Search place, modern name (Tell Balata), verse (Acts 17), or topic (covenant, parable)..." aria-label="Smart Bible Search" />' +
        '</div>' +
        '<div class="btl-row">' +
          '<button type="button" class="btl-btn is-muted btl-ss-chip" data-q="Tell Balata">Tell Balata (Shechem)</button>' +
          '<button type="button" class="btl-btn is-muted btl-ss-chip" data-q="Acts 17">Acts 17</button>' +
          '<button type="button" class="btl-btn is-muted btl-ss-chip" data-q="John 4">John 4</button>' +
          '<button type="button" class="btl-btn is-muted btl-ss-chip" data-q="covenant">covenant</button>' +
          '<button type="button" class="btl-btn is-muted btl-ss-chip" data-q="parable">parable</button>' +
        '</div>' +
        '<div class="btl-meta btl-ss-count"></div>' +
        '<div class="btl-scroll-list btl-ss-results"></div>' +
        '<div class="btl-card btl-ss-selected" style="display:none;"></div>' +
        '<div class="btl-credit">Data: OpenBible.info Geocoding (CC BY 4.0) · Theographic (CC BY-SA 4.0) · BibleData (CC BY 4.0)</div>';

      var inp = p.body.querySelector(".btl-ss-inp");
      var countEl = p.body.querySelector(".btl-ss-count");
      var resEl = p.body.querySelector(".btl-ss-results");
      var selEl = p.body.querySelector(".btl-ss-selected");

      function confBadge(c) {
        if (c === "Known") return "btl-badge-known";
        if (c === "Probable") return "btl-badge-probable";
        return "btl-badge-debated";
      }

      function selectRecord(rec) {
        clearToolEntities(key);
        if (viewerRef && root.Cesium) {
          var Cesium = root.Cesium;
          addToolEntity(key, {
            position: Cesium.Cartesian3.fromDegrees(rec.lon, rec.lat),
            point: { pixelSize: 14, color: Cesium.Color.fromCssColorString("#06b6d4"), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
            label: {
              text: rec.name + " (" + rec.dl + ")",
              font: "bold 12px sans-serif",
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 3,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              pixelOffset: new Cesium.Cartesian2(0, -16)
            }
          });
          flyTo(rec.lat, rec.lon, 110000);
        }

        // Compute Nearby Biblical Places within 30 km
        var nearby = [];
        places.forEach(function (pl) {
          if (pl.n === rec.name && Math.abs(pl.la - rec.lat) < 0.001) return;
          var d = haversineKm(rec.lat, rec.lon, pl.la, pl.lo);
          if (d <= 30) nearby.push({ pl: pl, km: d });
        });
        nearby.sort(function (a, b) { return a.km - b.km; });

        selEl.style.display = "";
        selEl.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<strong style="font-size:13px;color:#f8fafc;">' + esc(rec.name) + '</strong>' +
            '<span class="btl-badge ' + confBadge(rec.conf) + '">' + esc(rec.conf) + (rec.score ? " · " + rec.score : "") + '</span>' +
          '</div>' +
          '<div class="btl-meta">' + esc(rec.dl) + ' · ' + esc(rec.kind) + ' (' + esc(rec.type) + ')' + (rec.modern ? ' · <strong>Modern:</strong> ' + esc(rec.modern) : '') + '</div>' +
          (rec.alts && rec.alts.length ? '<div class="btl-meta"><strong>Alternate Spellings:</strong> ' + esc(rec.alts.join(", ")) + '</div>' : '') +
          searchPic(rec) +
          (rec.desc ? '<div class="btl-note">' + esc(rec.desc) + '</div>' : '') +
          (rec.verses && rec.verses.length ? '<div class="btl-ref">Scripture (' + rec.vc + '): ' + esc(rec.verses.slice(0, 8).join(", ")) + (rec.vc > 8 ? " (+" + (rec.vc - 8) + " more)" : "") + '</div>' : '') +
          '<div style="margin-top:8px;padding-top:6px;border-top:1px solid rgba(148,163,184,0.2);">' +
            '<div style="font-size:11.5px;font-weight:700;color:#86efac;margin-bottom:4px;">Nearby Biblical Places (within 30 km · ' + nearby.length + ' found)</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:5px;max-height:92px;overflow-y:auto;">' +
              (nearby.length ? nearby.slice(0, 20).map(function (nb, idx) {
                return '<button type="button" class="btl-btn is-muted btl-ss-nb" data-nb="' + idx + '" style="font-size:11px;padding:3px 7px;">' + esc(nb.pl.n) + ' · ' + nb.km.toFixed(1) + ' km (' + (nb.km * 0.621371).toFixed(1) + ' mi)</button>';
              }).join("") : '<span class="btl-meta">No other cataloged Biblical places within 30 km.</span>') +
            '</div>' +
          '</div>';

        selEl.querySelectorAll(".btl-ss-nb").forEach(function (b) {
          b.addEventListener("click", function () {
            var nb = nearby[parseInt(b.getAttribute("data-nb"), 10)];
            if (!nb) return;
            var hit = records.find(function (r) { return r.kind === "Place" && r.name === nb.pl.n; });
            if (hit) selectRecord(hit);
          });
        });
      }

      function runSearch() {
        var q = (inp.value || "").trim().toLowerCase();
        var hits = q ? records.filter(function (r) { return r.search.indexOf(q) !== -1; }) : records.slice(0, 25);
        countEl.textContent = hits.length + " matching result" + (hits.length === 1 ? "" : "s") + (q ? ' for "' + inp.value.trim() + '"' : " (showing top 25 of " + records.length + ")");
        resEl.innerHTML = hits.slice(0, 40).map(function (r, idx) {
          return '<button type="button" class="btl-card btl-card-btn btl-ss-hit" data-h="' + idx + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
              '<strong style="font-size:12.5px;color:#f8fafc;">' + esc(r.name) + '</strong>' +
              '<span class="btl-badge ' + confBadge(r.conf) + '">' + esc(r.kind) + ' · ' + esc(r.conf) + '</span>' +
            '</div>' +
            searchPic(r) +
            '<div class="btl-meta">' + esc(r.dl) + (r.modern ? ' · Modern: ' + esc(r.modern) : '') + '</div>' +
            (r.verses && r.verses.length ? '<div class="btl-ref">' + esc(r.verses.slice(0, 4).join(", ")) + '</div>' : '') +
          '</button>';
        }).join("");
        resEl.querySelectorAll(".btl-ss-hit").forEach(function (btn) {
          btn.addEventListener("click", function () {
            selectRecord(hits[parseInt(btn.getAttribute("data-h"), 10)]);
          });
        });
      }

      inp.addEventListener("input", runSearch);
      p.body.querySelectorAll(".btl-ss-chip").forEach(function (b) {
        b.addEventListener("click", function () {
          inp.value = b.getAttribute("data-q");
          runSearch();
        });
      });

      runSearch();
    });
  }

  /* =========================================================================
   * TOOL 7: Guided Study & Kids Story Mode
   * ========================================================================= */
  var gsTimer = null;
  function openGuidedStories() {
    var key = "btl-guided-stories";
    var p = createPanel(key, "Guided Study & Kids Story Mode");
    if (p.inited) return Promise.resolve();
    p.body.innerHTML = '<div class="btl-meta">Loading interactive Bible tours...</div>';

    return fetchJson("/bible-tools/data/guided-stories.json").then(function (data) {
      p.inited = true;
      var tourIdx = 0;
      var stopIdx = 0;

      p.body.innerHTML =
        '<div class="btl-row">' +
          '<select class="btl-select btl-gs-sel" aria-label="Select Guided Study or Kids Path">' +
            data.tours.map(function (t, i) { return '<option value="' + i + '">' + esc(t.title) + '</option>'; }).join("") +
          '</select>' +
        '</div>' +
        '<div class="btl-progress"><div class="btl-progress-fill btl-gs-bar" style="width:5%;"></div></div>' +
        '<div class="btl-card btl-gs-card"></div>' +
        '<div class="btl-row" style="justify-content:space-between;">' +
          '<button type="button" class="btl-btn is-muted btl-gs-prev">&larr; Previous</button>' +
          '<button type="button" class="btl-btn is-green btl-gs-play">Auto-Play</button>' +
          '<button type="button" class="btl-btn btl-gs-next">Next &rarr;</button>' +
        '</div>' +
        '<div class="br4-tts-bar" style="margin-top:6px;">' +
          '<button type="button" class="btl-btn is-green btl-gs-speak">Read Aloud</button>' +
          '<button type="button" class="btl-btn is-muted btl-gs-speak-stop">Stop Voice</button>' +
          '<select class="btl-select btl-gs-rate" style="width:auto;" aria-label="Narration Speed">' +
            '<option value="0.85">0.85&times; Slow</option>' +
            '<option value="1.0" selected>1.0&times; Normal</option>' +
            '<option value="1.2">1.2&times; Brisk</option>' +
          '</select>' +
          '<span class="btl-meta btl-gs-tts-status" style="margin:0;">Voice ready</span>' +
        '</div>' +
        '<div class="btl-credit">' + esc(data.credit) + '</div>';

      var sel = p.body.querySelector(".btl-gs-sel");
      var bar = p.body.querySelector(".btl-gs-bar");
      var card = p.body.querySelector(".btl-gs-card");
      var prevBtn = p.body.querySelector(".btl-gs-prev");
      var playBtn = p.body.querySelector(".btl-gs-play");
      var nextBtn = p.body.querySelector(".btl-gs-next");
      var speakBtn = p.body.querySelector(".btl-gs-speak");
      var speakStopBtn = p.body.querySelector(".btl-gs-speak-stop");
      var rateSel = p.body.querySelector(".btl-gs-rate");
      var ttsStatus = p.body.querySelector(".btl-gs-tts-status");
      function stopNarration() {
        if (root.GBH_SPEAK && root.GBH_SPEAK.stop) root.GBH_SPEAK.stop();
        if (speakBtn) speakBtn.textContent = "Read Aloud";
        if (ttsStatus) ttsStatus.textContent = "Voice ready";
      }

      function stopAuto() {
        if (gsTimer) { clearInterval(gsTimer); gsTimer = null; }
        playBtn.textContent = "Auto-Play";
      }

      function renderStop(shouldFly) {
        var tour = data.tours[tourIdx];
        var stops = tour.stops;
        var st = stops[stopIdx];
        var pct = Math.round(((stopIdx + 1) / stops.length) * 100);
        bar.style.width = pct + "%";

        card.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<span class="btl-badge btl-badge-known">' + esc(tour.badge) + ' · Stop ' + (stopIdx + 1) + ' / ' + stops.length + '</span>' +
            '<span class="btl-badge btl-badge-chron">' + esc(st.dateLabel) + '</span>' +
          '</div>' +
          '<div style="font-size:14px;font-weight:800;color:#f8fafc;margin-top:6px;">' + esc(st.name) + '</div>' +
          '<div class="btl-meta">' + esc(st.place) + '</div>' +
          studyPic("btl-guided-stories|" + st.name, false) +
          '<div class="btl-note" style="font-size:12.5px;color:#e2e8f0;margin-top:6px;">' + esc(st.story) + '</div>' +
          '<div class="btl-ref" style="margin-top:6px;">Scripture: ' + esc(st.ref) + '</div>' +
          (/Birth in Bethlehem|Born in Bethlehem/.test(st.name || "") && root.GsaRev12BirthSkyHtml ? root.GsaRev12BirthSkyHtml() : "");

        clearToolEntities(key);
        if (viewerRef && root.Cesium) {
          var Cesium = root.Cesium;
          var flat = [];
          stops.forEach(function (x) { flat.push(x.lon, x.lat); });
          if (flat.length >= 4) {
            addToolEntity(key, {
              polyline: {
                positions: Cesium.Cartesian3.fromDegreesArray(flat),
                width: 3,
                clampToGround: true,
                material: Cesium.Color.fromCssColorString(tour.color || "#22c55e").withAlpha(0.75)
              }
            });
          }
          stops.forEach(function (x, i) {
            var isCur = i === stopIdx;
            addToolEntity(key, {
              position: Cesium.Cartesian3.fromDegrees(x.lon, x.lat),
              point: {
                pixelSize: isCur ? 15 : 8,
                color: Cesium.Color.fromCssColorString(isCur ? "#fbbf24" : (tour.color || "#22c55e")),
                outlineColor: Cesium.Color.WHITE,
                outlineWidth: isCur ? 3 : 1
              },
              label: isCur ? {
                text: x.name + " (" + x.dateLabel + ")",
                font: "bold 12px sans-serif",
                fillColor: Cesium.Color.WHITE,
                outlineColor: Cesium.Color.BLACK,
                outlineWidth: 3,
                style: Cesium.LabelStyle.FILL_AND_OUTLINE,
                pixelOffset: new Cesium.Cartesian2(0, -18)
              } : undefined
            });
          });
          if (shouldFly) flyTo(st.lat, st.lon, 260000);
        }
      }

      if (speakBtn) {
        speakBtn.addEventListener("click", function () {
          if (!root.GBH_SPEAK || !root.GBH_SPEAK.supported()) {
            ttsStatus.textContent = "Speech not supported in this browser";
            return;
          }
          var stNow = root.GBH_SPEAK.state();
          if (stNow.speaking) {
            root.GBH_SPEAK.togglePause();
            return;
          }
          var tour = data.tours[tourIdx];
          var st = tour.stops[stopIdx];
          var text = st.name + ". " + st.dateLabel + ". " + st.place + ". " + st.story;
          var rate = parseFloat(rateSel.value) || 1.0;
          root.GBH_SPEAK.speak(text, rate, function (s) {
            if (!s.speaking) { speakBtn.textContent = "Read Aloud"; ttsStatus.textContent = "Voice ready"; }
            else if (s.paused) { speakBtn.textContent = "Resume Voice"; ttsStatus.textContent = "Paused"; }
            else { speakBtn.textContent = "Pause Voice"; ttsStatus.textContent = "Reading (" + rate + "x)..."; }
          });
        });
      }
      if (speakStopBtn) speakStopBtn.addEventListener("click", stopNarration);
      var closeX = p.root.querySelector(".btl-close");
      if (closeX) closeX.addEventListener("click", stopNarration);

      sel.addEventListener("change", function () {
        stopAuto();
        stopNarration();
        tourIdx = parseInt(sel.value, 10) || 0;
        stopIdx = 0;
        renderStop(true);
      });
      prevBtn.addEventListener("click", function () {
        var len = data.tours[tourIdx].stops.length;
        stopIdx = (stopIdx - 1 + len) % len;
        renderStop(true);
      });
      nextBtn.addEventListener("click", function () {
        var len = data.tours[tourIdx].stops.length;
        stopIdx = (stopIdx + 1) % len;
        renderStop(true);
      });
      playBtn.addEventListener("click", function () {
        if (gsTimer) { stopAuto(); return; }
        playBtn.textContent = "Pause";
        gsTimer = setInterval(function () {
          var len = data.tours[tourIdx].stops.length;
          stopIdx = (stopIdx + 1) % len;
          renderStop(true);
        }, 4200);
      });

      renderStop(true);
    });
  }

  /* =========================================================================
   * TOOL 8: Tabernacle & Priesthood Study Tool (GS-322)
   * Exodus 25–40, Leviticus 16, Hebrews 4–10. No denomination-specific framing.
   * ========================================================================= */
  function openVerseRef(ref) {
    var first = String(ref || "").split(";")[0].trim();
    if (typeof root.GBH_OPEN_VERSE === "function") { root.GBH_OPEN_VERSE(first); return; }
    if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) root.GsaExtraLayers.setActive("btl-kjv-reader", true);
  }
  function refButtons(ref) {
    return String(ref || "").split(";").map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) {
      return '<button type="button" class="btl-btn btl-ref-btn" data-ref="' + esc(s) + '" title="Read ' + esc(s) + ' in the KJV Bible Reader">Read ' + esc(s) + ' (KJV)</button>';
    }).join("");
  }
  function wireRefButtons(scope) {
    scope.querySelectorAll(".btl-ref-btn").forEach(function (b) {
      b.addEventListener("click", function () { openVerseRef(b.getAttribute("data-ref")); });
    });
  }

  function openTabernacle() {
    var key = "btl-tabernacle-priesthood";
    var p = createPanel(key, "Tabernacle & Priesthood Study (c. 1445 BC · Exodus 25–40 · Hebrews 4–10)", { wide: true });
    if (p.inited) return Promise.resolve();
    p.body.innerHTML = '<div class="btl-meta">Loading the Tabernacle study...</div>';
    return fetchJson("/bible-tools/data/tabernacle-priesthood.json").then(function (data) {
      p.inited = true;
      var zones = data.zones || [];
      var tabs = zones.map(function (z) { return { id: z.id, name: z.name }; }).concat([{ id: "priest", name: "Christ as Great High Priest" }]);
      var cur = "court";
      var selItem = {};

      p.body.innerHTML =
        '<div class="btl-note">' + esc(data.intro) + '</div>' +
        '<div class="btl-tabs btl-tab-tabs">' +
          tabs.map(function (t) { return '<button type="button" class="btl-tab" data-zone="' + esc(t.id) + '">' + esc(t.name) + '</button>'; }).join("") +
        '</div>' +
        '<div class="btl-tab-diagram" aria-label="Tabernacle layout diagram"></div>' +
        '<div class="btl-tab-detail"></div>' +
        '<div class="btl-row" style="justify-content:space-between;">' +
          '<button type="button" class="btl-btn is-muted btl-tab-prev">&larr; Previous</button>' +
          '<button type="button" class="btl-btn btl-tab-next">Next &rarr;</button>' +
        '</div>' +
        '<div class="btl-card">' +
          '<div class="btl-kp-col-title">See it on the globe</div>' +
          '<div class="btl-row">' +
            '<button type="button" class="btl-btn is-amber btl-tab-fly3d">Show the 3D Tabernacle (Shiloh)</button>' +
            '<button type="button" class="btl-btn btl-tab-sinai">Fly to Mount Sinai</button>' +
            '<button type="button" class="btl-btn is-green btl-tab-dwell">Open the Where God Dwells tour</button>' +
          '</div>' +
          '<div class="btl-meta btl-tab-status"></div>' +
        '</div>' +
        '<div class="btl-credit">' + esc(data.credit) + '</div>';

      var diagram = p.body.querySelector(".btl-tab-diagram");
      var detail = p.body.querySelector(".btl-tab-detail");
      var status = p.body.querySelector(".btl-tab-status");

      function zoneById(id) { return zones.filter(function (z) { return z.id === id; })[0]; }

      function renderDiagram() {
        // East is on the right: gate -> altar -> laver -> tent (Holy Place, veil, Most Holy Place)
        function box(zoneId, itemId, label) {
          var z = zoneById(zoneId);
          var it = (z.items || []).filter(function (x) { return x.id === itemId; })[0];
          if (!it) return "";
          var active = cur === zoneId && selItem[zoneId] === itemId;
          return '<button type="button" class="btl-tab-piece' + (active ? " is-active" : "") + '" data-zone="' + zoneId + '" data-item="' + itemId + '">' + esc(label || it.name) + '</button>';
        }
        diagram.innerHTML =
          '<div class="btl-tab-court' + (cur === "court" ? " is-zone" : "") + '">' +
            '<div class="btl-tab-tent' + ((cur === "holy" || cur === "mostholy") ? " is-zone" : "") + '">' +
              '<div class="btl-tab-mh' + (cur === "mostholy" ? " is-zone" : "") + '">' +
                '<span class="btl-tab-lbl">Most Holy Place</span>' + box("mostholy", "ark", "Ark & Mercy Seat") +
              '</div>' +
              '<div class="btl-tab-veil">' + box("mostholy", "veil", "Veil") + '</div>' +
              '<div class="btl-tab-hp' + (cur === "holy" ? " is-zone" : "") + '">' +
                '<span class="btl-tab-lbl">Holy Place</span>' +
                box("holy", "incense", "Incense Altar") + box("holy", "showbread", "Showbread") + box("holy", "lampstand", "Lampstand") +
              '</div>' +
            '</div>' +
            '<div class="btl-tab-yard">' +
              '<span class="btl-tab-lbl">Outer Court</span>' +
              box("court", "laver", "Laver") + box("court", "altar", "Brazen Altar") + box("court", "gate", "Gate") +
            '</div>' +
          '</div>' +
          '<div class="btl-meta" style="text-align:center;">West &larr; &nbsp; East (entrance) &rarr; &nbsp;·&nbsp; tap any piece</div>';
      }

      function render() {
        p.body.querySelectorAll(".btl-tab-tabs .btl-tab").forEach(function (b) {
          b.classList.toggle("is-active", b.getAttribute("data-zone") === cur);
        });
        renderDiagram();
        if (cur === "priest") {
          var pr = data.priest || {};
          detail.innerHTML =
            '<div style="font-size:15px;font-weight:800;color:#f8fafc;">' + esc(pr.name) + '</div>' +
            (pr.points || []).map(function (pt, pi) {
              return '<div class="btl-card" style="margin-top:7px;">' +
                '<div style="font-weight:700;color:#fde68a;">' + esc(pt.title) + '</div>' +
                studyPic("btl-tabernacle-priesthood|priest-" + pi, false) +
                '<div class="btl-note">' + esc(pt.text) + '</div>' +
                '<div class="btl-row" style="margin-top:5px;">' + refButtons(pt.ref) + '</div>' +
              '</div>';
            }).join("") +
            '<div class="btl-card is-highlight" style="margin-top:8px;"><div class="btl-note">' + esc(pr.lesson) + '</div></div>';
          wireRefButtons(detail);
          return;
        }
        var z = zoneById(cur);
        if (!z) return;
        var items = z.items || [];
        if (!selItem[cur]) selItem[cur] = items[0] && items[0].id;
        var it = items.filter(function (x) { return x.id === selItem[cur]; })[0] || items[0];
        detail.innerHTML =
          '<div class="btl-row" style="justify-content:space-between;">' +
            '<span style="font-size:15px;font-weight:800;color:#f8fafc;">' + esc(z.name) + '</span>' +
            '<span class="btl-badge btl-badge-chron">' + esc(z.ref) + '</span>' +
          '</div>' +
          '<div class="btl-note">' + esc(z.summary) + '</div>' +
          '<div class="btl-row" style="margin-top:7px;">' +
            items.map(function (x) {
              return '<button type="button" class="btl-btn' + (x.id === it.id ? " is-active" : " is-muted") + '" data-item="' + esc(x.id) + '">' + esc(x.name) + '</button>';
            }).join("") +
          '</div>' +
          '<div class="btl-card" style="margin-top:8px;">' +
            '<div style="font-weight:800;color:#f8fafc;">' + esc(it.name) + '</div>' +
            studyPic("btl-tabernacle-priesthood|" + it.id, false) +
            '<div class="btl-note">' + esc(it.desc) + '</div>' +
            '<div class="btl-row" style="margin-top:5px;">' + refButtons(it.ref) + '</div>' +
            '<div class="btl-note" style="margin-top:8px;"><b style="color:#86efac;">How it points to Jesus:</b> ' + esc(it.christ) + '</div>' +
            '<div class="btl-row" style="margin-top:5px;">' + refButtons(it.christRef) + '</div>' +
          '</div>';
        detail.querySelectorAll("button[data-item]").forEach(function (b) {
          b.addEventListener("click", function () { selItem[cur] = b.getAttribute("data-item"); render(); });
        });
        wireRefButtons(detail);
      }

      p.body.querySelector(".btl-tab-tabs").addEventListener("click", function (ev) {
        var b = ev.target.closest("button[data-zone]");
        if (!b) return;
        cur = b.getAttribute("data-zone");
        render();
      });
      diagram.addEventListener("click", function (ev) {
        var b = ev.target.closest("button[data-item]");
        if (!b) return;
        cur = b.getAttribute("data-zone");
        selItem[cur] = b.getAttribute("data-item");
        render();
      });
      function step(d) {
        var i = tabs.map(function (t) { return t.id; }).indexOf(cur);
        cur = tabs[(i + d + tabs.length) % tabs.length].id;
        render();
      }
      p.body.querySelector(".btl-tab-prev").addEventListener("click", function () { step(-1); });
      p.body.querySelector(".btl-tab-next").addEventListener("click", function () { step(1); });

      p.body.querySelector(".btl-tab-fly3d").addEventListener("click", function () {
        var XL = root.GsaExtraLayers;
        if (XL && XL.setActive) {
          try { XL.setActive("ba-3d-landmarks", true); } catch (_) {}
        }
        // The 3D landmarks panel opens on Solomon's Temple; fly on to the Tabernacle at Shiloh.
        setTimeout(function () { flyTo(32.0558, 35.2896, 900); }, XL && XL.setActive ? 900 : 0);
        status.textContent = "Flying to the 3D Tabernacle at Shiloh (c. 1445–1080 BC). Use its Tabernacle button to see the model details.";
      });
      p.body.querySelector(".btl-tab-sinai").addEventListener("click", function () {
        flyTo(28.539, 33.975, 120000);
        status.textContent = "Mount Sinai, where the Tabernacle was built (Exodus 25–40, c. 1445 BC).";
      });
      p.body.querySelector(".btl-tab-dwell").addEventListener("click", function () {
        if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) root.GsaExtraLayers.setActive("btl-guided-stories", true);
        var tries = 0;
        (function pick() {
          var sel = document.querySelector("#btl-panel-btl-guided-stories .btl-gs-sel");
          if (sel) {
            for (var i = 0; i < sel.options.length; i += 1) {
              if (/Where God Dwells/i.test(sel.options[i].textContent)) {
                if (sel.selectedIndex !== i) { sel.selectedIndex = i; sel.dispatchEvent(new Event("change")); }
                break;
              }
            }
            status.textContent = "Opened Guided Study: Where God Dwells (Sinai to AD 70).";
            return;
          }
          if (++tries < 40) setTimeout(pick, 100);
        })();
      });

      render();
    }).catch(function (e) {
      p.body.innerHTML = '<div class="btl-meta">' + esc(e && e.message ? e.message : "Could not load the Tabernacle study.") + '</div>';
    });
  }

  /* =========================================================================
   * TOOL 9: Messianic Prophecies Fulfilled (GS-322) — OT -> NT side by side
   * ========================================================================= */
  function openMessianic() {
    var key = "btl-messianic-prophecies";
    var p = createPanel(key, "Messianic Prophecies Fulfilled (Old Testament → New Testament)", { wide: true });
    if (p.inited) return Promise.resolve();
    p.body.innerHTML = '<div class="btl-meta">Loading Messianic prophecies...</div>';
    return fetchJson("/bible-tools/data/messianic-prophecies.json").then(function (data) {
      p.inited = true;
      var items = data.items || [];
      var cats = data.categories || [];
      var cat = "all";
      var q = "";
      p.body.innerHTML =
        '<div class="btl-row">' +
          '<input type="search" class="btl-input btl-mp-search" placeholder="Search topic, Scripture, or takeaway (e.g. Bethlehem, Psalm 22)" aria-label="Search Messianic prophecies" />' +
          '<select class="btl-select btl-mp-cat" aria-label="Filter by category">' +
            '<option value="all">All categories (' + items.length + ')</option>' +
            cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + ' (' + items.filter(function (x) { return x.category === c; }).length + ')</option>'; }).join("") +
          '</select>' +
        '</div>' +
        '<div class="btl-meta btl-mp-count"></div>' +
        '<div class="btl-mp-table-wrap"><table class="btl-mp-table">' +
          '<thead><tr><th>Prophecy Topic</th><th>Old Testament Prophecy</th><th>New Testament Fulfillment</th><th>Sunday-School Takeaway</th></tr></thead>' +
          '<tbody class="btl-mp-body"></tbody>' +
        '</table></div>' +
        '<div class="btl-credit">' + esc(data.credit) + '</div>';
      var search = p.body.querySelector(".btl-mp-search");
      var sel = p.body.querySelector(".btl-mp-cat");
      var tbody = p.body.querySelector(".btl-mp-body");
      var count = p.body.querySelector(".btl-mp-count");

      function render() {
        var needle = q.trim().toLowerCase();
        var shown = 0;
        var html = "";
        var lastCat = null;
        items.forEach(function (it) {
          if (cat !== "all" && it.category !== cat) return;
          if (needle) {
            var hay = [it.topic, it.category, it.ot, it.otDate, it.nt, it.takeaway].join(" ").toLowerCase();
            if (hay.indexOf(needle) === -1) return;
          }
          if (it.category !== lastCat) {
            html += '<tr class="btl-mp-group"><td colspan="4">' + esc(it.category) + '</td></tr>';
            lastCat = it.category;
          }
          shown += 1;
          html += '<tr>' +
            '<td data-label="Prophecy Topic"><b>' + esc(it.topic) + '</b>' + studyPic("btl-messianic-prophecies|" + it.topic) + '</td>' +
            '<td data-label="Old Testament Prophecy"><span class="btl-ref">' + esc(it.ot) + '</span><div class="btl-meta">' + esc(it.otDate) + '</div><div class="btl-row" style="margin-top:4px;">' + refButtons(it.ot) + '</div></td>' +
            '<td data-label="New Testament Fulfillment"><span class="btl-ref">' + esc(it.nt) + '</span><div class="btl-row" style="margin-top:4px;">' + refButtons(it.nt) + '</div></td>' +
            '<td data-label="Sunday-School Takeaway">' + esc(it.takeaway) + '</td>' +
          '</tr>';
        });
        if (!shown) html = '<tr><td colspan="4" class="btl-meta">No prophecies match that search.</td></tr>';
        tbody.innerHTML = html;
        count.textContent = "Showing " + shown + " of " + items.length + " prophecies" + (cat !== "all" ? " · " + cat : "");
        wireRefButtons(tbody);
      }
      search.addEventListener("input", function () { q = search.value; render(); });
      sel.addEventListener("change", function () { cat = sel.value; render(); });
      render();
    }).catch(function (e) {
      p.body.innerHTML = '<div class="btl-meta">' + esc(e && e.message ? e.message : "Could not load the prophecies.") + '</div>';
    });
  }

  /* =========================================================================
   * TOOL 10: Old Testament Roots of Revelation (GS-325)
   * Scripture-to-Scripture cross-references only; no end-times timeline claims.
   * ========================================================================= */
  function openRevOtRoots() {
    var key = "btl-revelation-ot-roots";
    var p = createPanel(key, "Old Testament Roots of Revelation (Scripture interprets Scripture)", { wide: true });
    if (p.inited) return Promise.resolve();
    p.body.innerHTML = '<div class="btl-meta">Loading Old Testament roots of Revelation...</div>';
    return fetchJson("/bible-tools/data/revelation-ot-roots.json").then(function (data) {
      p.inited = true;
      var items = data.items || [];
      var cats = data.categories || [];
      var cat = "all";
      var q = "";
      p.body.innerHTML =
        '<div class="btl-note">' + esc(data.intro) + '</div>' +
        '<div class="btl-row btl-ror-chips" role="group" aria-label="Filter by category">' +
          '<button type="button" class="btl-btn btl-ror-chip is-active" data-cat="all">All (' + items.length + ')</button>' +
          cats.map(function (c) { return '<button type="button" class="btl-btn is-muted btl-ror-chip" data-cat="' + esc(c) + '">' + esc(c) + ' (' + items.filter(function (x) { return x.category === c; }).length + ')</button>'; }).join("") +
        '</div>' +
        '<div class="btl-row">' +
          '<input type="search" class="btl-input btl-ror-search" placeholder="Search symbol, passage or note (e.g. lampstand, manna, Ezekiel 47)" aria-label="Search Old Testament roots of Revelation" />' +
        '</div>' +
        '<div class="btl-meta btl-ror-count"></div>' +
        '<div class="btl-mp-table-wrap"><table class="btl-mp-table btl-ror-table">' +
          '<thead><tr><th>Revelation Symbol</th><th>In Revelation</th><th>Old Testament Roots</th><th>Teaching Note</th></tr></thead>' +
          '<tbody class="btl-ror-body"></tbody>' +
        '</table></div>' +
        '<div class="btl-credit">' + esc(data.credit) + '</div>';
      var search = p.body.querySelector(".btl-ror-search");
      var tbody = p.body.querySelector(".btl-ror-body");
      var count = p.body.querySelector(".btl-ror-count");
      var chips = p.body.querySelectorAll(".btl-ror-chip");

      function render() {
        var needle = q.trim().toLowerCase();
        var shown = 0;
        var html = "";
        var lastCat = null;
        items.forEach(function (it) {
          if (cat !== "all" && it.category !== cat) return;
          if (needle) {
            var hay = [it.symbol, it.category, it.rev, it.ot, it.note].join(" ").toLowerCase();
            if (hay.indexOf(needle) === -1) return;
          }
          if (it.category !== lastCat) {
            html += '<tr class="btl-mp-group"><td colspan="4">' + esc(it.category) + '</td></tr>';
            lastCat = it.category;
          }
          shown += 1;
          html += '<tr>' +
            '<td data-label="Revelation Symbol"><b>' + esc(it.symbol) + '</b>' + studyPic("btl-revelation-ot-roots|" + it.symbol) + '</td>' +
            '<td data-label="In Revelation"><span class="btl-ref">' + esc(it.rev) + '</span><div class="btl-row" style="margin-top:4px;">' + refButtons(it.rev) + '</div></td>' +
            '<td data-label="Old Testament Roots"><span class="btl-ref">' + esc(it.ot) + '</span><div class="btl-row" style="margin-top:4px;">' + refButtons(it.ot) + '</div></td>' +
            '<td data-label="Teaching Note">' + esc(it.note) + '</td>' +
          '</tr>';
        });
        if (!shown) html = '<tr><td colspan="4" class="btl-meta">No symbols match that search.</td></tr>';
        tbody.innerHTML = html;
        count.textContent = "Showing " + shown + " of " + items.length + " symbols" + (cat !== "all" ? " · " + cat : "");
        wireRefButtons(tbody);
      }
      search.addEventListener("input", function () { q = search.value; render(); });
      chips.forEach(function (b) {
        b.addEventListener("click", function () {
          cat = b.getAttribute("data-cat");
          chips.forEach(function (x) {
            var on = x === b;
            x.classList.toggle("is-active", on);
            x.classList.toggle("is-muted", !on);
          });
          render();
        });
      });
      render();
    }).catch(function (e) {
      p.body.innerHTML = '<div class="btl-meta">' + esc(e && e.message ? e.message : "Could not load the study.") + '</div>';
    });
  }

  /* =========================================================================
   * TOOL 11: Seven Churches Side-by-Side Study Table (GS-325)
   * The text of Revelation 2–3, first-century city settings, and the Church Ages.
   * ========================================================================= */
  function sccCityGallery(c, compact) {
    var visuals = c.cityVisuals || [];
    if (!visuals.length) return "";
    return '<div class="btl-scc-gallery' + (compact ? ' is-compact' : '') + '">' + visuals.map(function (v) {
      return '<figure><img src="' + esc(v.src) + '" alt="' + esc(v.caption) + '" title="' + esc(v.caption) + '" width="' + esc(v.width) + '" height="' + esc(v.height) + '" loading="lazy" decoding="async">' +
        (compact ? '' : '<figcaption>' + esc(v.caption) + '</figcaption>') + '</figure>';
    }).join("") + '</div>';
  }

  function sccCityHistory(c) {
    if (!c.cityHistory || !c.cityHistory.length) return "";
    var visuals = c.cityVisuals || [];
    return '<section class="btl-scc-city">' +
      '<div class="btl-scc-city-title">Scripture vs. 1st-Century City History — ' + esc(c.name) + '</div>' +
      '<div class="btl-scc-city-pairs">' + c.cityHistory.map(function (h) {
        return '<div class="btl-scc-city-pair"><div class="btl-scc-city-verse"><div class="btl-scc-city-ref">' + esc(h.ref) + '</div>“' + esc(h.quote) + '”</div>' +
          '<div class="btl-scc-city-fact"><b>' + esc(h.title) + '</b><div>' + esc(h.history) + '</div></div></div>';
      }).join("") + '</div>' +
      sccCityGallery(c, false) +
      (visuals.some(function (v) { return v.credit; }) ? '<details class="btl-scc-city-credits"><summary>Image credits</summary>' + visuals.filter(function (v) { return v.credit; }).map(function (v) {
        return '<div>' + esc(v.caption) + ': ' + esc(v.credit) + '</div>';
      }).join("") + '</details>' : '') +
    '</section>';
  }

  function openSevenChurchesCompare() {
    var key = "btl-seven-churches-compare";
    var p = createPanel(key, "Seven Churches Side-by-Side Study Table — Historical Cities & Church Ages", { wide: true });
    p.root.classList.add("btl-scc-panel");
    if (p.inited) return Promise.resolve();
    p.body.innerHTML = '<div class="btl-meta">Loading the seven churches study table...</div>';
    return fetchJson("/bible-tools/data/seven-churches-compare.json?v=bh20261227n-338").then(function (data) {
      p.inited = true;
      var churches = data.churches || [];
      var cols = data.columns || [];
      var focus = "all";
      var q = "";
      var big = false;
      var view = "first";
      var G = root.GsaChurchAges;
      var ages = data.churchAges;
      p.body.innerHTML = '<div class="gca-root">' +
        '<div class="gca-switch-host">' + G.switcher(view) + '</div>' +
        '<div class="btl-note">' + esc(data.intro) + '</div>' +
        '<div class="gca-overview"></div>' +
        (data.patmos ? '<details class="btl-scc-city-details"><summary>Patmos and the road through the seven churches (Revelation 1:9–11)</summary>' + sccCityHistory(data.patmos) + '</details>' : '') +
        '<div class="btl-row btl-scc-chips" role="group" aria-label="Focus on one church">' +
          '<button type="button" class="btl-btn btl-scc-chip is-active" data-church="all">All 7 churches</button>' +
          churches.map(function (c, i) { return '<button type="button" class="btl-btn is-muted btl-scc-chip" data-church="' + esc(c.id) + '">' + (i + 1) + '. ' + esc(c.name) + '</button>'; }).join("") +
        '</div>' +
        '<div class="btl-row">' +
          '<input type="search" class="btl-input btl-scc-search" placeholder="Search a word or phrase (e.g. morning star, lukewarm, repent)" aria-label="Search the seven churches table" />' +
          '<button type="button" class="btl-btn is-muted btl-scc-prev" title="Previous church">&larr; Previous</button>' +
          '<button type="button" class="btl-btn is-muted btl-scc-next" title="Next church">Next &rarr;</button>' +
          '<button type="button" class="btl-btn is-amber btl-scc-big" title="Larger text for projecting in class">Large text</button>' +
        '</div>' +
        '<div class="btl-meta btl-scc-count"></div>' +
        '<div class="btl-mp-table-wrap"><table class="btl-mp-table btl-scc-table">' +
          '<thead><tr><th>Church</th>' + cols.map(function (c) { return '<th>' + esc(c.label) + '</th>'; }).join("") + '</tr></thead>' +
          '<tbody class="btl-scc-body"></tbody>' +
        '</table></div>' +
        '<div class="btl-scc-cards"></div>' +
        '<div class="gca-list gca-study-views"></div>' +
        '<div class="btl-credit">' + esc(data.credit) + '</div></div>';
      var switchHost = p.body.querySelector(".gca-switch-host");
      var overview = p.body.querySelector(".gca-overview");
      var alternate = p.body.querySelector(".gca-study-views");
      var search = p.body.querySelector(".btl-scc-search");
      var tbody = p.body.querySelector(".btl-scc-body");
      var cards = p.body.querySelector(".btl-scc-cards");
      var wrap = p.body.querySelector(".btl-mp-table-wrap");
      var count = p.body.querySelector(".btl-scc-count");
      var chips = p.body.querySelectorAll(".btl-scc-chip");
      var bigBtn = p.body.querySelector(".btl-scc-big");

      function setFocus(id) {
        focus = id;
        chips.forEach(function (x) {
          var on = x.getAttribute("data-church") === focus;
          x.classList.toggle("is-active", on);
          x.classList.toggle("is-muted", !on);
        });
        render();
      }
      function step(dir) {
        var idx = -1;
        churches.forEach(function (c, i) { if (c.id === focus) idx = i; });
        var next = idx < 0 ? (dir > 0 ? 0 : churches.length - 1) : (idx + dir + churches.length) % churches.length;
        setFocus(churches[next].id);
      }
      function matches(c, needle) {
        if (!needle) return true;
        var a = G.find(ages, c.name);
        var ageText = a ? [a.title, a.dates, a.stage, a.text, a.parallel, a.remnant, a.prosperity || "", a.quote, a.focus, a.verdict, a.note].join(" ") : "";
        var hay = [c.name, c.ref, ageText].concat(cols.map(function (col) { return c[col.key]; }))
          .concat((c.cityHistory || []).map(function (h) { return [h.ref, h.quote, h.title, h.history].join(" "); })).join(" ").toLowerCase();
        return hay.indexOf(needle) !== -1;
      }
      function render() {
        switchHost.innerHTML = G.switcher(view);
        overview.innerHTML = view === "first" ? G.pattern(ages) : G.decline(ages);
        wireShared(overview);
        if (view !== "first") {
          var term = q.trim().toLowerCase();
          var selected = churches.filter(function (c) { return (focus === "all" || c.id === focus) && matches(c, term); });
          wrap.style.display = "none";
          cards.style.display = "none";
          alternate.style.display = "";
          alternate.innerHTML = selected.length ? selected.map(function (c) {
            var a = G.find(ages, c.name);
            var i = churches.indexOf(c);
            return view === "historicist" ? '<div data-gca-church="' + esc(a.id) + '">' + G.age(a, i) + '</div>' : G.pair(c, a, i);
          }).join("") : '<div class="btl-meta">No churches match that search.</div>';
          wireShared(alternate);
          count.textContent = "Showing " + selected.length + " of " + churches.length + " churches";
          return;
        }
        alternate.style.display = "none";
        alternate.innerHTML = "";
        var needle = q.trim().toLowerCase();
        var shown = churches.filter(function (c) { return (focus === "all" || c.id === focus) && matches(c, needle); });
        var one = focus !== "all";
        wrap.style.display = one ? "none" : "";
        cards.style.display = one ? "block" : "none";
        if (one) {
          var c = shown[0];
          cards.innerHTML = c ?
            '<div class="btl-card btl-scc-focus">' +
              '<div class="btl-scc-focus-head"><span class="btl-scc-focus-name">' + c_n(c) + '. ' + esc(c.name) + '</span><span class="btl-ref">' + esc(c.ref) + '</span></div>' +
              '<div class="btl-row">' + refButtons(c.ref) + '<button type="button" class="btl-btn is-green btl-scc-fly" data-lat="' + c.lat + '" data-lon="' + c.lon + '">Show ' + esc(c.name) + ' on the globe</button></div>' +
              G.assessment(G.find(ages, c.name)) +
              '<div class="btl-scc-focus-grid">' + cols.map(function (col) {
                return '<div class="btl-scc-cell btl-scc-' + esc(col.key) + '"><div class="btl-scc-cell-label">' + esc(col.label) + '</div><div>' + esc(c[col.key]) + '</div></div>';
              }).join("") + '</div>' +
              sccCityHistory(c) +
            '</div>'
            : '<div class="btl-meta">This church does not match that search.</div>';
          var fb = cards.querySelector(".btl-scc-fly");
          if (fb) fb.addEventListener("click", function () { flyTo(Number(fb.getAttribute("data-lat")), Number(fb.getAttribute("data-lon")), 120000); });
          wireRefButtons(cards);
        } else {
          var html = shown.map(function (c) {
            return '<tr><td data-label="Church"><button type="button" class="btl-btn btl-scc-name" data-church="' + esc(c.id) + '">' + c_n(c) + '. ' + esc(c.name) + '</button><div class="btl-meta">' + esc(c.ref) + '</div>' + G.assessment(G.find(ages, c.name)) + sccCityGallery(c, true) + '</td>' +
              cols.map(function (col) { return '<td data-label="' + esc(col.label) + '">' + esc(c[col.key]) + '</td>'; }).join("") + '</tr>' +
              (c.cityHistory ? '<tr class="btl-scc-city-row"><td colspan="' + (cols.length + 1) + '"><details class="btl-scc-city-details"' + (needle ? ' open' : '') + '><summary>Scripture vs. 1st-Century City History — ' + esc(c.name) + '</summary>' + sccCityHistory(c) + '</details></td></tr>' : '');
          }).join("");
          if (!shown.length) html = '<tr><td colspan="' + (cols.length + 1) + '" class="btl-meta">No churches match that search.</td></tr>';
          tbody.innerHTML = html;
          tbody.querySelectorAll(".btl-scc-name").forEach(function (b) {
            b.addEventListener("click", function () { setFocus(b.getAttribute("data-church")); });
          });
        }
        count.textContent = one ? "Focused on " + (churches.filter(function (c) { return c.id === focus; })[0] || {}).name + " · use Previous / Next to move through the seven" : "Showing " + shown.length + " of " + churches.length + " churches · click a church name to focus on it";
      }
      function wireShared(scope) {
        scope.querySelectorAll("[data-gca-ref]").forEach(function (b) {
          b.addEventListener("click", function () { openVerseRef(b.getAttribute("data-gca-ref")); });
        });
        scope.querySelectorAll("[data-gca-jump]").forEach(function (b) {
          b.addEventListener("click", function () {
            var id = b.getAttribute("data-gca-jump");
            if (focus !== "all" || q.trim()) {
              q = "";
              search.value = "";
              setFocus("all");
            }
            G.jump(p.body, id);
          });
        });
      }
      switchHost.addEventListener("click", function (ev) {
        var b = ev.target.closest("[data-gca-view]");
        if (!b) return;
        view = b.getAttribute("data-gca-view");
        render();
        p.body.scrollTop = 0;
        G.restoreFocus(p.body, view);
      });
      function c_n(c) { return churches.indexOf(c) + 1; }
      search.addEventListener("input", function () { q = search.value; render(); });
      chips.forEach(function (b) { b.addEventListener("click", function () { setFocus(b.getAttribute("data-church")); }); });
      p.body.querySelector(".btl-scc-prev").addEventListener("click", function () { step(-1); });
      p.body.querySelector(".btl-scc-next").addEventListener("click", function () { step(1); });
      bigBtn.addEventListener("click", function () {
        big = !big;
        p.root.classList.toggle("btl-scc-large", big);
        bigBtn.classList.toggle("is-active", big);
      });
      render();
    }).catch(function (e) {
      p.body.innerHTML = '<div class="btl-meta">' + esc(e && e.message ? e.message : "Could not load the study table.") + '</div>';
    });
  }


  /* =========================================================================
   * GS-328: Bible Image Gallery, Presentation Mode, Genealogy of Jesus
   * ========================================================================= */
  function gsViewer() {
    var v = viewerRef;
    try {
      if (typeof v === "function") v = v();
      if (!v && root.viewer) v = root.viewer;
      if (v && (!v.isDestroyed || !v.isDestroyed())) return v;
    } catch (_) {}
    return null;
  }
  function gsFly(lat, lon, height) {
    var v = gsViewer();
    if (!v || !root.Cesium) return;
    try {
      if (v.camera.cancelFlight) v.camera.cancelFlight();
      v.camera.flyTo({
        destination: root.Cesium.Cartesian3.fromDegrees(lon, lat, height || 450000),
        orientation: { heading: 0, pitch: root.Cesium.Math.toRadians(-88), roll: 0 },
        duration: 1.1
      });
    } catch (_) {}
  }
  function gsClose(key) {
    if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) root.GsaExtraLayers.setActive(key, false);
    else hidePanel(key);
  }
  function gsRestore(p, full) {
    p.root.classList.remove("is-hidden", "is-min");
    p.state.minimized = false;
    var m = p.root.querySelector(".btl-min");
    if (m) { m.innerHTML = "&minus;"; m.title = "Minimize"; }
    if (full && !p.state.fullscreen) p.root.querySelector(".btl-fs").click();
    p.root.style.zIndex = String(++topZ);
  }
  function gsLayer(key) {
    var list = (root.GSX_REGISTRY && root.GSX_REGISTRY.layers) || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
    return null;
  }
  function gsLayerByName(name) {
    var list = (root.GSX_REGISTRY && root.GSX_REGISTRY.layers) || [];
    for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i];
    return null;
  }
  function gsAllowed(key) {
    if (!key || !gsLayer(key)) return false;
    // The built page only keeps the toggles allowed for this site.
    var any = document.querySelector("[data-xl-toggle]");
    if (!any) return true;
    return !!document.querySelector('[data-xl-toggle="' + key + '"]');
  }


  function classifyPicture(p) {
    var f = p.file.replace(/\.jpg$/, "");
    var ref = p.ref || "";
    var first = ref.split(";")[0].trim();
    var book = (first.match(/^((?:[1-3]\s)?[A-Za-z]+)/) || ["", ""])[1];
    var cats = [];
    function has(re, s) { return re.test(s); }
    var america = /^(lex-rex|colonial-pastors|lexington-concord|constitutional-convention|great-awakening|mayflower|liberty-bell|us-supreme-court|american-frontier)/.test(f);
    var church = america ? false : /^(council-of-nicaea|declaration-of-arbroath|wycliffe|constantine|gutenberg|king-james|smyrna-polycarp|waldensians|iona|martin-luther|magna-carta|battle-of-tours|first-crusade|hattin|fall-of-constantinople|battle-of-lepanto|battle-of-vienna|women-of-god-faith-history)/.test(f);
    if (/^(antonia-retaining-wall|cestius-gallus-retreat-pella|fall-of-jerusalem-ad70-temple|masada-roman-ramp|temple-burning-ad70|empire-caesarea-maritima-ruins)$/.test(f)) {
      return ["Early Church & Revelation"];
    }
    if (america) cats.push("American Liberty");
    else if (church) cats.push("Church History & Crusades");
    else if (book === "Genesis") cats.push("Genesis/Creation");
    else if (/^(Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth)$/.test(book)) cats.push("Exodus & Plagues");
    else if (/^(Matthew|Mark|Luke|John)$/.test(book)) cats.push("Life of Jesus");
    else if (/^(Acts|Romans|1 Corinthians|2 Corinthians|Galatians|Ephesians|Philippians|Colossians|1 Thessalonians|2 Thessalonians|1 Timothy|2 Timothy|Titus|Philemon|Hebrews|James|1 Peter|2 Peter|1 John|2 John|3 John|Jude|Revelation)$/.test(book)) cats.push("Early Church & Revelation");
    else if (book && /^(1 Samuel|2 Samuel|1 Kings|2 Kings|1 Chronicles|2 Chronicles|Ezra|Nehemiah|Esther|Job|Psalm|Psalms|Proverbs|Ecclesiastes|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|1 Maccabees|2 Maccabees|2 Esdras|Josephus|Letter)$/.test(book)) cats.push("Kingdom & Prophets");
    if (/^(adam-to-jesus|noahs-ark|tower-of-babel|covenant-rainbow)/.test(f) && cats.indexOf("Genesis/Creation") < 0) cats.push("Genesis/Creation");
    if (/^(bible-timeline-eras|where-bible-books)/.test(f) && !cats.length) cats.push("Kingdom & Prophets");
    if (/^(ruth|esther|queen-esther|hannah|lydia|deborah|queen-of-sheba|jesus-woman-at-jacobs-well|women-of-god|nativity)/.test(f)) cats.push("Women of God");
    return cats;
  }

  var GAL_KEY = "btl-image-gallery";
  var GAL_CATS = ["All", "Genesis/Creation", "Exodus & Plagues", "Kingdom & Prophets", "Life of Jesus", "Early Church & Revelation", "Church History & Crusades", "American Liberty", "Women of God"];
  var galIndex = null;
  var galAtlasLoaded = false;
  var galSlide = null;
  var galTimer = null;
  var galList = [];
  var galPos = 0;
  var galNavToken = 0;

  function gsCoords(p) {
    if (!p || typeof p !== "object") return null;
    var lat = p.lat != null ? p.lat : p.la;
    var lon = p.lon != null ? p.lon : (p.lng != null ? p.lng : p.lo);
    if (typeof lat !== "number" || typeof lon !== "number" || !isFinite(lat) || !isFinite(lon)) return null;
    return [lat, lon];
  }
  function gsPictureFiles(html) {
    var out = [];
    if (typeof html !== "string") return out;
    var re = /data-bsp-src="\/bible-pictures\/img\/([^"?#]+)"/g, m;
    while ((m = re.exec(html))) if (out.indexOf(m[1]) < 0) out.push(m[1]);
    return out;
  }
  function gsAddTarget(file, t) {
    if (!galIndex) galIndex = {};
    if (!t || !gsAllowed(t.layer)) return;
    if (!gsCoords(t.pin)) return;
    if (!galIndex[file]) galIndex[file] = [];
    var exists = galIndex[file].some(function (x) { return x.layer === t.layer && x.pin === t.pin; });
    if (!exists) galIndex[file].push(t);
  }

  function gsBuildIndex() {
    gsBuildIndexBase();
    gsResolveRemainingKeys();
  }
  function gsBuildIndexBase() {
    galIndex = {};
    var names = Object.keys(root).filter(function (k) { return /^GsaBible/.test(k); });
    // Prefer the original story layers; the False Gods layer reuses some of their paintings.
    names.sort(function (a, b) { return (a === "GsaBibleFalseGods" ? 1 : 0) - (b === "GsaBibleFalseGods" ? 1 : 0); });
    names.forEach(function (name) {
      var m = root[name];
      if (!m || typeof m !== "object" || !m.pins || typeof m.cardHtml !== "function") return;
      var groups = Array.isArray(m.pins) ? { "": m.pins } : m.pins;
      Object.keys(groups).forEach(function (lk) {
        if (!Array.isArray(groups[lk])) return;
        groups[lk].forEach(function (p) {
          if (!gsCoords(p)) return;
          var layer = p.layerKey || lk;
          if (name === "GsaBibleCreationFlood") layer = "bcf-creation-flood";
          if (name === "GsaBibleFallJerusalem") {
            layer = ["fj-era6-fall-jerusalem", "fj-prophecy-fall-jerusalem", "fj-fall-jerusalem"].filter(gsAllowed)[0];
          }
          var html = "";
          try { html = m.cardHtml(p); } catch (_) { return; }
          gsPictureFiles(html).forEach(function (file) {
            gsAddTarget(file, { layer: layer, pin: p, module: name });
          });
        });
      });
    });

    var api = root.BIBLE_PICTURES;
    if (!api) return;
    var keys = api.getSceneKeys();
    var E = root.GsaBibleEras;
    Object.keys(keys).forEach(function (k) {
      if (k.indexOf("era:") === 0 && E && E.byLayer) {
        var rest = k.slice(4), cut = rest.indexOf("|");
        var layer = rest.slice(0, cut), pname = rest.slice(cut + 1);
        var def = E.byLayer[layer];
        if (!def && layer === "cp-exodus-route-traditional-sites") { layer = "be-exodus"; def = E.byLayer[layer]; }
        if (!def) return;
        var p = (def.pins || []).filter(function (x) { return x.name === pname; })[0];
        if (!p) return;
        var item = { lat: p.lat, lon: p.lon, name: p.name, region: p.region, events: p.events, yearStart: p.yearStart,
          yearEnd: p.yearEnd, dateLabel: p.dateLabel, beLayer: def.key, xlKey: def.key, xl: true,
          layer: "xl:" + def.key, kind: (gsLayer(def.key) || def).name };
        keys[k].forEach(function (file) { gsAddTarget(file, { layer: def.key, pin: p, item: item }); });
      } else if (k.indexOf("bm:") === 0 && root.GsaBibleMigrations) {
        var M = root.GsaBibleMigrations, id = k.slice(3), found = null;
        ["tribes", "docs", "danTrailPins", "evidencePins", "globalPins"].forEach(function (g) {
          (M[g] || []).forEach(function (x) { if (!found && x.id === id) found = x; });
        });
        if (found) keys[k].forEach(function (file) {
          gsAddTarget(file, { layer: "bm-tribes-heraldry", pin: found, migration: id });
        });
      }
    });
  }

  // Resolve any remaining scene keys directly against exported pin data.
  function gsResolveRemainingKeys() {
    var api = root.BIBLE_PICTURES;
    if (!api) return;
    var keys = api.getSceneKeys();
    var prefixes = { bcf: "GsaBibleCreationFlood", bgc: "GsaBibleGenesisContext", bej: "GsaBibleEgyptJudges", bjb: "GsaBibleJob",
      bld: "GsaBibleLifeOfDavid", bwp: "GsaBibleProphets", bec: "GsaBibleEmpiresContext", bgr: "GsaBibleGreeceRomeContext",
      bsy: "GsaBibleSilentYears", bch: "GsaBibleChurchHistory", bg: "GsaBibleGospels", brc: "GsaBibleRevelationContext",
      bam: "GsaBibleAmericanMissions", bla: "GsaBibleLawAmerica", blr: "GsaBibleLawAmerica", bwg: "GsaBibleWomenOfGod",
      bex: "GsaBibleTenPlagues", bfg: "GsaBibleFalseGods" };
    Object.keys(keys).forEach(function (k) {
      var cut = k.indexOf(":");
      if (cut < 0) return;
      var name = prefixes[k.slice(0, cut)], id = k.slice(cut + 1);
      var m = name && root[name];
      if (!m || !m.pins) return;
      var groups = Array.isArray(m.pins) ? { "": m.pins } : m.pins;
      Object.keys(groups).forEach(function (lk) {
        if (!Array.isArray(groups[lk])) return;
        groups[lk].forEach(function (p) {
          if (!p || p.id !== id) return;
          var layer = p.layerKey || lk || (name === "GsaBibleCreationFlood" ? "bcf-creation-flood" : "");
          keys[k].forEach(function (file) { gsAddTarget(file, { layer: layer, pin: p, module: name }); });
        });
      });
    });
  }

  function gsLoadAtlasIndex() {
    if (galAtlasLoaded || !root.BIBLE_PICTURES) return Promise.resolve();
    var auto = root.BIBLE_PICTURES.getAutoSelected();
    var files = ["events", "roads", "waters", "boundaries", "journeys"];
    return Promise.all(files.map(function (n) {
      return fetchJson("/bible-atlas/data/" + n + ".json").catch(function () { return null; });
    })).then(function (docs) {
      galAtlasLoaded = true;
      if (!galIndex) gsBuildIndex();
      Object.keys(auto).forEach(function (k) {
        var cut = k.indexOf("||"), lname = k.slice(0, cut), pname = k.slice(cut + 2);
        var L = gsLayerByName(lname);
        if (!L) return;
        var missing = auto[k].filter(function (f) { return !galIndex[f] || !galIndex[f].length; });
        if (!missing.length) return;
        var found = null, seen = typeof WeakSet === "function" ? new WeakSet() : null;
        function walk(o, depth) {
          if (found || !o || typeof o !== "object" || depth > 7) return;
          if (seen) { if (seen.has(o)) return; seen.add(o); }
          if (!Array.isArray(o) && gsCoords(o) && (o.name === pname || o.label === pname || o.title === pname)) { found = o; return; }
          var arr = Array.isArray(o) ? o : Object.keys(o).map(function (x) { return o[x]; });
          for (var i = 0; i < arr.length && !found; i++) walk(arr[i], depth + 1);
        }
        if (pname !== "*") docs.forEach(function (d) { walk(d, 0); });
        if (!found) {
          // Search other exported map modules for a pin with the same name.
          Object.keys(root).forEach(function (name) {
            if (found || !/^GsaBible/.test(name)) return;
            var m = root[name];
            if (!m || typeof m !== "object") return;
            [m.pins, m.layers, m.byLayer].forEach(function (v) { if (v && pname !== "*") walk(v, 0); });
          });
        }
        if (!found && pname === "*" && root.GsaBibleEras && root.GsaBibleEras.byLayer[L.key]) {
          found = (root.GsaBibleEras.byLayer[L.key].pins || [])[0] || null;
        }
        if (found) missing.forEach(function (f) { gsAddTarget(f, { layer: L.key, pin: found }); });
      });
    });
  }

  function gsTarget(file) {
    if (!galIndex) gsBuildIndex();
    var list = galIndex[file] || [];
    return list[0] || null;
  }

  function gsShowOnMap(pic) {
    var t = gsTarget(pic.file);
    if (!t) return;
    var X = root.GsaExtraLayers;
    var token = ++galNavToken;
    gsCloseSlide();
    gsClose(GAL_KEY);
    if (root.GsaWelcome && root.GsaWelcome.close) {
      try { root.GsaWelcome.close(); } catch (_) {}
    }
    var wasOn = X && X.isOn && X.isOn(t.layer);
    if (X && !wasOn) X.setActive(t.layer, true);
    var tries = 0;
    function finish() {
      if (token !== galNavToken) return;
      var st = X && X.state && X.state[t.layer];
      if (st && st.loading && tries++ < 60) { setTimeout(finish, 100); return; }
      var p = t.pin, c = gsCoords(p);
      var m = t.module && root[t.module];
      try {
        if (m && typeof m.openPin === "function") {
          m.openPin(t.module === "GsaBibleFallJerusalem" ? p.id : t.layer + "|" + p.id);
        } else if (t.item && typeof root.gsShowLive === "function") {
          root.gsShowLive(t.item);
        } else if (t.migration && root.GsaBibleMigrations && root.GsaBibleMigrations.byId && root.GsaBibleMigrations.byId[t.migration]) {
          root.GsaBibleMigrations.openTribe(t.migration, t.layer);
        } else {
          var L = gsLayer(t.layer) || {};
          var card = document.getElementById("selected"), body = document.getElementById("selected-body");
          if (card && body) {
            body.innerHTML = "<b>" + esc(L.name || "Bible") + "</b> " + esc(p.name || pic.title) + "<br>" +
              (p.dateLabel || p.date ? '<span class="bf-date-main">' + esc(p.dateLabel || p.date) + "</span><br>" : "") +
              (root.GsaBibleScenePicHtml ? root.GsaBibleScenePicHtml({ src: pic.file, title: pic.title, ref: pic.ref, caption: pic.caption }) : "");
            card.hidden = false;
            card.classList.add("is-open");
          }
        }
      } catch (e) {
        var card2 = document.getElementById("selected"), body2 = document.getElementById("selected-body");
        if (card2 && body2) {
          body2.innerHTML = "<b>" + esc(pic.title) + "</b><br>" + (root.GsaBibleScenePicHtml ? root.GsaBibleScenePicHtml({ src: pic.file, title: pic.title, ref: pic.ref, caption: pic.caption }) : "");
          card2.hidden = false;
        }
      }
      gsFly(c[0], c[1], 450000);
    }
    setTimeout(finish, wasOn ? 0 : 60);
  }

  function gsStopAuto() {
    if (galTimer) { clearInterval(galTimer); galTimer = null; }
    if (galSlide) {
      var b = galSlide.root.querySelector(".btl-gal-auto");
      if (b) { b.textContent = "▶ Auto-Play Slideshow"; b.setAttribute("aria-pressed", "false"); b.classList.remove("is-active"); }
    }
  }
  function gsStartAuto() {
    gsStopAuto();
    if (!galSlide || galList.length < 2) return;
    galTimer = setInterval(function () { gsStep(1); }, 5000);
    var b = galSlide.root.querySelector(".btl-gal-auto");
    if (b) { b.textContent = "❚❚ Pause Slideshow"; b.setAttribute("aria-pressed", "true"); b.classList.add("is-active"); }
  }
  function gsSlideOpen() {
    return !!(galSlide && !galSlide.root.classList.contains("is-hidden"));
  }
  function gsCloseSlide() {
    gsStopAuto();
    if (galSlide) galSlide.root.classList.add("is-hidden");
  }
  function gsStep(dir) {
    if (!galList.length) return;
    galPos = (galPos + dir + galList.length) % galList.length;
    gsRenderSlide();
  }
  function gsRenderSlide() {
    if (!galSlide || !galList.length) return;
    var pic = galList[galPos];
    var body = galSlide.body;
    var img = body.querySelector(".btl-gal-fullimg");
    img.src = pic.src;
    img.alt = pic.title;
    galSlide.root.querySelector(".btl-title").textContent = pic.title;
    galSlide.root.setAttribute("aria-label", pic.title + ", slideshow");
    body.querySelector(".btl-gal-slide-title").textContent = pic.title;
    body.querySelector(".btl-gal-slide-ref").textContent = pic.ref;
    body.querySelector(".btl-gal-slide-cap").textContent = pic.caption;
    body.querySelector(".btl-gal-slide-count").textContent = (galPos + 1) + " / " + galList.length;
    var t = gsTarget(pic.file);
    var map = body.querySelector(".btl-gal-map");
    map.hidden = !t;
    if (t) {
      var L = gsLayer(t.layer);
      map.title = "Show on Map" + (L ? " · " + L.name : "");
    }
    body.querySelector(".btl-gal-prev").disabled = galList.length < 2;
    body.querySelector(".btl-gal-next").disabled = galList.length < 2;
  }
  function gsOpenSlide(list, index, auto) {
    if (!list.length) return;
    galList = list.slice();
    galPos = Math.max(0, index || 0);
    if (!galSlide) {
      galSlide = createPanel("btl-image-gallery-slideshow", "Bible Image Slideshow", { wide: true });
      galSlide.root.classList.add("btl-gal-slide");
      galSlide.body.innerHTML =
        '<div class="btl-gal-stage">' +
          '<button type="button" class="btl-btn btl-gal-prev" title="Previous (Left arrow)" aria-label="Previous picture">&#8249;</button>' +
          '<img class="btl-gal-fullimg" alt="" />' +
          '<button type="button" class="btl-btn btl-gal-next" title="Next (Right arrow)" aria-label="Next picture">&#8250;</button>' +
        '</div>' +
        '<div class="btl-gal-slide-info"><div class="btl-gal-slide-title"></div><div class="btl-ref btl-gal-slide-ref"></div><div class="btl-note btl-gal-slide-cap"></div></div>' +
        '<div class="btl-row btl-gal-slide-actions">' +
          '<span class="btl-meta btl-gal-slide-count" aria-live="polite"></span>' +
          '<button type="button" class="btl-btn btl-gal-map">Show on Map</button>' +
          '<button type="button" class="btl-btn btl-gal-auto" aria-pressed="false">▶ Auto-Play Slideshow</button>' +
          '<button type="button" class="btl-btn is-muted btl-gal-back">Back to Gallery</button>' +
        '</div>';
      var oldClose = galSlide.root.querySelector(".btl-close");
      var close = oldClose.cloneNode(true);
      oldClose.parentNode.replaceChild(close, oldClose);
      close.addEventListener("click", gsCloseSlide);
      galSlide.body.querySelector(".btl-gal-prev").addEventListener("click", function () { gsStep(-1); });
      galSlide.body.querySelector(".btl-gal-next").addEventListener("click", function () { gsStep(1); });
      galSlide.body.querySelector(".btl-gal-back").addEventListener("click", gsCloseSlide);
      galSlide.body.querySelector(".btl-gal-map").addEventListener("click", function () { if (galList[galPos]) gsShowOnMap(galList[galPos]); });
      galSlide.body.querySelector(".btl-gal-auto").addEventListener("click", function () { if (galTimer) gsStopAuto(); else gsStartAuto(); });
      galSlide.root.querySelector(".btl-min").addEventListener("click", function () { if (galSlide.state.minimized) gsStopAuto(); });
    }
    gsRestore(galSlide, true);
    gsRenderSlide();
    if (auto) gsStartAuto();
    try { galSlide.root.querySelector(".btl-gal-next").focus({ preventScroll: true }); } catch (_) {}
  }

  function openImageGallery() {
    var p = createPanel(GAL_KEY, "Bible Image Gallery", { wide: true });
    p.root.classList.add("btl-gal-panel");
    if (!p.inited) {
      p.inited = true;
      p.body.innerHTML =
        '<div class="btl-row"><input type="search" class="btl-input btl-gal-search" placeholder="Search paintings, Scripture, or topics" aria-label="Search Bible paintings" />' +
        '<button type="button" class="btl-btn is-amber btl-gal-play">▶ Auto-Play Slideshow</button></div>' +
        '<div class="btl-row btl-gal-chips" role="group" aria-label="Filter by era or topic">' +
          GAL_CATS.map(function (c) { return '<button type="button" class="btl-btn btl-gal-chip' + (c === "All" ? " is-active" : " is-muted") + '" data-cat="' + esc(c) + '" aria-pressed="' + (c === "All" ? "true" : "false") + '">' + esc(c) + '</button>'; }).join("") +
        '</div><div class="btl-meta btl-gal-count" aria-live="polite"></div><div class="btl-gal-grid"></div>';
      var cat = "All", query = "", shown = [];
      var grid = p.body.querySelector(".btl-gal-grid");
      function render() {
        var catalog = root.BIBLE_PICTURES && root.BIBLE_PICTURES.getCatalog ? root.BIBLE_PICTURES.getCatalog() : [];
        var words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
        shown = catalog.filter(function (pic) {
          var cats = classifyPicture(pic);
          if (cat !== "All" && cats.indexOf(cat) < 0) return false;
          var hay = [pic.title, pic.ref, pic.caption, cats.join(" ")].join(" ").toLowerCase();
          return words.every(function (w) { return hay.indexOf(w) >= 0; });
        });
        p.body.querySelector(".btl-gal-count").textContent = "Showing " + shown.length + " of " + catalog.length + " paintings";
        grid.innerHTML = shown.length ? shown.map(function (pic, i) {
          var cats = classifyPicture(pic);
          return '<button type="button" class="btl-gal-thumb" data-gal-index="' + i + '" title="' + esc(pic.title) + '">' +
            '<img src="' + esc(pic.src) + '" alt="' + esc(pic.title) + '" loading="lazy" decoding="async" width="320" height="180" />' +
            '<span class="btl-gal-thumb-title">' + esc(pic.title) + '</span>' +
            '<span class="btl-gal-tag">' + esc(pic.ref.split(";")[0]) + '</span>' +
            '<span class="btl-gal-era">' + esc(cats[0] || "Bible History") + '</span></button>';
        }).join("") : '<div class="btl-meta">No paintings match your search.</div>';
      }
      p.renderGallery = render;
      p.body.querySelector(".btl-gal-search").addEventListener("input", function (ev) { query = ev.target.value; render(); });
      p.body.querySelectorAll(".btl-gal-chip").forEach(function (b) {
        b.addEventListener("click", function () {
          cat = b.getAttribute("data-cat");
          p.body.querySelectorAll(".btl-gal-chip").forEach(function (x) {
            var on = x === b;
            x.classList.toggle("is-active", on);
            x.classList.toggle("is-muted", !on);
            x.setAttribute("aria-pressed", on ? "true" : "false");
          });
          render();
        });
      });
      grid.addEventListener("click", function (ev) {
        var b = ev.target.closest ? ev.target.closest("[data-gal-index]") : null;
        if (b) gsOpenSlide(shown, Number(b.getAttribute("data-gal-index")), false);
      });
      p.body.querySelector(".btl-gal-play").addEventListener("click", function () { gsOpenSlide(shown, 0, true); });
      gsRestore(p, true);
    } else {
      gsRestore(p, false);
    }
    gsBuildIndex();
    p.renderGallery();
    gsLoadAtlasIndex().then(function () { if (gsSlideOpen()) gsRenderSlide(); }).catch(function () {});
    return Promise.resolve();
  }

  /* ---------------- Presentation Mode + Laser Pointer ---------------- */
  var PRES_KEY = "btl-presentation-mode";
  var pres = { on: false, laser: false, spot: false, bar: null, overlay: null, observer: null, x: 0, y: 0, lastTrail: 0 };

  function presKeep(el) {
    if (!el || el.nodeType !== 1) return true;
    if (/^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE)$/.test(el.tagName)) return true;
    if (el.matches("main.stage, #cesium, #selected, .btl-present-ui, .gsa-rz, .btl-panel")) return true;
    if (el.matches("#welcome, .welcome, .rail, .feed-col, .hud-top, .hud-bot, #panel-backdrop, #level-panel, #view-settings, #zoom-slider, .gs305-tl-nav, #bcf-chart-launch, #fj-olivet-launch")) return false;
    if (el.matches('[role="dialog"], [role="alertdialog"], [class*="-panel"], [id*="-panel"], [id$="-lightbox"], [class*="-lightbox"], [class*="-popup"], [id$="-popup"], .gsa-popup-card')) return true;
    return false;
  }
  function presScan() {
    if (!pres.on) return;
    var containers = [document.body, document.querySelector("main.stage")];
    containers.forEach(function (c) {
      if (!c) return;
      Array.prototype.forEach.call(c.children, function (el) {
        if (!presKeep(el)) el.classList.add("btl-present-hidden");
        else el.classList.remove("btl-present-hidden");
      });
    });
  }
  function presResize() {
    setTimeout(function () {
      try {
        var v = gsViewer();
        if (v && v.resize) v.resize();
        if (v && v.scene && v.scene.requestRender) v.scene.requestRender();
        root.dispatchEvent(new Event("resize"));
      } catch (_) {}
    }, 30);
  }
  function presMove(ev) {
    if (!pres.on || !pres.overlay) return;
    var pt = ev.touches && ev.touches.length ? ev.touches[0] : ev;
    if (typeof pt.clientX !== "number") return;
    pres.x = pt.clientX; pres.y = pt.clientY;
    var dot = pres.overlay.querySelector(".btl-laser-dot");
    var spot = pres.overlay.querySelector(".btl-spotlight");
    dot.style.display = pres.laser ? "block" : "none";
    spot.style.display = pres.spot ? "block" : "none";
    dot.style.transform = "translate(" + pres.x + "px," + pres.y + "px)";
    spot.style.background = "radial-gradient(circle at " + pres.x + "px " + pres.y + "px, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 95px, rgba(0,0,0,0.72) 165px)";
    if (pres.laser) {
      var now = Date.now();
      if (now - pres.lastTrail > 28) {
        pres.lastTrail = now;
        var tr = document.createElement("span");
        tr.className = "btl-laser-trail";
        tr.style.left = pres.x + "px";
        tr.style.top = pres.y + "px";
        pres.overlay.appendChild(tr);
        setTimeout(function () { if (tr.parentNode) tr.parentNode.removeChild(tr); }, 450);
      }
    }
  }
  function presSync() {
    if (!pres.bar) return;
    [["laser", "Laser Pointer"], ["spot", "Spotlight"]].forEach(function (pair) {
      var b = pres.bar.querySelector('[data-pres="' + pair[0] + '"]');
      b.setAttribute("aria-pressed", pres[pair[0]] ? "true" : "false");
      b.classList.toggle("is-active", !!pres[pair[0]]);
    });
    var dot = pres.overlay.querySelector(".btl-laser-dot");
    var spot = pres.overlay.querySelector(".btl-spotlight");
    if (!pres.laser) {
      dot.style.display = "none";
      pres.overlay.querySelectorAll(".btl-laser-trail").forEach(function (x) { x.remove(); });
    }
    if (pres.spot) presMove({ clientX: pres.x || root.innerWidth / 2, clientY: pres.y || root.innerHeight / 2 });
    else spot.style.display = "none";
  }
  function startPresentation() {
    if (pres.on) return Promise.resolve();
    pres.on = true;
    pres.laser = false;
    pres.spot = false;
    document.documentElement.classList.add("btl-presenting");

    var overlay = document.createElement("div");
    overlay.className = "btl-present-ui btl-present-overlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = '<div class="btl-spotlight"></div><div class="btl-laser-dot"></div>';
    document.body.appendChild(overlay);
    pres.overlay = overlay;

    var bar = document.createElement("div");
    bar.className = "btl-present-ui btl-present-bar";
    bar.setAttribute("role", "toolbar");
    bar.setAttribute("aria-label", "Presentation controls");
    bar.innerHTML =
      '<button type="button" data-pres="laser" aria-pressed="false"><span class="btl-present-red"></span>Laser Pointer</button>' +
      '<button type="button" data-pres="spot" aria-pressed="false">Spotlight</button>' +
      '<button type="button" data-pres="exit">Exit Presentation (Esc)</button>';
    document.body.appendChild(bar);
    pres.bar = bar;
    bar.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-pres]") : null;
      if (!b) return;
      var a = b.getAttribute("data-pres");
      if (a === "exit") { gsClose(PRES_KEY); stopPresentation(); return; }
      pres[a] = !pres[a];
      presSync();
    });
    ["pointerdown", "mousedown", "touchstart", "wheel", "dblclick"].forEach(function (type) {
      bar.addEventListener(type, function (ev) { ev.stopPropagation(); }, { passive: true });
    });
    presScan();
    if (root.MutationObserver) {
      pres.observer = new MutationObserver(presScan);
      pres.observer.observe(document.body, { childList: true });
      var stage = document.querySelector("main.stage");
      if (stage) pres.observer.observe(stage, { childList: true });
    }
    document.addEventListener("pointermove", presMove, true);
    document.addEventListener("pointerdown", presMove, true);
    document.addEventListener("touchmove", presMove, { capture: true, passive: true });
    presResize();
    return Promise.resolve();
  }
  function stopPresentation() {
    if (!pres.on) return;
    pres.on = false; pres.laser = false; pres.spot = false;
    if (pres.observer) { pres.observer.disconnect(); pres.observer = null; }
    document.removeEventListener("pointermove", presMove, true);
    document.removeEventListener("pointerdown", presMove, true);
    document.removeEventListener("touchmove", presMove, true);
    document.documentElement.classList.remove("btl-presenting");
    document.querySelectorAll(".btl-present-hidden").forEach(function (el) { el.classList.remove("btl-present-hidden"); });
    if (pres.bar) pres.bar.remove();
    if (pres.overlay) pres.overlay.remove();
    pres.bar = null; pres.overlay = null;
    presResize();
  }

  root.addEventListener("keydown", function (ev) {
    var k = ev.key;
    if (gsSlideOpen()) {
      var t = ev.target;
      var typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if (k === "Escape") {
        ev.preventDefault(); ev.stopImmediatePropagation(); gsCloseSlide(); return;
      }
      if (!typing && !galSlide.state.minimized && (k === "ArrowLeft" || k === "ArrowRight")) {
        ev.preventDefault(); ev.stopImmediatePropagation();
        gsStep(k === "ArrowLeft" ? -1 : 1);
        return;
      }
    }
    if (pres.on && k === "Escape") {
      ev.preventDefault(); ev.stopImmediatePropagation();
      gsClose(PRES_KEY);
      stopPresentation();
    }
  }, true);


  /* ---------------- Genealogy of Jesus ---------------- */
  var JESUS_GENEALOGY = {"shared":[{"name":"Adam","ref":"Genesis 1:27; 2:7; Luke 3:38","luke":"Luke 3:38","note":"","major":true},{"name":"Seth","ref":"Genesis 5","luke":"Luke 3:38","note":"","major":false},{"name":"Enos (Enosh)","ref":"Genesis 5","luke":"Luke 3:38","note":"","major":false},{"name":"Cainan","ref":"Genesis 5","luke":"Luke 3:37","note":"","major":false},{"name":"Maleleel (Mahalalel)","ref":"Genesis 5","luke":"Luke 3:37","note":"","major":false},{"name":"Jared","ref":"Genesis 5","luke":"Luke 3:37","note":"","major":false},{"name":"Enoch","ref":"Genesis 5","luke":"Luke 3:37","note":"","major":false},{"name":"Mathusala (Methuselah)","ref":"Genesis 5","luke":"Luke 3:37","note":"","major":false},{"name":"Lamech","ref":"Genesis 5","luke":"Luke 3:36","note":"","major":false},{"name":"Noe (Noah)","ref":"Genesis 5","luke":"Luke 3:36","note":"","major":false},{"name":"Sem (Shem)","ref":"Genesis 5:32; 11:10","luke":"Luke 3:36","note":"","major":false},{"name":"Arphaxad","ref":"Genesis 11:10–26","luke":"Luke 3:36","note":"","major":false},{"name":"Cainan","ref":"Genesis 11:10–26","luke":"Luke 3:36","note":"","major":false},{"name":"Sala (Salah)","ref":"Genesis 11:10–26","luke":"Luke 3:35","note":"","major":false},{"name":"Heber (Eber)","ref":"Genesis 11:10–26","luke":"Luke 3:35","note":"","major":false},{"name":"Phalec (Peleg)","ref":"Genesis 11:10–26","luke":"Luke 3:35","note":"","major":false},{"name":"Ragau (Reu)","ref":"Genesis 11:10–26","luke":"Luke 3:35","note":"","major":false},{"name":"Saruch (Serug)","ref":"Genesis 11:10–26","luke":"Luke 3:35","note":"","major":false},{"name":"Nachor (Nahor)","ref":"Genesis 11:10–26","luke":"Luke 3:34","note":"","major":false},{"name":"Thara (Terah)","ref":"Genesis 11:10–26","luke":"Luke 3:34","note":"","major":false},{"name":"Abraham","ref":"Genesis 11:10–26","luke":"Luke 3:34","note":"","major":true},{"name":"Isaac","ref":"Genesis 21:3; 25:19–26","luke":"Luke 3:34","note":"","major":true},{"name":"Jacob","ref":"Genesis 25:26; 29:35","luke":"Luke 3:34","note":"","major":true},{"name":"Juda (Judah)","ref":"Genesis 29:35; 49:10","luke":"Luke 3:33","note":"","major":true},{"name":"Phares (Perez)","ref":"Genesis 38:29","luke":"Luke 3:33","note":"Son of Judah and Tamar (Matthew 1:3)","major":false},{"name":"Esrom (Hezron)","ref":"Ruth 4:18–19","luke":"Luke 3:33","note":"","major":false},{"name":"Aram (Ram)","ref":"Ruth 4:19","luke":"Luke 3:33","note":"","major":false},{"name":"Aminadab","ref":"Ruth 4:19–20","luke":"Luke 3:33","note":"","major":false},{"name":"Naasson (Nahshon)","ref":"Ruth 4:20","luke":"Luke 3:32","note":"","major":false},{"name":"Salmon","ref":"Ruth 4:20–21","luke":"Luke 3:32","note":"Father of Boaz by Rahab (Matthew 1:5)","major":false},{"name":"Booz (Boaz) & Ruth","ref":"Ruth 4:13–21","luke":"Luke 3:32","note":"Ruth the Moabitess, mother of Obed (Ruth 4:13–17)","major":true},{"name":"Obed","ref":"Ruth 4:17, 21–22","luke":"Luke 3:32","note":"","major":false},{"name":"Jesse","ref":"Ruth 4:22; 1 Samuel 16:11–13","luke":"Luke 3:32","note":"","major":true},{"name":"King David","ref":"1 Samuel 16:13; 2 Samuel 7:12–16","luke":"Luke 3:31","note":"The two Gospel accounts branch here.","major":true}],"left":[{"name":"Solomon","ref":"Matthew 1:6","group":2,"note":"King of Israel; son of David and Bathsheba"},{"name":"Roboam (Rehoboam)","ref":"Matthew 1:7","group":2,"note":"King of Judah"},{"name":"Abia (Abijam)","ref":"Matthew 1:7","group":2,"note":"King of Judah"},{"name":"Asa","ref":"Matthew 1:7","group":2,"note":"King of Judah"},{"name":"Josaphat (Jehoshaphat)","ref":"Matthew 1:8","group":2,"note":"King of Judah"},{"name":"Joram","ref":"Matthew 1:8","group":2,"note":"King of Judah"},{"name":"Ozias (Uzziah)","ref":"Matthew 1:8","group":2,"note":"King of Judah; Matthew passes over several intervening kings (1 Chronicles 3:11–12)"},{"name":"Joatham (Jotham)","ref":"Matthew 1:9","group":2,"note":"King of Judah"},{"name":"Achaz (Ahaz)","ref":"Matthew 1:9","group":2,"note":"King of Judah"},{"name":"Ezekias (Hezekiah)","ref":"Matthew 1:9","group":2,"note":"King of Judah"},{"name":"Manasses (Manasseh)","ref":"Matthew 1:10","group":2,"note":"King of Judah"},{"name":"Amon","ref":"Matthew 1:10","group":2,"note":"King of Judah"},{"name":"Josias (Josiah)","ref":"Matthew 1:10","group":2,"note":"King of Judah"},{"name":"Jechonias (Jeconiah)","ref":"Matthew 1:11","group":2,"note":"King at the carrying away to Babylon; see Jeremiah 22:28–30"},{"name":"Salathiel (Shealtiel)","ref":"Matthew 1:12","group":3,"note":"Born after the carrying away to Babylon"},{"name":"Zorobabel (Zerubbabel)","ref":"Matthew 1:12","group":3,"note":"Led the return from exile and helped rebuild the Temple (Ezra 3:2)"},{"name":"Abiud","ref":"Matthew 1:13","group":3,"note":""},{"name":"Eliakim","ref":"Matthew 1:13","group":3,"note":""},{"name":"Azor","ref":"Matthew 1:13","group":3,"note":""},{"name":"Sadoc (Zadok)","ref":"Matthew 1:14","group":3,"note":""},{"name":"Achim","ref":"Matthew 1:14","group":3,"note":""},{"name":"Eliud","ref":"Matthew 1:14","group":3,"note":""},{"name":"Eleazar","ref":"Matthew 1:15","group":3,"note":""},{"name":"Matthan","ref":"Matthew 1:15","group":3,"note":""},{"name":"Jacob","ref":"Matthew 1:15","group":2,"note":"Father of Joseph in Matthew's account"},{"name":"Joseph, husband of Mary","ref":"Matthew 1:16","group":3,"note":"Legal father of Jesus; Jesus was conceived by the Holy Ghost (Matthew 1:18–25)"},{"name":"Jesus Christ","ref":"Matthew 1:16","group":3,"note":"Born of Mary, the promised Son of David (Matthew 1:16)"}],"right":[{"name":"Nathan","ref":"Luke 3:31","note":"Son of David (2 Samuel 5:14)"},{"name":"Mattatha","ref":"Luke 3:31","note":""},{"name":"Menan","ref":"Luke 3:31","note":""},{"name":"Melea","ref":"Luke 3:31","note":""},{"name":"Eliakim","ref":"Luke 3:30","note":""},{"name":"Jonan","ref":"Luke 3:30","note":""},{"name":"Joseph","ref":"Luke 3:30","note":""},{"name":"Juda (Judah)","ref":"Luke 3:30","note":""},{"name":"Simeon","ref":"Luke 3:30","note":""},{"name":"Levi","ref":"Luke 3:29","note":""},{"name":"Matthat","ref":"Luke 3:29","note":""},{"name":"Jorim","ref":"Luke 3:29","note":""},{"name":"Eliezer","ref":"Luke 3:29","note":""},{"name":"Jose","ref":"Luke 3:29","note":""},{"name":"Er","ref":"Luke 3:28","note":""},{"name":"Elmodam","ref":"Luke 3:28","note":""},{"name":"Cosam","ref":"Luke 3:28","note":""},{"name":"Addi","ref":"Luke 3:28","note":""},{"name":"Melchi","ref":"Luke 3:28","note":""},{"name":"Neri","ref":"Luke 3:27","note":""},{"name":"Salathiel (Shealtiel)","ref":"Luke 3:27","note":"This name also appears in Matthew's list"},{"name":"Zorobabel (Zerubbabel)","ref":"Luke 3:27","note":"This name also appears in Matthew's list"},{"name":"Rhesa","ref":"Luke 3:27","note":""},{"name":"Joanna","ref":"Luke 3:27","note":""},{"name":"Juda (Judah)","ref":"Luke 3:26","note":""},{"name":"Joseph","ref":"Luke 3:26","note":""},{"name":"Semei","ref":"Luke 3:26","note":""},{"name":"Mattathias","ref":"Luke 3:26","note":""},{"name":"Maath","ref":"Luke 3:26","note":""},{"name":"Nagge","ref":"Luke 3:25","note":""},{"name":"Esli","ref":"Luke 3:25","note":""},{"name":"Naum","ref":"Luke 3:25","note":""},{"name":"Amos","ref":"Luke 3:25","note":""},{"name":"Mattathias","ref":"Luke 3:25","note":""},{"name":"Joseph","ref":"Luke 3:24","note":""},{"name":"Janna","ref":"Luke 3:24","note":""},{"name":"Melchi","ref":"Luke 3:24","note":""},{"name":"Levi","ref":"Luke 3:24","note":""},{"name":"Matthat","ref":"Luke 3:24","note":""},{"name":"Heli","ref":"Luke 3:23","note":"Commonly understood as Mary's father, making Joseph his son-in-law"},{"name":"Joseph (as was supposed)","ref":"Luke 3:23","note":"Luke notes that Jesus was regarded as Joseph's son (Luke 3:23)"},{"name":"Mary","ref":"Luke 1:26–38; Luke 2:7","note":"Mother of Jesus. Luke does not repeat her name in 3:23–38; the classic explanation places her between Heli and Jesus.","inferred":true},{"name":"Jesus Christ","ref":"Luke 3:23; Luke 1:35","note":"Son of David according to the flesh, and the Son of God"}]};

  function openJesusGenealogy() {
    var key = "btl-jesus-genealogy";
    var p = createPanel(key, "Genealogy of Jesus: Matthew vs. Luke", { wide: true });
    p.root.classList.add("btl-jg-panel");
    gsRestore(p, false);
    if (p.inited) return Promise.resolve();
    p.inited = true;
    var D = JESUS_GENEALOGY;
    var query = "", view = "tree", fullRoot = false;
    var women = [
      ["Tamar", "Matthew 1:3", "Mother of Phares and Zara by Judah (Genesis 38)."],
      ["Rahab", "Matthew 1:5", "The woman of Jericho who trusted the God of Israel; mother of Boaz (Joshua 2; 6:25)."],
      ["Ruth", "Matthew 1:5", "The faithful Moabitess, wife of Boaz and great-grandmother of David (Ruth 4:13–17)."],
      ["Bathsheba", "Matthew 1:6", "Named by Matthew as “her that had been the wife of Urias”; mother of Solomon (2 Samuel 12:24)."],
      ["Mary", "Matthew 1:16", "The virgin mother of Jesus, who was conceived by the Holy Ghost (Matthew 1:18–23; Luke 1:26–38)."]
    ];
    p.body.innerHTML =
      '<div class="btl-note">Two Gospel accounts, one Savior. Matthew presents Jesus as the promised King, the son of David and of Abraham. Luke traces His human ancestry back through David to Adam, and to God.</div>' +
      '<div class="btl-row"><input type="search" class="btl-input btl-jg-search" placeholder="Search a name (e.g. David, Ruth, Nathan, Zerubbabel)" aria-label="Search the genealogy of Jesus" />' +
      '<select class="btl-select btl-jg-filter" aria-label="Filter genealogy"><option value="all">All names</option><option value="women">Women named by Matthew</option><option value="kings">Kings of Judah</option><option value="both">Names in both branches</option></select></div>' +
      '<div class="btl-row" role="group" aria-label="Genealogy view"><button type="button" class="btl-btn is-active" data-jg-view="tree">Family Tree</button><button type="button" class="btl-btn is-muted" data-jg-view="table">Comparison Table</button><button type="button" class="btl-btn is-muted" data-jg-view="why">Why Do Matthew &amp; Luke Differ?</button></div>' +
      '<div class="btl-meta btl-jg-count" aria-live="polite"></div><div class="btl-jg-content"></div>';
    var content = p.body.querySelector(".btl-jg-content");
    var filter = p.body.querySelector(".btl-jg-filter");

    function norm(s) { return String(s || "").toLowerCase(); }
    function base(n) { return norm(n).replace(/\s*\(.*$/, "").trim(); }
    function both(x) {
      var b = base(x.name);
      if (b === "jesus christ") return true;
      return D.left.some(function (a) { return base(a.name) === b; }) && D.right.some(function (a) { return base(a.name) === b; });
    }
    function match(x) {
      var f = filter.value;
      if (f === "women") return false;
      if (f === "kings" && !(D.left.indexOf(x) >= 0 && /King/.test(x.note || ""))) return false;
      if (f === "both" && !( (D.left.indexOf(x) >= 0 || D.right.indexOf(x) >= 0) && both(x))) return false;
      var q = norm(query).trim();
      return !q || norm([x.name, x.ref, x.luke || "", x.note || ""].join(" ")).indexOf(q) >= 0;
    }
    function filtering() { return !!norm(query).trim() || filter.value !== "all"; }
    function node(x, cls) {
      return '<button type="button" class="btl-jg-node ' + (cls || "") + (x.inferred ? " is-inferred" : "") + '" data-jg-ref="' + esc(x.ref) + '" title="Read ' + esc(x.ref) + '">' +
        '<span class="btl-jg-name">' + esc(x.name) + '</span>' +
        studyPic(cls === "is-woman" ? "btl-jesus-genealogy|woman|" + x.name : "btl-jesus-genealogy|" + x.name + "|" + x.ref) +
        '<span class="btl-jg-ref">' + esc(x.ref) + (x.luke ? ' · ' + esc(x.luke) : '') + '</span>' +
        (x.note ? '<span class="btl-jg-note">' + esc(x.note) + '</span>' : '') + '</button>';
    }
    function womenHtml() {
      var q = norm(query).trim();
      var list = women.filter(function (w) {
        if (filter.value === "kings" || filter.value === "both") return false;
        return !q || norm(w.join(" ")).indexOf(q) >= 0;
      });
      if (!list.length) return "";
      return '<div class="btl-jg-section"><div class="btl-jg-heading">The Women Matthew Names</div><div class="btl-jg-women">' +
        list.map(function (w) { return node({ name: w[0], ref: w[1], note: w[2] }, "is-woman"); }).join("") + '</div></div>';
    }
    function whyHtml() {
      return '<div class="btl-jg-section btl-jg-why"><div class="btl-jg-heading">Why Do Matthew &amp; Luke Differ?</div>' +
        '<p><b>Matthew 1 — the royal, legal line through Joseph.</b> Matthew begins with Abraham and follows David’s son Solomon through the kings of Judah to Joseph, the husband of Mary. By naming Jesus as His son and taking Mary as his wife, Joseph gave Jesus the legal right to the throne of David (Matthew 1:20–25).</p>' +
        '<p><b>Luke 3 — the biological line through Mary.</b> Luke names a different father, Heli, and follows David’s son Nathan all the way back to Adam, “the son of God.” The classic explanation is that Heli was Mary’s father. Luke carefully says Jesus was “as was supposed” the son of Joseph, and the rest of the list traces Mary’s family. This shows that Jesus was truly descended from David according to the flesh (Romans 1:3).</p>' +
        '<p><b>The curse on Jeconiah.</b> Jeremiah 22:30 declared that no descendant of Jeconiah would prosper sitting on the throne of David. Joseph belonged to Jeconiah’s line, but Jesus was not Joseph’s biological son. He was conceived by the Holy Ghost and born of Mary (Matthew 1:18–20; Luke 1:34–35). Through Mary, Jesus descended from David by way of Nathan, not through Jeconiah. Thus He received the legal right to David’s throne through Joseph, while His birth did not come under the curse pronounced on Jeconiah’s offspring.</p>' +
        '<p><b>Other differences.</b> Matthew arranges his list into three sets of fourteen generations (Matthew 1:17) and leaves out some intervening kings, as a comparison with 1 Chronicles 3 shows. Luke gives a fuller list and reads backward in time. Both Gospels agree that Jesus is the Son of David, born of the virgin Mary, and the Christ.</p>' +
        '<p class="btl-meta">Scripture does not explicitly call Heli the father of Mary; this is the widely held classic explanation. Some Christians instead understand Luke as recording Joseph’s legal ancestry in another way. Either reading affirms the same truth about Jesus.</p>' +
        '<div class="btl-row">' + refButtons("Matthew 1:1–17; Luke 3:23–38; Jeremiah 22:28–30; Luke 1:30–35") + '</div></div>';
    }
    function column(list, side) {
      var out = [];
      var lastGroup = 0;
      list.forEach(function (x) {
        if (!match(x)) return;
        if (side === "left" && x.group !== lastGroup) {
          lastGroup = x.group;
          out.push('<div class="btl-jg-group">' + (x.group === 2 ? "Set 2 of 14 · Solomon to Jeconiah and the Babylonian captivity" : "Set 3 · From the Babylonian captivity to Christ") + '</div>');
        }
        out.push(node(x, side === "left" ? "is-matthew" : "is-luke"));
      });
      return out.length ? out.join("") : '<div class="btl-meta">No matching names.</div>';
    }
    function render() {
      var filteringNow = filtering();
      var rootList = D.shared.filter(function (x) { return filteringNow ? match(x) : (fullRoot || x.major); });
      var lc = D.left.filter(match).length, rc = D.right.filter(match).length;
      var sc = D.shared.filter(match).length;
      p.body.querySelector(".btl-jg-count").textContent = filteringNow ?
        (filter.value === "women" ? "Showing the women named in Matthew 1." : "Matches: " + sc + " in the shared root · " + lc + " in Matthew’s branch · " + rc + " in Luke’s branch") :
        "Names follow the KJV, with familiar Old Testament spellings in parentheses. Select a name to read its Scripture.";
      if (view === "why") { content.innerHTML = whyHtml(); wire(); return; }
      var html = "";
      if (view === "tree") {
        if (rootList.length) {
          html += '<div class="btl-jg-section"><div class="btl-jg-heading">Shared Root · Adam to King David</div>' +
            '<div class="btl-jg-root">' + rootList.map(function (x, i) {
              return (i ? '<span class="btl-jg-arrow" aria-hidden="true">→</span>' : '') + node(x, "is-root");
            }).join("") + '</div>';
          if (!filteringNow) html += '<div class="btl-row"><button type="button" class="btl-btn is-muted btl-jg-expand">' + (fullRoot ? "Show main ancestors only" : "Show all " + D.shared.length + " ancestors from Adam to David") + '</button></div>';
          html += '<div class="btl-meta">Matthew’s first set of 14 generations runs from Abraham to David (Matthew 1:2–6, 17). Luke continues before Abraham back to Adam, “the son of God” (Luke 3:34–38).</div></div>';
        }
        html += '<div class="btl-jg-cols">' +
          '<div class="btl-jg-col"><div class="btl-jg-heading is-matthew">Matthew 1 · Royal Legal Line</div><div class="btl-meta">Solomon → Kings of Judah → Jeconiah → Zerubbabel → Joseph, legal father of Jesus</div>' + column(D.left, "left") + '</div>' +
          '<div class="btl-jg-col"><div class="btl-jg-heading is-luke">Luke 3 · Biological Line</div><div class="btl-meta">Nathan → Heli → Mary → Jesus</div>' + column(D.right, "right") + '</div>' +
          '</div>';
        html += '<div class="btl-jg-final">Jesus Christ · Son of David, Son of Abraham, Son of God</div>';
        html += womenHtml();
        html += '<details class="btl-jg-details"><summary>Why Do Matthew &amp; Luke Differ?</summary>' + whyHtml() + '</details>';
      } else {
        html += '<div class="btl-jg-section"><div class="btl-mp-table-wrap"><table class="btl-mp-table btl-jg-table"><thead><tr><th></th><th>Matthew 1</th><th>Luke 3</th></tr></thead><tbody>' +
          '<tr><td>Line traced</td><td>Royal, legal line through Joseph</td><td>Biological line through Mary</td></tr>' +
          '<tr><td>Son of David</td><td>Solomon</td><td>Nathan</td></tr>' +
          '<tr><td>Direction</td><td>Forward, from Abraham to Jesus</td><td>Backward, from Jesus to Adam and God</td></tr>' +
          '<tr><td>Emphasis</td><td>Jesus, the promised King and Messiah</td><td>Jesus, the Savior of all mankind</td></tr>' +
          '</tbody></table></div></div>';
        if (rootList.length) {
          html += '<div class="btl-jg-section"><div class="btl-jg-heading">Shared Root · Adam to King David</div><div class="btl-mp-table-wrap"><table class="btl-mp-table btl-jg-table"><thead><tr><th>Name</th><th>Scripture</th></tr></thead><tbody>' +
            (filteringNow ? rootList : D.shared).map(function (x) { return '<tr><td>' + esc(x.name) + studyPic("btl-jesus-genealogy|" + x.name + "|" + x.ref) + '</td><td>' + esc(x.ref) + ' · ' + esc(x.luke) + '</td></tr>'; }).join("") +
            '</tbody></table></div></div>';
        }
        var L = D.left.filter(match), R = D.right.filter(match);
        html += '<div class="btl-jg-section"><div class="btl-jg-heading">From King David to Jesus</div><div class="btl-mp-table-wrap"><table class="btl-mp-table btl-jg-table"><thead><tr><th>#</th><th>Matthew 1 · Solomon</th><th>Luke 3 · Nathan</th></tr></thead><tbody>';
        for (var i = 0; i < Math.max(L.length, R.length); i++) {
          html += '<tr><td>' + (i + 1) + '</td><td>' + (L[i] ? node(L[i], "is-matthew") : "") + '</td><td>' + (R[i] ? node(R[i], "is-luke") : "") + '</td></tr>';
        }
        if (!L.length && !R.length) html += '<tr><td colspan="3">No matching names in either branch.</td></tr>';
        html += '</tbody></table></div></div>' + womenHtml();
      }
      content.innerHTML = html;
      wire();
    }
    function wire() {
      wireRefButtons(content);
      content.querySelectorAll("[data-jg-ref]").forEach(function (b) {
        b.addEventListener("click", function () { openVerseRef(b.getAttribute("data-jg-ref")); });
      });
      var ex = content.querySelector(".btl-jg-expand");
      if (ex) ex.addEventListener("click", function () { fullRoot = !fullRoot; render(); });
    }
    p.body.querySelector(".btl-jg-search").addEventListener("input", function (ev) {
      query = ev.target.value;
      if (view === "why") setView("tree"); else render();
    });
    filter.addEventListener("change", function () { if (view === "why") setView("tree"); else render(); });
    function setView(v) {
      view = v;
      p.body.querySelectorAll("[data-jg-view]").forEach(function (b) {
        var on = b.getAttribute("data-jg-view") === v;
        b.classList.toggle("is-active", on);
        b.classList.toggle("is-muted", !on);
      });
      render();
    }
    p.body.querySelectorAll("[data-jg-view]").forEach(function (b) {
      b.addEventListener("click", function () { setView(b.getAttribute("data-jg-view")); });
    });
    render();
    return Promise.resolve();
  }

  /* =========================================================================
   * ExtraLayers Loader Integration
   * ========================================================================= */
  function addLayer(Lr, s, api) {
    viewerRef = (api && api.viewer) || root.viewer || viewerRef;
    var key = Lr.key;
    var prom;
    if (key === "btl-kings-prophets") prom = openKingsProphets();
    else if (key === "btl-parallel-timeline") prom = openParallelTimeline();
    else if (key === "btl-genealogy") prom = openGenealogy();
    else if (key === "btl-distance") prom = openDistanceCalc();
    else if (key === "btl-elevation") prom = openElevationProfile();
    else if (key === "btl-smart-search") prom = openSmartSearch();
    else if (key === "btl-guided-stories") prom = openGuidedStories();
    else if (key === "btl-tabernacle-priesthood") prom = openTabernacle();
    else if (key === "btl-messianic-prophecies") prom = openMessianic();
    else if (key === "btl-revelation-ot-roots") prom = openRevOtRoots();
    else if (key === "btl-seven-churches-compare") prom = openSevenChurchesCompare();
    else if (key === "btl-image-gallery") prom = openImageGallery();
    else if (key === "btl-presentation-mode") prom = startPresentation();
    else if (key === "btl-jesus-genealogy") prom = openJesusGenealogy();
    else prom = Promise.resolve();

    return prom.then(function () {
      return { toolKey: key, count: 1 };
    });
  }

  function removeLayer(Lr) {
    var key = Lr.key;
    if (key === "btl-image-gallery") gsCloseSlide();
    if (key === "btl-presentation-mode") stopPresentation();
    if (key === "btl-kings-prophets" && kpTimer) { clearInterval(kpTimer); kpTimer = null; }
    if (key === "btl-guided-stories") { if (gsTimer) { clearInterval(gsTimer); gsTimer = null; } if (root.GBH_SPEAK && root.GBH_SPEAK.stop) root.GBH_SPEAK.stop(); }
    hidePanel(key);
  }

  var loader = { add: addLayer, remove: removeLayer };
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

  root.GsaBibleTools = {
    kind: KIND,
    layers: LAYER_DEFS,
    open: function (key) {
      if (root.GsaExtraLayers && root.GsaExtraLayers.setActive) {
        root.GsaExtraLayers.setActive(key, true);
      }
    }
  };
})(window);
