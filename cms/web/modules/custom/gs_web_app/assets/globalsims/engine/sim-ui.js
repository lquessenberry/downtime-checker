/* Global Status · shared simulator controls (GsaSimUI).
 *
 * One set of parts for every simulator panel (Nuke, Disease, Chemical and
 * Biological), so they look and behave the same:
 *   dropdown()       the two-line picker (name + short line); every list gets its own picker
 *   enhanceSelect()  the same picker over a native <select> that stays the source of truth
 *   timeline()       length pickers (1-99 and a unit), Play / Pause, Reset, ‹ ›, speed, a slider, a readout
 *   player()         the play clock behind the timeline (pause, speed, end of timeline)
 *   parseDuration()  "10 days", "6 weeks", "3 months", "2 years", "10d", "6w" ...
 *   placeText()      the "Location" line shown after a map tap
 * Plain text only, no links. Original code for Global Status App.
 */
(function (root) {
  "use strict";

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function labelHtml(name, sub) {
    return "<strong>" + esc(name) + "</strong>" + (sub ? "<em>" + esc(sub) + "</em>" : "");
  }

  // ------------------------------------------------------------ dropdown
  // opts: { host, prefix, placeholder, onChoose(id), onGroup(id), label }
  // Ids follow <prefix>-drop, -drop-btn, -drop-label, -drop-menu, -tabs, -list.
  var drops = [];
  function dropdown(opts) {
    var p = opts.prefix;
    var host = opts.host;
    var wrap = document.getElementById(p + "-drop");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "hz-drop sim-drop";
      wrap.id = p + "-drop";
      wrap.innerHTML =
        '<button type="button" class="hz-drop-btn" id="' + p + '-drop-btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="' + p + '-drop-menu"' +
        (opts.label ? ' aria-label="' + esc(opts.label) + '"' : "") + ">" +
        '<span id="' + p + '-drop-label" class="hz-drop-label">' + esc(opts.placeholder || "Choose") + '</span><span class="hz-drop-caret" aria-hidden="true"></span></button>' +
        '<div class="hz-drop-menu" id="' + p + '-drop-menu" hidden>' +
        '<div class="hz-tabs" id="' + p + '-tabs" role="tablist" hidden></div>' +
        '<div class="hz-list" id="' + p + '-list" role="listbox"></div></div>';
      if (opts.before && opts.before.parentNode) opts.before.parentNode.insertBefore(wrap, opts.before);
      else host.appendChild(wrap);
    }
    var btn = wrap.querySelector(".hz-drop-btn");
    var menu = wrap.querySelector(".hz-drop-menu");
    var tabs = wrap.querySelector(".hz-tabs");
    var list = wrap.querySelector(".hz-list");
    var state = { open: false, items: [], groups: [], group: null, selected: null, label: null };
    var api = {
      el: wrap,
      isOpen: function () { return state.open; },
      setOpen: function (on) {
        on = Boolean(on) && !btn.disabled;
        if (on) drops.forEach(function (d) { if (d !== api && d.isOpen()) d.setOpen(false); });
        state.open = on;
        paint();
        if (typeof opts.onOpen === "function") opts.onOpen(on);
      },
      // r: { items:[{id,name,sub}], groups:[{id,label,count}], group, selected, label:{name,sub}, empty, disabled }
      render: function (r) {
        r = r || {};
        if (r.items) state.items = r.items;
        if (r.groups) state.groups = r.groups;
        if ("group" in r) state.group = r.group;
        if ("selected" in r) state.selected = r.selected;
        if ("label" in r) state.label = r.label;
        if (r.placeholder) opts.placeholder = r.placeholder;
        if ("empty" in r) state.empty = r.empty;
        if ("disabled" in r) { btn.disabled = Boolean(r.disabled); if (btn.disabled) state.open = false; }
        paint();
      }
    };
    function paint() {
      var lab = document.getElementById(p + "-drop-label");
      if (lab) lab.innerHTML = state.label && state.label.name ? labelHtml(state.label.name, state.label.sub) : esc(opts.placeholder || "Choose");
      btn.setAttribute("aria-expanded", state.open ? "true" : "false");
      menu.hidden = !state.open;
      wrap.classList.toggle("is-open", state.open);
      var g = state.groups || [];
      tabs.hidden = g.length < 2;
      tabs.innerHTML = g.length < 2 ? "" : g.map(function (x) {
        var on = x.id === state.group;
        return '<button type="button" role="tab" class="hz-tab' + (on ? " on" : "") + '" data-sim-group="' + esc(x.id) + '" aria-selected="' + on + '">' +
          esc(x.label) + (x.count != null ? " <em>" + esc(x.count) + "</em>" : "") + "</button>";
      }).join("");
      var items = state.items || [];
      list.innerHTML = items.length ? items.map(function (it) {
        var on = it.id === state.selected;
        return '<button type="button" role="option" class="hz-item' + (on ? " on" : "") + '" data-sim-item="' + esc(it.id) + '" aria-selected="' + on + '" aria-pressed="' + on + '">' +
          labelHtml(it.name, it.sub) + "</button>";
      }).join("") : '<p class="hz-empty">' + esc(state.empty || "Nothing to choose yet.") + "</p>";
      fitMenu();
      if (state.open) {
        var cur = list.querySelector(".hz-item.on");
        if (cur) {
          var mr = menu.getBoundingClientRect();
          var cr = cur.getBoundingClientRect();
          if (cr.top < mr.top) menu.scrollTop -= mr.top - cr.top;
          else if (cr.bottom > mr.bottom) menu.scrollTop += cr.bottom - mr.bottom;
        }
      }
    }
    // An open menu reaches exactly to the bottom edge of the scrolling panel that holds it,
    // so no slider or control below the picker peeks out under the open list.
    function scrollHost(el) {
      for (var n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        var oy = root.getComputedStyle ? root.getComputedStyle(n).overflowY : "";
        if (oy === "auto" || oy === "scroll") return n;
      }
      return null;
    }
    function fitMenu() {
      menu.style.maxHeight = "";
      if (!state.open) return;
      var sp = scrollHost(wrap);
      var vh = root.innerHeight || document.documentElement.clientHeight || 0;
      var br = btn.getBoundingClientRect();
      var top = 0, bottom = vh;
      if (sp) {
        var spr = sp.getBoundingClientRect();
        top = spr.top + sp.clientTop;
        bottom = Math.min(vh, top + sp.clientHeight);
      }
      var MIN = 180;
      var avail = bottom - br.bottom - 1;
      if (sp && avail < MIN) {
        // Scroll the panel so the picker button rises and the list has room.
        var room = Math.max(0, br.top - top - 8);
        var by = Math.min(room, MIN - avail);
        if (by > 0) { sp.scrollTop += by; br = btn.getBoundingClientRect(); avail = bottom - br.bottom - 1; }
      }
      if (avail > 60) menu.style.maxHeight = Math.floor(avail) + "px";
    }
    btn.addEventListener("click", function () { api.setOpen(!state.open); });
    tabs.addEventListener("click", function (e) {
      var b = e.target.closest("[data-sim-group]");
      if (!b) return;
      state.group = b.getAttribute("data-sim-group");
      if (typeof opts.onGroup === "function") opts.onGroup(state.group);
      paint();
    });
    list.addEventListener("click", function (e) {
      var b = e.target.closest("[data-sim-item]");
      if (!b) return;
      state.open = false;
      paint();
      if (typeof opts.onOpen === "function") opts.onOpen(false);
      if (typeof opts.onChoose === "function") opts.onChoose(b.getAttribute("data-sim-item"));
    });
    api.fit = fitMenu;
    drops.push(api);
    return api;
  }
  // One outside-click and Escape handler closes whichever picker is open.
  document.addEventListener("click", function (e) {
    drops.forEach(function (d) {
      if (!d.isOpen()) return;
      if (e.target && (d.el.contains(e.target) || !e.target.isConnected)) return;
      d.setOpen(false);
    });
  });
  if (root.addEventListener) root.addEventListener("resize", function () {
    drops.forEach(function (d) { if (d.isOpen() && d.fit) d.fit(); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    drops.forEach(function (d) { if (d.isOpen()) d.setOpen(false); });
  });

  // The same picker over a native select. The select stays in the form (hidden),
  // keeps its value and fires "change", so the code that reads it is unchanged.
  // describe(option) -> short second line.
  function enhanceSelect(select, opts) {
    if (!select || select.getAttribute("data-sim-drop")) return null;
    opts = opts || {};
    select.setAttribute("data-sim-drop", "1");
    select.classList.add("nuke-select-hidden");
    select.setAttribute("aria-hidden", "true");
    select.tabIndex = -1;
    var d = dropdown({
      host: select.parentNode,
      before: select,
      prefix: opts.prefix || (select.id + "-sim"),
      placeholder: opts.placeholder || "Choose",
      label: opts.label,
      onChoose: function (id) {
        if (select.value !== id) {
          select.value = id;
          select.dispatchEvent(new Event("change", { bubbles: true }));
        }
        sync();
      }
    });
    function sync() {
      var items = Array.prototype.map.call(select.options, function (o) {
        return { id: o.value, name: o.textContent, sub: opts.describe ? opts.describe(o) : "" };
      });
      var cur = select.options[select.selectedIndex];
      d.render({ items: items, selected: select.value, label: cur ? { name: cur.textContent, sub: opts.describe ? opts.describe(cur) : "" } : null });
    }
    select.addEventListener("change", sync);
    sync();
    d.sync = sync;
    return d;
  }

  // ------------------------------------------------------------ duration
  var UNITS = [
    { re: /^(m|min|mins|minute|minutes)$/, days: 1 / 1440, one: "minute" },
    { re: /^(h|hr|hrs|hour|hours)$/, days: 1 / 24, one: "hour" },
    { re: /^(d|day|days)$/, days: 1, one: "day" },
    { re: /^(w|wk|wks|week|weeks)$/, days: 7, one: "week" },
    { re: /^(mo|mon|mons|month|months)$/, days: 30, one: "month" },
    { re: /^(y|yr|yrs|year|years)$/, days: 365, one: "year" }
  ];
  // Returns { ok, days, text } or { ok:false, error }. A bare number is days.
  function parseDuration(text, opts) {
    opts = opts || {};
    var maxDays = opts.maxDays || 365 * 5;
    var minDays = opts.minDays || 1;
    var raw = String(text == null ? "" : text).trim().toLowerCase().replace(/,/g, " ").replace(/\band\b/g, " ");
    if (!raw) return { ok: false, error: "Type a length, for example 2 weeks, 3 months or 10d." };
    var re = /(\d+(?:\.\d+)?)\s*([a-z]*)/g;
    var total = 0, m, parts = [], used = "";
    while ((m = re.exec(raw))) {
      var n = Number(m[1]);
      var unitWord = m[2] || "d";
      var unit = null;
      for (var i = 0; i < UNITS.length; i += 1) if (UNITS[i].re.test(unitWord)) unit = UNITS[i];
      if (!unit) return { ok: false, error: "\"" + m[2] + "\" is not a unit I know. Use days, weeks, months or years (d, w, mo, y)." };
      total += n * unit.days;
      parts.push(n + " " + unit.one + (n === 1 ? "" : "s"));
      used += m[0];
    }
    if (!parts.length || used.replace(/\s/g, "").length !== raw.replace(/\s/g, "").length) {
      return { ok: false, error: "Type a number and a unit, for example 6 weeks or 2y." };
    }
    if (!(total > 0)) return { ok: false, error: "The length must be more than zero." };
    if (total < minDays) return { ok: false, error: "The shortest length is " + fmtDays(minDays) + "." };
    if (total > maxDays) return { ok: false, error: "The longest length is " + fmtDays(maxDays) + "." };
    return { ok: true, days: Math.round(total), text: parts.join(" ") };
  }
  function fmtDays(d) {
    if (d >= 365 && d % 365 === 0) return (d / 365) + (d === 365 ? " year" : " years");
    if (d >= 7 && d % 7 === 0) return (d / 7) + (d === 7 ? " week" : " weeks");
    return d + (d === 1 ? " day" : " days");
  }
  // A step that keeps the number of frames sensible for the length.
  function autoStep(days) {
    if (days <= 31) return { days: 1, unit: "Day" };
    if (days <= 210) return { days: 7, unit: "Week" };
    return { days: 30, unit: "Month" };
  }

  // ------------------------------------------------------------ player
  // opts: { count(), index(), seek(i), baseMs, onChange() }
  function player(opts) {
    var timer = 0;
    var api = { playing: false, speed: 1 };
    function tick() {
      timer = 0;
      if (!api.playing) return;
      var n = opts.count();
      var i = opts.index();
      if (i >= n - 1) { api.pause(); return; }
      opts.seek(i + 1, { fromPlay: true });
      if (opts.index() >= n - 1) { api.pause(); return; }
      if (api.playing) timer = setTimeout(tick, (opts.baseMs || 1600) / api.speed);
    }
    api.play = function () {
      var n = opts.count();
      if (n < 2) return;
      if (opts.index() >= n - 1) opts.seek(0, { fromPlay: true, instant: true });
      api.playing = true;
      if (timer) clearTimeout(timer);
      timer = setTimeout(tick, (opts.baseMs || 1600) / api.speed);
      if (opts.onChange) opts.onChange();
    };
    api.pause = function () {
      var was = api.playing;
      api.playing = false;
      if (timer) { clearTimeout(timer); timer = 0; }
      if (was && opts.onChange) opts.onChange();
    };
    api.toggle = function () { if (api.playing) api.pause(); else api.play(); };
    api.setSpeed = function (x) {
      api.speed = x > 0 ? x : 1;
      if (api.playing) { if (timer) clearTimeout(timer); timer = setTimeout(tick, (opts.baseMs || 1600) / api.speed); }
      if (opts.onChange) opts.onChange();
    };
    return api;
  }

  // ------------------------------------------------------------ timeline controls
  // Length = a number (1-99) and a unit, each from the shared picker.
  var UNIT_DEFS = {
    minute: { one: "Minute", many: "Minutes", days: 1 / 1440 },
    hour: { one: "Hour", many: "Hours", days: 1 / 24 },
    day: { one: "Day", many: "Days", days: 1 },
    week: { one: "Week", many: "Weeks", days: 7 },
    month: { one: "Month", many: "Months", days: 30 },
    year: { one: "Year", many: "Years", days: 365 }
  };
  var MAX_N = 99;
  function lengthText(n, unit) {
    var u = UNIT_DEFS[unit] || UNIT_DEFS.day;
    return n + " " + (n === 1 ? u.one : u.many).toLowerCase();
  }
  // Clamp a chosen length to maxDays. Returns { n, unit, days, text, note }.
  function clampLength(n, unit, maxDays, units) {
    n = Math.max(1, Math.min(MAX_N, Math.round(Number(n) || 1)));
    var u = UNIT_DEFS[unit] ? unit : "day";
    var days = n * UNIT_DEFS[u].days;
    var note = "";
    if (maxDays && days > maxDays + 1e-9) {
      // Largest whole count of the same unit that fits, else the biggest unit that fits.
      var fit = Math.floor(maxDays / UNIT_DEFS[u].days);
      if (fit < 1) {
        var list = (units || ["day", "week", "month", "year"]).slice().reverse();
        for (var i = 0; i < list.length; i += 1) {
          var f = Math.floor(maxDays / UNIT_DEFS[list[i]].days);
          if (f >= 1) { u = list[i]; fit = Math.min(MAX_N, f); break; }
        }
      }
      n = Math.max(1, Math.min(MAX_N, fit));
      days = n * UNIT_DEFS[u].days;
      note = "The longest length here is " + fmtDays(Math.round(maxDays)) + ", so it was set to " + lengthText(n, u) + ".";
    }
    return { n: n, unit: u, days: days, text: lengthText(n, u), note: note };
  }

  // cb: { onSpan(n, unit) -> {text, note}, onPlay(), onReset(), onStep(delta), onSeek(i), onSpeed(x) }
  // conf: { units: ["day","week","month","year"], n, unit }
  var SPEEDS = [1, 2, 4];
  function timeline(host, cb, conf) {
    conf = conf || {};
    var units = conf.units || ["day", "week", "month", "year"];
    var p = host.id || "sim";
    host.classList.add("sim-tl");
    host.innerHTML =
      '<div class="sim-tl-span">' +
      '  <p class="sim-tl-label">Timeline length</p>' +
      '  <div class="sim-tl-row"><div class="sim-tl-n"></div><div class="sim-tl-u"></div></div>' +
      '  <p class="sim-tl-hint" id="' + p + '-hint" aria-live="polite"></p>' +
      "</div>" +
      '<div class="sim-tl-controls">' +
      '  <button type="button" class="hz-play sim-tl-play" aria-pressed="false">Play</button>' +
      '  <button type="button" class="hz-play hz-arrow sim-tl-prev" aria-label="Previous step">‹</button>' +
      '  <button type="button" class="hz-play hz-arrow sim-tl-next" aria-label="Next step">›</button>' +
      '  <button type="button" class="hz-play sim-tl-reset" aria-label="Restart from the beginning">Reset</button>' +
      '  <span class="sim-tl-speed" role="group" aria-label="Playback speed">' +
      SPEEDS.map(function (s) { return '<button type="button" class="hz-chip sim-tl-x" data-sim-speed="' + s + '" aria-pressed="' + (s === 1) + '">' + s + "x</button>"; }).join("") +
      "  </span></div>" +
      '<input type="range" class="sim-tl-slider" min="0" max="0" step="1" value="0" aria-label="Position in the timeline">' +
      '<p class="sim-tl-readout" aria-live="polite"></p>';
    var q = function (s) { return host.querySelector(s); };
    var hint = q(".sim-tl-hint"), slider = q(".sim-tl-slider");
    var cur = { n: conf.n || 2, unit: conf.unit || units[0] };
    var noteText = "";
    var nums = [];
    for (var i = 1; i <= MAX_N; i += 1) nums.push({ id: String(i), name: String(i), sub: "" });
    var nDrop = dropdown({ host: q(".sim-tl-n"), prefix: p + "-num", placeholder: "Number", label: "Timeline number",
      onChoose: function (id) { choose(Number(id), cur.unit); } });
    var uDrop = dropdown({ host: q(".sim-tl-u"), prefix: p + "-unit", placeholder: "Unit", label: "Timeline unit",
      onChoose: function (id) { choose(cur.n, id); } });
    function paintLen() {
      nDrop.render({ items: nums, selected: String(cur.n), label: { name: String(cur.n), sub: "" } });
      uDrop.render({
        items: units.map(function (k) { return { id: k, name: cur.n === 1 ? UNIT_DEFS[k].one : UNIT_DEFS[k].many, sub: "" }; }),
        selected: cur.unit,
        label: { name: cur.n === 1 ? UNIT_DEFS[cur.unit].one : UNIT_DEFS[cur.unit].many, sub: "" }
      });
    }
    function choose(n, unit) {
      if (!cb.onSpan) return;
      var r = cb.onSpan(n, unit) || {};
      if (r.n) { cur.n = r.n; cur.unit = r.unit; } else { cur.n = n; cur.unit = unit; }
      noteText = r.note || "";
      hint.textContent = noteText || ("Timeline set to " + (r.text || lengthText(cur.n, cur.unit)) + ". Press Play.");
      paintLen();
    }
    paintLen();
    q(".sim-tl-play").addEventListener("click", function () { if (cb.onPlay) cb.onPlay(); });
    q(".sim-tl-reset").addEventListener("click", function () { if (cb.onReset) cb.onReset(); });
    q(".sim-tl-prev").addEventListener("click", function () { if (cb.onStep) cb.onStep(-1); });
    q(".sim-tl-next").addEventListener("click", function () { if (cb.onStep) cb.onStep(1); });
    q(".sim-tl-speed").addEventListener("click", function (e) {
      var b = e.target.closest("[data-sim-speed]");
      if (b && cb.onSpeed) cb.onSpeed(Number(b.getAttribute("data-sim-speed")));
    });
    // Dragging the slider pauses playback and moves the map with it.
    var seekRaf = 0;
    slider.addEventListener("pointerdown", function () { if (cb.onScrubStart) cb.onScrubStart(); });
    slider.addEventListener("input", function () {
      if (cb.onScrubStart) cb.onScrubStart();
      var v = Number(slider.value);
      if (seekRaf) cancelAnimationFrame(seekRaf);
      seekRaf = requestAnimationFrame(function () { seekRaf = 0; if (cb.onSeek) cb.onSeek(v); });
    });
    var last = {};
    // s: { count, index, playing, enabled, canPlay, readout, spanShown, spanEnabled, spanN, spanUnit, hint, speed }
    return {
      el: host,
      update: function (s) {
        s = s || {};
        last = s;
        var count = Math.max(0, s.count || 0);
        var enabled = Boolean(s.enabled) && count > 0;
        q(".sim-tl-span").hidden = s.spanShown === false;
        q(".sim-tl-row").hidden = s.pickersShown === false;
        q(".sim-tl-label").hidden = s.pickersShown === false;
        nDrop.render({ disabled: !s.spanEnabled });
        uDrop.render({ disabled: !s.spanEnabled });
        if (s.spanN && s.spanUnit && (s.spanN !== cur.n || s.spanUnit !== cur.unit)) { cur.n = s.spanN; cur.unit = s.spanUnit; paintLen(); }
        if (s.hint != null && !noteText) hint.textContent = s.hint;
        if (s.clearNote) { noteText = ""; hint.textContent = s.hint || ""; }
        var play = q(".sim-tl-play");
        play.hidden = s.canPlay === false;
        play.disabled = !enabled || count < 2;
        play.textContent = s.playing ? "Pause" : "Play";
        play.setAttribute("aria-pressed", s.playing ? "true" : "false");
        play.setAttribute("aria-label", s.playing ? "Pause" : "Play");
        q(".sim-tl-reset").hidden = s.canPlay === false;
        q(".sim-tl-reset").disabled = !enabled;
        q(".sim-tl-speed").hidden = s.canPlay === false;
        q(".sim-tl-prev").disabled = !enabled || s.index <= 0;
        q(".sim-tl-next").disabled = !enabled || s.index >= count - 1;
        slider.max = String(Math.max(0, count - 1));
        slider.disabled = !enabled || count < 2;
        if (String(slider.value) !== String(s.index || 0)) slider.value = String(s.index || 0);
        slider.setAttribute("aria-valuetext", s.readout || "");
        Array.prototype.forEach.call(host.querySelectorAll("[data-sim-speed]"), function (b) {
          var on = Number(b.getAttribute("data-sim-speed")) === (s.speed || 1);
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
        q(".sim-tl-readout").textContent = s.readout || "";
        host.classList.toggle("is-off", !enabled);
      },
      state: function () { return last; }
    };
  }

  // ------------------------------------------------------------ location line
  function placeText(lon, lat) {
    var la = Math.abs(lat).toFixed(2) + "° " + (lat >= 0 ? "N" : "S");
    var lo = Math.abs(lon).toFixed(2) + "° " + (lon >= 0 ? "E" : "W");
    return la + ", " + lo;
  }

  root.GsaSimUI = {
    dropdown: dropdown,
    enhanceSelect: enhanceSelect,
    timeline: timeline,
    player: player,
    parseDuration: parseDuration,
    clampLength: clampLength,
    lengthText: lengthText,
    UNITS: UNIT_DEFS,
    autoStep: autoStep,
    fmtDays: fmtDays,
    placeText: placeText,
    closeAll: function () { drops.forEach(function (d) { if (d.isOpen()) d.setOpen(false); }); }
  };
})(window);
