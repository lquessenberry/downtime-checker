/* globalbiblehistory.app only (GS-253 / GS-256, Will Dec 24 2026): Bible Timeline layer and
 * per-category timeline layers with chronological player popup. Supports three playback modes:
 *   - Pins: plays dated Biblical pins chronologically
 *   - Territories: plays dated Biblical territory polygon overlays chronologically
 *   - Both: plays dated pins chronologically while automatically shifting each era's territory
 *     polygon overlay on the 3D globe
 * Plain text only: zero outbound links.
 */
(function (root) {
  "use strict";
  var REG = root.GSX_REGISTRY;
  if (!REG || !REG.layers) return;

  var KEY = "bt-timeline";
  var GROUP = "bible-timeline";
  var KIND = "bible-timeline";

  var CAT_TIMELINES = [
    { key: "bt-era-0", group: GROUP, targetGroup: "bible-era-0", name: "Play Timeline: Creation, Flood & Babel", sub: "Creation, Flood & Babel" },
    { key: "bt-era-1", group: GROUP, targetGroup: "bible-era-1", name: "Play Timeline: Patriarchs & Egypt", sub: "Patriarchs & Egypt" },
    { key: "bt-era-2", group: GROUP, targetGroup: "bible-era-2", name: "Play Timeline: Exodus, Conquest & Judges", sub: "Exodus, Conquest & Judges" },
    { key: "bt-era-3", group: GROUP, targetGroup: "bible-era-3", name: "Play Timeline: United Kingdom", sub: "United Kingdom" },
    { key: "bt-era-4", group: GROUP, targetGroup: "bible-era-4", name: "Play Timeline: Divided Kingdom & Exile", sub: "Divided Kingdom & Exile" },
    { key: "bt-era-5", group: GROUP, targetGroup: "bible-era-5", name: "Play Timeline: Return, Empires & Maccabees", sub: "Return, Empires & Maccabees" },
    { key: "bt-jesus", group: GROUP, targetGroup: "biblical-footsteps", name: "Play Timeline: Life of Jesus", sub: "Biblical Footsteps" },
    { key: "bt-era-6", group: GROUP, targetGroup: "bible-era-6", name: "Play Timeline: Early Church & Revelation", sub: "Early Church & Revelation" }
  ];

  var ALL_TIMELINE_KEYS = [KEY].concat(CAT_TIMELINES.map(function (c) { return c.key; }));
  var catByTimelineKey = {};
  CAT_TIMELINES.forEach(function (c) { catByTimelineKey[c.key] = c.targetGroup; });

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function formatYear(y) {
    if (!Number.isFinite(y)) return "";
    if (y < 0) return "c. " + Math.abs(Math.round(y)) + " BC";
    return "c. AD " + Math.round(y);
  }

  // Register top-of-menu Bible Timeline category and layer before extra-layers.js builds sidebar.
  if (!REG.newGroups.some(function (g) { return g.id === GROUP; })) {
    REG.newGroups.unshift({ id: GROUP, label: "Bible Timeline" });
  }
  if (!REG.layers.some(function (l) { return l.key === KEY; })) {
    REG.layers.unshift({
      key: KEY,
      name: "Play Full Bible Timeline",
      group: GROUP,
      sub: "Chronological Player",
      kind: KIND,
      color: "#12b76a",
      count: 393,
      desc: "Play dated Biblical pins, territory polygon overlays, or both together across all eight eras in chronological order from oldest to newest.",
      credit: "Dates are approximate and follow traditional Biblical chronology."
    });
  }

  // Register per-era timeline layers inside the dedicated Bible Timeline category (GS-258),
  // so era categories hold only map, territory and world-kingdom layers.
  CAT_TIMELINES.forEach(function (ct) {
    if (REG.layers.some(function (l) { return l.key === ct.key; })) return;
    REG.layers.push({
      key: ct.key,
      name: ct.name,
      group: ct.group,
      sub: ct.sub,
      kind: KIND,
      color: "#12b76a",
      count: 0,
      desc: "Start the Bible Timeline player at " + ct.sub + " and play Pins, Territories, or Both in chronological order.",
      credit: "Dates are approximate and follow traditional Biblical chronology."
    });
  });

  // ------------------------------------------------------------------ unified pin & territory indexes
  var pinTimeline = null;
  var terrTimeline = null;
  var catsList = [];
  var layersByCat = {};

  function buildPinTimeline() {
    if (pinTimeline && pinTimeline.length) return pinTimeline;
    var eras = root.GsaBibleEras;
    var bf = root.GsaBiblicalFootsteps;
    var cats = (eras && eras.cats) ? eras.cats.slice() : [];
    catsList = cats;
    var catOrder = {};
    layersByCat = {};
    cats.forEach(function (c, idx) {
      catOrder[c.id] = idx;
      layersByCat[c.id] = [];
    });

    var catLabelMap = {};
    cats.forEach(function (c) { catLabelMap[c.id] = c.label; });

    var entries = [];
    var layerSeq = 0;

    // 1) All layers from bible-eras.js (including cp-exodus-route-traditional-sites)
    var eraLayers = [];
    if (eras) {
      if (Array.isArray(eras.allLayers) && eras.allLayers.length) {
        eraLayers = eras.allLayers;
      } else if (eras.byLayer) {
        Object.keys(eras.byLayer).forEach(function (k) { eraLayers.push(eras.byLayer[k]); });
      } else if (Array.isArray(eras.layers)) {
        eraLayers = eras.layers;
      }
    }

    eraLayers.forEach(function (def) {
      var lOrd = layerSeq++;
      var cId = def.group || "bible-era-1";
      if (!layersByCat[cId]) layersByCat[cId] = [];
      if (layersByCat[cId].indexOf(def.key) < 0) layersByCat[cId].push(def.key);

      (def.pins || []).forEach(function (p, pIdx) {
        var ys = Number(p.yearStart);
        var ye = Number(p.yearEnd);
        if (!Number.isFinite(ys)) ys = 0;
        if (!Number.isFinite(ye)) ye = ys;
        var item = {
          lat: p.lat,
          lon: p.lon,
          name: p.name,
          region: p.region,
          events: p.events || [],
          yearStart: ys,
          yearEnd: ye,
          dateLabel: p.dateLabel || formatYear(ys),
          beLayer: def.key,
          xl: true,
          xlKey: def.key,
          layer: "xl:" + def.key,
          kind: def.name,
          size: 11
        };
        entries.push({
          entryKind: "pin",
          layerKey: def.key,
          layerName: def.name,
          layerColor: def.color || "#f2c14e",
          catId: cId,
          catLabel: catLabelMap[cId] || cId,
          catOrder: catOrder[cId] != null ? catOrder[cId] : 99,
          layerOrder: lOrd,
          pinOrder: pIdx,
          name: p.name,
          lat: p.lat,
          lon: p.lon,
          region: p.region || "",
          yearStart: ys,
          yearEnd: ye,
          dateLabel: item.dateLabel,
          item: item
        });
      });
    });

    // 2) Life of Jesus layer from biblical-footsteps.js (bf-jesus)
    if (bf && Array.isArray(bf.places)) {
      var bfOrd = layerSeq++;
      var bfKey = bf.key || "bf-jesus";
      var bfGroup = bf.group || "biblical-footsteps";
      var bfName = bf.name || "Jesus";
      if (!layersByCat[bfGroup]) layersByCat[bfGroup] = [];
      if (layersByCat[bfGroup].indexOf(bfKey) < 0) layersByCat[bfGroup].push(bfKey);

      bf.places.forEach(function (p, pIdx) {
        var meta = p[1] || {};
        var ev = bf.eventsOf ? bf.eventsOf(p) : (p[2] || []).slice();
        var ys = Number(meta.yearStart);
        var ye = Number(meta.yearEnd);
        if (!Number.isFinite(ys)) ys = 0;
        if (!Number.isFinite(ye)) ye = ys;
        var dl = bf.spanLabel ? bf.spanLabel(ev) : (ev[0] && ev[0].dateLabel) || formatYear(ys);
        var item = {
          lat: meta.lat,
          lon: meta.lon,
          name: p[0],
          region: meta.region || "",
          events: ev,
          yearStart: ys,
          yearEnd: ye,
          dateLabel: dl,
          bf: true,
          xl: true,
          xlKey: bfKey,
          layer: "xl:" + bfKey,
          kind: bfName,
          size: 11
        };
        entries.push({
          entryKind: "pin",
          layerKey: bfKey,
          layerName: bfName,
          layerColor: bf.color || "#f2c14e",
          catId: bfGroup,
          catLabel: catLabelMap[bfGroup] || "5 BC – AD 33 · Life of Jesus",
          catOrder: catOrder[bfGroup] != null ? catOrder[bfGroup] : 6,
          layerOrder: bfOrd,
          pinOrder: pIdx,
          name: p[0],
          lat: meta.lat,
          lon: meta.lon,
          region: meta.region || "",
          yearStart: ys,
          yearEnd: ye,
          dateLabel: dl,
          item: item
        });
      });
    }

    // Strict chronological sort: oldest to newest
    entries.sort(function (a, b) {
      return (a.yearStart - b.yearStart) ||
        (a.yearEnd - b.yearEnd) ||
        (a.catOrder - b.catOrder) ||
        (a.layerOrder - b.layerOrder) ||
        (a.pinOrder - b.pinOrder);
    });
    entries.forEach(function (e, i) { e.index = i; });
    pinTimeline = entries;

    // Populate accurate pin counts on the registry layers
    var countsByCat = {};
    entries.forEach(function (e) { countsByCat[e.catId] = (countsByCat[e.catId] || 0) + 1; });
    REG.layers.forEach(function (l) {
      if (l.key === KEY) l.count = entries.length;
      else if (catByTimelineKey[l.key]) l.count = countsByCat[catByTimelineKey[l.key]] || 0;
    });

    return pinTimeline;
  }

  function buildTerrTimeline() {
    if (terrTimeline && terrTimeline.length) return terrTimeline;
    var BT = root.GsaBibleTerritories;
    var BW = root.GsaBibleWorldKingdoms;
    var list = [];
    if (state.includeWorldKingdoms && BW && BW.getEra0TimelineEntries) {
      list = list.concat(BW.getEra0TimelineEntries());
    }
    if (BT && BT.getEntries) {
      list = list.concat(BT.getEntries());
    }
    list.forEach(function (e, i) { e.index = i; });
    terrTimeline = list;
    return terrTimeline;
  }

  function activeList() {
    if (state.mode === "territories") return buildTerrTimeline();
    return buildPinTimeline();
  }

  // Initialize pin counts immediately so sidebar badges show real counts even before turning on.
  buildPinTimeline();

  // ------------------------------------------------------------------ state & timing
  var state = {
    open: false,
    playing: false,
    minimized: false,
    mode: root.GsaBibleTerritories ? "both" : "pins", // "pins" | "territories" | "both"
    index: 0,
    secondsPerPin: 8,
    speed: 1.0,
    removePrevCat: false,
    includeWorldKingdoms: Boolean(root.GsaBibleWorldKingdoms),
    activeCatId: null,
    activeTerrLayerKey: null,
    activeWorldLayerKey: null,
    activeTimelineKey: null,
    switchingTimeline: false,
    dwellStartMs: 0,
    dwellElapsedMs: 0,
    tickTimer: null,
    viewer: null
  };

  var ui = {};
  var resizeObs = null;

  function effectiveDwellMs() {
    var sec = Math.max(1.0, state.secondsPerPin / Math.max(0.25, state.speed));
    return Math.round(sec * 1000);
  }

  function updateMobileOffset() {
    if (!ui.root || ui.root.hidden) {
      document.documentElement.style.removeProperty("--btl-mob-h");
      return;
    }
    var h = Math.ceil(ui.root.getBoundingClientRect().height || 0);
    if (h > 0) document.documentElement.style.setProperty("--btl-mob-h", h + "px");
  }

  function showEntryCard(entry) {
    var box = document.getElementById("selected");
    var body = document.getElementById("selected-body");
    if (!box || !entry) return;
    var X = root.GsaExtraLayers;
    var extra = (X && X.popupHtml) ? X.popupHtml(entry.item) : "";
    var html = "<b>" + esc(entry.layerName) + "</b> " + esc(entry.name) +
      "<br>" + Number(entry.lat).toFixed(2) + ", " + Number(entry.lon).toFixed(2) + extra;
    if (body) {
      body.innerHTML = html;
      body.scrollTop = 0;
    } else {
      box.innerHTML = html;
    }
    box.hidden = false;
  }

  function flyToEntry(entry) {
    var v = state.viewer;
    if (!v || v.isDestroyed() || !root.Cesium || !entry) return;
    if (entry.entryKind === "territory" && root.GsaBibleTerritories && root.GsaBibleTerritories.flyToTerritory) {
      root.GsaBibleTerritories.flyToTerritory(entry.layerKey, entry.terrId);
      return;
    }
    if (entry.entryKind === "world-kingdom" && root.GsaBibleWorldKingdoms) {
      if (root.GsaBibleWorldKingdoms.dataCache && root.GsaBibleWorldKingdoms.dataCache[entry.layerKey]) {
        root.GsaBibleWorldKingdoms.flyToKingdom(entry.layerKey, entry.kingdomId);
        return;
      }
      try {
        v.camera.cancelFlight();
        v.camera.flyTo({
          destination: root.Cesium.Cartesian3.fromDegrees(entry.lon, entry.lat, 3400000),
          duration: 0.9
        });
        if (v.scene && v.scene.requestRender) v.scene.requestRender();
      } catch (e) {}
      return;
    }
    if (!Number.isFinite(entry.lat) || !Number.isFinite(entry.lon)) return;
    try {
      v.camera.cancelFlight();
      var dest = root.Cesium.Cartesian3.fromDegrees(entry.lon, entry.lat, 650000);
      v.camera.flyTo({
        destination: dest,
        duration: 0.9
      });
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    } catch (e) { /* camera fly errors must not break playback */ }
  }

  function setLayerQuiet(key, on) {
    var X = root.GsaExtraLayers;
    if (!X || !key) return;
    var currentlyOn = Boolean(X.isOn && X.isOn(key));
    if (currentlyOn === Boolean(on)) return;
    root.__gsaTimelineStepping = true;
    try {
      X.setActive(key, Boolean(on));
    } finally {
      setTimeout(function () { root.__gsaTimelineStepping = false; }, 120);
    }
  }

  function syncTerritoryOverlayForCat(catId) {
    var BT = root.GsaBibleTerritories;
    if (!BT || !BT.byCat) return;
    var targetKey = BT.byCat[catId] || null;
    if (state.activeTerrLayerKey && state.activeTerrLayerKey !== targetKey) {
      setLayerQuiet(state.activeTerrLayerKey, false);
    }
    if (targetKey) {
      setLayerQuiet(targetKey, true);
    }
    state.activeTerrLayerKey = targetKey;
  }

  function syncWorldKingdomOverlayForCat(catId) {
    var BW = root.GsaBibleWorldKingdoms;
    if (!BW || !BW.byCat) return;
    var targetKey = state.includeWorldKingdoms ? (BW.byCat[catId] || null) : null;
    if (state.activeWorldLayerKey && state.activeWorldLayerKey !== targetKey) {
      setLayerQuiet(state.activeWorldLayerKey, false);
    }
    if (targetKey) {
      setLayerQuiet(targetKey, true);
    }
    state.activeWorldLayerKey = targetKey;
  }

  function syncLayersForEntry(entry) {
    var X = root.GsaExtraLayers;
    var BT = root.GsaBibleTerritories;
    var BW = root.GsaBibleWorldKingdoms;
    if (!X || !entry) return;

    if (state.mode === "territories") {
      state.activeCatId = entry.catId;
      if (entry.entryKind === "world-kingdom") {
        if (state.activeTerrLayerKey) {
          setLayerQuiet(state.activeTerrLayerKey, false);
          state.activeTerrLayerKey = null;
        }
        if (BT && BT.clearHighlight) BT.clearHighlight();
        syncWorldKingdomOverlayForCat(entry.catId);
        if (BW && BW.highlight && entry.kingdomId) {
          BW.highlight(entry.layerKey, entry.kingdomId);
          setTimeout(function () {
            if (state.open && state.mode === "territories") {
              BW.highlight(entry.layerKey, entry.kingdomId);
            }
          }, 350);
        }
        return;
      }
      if (BW && BW.clearHighlight) BW.clearHighlight();
      if (state.activeTerrLayerKey && state.activeTerrLayerKey !== entry.layerKey) {
        setLayerQuiet(state.activeTerrLayerKey, false);
      }
      setLayerQuiet(entry.layerKey, true);
      state.activeTerrLayerKey = entry.layerKey;
      syncWorldKingdomOverlayForCat(entry.catId);
      if (BT && BT.highlight && entry.terrId) {
        BT.highlight(entry.layerKey, entry.terrId);
      }
      return;
    }

    // Pins or Both mode: manage pin layers
    if (state.removePrevCat && state.activeCatId && state.activeCatId !== entry.catId) {
      var prevKeys = layersByCat[state.activeCatId] || [];
      prevKeys.forEach(function (k) {
        if (k !== entry.layerKey && X.isOn && X.isOn(k)) {
          X.setActive(k, false);
        }
      });
    }
    state.activeCatId = entry.catId;
    setLayerQuiet(entry.layerKey, true);

    if (state.mode === "both") {
      syncTerritoryOverlayForCat(entry.catId);
      syncWorldKingdomOverlayForCat(entry.catId);
    }
  }

  function stopTimer() {
    if (state.tickTimer) {
      clearInterval(state.tickTimer);
      state.tickTimer = null;
    }
  }

  function renderModeButtons() {
    if (!ui.modeBtns) return;
    ui.modeBtns.forEach(function (btn) {
      var m = btn.getAttribute("data-btl-mode");
      var active = m === state.mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
    var unit = state.mode === "territories" ? "step" : "pin";
    if (ui.secondsLabel) ui.secondsLabel.textContent = "Seconds / " + unit;
  }

  function renderStatus() {
    var list = activeList();
    var total = list.length;
    var entry = list[state.index] || null;
    var effSec = (effectiveDwellMs() / 1000).toFixed(1);
    var unit = state.mode === "territories" ? "step" : "pin";

    renderModeButtons();

    if (ui.stepPill) ui.stepPill.textContent = total ? (state.index + 1) + " / " + total : "0 / 0";
    if (ui.dateBadge) ui.dateBadge.textContent = entry ? entry.dateLabel : "—";
    if (ui.place) ui.place.textContent = entry ? entry.name : "—";
    if (ui.meta) ui.meta.textContent = entry ? (entry.catLabel + " · " + entry.layerName) : "";

    if (ui.statusTag) {
      if (state.playing) {
        ui.statusTag.textContent = "Playing";
        ui.statusTag.classList.add("is-playing");
      } else if (total > 0 && state.index >= total - 1) {
        ui.statusTag.textContent = "Complete";
        ui.statusTag.classList.remove("is-playing");
      } else {
        ui.statusTag.textContent = "Paused";
        ui.statusTag.classList.remove("is-playing");
      }
    }

    if (ui.scrub) {
      ui.scrub.max = String(Math.max(0, total - 1));
      ui.scrub.value = String(Math.min(state.index, Math.max(0, total - 1)));
    }
    if (ui.prevBtn) ui.prevBtn.disabled = state.index <= 0;
    if (ui.nextBtn) ui.nextBtn.disabled = state.index >= total - 1;

    if (ui.playBtn) {
      if (state.playing) {
        ui.playBtn.textContent = "Pause";
        ui.playBtn.classList.add("is-playing");
        ui.playBtn.setAttribute("aria-label", "Pause timeline");
      } else if (total > 0 && state.index >= total - 1) {
        ui.playBtn.textContent = "Replay";
        ui.playBtn.classList.remove("is-playing");
        ui.playBtn.setAttribute("aria-label", "Replay timeline from start");
      } else {
        ui.playBtn.textContent = "Play";
        ui.playBtn.classList.remove("is-playing");
        ui.playBtn.setAttribute("aria-label", "Play timeline");
      }
    }

    if (ui.speedVal) ui.speedVal.textContent = state.speed.toFixed(2).replace(/\.00$/, ".0") + "x";
    if (ui.dwellNote) ui.dwellNote.textContent = effSec + "s/" + unit;
    if (!state.playing && ui.dwellFill) ui.dwellFill.style.width = "0%";
  }

  function goToIndex(idx, opts) {
    var list = activeList();
    if (!list.length) return;
    var clamped = Math.max(0, Math.min(list.length - 1, idx));
    state.index = clamped;
    var entry = list[clamped];

    syncLayersForEntry(entry);
    showEntryCard(entry);
    flyToEntry(entry);

    state.dwellStartMs = Date.now();
    state.dwellElapsedMs = 0;
    if (ui.dwellFill) ui.dwellFill.style.width = "0%";

    if (opts && opts.pause) {
      pausePlayback();
    } else {
      renderStatus();
    }
  }

  function startTimerLoop() {
    stopTimer();
    state.dwellStartMs = Date.now();
    state.dwellElapsedMs = 0;
    state.tickTimer = setInterval(function () {
      if (!state.playing) { stopTimer(); return; }
      var totalMs = effectiveDwellMs();
      var elapsed = Date.now() - state.dwellStartMs;
      var pct = Math.min(100, Math.max(0, (elapsed / totalMs) * 100));
      if (ui.dwellFill) ui.dwellFill.style.width = pct.toFixed(1) + "%";
      if (elapsed >= totalMs) {
        var list = activeList();
        if (state.index < list.length - 1) {
          goToIndex(state.index + 1);
        } else {
          pausePlayback();
        }
      }
    }, 100);
  }

  function startPlayback() {
    var list = activeList();
    if (!list.length) return;
    if (state.index >= list.length - 1) {
      state.index = 0;
      goToIndex(0);
    } else {
      var entry = list[state.index];
      syncLayersForEntry(entry);
      showEntryCard(entry);
      flyToEntry(entry);
    }
    state.playing = true;
    startTimerLoop();
    renderStatus();
  }

  function pausePlayback() {
    state.playing = false;
    stopTimer();
    renderStatus();
  }

  function stepPrev() {
    pausePlayback();
    if (state.index > 0) goToIndex(state.index - 1, { pause: true });
  }

  function stepNext() {
    var list = activeList();
    pausePlayback();
    if (state.index < list.length - 1) goToIndex(state.index + 1, { pause: true });
  }

  function firstIndexForCategory(cId, listOverride) {
    var list = listOverride || activeList();
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].catId === cId) return i;
    }
    return 0;
  }

  function setMode(newMode) {
    if (newMode !== "pins" && newMode !== "territories" && newMode !== "both") return;
    if (newMode === state.mode) return;

    var prevList = activeList();
    var prevEntry = prevList[state.index] || null;
    var prevCatId = prevEntry ? prevEntry.catId : state.activeCatId;
    var prevYear = prevEntry ? prevEntry.yearStart : -2100;

    // If switching to Pins only, turn off any territory & world kingdom layer managed by the timeline
    if (newMode === "pins") {
      if (state.activeTerrLayerKey) {
        setLayerQuiet(state.activeTerrLayerKey, false);
        state.activeTerrLayerKey = null;
      }
      if (state.activeWorldLayerKey) {
        setLayerQuiet(state.activeWorldLayerKey, false);
        state.activeWorldLayerKey = null;
      }
    }
    if (root.GsaBibleTerritories && root.GsaBibleTerritories.clearHighlight && newMode !== "territories") {
      root.GsaBibleTerritories.clearHighlight();
    }
    if (root.GsaBibleWorldKingdoms && root.GsaBibleWorldKingdoms.clearHighlight && newMode !== "territories") {
      root.GsaBibleWorldKingdoms.clearHighlight();
    }

    state.mode = newMode;
    var nextList = activeList();
    populateStartFrom();

    // Find closest matching entry in the new mode (prefer same era, then closest year)
    var targetIdx = 0;
    if (prevCatId && nextList.length) {
      var catIdx = -1;
      for (var i = 0; i < nextList.length; i += 1) {
        if (nextList[i].catId === prevCatId) { catIdx = i; break; }
      }
      if (catIdx >= 0) {
        targetIdx = catIdx;
      } else {
        var bestDiff = Infinity;
        for (var j = 0; j < nextList.length; j += 1) {
          var d = Math.abs(nextList[j].yearStart - prevYear);
          if (d < bestDiff) { bestDiff = d; targetIdx = j; }
        }
      }
    }

    state.index = targetIdx;
    if (state.open && nextList.length) {
      goToIndex(targetIdx, { pause: !state.playing });
      if (state.playing) startTimerLoop();
    } else {
      renderStatus();
    }
  }

  function setIncludeWorldKingdoms(on) {
    var next = Boolean(on);
    if (next === state.includeWorldKingdoms) return;
    state.includeWorldKingdoms = next;
    if (ui.worldKingdoms) ui.worldKingdoms.checked = next;
    terrTimeline = null;
    if (!next) {
      if (state.activeWorldLayerKey) {
        setLayerQuiet(state.activeWorldLayerKey, false);
        state.activeWorldLayerKey = null;
      }
      if (root.GsaBibleWorldKingdoms && root.GsaBibleWorldKingdoms.clearHighlight) {
        root.GsaBibleWorldKingdoms.clearHighlight();
      }
    }
    if (state.mode === "territories") {
      var list = activeList();
      populateStartFrom();
      if (state.index >= list.length) state.index = 0;
      if (state.open && list.length) {
        goToIndex(state.index, { pause: !state.playing });
        if (state.playing) startTimerLoop();
      } else {
        renderStatus();
      }
    } else if (state.mode === "both" && state.open && next) {
      var cur = activeList()[state.index];
      if (cur) syncWorldKingdomOverlayForCat(cur.catId);
    }
  }

  function populateStartFrom() {
    if (!ui.startFrom) return;
    var list = activeList();
    var unitPlural = state.mode === "territories" ? "territories" : "pins";
    ui.startFrom.innerHTML = "";

    var opt0 = document.createElement("option");
    opt0.value = "idx:0";
    opt0.textContent = "Beginning (Oldest · " + (list[0] ? list[0].dateLabel : "") + ")";
    ui.startFrom.appendChild(opt0);

    var gCat = document.createElement("optgroup");
    gCat.label = "Start from Era (Category)";
    catsList.forEach(function (c) {
      var firstIdx = -1;
      var count = 0;
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].catId === c.id) {
          if (firstIdx < 0) firstIdx = i;
          count += 1;
        }
      }
      if (firstIdx >= 0) {
        var o = document.createElement("option");
        o.value = "cat:" + c.id;
        o.textContent = c.label + " (" + count + " " + unitPlural + ")";
        gCat.appendChild(o);
      }
    });
    ui.startFrom.appendChild(gCat);

    var gDate = document.createElement("optgroup");
    gDate.label = "Start from Date";
    var milestones = [
      { y: -2091, label: "c. 2091 BC · Call of Abraham" },
      { y: -1900, label: "c. 1900 BC · Jacob & Joseph" },
      { y: -1446, label: "c. 1446 BC · The Exodus" },
      { y: -1400, label: "c. 1400 BC · 12 Tribes & Conquest" },
      { y: -1050, label: "c. 1050 BC · United Kingdom" },
      { y: -930, label: "c. 930 BC · Divided Kingdom" },
      { y: -722, label: "c. 722 BC · Assyrian Exile" },
      { y: -586, label: "c. 586 BC · Babylonian Exile" },
      { y: -539, label: "c. 539 BC · Persian Return" },
      { y: -6, label: "c. 6 BC · Life of Jesus" },
      { y: 30, label: "AD 30 · Early Church & Roman Provinces" },
      { y: 95, label: "c. AD 95 · 7 Churches of Revelation" }
    ];
    milestones.forEach(function (m) {
      var idx = -1;
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].yearStart >= m.y) { idx = i; break; }
      }
      if (idx >= 0) {
        var o = document.createElement("option");
        o.value = "year:" + m.y;
        o.textContent = m.label;
        gDate.appendChild(o);
      }
    });
    ui.startFrom.appendChild(gDate);
  }

  function handleStartFromChange() {
    var val = ui.startFrom ? ui.startFrom.value : "idx:0";
    var list = activeList();
    var targetIdx = 0;
    if (val.indexOf("idx:") === 0) {
      targetIdx = parseInt(val.slice(4), 10) || 0;
    } else if (val.indexOf("cat:") === 0) {
      targetIdx = firstIndexForCategory(val.slice(4), list);
    } else if (val.indexOf("year:") === 0) {
      var y = parseInt(val.slice(5), 10);
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].yearStart >= y) { targetIdx = i; break; }
      }
    }
    goToIndex(targetIdx);
  }

  // ------------------------------------------------------------------ DOM construction
  function ensurePopup() {
    if (ui.root && document.body.contains(ui.root)) return ui.root;

    var el = document.createElement("section");
    el.id = "btl-popup";
    el.setAttribute("data-map-popup", "");
    el.setAttribute("aria-label", "Bible Timeline player");
    el.hidden = true;

    el.innerHTML =
      '<div class="btl-head">' +
        '<div class="btl-head-left">' +
          '<span class="btl-title">Bible Timeline</span>' +
          '<span class="btl-step-pill" data-btl-step>1 / 393</span>' +
        '</div>' +
        '<div class="btl-head-actions">' +
          '<button type="button" class="btl-min" aria-label="Minimize" title="Minimize">−</button>' +
          '<button type="button" class="btl-close" aria-label="Close" title="Close">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="btl-body">' +
        '<div class="btl-mode-bar" role="group" aria-label="Timeline playback mode">' +
          '<button type="button" class="btl-mode-btn" data-btl-mode="pins" aria-pressed="false">Pins</button>' +
          '<button type="button" class="btl-mode-btn" data-btl-mode="territories" aria-pressed="false">Territories</button>' +
          '<button type="button" class="btl-mode-btn is-active" data-btl-mode="both" aria-pressed="true">Both</button>' +
        '</div>' +
        '<div class="btl-now">' +
          '<div class="btl-now-top">' +
            '<span class="btl-date-badge" data-btl-date>c. 4000 BC</span>' +
            '<span class="btl-status-tag" data-btl-status>Paused</span>' +
          '</div>' +
          '<div class="btl-place" data-btl-place>Garden of Eden</div>' +
          '<div class="btl-meta" data-btl-meta></div>' +
        '</div>' +
        '<div class="btl-scrub-wrap">' +
          '<input type="range" class="btl-scrub" data-btl-scrub min="0" max="392" step="1" value="0" aria-label="Timeline position" />' +
          '<div class="btl-dwell-track"><div class="btl-dwell-fill" data-btl-dwell></div></div>' +
        '</div>' +
        '<div class="btl-transport">' +
          '<button type="button" class="btl-btn" data-btl-prev aria-label="Previous step">‹ Last</button>' +
          '<button type="button" class="btl-btn btl-btn-play" data-btl-play aria-label="Play timeline">Play</button>' +
          '<button type="button" class="btl-btn" data-btl-next aria-label="Next step">Next ›</button>' +
        '</div>' +
        '<div class="btl-controls-grid">' +
          '<div class="btl-field">' +
            '<div class="btl-field-head">' +
              '<label class="btl-label" for="btl-speed">Speed</label>' +
              '<span class="btl-val" data-btl-speed-val>1.0x</span>' +
            '</div>' +
            '<input id="btl-speed" type="range" class="btl-speed" data-btl-speed min="0.5" max="4" step="0.25" value="1" aria-label="Playback speed" />' +
          '</div>' +
          '<div class="btl-field">' +
            '<div class="btl-field-head">' +
              '<label class="btl-label" for="btl-seconds" data-btl-seconds-label>Seconds / pin</label>' +
              '<span class="btl-dwell-note" data-btl-dwell-note>8.0s / pin</span>' +
            '</div>' +
            '<select id="btl-seconds" class="btl-select" data-btl-seconds aria-label="Seconds per step">' +
              '<option value="3">3 seconds</option>' +
              '<option value="5">5 seconds</option>' +
              '<option value="8" selected>8 seconds</option>' +
              '<option value="10">10 seconds</option>' +
              '<option value="15">15 seconds</option>' +
              '<option value="20">20 seconds</option>' +
              '<option value="30">30 seconds</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="btl-field">' +
          '<label class="btl-label" for="btl-start-from">Start from</label>' +
          '<select id="btl-start-from" class="btl-select" data-btl-start-from aria-label="Start from date or era"></select>' +
        '</div>' +
        '<div class="btl-settings-pair">' +
          '<label class="btl-setting-row">' +
            '<input type="checkbox" data-btl-world-kingdoms ' + (state.includeWorldKingdoms ? 'checked ' : '') + '/>' +
            '<span class="btl-setting-text">Include World Kingdoms (global borders)</span>' +
          '</label>' +
          '<label class="btl-setting-row">' +
            '<input type="checkbox" data-btl-remove-prev />' +
            '<span class="btl-setting-text">Remove previous category pins</span>' +
          '</label>' +
        '</div>' +
      '</div>';

    document.body.appendChild(el);

    ui.root = el;
    ui.modeBtns = Array.prototype.slice.call(el.querySelectorAll("[data-btl-mode]"));
    ui.stepPill = el.querySelector("[data-btl-step]");
    ui.dateBadge = el.querySelector("[data-btl-date]");
    ui.statusTag = el.querySelector("[data-btl-status]");
    ui.place = el.querySelector("[data-btl-place]");
    ui.meta = el.querySelector("[data-btl-meta]");
    ui.scrub = el.querySelector("[data-btl-scrub]");
    ui.dwellFill = el.querySelector("[data-btl-dwell]");
    ui.prevBtn = el.querySelector("[data-btl-prev]");
    ui.playBtn = el.querySelector("[data-btl-play]");
    ui.nextBtn = el.querySelector("[data-btl-next]");
    ui.speed = el.querySelector("[data-btl-speed]");
    ui.speedVal = el.querySelector("[data-btl-speed-val]");
    ui.seconds = el.querySelector("[data-btl-seconds]");
    ui.secondsLabel = el.querySelector("[data-btl-seconds-label]");
    ui.dwellNote = el.querySelector("[data-btl-dwell-note]");
    ui.startFrom = el.querySelector("[data-btl-start-from]");
    ui.worldKingdoms = el.querySelector("[data-btl-world-kingdoms]");
    ui.removePrev = el.querySelector("[data-btl-remove-prev]");
    ui.minBtn = el.querySelector(".btl-min");
    ui.closeBtn = el.querySelector(".btl-close");

    populateStartFrom();

    ui.modeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        setMode(btn.getAttribute("data-btl-mode"));
      });
    });

    ui.playBtn.addEventListener("click", function () {
      if (state.playing) pausePlayback();
      else startPlayback();
    });
    ui.prevBtn.addEventListener("click", stepPrev);
    ui.nextBtn.addEventListener("click", stepNext);

    ui.scrub.addEventListener("input", function () {
      var idx = parseInt(ui.scrub.value, 10) || 0;
      goToIndex(idx, { pause: true });
    });

    ui.speed.addEventListener("input", function () {
      state.speed = parseFloat(ui.speed.value) || 1.0;
      renderStatus();
    });

    ui.seconds.addEventListener("change", function () {
      state.secondsPerPin = parseInt(ui.seconds.value, 10) || 8;
      renderStatus();
    });

    ui.startFrom.addEventListener("change", handleStartFromChange);

    if (ui.worldKingdoms) {
      ui.worldKingdoms.addEventListener("change", function () {
        setIncludeWorldKingdoms(Boolean(ui.worldKingdoms.checked));
      });
    }

    ui.removePrev.addEventListener("change", function () {
      state.removePrevCat = Boolean(ui.removePrev.checked);
    });

    ui.minBtn.addEventListener("click", function () {
      state.minimized = !state.minimized;
      ui.root.classList.toggle("is-min", state.minimized);
      ui.minBtn.textContent = state.minimized ? "+" : "−";
      ui.minBtn.setAttribute("aria-label", state.minimized ? "Restore" : "Minimize");
      ui.minBtn.title = state.minimized ? "Restore" : "Minimize";
      setTimeout(updateMobileOffset, 20);
    });

    ui.closeBtn.addEventListener("click", function () {
      var X = root.GsaExtraLayers;
      if (X && X.setActive) {
        ALL_TIMELINE_KEYS.forEach(function (k) {
          if (X.isOn && X.isOn(k)) X.setActive(k, false);
        });
      }
      closePopup();
    });

    if (typeof ResizeObserver !== "undefined") {
      resizeObs = new ResizeObserver(updateMobileOffset);
      resizeObs.observe(el);
    }
    root.addEventListener("resize", updateMobileOffset);

    return el;
  }

  function openPopupForLayer(layerKey, viewer) {
    state.viewer = viewer || state.viewer;
    var list = activeList();
    var el = ensurePopup();
    populateStartFrom();

    // Turn off any other active timeline toggle without closing the popup
    var X = root.GsaExtraLayers;
    state.switchingTimeline = true;
    try {
      ALL_TIMELINE_KEYS.forEach(function (k) {
        if (k !== layerKey && X && X.isOn && X.isOn(k)) X.setActive(k, false);
      });
    } finally {
      state.switchingTimeline = false;
    }

    state.activeTimelineKey = layerKey;
    state.open = true;
    state.minimized = false;
    el.classList.remove("is-min");
    if (ui.minBtn) {
      ui.minBtn.textContent = "−";
      ui.minBtn.setAttribute("aria-label", "Minimize");
    }
    el.hidden = false;
    document.body.classList.add("btl-open");
    if (root.GsaWelcome && root.GsaWelcome.close) {
      try { root.GsaWelcome.close(); } catch (e) {}
    }
    setTimeout(updateMobileOffset, 30);

    var catId = catByTimelineKey[layerKey] || null;
    if (catId) {
      state.index = firstIndexForCategory(catId, list);
      if (ui.startFrom) {
        var optVal = "cat:" + catId;
        var hasOpt = Array.prototype.some.call(ui.startFrom.options, function (o) { return o.value === optVal; });
        ui.startFrom.value = hasOpt ? optVal : "idx:0";
      }
    } else {
      state.index = 0;
      if (ui.startFrom) ui.startFrom.value = "idx:0";
    }

    if (list.length) {
      goToIndex(state.index);
      startPlayback();
    } else {
      renderStatus();
    }
  }

  function closePopup() {
    pausePlayback();
    state.open = false;
    state.activeTimelineKey = null;
    if (state.activeWorldLayerKey) {
      setLayerQuiet(state.activeWorldLayerKey, false);
      state.activeWorldLayerKey = null;
    }
    if (root.GsaBibleWorldKingdoms && root.GsaBibleWorldKingdoms.clearHighlight) {
      root.GsaBibleWorldKingdoms.clearHighlight();
    }
    if (ui.root) {
      if (ui.root.classList.contains("gsa-popup-fs")) {
        var fsBtn = ui.root.querySelector(".gsa-fs-btn");
        if (fsBtn) fsBtn.click();
      }
      ui.root.hidden = true;
    }
    document.body.classList.remove("btl-open");
    updateMobileOffset();
  }

  // ------------------------------------------------------------------ extra-layers loader
  var loader = {
    add: function (L, s, api) {
      var list = buildPinTimeline();
      var catId = catByTimelineKey[L.key] || null;
      var cnt = catId ? list.filter(function (e) { return e.catId === catId; }).length : list.length;
      L.count = cnt;
      s.count = cnt;
      openPopupForLayer(L.key, api.viewer());
      return { open: true, key: L.key };
    },
    remove: function (L) {
      if (state.switchingTimeline) return;
      if (!state.activeTimelineKey || state.activeTimelineKey === L.key) {
        closePopup();
      }
    }
  };

  // GS-258: the ALL switch of the Bible Timeline category must not start nine timelines.
  // Turning it on starts only Play Full Bible Timeline; when a timeline is already
  // playing, it turns the timeline off. Individual Play Timeline layers are unchanged.
  function isTimelineCatAll(btn) {
    if (!btn) return false;
    var id = btn.getAttribute("data-cat-all") || btn.getAttribute("data-welcome-cat-all");
    return id === "group-" + GROUP;
  }
  document.addEventListener("click", function (ev) {
    var btn = ev.target && ev.target.closest && ev.target.closest("[data-cat-all], [data-welcome-cat-all]");
    if (!isTimelineCatAll(btn)) return;
    ev.preventDefault();
    ev.stopPropagation();
    var X = root.GsaExtraLayers;
    if (!X || !X.setActive) return;
    var anyOn = ALL_TIMELINE_KEYS.some(function (k) { return X.isOn && X.isOn(k); });
    if (anyOn) {
      ALL_TIMELINE_KEYS.forEach(function (k) { if (X.isOn && X.isOn(k)) X.setActive(k, false); });
    } else {
      X.setActive(KEY, true);
    }
  }, true);

  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register(KIND, loader);
    registered = true;
    ALL_TIMELINE_KEYS.forEach(function (k) {
      var s = root.GsaExtraLayers.state && root.GsaExtraLayers.state[k];
      if (s && s.on && s.error) {
        root.GsaExtraLayers.setActive(k, false);
        root.GsaExtraLayers.setActive(k, true);
      }
    });
  }
  register();
  var tries = 0;
  var poll = setInterval(function () {
    register();
    if (registered || ++tries > 400) clearInterval(poll);
  }, 25);
  document.addEventListener("DOMContentLoaded", register);

  root.GsaBibleTimeline = {
    key: KEY,
    group: GROUP,
    catTimelines: CAT_TIMELINES,
    getEntries: activeList,
    getPinEntries: buildPinTimeline,
    getTerritoryEntries: buildTerrTimeline,
    getState: function () {
      var list = activeList();
      return {
        open: state.open,
        playing: state.playing,
        mode: state.mode,
        includeWorldKingdoms: state.includeWorldKingdoms,
        activeWorldLayerKey: state.activeWorldLayerKey,
        index: state.index,
        total: list.length,
        secondsPerPin: state.secondsPerPin,
        speed: state.speed,
        effectiveDwellMs: effectiveDwellMs(),
        removePrevCat: state.removePrevCat,
        activeCatId: state.activeCatId,
        activeTerrLayerKey: state.activeTerrLayerKey,
        activeTimelineKey: state.activeTimelineKey
      };
    },
    setMode: setMode,
    setIncludeWorldKingdoms: setIncludeWorldKingdoms,
    play: startPlayback,
    pause: pausePlayback,
    prev: stepPrev,
    next: stepNext,
    goTo: goToIndex
  };
})(window);
