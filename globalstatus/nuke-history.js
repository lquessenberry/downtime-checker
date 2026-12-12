/* Global Status · Historical Detonations for the Nuke Simulator (Hiroshima and Nagasaki, 1945).
 * Figures from the U.S. Strategic Bombing Survey (1946), the Manhattan Engineer District report (1946),
 * the Radiation Effects Research Foundation, the Hiroshima and Nagasaki city governments and the
 * Atomic Heritage Foundation. Death tolls are ranges because records were destroyed and many people
 * died in the following months. site is the hypocenter [lat, lon]; sim is the Nuke Simulator setting
 * (yield in kilotons, airburst). Picking an event only fills in ground zero, the yield and the burst
 * mode and presses Launch Nuke: the blast, thermal and radiation equations and the casualty tables in
 * effects-radius.js and nuke-damage.js are not touched. Photos are local files (no outbound links). */
(function (root) {
  "use strict";
  var LIST = [
    {
      id: "hiroshima",
      name: "Hiroshima (\"Little Boy\")",
      sub: "Hiroshima, Japan · Aug 6, 1945 · 8:15 AM · B-29",
      photos: [
        { src: "assets/history/nuke/hiroshima-1.webp", caption: "The cloud rising over Hiroshima, photographed from the tail of the Enola Gay", credit: "George R. Caron, U.S. National Archives (NARA 542192) / Public Domain" },
        { src: "assets/history/nuke/hiroshima-2.webp", caption: "The Industrial Promotion Hall, now the Genbaku (A-Bomb) Dome, among the ruins in October 1945", credit: "Shigeo Hayashi, 1945 / Public Domain" },
        { src: "assets/history/nuke/hiroshima-3.webp", caption: "Central Hiroshima seen from the roof of the Red Cross Hospital, autumn 1945", credit: "U.S. Government, Wikimedia Commons / Public Domain" }
      ],
      date: "Monday, August 6, 1945 at 8:15 AM local time (Japan)",
      location: "Over the Shima Surgical Clinic in central Hiroshima, about 300 m from the aim point at the T-shaped Aioi Bridge (34.3947° N, 132.4547° E)",
      site: [34.3947, 132.4547],
      weapon: "\"Little Boy\", the first atomic bomb used in war",
      yieldText: "About 15 kilotons of TNT (estimates 13–18 kt)",
      delivery: "B-29 Superfortress Enola Gay of the 509th Composite Group, flown from Tinian by Col. Paul W. Tibbets Jr., with bombardier Maj. Thomas Ferebee and navigator Capt. Theodore Van Kirk. Two more B-29s (The Great Artiste and Necessary Evil) carried instruments and cameras.",
      burst: "Airburst about 600 m (roughly 1,900–2,000 ft) above the city, about 44 seconds after release from about 31,000 ft",
      population: "About 340,000–350,000 people in the city that morning, including soldiers and conscripted workers",
      area: "About 13 km² (4.7 sq mi) burned out; about 70% of the city's buildings destroyed or badly damaged",
      deathsNow: "About 70,000–80,000 people killed by the blast, heat and fire that day",
      deaths1945: "About 90,000–140,000 dead by the end of 1945",
      longTerm: "140,000–200,000 or more deaths in the years that followed from injuries and radiation. Survivors (hibakusha) suffered radiation sickness, burns and keloid scars, and higher rates of leukemia (peaking around 1950) and later cancers.",
      effects: "A fireball hundreds of meters wide formed in under a second. Heat burned exposed skin up to about 3 km away and started fires everywhere; within about 30 minutes they merged into a firestorm that burned for hours. Black rain fell on the northwest of the city. Most hospitals, doctors and nurses were lost, so many of the injured received no care.",
      outcome: "President Truman announced the bomb about 16 hours later. Japan's leaders did not surrender at once; the Soviet Union declared war on August 8 and Nagasaki was bombed on August 9.",
      summary: "Early on August 6, 1945, the B-29 Enola Gay took off from Tinian in the Mariana Islands with weather planes scouting ahead. Hiroshima, a port and army headquarters city of about 350,000 people, was clear. At 8:15 AM the bomb was released and exploded about 600 m above the Shima Surgical Clinic, a few hundred meters from the Aioi Bridge aim point. In an instant the center of the city was flattened and set on fire; tens of thousands of people, many of them schoolchildren clearing firebreaks, were killed outright. The few buildings left standing near the hypocenter included the Industrial Promotion Hall, whose skeleton is preserved today as the Genbaku Dome, a UNESCO World Heritage Site since 1996. Hiroshima rebuilt as a City of Peace; every August 6 a memorial ceremony is held in the Peace Memorial Park.",
      sim: { kt: 15, burst: "air", realHeightM: 600, viewKm: 9 }
    },
    {
      id: "nagasaki",
      name: "Nagasaki (\"Fat Man\")",
      sub: "Nagasaki, Japan · Aug 9, 1945 · 11:02 AM · B-29",
      photos: [
        { src: "assets/history/nuke/nagasaki-1.webp", caption: "The cloud rising about 18 km over Nagasaki, photographed from the observation plane", credit: "Charles Levy, U.S. National Archives / Public Domain" },
        { src: "assets/history/nuke/nagasaki-2.webp", caption: "Ruins of the Urakami Cathedral, about 500 m from the hypocenter, 1945", credit: "Unknown photographer, 1945, Wikimedia Commons / Public Domain" },
        { src: "assets/history/nuke/nagasaki-3.webp", caption: "The Urakami Valley before and after the bombing, with ground zero marked", credit: "U.S. National Archives (RG 77-MDH) / Public Domain" }
      ],
      date: "Thursday, August 9, 1945 at 11:02 AM local time (Japan)",
      location: "Over the Matsuyama district of the Urakami Valley, about 3 km northwest of the planned aim point in the city center (32.7737° N, 129.8633° E)",
      site: [32.7737, 129.8633],
      weapon: "\"Fat Man\", the second and last atomic bomb used in war",
      yieldText: "About 21 kilotons of TNT",
      delivery: "B-29 Superfortress Bockscar of the 509th Composite Group, flown from Tinian by Maj. Charles W. Sweeney. The primary target, Kokura, was hidden by haze and smoke after three bomb runs; low on fuel, the crew turned to Nagasaki, where bombardier Capt. Kermit Beahan found a gap in the clouds.",
      burst: "Airburst about 503 m (roughly 1,650 ft) above the Urakami Valley",
      population: "About 200,000–270,000 people in the city (about 240,000 is the usual estimate)",
      area: "About 6.7 km² (2.6 sq mi) destroyed. The hills around the Urakami Valley shielded much of the older city center and harbor.",
      deathsNow: "About 35,000–40,000 people killed that day",
      deaths1945: "About 60,000–80,000 dead by the end of 1945",
      longTerm: "Tens of thousands more deaths in later years from injuries and radiation-linked illness. Survivors faced the same radiation sickness, leukemia and cancers as in Hiroshima and are still studied by the Radiation Effects Research Foundation.",
      effects: "The bomb was larger than the Hiroshima bomb, but the steep valley walls focused the blast along the Urakami Valley. The Mitsubishi steel and arms works, schools, hospitals and the Urakami Cathedral, then the largest Catholic church in East Asia, were destroyed. Fires burned across the valley; the city center behind the hills was less damaged.",
      outcome: "Together with the Soviet invasion of Manchuria, which began the same day, the bombing led Emperor Hirohito to announce Japan's surrender on August 15, 1945. The formal surrender was signed aboard USS Missouri in Tokyo Bay on September 2, 1945, ending World War II.",
      summary: "Three days after Hiroshima, the B-29 Bockscar set out for the arsenal city of Kokura. Haze and smoke from a nearby firebombed city hid the target on three runs, and with fuel running short Maj. Charles Sweeney turned to the secondary target, the port city of Nagasaki. Clouds covered it too until a gap opened over the Urakami Valley, north of the planned aim point, and the bomb was dropped at 11:02 AM. It exploded about 503 m above the Matsuyama district, between the Mitsubishi factories and the Urakami Cathedral. The surrounding hills limited the area destroyed, but tens of thousands died at once, among them many of the Urakami Catholic community. Nagasaki was the last nuclear attack in history; the Hypocenter Park and the Nagasaki Atomic Bomb Museum mark the spot today.",
      sim: { kt: 21, burst: "air", realHeightM: 503, viewKm: 7 }
    }
  ];

  var api = { list: LIST, byId: function (id) { for (var i = 0; i < LIST.length; i += 1) if (LIST[i].id === id) return LIST[i]; return null; } };
  root.GsaNukeHistory = api;
  if (typeof document === "undefined") return;

  var st = { hist: "custom", seq: 0, drop: null, sig: "" };
  function $(id) { return document.getElementById(id); }
  function E() { return root.GsaEffectsRadius || null; }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function cur() { return st.hist !== "custom" ? api.byId(st.hist) : null; }
  function isPhone() { return (root.innerWidth || 1200) < 800; }
  function samePlace(gz, h) { return Boolean(gz && h && Math.abs(gz.lat - h.site[0]) < 1e-4 && Math.abs(gz.lon - h.site[1]) < 1e-4); }

  // Simulator height for the card: the locked calculator's own optimum airburst height.
  function simHeightM(kt) {
    var e = E();
    if (!e || typeof e.optimumHeightFeet !== "function") return 0;
    return Math.round(e.optimumHeightFeet(kt, 5) * 0.3048);
  }
  function factsHtml(h) {
    var f = function (k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; };
    var hm = simHeightM(h.sim.kt);
    var set = h.sim.kt + " kt airburst at the simulator's optimum height" + (hm ? " (about " + hm.toLocaleString("en-US") + " m)" : "") +
      ". The real bomb burst at about " + h.sim.realHeightM + " m.";
    return '<dl class="hz-facts tn-hist-facts nh-facts">' +
      f("Date / time", h.date) + f("Hypocenter", h.location) + f("Weapon", h.weapon) + f("Yield", h.yieldText) +
      f("Aircraft / crew", h.delivery) + f("Burst height", h.burst) + f("Population", h.population) + f("Area destroyed", h.area) +
      f("Killed at once", h.deathsNow) + f("Dead by end of 1945", h.deaths1945) + f("Long-term", h.longTerm) +
      f("Effects", h.effects) + f("Outcome", h.outcome) + f("Simulator settings", set) + "</dl>";
  }
  function cardHtml(h, inResults) {
    var C = root.GsaSimCommon;
    var note = "The rings and counts are the simulator at this yield with today's population, not the 1945 toll.";
    return '<h3 class="tn-hist-title">Historical Event Info</h3>' +
      '<p class="tn-hist-name"><strong>' + esc(h.name) + "</strong><br><span>" + esc(h.sub) + "</span></p>" +
      (C && C.historyPhotosHtml ? C.historyPhotosHtml(h.photos, h.name) : "") +
      factsHtml(h) +
      '<p class="tn-hist-sum">' + esc(h.summary) + "</p>" +
      '<p class="hz-note">' + esc(note) + "</p>" +
      (inResults ? "" : '<button type="button" class="nh-replay" data-nh-replay="' + esc(h.id) + '">Replay detonation</button>');
  }

  function paint() {
    var h = cur();
    if (st.drop) {
      var sig = h ? h.id : "custom";
      if (st.sig !== sig) {
        st.sig = sig;
        st.drop.render({
          items: [{ id: "custom", name: "None", sub: "Back to your own setup above" }].concat(LIST.map(function (x) { return { id: x.id, name: x.name, sub: x.sub }; })),
          selected: sig,
          label: h ? { name: h.name, sub: h.sub } : { name: "None selected", sub: "Historical detonations" }
        });
      }
    }
    var info = $("nh-hist");
    if (info) {
      info.hidden = !h;
      var key = h ? h.id : "";
      if (info.getAttribute("data-nh") !== key) { info.setAttribute("data-nh", key); info.innerHTML = h ? cardHtml(h, false) : ""; }
    }
    paintResults();
  }
  // The results card (after the blast) repeats the history when it shows the historical blast.
  function paintResults() {
    var box = $("nh-results-hist");
    if (!box) return;
    var h = cur(), e = E();
    var b = e && typeof e.getShownBlast === "function" ? e.getShownBlast() : null;
    var show = Boolean(h && b && samePlace(b.groundZero, h));
    box.hidden = !show;
    var key = show ? h.id : "";
    if (box.getAttribute("data-nh") !== key) { box.setAttribute("data-nh", key); box.innerHTML = show ? cardHtml(h, true) : ""; }
  }

  function fly(h, done) {
    var v = root.GsaInfra && typeof root.GsaInfra.viewer === "function" ? root.GsaInfra.viewer() : null, Cz = root.Cesium;
    if (!v || !v.camera || !Cz) { done(); return; }
    var r = h.sim.viewKm, lat = h.site[0], lon = h.site[1];
    var dLat = r / 111.2, dLon = r / (111.2 * Math.cos(lat * Math.PI / 180));
    var w = lon - dLon, e = lon + dLon, s = lat - dLat, n = lat + dLat;
    // Leave room for the panel: below on a phone, to the right on a desktop.
    if (isPhone()) s -= (n - s) * 0.9; else e += (e - w) * 0.6;
    try {
      if (!Cz.Matrix4.equals(v.camera.transform, Cz.Matrix4.IDENTITY)) v.camera.lookAtTransform(Cz.Matrix4.IDENTITY);
      v.camera.flyTo({ destination: Cz.Rectangle.fromDegrees(w, s, e, n), duration: 2.2, complete: done, cancel: done });
    } catch (err) { done(); }
  }
  // ---- Delivery animations (B-29, missile for ICBMs, SLBMs and MRBMs, six aircraft) ------------------------------------------
  // A delivery system is a GIF and a sound that play once over the target before the simulator's
  // own launch. When the GIF's full run (ms) ends the GIF is removed, its sound is stopped and
  // reset, and the simulator launches right then: the explosion sound and the blast GIF start
  // together (the siren is skipped for these weapons). A browser loops a GIF forever, so the
  // end is timed here and every run gets a fresh object URL so it always starts from frame 1.
  // To add a delivery system: add an entry to DELIVERY (files and the GIF's exact duration)
  // and list the weapon-list values that use it in WEAPON_DELIVERY. Nothing else changes.
  var DELIVERY_V = "20261212nm1";
  var DELIVERY = {
    b29: { gif: "images/nuke-b29-flyover.gif", mp3: "sounds/nuke-b29-engine.mp3", ms: 12010, w: 640, h: 362, volume: 0.8 },
    // Missile (every ICBM and SLBM): 640x360, 26-frame dive from upper-left onto the target = 1040 ms; the sound is 1045 ms.
    icbm: { gif: "images/nuke-icbm-delivery.gif", mp3: "sounds/nuke-icbm-delivery.mp3", ms: 1040, w: 640, h: 360, volume: 0.8 },
    // Aircraft: each GIF is a 640x360, 56-frame top-down level pass = 2250 ms; each sound is a 2.25 s clip cut to match.
    f16: { gif: "images/nuke-f16-delivery.gif", mp3: "sounds/nuke-f16-delivery.mp3", ms: 2250, w: 640, h: 360, volume: 0.8 },
    mirage2000: { gif: "images/nuke-mirage2000-delivery.gif", mp3: "sounds/nuke-mirage2000-delivery.mp3", ms: 2250, w: 640, h: 360, volume: 0.8 },
    b52: { gif: "images/nuke-b52-delivery.gif", mp3: "sounds/nuke-b52-delivery.mp3", ms: 2250, w: 640, h: 360, volume: 0.8 },
    b2: { gif: "images/nuke-b2-delivery.gif", mp3: "sounds/nuke-b2-delivery.mp3", ms: 2250, w: 640, h: 360, volume: 0.8 },
    b36: { gif: "images/nuke-b36-delivery.gif", mp3: "sounds/nuke-b36-delivery.mp3", ms: 2250, w: 640, h: 360, volume: 0.8 },
    tu95: { gif: "images/nuke-tu95-delivery.gif", mp3: "sounds/nuke-tu95-delivery.mp3", ms: 2250, w: 640, h: 360, volume: 0.8 }
  };
  var WEAPON_DELIVERY = {
    "little-boy": "b29", "fat-man": "b29",
    w87: "icbm", w78: "icbm", topol: "icbm", w59: "icbm", df4: "icbm", df5: "icbm", w53: "icbm",
    w76: "icbm", w88: "icbm",
    r12: "icbm",
    "b61-mod3": "f16", pakistan: "f16",
    india: "mirage2000", tn8081: "mirage2000",
    w80: "b52",
    "b61-mod7": "b2", b83: "b2",
    "ivy-king": "b36",
    "tsar-tested": "tu95", "tsar-designed": "tu95"
  };
  var fo = null;
  var dcache = {}, druns = 0;
  function loadDelivery(id) {
    var d = DELIVERY[id], c = dcache[id] || (dcache[id] = { blob: null, loading: null, failed: false });
    if (!d || c.blob || c.failed) return Promise.resolve(c.blob);
    if (c.loading) return c.loading;
    if (typeof root.fetch !== "function" || !root.URL || !root.URL.createObjectURL) { c.failed = true; return Promise.resolve(null); }
    c.loading = root.fetch(d.gif + "?v=" + DELIVERY_V).then(function (r) {
      if (!r.ok) throw new Error("GIF " + r.status);
      return r.blob();
    }).then(function (b) { c.blob = b; return b; }).catch(function () { c.failed = true; return null; }).then(function (b) { c.loading = null; return b; });
    return c.loading;
  }
  function preloadDelivery() { Object.keys(DELIVERY).forEach(loadDelivery); }
  function stopAudio(a) {
    if (!a) return;
    try { a.pause(); } catch (err) {}
    try { a.currentTime = 0; } catch (err) {}
  }
  function muted() { var e = E(); return Boolean(e && typeof e.isMuted === "function" && e.isMuted()); }
  // Cancels a pending or running flyover: timers, GIF and engine sound. Safe to call any time.
  function cancelFlyover() {
    var f = fo;
    if (!f) return;
    fo = null;
    clearTimeout(f.timer);
    clearTimeout(f.loadTimer);
    clearInterval(f.watch);
    if (f.unpost) { try { f.unpost(); } catch (err) {} f.unpost = null; }
    if (f.img) {
      f.img.onload = null;
      f.img.onerror = null;
      if (f.img.parentNode) f.img.parentNode.removeChild(f.img);
      f.img = null;
    }
    if (f.url && f.url.indexOf("blob:") === 0) { try { root.URL.revokeObjectURL(f.url); } catch (err) {} }
    stopAudio(f.audio);
    f.audio = null;
  }
  // The flyover ended (or was skipped or failed to load): stop everything, then hand over to the launch.
  function finishFlyover(f) {
    if (fo !== f) return;
    cancelFlyover();
    if (!f.ok()) return;
    f.go();
  }
  function positionFlyover(f) {
    if (fo !== f || !f.img) return;
    var v = root.GsaInfra && typeof root.GsaInfra.viewer === "function" ? root.GsaInfra.viewer() : null;
    var Cz = root.Cesium, pos = null;
    if (!v || !Cz || !v.scene) return;
    try { pos = Cz.SceneTransforms.worldToWindowCoordinates(v.scene, Cz.Cartesian3.fromDegrees(f.site[1], f.site[0])); } catch (err) { pos = null; }
    if (!pos || !isFinite(pos.x) || !isFinite(pos.y)) { f.img.style.visibility = "hidden"; return; }
    var rect = v.scene.canvas.getBoundingClientRect();
    var d = f.sys;
    var w = Math.round(Math.min(d.w, rect.width * 0.92));
    var hh = Math.round(w * d.h / d.w);
    f.img.style.width = w + "px";
    f.img.style.height = hh + "px";
    f.img.style.left = Math.round(rect.left + pos.x - w / 2) + "px";
    f.img.style.top = Math.round(rect.top + pos.y - hh / 2) + "px";
    f.img.style.visibility = "visible";
  }
  // Runs every 200 ms while a flyover is pending: Clear, closing the simulator, a different
  // ground zero or a newer selection all cancel it (GIF removed, engine sound stopped).
  function watchFlyover(f) {
    if (fo !== f) return;
    var e = E();
    var gone = !e || (typeof e.isActive === "function" && !e.isActive());
    if (!gone && typeof e.getGroundZero === "function") {
      var gz = e.getGroundZero();
      gone = !gz || !samePlace(gz, f);
    }
    if (gone || f.seq !== st.seq) { cancelFlyover(); return; }
    if (muted() && f.audio && !f.audio.paused) stopAudio(f.audio);
  }
  // t: { sys (DELIVERY id), site: [lat, lon], seq, aim (set the ground zero first), ok() (still wanted), go() (the launch) }
  function startFlyover(t) {
    cancelFlyover();
    var e = E(), sys = DELIVERY[t.sys];
    if (!e || !sys) return false;
    if (typeof e.isLaunching === "function" && e.isLaunching() && typeof e.cancelLaunch === "function") e.cancelLaunch();
    var f = fo = { sys: sys, site: t.site, seq: t.seq, ok: t.ok, go: t.go, img: null, audio: null, url: "", timer: 0, loadTimer: 0, watch: 0, unpost: null, started: false };
    druns += 1;
    var run = druns;
    if (t.aim) e.setGroundZero(t.site[1], t.site[0]);
    try {
      if (typeof root.Audio === "function") {
        f.audio = new root.Audio(sys.mp3 + "?v=" + DELIVERY_V);
        f.audio.preload = "auto";
        f.audio.loop = false;
        f.audio.volume = sys.volume;
      }
    } catch (err) { f.audio = null; }
    f.watch = setInterval(function () { watchFlyover(f); }, 200);
    // A GIF that has not loaded in 8 s is skipped: go straight to the blast.
    f.loadTimer = setTimeout(function () { finishFlyover(f); }, 8000);
    loadDelivery(t.sys).then(function (blob) {
      if (fo !== f) return;
      var img = document.createElement("img");
      img.alt = "";
      img.setAttribute("aria-hidden", "true");
      img.className = "nh-delivery nh-delivery-" + t.sys;
      img.draggable = false;
      var sty = img.style;
      sty.position = "fixed"; sty.left = "0px"; sty.top = "0px"; sty.zIndex = "17"; sty.maxWidth = "none";
      sty.pointerEvents = "none"; sty.userSelect = "none"; sty.visibility = "hidden";
      img.onload = function () {
        if (fo !== f || f.started) return;
        f.started = true;
        clearTimeout(f.loadTimer);
        positionFlyover(f);
        var v = root.GsaInfra && typeof root.GsaInfra.viewer === "function" ? root.GsaInfra.viewer() : null;
        if (v && v.scene && v.scene.postRender && typeof v.scene.postRender.addEventListener === "function") {
          f.unpost = v.scene.postRender.addEventListener(function () { positionFlyover(f); });
        }
        if (f.audio && !muted()) {
          try { var pr = f.audio.play(); if (pr && typeof pr.catch === "function") pr.catch(function () {}); } catch (err) {}
        }
        f.timer = setTimeout(function () { finishFlyover(f); }, sys.ms);
      };
      img.onerror = function () { finishFlyover(f); };
      f.img = img;
      f.url = blob ? root.URL.createObjectURL(blob) : sys.gif + "?v=" + DELIVERY_V + "&play=" + run;
      document.body.appendChild(img);
      img.src = f.url;
    });
    return true;
  }
  // Any weapon listed in WEAPON_DELIVERY picked in the normal weapon list gets its delivery
  // animation over the target before the simulator's own launch. Same rule as the weapon list's
  // label: the weapon is selected and the yield box still holds its value.
  function selectedDelivery() {
    var sel = $("effects-weapon"), y = $("effects-yield"), u = $("effects-unit");
    if (!sel || !y || !u || !sel.options) return "";
    var opt = sel.options[sel.selectedIndex];
    var id = opt ? WEAPON_DELIVERY[opt.value] : "";
    if (!id || !DELIVERY[id]) return "";
    return opt.getAttribute("data-amount") === String(y.value).trim() && opt.getAttribute("data-unit") === String(u.value) ? id : "";
  }
  function bombSelected() { return selectedDelivery() !== ""; }
  function startBombFlyover() {
    var e = E(), gz = e && typeof e.getGroundZero === "function" ? e.getGroundZero() : null;
    if (!gz) return false;
    var site = [gz.lat, gz.lon], seq = st.seq, sys = selectedDelivery();
    if (!sys) return false;
    return startFlyover({
      sys: sys, site: site, seq: seq, aim: false,
      ok: function () { var g = e.getGroundZero(); return seq === st.seq && Boolean(g) && samePlace(g, { site: site }); },
      go: function () { submitNoSiren(e); }
    });
  }
  // Weapons with a delivery animation have its sound instead of the siren: the simulator's own launch
  // is started with its alarm treated as unavailable, so it goes straight to the explosion sound
  // and the blast GIF at the same moment the flyover ends. The real alarm audio is put back
  // right after, so every other weapon keeps its siren.
  function submitNoSiren(e) {
    var sounds = typeof e.getSounds === "function" ? e.getSounds() : null;
    if (!sounds || typeof sounds !== "object") return e.submit();
    var saved = sounds.alarm;
    sounds.alarm = { error: true, networkState: 3, paused: true, currentTime: 0, pause: function () {}, play: function () { return Promise.resolve(); }, addEventListener: function () {}, removeEventListener: function () {} };
    try { return e.submit(); } finally { sounds.alarm = saved; }
  }
  function launch(h) {
    var e = E();
    if (!e) return false;
    if (typeof e.isLaunching === "function" && e.isLaunching() && typeof e.cancelLaunch === "function") e.cancelLaunch();
    e.setGroundZero(h.site[1], h.site[0]);
    e.setInputs(h.sim.kt, 1, h.sim.burst);
    return submitNoSiren(e);
  }
  function apply(id) {
    var h = api.byId(id);
    if (!h) { leave(); return false; }
    // Replace everything from before: pending flyover, running launch and any blast on the map.
    cancelFlyover();
    var pe = E();
    if (pe && typeof pe.clear === "function") {
      var busy = Boolean(cur()) || (typeof pe.isLaunching === "function" && pe.isLaunching()) ||
        (typeof pe.getBlasts === "function" && pe.getBlasts().length > 0);
      if (busy) { try { pe.clear(); } catch (err) {} }
    }
    st.hist = h.id;
    var seq = (st.seq += 1);
    paint();
    var info = $("nh-hist");
    if (info) { try { info.scrollTop = 0; } catch (err) {} }
    preloadDelivery();
    fly(h, function () {
      if (seq !== st.seq || !cur()) return;
      if (!startFlyover({
        sys: h.system || "b29", site: h.site, seq: seq, aim: true,
        ok: function () { return seq === st.seq && cur() === h; },
        go: function () { launch(h); }
      })) launch(h);
    });
    return true;
  }
  function leave() {
    cancelFlyover();
    if (st.hist === "custom") return;
    st.hist = "custom";
    st.seq += 1;
    paint();
  }

  function mount() {
    var hud = $("effects-hud"), form = $("effects-calc");
    if (!hud || !form || $("nh-pick")) return;
    var wrap = document.createElement("div");
    wrap.className = "nh-wrap";
    wrap.innerHTML = '<p class="tn-label nh-label">Historical detonations</p>' +
      '<div id="nh-pick" class="tn-hist-drop nh-hist-drop"></div>' +
      '<div class="tn-hist nh-hist" id="nh-hist" hidden aria-live="polite"></div>';
    // Custom on top: the Weapon picker comes first, then the historical detonations picker right under it.
    var wpn = $("nuke-picker-root");
    if (wpn && wpn.parentNode) wpn.parentNode.insertBefore(wrap, wpn.nextSibling);
    else form.parentNode.insertBefore(wrap, form);
    if (root.GsaSimUI && root.GsaSimUI.dropdown) {
      st.drop = root.GsaSimUI.dropdown({
        prefix: "nh-hist", host: $("nh-pick"), placeholder: "Historical detonations", label: "Historical detonations",
        onChoose: function (id) { apply(id); },
        onOpen: function (on) { if (on) preloadDelivery(); }
      });
    }
    wrap.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-nh-replay]") : null;
      if (b) { ev.preventDefault(); apply(b.getAttribute("data-nh-replay")); }
    });
    // Editing the weapon, yield, unit or burst, or a yield chip, leaves historical mode.
    ["effects-weapon", "effects-yield", "effects-unit", "effects-burst"].forEach(function (fid) {
      var n = $(fid);
      if (!n) return;
      n.addEventListener("input", leave);
      n.addEventListener("change", leave);
    });
    var chips = $("effects-presets");
    if (chips) chips.addEventListener("click", function (ev) { if (ev.target.closest && ev.target.closest("button")) leave(); }, true);
    // Tapping a new ground zero on the globe leaves historical mode. Only taps on the
    // map canvas count: clicks inside the panel (picking another detonation, Replay,
    // photos) must never leave historical mode, even though the ground zero is still the
    // previous detonation until the fly-to finishes and the new one launches.
    document.addEventListener("click", function (ev) {
      var t = ev.target;
      if (!t || String(t.tagName).toUpperCase() !== "CANVAS") return;
      var seq = st.seq;
      setTimeout(function () {
        if (seq !== st.seq) return;
        var h = cur(), e = E();
        if (!h || !e || typeof e.getGroundZero !== "function") return;
        var gz = e.getGroundZero();
        if (gz && !samePlace(gz, h)) leave();
      }, 0);
    });
    // Launch Nuke with a delivery-system weapon selected (bombs, ICBM warheads, aircraft-delivered weapons): its animation first, then the normal launch.
    // Every other weapon, yield or burst goes straight through, untouched.
    document.addEventListener("submit", function (ev) {
      var t = ev.target;
      if (!t || t.id !== "effects-calc" || !bombSelected()) return;
      var e = E();
      if (!e || typeof e.getGroundZero !== "function" || !e.getGroundZero()) return;
      ev.preventDefault();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      startBombFlyover();
    }, true);
    // Escape skips the flyover straight to the blast.
    document.addEventListener("keydown", function (ev) {
      if (fo && (ev.key === "Escape" || ev.key === "Esc")) finishFlyover(fo);
    });
    var res = $("effects-results");
    if (res) {
      var box = document.createElement("div");
      box.id = "nh-results-hist";
      box.className = "tn-hist nh-hist nh-results-hist";
      box.hidden = true;
      var anchor = $("effects-impact");
      if (anchor && anchor.parentNode === res) res.insertBefore(box, anchor); else res.appendChild(box);
      if (root.MutationObserver) {
        var mo = new root.MutationObserver(function () { paintResults(); });
        mo.observe(res, { attributes: true, attributeFilter: ["hidden"] });
        var rows = $("effects-rows");
        if (rows) mo.observe(rows, { childList: true });
      }
    }
    paint();
  }
  api.flyover = { active: function () { return Boolean(fo); }, cancel: cancelFlyover, ms: DELIVERY.b29.ms, gif: DELIVERY.b29.gif, mp3: DELIVERY.b29.mp3, systems: DELIVERY, weapons: WEAPON_DELIVERY, bombSelected: bombSelected, selectedDelivery: selectedDelivery };
  api.apply = apply;
  api.leave = leave;
  api.current = cur;
  api.mount = mount;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})(typeof window !== "undefined" ? window : globalThis);
