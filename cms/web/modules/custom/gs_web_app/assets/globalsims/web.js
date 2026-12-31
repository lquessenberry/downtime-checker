/* globalsims.app Website View. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var V = document.body.dataset.version || "";
  var M = window.Sims2D;
  var icons = {
    asteroid: '<circle cx="14" cy="14" r="6"/><path d="M3 9l6-6M3 15L15 3M9 3h0M2 4l2-2"/>',
    chembio: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M7.5 15h9"/>',
    dambreak: '<path d="M4 4h7l2 16H4zM13 8h7M14 13h7M15 18h6M4 9h7"/>',
    disease: '<circle cx="12" cy="12" r="5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19"/>',
    earthquake: '<path d="M2 12h4l3-7 4 14 3-10 2 3h4"/>',
    flood: '<path d="M2 8c3-3 5 3 8 0s5 3 8 0 3 0 4 0M2 14c3-3 5 3 8 0s5 3 8 0 3 0 4 0M2 20c3-3 5 3 8 0s5 3 8 0 3 0 4 0"/>',
    hurricane: '<path d="M12 3a9 9 0 0 1 8 13M12 21A9 9 0 0 1 4 8"/><circle cx="12" cy="12" r="3"/><path d="M12 3c-5 0-7 4-5 7M12 21c5 0 7-4 5-7"/>',
    effects: '<path d="M8 21h8M10 21v-6h4v6M10 15c-5 0-7-3-5-6 1-2 3-2 4-2 1-4 6-4 7 0 4-1 6 3 4 6-1 2-3 2-6 2"/>',
    tornado: '<path d="M3 5h18M5 9h14M8 13h10M10 17h6M11 21h3"/>',
    volcano: '<path d="M2 21l7-11h6l7 11zM9 10l3 3 3-3M12 6V3M8 6L6 4M16 6l2-2"/>',
    wildfire: '<path d="M12 22c5 0 8-3.5 8-8 0-5-4-7-5-12-3 3-4 5-4 7-2-1-3-2-3-4-3 3-4 6-4 9 0 4.5 3 8 8 8z"/>'
  };
  var SIMS = [
    { id:"asteroid", hud:"as", group:"natural", title:"Asteroid Simulator", alt:"A rocky asteroid streaking above a desert", desc:"Change the size, speed and angle of an incoming asteroid to see its entry, crater and impact rings.", loc:[-110,35.027, "Meteor Crater area"], km:150 },
    { id:"effects", hud:"effects", group:"impacts", title:"Nuke Simulator", alt:"A mushroom cloud rising over a desert", desc:"Choose a yield and an airburst or surface burst to compare blast, heat and radiation rings.", loc:[-96.8,32.78,"Dallas"], km:30 },
    { id:"chembio", hud:"hz", group:"impacts", title:"Chemical & Biological Weapons Simulator", alt:"An airborne cloud of microscopic particles", desc:"Explore how an airborne hazard spreads, and compare the scenario with historical events.", loc:[-96.8,32.78,"Dallas"], km:40 },
    { id:"earthquake", hud:"eq", group:"natural", title:"Earthquake Simulator", alt:"A deep crack splitting a city street after an earthquake", desc:"Set the magnitude and depth to see shaking zones, damage estimates and historical earthquakes.", loc:[-118.24,34.05,"Los Angeles"], km:150 },
    { id:"volcano", hud:"vo", group:"natural", title:"Volcano Simulator", alt:"A volcano erupting with lava and an ash plume", desc:"Adjust eruption strength and wind to follow ash, lava and other volcanic hazards.", loc:[14.426,40.821,"Mount Vesuvius"], km:100 },
    { id:"hurricane", hud:"hu", group:"natural", title:"Hurricane Simulator", alt:"A hurricane seen from above with a clear central eye", desc:"Choose a storm category and direction to map wind zones, storm surge and the storm's path.", loc:[-80.19,25.76,"Miami"], km:400 },
    { id:"tornado", hud:"tn", group:"natural", title:"Tornado Simulator", alt:"A tornado funnel touching down on open prairie", desc:"Draw a tornado path and choose its strength to see the damage along its track.", loc:[-97.52,35.47,"Oklahoma City"], km:40 },
    { id:"wildfire", hud:"wf", group:"natural", title:"Wildfire Simulator", alt:"Flames and smoke spreading through a pine forest", desc:"Change wind, slope and fuel moisture to watch a wildfire spread over time.", loc:[-121.62,39.76,"Paradise, California"], km:40 },
    { id:"dambreak", hud:"db", group:"water", title:"Dam Break", alt:"Water rushing through a breached concrete dam", desc:"Set the dam height and stored water volume to follow the flood wave downstream.", loc:[-111.54,43.91,"Teton Dam"], km:60 },
    { id:"flood", hud:"fl", group:"water", title:"Flood & Sea-Level Rise", alt:"A coastal neighborhood covered by floodwater", desc:"Raise the water level suddenly or gradually to see which low-lying areas become flooded.", loc:[-80.13,25.77,"Miami"], km:40 },
    { id:"disease", hud:"hz", group:"water", title:"Disease Simulator", alt:"Microscopic view of virus particles", desc:"Follow an outbreak over time, compare care scenarios and replay historical pandemics.", loc:[-96.8,32.78,"Dallas"], km:150 }
  ];
  var GROUPS = [
    {id:"natural", title:"Natural disasters"},
    {id:"impacts", title:"Water, outbreaks and weapons"}
  ];
  function byId(id) { return SIMS.filter(function (s) { return s.id === id; })[0]; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function icon(id) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[id] + "</svg>"; }
  function img(s) { return "/sims-web/img/" + s.id + ".webp?v=" + V; }
  function isOn(id) {
    if (id === "effects") return !!(window.GsaEffectsRadius && window.GsaEffectsRadius.isActive());
    return !!(window.GsaHazardSim && window.GsaHazardSim.isOn(id));
  }
  function active() { return SIMS.filter(function (s) { return isOn(s.id); })[0] || null; }
  function allOff() {
    if (window.GsaHazardSim) window.GsaHazardSim.clearAll();
    window.GsaMap.setLayer("effects", false);
  }
  function activate(id, scroll) {
    var s = byId(id);
    if (!s) return;
    if (scroll && window.GSMapControls && window.GSMapControls.reopenForPlay) window.GSMapControls.reopenForPlay();
    if (!isOn(id)) {
      allOff();
      if (id === "effects") window.GsaMap.setLayer("effects", true);
      else window.GsaHazardSim.setActive(id, true);
      M.focus(s.loc[0], s.loc[1], s.km);
    } else {
      reopen(s);
    }
    var hud = $(s.hud + "-hud");
    if (hud) { hud.classList.remove("sw-min"); }
    sync();
    if (scroll) $("workspace").scrollIntoView({behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block:"start"});
  }
  function deactivate(id) {
    if (id === "effects") window.GsaMap.setLayer("effects", false);
    else window.GsaHazardSim.setActive(id, false);
    sync();
  }
  function reopen(s) {
    if (!s) return;
    var b = $("open-" + s.hud + "-hud");
    var hud = $(s.hud + "-hud");
    if (hud && hud.hidden && b) b.click();
    if (hud) { hud.hidden = false; hud.classList.remove("sw-min"); }
  }

  /* Initialize the original simulators against the 2D viewer. */
  var viewer = M.viewer;
  var effectsSource = new window.Cesium.CustomDataSource("effects");
  viewer.dataSources.add(effectsSource);
  window.GsaHazardSim.init({viewer:function () { return viewer; }});
  window.GsaEffectsRadius.bind({viewer:viewer, source:effectsSource, setCount:function () {}, statusLive:function () {}});
  $("effects-hud-close").addEventListener("click", function () { window.GsaEffectsRadius.hideHud(); });

  M.onClick(function (p) {
    var H = window.GsaHazardSim;
    if (H.isOn() && H.ownsPick(p)) { H.handleClick(p); return; }
    if (H.ownsNukePick && H.ownsNukePick(p)) { H.handleNukeClick(p); return; }
    if (H.isOn() && H.handleClick(p)) return;
    /* The nuclear simulator also listens for map clicks through its own handler. */
  });

  /* Catalog and switches. */
  var list = $("layer-list");
  if (list) list.innerHTML = SIMS.map(function (s) {
    return '<button type="button" class="layer-toggle" data-layer="' + s.id + '" aria-pressed="false"><span class="layer-icon">' + icon(s.id) + '</span><span class="layer-name">' + esc(s.title) + '</span><span class="switch" aria-hidden="true"></span></button>';
  }).join("");
  if (list) list.addEventListener("click", function (e) {
    var b = e.target.closest("[data-layer]");
    if (!b) return;
    var id = b.dataset.layer;
    if (isOn(id)) deactivate(id); else activate(id, true);
  });

  function simPresentation(s) {
    return { id: s.id, title: s.title, fallback: function () {
      return { title: s.title, desc: s.desc, image: img(s), lat: s.loc[1], lon: s.loc[0], location: s.loc[2], globeUrl: "/app/globe/?sim=" + encodeURIComponent(s.id) };
    } };
  }
  function card(s) {
    return '<article class="card" data-card="' + s.id + '">' +
      '<button type="button" class="card-image" data-start="' + s.id + '" aria-label="Run ' + esc(s.title) + ' in 2D"><img src="' + img(s) + '" alt="' + esc(s.alt) + '" width="960" height="600" loading="lazy"></button>' +
      '<div class="card-body"><h3>' + esc(s.title) + '</h3><p>' + esc(s.desc) + '</p></div>' +
      '<div class="card-actions"><button type="button" class="btn primary" data-start="' + s.id + '">Play in 2D</button>' +
      '<a class="btn" href="/app/globe/?sim=' + s.id + '&sidebar=collapsed">Open in 3D</a>' + (window.GSLaunchPresentation ? window.GSLaunchPresentation.html(simPresentation(s)) : "") + '</div></article>';
  }
  function renderCatalog() {
    var q = $("search").value.trim().toLowerCase(), count = 0;
    $("catalog").innerHTML = GROUPS.map(function (gr) {
      var items = SIMS.filter(function (s) {
        return (gr.id === "natural" ? s.group === "natural" : s.group !== "natural") && (!q || (s.title + " " + s.desc + " " + gr.title).toLowerCase().indexOf(q) >= 0);
      });
      count += items.length;
      if (!items.length) return "";
      return '<section class="catalog-section" id="' + gr.id + '"><div class="section-head"><h2>' + esc(gr.title) + '</h2></div><div class="cards cards-' + items.length + '">' + items.map(card).join("") + "</div></section>";
    }).join("");
    $("no-results").hidden = count !== 0;
    sync();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-start]");
    if (b) activate(b.dataset.start, true);
  });
  $("search-form").addEventListener("submit", function (e) { e.preventDefault(); });
  $("search").addEventListener("input", renderCatalog);
  if ($("clear-layers")) $("clear-layers").addEventListener("click", function () { allOff(); sync(); });

  var lastState = "";
  function chips() {
    if (!window.GSActiveChips) return;
    var on = SIMS.filter(function (s) { return isOn(s.id); });
    window.GSActiveChips.update({anchor: "#workspace .workspace-body",
      items: on.map(function (s) { return {id: s.id, name: s.title}; }),
      off: function (id) { deactivate(id); },
      clear: function () { allOff(); sync(); }});
  }
  function sync() {
    chips();
    var a = active();
    if (M.setSimulatorLocation) M.setSimulatorLocation(a ? { lon: a.loc[0], lat: a.loc[1], name: a.loc[2] } : null);
    var state = a ? a.id : "";
    (list ? list.querySelectorAll("[data-layer]") : []).forEach(function (b) {
      var on = isOn(b.dataset.layer);
      if (b.getAttribute("aria-pressed") !== String(on)) b.setAttribute("aria-pressed", String(on));
    });
    document.querySelectorAll("[data-card]").forEach(function (c) { c.classList.toggle("is-on", isOn(c.dataset.card)); });
    if ($("active-count")) $("active-count").textContent = a ? "1 active" : "0 active";
    $("map-status").textContent = a ? a.title + " is active" : "No simulator active";
    var hud = a && $(a.hud + "-hud");
    var anyHud = Array.prototype.some.call(document.querySelectorAll("#panel-slot .effects-hud"), function (h) { return !h.hidden && !h.classList.contains("is-floating"); });
    $("panel-empty").hidden = anyHud;
    var empty = $("panel-empty"), emptyKey = a ? a.id : "";
    if (empty.dataset.key !== emptyKey) {
      empty.dataset.key = emptyKey;
      empty.querySelector("h3").textContent = a ? "Map view" : "Choose a simulator";
      empty.querySelector("p").textContent = a ? "Watch the simulation on the map. Open the controls whenever you want to change settings or view results." : "Turn on a simulator below or choose a card. Its controls, timeline and results will appear here.";
      var eb = empty.querySelector("button");
      if (a) { eb.removeAttribute("data-start"); eb.textContent = "Show controls"; }
      else { eb.setAttribute("data-start", "earthquake"); eb.textContent = "Start with an earthquake"; }
    }
    $("reopen-panel").hidden = !(a && hud && hud.hidden);
    var globe = "/app/globe/" + (a ? "?sim=" + encodeURIComponent(a.id) : "");
    if ($("open-globe").getAttribute("href") !== globe) $("open-globe").setAttribute("href", globe);
    if (window.GSLaunchPresentation) {
      SIMS.forEach(function (sim) {
        var panel = $(sim.hud + "-hud");
        if (!panel) return;
        window.GSLaunchPresentation.keep(panel, function () {
          var now = active();
          if (now && now.hud === sim.hud) return simPresentation(now);
          return simPresentation(sim);
        });
      });
      ["effects-results", "effects-ring-card"].forEach(function (id) {
        var panel = $(id);
        if (panel) window.GSLaunchPresentation.keep(panel, function () {
          var now = active();
          return now ? simPresentation(now) : null;
        });
      });
    }
    if (state !== lastState) { lastState = state; M.request(); }
  }
  $("panel-empty").querySelector("button").addEventListener("click", function () {
    var a = active();
    if (a) { reopen(a); sync(); }
  });
  $("reopen-panel").addEventListener("click", function () { reopen(active()); sync(); });

  /* Windows: docked simulator controls and floating detail popups. */
  var z = 100;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function geometry(w) {
    var r = w.getBoundingClientRect();
    return {x:r.left, y:r.top, w:r.width, h:r.height};
  }
  function place(w, r) {
    var vw = window.innerWidth, vh = window.innerHeight;
    r.w = clamp(r.w, Math.min(260, vw - 8), vw);
    r.h = clamp(r.h, Math.min(140, vh - 8), vh);
    r.x = clamp(r.x, 0, Math.max(0, vw - r.w));
    r.y = clamp(r.y, 0, Math.max(0, vh - Math.min(r.h, 52)));
    w.style.setProperty("--sw-x", Math.round(r.x) + "px");
    w.style.setProperty("--sw-y", Math.round(r.y) + "px");
    w.style.setProperty("--sw-w", Math.round(r.w) + "px");
    w.style.setProperty("--sw-h", Math.round(r.h) + "px");
    w._swRect = r;
  }
  function floatWindow(w, initial) {
    if (w.classList.contains("is-floating")) return;
    var r = initial || geometry(w);
    w.classList.add("is-floating");
    if (w.parentElement !== document.body && !w.classList.contains("sw-lightbox")) {
      /* Keep simulator panels discoverable by their original code through IDs. */
      document.body.appendChild(w);
    }
    var vw = window.innerWidth, vh = window.innerHeight;
    if (!initial || r.w < 100) {
      r = {w:Math.min(560, vw - 16), h:Math.min(600, vh - 24)};
      r.x = (vw - r.w) / 2; r.y = Math.max(8, (vh - r.h) / 2);
    }
    place(w, r);
    bring(w);
    sync();
  }
  function bring(w) { w.style.setProperty("--sw-z", String(++z)); }
  function defaultFloat(w) {
    var vw = innerWidth, vh = innerHeight;
    var width = Math.min(w.classList.contains("sw-map") ? 1100 : 520, vw - 16);
    var height = Math.min(w.classList.contains("sw-map") ? 760 : 560, vh - 24);
    var offset = (z % 4) * 12;
    return {x:clamp((vw - width) / 2 + offset, 8, Math.max(8, vw - width - 8)), y:Math.max(8, (vh - height) / 2), w:width, h:height};
  }
  function closeWindow(w) {
    if (w._swClose) { w._swClose(); return; }
    var original = w.querySelector(".sw-original-close");
    if (original) original.click();
    else w.hidden = true;
    w.classList.remove("sw-min", "sw-full");
    if (w.classList.contains("sw-primary")) dock(w);
    sync();
  }
  function dock(w) {
    if (!w.classList.contains("sw-primary")) return;
    w.classList.remove("is-floating", "sw-full", "sw-min");
    $("panel-slot").appendChild(w);
  }
  function enhance(w, opts) {
    if (w && w.classList.contains("gs-card-study")) return w;
    if (!w || w.classList.contains("sw-window")) return w;
    opts = opts || {};
    w.classList.add("sw-window");
    if (opts.primary) w.classList.add("sw-primary");
    var head = opts.head || w.querySelector(":scope > .effects-hud-head, :scope > .hz-card-head, :scope > .effects-results-head, :scope > .effects-ring-card-head, :scope > .sim-lb-head, :scope > .sw-head");
    if (!head) {
      head = document.createElement("div");
      head.className = "sw-head";
      var h = w.querySelector("h1,h2,h3,h4,strong");
      if (h && h.parentElement === w) head.appendChild(h);
      else { var t = document.createElement("strong"); t.textContent = w.getAttribute("aria-label") || "Details"; head.appendChild(t); }
      w.insertBefore(head, w.firstChild);
    }
    head.classList.add("sw-drag");
    var old = head.querySelectorAll("button");
    Array.prototype.forEach.call(old, function (b) {
      var label = (b.getAttribute("aria-label") || "") + " " + (b.id || "");
      if (/close/i.test(label) || b.classList.contains("pin-card-close")) {
        if (!w.querySelector(".sw-original-close")) b.classList.add("sw-original-close");
        b.classList.add("sw-old-control");
      }
    });
    var controls = document.createElement("div");
    controls.className = "sw-controls";
    controls.innerHTML =
      '<button type="button" class="sw-ctl" data-win="min" aria-label="Minimize" title="Minimize">−</button>' +
      '<button type="button" class="sw-ctl" data-win="full" aria-label="Full screen" title="Full screen">⛶</button>' +
      '<button type="button" class="sw-ctl" data-win="close" aria-label="Close window" title="Close">×</button>';
    head.appendChild(controls);
    if (opts.close) w._swClose = opts.close;
    controls.addEventListener("click", function (e) {
      var b = e.target.closest("[data-win]");
      if (!b) return;
      var action = b.dataset.win;
      if (action === "close") { closeWindow(w); return; }
      if (!w.classList.contains("is-floating")) floatWindow(w, geometry(w));
      if (action === "min") {
        w.classList.remove("sw-full");
        w.classList.toggle("sw-min");
      } else if (action === "full") {
        w.classList.remove("sw-min");
        w.classList.toggle("sw-full");
      }
      var full = w.classList.contains("sw-full"), min = w.classList.contains("sw-min");
      controls.querySelector('[data-win="full"]').setAttribute("aria-label", full ? "Exit full screen" : "Full screen");
      controls.querySelector('[data-win="min"]').setAttribute("aria-label", min ? "Restore window" : "Minimize");
      bring(w); M.request(); sync();
    });
    w.addEventListener("pointerdown", function () { if (w.classList.contains("is-floating")) bring(w); });

    head.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 || e.target.closest("button,input,select,textarea,a")) return;
      if (w.classList.contains("sw-full")) return;
      e.preventDefault();
      var startX = e.clientX, startY = e.clientY, r = geometry(w), began = false;
      var pid = e.pointerId;
      try { head.setPointerCapture(pid); } catch (err) {}
      function move(ev) {
        if (ev.pointerId !== pid) return;
        var dx = ev.clientX - startX, dy = ev.clientY - startY;
        if (!began && Math.abs(dx) + Math.abs(dy) < 3) return;
        if (!began) {
          began = true;
          if (!w.classList.contains("is-floating")) {
            var vw = innerWidth, vh = innerHeight;
            r.w = Math.min(r.w, vw - 8); r.h = Math.min(r.h, vh - 8);
            r.x = clamp(r.x, 0, vw - r.w); r.y = clamp(r.y, 0, Math.max(0, vh - r.h));
            floatWindow(w, r);
          }
        }
        place(w, {x:r.x + dx, y:r.y + dy, w:r.w, h:w.classList.contains("sw-min") ? (w._swRect || r).h : r.h});
      }
      function up(ev) {
        if (ev.pointerId !== pid) return;
        head.removeEventListener("pointermove", move);
        head.removeEventListener("pointerup", up);
        head.removeEventListener("pointercancel", up);
        M.request();
      }
      head.addEventListener("pointermove", move);
      head.addEventListener("pointerup", up);
      head.addEventListener("pointercancel", up);
    });

    ["n","s","e","w","ne","nw","se","sw"].forEach(function (dir) {
      var handle = document.createElement("div");
      handle.className = "sw-resize sw-resize-" + dir;
      handle.setAttribute("aria-hidden", "true");
      w.appendChild(handle);
      handle.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        e.preventDefault(); e.stopPropagation();
        var sx = e.clientX, sy = e.clientY, r = geometry(w), pid = e.pointerId;
        try { handle.setPointerCapture(pid); } catch (err) {}
        function move(ev) {
          if (ev.pointerId !== pid) return;
          var dx = ev.clientX - sx, dy = ev.clientY - sy;
          if (!w.classList.contains("is-floating")) {
            r.w = Math.min(r.w, innerWidth); r.h = Math.min(r.h, innerHeight);
            r.x = clamp(r.x, 0, innerWidth - r.w); r.y = clamp(r.y, 0, innerHeight - r.h);
            floatWindow(w, Object.assign({}, r));
          }
          var left = r.x, top = r.y, right = r.x + r.w, bottom = r.y + r.h;
          var minW = Math.min(260, innerWidth), minH = Math.min(140, innerHeight);
          if (dir.indexOf("e") >= 0) right = clamp(r.x + r.w + dx, left + minW, innerWidth);
          if (dir.indexOf("s") >= 0) bottom = clamp(r.y + r.h + dy, top + minH, innerHeight);
          if (dir.indexOf("w") >= 0) left = clamp(r.x + dx, 0, right - minW);
          if (dir.indexOf("n") >= 0) top = clamp(r.y + dy, 0, bottom - minH);
          place(w, {x:left, y:top, w:right-left, h:bottom-top});
          M.request();
        }
        function up(ev) {
          if (ev.pointerId !== pid) return;
          handle.removeEventListener("pointermove", move);
          handle.removeEventListener("pointerup", up);
          handle.removeEventListener("pointercancel", up);
        }
        handle.addEventListener("pointermove", move);
        handle.addEventListener("pointerup", up);
        handle.addEventListener("pointercancel", up);
      });
    });
    if (!opts.primary) floatWindow(w, defaultFloat(w));
    return w;
  }

  function customWindow(id, title, body, cls) {
    var w = $(id);
    if (w) { w.hidden = false; w.classList.remove("sw-min"); bring(w); return w; }
    w = document.createElement("div");
    w.id = id; w.className = "sw-dialog " + (cls || "");
    w.setAttribute("role", "dialog"); w.setAttribute("aria-label", title);
    w.innerHTML = '<div class="sw-head"><strong>' + esc(title) + '</strong></div><div class="sw-dialog-body"></div>';
    var b = w.querySelector(".sw-dialog-body");
    if (typeof body === "string") b.innerHTML = body; else b.appendChild(body);
    document.body.appendChild(w);
    enhance(w, {close:function () { w.hidden = true; w.classList.remove("sw-full", "sw-min"); }});
    return w;
  }

  function scanWindows() {
    document.querySelectorAll(".effects-hud").forEach(function (h) {
      if (!h.classList.contains("sw-window")) enhance(h, {primary:true});
    });
    document.querySelectorAll('.hz-card, #effects-results, #effects-ring-card, [role="dialog"], [role="alertdialog"], dialog').forEach(function (el) {
      if (el.classList.contains("sw-window")) return;
      // Presentation Mode (#sp-overlay) is a full-viewport view, not a popup window.
      if (el.id === "sp-overlay" || el.classList.contains("sp-overlay") || el.closest("#sp-overlay, .sp-overlay")) return;
      if (el.classList.contains("sim-lb")) {
        var box = el.querySelector(".sim-lb-box");
        if (box && !box.classList.contains("sw-window")) {
          box.classList.add("sw-lightbox");
          enhance(box, {close:function () { var c = box.querySelector(".sim-lb-close"); if (c) c.click(); }});
        }
        return;
      }
      if (el.closest(".sw-window") && !el.matches(".sw-window")) return;
      enhance(el);
    });
  }

  /* Keep displayed content local and free of outbound links and photo credits. */
  function cleanText(s) {
    return s.replace(/(?:https?:\/\/|www\.)[^\s<>"')]+/gi, "")
      .replace(/\bCesium(?:JS)?\b/g, "3D");
  }
  function sanitize(root) {
    if (!root) return;
    var host = root.nodeType === 1 ? root : root.parentElement;
    if (host && host.closest("#sims-tiles")) return;
    // Presentation Mode map tiles (Esri / OSM / Topo / CARTO) are external images on purpose.
    if (host && host.closest("#sp-overlay, .sp-overlay, .sp-map-canvas, .leaflet-container")) return;
    if (root.nodeType === 3) {
      var p = root.parentElement;
      if (!p || p.closest("script,style")) return;
      var c = cleanText(root.nodeValue);
      if (c !== root.nodeValue) root.nodeValue = c;
      return;
    }
    if (root.nodeType !== 1) return;
    var links = [];
    if (root.matches("a[href],area[href]")) links.push(root);
    links = links.concat(Array.prototype.slice.call(root.querySelectorAll("a[href],area[href]")));
    links.forEach(function (a) {
      var v = a.getAttribute("href") || "";
      var external = false;
      try { var u = new URL(v, location.href); external = u.origin !== location.origin || !/^https?:$/.test(u.protocol); } catch (e) { external = true; }
      if (external) a.replaceWith(document.createTextNode(a.textContent));
    });
    var imgs = root.matches("img") ? [root] : [];
    imgs = imgs.concat(Array.prototype.slice.call(root.querySelectorAll("img")));
    imgs.forEach(function (im) {
      var src = im.getAttribute("src") || "";
      if (/^(?:https?:)?\/\//i.test(src)) {
        try { if (new URL(src, location.href).origin !== location.origin) im.removeAttribute("src"); } catch (e) { im.removeAttribute("src"); }
      } else if (src && !/^(?:\/|data:|blob:)/.test(src)) {
        im.setAttribute("src", "/" + src);
      }
    });
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(sanitize);
  }

  var pending = false;
  function normalize(t) { return String(t || "").replace(/\s+/g, " ").trim().toLowerCase(); }
  function dedupe() {
    document.querySelectorAll(".hz-card, #effects-results, #effects-ring-card").forEach(function (w) {
      if (w.hidden) return;
      var seen = {};
      w.querySelectorAll("h1,h2,h3,h4,h5,.hz-card-date,.sim-card-date,.hz-date").forEach(function (el) {
        var t = normalize(el.textContent);
        if (!t) { el.classList.remove("sw-duplicate"); return; }
        if (seen[t]) el.classList.add("sw-duplicate");
        else { seen[t] = true; el.classList.remove("sw-duplicate"); }
      });
    });
  }
  function refresh() {
    pending = false;
    scanWindows();
    dedupe();
    sync();
  }
  new MutationObserver(function (records) {
    records.forEach(function (r) {
      if (r.type === "characterData") sanitize(r.target);
      else if (r.type === "attributes" && (r.attributeName === "href" || r.attributeName === "src")) sanitize(r.target);
      else r.addedNodes.forEach(sanitize);
    });
    if (!pending) { pending = true; requestAnimationFrame(refresh); }
  }).observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:["hidden","href","src"], characterData:true});

  /* Map controls and location search. */
  $("zoom-in").addEventListener("click", function () { M.zoom(1.6); });
  $("zoom-out").addEventListener("click", function () { M.zoom(1 / 1.6); });
  $("zoom-reset").addEventListener("click", function () { M.reset(); });
  $("grid-toggle").addEventListener("click", function () {
    var on = this.getAttribute("aria-pressed") !== "true";
    this.setAttribute("aria-pressed", String(on)); M.setGrid(on);
  });
  $("pop-map").addEventListener("click", function () {
    var wrap = $("map-wrap");
    var existing = $("map-window");
    if (existing && !existing.hidden) { existing.classList.remove("sw-min"); bring(existing); return; }
    var w = customWindow("map-window", "Interactive 2D map", "", "sw-map");
    w._swClose = function () {
      $("map-holder").appendChild(wrap);
      w.hidden = true; w.classList.remove("sw-full", "sw-min"); M.request();
    };
    w.querySelector(".sw-dialog-body").appendChild(wrap);
    M.request();
  });

  /* Full-screen map, with a viewport-sized fallback where native full screen is unavailable. */
  var mapFullActive = false, nativeMapFull = false, mapFullReturn = null;
  function setMapFullState(on) {
    mapFullActive = on;
    $("map-wrap").classList.toggle("map-fullscreen", on);
    document.documentElement.classList.toggle("map-full-lock", on);
    $("map-full-bar").hidden = !on;
    ["map-fullscreen", "map-fullscreen-toolbar"].forEach(function (id) {
      var b = $(id);
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute("aria-label", on ? "Exit full screen map" : "Full screen map");
      b.title = on ? "Exit full screen map" : "Full screen map";
    });
    M.request();
    setTimeout(function () { M.request(); }, 80);
  }
  function exitMapFullscreen() {
    if (!mapFullActive) return;
    setMapFullState(false);
    if (nativeMapFull) {
      nativeMapFull = false;
      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          var r = document.exitFullscreen(); if (r && r.catch) r.catch(function () {});
        } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch (e) {}
    }
    if (mapFullReturn && mapFullReturn.isConnected) {
      try { mapFullReturn.focus({preventScroll:true}); } catch (e) {}
    }
  }
  function enterMapFullscreen() {
    if (mapFullActive) return;
    mapFullReturn = document.activeElement;
    setMapFullState(true);
    /* Make the document full screen so simulator detail windows remain visible above the map. */
    var root = document.documentElement;
    var req = root.requestFullscreen || root.webkitRequestFullscreen;
    if (req && document.fullscreenEnabled !== false && !document.fullscreenElement) {
      try {
        var r = req.call(root);
        nativeMapFull = true;
        if (r && r.catch) r.catch(function () { nativeMapFull = false; });
      } catch (e) { nativeMapFull = false; }
    }
    try { $("map-full-close").focus({preventScroll:true}); } catch (e) {}
  }
  ["map-fullscreen", "map-fullscreen-toolbar"].forEach(function (id) {
    $(id).addEventListener("click", function () {
      if (mapFullActive) exitMapFullscreen(); else enterMapFullscreen();
    });
  });
  $("map-full-close").addEventListener("click", exitMapFullscreen);
  function mapFullscreenChanged() {
    if (mapFullActive && nativeMapFull && !document.fullscreenElement && !document.webkitFullscreenElement) {
      nativeMapFull = false;
      exitMapFullscreen();
    }
    M.request();
  }
  document.addEventListener("fullscreenchange", mapFullscreenChanged);
  document.addEventListener("webkitfullscreenchange", mapFullscreenChanged);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && mapFullActive) exitMapFullscreen();
  });

  function cityLabel(c) { return c[2] + (c[4] ? ", " + c[4] : "") + (c[3] ? ", " + c[3] : ""); }
  $("location-input").addEventListener("input", function () {
    var q = this.value.trim().toLowerCase();
    if (q.length < 2) { $("location-list").innerHTML = ""; return; }
    var found = [], cities = M.cities();
    for (var i = 0; i < cities.length && found.length < 12; i++) {
      if (String(cities[i][2]).toLowerCase().indexOf(q) === 0) found.push(cities[i]);
    }
    $("location-list").innerHTML = found.map(function (c) { return '<option value="' + esc(cityLabel(c)) + '"></option>'; }).join("");
  });
  function choose(lon, lat, km) {
    M.focus(lon, lat, km || 100);
    setTimeout(function () {
      var a = active();
      if (!a) return;
      var p = M.screen(lon, lat);
      var point = new window.Cesium.Cartesian2(p.x, p.y);
      /* Use the simulator's own map-click behavior at the chosen location. */
      if (a.id === "effects") window.GsaEffectsRadius.setGroundZero(lon, lat);
      else window.GsaHazardSim.handleClick(point);
    }, 550);
  }
  $("location-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var q = $("location-input").value.trim();
    if (!q) return;
    var m = /^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(q);
    if (m) {
      var lat = Number(m[1]), lon = Number(m[2]);
      if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) { choose(lon, lat, (active() || {km:100}).km); return; }
    }
    var cities = M.cities(), low = q.toLowerCase(), found = null;
    for (var i = 0; i < cities.length; i++) if (cityLabel(cities[i]).toLowerCase() === low) { found = cities[i]; break; }
    if (!found) for (var j = 0; j < cities.length; j++) if (String(cities[j][2]).toLowerCase() === low) { found = cities[j]; break; }
    if (!found) for (var k = 0; k < cities.length; k++) if (String(cities[k][2]).toLowerCase().indexOf(low) === 0) { found = cities[k]; break; }
    if (found) choose(found[0], found[1], (active() || {km:100}).km);
    else $("map-status").textContent = "Location not found. Enter a city or latitude, longitude.";
  });

  $("open-about").addEventListener("click", function () {
    customWindow("about-window", "About these simulations",
      '<div class="about"><p>Global Sims provides educational estimates of disasters and other hazards. Results depend on the location and the settings you choose; they are not predictions or emergency instructions.</p>' +
      '<p>Choose a simulator, tap the map to set its location, adjust the controls and run it. Use the timeline to pause or move through the event. Historical events are available inside the simulators.</p>' +
      '<p>Drag any window by its title bar and resize it from its edges or corners. The 3D view contains the same simulators on a globe.</p></div>');
  });

  window.addEventListener("resize", function () {
    document.querySelectorAll(".sw-window.is-floating").forEach(function (w) {
      if (w._swRect) place(w, Object.assign({}, w._swRect));
    });
  });

  sanitize(document.body);
  renderCatalog();
  scanWindows();
  sync();
  M.reset();

  var params = new URLSearchParams(location.search);
  var requested = params.get("sim") || params.get("on");
  if (requested && byId(requested)) activate(requested, false);
  var lat0 = parseFloat(params.get("lat")), lon0 = parseFloat(params.get("lon"));
  if (isFinite(lat0) && isFinite(lon0) && Math.abs(lat0) <= 90 && Math.abs(lon0) <= 180) M.focus(lon0, lat0, 150);

  setInterval(sync, 400);
  window.SimsWeb = {activate:activate, deactivate:deactivate, active:function () { var a = active(); return a && a.id; }, list:SIMS.map(function (s) { return s.id; })};
  window.GSCategoryNavProviders = window.GSCategoryNavProviders || {};
  window.GSCategoryNavProviders.globalsims = function () {
   if (!window.GSCategoryNav || !$("catalog") || !$("catalog").children.length) return null;
   var defs=GROUPS.map(function(g){return {id:g.id,label:g.title};});
   // Display the combined "Water, outbreaks and weapons" group as separate topics.
   var mixed=GROUPS.some(function(g){return g.id==="impacts" && /water/i.test(g.title);});
   if(mixed){
     defs=defs.filter(function(g){return g.id!=="impacts";});
     defs.push({id:"water",label:"Water & Flooding"},{id:"health",label:"Health & Outbreaks"},{id:"impacts",label:"Weapons & Their Effects"});
   }
   var items=SIMS.map(function(s){
     var g=s.group;
     if(mixed && g!=="natural"){
       if(/disease|outbreak|pandemic|epidemic/i.test(s.title))g="health";
       else if(s.group==="water" || /flood|dam break/i.test(s.title))g="water";
       else g="impacts";
     }
     return {id:s.id,label:s.title,group:g,open:function(){activate(s.id,true);}};
   });
   return window.GSCategoryNav.group(defs,items);
  };


  window.GSMapLayersProviders = window.GSMapLayersProviders || {};
  window.GSMapLayersProviders.globalsims = function () {
    if (!SIMS || !SIMS.length) return null;
    return {
      getMap: function () { return (window.Sims2D && window.Sims2D.leaflet) ? window.Sims2D.leaflet : null; },
      getGroups: function () {
        var byCat = new Map();
        GROUPS.forEach(function (g) {
          byCat.set(g.id, { id: g.id, name: g.title, layers: [] });
        });
        SIMS.forEach(function (s) {
          var gid = s.group || "natural";
          if (!byCat.has(gid)) byCat.set(gid, { id: gid, name: gid, layers: [] });
          byCat.get(gid).layers.push({
            id: s.id,
            name: s.title,
            color: s.color || "#f43f5e",
            count: 0,
            active: isOn(s.id)
          });
        });
        return Array.from(byCat.values()).filter(function (g) { return g.layers.length > 0; });
      },
      setLayer: function (id, on) {
        if (on) activate(id, false);
        else deactivate(id);
      },
      clearAll: function () { allOff(); sync(); }
    };
  };
})();
