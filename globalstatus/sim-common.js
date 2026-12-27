/* Global Status · shared simulator helpers (GsaSimRegistry, GsaSimCommon)
 *
 * New simulators register here. Nuke, Disease, Chemical & Biological, and Tornado
 * stay on their own code paths. hazard-sim.js asks the registry only for ids
 * that are not those four.
 *
 * Cards are plain text. Sources are a title and a publisher. No links.
 */
(function (root) {
  "use strict";
  var BUILTIN = { tornado: 1, disease: 1, chembio: 1, effects: 1 };
  var reg = {};
  var busy = false;
  var mounted = {};

  function register(id, api) {
    if (!id || BUILTIN[id] || !api || typeof api.setActive !== "function") return false;
    reg[id] = api;
    return true;
  }
  function get(id) { return reg[id] || null; }
  function builtin(id) { return Boolean(BUILTIN[id]); }
  function ids() { return Object.keys(reg); }
  function each(fn) {
    var list = ids();
    for (var i = 0; i < list.length; i += 1) fn(reg[list[i]], list[i]);
  }
  function anyOn() {
    var on = false;
    each(function (api) { if (!on && api.isOn && api.isOn()) on = true; });
    return on;
  }
  function offExcept(keep) {
    if (busy) return;
    busy = true;
    try {
      each(function (api, id) {
        if (id === keep) return;
        if (api.isOn && api.isOn() && api.setActive) api.setActive(false);
      });
    } finally {
      busy = false;
    }
    stopSounds(keep);
  }
  function clearAll() {
    if (busy) return;
    busy = true;
    try {
      each(function (api) {
        if (api.clearAll) api.clearAll();
        else if (api.isOn && api.isOn() && api.setActive) api.setActive(false);
      });
    } finally {
      busy = false;
    }
    stopSounds(null);
  }
  function hideAll() {
    each(function (api) { if (api.hideHud) api.hideHud(); });
  }
  function initAll(options) {
    each(function (api) { if (api.init) api.init(options); });
  }
  function ownsPick(position) {
    var hit = false;
    each(function (api) {
      if (hit || !api.isOn || !api.isOn() || !api.ownsPick) return;
      if (api.ownsPick(position)) hit = true;
    });
    return hit;
  }
  function handleClick(position) {
    var taken = false;
    each(function (api) {
      if (taken || !api.isOn || !api.isOn() || !api.handleClick) return;
      if (api.handleClick(position)) taken = true;
    });
    return taken;
  }

  root.GsaSimRegistry = {
    register: register,
    get: get,
    builtin: builtin,
    ids: ids,
    each: each,
    anyOn: anyOn,
    offExcept: offExcept,
    clearAll: clearAll,
    hideAll: hideAll,
    initAll: initAll,
    ownsPick: ownsPick,
    handleClick: handleClick
  };

  // Property math copied from the Nuke Simulator (effects-radius.js NUKE_PROPERTY).
  // The median home value is the Census ACS 2024 figure. Cards label the year 2025,
  // the same dollar year the Tornado Simulator states.
  var PROPERTY = {
    homesPerPerson: 0.424,
    unitValueUsd: 360600,
    dollarsYear: "2025",
    multiplierLo: 1.61,
    multiplierHi: 2.11,
    heavy: { destLo: 0.95, destHi: 1, dmgLo: 0, dmgHi: 0.05, repairLo: 0.5, repairHi: 0.8 },
    medium: { destLo: 0.75, destHi: 0.95, dmgLo: 0.05, dmgHi: 0.25, repairLo: 0.4, repairHi: 0.7 },
    light: { destLo: 0, destHi: 0.15, dmgLo: 0.5, dmgHi: 0.85, repairLo: 0.1, repairHi: 0.3 }
  };
  var PROPERTY_SOURCES = [
    { title: "Median Value of Owner-Occupied Housing Units, ACS 1-year table B25077", publisher: "U.S. Census Bureau, 2024" },
    { title: "2020 Census housing units and resident population", publisher: "U.S. Census Bureau" },
    { title: "Current-Cost Net Stock of Fixed Assets and Consumer Durable Goods, Table 1.1", publisher: "U.S. Bureau of Economic Analysis, 2024" }
  ];

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function plain(v) {
    return String(v == null ? "" : v).replace(/<[^>]*>/g, " ").replace(/(https?:\/\/|www\.)\S*/gi, "").replace(/\s+/g, " ").trim();
  }
  function fmt(n) {
    if (!(n > 0)) return "0";
    return Math.round(n).toLocaleString("en-US");
  }
  function nice(n) {
    if (!(n > 0)) return 0;
    if (n < 20) return Math.round(n);
    var p = Math.pow(10, Math.floor(Math.log10(n)) - 1);
    return Math.round(n / p) * p;
  }
  function range(lo, hi) {
    var a = nice(lo), b = nice(hi);
    if (!(hi > 0)) return "0";
    if (b < 1) return hi < 0.5 ? "0" : "0–1";
    if (a === b) return fmt(a);
    return fmt(a) + "–" + fmt(b);
  }
  function usd(n) {
    if (!(n > 0)) return "$0";
    if (n >= 1e12) return "$" + (Math.round(n / 1e11) / 10).toLocaleString("en-US") + " trillion";
    if (n >= 1e9) return "$" + (Math.round(n / 1e8) / 10).toLocaleString("en-US") + " billion";
    if (n >= 1e6) return "$" + (n >= 1e8 ? Math.round(n / 1e6) : Math.round(n / 1e5) / 10).toLocaleString("en-US") + " million";
    if (n >= 1e3) return "$" + Math.round(n / 1e3).toLocaleString("en-US") + "K";
    return "$" + Math.round(n).toLocaleString("en-US");
  }
  function usdRange(lo, hi) {
    var a = usd(lo), b = usd(hi);
    if (a === b) return a;
    var ua = a.split(" ")[1], ub = b.split(" ")[1];
    if (ua && ua === ub) return a.split(" ")[0] + "–" + b.split(" ")[0].replace("$", "") + " " + ub;
    return a + "–" + b;
  }
  function clamp01(x) { return Math.max(0, Math.min(1, Number(x) || 0)); }
  function sharePart(share, high, loKey, hiKey, plainKey) {
    if (high && share[hiKey] != null) return share[hiKey];
    if (!high && share[loKey] != null) return share[loKey];
    return share[plainKey];
  }
  function applyShare(homes, share, high) {
    share = share || {};
    var destF = clamp01(sharePart(share, high, "destLo", "destHi", "destroyed"));
    var dmgF = clamp01(sharePart(share, high, "dmgLo", "dmgHi", "damaged"));
    var repair = clamp01(sharePart(share, high, "repairLo", "repairHi", "repair"));
    dmgF = Math.min(dmgF, Math.max(0, 1 - destF));
    var destroyed = homes * destF;
    var damaged = homes * dmgF;
    var dollars = destroyed * PROPERTY.unitValueUsd + damaged * PROPERTY.unitValueUsd * repair;
    return { destroyed: destroyed, damaged: damaged, usd: dollars };
  }
  function annulus(outer, inner) { return Math.max(0, (outer > 0 ? outer : 0) - (inner > 0 ? inner : 0)); }
  function pack(lo, hi, homes) {
    return {
      homes: homes,
      destroyedLo: lo.destroyed, destroyedHi: hi.destroyed,
      damagedLo: lo.damaged, damagedHi: hi.damaged,
      usdLo: lo.usd * PROPERTY.multiplierLo,
      usdHi: hi.usd * PROPERTY.multiplierHi,
      dollarsYear: PROPERTY.dollarsYear
    };
  }
  function damageRings(people) {
    var p20 = people && people.psi20;
    var p5 = people && people.psi5;
    var p1 = people && people.psi1;
    if (!(p20 >= 0) || !(p5 >= 0) || !(p1 >= 0)) return null;
    var hpp = PROPERTY.homesPerPerson;
    var heavy = annulus(p20, 0) * hpp;
    var medium = annulus(p5, p20) * hpp;
    var light = annulus(p1, p5) * hpp;
    function side(high) {
      var h = applyShare(heavy, PROPERTY.heavy, high);
      var m = applyShare(medium, PROPERTY.medium, high);
      var l = applyShare(light, PROPERTY.light, high);
      return { destroyed: h.destroyed + m.destroyed + l.destroyed, damaged: h.damaged + m.damaged + l.damaged, usd: h.usd + m.usd + l.usd };
    }
    var out = pack(side(false), side(true), heavy + medium + light);
    out.people20 = annulus(p20, 0);
    out.people5 = annulus(p5, p20);
    out.people1 = annulus(p1, p5);
    return out;
  }
  // people: a count, or { psi20, psi5, psi1 } for the nuke blast rings.
  // shares: { destroyed, damaged, repair } or { lo: share, hi: share }.
  function damage(people, shares) {
    if (people == null) return null;
    if (typeof people === "object" && (people.psi20 != null || people.psi5 != null || people.psi1 != null)) {
      return damageRings(people);
    }
    var n = Number(people);
    if (!Number.isFinite(n) || n < 0) return null;
    var homes = n * PROPERTY.homesPerPerson;
    var loShare = shares && shares.lo ? shares.lo : shares || {};
    var hiShare = shares && shares.hi ? shares.hi : shares || {};
    return pack(applyShare(homes, loShare, false), applyShare(homes, hiShare, true), homes);
  }

  function lookupPeople(job) {
    job = job || {};
    var waitMs = job.waitMs == null ? 600 : job.waitMs;
    var pop = root.GsaWorldPop || {};
    var fnPoly = pop.densityInPolygon;
    var fnRad = pop.peopleInRadius;
    var seq = job.seq || 0;
    var alive = function () { return job.alive ? job.alive(seq) : true; };
    var pieces = (job.pieces || []).map(function (p) {
      return { id: p.id, ring: p.ring, areaKm2: Number(p.areaKm2) || 0, widen: p.widen || null, people: null, density: null, failed: false };
    });
    if (job.radius && job.radius.km > 0) {
      pieces.push({ id: job.radius.id || "radius", radius: job.radius, people: null, density: null, failed: false });
    }
    function finish(status) {
      var people = 0;
      for (var i = 0; i < pieces.length; i += 1) people += pieces[i].people || 0;
      return { status: status, people: people, pieces: pieces };
    }
    if (!pieces.length || ((!fnPoly || !job.pieces) && !(fnRad && job.radius))) {
      return Promise.resolve(finish("error"));
    }
    var next = 0;
    function pause(tries) {
      return new Promise(function (ok) { setTimeout(ok, waitMs * (4 - tries)); });
    }
    function getPoly(ring, tries) {
      return fnPoly(ring).catch(function (err) {
        if (tries <= 0 || !alive()) throw err;
        return pause(tries).then(function () { return getPoly(ring, tries - 1); });
      });
    }
    function one(p) {
      if (p.radius) {
        if (!fnRad) { p.failed = true; return Promise.resolve(); }
        var attempt = function (tries) {
          return fnRad(p.radius.lon, p.radius.lat, p.radius.km).catch(function (err) {
            if (tries <= 0 || !alive()) throw err;
            return pause(tries).then(function () { return attempt(tries - 1); });
          });
        };
        return attempt(3).then(function (n) {
          p.people = n > 0 ? n : 0;
          var km = p.radius.km;
          p.density = km > 0 ? p.people / (Math.PI * km * km) : 0;
        }, function () { p.failed = true; });
      }
      if (!fnPoly) { p.failed = true; return Promise.resolve(); }
      return getPoly(p.ring, 3).then(function (r) {
        if (r && r.count > 0) return r;
        if (p.widen) return getPoly(p.widen, 3);
        return r;
      }).then(function (r) {
        p.density = r && r.mean > 0 ? r.mean : 0;
        p.people = p.areaKm2 > 0 ? p.density * p.areaKm2 : (r && r.people > 0 ? r.people : 0);
      }, function () { p.failed = true; });
    }
    function down() {
      var failed = 0, ok = 0;
      for (var i = 0; i < pieces.length; i += 1) {
        if (pieces[i].failed) failed += 1;
        else if (pieces[i].people != null) ok += 1;
      }
      return ok === 0 && failed >= 2;
    }
    function worker() {
      if (!alive() || next >= pieces.length || down()) return Promise.resolve();
      var piece = pieces[next];
      next += 1;
      return one(piece).then(function () {
        if (job.onUpdate && alive()) job.onUpdate(finish("loading"));
        return worker();
      });
    }
    var workers = [];
    var n = pieces.length > 1 ? 2 : 1;
    for (var w = 0; w < n; w += 1) workers.push(worker());
    return Promise.all(workers).then(function () {
      if (!alive()) return finish("error");
      for (var i = 0; i < pieces.length; i += 1) if (pieces[i].people == null) pieces[i].failed = true;
      var okList = pieces.filter(function (c) { return !c.failed; });
      var mean = okList.length ? okList.reduce(function (a, c) { return a + (c.density || 0); }, 0) / okList.length : 0;
      for (var j = 0; j < pieces.length; j += 1) {
        var c = pieces[j];
        if (!c.failed) continue;
        c.density = mean;
        if (c.areaKm2 > 0) c.people = mean * c.areaKm2;
        else if (c.radius && c.radius.km > 0) c.people = mean * Math.PI * c.radius.km * c.radius.km;
        else c.people = 0;
      }
      var status = !okList.length ? "error" : pieces.some(function (c) { return c.failed; }) ? "partial" : "ok";
      return finish(status);
    });
  }

  // Death rate is deaths divided by people exposed, from the shares each simulator
  // already uses. It is shown as a percent or a percent range.
  function pctOne(x) {
    if (!(x > 0)) return "0%";
    var p = x * 100;
    if (p >= 99.95) return "100%";
    if (p >= 10) return p.toFixed(0) + "%";
    if (p >= 1) return p.toFixed(1) + "%";
    if (p >= 0.1) return p.toFixed(2) + "%";
    if (p >= 0.001) return p.toFixed(3) + "%";
    return "<0.001%";
  }
  function deathRate(c) {
    c = c || {};
    var people = Number(c.people);
    if (!(people > 0)) return null;
    var lo = Math.max(0, Number(c.deathsLo) || 0) / people;
    var hi = Math.max(0, Number(c.deathsHi) || 0) / people;
    if (hi < lo) { var t = lo; lo = hi; hi = t; }
    return { lo: Math.min(1, lo), hi: Math.min(1, hi) };
  }
  function pctRange(c) {
    var r = deathRate(c);
    if (!r) return "0%";
    var a = pctOne(r.lo), b = pctOne(r.hi);
    if (a === b) return a;
    return a + " – " + b;
  }
  function numText(status, text) {
    if (status === "error") return "Unavailable";
    if (status === "loading") return "Estimating…";
    return text;
  }
  // extra: { note } adds a live line about the run (time, reach, evacuation).
  function counterHtml(c, status, extra) {
    c = c || {};
    status = status || "ok";
    extra = extra || {};
    function cell(label, value) {
      return "<span><em>" + esc(label) + "</em><strong>" + esc(value) + "</strong></span>";
    }
    function pair(lo, hi) { return numText(status, range(lo, hi)); }
    var displaced = c.displacedLo == null && c.displacedHi == null ? "" : cell("Displaced", pair(c.displacedLo, c.displacedHi));
    var note = status === "error"
      ? "Population data unavailable right now, so people, deaths and losses can't be estimated."
      : status === "partial"
        ? "Some areas did not load and use the average of the rest. Illustrative estimate for public-safety education, not a prediction."
        : "Illustrative estimate for public-safety education, not a prediction.";
    var retry = status === "error" ? '<button type="button" class="hz-linkbtn" data-sim-retry>Try the population lookup again</button>' : "";
    return '<div class="hz-counter-row">' +
      cell("People exposed", numText(status, fmt(c.people))) +
      cell("Deaths", pair(c.deathsLo, c.deathsHi)) +
      cell("Death rate", numText(status, pctRange(c))) +
      cell("Injured", pair(c.injuredLo, c.injuredHi)) +
      "</div>" +
      '<div class="hz-counter-row">' +
      displaced +
      cell("Buildings destroyed", pair(c.destroyedLo, c.destroyedHi)) +
      cell("Buildings damaged", pair(c.damagedLo, c.damagedHi)) +
      cell("Property damage", numText(status, usdRange(c.usdLo, c.usdHi))) +
      "</div>" +
      (extra.note && status !== "error" ? '<p class="hz-counter-live">' + esc(plain(extra.note)) + "</p>" : "") +
      '<p class="hz-counter-label">' + esc(note) + "</p>" + retry;
  }
  // Shared Sound on / Sound off chip (same class as the asteroid chip, effects-sound).
  // Nothing plays until the simulator calls sync(true), which it does only while
  // the visitor's run is playing. Only one simulator sound plays at a time.
  var sounds = {};
  function stopSounds(keep) {
    Object.keys(sounds).forEach(function (k) { if (k !== keep && sounds[k]) sounds[k].stop(); });
  }
  function sound(opts) {
    opts = opts || {};
    var id = String(opts.id || "");
    if (!id) return null;
    if (sounds[id]) return sounds[id];
    var key = opts.storageKey || ("gsa-" + id + "-sound");
    var label = plain(opts.label || "Simulator sound");
    var vol = opts.volume == null ? 0.8 : clamp01(opts.volume);
    var audio = null, fadeTimer = 0, button = null;
    function isMuted() {
      try { return root.localStorage.getItem(key) === "off"; } catch (e) { return false; }
    }
    function paint() {
      if (!button) return;
      var m = isMuted();
      button.textContent = m ? "Sound off" : "Sound on";
      button.setAttribute("aria-pressed", m ? "false" : "true");
      button.setAttribute("aria-label", m ? label + " is off. Turn it on." : label + " is on. Turn it off.");
    }
    function getAudio() {
      if (audio || typeof Audio === "undefined" || typeof document === "undefined") return audio;
      try {
        audio = new Audio();
        audio.preload = "auto";
        audio.loop = opts.loop !== false;
        audio.src = opts.src;
        audio.setAttribute("data-sim-sound", id);
        audio.hidden = true;
        document.body.appendChild(audio);
      } catch (e) { audio = null; }
      return audio;
    }
    function clearFade() { if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = 0; } }
    function playing() { return Boolean(audio && !audio.paused); }
    function start() {
      if (isMuted()) return false;
      var a = getAudio();
      if (!a) return false;
      stopSounds(id);
      clearFade();
      if (!a.paused) { a.volume = vol; return true; }
      try {
        a.volume = 0;
        var pending = a.play();
        if (pending && typeof pending.catch === "function") pending.catch(function () {});
      } catch (e) { return false; }
      var step = 0;
      fadeTimer = setInterval(function () {
        step += 1;
        try { a.volume = Math.min(vol, vol * step / 6); } catch (e) {}
        if (step >= 6) clearFade();
      }, 50);
      return true;
    }
    function pause() {
      clearFade();
      if (audio && !audio.paused) { try { audio.pause(); } catch (e) {} }
    }
    function stop() {
      pause();
      if (audio) { try { audio.currentTime = 0; } catch (e) {} }
    }
    function sync(on) {
      if (on && !isMuted()) start();
      else pause();
    }
    function setMuted(m) {
      try { root.localStorage.setItem(key, m ? "off" : "on"); } catch (e) {}
      paint();
      if (m) pause();
      else if (opts.isPlaying && opts.isPlaying()) start();
    }
    if (opts.head && typeof document !== "undefined") {
      button = el("button", { type: "button", id: opts.buttonId || (id + "-sound"), class: "effects-sound" });
      button.addEventListener("click", function () { setMuted(!isMuted()); });
      opts.head.insertBefore(button, opts.head.firstChild);
      paint();
    }
    var ctl = { id: id, key: key, button: button, muted: isMuted, setMuted: setMuted, start: start, pause: pause, stop: stop, sync: sync, playing: playing, audio: function () { return audio; } };
    sounds[id] = ctl;
    return ctl;
  }
  function row(k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; }
  function sourcesHtml(sources) {
    var list = sources || [];
    return "<h3>Sources</h3><ul>" + list.map(function (s) {
      return "<li>" + esc(plain(s.title)) + " · " + esc(plain(s.publisher)) + "</li>";
    }).join("") + "</ul>";
  }
  // Phones only (the site's phone breakpoint). On a phone the settings panel covers the map,
  // so pressing Run folds it away and the run plays in full view. The run is not touched;
  // the simulator's round icon (#effects-reopen) brings the panel back.
  function isPhone() { return Boolean(root.matchMedia && root.matchMedia("(max-width: 800px)").matches); }
  function collapseOnRun(ui, collapse) {
    if (!ui || !ui.go || typeof collapse !== "function") return;
    ui.go.addEventListener("click", function () { if (isPhone()) collapse(); });
  }
  function byId(id) { return document.getElementById(id); }
  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "class") node.className = attrs[k];
        else if (k === "text") node.textContent = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    return node;
  }
  function child(parent, tag, attrs) {
    var node = el(tag, attrs);
    parent.appendChild(node);
    return node;
  }
  function showCard(id, title, color, html) {
    var ui = mounted[id];
    if (!ui) return;
    ui.hudClosed = true;
    ui.hud.hidden = true;
    if (ui.reopen) ui.reopen.hidden = false;
    if (root.GsaWelcome && root.GsaWelcome.close) { try { root.GsaWelcome.close(); } catch (e) {} }
    ui.cardTitle.textContent = plain(title);
    ui.swatch.style.background = color || "#94a3b8";
    ui.cardBody.innerHTML = String(html || "") + '<p class="hz-disc">' + esc(ui.disclaimer) + "</p>";
    ui.cardBody.scrollTop = 0;
    ui.card.hidden = false;
  }
  function hideCard(id) {
    var ui = mounted[id];
    if (ui && ui.card) ui.card.hidden = true;
  }
  function syncPressed(id, on) {
    if (typeof document === "undefined") return;
    var nodes = document.querySelectorAll('[data-sim-toggle="' + id + '"], [data-welcome-hz="' + id + '"]');
    for (var i = 0; i < nodes.length; i += 1) {
      nodes[i].classList.toggle("on", Boolean(on));
      nodes[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }
  function mount(opts) {
    opts = opts || {};
    var id = String(opts.id || "");
    if (!id || typeof document === "undefined") return null;
    if (mounted[id]) return mounted[id];
    var anchor = byId("hz-hud") || byId("effects-hud");
    var host = anchor && anchor.parentNode ? anchor.parentNode : document.body;
    var hud = el("div", { id: id + "-hud", class: "effects-hud hz-hud sim-common-hud", role: "dialog" });
    hud.hidden = true;
    hud.setAttribute("aria-labelledby", id + "-title");
    var head = child(hud, "div", { class: "effects-hud-head" });
    var h2 = child(head, "h2", { id: id + "-title" });
    h2.innerHTML = (opts.icon || "") + " " + esc(opts.title || "Simulator");
    var close = child(head, "button", { type: "button", id: id + "-close", class: "pin-card-close", "aria-label": "Close", text: "×" });
    var lede = child(hud, "p", { class: "effects-lede", id: id + "-lede", text: opts.lede || "" });
    var inputs = child(hud, "div", { id: id + "-inputs", class: "sim-common-inputs" });
    var run = child(hud, "div", { class: "sim-run" });
    var place = child(run, "p", { class: "hz-place", id: id + "-place" });
    var go = child(run, "button", { type: "button", class: "effects-go sim-go", id: id + "-go", text: "Run simulation" });
    var tl = child(hud, "div", { class: "sim-tl", id: id + "-tl" });
    var controls = child(tl, "div", { class: "sim-tl-controls" });
    var play = child(controls, "button", { type: "button", class: "hz-play sim-tl-play", id: id + "-play", "aria-pressed": "false", text: "Play" });
    var reset = child(controls, "button", { type: "button", class: "hz-play sim-tl-reset", id: id + "-reset", text: "Reset" });
    var speeds = child(controls, "span", { class: "sim-tl-speed", role: "group", "aria-label": "Playback speed" });
    [1, 2, 4].forEach(function (s) {
      child(speeds, "button", { type: "button", class: "hz-chip sim-tl-x", "data-sim-speed": String(s), "aria-pressed": s === 1 ? "true" : "false", text: s + "x" });
    });
    var scrub = child(tl, "input", { type: "range", class: "sim-tl-slider", id: id + "-scrub", min: "0", max: "1000", step: "1", value: "0", "aria-label": "Time" });
    var readout = child(tl, "p", { class: "sim-tl-readout", id: id + "-readout", "aria-live": "polite" });
    var counter = child(hud, "div", { class: "hz-counter", id: id + "-counter", "aria-live": "polite" });
    var actions = child(hud, "div", { class: "hz-actions" });
    var results = child(actions, "button", { type: "button", class: "effects-go hz-btn", id: id + "-results", text: "Full results" });
    var clear = child(actions, "button", { type: "button", class: "effects-go hz-btn", id: id + "-clear", text: "Clear map" });
    var disc = child(hud, "p", { class: "hz-disc", id: id + "-disc", text: opts.disclaimer || "Illustrative estimate for public-safety education, not a prediction." });
    if (anchor && anchor.nextSibling) host.insertBefore(hud, anchor.nextSibling);
    else host.appendChild(hud);

    var card = el("div", { id: id + "-card", class: "hz-card sim-common-card", role: "dialog" });
    card.hidden = true;
    card.setAttribute("data-map-popup", "");
    card.setAttribute("aria-labelledby", id + "-card-title");
    var cardHead = child(card, "div", { class: "hz-card-head" });
    var cardH = child(cardHead, "h2");
    var swatch = child(cardH, "span", { class: "hz-swatch", id: id + "-card-swatch" });
    var cardTitle = child(cardH, "span", { id: id + "-card-title" });
    var cardClose = child(cardHead, "button", { type: "button", id: id + "-card-close", class: "pin-card-close", "aria-label": "Close", text: "×" });
    var cardBody = child(card, "div", { class: "hz-card-body", id: id + "-card-body" });
    host.insertBefore(card, hud.nextSibling);

    var reopenHost = byId("effects-reopen") || host;
    var reopen = el("button", { type: "button", id: "open-" + id + "-hud", class: "hz-reopen", "aria-label": "Open " + plain(opts.title || "simulator") });
    reopen.hidden = true;
    reopen.innerHTML = opts.icon || "";
    reopenHost.appendChild(reopen);

    // Once a run fills the counter, the panel shows it first (right under the
    // title), so deaths and losses are visible without scrolling.
    var hadCount = false;
    var syncCount = function () {
      var has = Boolean(counter.innerHTML && counter.innerHTML.trim());
      hud.classList.toggle("sim-has-count", has);
      if (has && !hadCount) { try { hud.scrollTop = 0; } catch (e) {} }
      hadCount = has;
    };
    if (typeof MutationObserver === "function") {
      try { new MutationObserver(syncCount).observe(counter, { childList: true }); } catch (e) {}
    }
    var ui = {
      id: id, hud: hud, card: card, reopen: reopen, lede: lede, inputs: inputs, place: place, go: go,
      play: play, reset: reset, scrub: scrub, readout: readout, counter: counter, results: results,
      clear: clear, disc: disc, swatch: swatch, cardTitle: cardTitle, cardBody: cardBody,
      disclaimer: opts.disclaimer || "Illustrative estimate for public-safety education, not a prediction.",
      hudClosed: true
    };
    mounted[id] = ui;
    close.addEventListener("click", function () { ui.hudClosed = true; hud.hidden = true; reopen.hidden = false; });
    reopen.addEventListener("click", function () { ui.hudClosed = false; hud.hidden = false; reopen.hidden = true; hideCard(id); });
    cardClose.addEventListener("click", function () { hideCard(id); });
    ui.showCard = function (title, color, html) { showCard(id, title, color, html); };
    ui.hideCard = function () { hideCard(id); };
    ui.row = row;
    ui.sourcesHtml = sourcesHtml;
    ui.head = head;
    ui.syncCount = syncCount;
    ui.sound = function (o) {
      o = o || {};
      o.id = o.id || id;
      o.head = o.head || head;
      return sound(o);
    };
    return ui;
  }

  // ------------------------------------------------------------------ historical photos
  // A thumbnail strip for Historical Event Info cards plus a tap-to-enlarge viewer.
  // Photos are local files with a plain-text caption and credit (no outbound links).
  var photoBox = null;
  var photoState = { list: [], title: "", i: 0, back: null };
  function historyPhotosHtml(photos, title) {
    if (!photos || !photos.length) return "";
    var data = esc(JSON.stringify({ t: String(title || ""), p: photos.map(function (p) { return { s: p.src, c: p.caption, r: p.credit }; }) }));
    var n = Math.min(photos.length, 3);
    return '<div class="sim-photos sim-photos-' + n + '" data-sim-photos="' + data + '">' +
      photos.map(function (p, i) {
        return '<button type="button" class="sim-photo" data-sim-photo="' + i + '" aria-label="' + esc("Enlarge photo: " + p.caption) + '">' +
          '<img src="' + esc(p.src) + '" alt="' + esc(p.caption) + '" loading="lazy" decoding="async" />' +
          "</button>";
      }).join("") +
      '<p class="sim-photos-note">' + esc(photos.length === 1 ? "Historical photo · tap to enlarge" : photos.length + " historical photos · tap to enlarge") + "</p>" +
      "</div>";
  }
  function photoPaint() {
    if (!photoBox) return;
    var L = photoState.list, p = L[photoState.i];
    if (!p) return;
    var img = photoBox.querySelector(".sim-lb-img");
    img.src = p.s;
    img.alt = p.c;
    photoBox.querySelector(".sim-lb-title").textContent = photoState.title;
    photoBox.querySelector(".sim-lb-cap").textContent = p.c;
    photoBox.querySelector(".sim-lb-credit").textContent = "Photo: " + p.r;
    photoBox.querySelector(".sim-lb-count").textContent = L.length > 1 ? (photoState.i + 1) + " / " + L.length : "";
    var multi = L.length > 1;
    photoBox.querySelector(".sim-lb-prev").hidden = !multi;
    photoBox.querySelector(".sim-lb-next").hidden = !multi;
  }
  function photoStep(d) {
    var n = photoState.list.length;
    if (n < 2) return;
    photoState.i = (photoState.i + d + n) % n;
    photoPaint();
  }
  function closePhotos() {
    if (!photoBox || photoBox.hidden) return;
    photoBox.hidden = true;
    document.documentElement.classList.remove("sim-lb-open");
    var b = photoState.back;
    photoState.back = null;
    if (b && b.focus) { try { b.focus({ preventScroll: true }); } catch (e) {} }
  }
  function photoUi() {
    if (photoBox) return photoBox;
    photoBox = document.createElement("div");
    photoBox.className = "sim-lb";
    photoBox.hidden = true;
    photoBox.setAttribute("role", "dialog");
    photoBox.setAttribute("aria-modal", "true");
    photoBox.setAttribute("aria-label", "Historical photo");
    photoBox.innerHTML = '<div class="sim-lb-box">' +
      '<div class="sim-lb-head"><strong class="sim-lb-title"></strong><span class="sim-lb-count"></span>' +
      '<button type="button" class="sim-lb-close" aria-label="Close photo">×</button></div>' +
      '<div class="sim-lb-stage"><button type="button" class="sim-lb-prev" aria-label="Previous photo">‹</button>' +
      '<img class="sim-lb-img" alt="" decoding="async" />' +
      '<button type="button" class="sim-lb-next" aria-label="Next photo">›</button></div>' +
      '<p class="sim-lb-cap"></p><p class="sim-lb-credit"></p></div>';
    document.body.appendChild(photoBox);
    photoBox.addEventListener("click", function (e) {
      var t = e.target;
      if (t === photoBox || (t.classList && t.classList.contains("sim-lb-stage"))) { closePhotos(); return; }
      if (t.closest(".sim-lb-close")) closePhotos();
      else if (t.closest(".sim-lb-prev")) photoStep(-1);
      else if (t.closest(".sim-lb-next")) photoStep(1);
    });
    var sx = null;
    photoBox.addEventListener("touchstart", function (e) { sx = e.touches && e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    photoBox.addEventListener("touchend", function (e) {
      if (sx == null || !e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - sx;
      sx = null;
      if (Math.abs(dx) > 50) photoStep(dx < 0 ? 1 : -1);
    });
    return photoBox;
  }
  function openPhotos(list, title, i, back) {
    if (!list || !list.length) return;
    photoUi();
    photoState.list = list;
    photoState.title = title || "";
    photoState.i = Math.max(0, Math.min(list.length - 1, i || 0));
    photoState.back = back || null;
    photoPaint();
    photoBox.hidden = false;
    document.documentElement.classList.add("sim-lb-open");
    var c = photoBox.querySelector(".sim-lb-close");
    if (c) { try { c.focus({ preventScroll: true }); } catch (e) {} }
  }
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-sim-photo]") : null;
      if (!b) return;
      var wrap = b.closest("[data-sim-photos]");
      if (!wrap) return;
      var d = null;
      try { d = JSON.parse(wrap.getAttribute("data-sim-photos")); } catch (err) { d = null; }
      if (!d || !d.p) return;
      e.preventDefault();
      e.stopPropagation();
      openPhotos(d.p, d.t, Number(b.getAttribute("data-sim-photo")) || 0, b);
    }, true);
    document.addEventListener("keydown", function (e) {
      if (!photoBox || photoBox.hidden) return;
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePhotos(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); photoStep(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); photoStep(1); }
    }, true);
  }

  root.GsaSimCommon = {
    property: PROPERTY,
    propertySources: PROPERTY_SOURCES,
    fmt: fmt,
    usd: usd,
    usdRange: usdRange,
    range: range,
    damage: damage,
    lookupPeople: lookupPeople,
    counterHtml: counterHtml,
    deathRate: deathRate,
    pctRange: pctRange,
    sound: sound,
    stopSounds: stopSounds,
    row: row,
    sourcesHtml: sourcesHtml,
    showCard: showCard,
    hideCard: hideCard,
    syncPressed: syncPressed,
    isPhone: isPhone,
    collapseOnRun: collapseOnRun,
    historyPhotosHtml: historyPhotosHtml,
    openPhotos: openPhotos,
    closePhotos: closePhotos,
    mount: mount
  };
})(typeof window !== "undefined" ? window : globalThis);
