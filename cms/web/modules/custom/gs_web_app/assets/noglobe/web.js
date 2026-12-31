/* noglobe.app Website View. */
(function () {
  "use strict";
  var M = window.NG2D, V = document.body.dataset.version || "";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function button(text, cls, fn) {
    var b = el("button", cls || "btn", text); b.type = "button";
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  var ICONS = {
    horizon: '<path d="M2 15h20M5 15a7 7 0 0 1 14 0M12 3v2M4 7l1.5 1.5M20 7l-1.5 1.5M3 19h18"/>',
    sky: '<path d="M12 3l2.5 5.5L20 9l-4.2 4 1.2 6L12 16l-5 3 1.2-6L4 9l5.5-.5z"/>',
    maps: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"/>',
    motion: '<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="8" ry="3.5"/><path d="M12 2v20"/>'
  };
  var GROUPS = [
    { id: "horizon", title: "Horizon, light and distance", items: [
      ["fe-sightline", "LINE OF SIGHT OVER WATER", "Aim a light or laser across water, or send the schooner Te Vega away from shore. Adjust heights, distance and refraction.", "The schooner Te Vega on the open ocean"],
      ["fe-chicago", "CHICAGO SKYLINE FROM MICHIGAN", "Compare clear and hazy views of Chicago across Lake Michigan, changing the observer's height and the refraction.", "Chicago skyline seen across Lake Michigan"],
      ["fe-bedford", "BEDFORD LEVEL", "Repeat the observations along six miles of the Old Bedford River and compare the two historical sighting setups.", "Straight stretch of the Old Bedford River through flat fens"],
      ["fe-balloon", "BALLOONS & GPS", "Raise a balloon to see how far the horizon lies, how much it dips and how it appears to a camera, with GPS satellite coverage.", "High-altitude balloon above clouds and the distant horizon"],
      ["fe-eratosthenes", "ERATOSTHENES SHADOWS", "Choose any two cities and a date to compare noon Sun angles and the shadows cast by vertical sticks.", "Vertical rod casting a shadow in an ancient Egyptian courtyard"],
      ["fe-ruler", "DISTANCE RULER", "Measure between two cities or airports and calculate the speed each distance would require for a scheduled flight.", "Navigation dividers and a ruler on an old map"]
    ]},
    { id: "sky", title: "Sun, Moon and stars", items: [
      ["fe-stars", "STAR TRAILS", "See which way the stars circle from a place in the north and from a place in the south, over an exposure you choose.", "Circular star trails around the North Star"],
      ["fe-polaris", "POLARIS ALTITUDE", "Tap any latitude to find the height of Polaris and see where the North Star drops below the horizon.", "Polaris above a northern lake with a sextant"],
      ["fe-antarctic", "24-HOUR ANTARCTIC SUN", "Play through the year to follow the Sun at the South Pole and compare daylight in both models.", "Low Sun over the Antarctic ice"],
      ["fe-eclipse", "LUNAR ECLIPSE", "Animate lunar eclipses from 2021 to 2030 as the Moon passes through Earth's shadow, and see where each was visible.", "Copper-red Moon during a total lunar eclipse"],
      ["seasons", "SEASONS", "Move along a year timeline to compare observed daylight and darkness with the flat model's circular spotlight.", "Valley landscape passing through spring, summer, autumn and winter"],
      ["fe-spotlights", "SUN AND MOON SPOTLIGHTS", "Find where the Sun and Moon are directly overhead and follow the day and night boundary as the clock changes.", "Sun and Moon together above a wide plain at twilight"]
    ]},
    { id: "maps", title: "Maps, travel and motion", items: [
      ["fe-airmap", "1943 AIR MAP OF THE WORLD", "Lay the 1943 air map over the disc, change its opacity, and tap a red airline line to compare distances.", "1943 polar air map with red airline routes"],
      ["fe-gleason", "GLEASON'S 1892 MAP", "Overlay Gleason's flat map of the world and fade it to compare its coastlines with the modern disc.", "Gleason's polar map of the world"],
      ["fe-rim", "ANTARCTIC RIM", "Trace the Antarctic coast and ice edge around the outer ring of the disc.", "Antarctic ice shelf meeting the Southern Ocean"],
      ["flight-paths", "GLOBAL AIRLINE ROUTES", "Explore scheduled nonstop airline routes. Filter by region or airport and select a route for its distance and airlines.", "Passenger airplanes at a busy international airport"],
      ["fe-south-flights", "SOUTHERN FLIGHT TIMES", "Compare scheduled nonstop flights across the southern hemisphere with distances measured on the globe and on the flat disc.", "View from an airplane wing over a southern coastline"],
      ["fe-foucault", "FOUCAULT PENDULUM", "Pick a latitude to see how fast and in which direction a swinging pendulum appears to rotate.", "Brass Foucault pendulum hanging in a domed hall"],
      ["fe-gyro", "GYROSCOPE", "Run a gyroscope, change the time speed and watch its drift at the latitude you select.", "Brass gyroscope spinning within gimbal rings"],
      ["board", "MESSAGE BOARD", "Read discussion pins from everyone, join a conversation, or tap the map to start a topic at that spot.", "Wooden community notice board with pinned notes"]
    ]}
  ];
  var LAYERS = {}, ORDER = [];
  GROUPS.forEach(function (g) {
    g.items.forEach(function (it) {
      LAYERS[it[0]] = { key: it[0], title: it[1], desc: it[2], alt: it[3], group: g.id, img: "/web-view/img/" + it[0] + ".webp?v=" + V };
      ORDER.push(it[0]);
    });
  });
  function titleCase(s) {
    if (s === "GLEASON'S 1892 MAP") return "Gleason's 1892 Map";
    if (s === "BALLOONS & GPS") return "Balloons & GPS";
    return s.toLowerCase().replace(/(^|\s)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); })
      .replace(/\b(Of|The|From|And|Over)\b/g, function (w) { return w.toLowerCase(); });
  }
  function isOn(k) { return window.GsaMap.isOn(k); }
  function set(k, on) { window.GsaMap.setLayer(k, on); }

  // ------------------------------------------------------------ custom layers
  var custom = $("custom-panel");
  var flights = { on: false, pack: null, region: "", hubs: false, tier: 1, airport: "", selected: null, paths: null, shown: [] };
  var boardOn = false;

  function flightFilter(r) {
    var p = flights.pack, a = p.airports[r.ia], b = p.airports[r.ib];
    if (flights.region && a.cont !== flights.region && b.cont !== flights.region) return false;
    if (flights.hubs && !(r.flags & 2)) return false;
    if (flights.airport) {
      var q = flights.airport.toLowerCase();
      var hay = (a.iata + " " + a.city + " " + a.name + " | " + b.iata + " " + b.city + " " + b.name).toLowerCase();
      if (hay.indexOf(q) < 0) return false;
      return true;
    }
    return r.tier <= flights.tier;
  }
  function rebuildFlights() {
    if (!flights.pack) return;
    var p = flights.pack, FP = window.GsaFlightPaths, paths = {};
    flights.shown = p.routes.filter(flightFilter);
    flights.shown.forEach(function (r) {
      var key = FP.routeColorKey(r) || "OT";
      if (!paths[key]) paths[key] = new Path2D();
      r.segs.forEach(function (seg) {
        var pts = [];
        for (var i = 0; i < seg.length; i += 2) pts.push({ lon: seg[i], lat: seg[i + 1] });
        M.addGeoLine(paths[key], pts, false);
      });
    });
    flights.paths = paths;
    M.request();
  }
  function routePath(r) {
    var path = new Path2D();
    r.segs.forEach(function (seg) {
      var pts = [];
      for (var i = 0; i < seg.length; i += 2) pts.push({ lon: seg[i], lat: seg[i + 1] });
      M.addGeoLine(path, pts, false);
    });
    return path;
  }
  M.extraDraw.push(function () {
    if (!flights.on || !flights.paths) return;
    var pal = window.GsaFlightPaths.palette;
    Object.keys(flights.paths).forEach(function (k) {
      M.strokePath(flights.paths[k], (pal[k] || pal.OT)[1], 1.1);
    });
    if (flights.selected) M.strokePath(routePath(flights.selected), "#ffffff", 3.2);
  });

  function airportText(a) { return a.iata + " — " + (a.city || a.name) + (a.cc ? ", " + a.cc : ""); }
  function selectRoute(r) {
    flights.selected = r;
    var box = $("flight-detail");
    if (box) {
      box.textContent = "";
      if (r) {
        var p = flights.pack, a = p.airports[r.ia], b = p.airports[r.ib];
        box.appendChild(el("h3", "", a.iata + " – " + b.iata));
        var dl = el("dl", "facts");
        var flat = window.GsaFlatEarthTests.api.geom.flatDistance(a, b) / 1000;
        var airlines = r.al.map(function (i) { return p.airlines[i]; });
        var names = airlines.map(function (x) { return typeof x === "string" ? x : (x && (x.name || x[0])) || ""; }).filter(Boolean);
        [
          ["From", a.name + " (" + a.city + ", " + a.cc + ")"],
          ["To", b.name + " (" + b.city + ", " + b.cc + ")"],
          ["Globe distance", r.km.toLocaleString("en-US") + " km (" + Math.round(r.km * .621371).toLocaleString("en-US") + " mi)"],
          ["Flat disc distance", Math.round(flat).toLocaleString("en-US") + " km (" + Math.round(flat * .621371).toLocaleString("en-US") + " mi)"],
          ["Direction", (r.flags & 1) ? "One way" : "Both ways"],
          ["Airlines", names.length ? names.join(", ") + (r.extra ? ", and " + r.extra + " more" : "") : "Not listed"]
        ].forEach(function (row) { dl.appendChild(el("dt", "", row[0])); dl.appendChild(el("dd", "", row[1])); });
        box.appendChild(dl);
      }
    }
    M.request();
  }
  function field(label, input) {
    var l = el("label", "custom-field");
    l.appendChild(el("span", "", label)); l.appendChild(input);
    return l;
  }
  function selectEl(options, value, fn, id) {
    var s = el("select"); if (id) s.id = id;
    options.forEach(function (o) { var op = el("option", "", o[1]); op.value = o[0]; s.appendChild(op); });
    s.value = String(value);
    s.addEventListener("change", function () { fn(s.value); });
    return s;
  }

  function resetCustom() {
    var keep = Array.prototype.filter.call(custom.children, function (n) {
      return n.classList.contains("ng-extra-head") || n.classList.contains("ng-resize");
    });
    custom.textContent = "";
    keep.forEach(function (n) { custom.appendChild(n); });
  }
  function renderFlights() {
    resetCustom();
    custom.dataset.layer = "flight-paths";
    var head = el("div", "custom-head");
    head.appendChild(el("h3", "", "GLOBAL AIRLINE ROUTES"));
    custom.appendChild(head);
    var body = el("div", "custom-body");
    custom.appendChild(body);
    if (!flights.pack) { body.appendChild(el("p", "muted", "Loading airline routes…")); return; }
    body.appendChild(el("p", "muted", "Scheduled nonstop routes. Tap a line on the disc or choose a route from the list."));
    var region = selectEl([["", "All regions"], ["AF", "Africa"], ["AS", "Asia"], ["EU", "Europe"], ["NA", "North America"], ["SA", "South America"], ["OC", "Oceania"], ["AN", "Antarctica"]], flights.region,
      function (v) { flights.region = v; update(); }, "flight-region");
    var tier = selectEl([["1", "Top 50 airports"], ["2", "Top 100 airports"], ["3", "Top 200 airports"], ["4", "Top 500 airports"], ["5", "All routes"]], flights.tier,
      function (v) { flights.tier = Number(v); update(); }, "flight-tier");
    var airport = el("input"); airport.type = "search"; airport.id = "flight-airport"; airport.placeholder = "Airport code, city or airport name"; airport.value = flights.airport;
    var hubs = el("input"); hubs.type = "checkbox"; hubs.id = "flight-hubs"; hubs.checked = flights.hubs;
    body.appendChild(field("Region", region));
    body.appendChild(field("Show", tier));
    body.appendChild(field("Airport or city", airport));
    body.appendChild(field("Major hubs only", hubs));
    var count = el("p", "custom-count"); count.id = "flight-count"; body.appendChild(count);
    var legend = el("div", "flight-legend");
    Object.keys(window.GsaFlightPaths.palette).forEach(function (k) {
      if (k === "OT") return;
      var p = window.GsaFlightPaths.palette[k], s = el("span"), i = el("i");
      i.style.background = p[1]; s.appendChild(i); s.appendChild(document.createTextNode(p[0])); legend.appendChild(s);
    });
    body.appendChild(legend);
    var detail = el("div", "flight-detail"); detail.id = "flight-detail"; body.appendChild(detail);
    var list = el("div", "route-list"); list.id = "route-list"; body.appendChild(list);
    function update() {
      rebuildFlights();
      count.textContent = flights.shown.length.toLocaleString("en-US") + " of " + flights.pack.routes.length.toLocaleString("en-US") + " routes shown";
      list.textContent = "";
      flights.shown.slice(0, 40).forEach(function (r) {
        var a = flights.pack.airports[r.ia], b = flights.pack.airports[r.ib];
        var row = button("", "route-row", function () { selectRoute(r); });
        row.appendChild(el("span", "", airportText(a) + " → " + airportText(b)));
        row.appendChild(el("small", "", r.km.toLocaleString("en-US") + " km"));
        list.appendChild(row);
      });
      if (!flights.shown.length) list.appendChild(el("p", "muted", "No routes match these filters."));
      selectRoute(flights.selected && flights.shown.indexOf(flights.selected) >= 0 ? flights.selected : null);
    }
    var timer;
    airport.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () { flights.airport = airport.value.trim(); update(); }, 180);
    });
    hubs.addEventListener("change", function () { flights.hubs = hubs.checked; update(); });
    update();
  }

  M.clickHooks.push(function (pos) {
    if (!flights.on || !flights.pack || boardOn) return false;
    var best = null, bestD = 10;
    flights.shown.forEach(function (r) {
      r.segs.forEach(function (seg) {
        for (var i = 2; i < seg.length; i += 2) {
          var a = M.toScreen(M.project(seg[i - 2], seg[i - 1]));
          var b = M.toScreen(M.project(seg[i], seg[i + 1]));
          if (Math.min(a.x, b.x) > pos.x + 10 || Math.max(a.x, b.x) < pos.x - 10 || Math.min(a.y, b.y) > pos.y + 10 || Math.max(a.y, b.y) < pos.y - 10) continue;
          var dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
          var t = len ? Math.max(0, Math.min(1, ((pos.x - a.x) * dx + (pos.y - a.y) * dy) / len)) : 0;
          var d = Math.hypot(pos.x - (a.x + t * dx), pos.y - (a.y + t * dy));
          if (d < bestD) { bestD = d; best = r; }
        }
      });
    });
    if (best) {
      showCustom("flight-paths");
      selectRoute(best);
      return true;
    }
    return false;
  });

  function renderBoard() {
    resetCustom();
    custom.dataset.layer = "board";
    var head = el("div", "custom-head");
    head.appendChild(el("h3", "", "MESSAGE BOARD"));
    custom.appendChild(head);
    var body = el("div", "custom-body"); custom.appendChild(body);
    body.appendChild(el("p", "muted", "Tap a pin on the disc to read its topic, or tap an empty spot to start a topic there."));
    body.appendChild(button("Open all discussions", "btn primary", function () { if (window.GsaBoard) window.GsaBoard.open(); }));
    var list = el("div", "route-list"); list.id = "board-list"; body.appendChild(list);
    fetch("/api/board/pins").then(function (r) { return r.json(); }).then(function (j) {
      var pins = j.pins || [];
      if (!pins.length) { list.appendChild(el("p", "muted", "No discussion pins yet.")); return; }
      pins.forEach(function (p) {
        var row = button("", "route-row", function () {
          var pt = M.project(p.lon, p.lat);
          M.view.cx = pt.x; M.view.cy = pt.y; M.view.half = M.RIM / 3; M.orient();
          if (window.GsaBoard) window.GsaBoard.openPin(p.id);
        });
        row.appendChild(el("span", "", p.title || "Discussion"));
        row.appendChild(el("small", "", M.formatLL(p)));
        list.appendChild(row);
      });
    }).catch(function () { list.appendChild(el("p", "muted", "The message board could not be loaded.")); });
  }

  var customWanted = "";
  function showCustom(k) {
    if (k === "flight-paths" && flights.on) {
      if (custom.dataset.layer !== k || !custom.firstChild) renderFlights();
    } else if (k === "board" && boardOn) {
      if (custom.dataset.layer !== k || !custom.firstChild) renderBoard();
    } else return;
    customWanted = k;
    custom.hidden = false;
    // Hide other panels while keeping their map layers available.
    var t = $("gsa-fe-test-card");
    if (t) t.classList.add("panel-displaced");
    var s = $("gsa-seasons");
    if (s) s.classList.add("panel-displaced");
    syncPanels();
  }
  function hideCustom() {
    custom.hidden = true; customWanted = "";
    ["gsa-fe-test-card", "gsa-seasons"].forEach(function (id) { var n = $(id); if (n) n.classList.remove("panel-displaced"); });
    syncPanels();
  }

  window.GsaFlatLayers.register("flight-paths", {
    on: function () {
      flights.on = true; M.reset();
      renderFlights(); showCustom("flight-paths");
      window.GsaFlightPaths.loadPack().then(function (p) {
        flights.pack = p;
        if (flights.on) { renderFlights(); showCustom("flight-paths"); }
      }).catch(function () {
        if (flights.on) { custom.querySelector(".custom-body").textContent = "Airline routes could not be loaded. Turn the layer off and on to try again."; }
      });
    },
    off: function () {
      flights.on = false; flights.selected = null;
      if (customWanted === "flight-paths") { custom.dataset.layer = ""; hideCustom(); if (boardOn) showCustom("board"); }
      M.request();
    }
  });
  // flight-paths.js registers its own handler when the document is ready; keep the 2D one.
  var flightHandler = null;
  var originalRegister = window.GsaFlatLayers.register;
  window.GsaFlatLayers.register = function (k, h) {
    if (k === "flight-paths" && flightHandler) return;
    if (k === "flight-paths") flightHandler = h;
    return originalRegister(k, h);
  };
  flightHandler = true;

  window.GsaFlatLayers.register("board", {
    on: function () { boardOn = true; renderBoard(); showCustom("board"); },
    off: function () {
      boardOn = false;
      if (customWanted === "board") { custom.dataset.layer = ""; hideCustom(); if (flights.on) showCustom("flight-paths"); }
      M.request();
    }
  });

  // ------------------------------------------------------------ build lists and cards
  var category = "all";
  function icon(group) {
    return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[group] || ICONS.maps) + "</svg>";
  }
  function globeUrl(k) { return "/app/globe/?splash=0&welcome=0&on=" + encodeURIComponent(k); }
  function noglobePresentation(k) {
    var L = LAYERS[k];
    if (!L) return null;
    return { id: k, title: titleCase(L.title), fallback: function () {
      return { title: titleCase(L.title), desc: L.desc, image: L.img, globeUrl: globeUrl(k) };
    } };
  }

  var navItems = [["all", "All"], ["horizon", "Horizon & distance"], ["sky", "Sun, Moon & stars"], ["maps", "Maps, travel & motion"]];
  navItems.forEach(function (n) {
    var b = button(n[1], "nav-link", function () { category = n[0]; filter(); });
    b.dataset.category = n[0];
    $("nav").appendChild(b);
  });
  var mapNav = el("a", "nav-link", "2D disc"); mapNav.href = "#workspace"; $("nav").appendChild(mapNav);

  ORDER.forEach(function (k) {
    var L = LAYERS[k];
    var b = button("", "layer-toggle", function () {
      var on = !isOn(k);
      activate(k, on, false);
    });
    b.dataset.layerToggle = k;
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("role", "switch");
    b.setAttribute("aria-checked", "false");
    b.innerHTML = '<span class="layer-icon">' + icon(L.group) + '</span>';
    b.appendChild(el("span", "layer-name", titleCase(L.title)));
    b.appendChild(el("span", "switch"));
    $("layer-list").appendChild(b);
  });

  GROUPS.forEach(function (g) {
    var sec = el("section", "catalog-section"); sec.id = "cat-" + g.id; sec.dataset.group = g.id;
    var h = el("div", "section-head"); h.appendChild(el("h2", "", g.title)); sec.appendChild(h);
    var grid = el("div", "cards");
    g.items.forEach(function (it) {
      var L = LAYERS[it[0]];
      if (L.key === "board") return; // Discussions are available beside the map.
      var card = el("article", "card"); card.dataset.card = L.key;
      var pic = button("", "card-image", function () { activate(L.key, true, true); });
      pic.setAttribute("aria-label", "Open " + titleCase(L.title));
      var img = el("img"); img.src = L.img; img.alt = L.alt; img.width = 960; img.height = 600; img.loading = "lazy"; img.decoding = "async";
      pic.appendChild(img); card.appendChild(pic);
      var body = el("div", "card-body");
      body.appendChild(el("h3", "", titleCase(L.title)));
      body.appendChild(el("p", "", L.desc));
      card.appendChild(body);
      var actions = el("div", "card-actions");
      var play = button("Play in 2D", "btn primary", function () { activate(L.key, true, true); });
      play.dataset.play = L.key;
      var gl = el("a", "btn", "Open in 3D"); gl.href = globeUrl(L.key);
      actions.appendChild(play); actions.appendChild(gl);
      if (window.GSLaunchPresentation) actions.appendChild(window.GSLaunchPresentation.create(noglobePresentation(L.key)));
      card.appendChild(actions);
      grid.appendChild(card);
    });
    sec.appendChild(grid);
    $("catalog").appendChild(sec);
  });

  function filter() {
    var q = $("search").value.trim().toLowerCase(), total = 0;
    document.querySelectorAll(".catalog-section").forEach(function (sec) {
      var n = 0;
      sec.querySelectorAll(".card").forEach(function (c) {
        var L = LAYERS[c.dataset.card];
        var show = (category === "all" || category === L.group) && (!q || (L.title + " " + L.desc).toLowerCase().indexOf(q) >= 0);
        c.hidden = !show; if (show) n++;
      });
      sec.hidden = !n; total += n;
    });
    $("no-results").hidden = total > 0;
    document.querySelectorAll("[data-category]").forEach(function (b) {
      var on = b.dataset.category === category;
      b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  $("search").addEventListener("input", filter);
  $("search-form").addEventListener("submit", function (e) { e.preventDefault(); filter(); });

  function scrollToWork() {
    var w = $("workspace");
    w.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }
  function activate(k, on, scroll) {
    if (!LAYERS[k]) return;
    if (on) {
      if (scroll && window.GSMapControls && window.GSMapControls.reopenForPlay) window.GSMapControls.reopenForPlay();
      // Keep one main panel in view; historical maps, airline routes and the board can overlap.
      if (k === "seasons") {
        var active = window.GsaFlatEarthTests.active();
        if (active && active !== "fe-gleason" && active !== "fe-airmap") set(active, false);
      }
      if (k === "flight-paths" || k === "board") {
        if (k === "flight-paths" || k === "board") {
          // Preserve other overlays.
        }
      } else {
        hideCustom();
      }
      set(k, true);
      if (k === "flight-paths" || k === "board") showCustom(k);
      var panel = k === "seasons" ? $("gsa-seasons") : (k === "flight-paths" || k === "board") ? custom : $("gsa-fe-test-card");
      if (panel) restorePanel(panel);
      try { history.replaceState(null, "", location.pathname + "?on=" + encodeURIComponent(k)); } catch (e) {}
      $("open-globe").href = globeUrl(k);
      if (scroll) scrollToWork();
    } else {
      set(k, false);
    }
    sync();
  }

  function sync() {
    var n = 0;
    document.querySelectorAll(".layer-toggle").forEach(function (b) {
      var on = isOn(b.dataset.layerToggle);
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.classList.toggle("is-on", on);
      if (on) n++;
    });
    document.querySelectorAll(".card").forEach(function (c) {
      var on = isOn(c.dataset.card);
      c.classList.toggle("is-on", on);
      var p = c.querySelector("[data-play]");
      p.textContent = on ? "View in 2D" : "Play in 2D";
    });
    if ($("clear-layers").hidden !== !n) $("clear-layers").hidden = !n;
    var pins = $("feed-pins");
    if (pins) {
      var pinsOn = isOn("board");
      if (pins.getAttribute("aria-pressed") !== String(pinsOn)) pins.setAttribute("aria-pressed", String(pinsOn));
      var pinsText = pinsOn ? "Hide discussion pins" : "Show discussion pins on map";
      if (pins.textContent !== pinsText) pins.textContent = pinsText;
    }
    syncPanels();
    syncNoglobePresentation();
    chips();
    M.request();
  }
  function chips() {
    if (!window.GSActiveChips) return;
    var on = ORDER.filter(function (k) { return LAYERS[k] && isOn(k); });
    window.GSActiveChips.update({anchor: "#workspace .workspace-body",
      items: on.map(function (k) { return {id: k, name: titleCase(LAYERS[k].title)}; }),
      off: function (k) { activate(k, false, false); },
      clear: function () { on.forEach(function (k) { activate(k, false, false); }); }});
  }
  function syncNoglobePresentation() {
    var P = window.GSLaunchPresentation;
    if (!P) return;
    var test = $("gsa-fe-test-card"), seasons = $("gsa-seasons");
    if (test) P.keep(test, function () {
      var k = window.GsaFlatEarthTests && window.GsaFlatEarthTests.active ? window.GsaFlatEarthTests.active() : null;
      return k ? noglobePresentation(k) : null;
    });
    if (seasons) P.keep(seasons, function () { return noglobePresentation("seasons"); });
    if (typeof custom !== "undefined" && custom) P.keep(custom, function () {
      return custom.dataset.layer ? noglobePresentation(custom.dataset.layer) : null;
    });
  }
  function syncPanels() {
    var any = false;
    ["gsa-fe-test-card", "gsa-seasons", "custom-panel"].forEach(function (id) {
      var p = $(id);
      if (p && !p.hidden && !p.classList.contains("panel-displaced") && !p.classList.contains("is-floating")) any = true;
    });
    if ($("panel-empty").hidden !== any) $("panel-empty").hidden = any;
  }

  // ------------------------------------------------------------ popups
  var z = 100;
  function placeFloating(p) {
    var r = p.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var w = Math.min(vw - 16, Math.max(300, Math.min(r.width || 560, 720)));
    var h = Math.min(vh - 16, Math.max(320, Math.min(r.height || 560, vh - 60)));
    if (vw < 700) w = vw - 16;
    p.classList.add("is-floating");
    p.style.setProperty("width", w + "px");
    p.style.setProperty("height", h + "px");
    p.style.setProperty("left", Math.max(8, (vw - w) / 2) + "px");
    p.style.setProperty("top", Math.max(8, (vh - h) / 2) + "px");
    p.style.setProperty("z-index", String(++z));
    syncPanels();
    setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 30);
  }
  function clearGeometry(p) {
    ["left", "top", "width", "height", "right", "bottom", "z-index", "transform"].forEach(function (k) { p.style.removeProperty(k); });
  }
  function dock(p) {
    if (p._ngFull) toggleFull(p);
    if (p.classList.contains("ng-min")) minimize(p);
    p.classList.remove("is-floating", "ng-min");
    clearGeometry(p);
    syncPanels();
    setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 30);
  }
  function restorePanel(p) {
    if (p.classList.contains("ng-min")) minimize(p);
    if (p.id === "gsa-fe-test-card" && p.classList.contains("is-min")) {
      var h = p.querySelector(".gs-fet-title"); if (h) h.click();
    }
    if (p.id === "gsa-seasons" && window.GsaFlatEarthSeasons.isMinimized()) window.GsaFlatEarthSeasons.restore();
  }
  function toggleFull(p) {
    if (!p.classList.contains("is-floating")) placeFloating(p);
    var b = p.querySelector('[data-win="full"]');
    if (!p._ngFull) {
      if (p.classList.contains("ng-min")) minimize(p);
      p._ngSaved = p.getAttribute("style") || "";
      p._ngFull = true;
      p.classList.remove("ng-min");
      p.classList.add("ng-full");
      p.style.setProperty("left", "0");
      p.style.setProperty("top", "0");
      p.style.setProperty("width", "100vw");
      p.style.setProperty("height", CSS.supports("height", "100svh") ? "100svh" : "100%");
      p.style.setProperty("z-index", "2147483000");
    } else {
      p._ngFull = false;
      p.classList.remove("ng-full");
      p.setAttribute("style", p._ngSaved || "");
    }
    if (b) {
      b.setAttribute("aria-label", p._ngFull ? "Exit full screen" : "Full screen");
      b.title = p._ngFull ? "Exit full screen" : "Full screen";
      b.setAttribute("aria-pressed", p._ngFull ? "true" : "false");
    }
    setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 30);
  }
  function minimize(p) {
    if (p._ngFull) toggleFull(p);
    var min = p.classList.toggle("ng-min");
    if (min) {
      p._ngMinHeight = p.style.getPropertyValue("height");
      p.style.setProperty("height", "auto");
    } else if (p._ngMinHeight) {
      p.style.setProperty("height", p._ngMinHeight);
      p._ngMinHeight = "";
    } else {
      p.style.removeProperty("height");
    }
    var b = p.querySelector('[data-win="min"]');
    if (b) {
      var on = p.classList.contains("ng-min");
      b.setAttribute("aria-label", on ? "Restore window" : "Minimize window");
      b.title = on ? "Restore window" : "Minimize window";
    }
  }

  function enhance(p, opts) {
    if (!p || p._ngEnhanced) return;
    p._ngEnhanced = true;
    p.classList.add("ng-window");
    var head = opts.head;
    if (!head) {
      head = el("div", "ng-extra-head");
      head.appendChild(el("strong", "", opts.title || "Window"));
      p.insertBefore(head, p.firstChild);
    }
    head.classList.add("ng-drag");
    var controls = el("div", "ng-controls");
    function ctl(kind, text, label, fn) {
      var b = button(text, "ng-ctl", function (e) { e.stopPropagation(); fn(); });
      b.dataset.win = kind; b.setAttribute("aria-label", label); b.title = label;
      controls.appendChild(b); return b;
    }
    if (opts.dockable) {
      var pop = ctl("pop", "⧉", "Pop out window", function () {
        if (p.classList.contains("is-floating")) dock(p); else placeFloating(p);
        pop.setAttribute("aria-label", p.classList.contains("is-floating") ? "Dock window" : "Pop out window");
        pop.title = pop.getAttribute("aria-label");
      });
    }
    ctl("min", "—", "Minimize window", function () { minimize(p); });
    ctl("full", "⛶", "Full screen", function () { toggleFull(p); });
    ctl("close", "×", "Close window", function () {
      if (p._ngFull) toggleFull(p);
      if (p.classList.contains("ng-min")) minimize(p);
      opts.close();
      if (opts.dockable) dock(p);
      syncPanels();
    });
    (opts.old || []).forEach(function (sel) { p.querySelectorAll(sel).forEach(function (n) { n.classList.add("ng-old-control"); }); });
    head.appendChild(controls);

    p.addEventListener("pointerdown", function () {
      if (p.classList.contains("is-floating")) p.style.setProperty("z-index", String(++z));
    });
    head.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || e.target.closest("button,input,select,a,textarea")) return;
      if (p._ngFull) return;
      var sx = e.clientX, sy = e.clientY;
      var started = p.classList.contains("is-floating");
      var r = p.getBoundingClientRect();
      var ox = sx - r.left, oy = sy - r.top;
      head.setPointerCapture(e.pointerId);
      function move(ev) {
        if (!started) {
          if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
          placeFloating(p);
          started = true;
          r = p.getBoundingClientRect();
          ox = Math.min(ox, r.width - 30); oy = Math.min(oy, 24);
        }
        var x = Math.max(0, Math.min(window.innerWidth - 80, ev.clientX - ox));
        var y = Math.max(0, Math.min(window.innerHeight - 44, ev.clientY - oy));
        p.style.setProperty("left", x + "px");
        p.style.setProperty("top", y + "px");
      }
      function up() {
        head.removeEventListener("pointermove", move);
        head.removeEventListener("pointerup", up);
        head.removeEventListener("pointercancel", up);
      }
      head.addEventListener("pointermove", move);
      head.addEventListener("pointerup", up);
      head.addEventListener("pointercancel", up);
    });

    ["n", "s", "e", "w", "ne", "nw", "se", "sw"].forEach(function (dir) {
      var h = el("div", "ng-resize ng-resize-" + dir);
      h.setAttribute("aria-hidden", "true");
      p.appendChild(h);
      h.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 || p._ngFull || p.classList.contains("ng-min")) return;
        e.preventDefault(); e.stopPropagation();
        if (!p.classList.contains("is-floating")) placeFloating(p);
        var r = p.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
        h.setPointerCapture(e.pointerId);
        function move(ev) {
          var dx = ev.clientX - sx, dy = ev.clientY - sy;
          var l = r.left, t = r.top, rr = r.right, b = r.bottom;
          if (dir.indexOf("e") >= 0) rr = Math.min(window.innerWidth, Math.max(l + 260, r.right + dx));
          if (dir.indexOf("s") >= 0) b = Math.min(window.innerHeight, Math.max(t + 160, r.bottom + dy));
          if (dir.indexOf("w") >= 0) l = Math.max(0, Math.min(r.right - 260, r.left + dx));
          if (dir.indexOf("n") >= 0) t = Math.max(0, Math.min(r.bottom - 160, r.top + dy));
          p.style.setProperty("left", l + "px");
          p.style.setProperty("top", t + "px");
          p.style.setProperty("width", (rr - l) + "px");
          p.style.setProperty("height", (b - t) + "px");
        }
        function up() {
          h.removeEventListener("pointermove", move);
          h.removeEventListener("pointerup", up);
          h.removeEventListener("pointercancel", up);
          window.dispatchEvent(new Event("resize"));
        }
        h.addEventListener("pointermove", move);
        h.addEventListener("pointerup", up);
        h.addEventListener("pointercancel", up);
      });
    });
    if (opts.floating) placeFloating(p);
  }

  function makeWindow(id, title, content) {
    var old = $(id); if (old) old.remove();
    var p = el("section", "ng-dialog"); p.id = id;
    p.setAttribute("role", "dialog"); p.setAttribute("aria-label", title);
    var head = el("div", "ng-dialog-head"); head.appendChild(el("strong", "", title));
    var body = el("div", "ng-dialog-body"); body.appendChild(content);
    p.appendChild(head); p.appendChild(body);
    document.body.appendChild(p);
    enhance(p, { head: head, floating: true, close: function () { p.remove(); } });
    return p;
  }
  function openImage(L) {
    var img = el("img", "enlarged"); img.src = L.img; img.alt = L.alt;
    makeWindow("image-window", titleCase(L.title), img);
  }

  var mapPlaceholder = document.createComment("map position");
  $("map-wrap").parentNode.insertBefore(mapPlaceholder, $("map-wrap"));
  function closeMapWindow() {
    var w = $("map-window");
    if (!w) return;
    if ($("map-wrap").classList.contains("map-fullscreen")) exitMapFullscreen();
    mapPlaceholder.parentNode.insertBefore($("map-wrap"), mapPlaceholder.nextSibling);
    w.remove();
    M.request();
  }
  $("pop-map").addEventListener("click", function () {
    if ($("map-window")) { closeMapWindow(); return; }
    var holder = el("div", "map-holder");
    var w = makeWindow("map-window", "2D disc", holder);
    holder.appendChild($("map-wrap"));
    // Return the map before the window is removed.
    var close = w.querySelector('[data-win="close"]');
    var fresh = close.cloneNode(true);
    close.replaceWith(fresh);
    fresh.addEventListener("click", function (e) { e.stopPropagation(); closeMapWindow(); });
    M.request();
  });

  function setupExisting() {
    var t = $("gsa-fe-test-card");
    if (t && !t._ngEnhanced) {
      $("panel-slot").appendChild(t);
      enhance(t, {
        head: t.querySelector(".gs-fet-head"), dockable: true,
        old: [".gs-fet-close"],
        close: function () { var c = t.querySelector(".gs-fet-close:not(.gs-fet-min)"); if (c) c.click(); }
      });
    }
    var s = $("gsa-seasons");
    if (s && !s._ngEnhanced) {
      $("panel-slot").appendChild(s);
      enhance(s, {
        title: "SEASONS", dockable: true, old: [".gs-seas-close"],
        close: function () { window.GsaFlatEarthSeasons.disable(); }
      });
    }
    var a = $("gs-airmap-box");
    if (a && !a._ngEnhanced) enhance(a, {
      head: a.querySelector(".gs-amb-head"), floating: true, old: [".gs-amb-x"],
      close: function () { a.remove(); }
    });
    var b = $("ngb-board");
    if (b && !b._ngEnhanced) enhance(b, {
      head: b.querySelector(".ngb-head"), floating: true, old: [".ngb-x"],
      close: function () { window.GsaBoard.close(); }
    });
    var pc = $("ngb-pincard");
    if (pc && !pc._ngEnhanced) enhance(pc, {
      head: pc.querySelector(".ngb-pc-head"), floating: true, old: [".ngb-pc-x"],
      close: function () { var c = pc.querySelector(".ngb-pc-x"); if (c) c.click(); }
    });
    document.querySelectorAll(".ngb-spotcard").forEach(function (sp) {
      if (!sp._ngEnhanced) enhance(sp, {
        title: "New discussion", floating: true,
        close: function () {
          var bs = sp.querySelectorAll("button");
          if (bs.length > 1) bs[bs.length - 1].click(); else sp.hidden = true;
        }
      });
    });
    document.querySelectorAll('[role="dialog"]').forEach(function (d) {
      // Presentation Mode (#sp-overlay) is a full-viewport view, not a popup: never float it.
      if (d.id === "sp-overlay" || d.classList.contains("sp-overlay") || d.closest("#sp-overlay, .sp-overlay")) return;
      if (!d._ngEnhanced && !d.closest(".ng-window")) {
        var close = Array.prototype.filter.call(d.querySelectorAll("button"), function (x) {
          return /close/i.test((x.getAttribute("aria-label") || "") + " " + x.className);
        })[0];
        enhance(d, { title: d.getAttribute("aria-label") || "Window", floating: true,
          close: function () { if (close) close.click(); else d.hidden = true; } });
      }
    });
  }

  enhance(custom, {
    dockable: true,
    head: null,
    title: "",
    close: function () { if (customWanted) set(customWanted, false); }
  });
  // The custom panel's own heading is the title; use the inserted header as the drag bar
  // and move each rendered heading into it.
  function fixCustomHead() {
    var bar = custom.querySelector(":scope > .ng-extra-head");
    var h = custom.querySelector(":scope > .custom-head");
    if (bar && h) {
      bar.querySelector("strong").textContent = h.textContent;
      h.remove();
    }
    if (bar && bar !== custom.firstChild) custom.insertBefore(bar, custom.firstChild);
  }

  // ------------------------------------------------------------ clean outbound links and credits
  var replacements = [
    [/Jeran Campanella(?:'s|’s)? experiment/gi, "a published light experiment"],
    [/Jeran Campanella/gi, ""],
    [/\s*\(Fred Espenak(?:, NASA GSFC)?\)/g, ""],
    [/Fred Espenak,?\s*/g, ""],
    [/CesiumJS Simon 1994 planetary positions/g, "astronomical Sun and Moon positions"],
    [/CesiumJS/g, "astronomical calculations"],
    [/\(Cesium\)/g, ""],
    [/Norman B\. Leventhal Map & Education Center/g, "Leventhal Map & Education Center"],
    [/(?:https?:\/\/|www\.)[^\s<>"')]+/gi, ""]
  ];
  function cleanText(s) {
    var out = s;
    replacements.forEach(function (r) { out = out.replace(r[0], r[1]); });
    return out;
  }
  function sanitize(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      var parent = root.parentElement;
      if (parent && parent.closest("#ngb-board, #ngb-pincard, #board-list, #feed-list, script, style")) return;
      var c = cleanText(root.nodeValue);
      if (c !== root.nodeValue) root.nodeValue = c;
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    var links = root.querySelectorAll ? root.querySelectorAll("a[href], area[href], form[action]") : [];
    Array.prototype.forEach.call(links, function (a) {
      var attr = a.hasAttribute("href") ? "href" : "action";
      var v = a.getAttribute(attr) || "";
      var external = false;
      try { var u = new URL(v, location.href); external = u.origin !== location.origin || !/^https?:$/.test(u.protocol); } catch (e) { external = true; }
      if (external) {
        if (a.tagName === "A") a.replaceWith(document.createTextNode(a.textContent));
        else a.removeAttribute(attr);
      }
    });
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(sanitize);
  }
  var pendingClean = false;
  new MutationObserver(function () {
    if (pendingClean) return;
    pendingClean = true;
    queueMicrotask(function () {
      pendingClean = false;
      setupExisting();
      fixCustomHead();
      sanitize(document.body);
      syncPanels();
    });
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "href"] });

  // ------------------------------------------------------------ about
  $("open-about").addEventListener("click", function () {
    var box = el("div", "about");
    [
      "noglobe.app draws the world on a flat disc: a north-pole-centred azimuthal equidistant map, the same layout as Gleason's 1892 map.",
      "Each test card shows what the globe model predicts, what a flat model predicts, and what has been observed. Where a flat model does not fix a number, such as the height of the Sun, the card says so instead of picking one.",
      "Every test and layer on this page is also available in the 3D view."
    ].forEach(function (t) { box.appendChild(el("p", "", t)); });
    box.appendChild(el("h3", "", "Data used by the tests"));
    var ul = el("ul");
    [
      "Lunar eclipses: NASA eclipse tables, 2021–2030.",
      "Sun position: NOAA solar calculation formulas.",
      "Airline routes: scheduled nonstop routes, November 2026.",
      "Cities and country outlines: saved geographic reference data.",
      "Historical maps: Gleason's map of 1892 and the Air Map of the World of 1943.",
      "Base maps: Esri World Imagery, World Street Map, World Topographic Map and Dark Gray Canvas."
    ].forEach(function (t) { ul.appendChild(el("li", "", t)); });
    box.appendChild(ul);
    makeWindow("about-window", "About No Globe", box);
  });
  $("open-board").addEventListener("click", function () {
    if (window.GsaBoard) window.GsaBoard.open();
  });

  // ------------------------------------------------------------ map full screen
  var mapWrap = $("map-wrap"), mapFullActive = false, nativeMapFull = false, mapFullReturn = null;
  function nativeFullscreenElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function finishMapFullscreen() {
    if (!mapFullActive) return;
    mapFullActive = false; nativeMapFull = false;
    mapWrap.classList.remove("map-fullscreen");
    document.documentElement.classList.remove("map-full-lock");
    $("map-full-bar").hidden = true;
    var b = $("map-fullscreen");
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", "Full screen map"); b.title = "Full screen map";
    if (mapFullReturn && mapFullReturn.isConnected) {
      try { mapFullReturn.focus({ preventScroll: true }); } catch (e) {}
    }
    M.request();
    setTimeout(function () { window.dispatchEvent(new Event("resize")); M.request(); }, 50);
  }
  function exitMapFullscreen() {
    var native = nativeFullscreenElement();
    finishMapFullscreen();
    if (native === mapWrap) {
      try {
        var exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) {
          var result = exit.call(document);
          if (result && result.catch) result.catch(function () {});
        }
      } catch (e) {}
    }
  }
  function enterMapFullscreen() {
    if (mapFullActive) return;
    mapFullActive = true;
    mapFullReturn = document.activeElement;
    mapWrap.classList.add("map-fullscreen");
    document.documentElement.classList.add("map-full-lock");
    $("map-full-bar").hidden = false;
    var b = $("map-fullscreen");
    b.setAttribute("aria-pressed", "true");
    b.setAttribute("aria-label", "Exit full screen map"); b.title = "Exit full screen map";
    M.request();
    setTimeout(function () { window.dispatchEvent(new Event("resize")); M.request(); }, 50);
    try { $("map-full-close").focus({ preventScroll: true }); } catch (e) {}

    var req = mapWrap.requestFullscreen || mapWrap.webkitRequestFullscreen;
    if (req && document.fullscreenEnabled !== false) {
      try {
        var result = req.call(mapWrap);
        if (result && result.then) {
          result.then(function () {
            if (!mapFullActive) {
              // The user closed the map before the browser entered full screen.
              if (nativeFullscreenElement() === mapWrap) {
                try { var p = document.exitFullscreen(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
              }
            }
          }).catch(function () { /* The full-viewport view remains open. */ });
        }
      } catch (e) { /* Use the full-viewport fallback. */ }
    }
  }
  function mapFullscreenChanged() {
    if (nativeFullscreenElement() === mapWrap) {
      nativeMapFull = true;
      M.request();
    } else if (nativeMapFull) {
      finishMapFullscreen();
    }
  }
  document.addEventListener("fullscreenchange", mapFullscreenChanged);
  document.addEventListener("webkitfullscreenchange", mapFullscreenChanged);
  $("map-fullscreen").addEventListener("click", function () {
    if (mapFullActive) exitMapFullscreen(); else enterMapFullscreen();
  });
  $("map-full-close").addEventListener("click", exitMapFullscreen);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && mapFullActive) {
      e.preventDefault(); e.stopImmediatePropagation();
      exitMapFullscreen();
    }
  }, true);
  // Discussion cards opened from the map live outside it; leave full screen to show them.
  new MutationObserver(function () {
    if (!mapFullActive) return;
    var opened = Array.prototype.some.call(document.querySelectorAll("#ngb-pincard, #ngb-board, .ngb-spotcard, #gs-airmap-box"), function (n) {
      return !n.hidden && getComputedStyle(n).display !== "none";
    });
    if (opened) exitMapFullscreen();
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });

  // ------------------------------------------------------------ live discussion preview
  (function () {
    var panel = $("panel-empty"), list = $("feed-list"), live = $("feed-live");
    var signature = "", loading = false, lastTopics = [];
    function ago(ts) {
      var n = Number(ts);
      if (!n) return "";
      if (n > 1e12) n /= 1000;
      var s = Math.max(0, Date.now() / 1000 - n);
      if (s < 60) return "just now";
      if (s < 3600) return Math.floor(s / 60) + " min ago";
      if (s < 86400) return Math.floor(s / 3600) + " h ago";
      if (s < 86400 * 7) return Math.floor(s / 86400) + " d ago";
      return new Date(n * 1000).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    }
    function setLive(state, text) {
      live.dataset.state = state;
      var label = live.querySelector("span");
      if (label.textContent !== text) label.textContent = text;
    }
    function openDiscussion() {
      if (window.GsaBoard) window.GsaBoard.open({ skipName: true });
    }
    panel.addEventListener("click", function (e) {
      if (e.target.closest("#feed-pins")) {
        var on = !isOn("board");
        set("board", on);
        if (on && customWanted === "board") hideCustom();
        sync();
        return;
      }
      if (e.target.closest("#feed-join")) {
        if (window.GsaBoard) {
          window.GsaBoard.open({ skipName: true });
          var nt = document.querySelector("#ngb-board .ngb-toolbar .ngb-primary");
          if (nt) nt.click();
        }
        return;
      }
      openDiscussion();
    });
    panel.addEventListener("keydown", function (e) {
      if (e.target === panel && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault(); openDiscussion();
      }
    });

    function render(topics) {
      var previous = {};
      lastTopics.forEach(function (t) { previous[t.id] = t.active + ":" + t.comments; });
      var first = !lastTopics.length;
      var scroll = list.scrollTop;
      list.textContent = "";
      if (!topics.length) {
        list.appendChild(el("p", "feed-status", "No discussions yet. Start the first one."));
      }
      topics.slice(0, 12).forEach(function (t, i) {
        var item = el("article", "feed-item");
        item.dataset.topic = t.id;
        var meta = el("div", "feed-meta");
        var author = String(t.author || "Anonymous");
        meta.appendChild(el("span", "feed-avatar", author.charAt(0).toUpperCase()));
        meta.appendChild(el("strong", "", author));
        var ts = Number(t.active || t.created || 0);
        var time = el("time", "", ago(ts));
        time.dataset.ts = String(ts);
        if (ts) time.dateTime = new Date((ts > 1e12 ? ts : ts * 1000)).toISOString();
        meta.appendChild(time);
        item.appendChild(meta);
        item.appendChild(el("h4", "", t.title || "Discussion"));
        if (t.excerpt) item.appendChild(el("p", "", String(t.excerpt).trim() + (String(t.excerpt).length >= 140 ? "…" : "")));
        var count = Number(t.comments || 0);
        item.appendChild(el("span", "feed-comments", count + (count === 1 ? " comment" : " comments")));
        if (first) {
          item.classList.add("feed-enter");
          item.style.animationDelay = Math.min(i, 6) * 70 + "ms";
        } else if (previous[t.id] !== t.active + ":" + t.comments) {
          item.classList.add("feed-enter", "feed-new");
        }
        list.appendChild(item);
      });
      list.scrollTop = scroll;
      lastTopics = topics.slice();
    }
    function refresh() {
      if (loading || document.hidden) return;
      loading = true;
      fetch("/api/board/topics?page=1", { cache: "no-store", headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error("Discussion board unavailable"); return r.json(); })
        .then(function (j) {
          if (!j || !j.ok || !Array.isArray(j.topics)) throw new Error("Discussion board unavailable");
          var topics = j.topics.slice().sort(function (a, b) {
            return Number(b.active || b.created || 0) - Number(a.active || a.created || 0);
          });
          var next = JSON.stringify(topics.slice(0, 12));
          if (next !== signature) { signature = next; render(topics); }
          else list.querySelectorAll("time").forEach(function (t) {
            var text = ago(t.dataset.ts);
            if (t.textContent !== text) t.textContent = text;
          });
          setLive("live", "Live");
        })
        .catch(function () {
          setLive("offline", "Reconnecting");
          if (!lastTopics.length) {
            list.textContent = "";
            list.appendChild(el("p", "feed-status", "Recent discussions could not be loaded. Open the Discussion Board to try again."));
            signature = "";
          }
        })
        .then(function () { loading = false; });
    }
    refresh();
    setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) refresh(); });
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        if (r.target.id === "ngb-board" && r.target.hidden) refresh();
      });
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  })();

  // ------------------------------------------------------------ map controls and events
  $("zoom-in").addEventListener("click", function () { M.zoom(1.4); });
  $("zoom-out").addEventListener("click", function () { M.zoom(1 / 1.4); });
  $("zoom-reset").addEventListener("click", M.reset);
  $("grid-toggle").addEventListener("click", function () {
    var on = this.getAttribute("aria-pressed") !== "true";
    this.setAttribute("aria-pressed", on ? "true" : "false");
    M.setGrid(on);
  });
  function chooseBase(mode) {
    M.setBase(mode);
    document.querySelectorAll("#base-map [data-base], #full-base-map [data-base]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.base === mode ? "true" : "false");
    });
    $("base-extra").value = mode === "plain" || mode === "overview" ? mode : "";
    try { localStorage.setItem("noglobe-base-map", mode); } catch (e) {}
  }
  document.querySelectorAll("#base-map [data-base], #full-base-map [data-base]").forEach(function (b) {
    b.addEventListener("click", function () { chooseBase(b.dataset.base); });
  });
  $("base-extra").addEventListener("change", function () { if (this.value) chooseBase(this.value); });
  try {
    var savedBase = localStorage.getItem("noglobe-base-map");
    if (["aerial", "street", "topo", "dark", "plain", "overview"].indexOf(savedBase) >= 0) chooseBase(savedBase);
  } catch (e) {}
  $("clear-layers").addEventListener("click", function () {
    ORDER.slice().forEach(function (k) { if (isOn(k)) set(k, false); });
    hideCustom(); M.reset(); sync();
    $("open-globe").href = "/app/globe/";
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
  });
  document.querySelectorAll("[data-start]").forEach(function (b) {
    b.addEventListener("click", function () { activate(b.dataset.start, true, false); });
  });
  document.addEventListener("ng-layer-change", sync);
  document.addEventListener("ng-layer-applied", sync);
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      e.preventDefault(); $("search").focus();
    }
    if (e.key === "Escape") {
      var full = document.querySelector(".ng-full");
      if (full) toggleFull(full);
    }
  });

  function initial() {
    var q = new URLSearchParams(location.search);
    var keys = (q.get("on") || q.get("layer") || "").split(",").filter(Boolean);
    var hash = location.hash || "";
    if (hash.indexOf("#layer=") === 0) keys.push(decodeURIComponent(hash.slice(7)));
    keys.forEach(function (k) { if (LAYERS[k]) activate(k, true, false); });
    if (keys.some(function (k) { return LAYERS[k]; })) setTimeout(scrollToWork, 100);
    if (q.has("lat") && q.has("lon")) {
      var lat = Number(q.get("lat")), lon = Number(q.get("lon"));
      if (isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
        var p = M.project(lon, lat); M.view.cx = p.x; M.view.cy = p.y; M.view.half = M.RIM / 3; M.orient();
      }
    }
  }
  function start() {
    setupExisting(); fixCustomHead(); sanitize(document.body); filter(); sync();
    initial();
    document.body.dataset.ready = "true";
  }
  window.NGWeb = { layers: ORDER.slice(), activate: activate, flights: flights };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
  window.GSCategoryNavProviders = window.GSCategoryNavProviders || {};
  window.GSCategoryNavProviders.noglobe = function () {
   if (document.body.dataset.ready !== "true" || !window.GSCategoryNav) return null;
   var defs=GROUPS.map(function(g){return {id:g.id,label:g.title};});
   var items=ORDER.filter(function(k){return LAYERS[k];}).map(function(k){
     var l=LAYERS[k];
     var g=l.group;
     if(k==="board"){
       g="community-discussion";
       if(!defs.some(function(d){return d.id===g;}))defs.push({id:g,label:"Discussion Board"});
     }
     return {id:k,label:titleCase(l.title),group:g,open:function(){activate(k,true,true);}};
   });
   return window.GSCategoryNav.group(defs,items);
  };


  window.GSMapLayersProviders = window.GSMapLayersProviders || {};
  window.GSMapLayersProviders.noglobe = function () {
    if (document.body.dataset.ready !== "true") return null;
    return {
      getGroups: function () {
        var byCat = new Map();
        GROUPS.forEach(function (g) {
          byCat.set(g.id, { id: g.id, name: g.title, layers: [] });
        });
        ORDER.filter(function (k) { return LAYERS[k]; }).forEach(function (k) {
          var l = LAYERS[k];
          var gid = l.group || "tests";
          if (!byCat.has(gid)) byCat.set(gid, { id: gid, name: gid, layers: [] });
          byCat.get(gid).layers.push({
            id: k,
            name: titleCase(l.title),
            color: l.color || "#38bdf8",
            count: 0,
            active: isOn(k)
          });
        });
        return Array.from(byCat.values()).filter(function (g) { return g.layers.length > 0; });
      },
      setLayer: function (id, on) { activate(id, on, false); },
      clearAll: function () {
        ORDER.filter(function (k) { return LAYERS[k] && isOn(k); }).forEach(function (k) {
          activate(k, false, false);
        });
      }
    };
  };
})();
