/* globalbiblehistory.app only — Chronological Previous / Next Timeline switcher (GS-305).
 * Adds a Timeline Navigation bar to every Play Timeline popup on globalbiblehistory.app so the
 * reader can step from one timeline to the next (or previous) in chronological order, in
 * full-screen popup mode or in normal map + popup view. Switching turns the current timeline's
 * layer(s) off (and the map layers it drew), turns the target timeline's layer on, opens its
 * first stage, and keeps full-screen mode when it was on. Zero outbound links.
 */
(function (root) {
  "use strict";
  var doc = root.document;
  if (!doc) return;

  // Strict chronological order (earliest Biblical era -> latest Church History era).
  var TIMELINES = [
    { id: "full", keys: ["bt-timeline"], title: "Play Full Bible Timeline", short: "Full Bible Timeline", kind: "btl" },
    { id: "era0", keys: ["bt-era-0"], title: "Play Timeline: Creation, Flood & Babel", short: "Creation, Flood & Babel", kind: "btl", cat: "bible-era-0" },
    { id: "era1", keys: ["bt-era-1"], title: "Play Timeline: Patriarchs & Egypt", short: "Patriarchs & Egypt", kind: "btl", cat: "bible-era-1" },
    { id: "era2", keys: ["bt-era-2"], title: "Play Timeline: Exodus, Conquest & Judges", short: "Exodus, Conquest & Judges", kind: "btl", cat: "bible-era-2" },
    { id: "era3", keys: ["bt-era-3"], title: "Play Timeline: United Kingdom", short: "United Kingdom", kind: "btl", cat: "bible-era-3" },
    { id: "era4", keys: ["bt-era-4"], title: "Play Timeline: Divided Kingdom & Exile", short: "Divided Kingdom & Exile", kind: "btl", cat: "bible-era-4" },
    { id: "migr", keys: ["bt-play-tribe-migrations", "bm-play-tribe-migrations"], title: "Play Timeline: Tribe Migrations & Heraldry", short: "Tribe Migrations & Heraldry", kind: "panel", panel: "#bmt-panel" },
    { id: "era5", keys: ["bt-era-5"], title: "Play Timeline: Return, Empires & Maccabees", short: "Return, Empires & Maccabees", kind: "btl", cat: "bible-era-5" },
    { id: "jesus", keys: ["bt-jesus"], title: "Play Timeline: Life of Jesus", short: "Life of Jesus", kind: "btl", cat: "biblical-footsteps" },
    { id: "gospels", keys: ["bg-play-life-of-jesus"], title: "Play Timeline: Life of Jesus (3 BC – AD 31)", short: "Life of Jesus (3 BC – AD 31)", kind: "panel", panel: "#bgt-panel" },
    { id: "era6", keys: ["bt-era-6"], title: "Play Timeline: Early Church & Revelation", short: "Early Church & Revelation", kind: "btl", cat: "bible-era-6" },
    { id: "fall", keys: ["fj-play-fall-jerusalem"], title: "Play Timeline: Fall of Jerusalem (AD 64–74)", short: "Fall of Jerusalem (AD 64–74)", kind: "panel", panel: "#fjt-panel" },
    { id: "church", keys: ["bch-play-church-history"], title: "Play Timeline: Church History (AD 100 – Present)", short: "Church History (AD 100 – Present)", kind: "panel", panel: "#bcht-panel" }
  ];
  var N = TIMELINES.length;
  var ALL_TL_KEYS = [];
  TIMELINES.forEach(function (t) { t.keys.forEach(function (k) { ALL_TL_KEYS.push(k); }); });

  function X() { return root.GsaExtraLayers; }
  function isOn(k) { var x = X(); return Boolean(x && x.isOn && x.isOn(k)); }
  function setOn(k, on) {
    var x = X();
    if (!x || !x.setActive) return;
    if (isOn(k) === Boolean(on)) return;
    try { x.setActive(k, Boolean(on)); } catch (e) { /* never break the page */ }
  }
  function timelineOn(t) { return t.keys.some(isOn); }
  function indexOfTimeline(t) { return TIMELINES.indexOf(t); }

  // ------------------------------------------------------------------ track layers each timeline draws
  // Layers switched on while a timeline is showing belong to that timeline session, so switching
  // timelines can clear them from the map again. Layers already on before the timeline started stay.
  var sessions = {}; // timeline id -> { keys: {layerKey: true} }
  var lastOnKey = null; // most recently switched-on timeline key (decides which timeline is "current")

  function activeTimelines() {
    return TIMELINES.filter(timelineOn);
  }
  function currentTimeline() {
    var act = activeTimelines();
    if (!act.length) return null;
    if (lastOnKey) {
      for (var i = 0; i < act.length; i++) if (act[i].keys.indexOf(lastOnKey) >= 0) return act[i];
    }
    // Fall back to the one whose popup is visible, else the last in chronological order.
    for (var j = act.length - 1; j >= 0; j--) {
      var p = panelOf(act[j]);
      if (p && !p.hidden) return act[j];
    }
    return act[act.length - 1];
  }

  function hookSetActive() {
    var x = X();
    if (!x || !x.setActive || x.__gs305NavHook) return Boolean(x && x.__gs305NavHook);
    var orig = x.setActive;
    x.setActive = function (key, on) {
      var before = {};
      if (on && ALL_TL_KEYS.indexOf(key) < 0) {
        ALL_TL_KEYS.forEach(function (k) { before[k] = isOn(k); });
      }
      var wasOn = isOn(key);
      var r = orig.apply(this, arguments);
      try {
        if (ALL_TL_KEYS.indexOf(key) >= 0) {
          var t = TIMELINES.filter(function (tt) { return tt.keys.indexOf(key) >= 0; })[0];
          if (on && !wasOn) {
            lastOnKey = key;
            if (t && !sessions[t.id]) sessions[t.id] = { keys: {} };
          } else if (!on && t && !timelineOn(t)) {
            delete sessions[t.id];
            if (lastOnKey === key) lastOnKey = null;
          }
        } else if (on) {
          activeTimelines().forEach(function (t) {
            if (!sessions[t.id]) sessions[t.id] = { keys: {} };
            sessions[t.id].keys[key] = true;
          });
        }
      } catch (e) { /* tracking only */ }
      scheduleSync();
      return r;
    };
    x.__gs305NavHook = true;
    return true;
  }

  // ------------------------------------------------------------------ panels & full screen
  function panelOf(t) {
    if (!t) return null;
    if (t.kind === "btl") return doc.getElementById("btl-popup");
    return doc.querySelector(t.panel);
  }
  function visible(el) {
    if (!el || el.hidden) return false;
    var cs = root.getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden";
  }
  function isFullscreenFor(t) {
    var p = panelOf(t);
    if (p && (p.classList.contains("is-full") || p.classList.contains("gsa-popup-fs"))) return true;
    if (t && t.kind === "btl") {
      var sel = doc.getElementById("selected");
      if (sel && !sel.hidden && sel.classList.contains("gsa-popup-fs")) return true;
    }
    return false;
  }
  function enterFullscreen(t) {
    var p = panelOf(t);
    if (!p) return false;
    p.classList.remove("is-min");
    if (t.kind === "panel") {
      if (!p.classList.contains("is-full")) {
        var b = p.querySelector(".bmt-full, .bgt-full, .fjt-full, .bcht-full");
        if (b) b.click(); else p.classList.add("is-full");
      }
      return p.classList.contains("is-full");
    }
    if (!p.classList.contains("gsa-popup-fs")) {
      var fb = p.querySelector(".gsa-fs-btn");
      if (fb) { fb.click(); return p.classList.contains("gsa-popup-fs"); }
      return false;
    }
    return true;
  }
  function leaveFullscreen(t) {
    var p = panelOf(t);
    if (!p) return;
    if (p.classList.contains("is-full")) {
      var b = p.querySelector(".bmt-full, .bgt-full, .fjt-full, .bcht-full");
      if (b) b.click(); else p.classList.remove("is-full");
    }
  }

  // ------------------------------------------------------------------ stage position
  function stageInfo(t) {
    var first = false, last = false;
    try {
      if (t.kind === "btl") {
        var B = root.GsaBibleTimeline;
        if (!B) return { first: first, last: last };
        var st = B.getState();
        var list = B.getEntries() || [];
        var i = st.index, n = list.length;
        first = i <= 0;
        last = n > 0 && i >= n - 1;
        if (t.cat && n) {
          var f = -1, l = -1;
          for (var k = 0; k < n; k++) {
            if (list[k].catId === t.cat) { if (f < 0) f = k; l = k; }
          }
          if (f >= 0) { first = i <= f; last = i >= l; }
        }
      } else if (t.id === "migr") {
        var M = root.GsaBibleMigrationTimeline;
        var mt = M && M.state ? Number(M.state.t) : 0;
        first = mt <= 0.001; last = mt >= 0.999;
      } else if (t.id === "fall") {
        var F = root.GsaBibleFallJerusalemTimeline;
        if (F && F.state) { last = F.state.t >= 0.999; first = F.stageIndex ? F.stageIndex() <= 0 : F.state.t <= 0.001; }
      } else if (t.id === "gospels") {
        var G = root.GsaBibleGospelsTimeline;
        if (G && G.state) { first = G.state.index <= 0; last = G.state.index >= ((G.steps && G.steps().length) || 34) - 1 || /Complete/i.test(statusText("#bgt-status")); }
      } else if (t.id === "church") {
        var C = root.GsaBibleChurchHistoryTimeline;
        if (C && C.state) { first = C.state.index <= 0; last = C.state.index >= ((C.steps && C.steps().length) || 64) - 1 || /Complete/i.test(statusText("#bcht-status")); }
      }
    } catch (e) { /* stage info is cosmetic */ }
    return { first: first, last: last };
  }
  function statusText(sel) { var e = doc.querySelector(sel); return e ? e.textContent || "" : ""; }

  // ------------------------------------------------------------------ nav bar
  var ICON_PREV = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 5h2.4v14H6zM19 5v14l-9.5-7z" fill="currentColor"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15.6 5H18v14h-2.4zM5 5v14l9.5-7z" fill="currentColor"/></svg>';

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function makeBar() {
    var bar = doc.createElement("div");
    bar.className = "gs305-tl-nav";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Previous or next timeline");
    bar.innerHTML =
      '<div class="gs305-tl-nav-head"><span class="gs305-tl-nav-label">Timeline Navigation</span><span class="gs305-tl-nav-pos" data-gs305-pos></span></div>' +
      '<div class="gs305-tl-nav-end" data-gs305-end hidden></div>' +
      '<div class="gs305-tl-nav-row">' +
        '<button type="button" class="gs305-tl-btn gs305-tl-prev" data-gs305-prev></button>' +
        '<button type="button" class="gs305-tl-btn gs305-tl-next" data-gs305-next></button>' +
      '</div>';
    bar.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-gs305-prev], [data-gs305-next]") : null;
      if (!b || b.disabled) return;
      ev.preventDefault();
      ev.stopPropagation();
      var id = bar.getAttribute("data-gs305-timeline");
      var idx = -1;
      TIMELINES.forEach(function (t, i) { if (t.id === id) idx = i; });
      if (idx < 0) return;
      var to = b.hasAttribute("data-gs305-prev") ? idx - 1 : idx + 1;
      if (to < 0 || to >= N) return;
      switchTimeline(TIMELINES[idx], TIMELINES[to]);
    });
    bar.addEventListener("pointerdown", function (ev) { ev.stopPropagation(); });
    bar.addEventListener("mousedown", function (ev) { ev.stopPropagation(); });
    return bar;
  }

  function anchorFor(t, panel) {
    if (t.kind === "btl") return panel.querySelector(".btl-transport");
    if (t.id === "migr") return panel.querySelector(".bmt-controls");
    if (t.id === "gospels") return panel.querySelector(".bgt-controls");
    if (t.id === "fall") return panel.querySelector(".fjt-controls");
    if (t.id === "church") return panel.querySelector(".bcht-controls");
    return null;
  }

  function renderBar(bar, t) {
    var idx = indexOfTimeline(t);
    var prev = idx > 0 ? TIMELINES[idx - 1] : null;
    var next = idx < N - 1 ? TIMELINES[idx + 1] : null;
    var info = stageInfo(t);
    bar.setAttribute("data-gs305-timeline", t.id);
    var sig = [t.id, info.first, info.last].join("|");
    if (bar.getAttribute("data-gs305-sig") === sig) return;
    bar.setAttribute("data-gs305-sig", sig);
    bar.querySelector("[data-gs305-pos]").textContent = "Timeline " + (idx + 1) + " of " + N + " · " + t.short;
    var pb = bar.querySelector("[data-gs305-prev]");
    var nb = bar.querySelector("[data-gs305-next]");
    if (prev) {
      pb.disabled = false;
      pb.innerHTML = ICON_PREV + '<span class="gs305-tl-txt"><small>Previous Timeline</small><b>' + esc(prev.short) + '</b></span>';
      pb.title = "Previous Timeline: " + prev.title;
      pb.setAttribute("aria-label", "Previous Timeline: " + prev.title);
    } else {
      pb.disabled = true;
      pb.innerHTML = ICON_PREV + '<span class="gs305-tl-txt"><small>Previous Timeline</small><b>First timeline</b></span>';
      pb.title = "This is the first timeline";
      pb.setAttribute("aria-label", "No previous timeline");
    }
    if (next) {
      nb.disabled = false;
      nb.innerHTML = '<span class="gs305-tl-txt"><small>Next Timeline</small><b>' + esc(next.short) + '</b></span>' + ICON_NEXT;
      nb.title = "Next Timeline: " + next.title;
      nb.setAttribute("aria-label", "Next Timeline: " + next.title);
    } else {
      nb.disabled = true;
      nb.innerHTML = '<span class="gs305-tl-txt"><small>Next Timeline</small><b>Last timeline</b></span>' + ICON_NEXT;
      nb.title = "This is the last timeline";
      nb.setAttribute("aria-label", "No next timeline");
    }
    var end = bar.querySelector("[data-gs305-end]");
    bar.classList.toggle("is-last-stage", Boolean(info.last));
    bar.classList.toggle("is-first-stage", Boolean(info.first) && !info.last);
    nb.classList.toggle("is-cta", Boolean(info.last) && Boolean(next));
    pb.classList.toggle("is-cta", Boolean(info.first) && !info.last && Boolean(prev));
    if (info.last) {
      end.hidden = false;
      end.textContent = next ? "End of this timeline — continue to the Next Timeline ▶" : "End of this timeline — this is the last timeline.";
    } else if (info.first && prev) {
      end.hidden = false;
      end.textContent = "Start of this timeline — ◀ Previous Timeline is available.";
    } else {
      end.hidden = true;
    }
  }

  function sync() {
    hookSetActive();
    var act = activeTimelines();
    // Remove bars from panels that no longer show an active timeline.
    var bars = doc.querySelectorAll(".gs305-tl-nav");
    for (var i = 0; i < bars.length; i++) {
      var owner = bars[i].closest("#btl-popup, #bmt-panel, #bgt-panel, #fjt-panel, #bcht-panel");
      var keep = Boolean(owner) && act.some(function (t) { return panelOf(t) === owner && timelineForPanel(owner, act) === t; });
      if (!keep) bars[i].parentNode.removeChild(bars[i]);
    }
    // Shared #btl-popup: title reflects the active shared timeline.
    var btl = doc.getElementById("btl-popup");
    act.forEach(function (t) {
      var p = panelOf(t);
      if (!p || timelineForPanel(p, act) !== t) return;
      if (t.kind === "btl") {
        var title = p.querySelector(".btl-title");
        if (title && title.textContent !== t.title) title.textContent = t.title;
      }
      var anchor = anchorFor(t, p);
      if (!anchor || !anchor.parentNode) return;
      var bar = p.querySelector(".gs305-tl-nav");
      if (!bar) bar = makeBar();
      if (anchor.nextSibling !== bar) anchor.parentNode.insertBefore(bar, anchor.nextSibling);
      renderBar(bar, t);
    });
    if (btl && !act.some(function (t) { return t.kind === "btl"; })) {
      var tt = btl.querySelector(".btl-title");
      if (tt && tt.textContent !== "Bible Timeline") tt.textContent = "Bible Timeline";
    }
  }
  // When two timelines share a panel (the shared Bible Timeline popup), pick the current one.
  function timelineForPanel(panel, act) {
    var cur = currentTimeline();
    if (cur && panelOf(cur) === panel) return cur;
    var same = act.filter(function (t) { return panelOf(t) === panel; });
    return same.length ? same[same.length - 1] : null;
  }

  var syncTimer = 0;
  function scheduleSync() {
    if (syncTimer) return;
    syncTimer = root.setTimeout(function () { syncTimer = 0; try { sync(); } catch (e) {} }, 40);
  }

  // ------------------------------------------------------------------ switching
  var switching = false;
  function switchTimeline(from, to) {
    if (switching || !from || !to) return;
    switching = true;
    var fs = isFullscreenFor(from);
    var sel = doc.getElementById("selected");
    var selWasFs = Boolean(sel && !sel.hidden && sel.classList.contains("gsa-popup-fs"));
    var owned = {};
    activeTimelines().forEach(function (t) {
      var s = sessions[t.id];
      if (s) Object.keys(s.keys).forEach(function (k) { owned[k] = true; });
    });
    var leaving = activeTimelines().filter(function (t) { return t !== to; });

    // 1) Turn the target timeline on (opens its popup at stage 1).
    setOn(to.keys[0], true);

    // 2) Turn off every other timeline and the map layers they drew.
    leaving.forEach(function (t) { t.keys.forEach(function (k) { setOn(k, false); }); });
    Object.keys(owned).forEach(function (k) {
      if (ALL_TL_KEYS.indexOf(k) >= 0) return;
      setOn(k, false);
    });
    if (from.kind === "btl" || to.kind === "btl") {
      // The shared player's pin card belongs to the old stage; hide it unless the new timeline drew it.
      if (sel && !sel.hidden && from.kind === "btl" && to.kind !== "btl") {
        if (sel.classList.contains("gsa-popup-fs")) {
          var sfb = sel.querySelector(".gsa-fs-btn");
          if (sfb) sfb.click();
        }
        var cb = doc.getElementById("selected-close");
        if (cb) cb.click(); else sel.hidden = true;
      }
    }
    lastOnKey = to.keys[0];

    // 3) Keep full-screen mode if it was on; otherwise stay in normal map + popup view.
    var tries = 0;
    (function restore() {
      var p = panelOf(to);
      if (p && visible(p)) {
        if (fs) {
          if (to.kind === "btl" && selWasFs && from.kind === "btl") {
            // The stage card itself was full screen: keep that card full screen.
            var s2 = doc.getElementById("selected");
            if (s2 && !s2.hidden && !s2.classList.contains("gsa-popup-fs")) {
              var b2 = s2.querySelector(".gsa-fs-btn");
              if (b2) { b2.click(); finish(); return; }
            } else if (s2 && !s2.hidden) { finish(); return; }
          }
          if (enterFullscreen(to) || ++tries > 30) { finish(); return; }
        } else {
          if (to.kind === "panel") leaveFullscreen(to);
          finish();
          return;
        }
      } else if (++tries > 40) { finish(); return; }
      root.setTimeout(restore, 50);
    })();
    function finish() {
      switching = false;
      scheduleSync();
      try { root.dispatchEvent(new CustomEvent("gs305-timeline-switched", { detail: { from: from.id, to: to.id, fullscreen: fs } })); } catch (e) {}
    }
  }

  // ------------------------------------------------------------------ boot
  function boot() {
    hookSetActive();
    new MutationObserver(scheduleSync).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"], characterData: true });
    root.setInterval(function () { hookSetActive(); if (activeTimelines().length) scheduleSync(); }, 500);
    scheduleSync();
  }
  if (doc.body) boot(); else doc.addEventListener("DOMContentLoaded", boot);

  root.GsaBibleTimelineNav = {
    timelines: TIMELINES.map(function (t, i) { return { order: i + 1, id: t.id, keys: t.keys.slice(), title: t.title }; }),
    current: function () { var c = currentTimeline(); return c ? c.id : null; },
    switchTo: function (id) {
      var cur = currentTimeline();
      var to = TIMELINES.filter(function (t) { return t.id === id; })[0];
      if (cur && to) switchTimeline(cur, to);
    },
    sync: sync
  };
})(window);
