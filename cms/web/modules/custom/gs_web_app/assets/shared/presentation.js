/* Shared Presentation Mode engine for dedicated sites — matching globalbiblehistory.app */
(function (root) {
  "use strict";

  const BASEMAPS = {
    aerial: {
      label: "Aerial / Satellite",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      labels: "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      max: 18,
      credit: "Esri World Imagery"
    },
    street: {
      label: "Street / Map",
      url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      max: 19,
      credit: "OpenStreetMap"
    },
    topo: {
      label: "Topographic",
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
      max: 18,
      credit: "Esri World Topo"
    },
    dark: {
      label: "Dark",
      url: "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
      max: 19,
      credit: "CARTO Dark"
    }
  };

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function cleanText(v) {
    return String(v == null ? "" : v)
      .replace(/<[^>]*>/g, " ")
      .replace(/(?:https?:\/\/|www\.)\S*/gi, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function validCoord(lat, lon) {
    return typeof lat === "number" && typeof lon === "number" &&
      isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 89.9 && Math.abs(lon) <= 180;
  }

  const state = {
    cfg: null,
    overlay: null,
    view: "picker", // "picker" | "player"
    categories: [],
    items: [],
    byId: new Map(),
    selected: [],
    deck: [],
    index: 0,
    search: "",
    queueOpen: false,
    autoTimer: null,
    visualFull: false,
    visualMode: "map",
    basemap: "aerial",
    gridOn: false,
    map: null,
    tileLayers: [],
    gridLayer: null,
    markerLayer: null,
    overlayLayer: null,
    rafId: 0,
    wfPaused: false,
    wfPeakHold: true,
    wfHoverFreq: null,
    wfPeaks: null,
    expParam: 50,
    rowLimits: new Map(),
    dataLoaded: false
  };

  function stopAnim() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
  }

  function stopAuto() {
    if (state.autoTimer) {
      clearInterval(state.autoTimer);
      state.autoTimer = null;
    }
    const btn = state.overlay && state.overlay.querySelector('[data-sp="auto"]');
    if (btn) btn.classList.remove("sp-active");
  }

  function disposeMap() {
    if (state.map) {
      try { state.map.remove(); } catch (e) {}
      state.map = null;
      state.tileLayers = [];
      state.gridLayer = null;
      state.markerLayer = null;
      state.overlayLayer = null;
    }
  }

  function ensureOverlay() {
    if (state.overlay) return state.overlay;
    const el = document.createElement("div");
    el.className = "sp-overlay";
    el.id = "sp-overlay";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Presentation Mode");
    el.hidden = true;
    document.body.appendChild(el);
    state.overlay = el;

    el.addEventListener("click", onOverlayClick);
    el.addEventListener("input", onOverlayInput);
    document.addEventListener("keydown", onKeyDown);
    return el;
  }

  async function refreshData() {
    if (!state.cfg || typeof state.cfg.getData !== "function") return;
    const data = await state.cfg.getData();
    state.categories = Array.isArray(data.categories) ? data.categories : [];
    state.items = Array.isArray(data.items) ? data.items : [];
    state.byId = new Map();
    for (const item of state.items) state.byId.set(item.id, item);
    state.dataLoaded = true;
  }

  async function open(initialIds) {
    ensureOverlay();
    state.overlay.hidden = false;
    document.body.classList.add("sp-open");
    if (!state.dataLoaded || state.cfg.alwaysRefresh) {
      state.overlay.innerHTML =
        '<div class="sp-topbar"><div class="sp-topbar-left"><h2 class="sp-brand-title">Presentation Mode</h2></div>' +
        '<div class="sp-topbar-right"><button type="button" class="sp-btn" data-sp="close">✕ Close</button></div></div>' +
        '<div class="sp-picker-body"><div class="sp-picker-inner"><p class="sp-summary">Loading presentation catalog…</p></div></div>';
      await refreshData();
    }
    if (Array.isArray(initialIds) && initialIds.length) {
      const valid = initialIds.filter(function (id) { return state.byId.has(id); });
      if (valid.length) {
        state.selected = valid.slice();
        startPresentation(valid);
        return;
      }
    }
    state.view = "picker";
    renderPicker();
    const searchInput = state.overlay.querySelector("[data-sp-search]");
    if (searchInput) searchInput.focus();
  }

  let layerRequest = 0;
  async function openLayer(req) {
    if (!state.cfg) return;
    const request = ++layerRequest;
    ensureOverlay();
    const overlay = state.overlay;
    state.layerReturn = { trigger: req.trigger, scrollY: req.scrollY };
    overlay.classList.add("sp-from-layer");
    overlay.hidden = false;
    document.body.classList.add("sp-open");
    // Use the browser top layer so the presentation also appears above full-screen layer popups.
    if (typeof overlay.showPopover === "function") {
      try {
        overlay.setAttribute("popover", "manual");
        if (!overlay.matches(":popover-open")) overlay.showPopover();
      } catch (e) { overlay.removeAttribute("popover"); }
    }
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    if (fs && fs !== document.documentElement && fs !== document.body && !fs.contains(overlay)) {
      try { const r = document.exitFullscreen(); if (r && r.catch) r.catch(function () {}); } catch (e) {}
    }

    try {
      if (!state.dataLoaded || state.cfg.alwaysRefresh) await refreshData();
    } catch (e) {
      state.items = state.items || [];
    }
    if (request !== layerRequest || overlay.hidden) return;

    const apply = typeof req.applyCms === "function" ? req.applyCms : function (item) { return item; };
    let deck = [];
    const ids = (req.ids || []).filter(function (id) { return state.byId.has(id); });
    deck = ids.map(function (id) { return apply(state.byId.get(id), id); });

    const f = req.fallback || {};
    const parent = deck[0] || null;
    function fallbackSlide() {
      const lat = f.lat == null || f.lat === "" ? NaN : Number(f.lat);
      const lon = f.lon == null || f.lon === "" ? NaN : Number(f.lon);
      const item = Object.assign({}, parent || {}, {
        id: "gs-layer-fallback-" + request,
        title: cleanText(f.title || req.title || "Presentation"),
        desc: cleanText(f.desc || ""),
        image: f.image || (parent && parent.image) || "",
        date: f.date || "",
        category: f.category || (parent && parent.category) || "",
        categoryLabel: f.categoryLabel || (parent && parent.categoryLabel) || "",
        badge: f.badge || "",
        location: f.location || "",
        meta: Array.isArray(f.meta) ? f.meta : [],
        lat: lat,
        lon: lon,
        zoom: f.zoom || 5,
        rings: null,
        path: null,
        points: Array.isArray(f.points) ? f.points : null,
        extraHtml: "",
        globeUrl: f.globeUrl || (parent && parent.globeUrl) || "/app/globe/"
      });
      return item;
    }
    if (!deck.length) {
      const item = fallbackSlide();
      deck = [apply(item, (req.ids && req.ids[0]) || "")];
      if (Array.isArray(f.slides)) {
        f.slides.forEach(function (s, i) {
          deck.push(Object.assign({}, item, s, { id: item.id + "-" + (i + 1) }));
        });
      }
    } else if (req.itemFirst) {
      deck = [fallbackSlide()].concat(deck);
    }
    // Register generated slides for navigation without adding them to the picker catalog.
    const deckIds = deck.map(function (item, i) {
      const key = "gs-direct-" + request + "-" + i;
      state.byId.set(key, item);
      return key;
    });
    state.selected = ids.slice();
    overlay.setAttribute("data-sp-layer", (req.ids && req.ids[0]) || f.id || "");
    startPresentation(deckIds);
    const closeBtn = overlay.querySelector('.sp-topbar [data-sp="close"]');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function close() {
    const ret = state.layerReturn;
    if (ret) {
      layerRequest++;
      state.layerReturn = null;
      if (state.overlay) {
        try {
          if (state.overlay.hasAttribute("popover")) {
            if (state.overlay.matches(":popover-open")) state.overlay.hidePopover();
            state.overlay.removeAttribute("popover");
          }
        } catch (e) {}
        state.overlay.classList.remove("sp-from-layer");
        state.overlay.removeAttribute("data-sp-layer");
      }
    }
    stopAuto();
    stopAnim();
    disposeMap();
    state.visualFull = false;
    if (state.overlay) state.overlay.hidden = true;
    document.body.classList.remove("sp-open");
    if (ret) {
      if (ret.trigger && ret.trigger.isConnected) {
        try { ret.trigger.focus({ preventScroll: true }); } catch (e) {}
      }
      if (typeof ret.scrollY === "number" && Math.abs(window.scrollY - ret.scrollY) > 1) window.scrollTo(window.scrollX, ret.scrollY);
    }
  }

  function filteredItems() {
    const q = state.search.trim().toLowerCase();
    if (!q) return state.items;
    const terms = q.split(/\s+/).filter(Boolean);
    return state.items.filter(function (it) {
      const hay = (
        (it.title || "") + " " +
        (it.categoryLabel || "") + " " +
        (it.badge || "") + " " +
        (it.date || "") + " " +
        (it.location || "") + " " +
        (it.desc || "") + " " +
        (it.searchText || "")
      ).toLowerCase();
      return terms.every(function (t) { return hay.includes(t); });
    });
  }

  function renderPicker() {
    stopAuto();
    stopAnim();
    disposeMap();
    state.view = "picker";
    const siteTitle = (state.cfg && state.cfg.siteTitle) || document.title || "Presentation Mode";
    const items = filteredItems();
    const selSet = new Set(state.selected);
    const byCat = new Map();
    for (const c of state.categories) byCat.set(c.id, []);
    for (const it of items) {
      const cid = byCat.has(it.category) ? it.category : (state.categories[0] ? state.categories[0].id : "all");
      if (!byCat.has(cid)) byCat.set(cid, []);
      byCat.get(cid).push(it);
    }

    const activeRows = state.categories.filter(function (c) {
      return (byCat.get(c.id) || []).length > 0;
    });

    const queueHtml = state.queueOpen
      ? '<div class="sp-selection-queue">' +
        (state.selected.length
          ? '<ol class="sp-playlist">' + state.selected.map(function (id, idx) {
              const it = state.byId.get(id);
              return '<li><span class="sp-playlist-name">' + esc(it ? it.title : id) + '</span>' +
                '<span class="sp-playlist-actions">' +
                '<button type="button" data-sp="q-up" data-idx="' + idx + '"' + (idx === 0 ? " disabled" : "") + ' aria-label="Move up">↑</button>' +
                '<button type="button" data-sp="q-down" data-idx="' + idx + '"' + (idx === state.selected.length - 1 ? " disabled" : "") + ' aria-label="Move down">↓</button>' +
                '<button type="button" data-sp="q-del" data-idx="' + idx + '" aria-label="Remove">×</button>' +
                '</span></li>';
            }).join("") + '</ol>'
          : '<p class="sp-summary">Click any card below to add it to your presentation deck.</p>') +
        '</div>'
      : "";

    const rowsHtml = activeRows.length
      ? activeRows.map(function (cat) {
          const list = byCat.get(cat.id) || [];
          const cap = state.rowLimits.get(cat.id) || 40;
          const visible = list.slice(0, cap);
          const allSelected = visible.length > 0 && visible.every(function (it) { return selSet.has(it.id); });
          const cards = visible.map(function (it) {
            const isSel = selSet.has(it.id);
            const media = it.image
              ? '<img src="' + esc(it.image) + '" alt="' + esc(it.title) + '" loading="lazy" onerror="this.style.display=\'none\'">'
              : '<div class="sp-card-placeholder" style="--card-accent:' + esc(it.color || cat.color || "#e2b857") + '">' +
                '<span class="sp-card-placeholder-icon" aria-hidden="true">' + esc(it.icon || cat.icon || "◈") + '</span>' +
                '<span class="sp-card-placeholder-tag">' + esc(it.badge || cat.title) + '</span></div>';
            return '<article class="sp-card' + (isSel ? " is-selected" : "") + '" data-sp-card="' + esc(it.id) + '" tabindex="0" role="button" aria-pressed="' + isSel + '">' +
              '<span class="sp-card-check" aria-hidden="true">' + (isSel ? "✓" : "") + '</span>' +
              '<div class="sp-card-media">' + media + '</div>' +
              '<div class="sp-card-body">' +
                '<span class="sp-card-kind">' + esc(it.date || it.badge || cat.title) + '</span>' +
                '<h4 class="sp-card-title">' + esc(it.title) + '</h4>' +
                '<p class="sp-card-desc">' + esc(cleanText(it.desc || "")) + '</p>' +
              '</div>' +
              '<div class="sp-card-foot">' +
                '<span class="sp-card-meta">' + esc(it.location || it.metaShort || cat.title) + '</span>' +
                '<button type="button" class="sp-btn sp-sm" data-sp="present-one" data-id="' + esc(it.id) + '">Present</button>' +
              '</div>' +
            '</article>';
          }).join("");

          const moreBtn = list.length > cap
            ? '<article class="sp-card" data-sp="row-more" data-cat="' + esc(cat.id) + '" style="justify-content:center;align-items:center;padding:18px;text-align:center">' +
              '<strong style="font-size:15px;margin-bottom:6px">Show more (' + (list.length - cap) + ' more)</strong>' +
              '<span class="sp-summary">Load next 40 items in ' + esc(cat.title) + '</span></article>'
            : "";

          return '<section class="sp-row" data-sp-row="' + esc(cat.id) + '">' +
            '<div class="sp-row-head">' +
              '<h3>' + esc(cat.title) + '<span class="sp-row-count">' + list.length + '</span></h3>' +
              '<div class="sp-row-actions">' +
                '<button type="button" class="sp-btn sp-sm' + (allSelected ? " sp-active" : "") + '" data-sp="select-cat" data-cat="' + esc(cat.id) + '">' +
                  (allSelected ? "Deselect Category" : "Select Category") +
                '</button>' +
                '<button type="button" class="sp-arrow" data-sp="scroll-left" aria-label="Scroll ' + esc(cat.title) + ' left">‹</button>' +
                '<button type="button" class="sp-arrow" data-sp="scroll-right" aria-label="Scroll ' + esc(cat.title) + ' right">›</button>' +
              '</div>' +
            '</div>' +
            '<div class="sp-track" role="region" aria-label="' + esc(cat.title) + '">' + cards + moreBtn + '</div>' +
          '</section>';
        }).join("")
      : '<p class="sp-summary">No items match your search. Try a different keyword or clear the search box.</p>';

    state.overlay.innerHTML =
      '<div class="sp-topbar">' +
        '<div class="sp-topbar-left">' +
          '<h2 class="sp-brand-title">' + esc(siteTitle) + '</h2>' +
          '<span class="sp-pill">Presentation Mode</span>' +
        '</div>' +
        '<div class="sp-topbar-right">' +
          '<button type="button" class="sp-btn" data-sp="close" aria-label="Close Presentation Mode">✕ Close</button>' +
        '</div>' +
      '</div>' +
      '<div class="sp-picker-body">' +
        '<div class="sp-picker-inner">' +
          '<div class="sp-search-wrap">' +
            '<input type="search" class="sp-search" data-sp-search value="' + esc(state.search) + '" placeholder="Search across all categories, entries, layers, locations…" aria-label="Search presentation catalog">' +
            '<p class="sp-summary" data-sp-summary>Showing ' + items.length + ' of ' + state.items.length + ' items across ' + activeRows.length + ' categories. Click cards to multi-select, or click Present on any card.</p>' +
          '</div>' +
          '<div class="sp-selection">' +
            '<div class="sp-selection-main">' +
              '<strong data-sp-count>' + state.selected.length + ' selected</strong>' +
              '<button type="button" class="sp-btn sp-sm" data-sp="toggle-queue">' + (state.queueOpen ? "Hide Order" : "Show Order") + '</button>' +
              '<button type="button" class="sp-btn sp-sm" data-sp="clear"' + (state.selected.length ? "" : " disabled") + '>Clear</button>' +
              '<button type="button" class="sp-btn sp-primary" data-sp="start">' +
                (state.selected.length ? "Start Presentation (" + state.selected.length + ")" : "Start Presentation") +
              '</button>' +
            '</div>' +
            queueHtml +
          '</div>' +
          '<div class="sp-rows" data-sp-rows>' + rowsHtml + '</div>' +
        '</div>' +
      '</div>';
  }

  function updatePickerSelectionUI() {
    if (!state.overlay || state.view !== "picker") return;
    const selSet = new Set(state.selected);
    const countEl = state.overlay.querySelector("[data-sp-count]");
    if (countEl) countEl.textContent = state.selected.length + " selected";
    const startBtn = state.overlay.querySelector('[data-sp="start"]');
    if (startBtn) startBtn.textContent = state.selected.length ? "Start Presentation (" + state.selected.length + ")" : "Start Presentation";
    const clearBtn = state.overlay.querySelector('[data-sp="clear"]');
    if (clearBtn) clearBtn.disabled = state.selected.length === 0;
    state.overlay.querySelectorAll("[data-sp-card]").forEach(function (card) {
      const id = card.getAttribute("data-sp-card");
      const isSel = selSet.has(id);
      card.classList.toggle("is-selected", isSel);
      card.setAttribute("aria-pressed", String(isSel));
      const ck = card.querySelector(".sp-card-check");
      if (ck) ck.textContent = isSel ? "✓" : "";
    });
    if (state.queueOpen) renderPicker();
  }

  function startPresentation(ids) {
    const list = (ids && ids.length ? ids : state.selected).map(function (id) { return state.byId.get(id); }).filter(Boolean);
    if (!list.length) {
      // Fallback: start with first 20 visible filtered items
      const vis = filteredItems().slice(0, 20);
      if (!vis.length) return;
      state.deck = vis;
    } else {
      state.deck = list;
    }
    state.index = 0;
    state.view = "player";
    state.visualFull = false;
    const first = state.deck[0];
    state.visualMode = defaultModeFor(first);
    renderPlayerShell();
    renderCurrentSlide(true);
  }

  function modesFor(item) {
    if (state.cfg && typeof state.cfg.getVisualModes === "function") {
      const m = state.cfg.getVisualModes(item, state.deck);
      if (Array.isArray(m) && m.length) return m;
    }
    return [{ id: "map", label: "2D Map" }];
  }

  function defaultModeFor(item) {
    const modes = modesFor(item);
    return modes[0] ? modes[0].id : "map";
  }

  function renderPlayerShell() {
    stopAnim();
    disposeMap();
    const siteTitle = (state.cfg && state.cfg.siteTitle) || "Presentation Mode";
    state.overlay.innerHTML =
      '<div class="sp-topbar">' +
        '<div class="sp-topbar-left">' +
          '<button type="button" class="sp-btn sp-sm" data-sp="back">← Deck</button>' +
          '<h2 class="sp-brand-title">' + esc(siteTitle) + '</h2>' +
          '<span class="sp-pill" data-sp-counter>1 / ' + state.deck.length + '</span>' +
        '</div>' +
        '<div class="sp-topbar-right">' +
          '<button type="button" class="sp-btn sp-sm" data-sp="prev" aria-label="Previous slide">← Prev</button>' +
          '<button type="button" class="sp-btn sp-sm" data-sp="next" aria-label="Next slide">Next →</button>' +
          '<button type="button" class="sp-btn sp-sm" data-sp="auto" aria-label="Toggle auto-advance">Auto</button>' +
          '<button type="button" class="sp-btn sp-sm" data-sp="visual-full" aria-label="Toggle full-screen visual">⤢ Full Screen</button>' +
          '<a class="sp-btn sp-sm sp-primary" data-sp-globe href="/app/globe/">Open in 3D</a>' +
          '<button type="button" class="sp-btn sp-sm" data-sp="close" aria-label="Close Presentation Mode">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="sp-player-body" data-sp-player-body>' +
        '<div class="sp-stage">' +
          '<section class="sp-visual" aria-label="Live interactive visual">' +
            '<div class="sp-vis-head">' +
              '<div class="sp-vis-modes" data-sp-vis-modes></div>' +
              '<span class="sp-vis-status" data-sp-vis-status></span>' +
              '<button type="button" class="sp-btn sp-sm" data-sp="visual-full" data-sp-vis-full-btn>⤢ Full Screen</button>' +
            '</div>' +
            '<div class="sp-vis-content" data-sp-vis-content></div>' +
            '<div class="sp-strip" data-sp-strip role="navigation" aria-label="Slide stops"></div>' +
          '</section>' +
          '<aside class="sp-slide-pane" aria-label="Slide content">' +
            '<div class="sp-slide-scroll" data-sp-slide-scroll></div>' +
            '<div class="sp-slide-foot">' +
              '<div class="sp-slide-nav">' +
                '<button type="button" class="sp-btn sp-sm" data-sp="prev">← Previous</button>' +
                '<span class="sp-pill" data-sp-counter-foot>1 / ' + state.deck.length + '</span>' +
                '<button type="button" class="sp-btn sp-sm" data-sp="next">Next →</button>' +
              '</div>' +
              '<a class="sp-btn sp-sm sp-primary" data-sp-globe-foot href="/app/globe/">Open in 3D</a>' +
            '</div>' +
          '</aside>' +
        '</div>' +
      '</div>';
  }

  function renderCurrentSlide(adaptMode) {
    const item = state.deck[state.index];
    if (!item || !state.overlay) return;

    const modes = modesFor(item);
    if (adaptMode || !modes.some(function (m) { return m.id === state.visualMode; })) {
      state.visualMode = modes[0] ? modes[0].id : "map";
    }

    // Counters & nav
    const counterText = (state.index + 1) + " / " + state.deck.length;
    const c1 = state.overlay.querySelector("[data-sp-counter]");
    const c2 = state.overlay.querySelector("[data-sp-counter-foot]");
    if (c1) c1.textContent = counterText;
    if (c2) c2.textContent = counterText;

    state.overlay.querySelectorAll('[data-sp="prev"]').forEach(function (b) { b.disabled = state.deck.length <= 1; });
    state.overlay.querySelectorAll('[data-sp="next"]').forEach(function (b) { b.disabled = state.deck.length <= 1; });

    // Open in 3D link
    const globeHref = item.globeUrl || (state.cfg && state.cfg.globeUrl ? state.cfg.globeUrl(item) : "/app/globe/");
    const g1 = state.overlay.querySelector("[data-sp-globe]");
    const g2 = state.overlay.querySelector("[data-sp-globe-foot]");
    if (g1) g1.setAttribute("href", globeHref);
    if (g2) g2.setAttribute("href", globeHref);

    // Visual mode buttons
    const modesEl = state.overlay.querySelector("[data-sp-vis-modes]");
    if (modesEl) {
      modesEl.innerHTML = modes.map(function (m) {
        return '<button type="button" class="sp-btn sp-sm' + (m.id === state.visualMode ? " sp-active" : "") + '" data-sp="vis-mode" data-mode="' + esc(m.id) + '">' + esc(m.label) + '</button>';
      }).join("");
    }

    // Right panel: Slide content (local picture stays strictly in right pane)
    const scrollEl = state.overlay.querySelector("[data-sp-slide-scroll]");
    if (scrollEl) {
      const figHtml = item.image
        ? '<figure class="sp-slide-figure"><img src="' + esc(item.image) + '" alt="' + esc(item.title) + '" onerror="this.parentNode.style.display=\'none\'"></figure>'
        : "";
      const badges = [];
      if (item.categoryLabel) badges.push(item.categoryLabel);
      if (item.date) badges.push(item.date);
      if (item.badge && item.badge !== item.categoryLabel && item.badge !== item.date) badges.push(item.badge);
      if (item.signal && item.signal.bandLabel) badges.push(item.signal.bandLabel);
      const badgesHtml = badges.length
        ? '<div class="sp-badges">' + badges.map(function (b) { return '<span class="sp-badge">' + esc(b) + '</span>'; }).join("") + '</div>'
        : "";

      const metaPairs = [];
      if (item.location) metaPairs.push(["Location", item.location]);
      if (validCoord(item.lat, item.lon)) metaPairs.push(["Coordinates", item.lat.toFixed(3) + "°, " + item.lon.toFixed(3) + "°"]);
      if (item.signal) {
        metaPairs.push(["Frequency", item.signal.centerLabel || (item.signal.centerMHz + " MHz")]);
        metaPairs.push(["Mode", item.signal.mode || "RF"]);
      }
      if (Array.isArray(item.meta)) {
        for (const pair of item.meta) {
          if (pair && pair[0] && pair[1]) metaPairs.push([pair[0], cleanText(pair[1])]);
        }
      }
      const metaHtml = metaPairs.length
        ? '<div class="sp-slide-meta">' + metaPairs.map(function (p) {
            return '<div><span class="sp-meta-k">' + esc(p[0]) + '</span><span class="sp-meta-v">' + esc(p[1]) + '</span></div>';
          }).join("") + '</div>'
        : "";

      const extraHtml = item.extraHtml ? '<div class="sp-slide-extra">' + item.extraHtml + '</div>' : "";
      scrollEl.innerHTML =
        figHtml +
        badgesHtml +
        '<h2 class="sp-slide-title">' + esc(item.title) + '</h2>' +
        metaHtml +
        '<p class="sp-slide-desc">' + esc(cleanText(item.desc || "")) + '</p>' +
        extraHtml;
      scrollEl.scrollTop = 0;
    }

    // Bottom clickable stop-strip
    const stripEl = state.overlay.querySelector("[data-sp-strip]");
    if (stripEl) {
      stripEl.innerHTML = state.deck.map(function (d, i) {
        return '<button type="button" class="sp-strip-btn' + (i === state.index ? " is-active" : "") + '" data-sp="jump" data-idx="' + i + '" title="' + esc(d.title) + '">' +
          (i + 1) + ". " + esc(d.title) + '</button>';
      }).join("");
      const activeBtn = stripEl.querySelector(".is-active");
      if (activeBtn && activeBtn.scrollIntoView) {
        try { activeBtn.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); } catch (e) {}
      }
    }

    // Render left visual
    renderVisual();
  }

  function renderVisual() {
    const item = state.deck[state.index];
    const content = state.overlay && state.overlay.querySelector("[data-sp-vis-content]");
    const statusEl = state.overlay && state.overlay.querySelector("[data-sp-vis-status]");
    if (!item || !content) return;

    stopAnim();
    if (state.visualMode !== "map") disposeMap();

    if (state.visualMode === "map") {
      if (statusEl) statusEl.textContent = item.location || item.categoryLabel || "Interactive 2D Map";
      renderMapVisual(content, item);
    } else if (state.visualMode === "timeline") {
      if (statusEl) statusEl.textContent = "Chronological Timeline (" + state.deck.length + " stops)";
      renderTimelineVisual(content, item);
    } else if (state.visualMode === "waterfall") {
      const sig = item.signal || defaultSignalFor(item);
      if (statusEl) statusEl.textContent = (sig.centerLabel || sig.centerMHz + " MHz") + " · " + (sig.mode || "RF");
      renderWaterfallVisual(content, item, sig);
    } else if (state.visualMode === "terrain") {
      if (statusEl) statusEl.textContent = "RF Terrain & Fresnel Line-of-Sight Profile";
      renderTerrainVisual(content, item);
    } else if (state.visualMode === "experiment") {
      if (statusEl) statusEl.textContent = "Interactive 2D Experiment View";
      renderExperimentVisual(content, item);
    }
  }

  /* ==================== 1. LIVE 2D LEAFLET MAP ==================== */
  function renderMapVisual(content, item) {
    if (!state.map || !content.querySelector(".sp-map-canvas")) {
      disposeMap();
      content.innerHTML =
        '<div class="sp-map-toolbar">' +
          '<div class="sp-map-bases" role="group" aria-label="Base map switcher">' +
            Object.keys(BASEMAPS).map(function (k) {
              return '<button type="button" data-sp="basemap" data-base="' + k + '" aria-pressed="' + (state.basemap === k) + '">' + esc(BASEMAPS[k].label) + '</button>';
            }).join("") +
          '</div>' +
          '<button type="button" class="sp-btn sp-sm' + (state.gridOn ? " sp-active" : "") + '" data-sp="grid" aria-pressed="' + state.gridOn + '">Grid</button>' +
        '</div>' +
        '<div class="sp-map-stage">' +
          '<div class="sp-map-canvas" id="sp-leaflet-map"></div>' +
          '<div class="sp-map-controls">' +
            '<button type="button" data-sp="map-in" aria-label="Zoom in">+</button>' +
            '<button type="button" data-sp="map-out" aria-label="Zoom out">−</button>' +
            '<button type="button" data-sp="map-all" aria-label="Fit all pins" title="Show all slides">⤢</button>' +
            '<button type="button" data-sp="map-center" aria-label="Center on active slide" title="Center on active">◎</button>' +
          '</div>' +
        '</div>' +
        '<div class="sp-map-credit"><span data-sp-map-credit></span><span data-sp-map-hint>Click any marker to jump slides</span></div>';

      if (typeof root.L !== "undefined") {
        const mapEl = content.querySelector("#sp-leaflet-map");
        state.map = root.L.map(mapEl, {
          center: [25, -35],
          zoom: 3,
          zoomControl: false,
          attributionControl: false,
          worldCopyJump: true
        });
        state.overlayLayer = root.L.layerGroup().addTo(state.map);
        state.markerLayer = root.L.layerGroup().addTo(state.map);
        applyBasemap(state.basemap);
        applyGrid(state.gridOn);
      }
    }
    syncMapToSlide(item);
  }

  function applyBasemap(key) {
    if (!state.map || typeof root.L === "undefined") return;
    const def = BASEMAPS[key] || BASEMAPS.aerial;
    state.basemap = BASEMAPS[key] ? key : "aerial";
    state.tileLayers.forEach(function (t) { state.map.removeLayer(t); });
    state.tileLayers = [];
    const main = root.L.tileLayer(def.url, { maxZoom: 19, maxNativeZoom: def.max, keepBuffer: 2 });
    main.addTo(state.map);
    state.tileLayers.push(main);
    if (def.labels) {
      const lab = root.L.tileLayer(def.labels, { maxZoom: 19, maxNativeZoom: def.max, opacity: 0.85 });
      lab.addTo(state.map);
      state.tileLayers.push(lab);
    }
    const creditEl = state.overlay && state.overlay.querySelector("[data-sp-map-credit]");
    if (creditEl) creditEl.textContent = "Map: " + def.credit;
    if (state.overlay) {
      state.overlay.querySelectorAll('[data-sp="basemap"]').forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-base") === state.basemap));
      });
    }
  }

  function applyGrid(on) {
    state.gridOn = !!on;
    const btn = state.overlay && state.overlay.querySelector('[data-sp="grid"]');
    if (btn) {
      btn.setAttribute("aria-pressed", String(state.gridOn));
      btn.classList.toggle("sp-active", state.gridOn);
    }
    if (!state.map || typeof root.L === "undefined") return;
    if (state.gridLayer) {
      state.map.removeLayer(state.gridLayer);
      state.gridLayer = null;
    }
    if (state.gridOn) {
      const lines = [];
      for (let lat = -75; lat <= 75; lat += 15) {
        lines.push(root.L.polyline([[lat, -180], [lat, 180]], { color: "#94a3b8", weight: 1, opacity: 0.35, interactive: false }));
      }
      for (let lon = -180; lon <= 180; lon += 15) {
        lines.push(root.L.polyline([[-85, lon], [85, lon]], { color: "#94a3b8", weight: 1, opacity: 0.35, interactive: false }));
      }
      state.gridLayer = root.L.layerGroup(lines).addTo(state.map);
    }
  }

  function syncMapToSlide(item) {
    if (!state.map || typeof root.L === "undefined") return;
    state.markerLayer.clearLayers();
    state.overlayLayer.clearLayers();

    // Plot all deck items that have coordinates
    state.deck.forEach(function (d, i) {
      if (!validCoord(d.lat, d.lon)) return;
      const active = i === state.index;
      const col = d.color || (active ? "#f3d58a" : "#38bdf8");
      const m = root.L.circleMarker([d.lat, d.lon], {
        radius: active ? 9 : 6,
        color: active ? "#ffffff" : "#0b1324",
        weight: active ? 2.5 : 1.5,
        fillColor: active ? "#f59e0b" : col,
        fillOpacity: active ? 0.96 : 0.78
      });
      m.bindTooltip((i + 1) + ". " + d.title, { direction: "top" });
      m.on("click", function () {
        state.index = i;
        renderCurrentSlide(false);
      });
      m.addTo(state.markerLayer);
    });

    // Plot slide-specific overlays (rings, paths, extra points)
    if (Array.isArray(item.rings)) {
      item.rings.forEach(function (r) {
        if (!validCoord(item.lat, item.lon)) return;
        root.L.circle([item.lat, item.lon], {
          radius: r.km * 1000,
          color: r.color || "#f59e0b",
          weight: 2,
          fillColor: r.color || "#f59e0b",
          fillOpacity: r.fillOpacity != null ? r.fillOpacity : 0.14
        }).bindTooltip(r.label || (r.km + " km")).addTo(state.overlayLayer);
      });
    }
    if (Array.isArray(item.path) && item.path.length >= 2) {
      root.L.polyline(item.path, { color: item.color || "#fbbf24", weight: 3, dashArray: "6 5" }).addTo(state.overlayLayer);
    }
    if (Array.isArray(item.points)) {
      item.points.slice(0, 180).forEach(function (pt) {
        if (!validCoord(pt.lat, pt.lon)) return;
        const pm = root.L.circleMarker([pt.lat, pt.lon], {
          radius: 4.5,
          color: "#09111f",
          weight: 1,
          fillColor: pt.color || item.color || "#38bdf8",
          fillOpacity: 0.85
        });
        if (pt.label) pm.bindTooltip(pt.label, { direction: "top" });
        pm.addTo(state.overlayLayer);
      });
    }

    // Site-specific live map hook (async layer points etc.)
    if (state.cfg && typeof state.cfg.onMapSync === "function") {
      try { state.cfg.onMapSync(item, state.map, state.overlayLayer, root.L); } catch (e) {}
    }

    // Center on active item
    if (validCoord(item.lat, item.lon)) {
      const z = item.zoom || (Array.isArray(item.rings) && item.rings.length ? 8 : 5);
      state.map.setView([item.lat, item.lon], z, { animate: true, duration: 0.45 });
    } else {
      fitAllMarkers();
    }
    setTimeout(function () {
      if (state.map) state.map.invalidateSize(false);
    }, 60);
  }

  function fitAllMarkers() {
    if (!state.map || typeof root.L === "undefined") return;
    const pts = [];
    state.deck.forEach(function (d) {
      if (validCoord(d.lat, d.lon)) pts.push([d.lat, d.lon]);
    });
    if (pts.length > 1) {
      state.map.fitBounds(root.L.latLngBounds(pts), { padding: [32, 32], maxZoom: 10 });
    } else if (pts.length === 1) {
      state.map.setView(pts[0], 5);
    } else {
      state.map.setView([25, -20], 2);
    }
  }

  /* ==================== 2. INTERACTIVE TIMELINE ==================== */
  function renderTimelineVisual(content) {
    content.innerHTML =
      '<div class="sp-timeline-wrap">' +
      state.deck.map(function (d, i) {
        const active = i === state.index;
        return '<button type="button" class="sp-tl-item' + (active ? " is-active" : "") + '" data-sp="jump" data-idx="' + i + '">' +
          '<span class="sp-tl-num">' + (i + 1) + '</span>' +
          '<span class="sp-tl-copy">' +
            '<span class="sp-tl-date">' + esc(d.date || d.categoryLabel || ("Stop " + (i + 1))) + '</span>' +
            '<div class="sp-tl-title">' + esc(d.title) + '</div>' +
            (d.location ? '<div class="sp-tl-sub">' + esc(d.location) + '</div>' : "") +
          '</span>' +
        '</button>';
      }).join("") +
      '</div>';
    const act = content.querySelector(".sp-tl-item.is-active");
    if (act && act.scrollIntoView) {
      try { act.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
    }
  }

  /* ==================== 3. LIVE SDR WATERFALL / SPECTRUM ==================== */
  function defaultSignalFor(item) {
    return {
      centerMHz: 146.52,
      spanMHz: 2.0,
      mode: "NFM",
      bandLabel: "VHF 2m Band",
      pattern: "carriers",
      carriers: [-0.35, 0.0, 0.42]
    };
  }

  function renderWaterfallVisual(content, item, sig) {
    state.wfPeaks = null;
    content.innerHTML =
      '<div class="sp-canvas-wrap">' +
        '<div class="sp-canvas-bar">' +
          '<span class="sp-canvas-readout" data-sp-wf-readout>' +
            esc((sig.centerLabel || sig.centerMHz.toFixed(3) + " MHz") + " · Span " + sig.spanMHz + " MHz · " + (sig.mode || "RF")) +
          '</span>' +
          '<div style="display:flex;gap:6px;align-items:center">' +
            '<button type="button" class="sp-btn sp-sm' + (state.wfPeakHold ? " sp-active" : "") + '" data-sp="wf-peak">Peak Hold</button>' +
            '<button type="button" class="sp-btn sp-sm' + (state.wfPaused ? " sp-active" : "") + '" data-sp="wf-pause">' + (state.wfPaused ? "Resume" : "Pause") + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="sp-canvas-stage"><canvas id="sp-wf-canvas" aria-label="Live interactive RF spectrum and waterfall"></canvas></div>' +
      '</div>';

    const canvas = content.querySelector("#sp-wf-canvas");
    const readout = content.querySelector("[data-sp-wf-readout]");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    // Offscreen waterfall buffer
    const wfBuf = document.createElement("canvas");
    wfBuf.width = 512;
    wfBuf.height = 256;
    const wfCtx = wfBuf.getContext("2d");
    wfCtx.fillStyle = "#040814";
    wfCtx.fillRect(0, 0, wfBuf.width, wfBuf.height);

    const bins = 256;
    const spectrum = new Float32Array(bins);
    const peaks = new Float32Array(bins).fill(-110);
    let tick = 0;

    function colorForDb(db) {
      // db in [-110, -20]
      const t = Math.max(0, Math.min(1, (db + 110) / 88));
      let r, g, b;
      if (t < 0.25) {
        const u = t / 0.25;
        r = 5; g = Math.round(14 + u * 55); b = Math.round(35 + u * 110);
      } else if (t < 0.5) {
        const u = (t - 0.25) / 0.25;
        r = Math.round(5 + u * 20); g = Math.round(69 + u * 140); b = Math.round(145 + u * 50);
      } else if (t < 0.78) {
        const u = (t - 0.5) / 0.28;
        r = Math.round(25 + u * 225); g = Math.round(209 - u * 15); b = Math.round(195 - u * 170);
      } else {
        const u = (t - 0.78) / 0.22;
        r = 255; g = Math.round(194 - u * 150); b = Math.round(25 + u * 45);
      }
      return "rgb(" + r + "," + g + "," + b + ")";
    }

    function generateRow() {
      tick++;
      const pat = sig.pattern || "carriers";
      const carriers = sig.carriers || [0];
      for (let i = 0; i < bins; i++) {
        const norm = (i / (bins - 1)) * 2 - 1; // -1..+1
        let val = -98 + (Math.sin(i * 0.17 + tick * 0.08) * 1.5) + (Math.random() * 6 - 3);

        if (pat === "adsb") {
          // 1090 MHz Mode-S burst pulses around center
          const burst = (Math.sin(tick * 0.45) > 0.25 || (tick % 9 === 0)) ? 1 : 0.25;
          val += burst * 58 * Math.exp(-Math.pow(norm / 0.12, 2));
          if (Math.random() < 0.04) val += 26 * Math.exp(-Math.pow((norm - 0.03) / 0.06, 2));
        } else if (pat === "lora") {
          // Diagonal LoRa chirp sweeps
          const chirpPos = ((tick * 0.065) % 1.2) - 0.6;
          val += 52 * Math.exp(-Math.pow((norm - chirpPos) / 0.045, 2));
          val += 36 * Math.exp(-Math.pow((norm + 0.35) / 0.07, 2));
        } else if (pat === "fmhd") {
          // Wide FM analog carrier + twin digital HD sidebands
          val += 62 * Math.exp(-Math.pow(norm / 0.16, 2));
          val += 34 * Math.exp(-Math.pow((norm - 0.34) / 0.07, 2));
          val += 34 * Math.exp(-Math.pow((norm + 0.34) / 0.07, 2));
        } else if (pat === "ft8") {
          // Multi-tone narrowband HF FT8/WSPR comb
          for (let k = -6; k <= 6; k++) {
            const c = k * 0.13 + Math.sin(tick * 0.09 + k) * 0.015;
            const on = Math.sin(tick * 0.12 + k * 1.7) > -0.2 ? 1 : 0.2;
            val += on * 46 * Math.exp(-Math.pow((norm - c) / 0.016, 2));
          }
        } else if (pat === "sweep") {
          // Wideband spectrum sweep with moving spurs
          const sweepPos = Math.sin(tick * 0.05) * 0.72;
          val += 48 * Math.exp(-Math.pow((norm - sweepPos) / 0.08, 2));
          carriers.forEach(function (c, ci) {
            val += (36 + 10 * Math.sin(tick * 0.1 + ci)) * Math.exp(-Math.pow((norm - c) / 0.04, 2));
          });
        } else if (pat === "continuum") {
          // Radio telescope 1420 MHz H-line broad continuum hump
          val += 32 * Math.exp(-Math.pow(norm / 0.42, 2)) + 18 * Math.exp(-Math.pow((norm - 0.08) / 0.09, 2));
        } else if (pat === "aprs") {
          // Packet bursts on 144.390 MHz
          const pkt = (tick % 18 < 5) ? 1 : 0.15;
          val += pkt * 56 * Math.exp(-Math.pow(norm / 0.04, 2));
          val += 24 * Math.exp(-Math.pow((norm - 0.48) / 0.03, 2));
        } else {
          // Multi-carrier NFM/AM/Trunked/P25/DMR
          carriers.forEach(function (c, ci) {
            const mod = 0.65 + 0.35 * Math.sin(tick * 0.14 + ci * 2.1);
            val += mod * 52 * Math.exp(-Math.pow((norm - c) / 0.042, 2));
          });
        }

        spectrum[i] = Math.max(-110, Math.min(-22, val));
        if (spectrum[i] > peaks[i]) peaks[i] = spectrum[i];
        else peaks[i] = Math.max(spectrum[i], peaks[i] - 0.12);
      }

      // Scroll waterfall down 2px
      wfCtx.drawImage(wfBuf, 0, 0, wfBuf.width, wfBuf.height - 2, 0, 2, wfBuf.width, wfBuf.height - 2);
      const step = wfBuf.width / bins;
      for (let i = 0; i < bins; i++) {
        wfCtx.fillStyle = colorForDb(spectrum[i]);
        wfCtx.fillRect(i * step, 0, Math.ceil(step), 2);
      }
    }

    // Seed initial waterfall lines so it looks rich immediately
    for (let s = 0; s < 48; s++) generateRow();

    canvas.addEventListener("mousemove", function (ev) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      const freq = sig.centerMHz - sig.spanMHz / 2 + frac * sig.spanMHz;
      const bin = Math.min(bins - 1, Math.floor(frac * bins));
      if (readout) {
        readout.textContent = freq.toFixed(4) + " MHz · " + spectrum[bin].toFixed(1) + " dBm · " + (sig.mode || "RF");
      }
    });
    canvas.addEventListener("mouseleave", function () {
      if (readout) {
        readout.textContent = (sig.centerLabel || sig.centerMHz.toFixed(3) + " MHz") + " · Span " + sig.spanMHz + " MHz · " + (sig.mode || "RF");
      }
    });

    function frame() {
      if (!canvas.isConnected) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.round(rect.width * dpr));
      const h = Math.max(200, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      if (!state.wfPaused) generateRow();

      const specH = Math.round(h * 0.36);
      const wfY = specH + Math.round(18 * dpr);
      const wfH = h - wfY;

      ctx.fillStyle = "#050b16";
      ctx.fillRect(0, 0, w, h);

      // Grid lines in spectrum
      ctx.strokeStyle = "rgba(148,163,184,0.16)";
      ctx.lineWidth = 1;
      for (let g = 1; g <= 4; g++) {
        const gy = Math.round((specH / 5) * g);
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }
      for (let v = 1; v < 8; v++) {
        const vx = Math.round((w / 8) * v);
        ctx.beginPath(); ctx.moveTo(vx, 0); ctx.lineTo(vx, specH); ctx.stroke();
      }

      // Peak hold trace
      if (state.wfPeakHold) {
        ctx.beginPath();
        for (let i = 0; i < bins; i++) {
          const x = (i / (bins - 1)) * w;
          const y = specH - ((peaks[i] + 110) / 92) * (specH - 10 * dpr);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "rgba(251,191,36,0.55)";
        ctx.lineWidth = 1.2 * dpr;
        ctx.stroke();
      }

      // Live FFT fill & stroke
      ctx.beginPath();
      ctx.moveTo(0, specH);
      for (let i = 0; i < bins; i++) {
        const x = (i / (bins - 1)) * w;
        const y = specH - ((spectrum[i] + 110) / 92) * (specH - 10 * dpr);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, specH);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, 0, specH);
      grad.addColorStop(0, "rgba(56,189,248,0.48)");
      grad.addColorStop(1, "rgba(14,165,233,0.05)");
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < bins; i++) {
        const x = (i / (bins - 1)) * w;
        const y = specH - ((spectrum[i] + 110) / 92) * (specH - 10 * dpr);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 1.6 * dpr;
      ctx.stroke();

      // Center frequency line
      ctx.strokeStyle = "rgba(248,113,113,0.75)";
      ctx.setLineDash([4 * dpr, 4 * dpr]);
      ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
      ctx.setLineDash([]);

      // Frequency axis bar
      ctx.fillStyle = "#0b1426";
      ctx.fillRect(0, specH, w, wfY - specH);
      ctx.fillStyle = "#94a3b8";
      ctx.font = Math.round(10 * dpr) + "px ui-monospace,monospace";
      ctx.textAlign = "center";
      for (let t = 0; t <= 4; t++) {
        const fx = t === 0 ? 42 * dpr : t === 4 ? w - 42 * dpr : (w / 4) * t;
        const fVal = sig.centerMHz - sig.spanMHz / 2 + (sig.spanMHz / 4) * t;
        ctx.fillText(fVal.toFixed(2) + " MHz", fx, specH + 13 * dpr);
      }

      // Draw waterfall buffer
      ctx.drawImage(wfBuf, 0, 0, wfBuf.width, wfBuf.height, 0, wfY, w, wfH);

      state.rafId = requestAnimationFrame(frame);
    }

    state.rafId = requestAnimationFrame(frame);
  }

  /* ==================== 4. RF TERRAIN & FRESNEL LOS PROFILE ==================== */
  function renderTerrainVisual(content, item) {
    const freqMHz = (item.signal && item.signal.centerMHz) || 906.875;
    content.innerHTML =
      '<div class="sp-canvas-wrap">' +
        '<div class="sp-canvas-bar">' +
          '<span class="sp-canvas-readout">RF Terrain &amp; 1st Fresnel Zone · ' + esc(freqMHz) + ' MHz · 24.0 km Path</span>' +
          '<span style="color:#8ee0b5;font-weight:700">LOS Clearance: Clear (78%)</span>' +
        '</div>' +
        '<div class="sp-canvas-stage"><canvas id="sp-terrain-canvas" aria-label="Terrain elevation and RF Fresnel zone profile"></canvas></div>' +
      '</div>';

    const canvas = content.querySelector("#sp-terrain-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    function draw() {
      if (!canvas.isConnected) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.round(rect.width * dpr));
      const h = Math.max(200, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }

      ctx.fillStyle = "#06101c";
      ctx.fillRect(0, 0, w, h);

      const padX = 36 * dpr, padY = 28 * dpr;
      const x1 = padX, y1 = h * 0.34;
      const x2 = w - padX, y2 = h * 0.42;

      // Grid
      ctx.strokeStyle = "rgba(148,163,184,0.14)";
      for (let i = 1; i <= 4; i++) {
        const gy = (h / 5) * i;
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // Terrain ridge polygon
      ctx.beginPath();
      ctx.moveTo(0, h);
      const steps = 80;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = padX + t * (x2 - x1);
        const ridge =
          Math.sin(t * Math.PI * 1.1) * 0.12 +
          Math.sin(t * Math.PI * 3.8 + 0.5) * 0.08 +
          Math.cos(t * Math.PI * 7.2) * 0.03;
        const y = h * 0.78 - ridge * h;
        if (i === 0) ctx.lineTo(0, y);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      const tGrad = ctx.createLinearGradient(0, h * 0.45, 0, h);
      tGrad.addColorStop(0, "#1d4d3a");
      tGrad.addColorStop(1, "#091b16");
      ctx.fillStyle = tGrad;
      ctx.fill();
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2 * dpr;
      ctx.stroke();

      // 1st Fresnel zone ellipse
      const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
      const rx = Math.hypot(x2 - x1, y2 - y1) / 2;
      const ry = Math.min(h * 0.13, 38 * dpr);
      const ang = Math.atan2(y2 - y1, x2 - x1);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(56,189,248,0.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(56,189,248,0.75)";
      ctx.setLineDash([5 * dpr, 4 * dpr]);
      ctx.lineWidth = 1.5 * dpr;
      ctx.stroke();
      ctx.restore();

      // Direct LOS ray
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2 * dpr;
      ctx.stroke();

      // TX & RX masts
      [[x1, y1, "TX Node"], [x2, y2, "RX Node"]].forEach(function (n) {
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2.5 * dpr;
        ctx.beginPath(); ctx.moveTo(n[0], n[1]); ctx.lineTo(n[0], h * 0.78); ctx.stroke();
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath(); ctx.arc(n[0], n[1], 5 * dpr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "bold " + Math.round(11 * dpr) + "px system-ui,sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(n[2], n[0], n[1] - 10 * dpr);
      });
    }
    draw();
  }

  /* ==================== 5. NOGLOBE 2D EXPERIMENT VIEW ==================== */
  function renderExperimentVisual(content, item) {
    content.innerHTML =
      '<div class="sp-canvas-wrap">' +
        '<div class="sp-canvas-bar">' +
          '<span class="sp-canvas-readout">' + esc(item.title) + '</span>' +
          '<label style="display:inline-flex;align-items:center;gap:6px;font-size:12px">Adjust: ' +
            '<input type="range" min="5" max="100" value="' + state.expParam + '" data-sp="exp-slider" style="width:120px">' +
          '</label>' +
        '</div>' +
        '<div class="sp-canvas-stage"><canvas id="sp-exp-canvas" aria-label="Interactive 2D experiment diagram"></canvas></div>' +
      '</div>';

    const canvas = content.querySelector("#sp-exp-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    function draw() {
      if (!canvas.isConnected) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.round(rect.width * dpr));
      const h = Math.max(200, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }

      const t = state.expParam / 100;
      ctx.fillStyle = "#060e1f";
      ctx.fillRect(0, 0, w, h);

      const id = item.id || "";
      if (id.includes("star") || id.includes("polaris") || id.includes("eclipse") || id.includes("antarctic") || id.includes("season") || id.includes("spotlight")) {
        // Sky / Celestial geometry
        const cx = w * 0.5, cy = h * 0.52;
        const maxR = Math.min(w, h) * 0.38;
        for (let r = 1; r <= 5; r++) {
          ctx.beginPath();
          ctx.arc(cx, cy, (maxR / 5) * r, -Math.PI * 0.3, Math.PI * (0.2 + t * 1.4));
          ctx.strokeStyle = r % 2 ? "rgba(226,184,87,0.75)" : "rgba(125,211,252,0.7)";
          ctx.lineWidth = 2 * dpr;
          ctx.stroke();
        }
        ctx.fillStyle = "#f3d58a";
        ctx.beginPath(); ctx.arc(cx, cy, 6 * dpr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e8edf6";
        ctx.font = "bold " + Math.round(12 * dpr) + "px system-ui,sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Celestial Arc / Elevation: " + Math.round(t * 90) + "°", cx, h - 18 * dpr);
      } else {
        // Horizon / Sightline comparison (Flat vs Curved Earth with refraction)
        const waterY = h * 0.68;
        ctx.fillStyle = "#0c2340";
        ctx.fillRect(0, waterY, w, h - waterY);

        // Flat sightline
        const obsX = w * 0.14, obsY = waterY - (22 + t * 48) * dpr;
        const tgtX = w * 0.84, tgtY = waterY - 36 * dpr;
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2 * dpr;
        ctx.beginPath(); ctx.moveTo(obsX, obsY); ctx.lineTo(tgtX, tgtY); ctx.stroke();

        // Refracted / Curved arc
        ctx.strokeStyle = "#fbbf24";
        ctx.setLineDash([5 * dpr, 4 * dpr]);
        ctx.beginPath();
        ctx.moveTo(obsX, waterY);
        ctx.quadraticCurveTo(w * 0.5, waterY - (14 + (1 - t) * 32) * dpr, tgtX, waterY + 12 * dpr);
        ctx.stroke();
        ctx.setLineDash([]);

        // Observer & Target markers
        ctx.fillStyle = "#22c55e";
        ctx.beginPath(); ctx.arc(obsX, obsY, 6 * dpr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath(); ctx.arc(tgtX, tgtY, 6 * dpr, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = "#e8edf6";
        ctx.font = "bold " + Math.round(12 * dpr) + "px system-ui,sans-serif";
        ctx.textAlign = "left";
        ctx.fillText("Observer Height: " + Math.round(2 + t * 150) + " ft · Target Distance: " + Math.round(6 + t * 54) + " mi", 16 * dpr, 26 * dpr);
      }
    }
    draw();
    const slider = content.querySelector('[data-sp="exp-slider"]');
    if (slider) {
      slider.addEventListener("input", function () {
        state.expParam = Number(slider.value) || 50;
        draw();
      });
    }
  }

  function toggleVisualFull(force) {
    state.visualFull = typeof force === "boolean" ? force : !state.visualFull;
    const body = state.overlay && state.overlay.querySelector("[data-sp-player-body]");
    if (body) body.classList.toggle("is-visual-full", state.visualFull);
    if (state.overlay) {
      state.overlay.querySelectorAll('[data-sp="visual-full"]').forEach(function (b) {
        b.classList.toggle("sp-active", state.visualFull);
        b.textContent = state.visualFull ? "✕ Exit Full Screen" : "⤢ Full Screen";
      });
    }
    setTimeout(function () {
      if (state.map) state.map.invalidateSize(false);
    }, 60);
  }

  function move(delta) {
    if (!state.deck.length) return;
    state.index = (state.index + delta + state.deck.length) % state.deck.length;
    renderCurrentSlide(true);
  }

  function onOverlayInput(e) {
    const searchEl = e.target.closest("[data-sp-search]");
    if (searchEl) {
      state.search = searchEl.value || "";
      const pos = searchEl.selectionStart;
      renderPicker();
      const nextInput = state.overlay.querySelector("[data-sp-search]");
      if (nextInput) {
        nextInput.focus();
        try { nextInput.setSelectionRange(pos, pos); } catch (err) {}
      }
    }
  }

  function onOverlayClick(e) {
    const actionEl = e.target.closest("[data-sp]");
    if (actionEl) {
      const act = actionEl.getAttribute("data-sp");
      if (act === "close") { close(); return; }
      if (act === "back") { renderPicker(); return; }
      if (act === "start") { startPresentation(state.selected); return; }
      if (act === "clear") { state.selected = []; renderPicker(); return; }
      if (act === "toggle-queue") { state.queueOpen = !state.queueOpen; renderPicker(); return; }
      if (act === "prev") { stopAuto(); move(-1); return; }
      if (act === "next") { stopAuto(); move(1); return; }
      if (act === "auto") {
        if (state.autoTimer) {
          stopAuto();
        } else {
          actionEl.classList.add("sp-active");
          state.autoTimer = setInterval(function () { move(1); }, 8000);
        }
        return;
      }
      if (act === "visual-full") { toggleVisualFull(); return; }
      if (act === "jump") {
        stopAuto();
        const idx = Number(actionEl.getAttribute("data-idx"));
        if (!isNaN(idx) && idx >= 0 && idx < state.deck.length) {
          state.index = idx;
          renderCurrentSlide(true);
        }
        return;
      }
      if (act === "vis-mode") {
        state.visualMode = actionEl.getAttribute("data-mode") || "map";
        state.overlay.querySelectorAll('[data-sp="vis-mode"]').forEach(function (b) {
          b.classList.toggle("sp-active", b.getAttribute("data-mode") === state.visualMode);
        });
        renderVisual();
        return;
      }
      if (act === "basemap") { applyBasemap(actionEl.getAttribute("data-base")); return; }
      if (act === "grid") { applyGrid(!state.gridOn); return; }
      if (act === "map-in") { if (state.map) state.map.zoomIn(); return; }
      if (act === "map-out") { if (state.map) state.map.zoomOut(); return; }
      if (act === "map-all") { fitAllMarkers(); return; }
      if (act === "map-center") {
        const cur = state.deck[state.index];
        if (cur && state.map && validCoord(cur.lat, cur.lon)) state.map.setView([cur.lat, cur.lon], cur.zoom || 6);
        return;
      }
      if (act === "wf-pause") {
        state.wfPaused = !state.wfPaused;
        actionEl.classList.toggle("sp-active", state.wfPaused);
        actionEl.textContent = state.wfPaused ? "Resume" : "Pause";
        return;
      }
      if (act === "wf-peak") {
        state.wfPeakHold = !state.wfPeakHold;
        actionEl.classList.toggle("sp-active", state.wfPeakHold);
        return;
      }
      if (act === "present-one") {
        e.stopPropagation();
        const id = actionEl.getAttribute("data-id");
        if (id && state.byId.has(id)) {
          if (!state.selected.includes(id)) state.selected.push(id);
          startPresentation([id]);
        }
        return;
      }
      if (act === "select-cat") {
        const cid = actionEl.getAttribute("data-cat");
        const list = filteredItems().filter(function (it) { return it.category === cid; });
        const cap = state.rowLimits.get(cid) || 40;
        const batch = list.slice(0, cap).map(function (it) { return it.id; });
        const allIn = batch.length > 0 && batch.every(function (id) { return state.selected.includes(id); });
        if (allIn) {
          const drop = new Set(batch);
          state.selected = state.selected.filter(function (id) { return !drop.has(id); });
        } else {
          for (const id of batch) {
            if (!state.selected.includes(id)) state.selected.push(id);
          }
        }
        renderPicker();
        return;
      }
      if (act === "row-more") {
        const cid = actionEl.getAttribute("data-cat");
        state.rowLimits.set(cid, (state.rowLimits.get(cid) || 40) + 40);
        renderPicker();
        return;
      }
      if (act === "scroll-left" || act === "scroll-right") {
        const row = actionEl.closest(".sp-row");
        const track = row && row.querySelector(".sp-track");
        if (track) track.scrollBy({ left: act === "scroll-left" ? -560 : 560, behavior: "smooth" });
        return;
      }
      if (act === "q-up" || act === "q-down" || act === "q-del") {
        const idx = Number(actionEl.getAttribute("data-idx"));
        if (act === "q-del") state.selected.splice(idx, 1);
        else if (act === "q-up" && idx > 0) {
          const tmp = state.selected[idx - 1];
          state.selected[idx - 1] = state.selected[idx];
          state.selected[idx] = tmp;
        } else if (act === "q-down" && idx < state.selected.length - 1) {
          const tmp = state.selected[idx + 1];
          state.selected[idx + 1] = state.selected[idx];
          state.selected[idx] = tmp;
        }
        renderPicker();
        return;
      }
    }

    const card = e.target.closest("[data-sp-card]");
    if (card) {
      const id = card.getAttribute("data-sp-card");
      if (state.selected.includes(id)) {
        state.selected = state.selected.filter(function (x) { return x !== id; });
      } else {
        state.selected.push(id);
      }
      updatePickerSelectionUI();
    }
  }

  function onKeyDown(e) {
    if (!state.overlay || state.overlay.hidden) return;
    if (e.key === "Escape") {
      e.preventDefault();
      if (state.view === "player" && state.visualFull) toggleVisualFull(false);
      else close();
      return;
    }
    if (state.view === "player") {
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        stopAuto();
        move(1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        stopAuto();
        move(-1);
      }
    }
  }

  // When launched from a layer, keep keyboard navigation inside the presentation
  // so Escape returns to that layer instead of also closing the layer underneath.
  root.addEventListener("keydown", function (e) {
    if (!state.layerReturn || !state.overlay || state.overlay.hidden) return;
    if (e.key === "Escape" || (state.view === "player" && (e.key === "ArrowRight" || e.key === "ArrowLeft"))) {
      if (e.target && e.target.closest && e.target.closest("input,select,textarea")) {
        if (e.key !== "Escape") return;
      }
      e.stopImmediatePropagation();
      onKeyDown(e);
    }
  }, true);

  function init(cfg) {
    state.cfg = cfg || {};
    const bindLaunch = function () {
      const btn = document.getElementById("open-presentation");
      if (btn && !btn._spBound) {
        btn._spBound = true;
        btn.addEventListener("click", function () { open(); });
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bindLaunch);
    } else {
      bindLaunch();
    }
  }

  root.SitePresentation = { init, open, openLayer, close };
})(window);
