/* Global Status · TORNADO SIMULATOR (GsaTornadoSim)
 *
 * Public-safety and education estimate. Click the globe to set where a tornado
 * touches down, then drag either handle. Dragging the start handle moves the
 * touchdown and keeps the end where it is; dragging the end handle sets the
 * path length and heading. Time on the ground follows that length and the
 * current forward speed, and the slider stays in sync. The Time on the ground
 * slider still lengthens or shortens the path from the touchdown along its
 * heading. Pick a strength (EF0-EF5) and forward speed, then press Run simulation.
 * A tornado marker travels the track at a sped-up pace, the damage path fills in
 * behind it, storm clouds swirl over it, and the counts on the panel tick up.
 *
 * People in the path come from the same population layer as the other simulators
 * (GPW v4 2015 via GsaWorldPop). Deaths, injuries and damage per person in the path
 * come from the NOAA SPC tornado database (see sims/README.md and sims/tornado.json).
 * Illustrative, not a prediction. Cards are plain text with a × close and no links.
 * Original code for Global Status App.
 */
(function (root) {
  "use strict";
  var DATA_URL = "/sims/tornado.json?v=20261206sd1";
  var ICON = '<path d="M3 4.5h18M5 8.2h14.5M7.4 11.9h10.4M9.6 15.6h6.4M11.4 19.1h3.2M12.6 22h1" stroke-linecap="round"/>';
  var MI_KM = 1.609344;
  var HZ = { KM_PER_DEG: 111.32 };
  var ctx = null;
  var st = {
    on: false, data: null, loading: null, error: "",
    ef: 3, minutes: 20, mph: 30, heading: 60, widthPct: 100, night: false, warned: true, wobble: true, clouds: true,
    sound: true, aim: null, via: [], pathDone: false, lastClick: null, run: null, t: 0, playing: false, speed: 1, hudClosed: false,
    src: null, aimEnts: [], runEnts: [], cloudEnts: [], marker: null,
    drag: null, dragHandler: null, justDragged: 0, raf: 0, last: 0, popSeq: 0
  };

  // ------------------------------------------------------------------ helpers
  function viewer() { return ctx && ctx.viewer ? ctx.viewer() : null; }
  function $(id) { return document.getElementById(id); }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function svg(cls) { return '<svg class="' + (cls || "layer-mark") + '" viewBox="0 0 24 24" aria-hidden="true">' + ICON + "</svg>"; }
  function isPhone() { return root.matchMedia && root.matchMedia("(max-width: 800px)").matches; }
  function requestRender() { var v = viewer(); if (v && v.scene && v.scene.requestRender) v.scene.requestRender(); }
  function efRow(ef) { return st.data ? st.data.ef[ef] : null; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function fmtInt(n) { return Math.round(n).toLocaleString("en-US"); }
  // Round a count to 2 significant figures for display (keeps small numbers exact).
  function nice(n) {
    if (!(n > 0)) return 0;
    if (n < 20) return Math.round(n);
    var p = Math.pow(10, Math.floor(Math.log10(n)) - 1);
    return Math.round(n / p) * p;
  }
  function rangeText(lo, hi) {
    var a = nice(lo), b = nice(hi);
    if (b < 1 && hi > 0) return hi < 0.5 ? "0" : "0–1";
    if (a === b) return fmtInt(a);
    return fmtInt(a) + "–" + fmtInt(b);
  }
  // Text for a deaths/injuries range. Never a bare blank: says estimating / unavailable / under 1.
  function rangeStr(run, c, lo, hi) {
    if (run.popStatus === "error") return "Unavailable";
    if (run.popStatus === "loading" && !(c.people > 0)) return "Estimating…";
    if (hi >= 1) return rangeText(lo, hi);
    if (hi >= 0.1) return "0–1";
    if (hi > 0) return "Under 1";
    return "0";
  }
  function oneStr(run, c, v) {
    if (run.popStatus === "error") return "Unavailable";
    if (run.popStatus === "loading" && !(c.people > 0)) return "Estimating…";
    if (v > 0 && v < 1) return "Under 1";
    return fmtInt(nice(v));
  }
  function peopleStr(run, c) {
    if (run.popStatus === "error") return "Unavailable";
    if (run.popStatus === "loading" && !(c.people > 0)) return "Estimating…";
    return fmtInt(nice(c.people));
  }
  function usdStr(run, c) {
    if (run.popStatus === "error") return "Unavailable";
    if (run.popStatus === "loading" && !(c.people > 0)) return "Estimating…";
    return usdRange(c.usdLo, c.usdHi);
  }
  function usdShort(lo, hi) {
    var u = hi >= 1e9 ? [1e9, "B"] : hi >= 1e6 ? [1e6, "M"] : [1e3, "K"];
    var f = function (x) { var v = x / u[0]; return v >= 10 ? String(Math.round(v)) : String(Math.round(v * 10) / 10); };
    if (!(hi > 0)) return "$0";
    var a = f(lo), b = f(hi);
    return "$" + (a === b ? a : a + "–" + b) + u[1];
  }
  function pctText(x) { var p = x * 100; return p < 0.1 ? "<0.1%" : p < 10 ? p.toFixed(1) + "%" : Math.round(p) + "%"; }
  // When fewer than one death is expected, give the chance of any death (Poisson, from the expected range).
  function chanceRange(c) {
    if (!(c.dHi < 1)) return "";
    var lo = pctText(1 - Math.exp(-c.dLo)), hi = pctText(1 - Math.exp(-c.dHi));
    return lo === hi ? "about " + hi : lo + " to " + hi;
  }
  function chanceText(c) {
    var r = chanceRange(c);
    return r ? "Fewer than 1 death expected here: chance of any death is " + r + "." : "";
  }
  function usd(n) {
    if (!(n > 0)) return "$0";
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
  function compass(deg) {
    var names = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    return names[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
  }
  function minutesText(m) {
    m = Math.round(m);
    if (m < 60) return m + " min";
    var h = Math.floor(m / 60), r = m % 60;
    return h + " h" + (r ? " " + r + " min" : "");
  }
  function placeText(lon, lat) { return root.GsaSimUI && root.GsaSimUI.placeText ? root.GsaSimUI.placeText(lon, lat) : lat.toFixed(3) + ", " + lon.toFixed(3); }

  // Destination point from lon/lat, bearing (degrees from north) and distance (km).
  function dest(lon, lat, brg, km) {
    var R = 6371.0088, d = km / R, b = brg * Math.PI / 180;
    var la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
    var la2 = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(b));
    var lo2 = lo + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(la2));
    return { lon: ((lo2 * 180 / Math.PI + 540) % 360) - 180, lat: la2 * 180 / Math.PI };
  }
  function bearing(a, b) {
    var la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180, dl = (b.lon - a.lon) * Math.PI / 180;
    var y = Math.sin(dl) * Math.cos(la2), x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dl);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }
  // Small seeded random so a place always wobbles the same way.
  function seeded(seed) {
    var s = Math.abs(Math.floor(seed)) % 2147483647 || 1;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  // ------------------------------------------------------------------ model
  var MIN_MINUTES = 1, MAX_MINUTES = 180;
  function lengthKm(o) { return (o.minutes / 60) * o.mph * MI_KM; }
  function minutesFromKm(km, mph) { return (km / (Math.max(1, mph || 1) * MI_KM)) * 60; }
  // Path width: the EF rating's typical width, scaled by the Path width slider (25%-300%).
  function widthM(ef, pct) { var r = efRow(ef); return (r ? r.width_m : 300) * ((pct == null ? st.widthPct : pct) / 100); }
  // Track points with a slight natural wobble (a gentle sideways weave and heading drift).
  // A drawn path: touchdown, bend points and lift-off joined by a smooth (centripetal Catmull-Rom) curve.
  // Points are placed on a flat plane centred on the touchdown (azimuthal equidistant, so distances are true),
  // the curve is resampled evenly, then a small natural wobble is added sideways.
  function curveTrack(o) {
    var P = [{ lon: o.lon, lat: o.lat }].concat(o.via || []);
    var org = P[0];
    var xy = P.map(function (p) {
      var d = distKm(org, p), b = bearing(org, p) * Math.PI / 180;
      return { x: d * Math.sin(b), y: d * Math.cos(b) };
    });
    var n0 = xy.length;
    // Phantom end points so the curve leaves and arrives smoothly.
    var first = { x: 2 * xy[0].x - xy[1].x, y: 2 * xy[0].y - xy[1].y };
    var last = { x: 2 * xy[n0 - 1].x - xy[n0 - 2].x, y: 2 * xy[n0 - 1].y - xy[n0 - 2].y };
    var Q = [first].concat(xy, [last]);
    function tj(a, b) { return Math.sqrt(Math.max(1e-6, Math.hypot(b.x - a.x, b.y - a.y))); }
    var dense = [xy[0]];
    for (var i = 1; i < Q.length - 2; i += 1) {
      var p0 = Q[i - 1], p1 = Q[i], p2 = Q[i + 1], p3 = Q[i + 2];
      var t0 = 0, t1 = t0 + tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3);
      var segKm = Math.hypot(p2.x - p1.x, p2.y - p1.y), K = clamp(Math.ceil(segKm / 0.15), 8, 120);
      for (var k = 1; k <= K; k += 1) {
        var t = t1 + (t2 - t1) * (k / K);
        var mix = function (a, b, ta, tb) { var w = (t - ta) / (tb - ta); return { x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w }; };
        var A1 = mix(p0, p1, t0, t1), A2 = mix(p1, p2, t1, t2), A3 = mix(p2, p3, t2, t3);
        var B1 = mix(A1, A2, t0, t2), B2 = mix(A2, A3, t1, t3);
        dense.push(mix(B1, B2, t1, t2));
      }
    }
    // Arc length of the dense curve, then even resampling.
    var cum = [0];
    for (var m = 1; m < dense.length; m += 1) cum.push(cum[m - 1] + Math.hypot(dense[m].x - dense[m - 1].x, dense[m].y - dense[m - 1].y));
    var L = Math.max(0.05, cum[cum.length - 1]);
    var n = clamp(Math.round(L / 0.25), 24, 400);
    var rnd = seeded(o.lon * 1000 + o.lat * 7919 + 13 + (o.via ? o.via.length : 0));
    var amp = o.wobble ? Math.min(0.4, 0.012 * L + 0.03) : 0;
    var f1 = 1 + rnd() * 1.5, f2 = 3 + rnd() * 3, p1s = rnd() * 6.28, p2s = rnd() * 6.28;
    var pts = [], seg = 1;
    for (var q = 0; q <= n; q += 1) {
      var f = q / n, target = f * L;
      while (seg < cum.length - 1 && cum[seg] < target) seg += 1;
      var a = dense[seg - 1], b = dense[seg], span = Math.max(1e-9, cum[seg] - cum[seg - 1]), u = clamp((target - cum[seg - 1]) / span, 0, 1);
      var x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u;
      var tx = b.x - a.x, ty = b.y - a.y, tl = Math.hypot(tx, ty) || 1;
      var side = amp * (Math.sin(f * Math.PI * f1 + p1s) * 0.7 + Math.sin(f * Math.PI * f2 + p2s) * 0.3) * Math.sin(Math.PI * f);
      x += (ty / tl) * side; y += (-tx / tl) * side;
      var d = Math.hypot(x, y), brg = Math.atan2(x, y) * 180 / Math.PI;
      var c = d < 1e-6 ? { lon: org.lon, lat: org.lat } : dest(org.lon, org.lat, brg, d);
      pts.push({ lon: c.lon, lat: c.lat, f: f });
    }
    var sKm = 0;
    pts[0].km = 0;
    for (var z = 1; z < pts.length; z += 1) { sKm += distKm(pts[z - 1], pts[z]); pts[z].km = sKm; }
    return { pts: pts, km: sKm };
  }
  function buildTrack(o) {
    if (o.via && o.via.length) return curveTrack(o);
    var L = Math.max(0.05, lengthKm(o));
    var n = clamp(Math.round(L / 0.25), 24, 400);
    var rnd = seeded(o.lon * 1000 + o.lat * 7919 + 13);
    var amp = o.wobble ? Math.min(0.9, 0.025 * L + 0.04) : 0;
    var drift = o.wobble ? (rnd() - 0.5) * 10 : 0; // degrees of heading change end to end
    var f1 = 1 + rnd() * 1.5, f2 = 3 + rnd() * 3, p1 = rnd() * 6.28, p2 = rnd() * 6.28;
    var pts = [];
    for (var i = 0; i <= n; i += 1) {
      var f = i / n;
      var h = o.heading + drift * f;
      var base = i === 0 ? { lon: o.lon, lat: o.lat } : null;
      var c = base || dest(o.lon, o.lat, o.heading + drift * f * 0.5, L * f);
      var side = amp * (Math.sin(f * Math.PI * f1 + p1) * 0.7 + Math.sin(f * Math.PI * f2 + p2) * 0.3) * Math.sin(Math.PI * f);
      var p = Math.abs(side) > 1e-6 ? dest(c.lon, c.lat, h + 90, side) : c;
      pts.push({ lon: p.lon, lat: p.lat, f: f });
    }
    // Distance along the track.
    var s = 0;
    pts[0].km = 0;
    for (var k = 1; k < pts.length; k += 1) { s += distKm(pts[k - 1], pts[k]); pts[k].km = s; }
    return { pts: pts, km: s };
  }
  function distKm(a, b) {
    var R = 6371.0088, la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180;
    var dla = la2 - la1, dlo = (b.lon - a.lon) * Math.PI / 180;
    var h = Math.sin(dla / 2) * Math.sin(dla / 2) + Math.cos(la1) * Math.cos(la2) * Math.sin(dlo / 2) * Math.sin(dlo / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // Point at fraction f (0-1) of the track's length.
  function pointAt(run, f) {
    var pts = run.pts, target = clamp(f, 0, 1) * run.km;
    var lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (pts[m].km <= target) lo = m; else hi = m; }
    var a = pts[lo], b = pts[hi], seg = b.km - a.km;
    var u = seg > 0 ? (target - a.km) / seg : 0;
    return { lon: a.lon + (b.lon - a.lon) * u, lat: a.lat + (b.lat - a.lat) * u, i: lo };
  }
  // A strip polygon around a run of track points, half-width in km, closed ring of [lon, lat].
  function stripRing(pts, halfKm) {
    var left = [], right = [];
    for (var i = 0; i < pts.length; i += 1) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      var h = bearing(a, b);
      var l = dest(pts[i].lon, pts[i].lat, h - 90, halfKm), r = dest(pts[i].lon, pts[i].lat, h + 90, halfKm);
      left.push([l.lon, l.lat]);
      right.push([r.lon, r.lat]);
    }
    // Cap the ends so short pieces still cover at least one population cell.
    var h0 = bearing(pts[0], pts[Math.min(1, pts.length - 1)]);
    var h1 = bearing(pts[Math.max(0, pts.length - 2)], pts[pts.length - 1]);
    var s0 = dest(pts[0].lon, pts[0].lat, h0 + 180, halfKm), e1 = dest(pts[pts.length - 1].lon, pts[pts.length - 1].lat, h1, halfKm);
    var ring = [[s0.lon, s0.lat]].concat(left, [[e1.lon, e1.lat]], right.reverse());
    ring.push(ring[0]);
    return ring;
  }
  // Rates for the current options: per person in the path, with low and high.
  function rates(run) {
    var r = efRow(run.ef), d = st.data;
    if (!r || !d) return null;
    var tod = run.night ? d.adjust.night : d.adjust.day;
    var warn = run.warned ? d.adjust.warned : d.adjust.unwarned;
    return {
      dLo: r.deaths_per_person.lo * tod.deaths * warn.deaths_lo,
      dHi: r.deaths_per_person.hi * tod.deaths * warn.deaths_hi,
      iLo: r.injuries_per_person.lo * tod.injuries * warn.injuries,
      iHi: r.injuries_per_person.hi * tod.injuries * warn.injuries,
      usdLo: r.loss_per_person_usd.lo, usdHi: r.loss_per_person_usd.hi,
      destroyed: r.homes_destroyed_share, damaged: r.homes_damaged_share,
      homesPerPerson: d.homes_per_person
    };
  }
  // People the tornado has passed over by fraction f of the track.
  function peopleBy(run, f) {
    if (!run.chunks) return 0;
    var target = clamp(f, 0, 1) * run.km, sum = 0;
    for (var i = 0; i < run.chunks.length; i += 1) {
      var c = run.chunks[i];
      if (!(c.people >= 0)) continue;
      if (target >= c.km1) sum += c.people;
      else if (target > c.km0) sum += c.people * (target - c.km0) / Math.max(1e-9, c.km1 - c.km0);
    }
    return sum;
  }
  function counts(run, f) {
    var R = rates(run);
    var people = peopleBy(run, f);
    if (!R) return null;
    var homes = people * R.homesPerPerson;
    return {
      people: people,
      dLo: people * R.dLo, dHi: people * R.dHi,
      iLo: people * R.iLo, iHi: people * R.iHi,
      homes: homes, destroyed: homes * R.destroyed, damaged: homes * R.damaged,
      usdLo: people * R.usdLo, usdHi: people * R.usdHi,
      areaKm2: clamp(f, 0, 1) * run.km * run.widthM / 1000
    };
  }
  function lookupPeople(run) {
    var fn = root.GsaWorldPop && root.GsaWorldPop.densityInPolygon;
    var seq = ++st.popSeq;
    run.popStatus = "loading";
    // Up to 24 pieces, two at a time, so the population service is not flooded.
    var K = clamp(Math.round(run.km / 2), 4, 24);
    var per = Math.ceil((run.pts.length - 1) / K);
    var chunks = [];
    for (var i = 0; i < run.pts.length - 1; i += per) {
      var slice = run.pts.slice(i, Math.min(run.pts.length, i + per + 1));
      chunks.push({ pts: slice, km0: slice[0].km, km1: slice[slice.length - 1].km, people: null });
    }
    run.chunks = chunks;
    if (!fn) { run.popStatus = "error"; return Promise.resolve(); }
    var wKm = run.widthM / 1000;
    var half = Math.max(wKm / 2, 0.75);
    var next = 0;
    var wait = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
    var get = function (ring, tries) {
      return fn(ring).catch(function (err) {
        if (tries <= 0 || seq !== st.popSeq) throw err;
        return wait(600 * (4 - tries)).then(function () { return get(ring, tries - 1); });
      });
    };
    function one(c) {
      return get(stripRing(c.pts, half), 3).then(function (r) {
        if (r && r.count > 0) return r;
        return get(stripRing(c.pts, 2), 3);
      }).then(function (r) {
        c.density = r && r.mean > 0 ? r.mean : 0;
        c.people = c.density * (c.km1 - c.km0) * wKm;
      }, function () { c.failed = true; });
    }
    // If the service is down, stop after the first two pieces fail instead of waiting through every piece.
    var down = function () { var f = 0, ok = 0; chunks.forEach(function (c) { if (c.failed) f += 1; else if (c.people != null) ok += 1; }); return ok === 0 && f >= 2; };
    function worker() {
      if (seq !== st.popSeq || next >= chunks.length || down()) return Promise.resolve();
      var c = chunks[next++];
      return one(c).then(function () { if (seq === st.popSeq) renderHud(); return worker(); });
    }
    return Promise.all([worker(), worker()]).then(function () {
      if (seq !== st.popSeq) return;
      chunks.forEach(function (c) { if (c.people == null) c.failed = true; });
      var failed = chunks.filter(function (c) { return c.failed; });
      // A piece that did not load borrows the average density of the pieces that did.
      var okList = chunks.filter(function (c) { return !c.failed; });
      var mean = okList.length ? okList.reduce(function (a, c) { return a + c.density; }, 0) / okList.length : 0;
      failed.forEach(function (c) { c.density = mean; c.people = mean * (c.km1 - c.km0) * wKm; });
      run.popStatus = !okList.length ? "error" : failed.length ? "partial" : "ok";
      run.people = peopleBy(run, 1);
      renderHud();
    });
  }

  // ------------------------------------------------------------------ data
  function loadData() {
    if (st.data) return Promise.resolve(st.data);
    if (st.loading) return st.loading;
    st.loading = fetch(DATA_URL, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("tornado " + r.status);
      return r.json();
    }).then(function (d) { st.data = d; st.error = ""; return d; }).catch(function (e) {
      st.loading = null;
      st.error = "Could not load the tornado data. Check your connection and try again.";
      throw e;
    });
    return st.loading;
  }

  // ------------------------------------------------------------------ textures (procedural)
  var tex = {};
  function noiseCanvas(size, seed, opts) {
    var c = document.createElement("canvas");
    c.width = c.height = size;
    var g = c.getContext("2d");
    var img = g.createImageData(size, size);
    var rnd = seeded(seed);
    var G = 16, grid = [];
    for (var i = 0; i < G * G; i += 1) grid.push(rnd());
    function v(x, y) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      var a = grid[((yi % G + G) % G) * G + ((xi % G + G) % G)], b = grid[((yi % G + G) % G) * G + (((xi + 1) % G + G) % G)];
      var cc = grid[(((yi + 1) % G + G) % G) * G + ((xi % G + G) % G)], d = grid[(((yi + 1) % G + G) % G) * G + (((xi + 1) % G + G) % G)];
      var u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
      return (a * (1 - u) + b * u) * (1 - w) + (cc * (1 - u) + d * u) * w;
    }
    var half = size / 2;
    for (var y = 0; y < size; y += 1) {
      for (var x = 0; x < size; x += 1) {
        var dx = (x - half) / half, dy = (y - half) / half;
        var r = Math.sqrt(dx * dx + dy * dy);
        // Spiral the noise lookup so the texture has swirling bands.
        var ang = Math.atan2(dy, dx) + (opts.twist || 0) * r;
        var sx = Math.cos(ang) * r * 4 + 8, sy = Math.sin(ang) * r * 4 + 8;
        var n = 0, amp = 0.5, fq = 1;
        for (var o = 0; o < 5; o += 1) { n += v(sx * fq, sy * fq) * amp; amp *= 0.5; fq *= 2; }
        var fall = Math.max(0, 1 - r);
        fall = fall * fall * (3 - 2 * fall);
        var a = clamp((n - 0.28) * 2.6, 0, 1) * Math.sqrt(fall) * fall * (opts.alpha || 1);
        // Grey storm tops with lighter edges, so they read on both dark and light maps.
        var shade = opts.dark ? 105 + n * 95 : 160 + n * 85;
        var k = (y * size + x) * 4;
        img.data[k] = shade; img.data[k + 1] = shade + 3; img.data[k + 2] = shade + 8; img.data[k + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  function cloudTex(i) {
    var key = "c" + i;
    if (!tex[key]) tex[key] = noiseCanvas(isPhone() ? 128 : 192, 4241 + i * 977, { twist: i === 0 ? 2.6 : 1.2 + i * 0.4, alpha: i === 0 ? 1 : 0.85, dark: i === 0 });
    return tex[key];
  }
  function funnelTex() {
    if (tex.funnel) return tex.funnel;
    var c = document.createElement("canvas");
    c.width = 48; c.height = 64;
    var g = c.getContext("2d");
    var grad = g.createLinearGradient(0, 0, 48, 0);
    grad.addColorStop(0, "rgba(80,90,100,0.95)");
    grad.addColorStop(0.5, "rgba(205,212,220,0.98)");
    grad.addColorStop(1, "rgba(80,90,100,0.95)");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(2, 4);
    g.bezierCurveTo(14, 10, 18, 30, 22, 60);
    g.lineTo(27, 60);
    g.bezierCurveTo(30, 30, 34, 10, 46, 4);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(40,50,60,0.55)";
    g.lineWidth = 1.2;
    for (var y = 10; y < 58; y += 7) {
      var w = 22 - (y / 64) * 18;
      g.beginPath(); g.ellipse(24.5, y, w, 1.6, 0, 0, Math.PI); g.stroke();
    }
    g.fillStyle = "rgba(120,100,80,0.6)";
    g.beginPath(); g.ellipse(24.5, 60, 11, 3.2, 0, 0, Math.PI * 2); g.fill();
    tex.funnel = c;
    return c;
  }

  // ------------------------------------------------------------------ storm look (procedural, no imagery)
  // The tornado is drawn as a few pre-baked frames of one sprite: rain curtain, wall cloud, a
  // tapered rotating funnel, a dust skirt and a field of orbiting, lofted debris. The frames loop
  // seamlessly (every orbit and stripe repeats once per loop), so animating is just flipping frames.
  var FX = { key: "", frames: null, coll: null, bbs: [], idx: -1, W: 320, H: 300, Q: 1, fps: 14, scale: 1, footY: 262, funH: 168, liftOff: null };
  function fxQ() { return isPhone() ? 0.625 : 1; }
  function sizeNorm(widthM) { return clamp(Math.log(Math.max(20, widthM) / 46) / Math.log(1650 / 46), 0, 1); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function puffSprite(rgb) {
    var key = "puff" + rgb.join(",");
    if (tex[key]) return tex[key];
    var c = document.createElement("canvas"); c.width = c.height = 64;
    var g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(" + rgb.join(",") + ",1)");
    gr.addColorStop(0.45, "rgba(" + rgb.join(",") + ",0.55)");
    gr.addColorStop(1, "rgba(" + rgb.join(",") + ",0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    tex[key] = c;
    return c;
  }
  // Funnel half-width at fraction t (0 = cloud base, 1 = ground): wide and smoothly tapered, flaring into the wall cloud.
  function funnelShape(ef, s) {
    var top = 20 + 42 * s + ef * 1.2;
    var bot = top * (0.16 + 0.4 * s);
    var pw = 1.25 + (1 - s) * 1.0;
    return { top: top, bot: bot, hw: function (t) { return bot + (top - bot) * Math.pow(1 - t, pw) + top * 0.32 * Math.exp(-t * 14); } };
  }
  // Soft, noisy puff in one tone. Many of these, overlapped and drifting, make the funnel: no stripes, no hard edges.
  var TONES = [[208, 210, 212], [180, 180, 178], [142, 132, 122], [108, 95, 82], [76, 66, 57], [64, 70, 80]];
  function noisePuff(tone, variant) {
    var key = "np" + tone + "_" + variant;
    if (tex[key]) return tex[key];
    var S = 64, c = document.createElement("canvas"); c.width = c.height = S;
    var g = c.getContext("2d"), img = g.createImageData(S, S), d = img.data, rgb = TONES[tone];
    var seed = 31 + variant * 17 + tone * 5;
    function h(a, b2) { var n = Math.sin(a * 127.1 + b2 * 311.7 + seed) * 43758.5453; return n - Math.floor(n); }
    function vn(x, y) { var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; }
    for (var y = 0; y < S; y += 1) {
      for (var x = 0; x < S; x += 1) {
        var dx = (x - 31.5) / 32, dy = (y - 31.5) / 32, r = Math.sqrt(dx * dx + dy * dy);
        var n = vn(x / 9, y / 9) * 0.6 + vn(x / 4, y / 4) * 0.4;
        var edge = 1 - smooth(0.35 + 0.25 * (n - 0.5), 1, r);
        var a = edge * (0.45 + 0.9 * n);
        var k = (y * S + x) * 4, sh = 0.88 + 0.24 * n;
        d[k] = Math.min(255, rgb[0] * sh); d[k + 1] = Math.min(255, rgb[1] * sh); d[k + 2] = Math.min(255, rgb[2] * sh); d[k + 3] = Math.round(255 * clamp(a, 0, 1));
      }
    }
    g.putImageData(img, 0, 0);
    tex[key] = c;
    return c;
  }
  function funnelPuffs(ef, s, phone) {
    var rnd = seeded(4400 + ef * 19 + Math.round(s * 10));
    var n = (phone ? 44 : 110) + ef * (phone ? 2 : 5), list = [];
    for (var i = 0; i < n; i += 1) {
      var u = (i + rnd()) / n;
      var t = Math.pow(u, 0.9);
      var base = Math.pow(t, 1.3) * 4;
      list.push({ t: t, th: rnd() * 6.283, k: rnd() < 0.65 ? 1 : 2, rho: 0.1 + 0.7 * Math.sqrt(rnd()), rr: 0.7 + rnd() * 0.5, a: 0.3 + rnd() * 0.22,
        tone: t < 0.07 ? 5 : clamp(Math.floor(base + rnd() * 1.3), 0, 4), v: Math.floor(rnd() * 3), spin: rnd() * 6.283 });
    }
    return list;
  }
  function funnelCanvas(ef, s, j, N, Q, fx, puffs) {
    var sh = funnelShape(ef, s), fw = Math.ceil((sh.hw(0) * 3.2 + 50) * Q), Y0 = 30, fh = Math.ceil((fx.funH + 8 + Y0 + 34) * Q), fhL = fx.funH;
    var c = document.createElement("canvas"); c.width = fw; c.height = fh;
    var g = c.getContext("2d"); g.scale(Q, Q);
    var ph = 2 * Math.PI * j / N, cxMid = fw / (2 * Q);
    var lean = (8 + 12 * (1 - s)) * ((ef % 2) ? 1 : -1), bend = 5 + 9 * (1 - s);
    var dirt = 0.5 + 0.1 * ef;
    function axis(t) { return cxMid + lean * Math.pow(t, 1.4) + bend * Math.sin(t * 3.1 + 0.6) * t + 2.5 * Math.sin(ph + t * 4) * t; }
    function pass(front) {
      puffs.forEach(function (P) {
        var th = P.th + P.k * ph, sn = Math.sin(th);
        if ((sn >= 0) !== front) return;
        var t = P.t, hw = sh.hw(t);
        var x = axis(t) + Math.cos(th) * hw * P.rho * 0.62;
        var y = Y0 + 4 + t * (fhL - 6);
        var r = (hw * 0.5 + 4 + 6 * t * dirt) * P.rr;
        var spr = noisePuff(P.tone, P.v);
        // Back puffs are shaded a little; the base is wider and dirtier so it merges into the debris cloud.
        g.globalAlpha = clamp(P.a * (front ? 1 : 0.8) * (t > 0.8 ? 1.25 : 1), 0, 0.6);
        g.save(); g.translate(x, y); g.rotate(P.spin + P.k * ph * 0.5);
        g.drawImage(spr, -r, -r * 0.9, r * 2, r * 1.8);
        g.restore();
      });
    }
    // Soft body: a stack of wide, faint, noisy puffs along the bent axis gives the funnel one smooth tapered shape.
    for (var bi = 0; bi < 9; bi += 1) {
      var bt = (bi + 0.5) / 9, bh = sh.hw(bt), byy = Y0 + 4 + bt * (fhL - 6), brr = bh * 0.9 + 3;
      g.globalAlpha = 0.5 + 0.14 * bt;
      g.drawImage(noisePuff(bt < 0.1 ? 5 : bt < 0.4 ? 0 : bt < 0.7 ? 1 : bt < 0.88 ? 2 : 3, bi % 3), axis(bt) - brr, byy - brr * 0.7, brr * 2, brr * 1.9);
    }
    pass(false); pass(true);
    // Dirty, dark foot where the funnel meets the dust.
    for (var q = 0; q < 6; q += 1) {
      var a2 = q * 1.1 + ph * (1 + (q % 2)), tt = 0.9 + 0.1 * (q / 6), hw2 = sh.hw(tt);
      g.globalAlpha = 0.26 * Math.min(1, dirt + 0.3);
      var rr2 = hw2 * 0.9 + 8;
      g.drawImage(noisePuff(q % 2 ? 4 : 3, q % 3), axis(tt) + Math.cos(a2) * hw2 * 0.5 - rr2, Y0 + 4 + tt * (fhL - 6) - rr2 * 0.8, rr2 * 2, rr2 * 1.6);
    }
    g.globalAlpha = 1;
    return { canvas: c, w: fw, h: fh, y0: Y0 };
  }
  function particleSet(ef, s, Q, phone) {
    var rnd = seeded(9100 + ef * 31 + Math.round(s * 10));
    var n = Math.round((70 + 55 * ef + 40 * s) * (phone ? 0.4 : 1));
    n = Math.min(n, phone ? 140 : 380);
    var list = [], lift = 0.28 + 0.12 * ef;
    for (var i = 0; i < n; i += 1) {
      var type = rnd() < 0.5 ? 0 : rnd() < 0.78 ? 1 : 2;
      list.push({
        type: type, k: 1 + Math.floor(rnd() * 3), a0: rnd() * 6.283, hf: Math.pow(rnd(), 1.3) * Math.min(1, lift), rm: 1 + rnd() * 0.55,
        m: 1 + Math.floor(rnd() * 2), p2: rnd(), amp: (0.05 + rnd() * 0.22) * Math.min(1, lift + 0.2), size: type === 0 ? 3 + rnd() * 7 : 1.0 + rnd() * 1.9,
        tint: Math.floor(rnd() * 3), spin: rnd() * 6.283, alpha: type === 0 ? 0.28 + rnd() * 0.3 : 0.9
      });
    }
    return list;
  }
  var DUST = [[132, 112, 90], [96, 84, 72], [168, 158, 146]];
  var CHUNK = ["#2b2420", "#5a4630", "#3a3a3a"];
  function bakeFrames(ef, s) {
    var phone = isPhone(), Q = fxQ(), N = phone ? 10 : 16;
    var fx = { funH: FX.funH, footY: FX.footY };
    var W = Math.round(FX.W * Q), H = Math.round(FX.H * Q), cx = FX.W / 2, foot = FX.footY, top = foot - FX.funH;
    var sh = funnelShape(ef, s), parts = particleSet(ef, s, Q, phone), fpuffs = funnelPuffs(ef, s, phone);
    var skirtN = phone ? 9 : 16, baseR = Math.min(84, 30 + 52 * s + ef * 2), capDust = 0.28 + 0.07 * ef;
    var frames = [], cloudN = phone ? 14 : 26, rnd = seeded(555 + ef);
    var lumps = [], i;
    for (i = 0; i < cloudN; i += 1) lumps.push({ a: rnd() * 6.283, rx: 0.35 + rnd() * 0.65, r: 34 + rnd() * 30, dy: (rnd() - 0.5) * 18, k: rnd() < 0.7 ? 1 : 2, tone: rnd() });
    var streaks = [], sN = phone ? 34 : 64;
    for (i = 0; i < sN; i += 1) streaks.push({ x: (rnd() - 0.5) * 2, len: 0.45 + rnd() * 0.55, a: 0.07 + rnd() * 0.14, w: 0.8 + rnd() * 1.4, dash: 9 + rnd() * 10 });
    for (var j = 0; j < N; j += 1) {
      var c = document.createElement("canvas"); c.width = W; c.height = H;
      var g = c.getContext("2d"); g.scale(Q, Q);
      var ph = 2 * Math.PI * j / N;
      // 1. rain curtain / wall under the storm (drawn on its own layer so its edges can be feathered)
      var wallW = Math.min(104, 70 + 40 * s), wallTop = top - 22;
      var lay = FX.layer || (FX.layer = document.createElement("canvas"));
      lay.width = W; lay.height = H;
      var lg = lay.getContext("2d"); lg.setTransform(Q, 0, 0, Q, 0, 0); lg.clearRect(0, 0, FX.W, FX.H);
      var gr = lg.createLinearGradient(0, wallTop, 0, foot);
      gr.addColorStop(0, "rgba(44,52,64,0.0)"); gr.addColorStop(0.16, "rgba(50,58,70,0.46)"); gr.addColorStop(0.7, "rgba(92,102,114,0.26)"); gr.addColorStop(1, "rgba(150,158,166,0.2)");
      lg.beginPath(); lg.moveTo(cx - wallW * 0.7, wallTop); lg.lineTo(cx + wallW * 0.7, wallTop); lg.lineTo(cx + wallW * 1.15, foot + 10); lg.lineTo(cx - wallW * 1.15, foot + 10); lg.closePath();
      lg.fillStyle = gr; lg.fill();
      lg.lineCap = "round";
      streaks.forEach(function (st2, q) {
        var xx = cx + st2.x * wallW * 1.0, y0 = wallTop + 12, y1 = y0 + (foot - y0) * st2.len;
        lg.strokeStyle = "rgba(196,206,218," + (st2.a * (1 - Math.abs(st2.x) * 0.5)).toFixed(3) + ")";
        lg.lineWidth = st2.w; lg.setLineDash([st2.dash, st2.dash * 0.9]);
        lg.lineDashOffset = -(j / N) * st2.dash * 1.9 * Math.round(1 + (q % 2));
        lg.beginPath(); lg.moveTo(xx, y0); lg.lineTo(xx + 12 * st2.len, y1); lg.stroke();
      });
      lg.setLineDash([]);
      lg.globalCompositeOperation = "destination-in";
      var hg = lg.createLinearGradient(cx - wallW * 1.2, 0, cx + wallW * 1.2, 0);
      hg.addColorStop(0, "rgba(0,0,0,0)"); hg.addColorStop(0.28, "rgba(0,0,0,1)"); hg.addColorStop(0.72, "rgba(0,0,0,1)"); hg.addColorStop(1, "rgba(0,0,0,0)");
      lg.fillStyle = hg; lg.fillRect(0, 0, FX.W, FX.H);
      var vg = lg.createLinearGradient(0, foot - 36, 0, foot + 16);
      vg.addColorStop(0, "rgba(0,0,0,1)"); vg.addColorStop(1, "rgba(0,0,0,0)");
      lg.fillStyle = vg; lg.fillRect(0, foot - 36, FX.W, 60);
      lg.globalCompositeOperation = "source-over";
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(lay, 0, 0); g.restore();
      // 2. wall cloud: dark lumps circling the funnel top, flattened so it reads as a base
      lumps.forEach(function (L) {
        var a = L.a - L.k * ph;
        var x = cx + Math.cos(a) * (40 + 52 * s) * L.rx, y = top - 6 + Math.sin(a) * 15 * L.rx + L.dy * 0.4;
        var rr = (L.r + 8 * s) * (1 + 0.1 * Math.sin(a));
        var spr = puffSprite(L.tone < 0.5 ? [58, 65, 76] : L.tone < 0.85 ? [84, 92, 104] : [120, 128, 140]);
        g.globalAlpha = 0.32 + 0.2 * (1 - L.tone);
        g.drawImage(spr, x - rr, y - rr * 0.62, rr * 2, rr * 1.24);
      });
      g.globalAlpha = 1;
      // 3. back half of debris and dust
      var drawP = function (P, front) {
        var a = P.a0 + P.k * ph;
        var sa = Math.sin(a);
        if ((sa >= 0) !== front) return;
        var hf = clamp(P.hf + P.amp * (0.5 - 0.5 * Math.cos(2 * Math.PI * (P.m * j / N + P.p2))), 0, 1);
        var hh = hf * FX.funH;
        var r = Math.min(cx - 14, (sh.hw(1 - hf * 0.9) + 6 + (baseR - sh.bot) * 0.35 * (1 - hf)) * P.rm * (1 + 0.45 * hf));
        var x = cx + Math.cos(a) * r + (4 * (1 - hf)) * Math.sin(ph), y = foot - hh + sa * r * 0.28;
        var z = 1 + 0.25 * sa;
        if (P.type === 0) {
          var sz = P.size * z * (1 + 0.5 * hf), spr = puffSprite(DUST[P.tint]);
          g.globalAlpha = P.alpha * (0.85 - 0.3 * hf); g.drawImage(spr, x - sz, y - sz, sz * 2, sz * 2);
        } else {
          g.globalAlpha = P.alpha; g.save(); g.translate(x, y); g.rotate(P.spin + P.k * ph * 2);
          g.fillStyle = P.type === 1 ? CHUNK[P.tint] : "#d9d4c8";
          var q = P.size * z; g.fillRect(-q, -q * 0.5, q * 2, q); g.restore();
        }
      };
      parts.forEach(function (P) { drawP(P, false); });
      var puffRing = function (front) {
        for (var q = 0; q < skirtN * 2; q += 1) {
          var tier = q % 2, a = (q >> 1) / skirtN * 6.283 + ph * 1 + tier * 0.4;
          var sa = Math.sin(a); if ((sa >= 0) !== front) continue;
          var rr = baseR * (tier ? 0.72 : 1);
          var x = cx + Math.cos(a) * rr, y = foot + 4 + sa * rr * 0.3 - tier * (14 + 10 * s);
          var pr = (20 + 22 * s) * (tier ? 0.85 : 1) * (1 + 0.15 * sa);
          g.globalAlpha = Math.min(0.7, (tier ? 0.3 : 0.44) * capDust * 2 * Math.min(1.2, 0.7 + 0.1 * ef));
          g.drawImage(puffSprite(DUST[(q >> 1) % 3 === 2 ? 2 : (q % 4 === 0 ? 0 : 1)]), x - pr, y - pr * 0.7, pr * 2, pr * 1.4);
        }
      };
      puffRing(false);
      // 4. funnel
      var f = funnelCanvas(ef, s, j, N, Q, fx, fpuffs);
      g.globalAlpha = 1;
      g.drawImage(f.canvas, cx - f.w / (2 * Q), top - f.y0, f.w / Q, f.h / Q);
      // 5. front debris and dust skirt
      puffRing(true);
      // Dense dust where the funnel meets the ground.
      for (var q2 = 0; q2 < 3; q2 += 1) {
        var ga = ph * (q2 + 1) + q2 * 2.1, gx = cx + Math.cos(ga) * baseR * 0.3, gy = foot + 2 + Math.sin(ga) * 5;
        var gp = (26 + 26 * s) * (1 - q2 * 0.15);
        g.globalAlpha = 0.5 * Math.min(1, 0.55 + 0.09 * ef);
        g.drawImage(puffSprite(DUST[1]), gx - gp, gy - gp * 0.6, gp * 2, gp * 1.2);
      }
      parts.forEach(function (P) { drawP(P, true); });
      g.globalAlpha = 1;
      frames.push(c);
    }
    return frames;
  }
  function fxKey(run) { var s = sizeNorm(run.widthM); return run.ef + ":" + Math.round(s * 6) + ":" + (isPhone() ? "p" : "d") ; }
  function fxBuild(run) {
    var v = viewer(), C = root.Cesium;
    fxClear();
    if (!v || !C || !run) return;
    var s = Math.round(sizeNorm(run.widthM) * 6) / 6;
    FX.Q = fxQ(); FX.fps = isPhone() ? 10 : 14;
    FX.frames = bakeFrames(run.ef, s);
    FX.key = fxKey(run);
    FX.coll = v.scene.primitives.add(new C.BillboardCollection({ scene: v.scene }));
    var wsz = fxWorldSize(run);
    FX.worldW = wsz.w; FX.worldH = wsz.h;
    FX.bbs = FX.frames.map(function (cv) {
      return FX.coll.add({ image: cv, show: false, sizeInMeters: true, width: wsz.w, height: wsz.h,
        verticalOrigin: C.VerticalOrigin.BOTTOM, heightReference: C.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY, position: cart(run.pts[0]) });
    });
    FX.idx = -1;
    FX.bbs[0].show = true; FX.idx = 0;
    if (!FX.post) { FX.post = v.scene.postRender.addEventListener(function () { updateLabelPos(); }); }
  }
  function fxClear() {
    var v = viewer();
    if (FX.coll && v) { try { v.scene.primitives.remove(FX.coll); } catch (e) {} }
    FX.coll = null; FX.bbs = []; FX.frames = null; FX.idx = -1; FX.key = ""; FX.liftOff = null;
  }
  // 1 = fully on the ground, 0 = lifted off and hidden. Starts a ~2 s shrink-and-fade when playback reaches the end.
  function liftFade() {
    if (!st.run || st.t < 1) { FX.liftOff = null; return 1; }
    if (FX.liftOff === -1) return 0;
    if (FX.liftOff == null) FX.liftOff = performance.now();
    var u = 1 - (performance.now() - FX.liftOff) / 2000;
    if (u <= 0) { FX.liftOff = -1; return 0; }
    return u * u * (3 - 2 * u);
  }
  function applyCloudFade(fade) {
    var C = root.Cesium, mpp = FX.mpp || 0;
    for (var i = 0; i < st.cloudEnts.length; i += 1) {
      var e = st.cloudEnts[i], bb = e && e.billboard;
      if (!bb) continue;
      var distFade = 1;
      if (mpp > 0) {
        var cpx = (e._tnSize || 24000) / mpp;
        distFade = cpx <= 2 ? 0 : cpx < 8 ? (cpx - 2) / 6 : 1;
      }
      var on = fade > 0.01 && distFade > 0;
      if (e.show !== on) e.show = on;
      if (!on || !C) continue;
      var a = (e._tnAlpha != null ? e._tnAlpha : 0.7) * fade * distFade;
      var sz = (e._tnSize || 24000) * (0.35 + 0.65 * fade);
      bb.color = C.Color.WHITE.withAlpha(a);
      bb.width = sz;
      bb.height = sz;
    }
    if (st.marker) st.marker.show = fade > 0.01 && !FX.zoomHide;
  }
  // Real-world size of the baked sprite: the dust skirt is a little wider than the damage path.
  function fxWorldSize(run) {
    var w = Math.max(40, run.widthM) * 1.25;
    return { w: w, h: w * (FX.H / FX.W) };
  }
  function fxMpp(p) {
    var v = viewer(), C = root.Cesium, mpp = 0;
    try {
      var bs = new C.BoundingSphere(cart(p), 1);
      mpp = v.camera.getPixelSize(bs, v.canvas.clientWidth, v.canvas.clientHeight);
    } catch (e) {}
    return mpp > 0 ? mpp : 0;
  }
  function fxCamHeight() {
    var v = viewer(), C = root.Cesium, h = 0;
    try { h = C.Cartographic.fromCartesian(v.camera.position).height; } catch (e) {}
    return h > 0 ? h : 0;
  }
  // ~70 px floor at city/regional zoom; ease down after 100 km and hide at 1,500–2,000 km.
  var FX_MIN_PX = 70, FX_TAPER_M = 100000, FX_HIDE_0 = 1500000, FX_HIDE_1 = 2000000;
  function fxMinPx(camH) {
    if (!(camH > 0) || camH <= FX_TAPER_M) return FX_MIN_PX;
    if (camH >= FX_HIDE_1) return 0;
    var t = (camH - FX_TAPER_M) / (FX_HIDE_1 - FX_TAPER_M);
    return FX_MIN_PX * (1 - t * t);
  }
  function fxUpdate(now) {
    var run = st.run;
    if (!run || !FX.bbs.length) return;
    var fade = liftFade();
    if (st.t >= 1) audioOnLiftOff(fade);
    var p = pointAt(run, st.t), pos = cart(p), sz = fxWorldSize(run);
    FX.worldW = sz.w; FX.worldH = sz.h;
    var mpp = fxMpp(p);
    FX.mpp = mpp;
    var camH = fxCamHeight();
    FX.camH = camH;
    var realPx = mpp > 0 ? sz.h / mpp : 0;
    var floorPx = fxMinPx(camH);
    // Displayed height in pixels: real-world size up close, at least ~70 px at city/regional zoom.
    var px = Math.max(realPx, floorPx);
    FX.px = px; FX.realPx = realPx;
    var distFade = 1;
    if (camH >= FX_HIDE_1 || px <= 2) distFade = 0;
    else if (px < 8) distFade = (px - 2) / 6;
    else if (camH >= FX_HIDE_0) {
      var u = Math.min(1, (camH - FX_HIDE_0) / (FX_HIDE_1 - FX_HIDE_0));
      distFade = 1 - u * u * (3 - 2 * u);
    }
    FX.zoomHide = distFade <= 0;
    applyCloudFade(fade);
    var N = FX.bbs.length;
    if (fade <= 0 || FX.zoomHide) {
      for (var h = 0; h < N; h += 1) if (FX.bbs[h].show) FX.bbs[h].show = false;
      if (st.marker) st.marker.show = false;
      return;
    }
    var idx = Math.floor(now / (1000 / FX.fps)) % N;
    for (var i = 0; i < N; i += 1) {
      var on = i === idx;
      if (FX.bbs[i].show !== on) FX.bbs[i].show = on;
    }
    // Inflate the meter size when the floor is in effect, so sizeInMeters still applies.
    var drawH = mpp > 0 ? px * mpp : sz.h;
    var drawW = drawH * (FX.W / FX.H);
    var b = FX.bbs[idx], C = root.Cesium;
    b.position = pos;
    b.sizeInMeters = true;
    b.width = drawW;
    b.height = drawH;
    b.scale = fade;
    b.color = C.Color.WHITE.withAlpha(fade * distFade);
    // The sprite's ground contact is above its bottom edge (the dust skirt hangs below it): drop it to the ground point.
    // Offset is in pixels of the unfaded size so the figures label does not slide as the funnel shrinks at lift-off.
    if (!FX.off) FX.off = new C.Cartesian2(0, 0);
    FX.off.y = (FX.H - FX.footY) / FX.H * px;
    b.pixelOffset = FX.off;
    FX.scale = fade;
    FX.idx = idx;
    if (st.marker && st.marker.billboard) {
      var mb = st.marker.billboard;
      mb.sizeInMeters = true;
      mb.width = drawW;
      mb.height = drawH;
      mb.scale = fade;
    }
  }

  // ------------------------------------------------------------------ drawing
  function ensureSource() {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) return null;
    if (!st.src) { st.src = new C.CustomDataSource("tornado-sim"); v.dataSources.add(st.src); }
    return st.src;
  }
  function removeEnts(list) {
    if (st.src) list.forEach(function (e) { try { st.src.entities.remove(e); } catch (err) {} });
    list.length = 0;
  }
  function cart(p, h) { return root.Cesium.Cartesian3.fromDegrees(p.lon, p.lat, h || 0); }
  // Scoured-earth browns (darker for stronger tornadoes); also the results card swatch.
  function efColor(ef) {
    return ["#8a6a45", "#7d5f3c", "#6b4f32", "#5a4129", "#4a3826", "#3b2a1c"][ef] || "#6b4f32";
  }
  function previewTrack() {
    var o = options(st.aim);
    return buildTrack(o);
  }
  function options(at) {
    return { lon: at.lon, lat: at.lat, via: st.via.slice(), ef: st.ef, widthPct: st.widthPct, minutes: st.minutes, mph: st.mph, heading: st.heading, night: st.night, warned: st.warned, wobble: st.wobble };
  }
  function drawAim() {
    var C = root.Cesium, src = ensureSource();
    removeEnts(st.aimEnts);
    if (!src || !C || !st.aim) { requestRender(); return; }
    var tr = previewTrack();
    var end = tr.pts[tr.pts.length - 1];
    st.aim.end = end;
    st.aim.km = tr.km;
    if (st.via.length) { drawDrawn(tr); return; }
    st.aimEnts.push(src.entities.add({
      polyline: { positions: tr.pts.map(function (p) { return cart(p); }), width: 3, clampToGround: true,
        material: new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString("#5eead4"), dashLength: 14 }) },
      _tn: { type: "aim" }
    }));
    var phone = isPhone();
    var teal = C.Color.fromCssColorString("#5eead4"), dark = C.Color.fromCssColorString("#0b1218");
    // Start and end handles use the same grab size so both are easy to drag on a phone.
    st.aimEnts.push(src.entities.add({
      position: cart(st.aim),
      point: { pixelSize: phone ? 42 : 28, color: teal.withAlpha(0.22), outlineColor: teal.withAlpha(0.85), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY, heightReference: C.HeightReference.CLAMP_TO_GROUND },
      _tn: { type: "handle" }
    }));
    st.aimEnts.push(src.entities.add({
      position: cart(st.aim),
      point: { pixelSize: phone ? 22 : 16, color: teal.withAlpha(0.95), outlineColor: dark, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY, heightReference: C.HeightReference.CLAMP_TO_GROUND },
      label: { text: "Drag to move start", font: (phone ? "13px" : "11px") + " IBM Plex Mono, monospace", fillColor: teal, outlineColor: C.Color.BLACK, outlineWidth: 3, style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, phone ? -28 : -22), disableDepthTestDistance: Number.POSITIVE_INFINITY, heightReference: C.HeightReference.CLAMP_TO_GROUND },
      _tn: { type: "handle" }
    }));
    st.aimEnts.push(src.entities.add({
      position: cart(end),
      point: { pixelSize: phone ? 42 : 28, color: teal.withAlpha(0.22), outlineColor: teal.withAlpha(0.85), outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY, heightReference: C.HeightReference.CLAMP_TO_GROUND },
      _tn: { type: "handle" }
    }));
    st.aimEnts.push(src.entities.add({
      position: cart(end),
      point: { pixelSize: phone ? 22 : 16, color: teal.withAlpha(0.95), outlineColor: dark, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY, heightReference: C.HeightReference.CLAMP_TO_GROUND },
      label: { text: "Drag to set the path", font: (phone ? "13px" : "11px") + " IBM Plex Mono, monospace", fillColor: teal, outlineColor: C.Color.BLACK, outlineWidth: 3, style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, phone ? 26 : 20), disableDepthTestDistance: Number.POSITIVE_INFINITY, heightReference: C.HeightReference.CLAMP_TO_GROUND },
      _tn: { type: "handle" }
    }));
    requestRender();
  }
  // A hand-drawn path: dashed curve, numbered bend points and the lift-off point.
  function drawDrawn(tr) {
    var C = root.Cesium, src = ensureSource();
    var teal = C.Color.fromCssColorString("#5eead4"), dark = C.Color.fromCssColorString("#0b1218");
    st.aimEnts.push(src.entities.add({
      polyline: { positions: tr.pts.map(function (p) { return cart(p); }), width: 3, clampToGround: true,
        material: new C.PolylineDashMaterialProperty({ color: teal, dashLength: 14 }) },
      _tn: { type: "aim" }
    }));
    var all = [st.aim].concat(st.via);
    all.forEach(function (p, i) {
      var isFirst = i === 0, isLast = i === all.length - 1;
      var text = isFirst ? "Touchdown" : isLast ? (st.pathDone ? "Lift-off" : "Last point") : "";
      st.aimEnts.push(src.entities.add({
        position: cart(p),
        point: { pixelSize: isFirst ? 12 : isLast ? 14 : 9, color: isLast && !isFirst ? teal.withAlpha(0.9) : dark.withAlpha(0.75), outlineColor: teal, outlineWidth: isLast ? 2 : 3,
          disableDepthTestDistance: Number.POSITIVE_INFINITY, heightReference: C.HeightReference.CLAMP_TO_GROUND },
        label: text ? { text: text, font: "12px IBM Plex Mono, monospace", fillColor: C.Color.WHITE, outlineColor: C.Color.BLACK, outlineWidth: 3, style: C.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new C.Cartesian2(0, isFirst ? -20 : 20), disableDepthTestDistance: Number.POSITIVE_INFINITY, heightReference: C.HeightReference.CLAMP_TO_GROUND } : undefined,
        _tn: { type: "aim" }
      }));
    });
    requestRender();
  }
  function clearAim() { st.aim = null; st.via = []; st.pathDone = false; st.lastClick = null; removeEnts(st.aimEnts); }
  function addPoint(g) {
    if (!st.aim || st.pathDone || st.via.length >= 40) return false;
    var prev = st.via.length ? st.via[st.via.length - 1] : st.aim;
    if (distKm(prev, g) < 0.05) return false;
    st.via.push({ lon: g.lon, lat: g.lat });
    drawAim();
    renderHud();
    return true;
  }
  function finishPath() {
    if (!st.aim || !st.via.length) return;
    st.pathDone = true;
    drawAim();
    renderHud();
  }
  function undoPoint() {
    if (!st.aim) return;
    if (st.via.length) { st.via.pop(); st.pathDone = false; drawAim(); }
    else { clearAim(); }
    renderHud();
  }
  function clearRunEnts() { removeEnts(st.runEnts); removeEnts(st.cloudEnts); st.marker = null; st.drawChunks = []; fxClear(); var ml = $("tn-map-label"); if (ml) ml.hidden = true; }
  // Smooth 1-D noise in [-1, 1] along the track (km), so ragged edges are continuous across pieces.
  function ragged(seed, km, scale) {
    var x = km / scale, i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    function h(k) { var n = Math.sin(k * 127.1 + seed * 311.7) * 43758.5453; return (n - Math.floor(n)) * 2 - 1; }
    return h(i) * (1 - u) + h(i + 1) * u;
  }
  // Closed ring [lon, lat, lon, lat, ...] around a run of track points with a ragged edge; halfKm is the half width.
  function ragRing(pts, halfKm, amp, seed) {
    var left = [], right = [];
    for (var i = 0; i < pts.length; i += 1) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], h = bearing(a, b), km = pts[i].km;
      var wl = Math.max(0.004, halfKm * (1 + amp * (ragged(seed, km, 0.4) * 0.7 + ragged(seed + 1, km, 0.1) * 0.3)));
      var wr = Math.max(0.004, halfKm * (1 + amp * (ragged(seed + 7, km, 0.4) * 0.7 + ragged(seed + 8, km, 0.1) * 0.3)));
      var l = dest(pts[i].lon, pts[i].lat, h - 90, wl), r = dest(pts[i].lon, pts[i].lat, h + 90, wr);
      left.push([l.lon, l.lat]); right.push([r.lon, r.lat]);
    }
    var ring = left.concat(right.reverse()), flat = [];
    ring.forEach(function (p) { flat.push(p[0], p[1]); });
    return flat;
  }
  function drawRun() {
    var C = root.Cesium, src = ensureSource(), run = st.run;
    clearRunEnts();
    if (!src || !C || !run) return;
    var col = efColor(run.ef);
    var w = run.widthM, ef = run.ef, dk = ef / 5, phone = isPhone();
    var D = clamp(Math.round(run.km / 0.8), 12, phone ? 36 : 60);
    var per = Math.max(1, Math.ceil((run.pts.length - 1) / D));
    st.drawChunks = [];
    // Scoured earth: muted browns, partly see-through so the imagery shows, darkest along the core,
    // with ragged edges and broken streaks. Stronger tornadoes scour darker.
    var mix = function (a, b2, t) { return C.Color.lerp(C.Color.fromCssColorString(a), C.Color.fromCssColorString(b2), clamp(t, 0, 1), new C.Color()); };
    var layers = [
      { w: 1.0, amp: 0.2, seed: 3, c: mix("#8a6a45", "#5a4129", dk * 0.6), a: Math.min(0.42, 0.2 + 0.045 * ef) },
      { w: 0.62, amp: 0.14, seed: 11, c: mix("#6b4f32", "#3f2d1e", dk * 0.6), a: Math.min(0.5, 0.3 + 0.05 * ef) },
      { w: 0.24 + 0.03 * ef, amp: 0.1, seed: 23, c: mix("#4a3826", "#251a11", dk * 0.7), a: Math.min(0.85, 0.45 + 0.07 * ef) }
    ];
    var streakC = mix("#4a3826", "#1f160e", dk * 0.6);
    var lanes = [], srnd = seeded(run.lon * 100 + run.lat * 31 + ef), nLanes = (phone ? 2 : 3) + (ef >= 3 ? 1 : 0);
    for (var ln = 0; ln < nLanes; ln += 1) lanes.push({ u: (srnd() * 2 - 1) * 0.72, seed: 40 + ln * 7, a: 0.28 + srnd() * 0.18 + 0.04 * ef, wpx: 1.5 + srnd() * 1.6 });
    for (var i = 0; i < run.pts.length - 1; i += per) {
      var slice = run.pts.slice(i, Math.min(run.pts.length, i + per + 1));
      var pos = slice.map(function (p) { return cart(p); });
      var ents = [];
      for (var L = 0; L < layers.length; L += 1) {
        var ring = ragRing(slice, w / 2000 * layers[L].w, layers[L].amp, layers[L].seed);
        ents.push(src.entities.add({
          show: false,
          polygon: { hierarchy: C.Cartesian3.fromDegreesArray(ring), material: layers[L].c.withAlpha(layers[L].a), classificationType: C.ClassificationType.BOTH },
          _tn: { type: "path" }
        }));
      }
      // Broken streaks of darker scour inside the swath.
      lanes.forEach(function (ln2, k) {
        if (ragged(ln2.seed + 5, slice[0].km, 0.6) < -0.25) return;
        var line = [];
        slice.forEach(function (p, q) {
          var a2 = slice[Math.max(0, q - 1)], b3 = slice[Math.min(slice.length - 1, q + 1)];
          var off = (ln2.u + 0.14 * ragged(ln2.seed, p.km, 0.5)) * (w / 2000) * 0.9;
          var c2 = dest(p.lon, p.lat, bearing(a2, b3) + 90, off);
          line.push(c2.lon, c2.lat);
        });
        ents.push(src.entities.add({
          show: false,
          polyline: { positions: C.Cartesian3.fromDegreesArray(line), width: ln2.wpx, clampToGround: true, material: streakC.withAlpha(ln2.a) },
          _tn: { type: "path" }
        }));
      });
      // A thin earth-brown line keeps narrow paths visible when zoomed out.
      ents.push(src.entities.add({
        show: false,
        polyline: { positions: pos, width: 2, clampToGround: true, material: C.Color.fromCssColorString("#4a3826").withAlpha(0.75) },
        _tn: { type: "path" }
      }));
      ents.forEach(function (e) { st.runEnts.push(e); });
      st.drawChunks.push({ km0: slice[0].km, ents: ents, shown: false });
    }
    // Planned track, faint, so the whole path is visible before it is covered.
    st.runEnts.push(src.entities.add({
      polyline: { positions: run.pts.map(function (p) { return cart(p); }), width: 1.5, clampToGround: true,
        material: new C.PolylineDashMaterialProperty({ color: C.Color.WHITE.withAlpha(0.55), dashLength: 10 }) },
      _tn: { type: "path" }
    }));
    var here = function () { var p = pointAt(run, st.t); return cart(p); };
    st.marker = src.entities.add({
      position: new C.CallbackProperty(here, false),
      // Nearly invisible: it only gives the tornado a click target. The visible funnel is the baked sprite.
      billboard: { image: funnelTex(), sizeInMeters: true, width: 200, height: 200, color: C.Color.WHITE.withAlpha(0.02), verticalOrigin: C.VerticalOrigin.BOTTOM, heightReference: C.HeightReference.CLAMP_TO_GROUND, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      _tn: { type: "marker" }
    });
    st.runEnts.push(st.marker);
    drawClouds();
    fxBuild(run);
    paintProgress();
    ensureLoop();
  }
  // Storm clouds: a few procedural cloud sprites that swirl (counter-clockwise, like a
  // Northern Hemisphere supercell; clockwise south of the equator) around the tornado and move with it.
  function drawClouds() {
    var C = root.Cesium, src = ensureSource(), run = st.run;
    removeEnts(st.cloudEnts);
    if (!src || !C || !run || !st.clouds) { requestRender(); return; }
    var spin = run.lat >= 0 ? 1 : -1;
    var t0 = performance.now();
    var phone = isPhone();
    var defs = [
      { tex: 0, size: 24000, orbit: 0, rate: 0.12, alpha: 0.9, h: 2500 },
      { tex: 1, size: 34000, orbit: 8000, rate: 0.06, alpha: 0.7, h: 2800, ph: 0.4 },
      { tex: 2, size: 30000, orbit: 12000, rate: 0.045, alpha: 0.6, h: 3000, ph: 2.6 },
      { tex: 1, size: 64000, orbit: 22000, rate: 0.02, alpha: 0.4, h: 3200, ph: 4.4, ahead: true }
    ];
    if (phone) defs = defs.slice(0, 3);
    defs.forEach(function (d) {
      var pos = new C.CallbackProperty(function () {
        var p = pointAt(run, st.t);
        var s = (performance.now() - t0) / 1000;
        var c = p;
        if (d.orbit) {
          // Anvil-like sheet drifts downwind (ahead of the storm); the others circle it.
          var ang = d.ahead ? run.heading + 25 * Math.sin(s * 0.05) : (d.ph * 57.3 - spin * s * d.rate * 57.3 * 0.6);
          c = dest(p.lon, p.lat, ang, d.orbit / 1000);
        }
        return cart(c, d.h);
      }, false);
      var rot = new C.CallbackProperty(function () { return spin * ((performance.now() - t0) / 1000) * d.rate + (d.ph || 0); }, false);
      st.cloudEnts.push(src.entities.add({
        position: pos,
        billboard: { image: cloudTex(d.tex), sizeInMeters: true, width: d.size, height: d.size, rotation: rot,
          color: C.Color.WHITE.withAlpha(d.alpha), heightReference: C.HeightReference.RELATIVE_TO_GROUND },
        _tn: { type: "cloud" }, _tnAlpha: d.alpha, _tnSize: d.size
      }));
    });
    ensureLoop();
  }
  function paintProgress(noRender) {
    var run = st.run;
    if (!run || !st.drawChunks) return;
    var target = st.t * run.km;
    for (var i = 0; i < st.drawChunks.length; i += 1) {
      var c = st.drawChunks[i];
      var on = st.t > 0 && c.km0 < target;
      if (on !== c.shown) { c.shown = on; c.ents.forEach(function (e) { e.show = on; }); }
    }
    if (!noRender) requestRender();
  }

  // ------------------------------------------------------------------ sound
  // The damage clip starts at touchdown and loops until lift-off, then fades out.
  // Audio stays at (almost) normal speed: faster playback only nudges the rate and the browser keeps the pitch.
  var AUDIO_V = "20261205t13";
  var AU = { dmg: null, active: "none", dirty: true, fade: 0, blocked: false, gen: 0 };
  function audioEnsure() {
    if (AU.dmg) return;
    AU.dmg = new Audio("/sims/audio/tornado-damage.mp3?v=" + AUDIO_V);
    AU.dmg.preload = "auto";
    AU.dmg.loop = true;
    AU.dmg.preservesPitch = true;
    AU.dmg.mozPreservesPitch = true;
    AU.dmg.webkitPreservesPitch = true;
  }
  function audioRate() { return st.speed >= 4 ? 1.2 : st.speed >= 2 ? 1.1 : 1; }
  function audioPlay(el) {
    var gen = AU.gen;
    var pr;
    try { pr = el.play(); } catch (e) { return; }
    if (pr && pr.then) pr.then(function () {
      // A late play() must not restart the clip after lift-off or Clear has stopped it.
      if (gen !== AU.gen || AU.active !== "damage") { try { el.pause(); } catch (e) {} }
    }, function () { if (gen === AU.gen) AU.blocked = true; });
  }
  function audioStart(offset) {
    audioEnsure();
    if (AU.fade) { cancelAnimationFrame(AU.fade); AU.fade = 0; }
    AU.dmg.loop = true;
    AU.dmg.volume = 1;
    AU.dmg.playbackRate = audioRate();
    try { if (Math.abs(AU.dmg.currentTime - offset) > 0.25) AU.dmg.currentTime = offset; } catch (e) {}
    AU.active = "damage";
    AU.blocked = false;
    audioPlay(AU.dmg);
  }
  // Seconds of sound that match the current spot on the run at normal speed.
  function audioOffset() { return st.run ? st.t * durationMs(st.run) / 1000 : 0; }
  function audioUpdate(reason) {
    if (!st.sound || !st.run) { audioStop(); return; }
    // At lift-off the funnel is fading: never restart the loop, only fade or stop it.
    if (st.t >= 1 && reason !== "play") {
      if (reason === "end" || reason === "lift") audioFadeOut();
      else if (!AU.fade) audioStop();
      return;
    }
    if (!AU.dmg) audioEnsure();
    if (!st.playing) {
      if (reason === "end" || reason === "lift") { audioFadeOut(); return; }
      if (!AU.fade) AU.dmg.pause();
      return;
    }
    var resume = !AU.dirty && AU.active === "damage" && (reason === "play" || reason === "speed");
    if (resume) {
      AU.dmg.playbackRate = audioRate();
      AU.dmg.volume = 1;
      AU.dmg.loop = true;
      audioPlay(AU.dmg);
      return;
    }
    AU.dirty = false;
    var dur = Math.max(1, AU.dmg.duration || 49.6);
    audioStart(audioOffset() % dur);
  }
  function audioStop() {
    AU.gen += 1;
    if (AU.fade) { cancelAnimationFrame(AU.fade); AU.fade = 0; }
    if (AU.dmg) {
      AU.dmg.loop = false;
      try { AU.dmg.pause(); } catch (e) {}
      try { AU.dmg.currentTime = 0; } catch (e) {}
      try { AU.dmg.volume = 1; } catch (e) {}
    }
    AU.active = "none"; AU.dirty = true;
  }
  // Fade the damage clip out in about 1.2 s (used at lift-off). Safe to call more than once.
  function audioFadeOut() {
    if (AU.fade) return;
    var el = AU.dmg;
    if (!el || el.paused) { audioStop(); return; }
    el.loop = false;
    var t0 = performance.now(), v0 = el.volume > 0 ? el.volume : 1, gen = AU.gen;
    var step = function (now) {
      if (gen !== AU.gen) return;
      var k = Math.min(1, (now - t0) / 1200);
      try { el.volume = Math.max(0, v0 * (1 - k)); } catch (e) {}
      if (k < 1) AU.fade = requestAnimationFrame(step);
      else { AU.fade = 0; audioStop(); }
    };
    AU.fade = requestAnimationFrame(step);
  }
  // Keep the sound in step with the #440 funnel fade: start the 1.2 s fade when lift-off
  // begins, and force a stop once the funnel is gone.
  function audioOnLiftOff(fade) {
    if (fade <= 0) { audioStop(); return; }
    if (fade < 1) audioFadeOut();
  }
  function setSound(on) {
    st.sound = Boolean(on);
    try { root.localStorage.setItem("gsa_tn_sound", st.sound ? "1" : "0"); } catch (e) {}
    if (!st.sound) audioStop(); else if (st.playing) { AU.dirty = true; audioUpdate("play"); }
    var b = $("tn-sound");
    if (b) { b.textContent = "Sound: " + (st.sound ? "on" : "off"); b.setAttribute("aria-pressed", st.sound ? "true" : "false"); b.classList.toggle("on", st.sound); }
  }

  // ------------------------------------------------------------------ animation
  function durationMs(run) { return clamp(run.minutes * 400, 6000, 45000); }
  function ensureLoop() {
    if (st.raf) return;
    st.last = performance.now();
    var lastPaint = 0;
    var lastDraw = 0;
    var tick = function (now) {
      st.raf = 0;
      if (!st.on || !st.run) return;
      var dt = now - st.last;
      st.last = now;
      if (st.playing) {
        st.t = Math.min(1, st.t + dt * st.speed / durationMs(st.run));
        if (st.t >= 1) { st.playing = false; audioUpdate("end"); }
        paintProgress(true);
        if (now - lastPaint > 120 || !st.playing) { lastPaint = now; renderLive(); }
      }
      // Draw at most ~30 fps (20 on phones): the sprite, clouds and counters all move on this beat.
      if (now - lastDraw >= (isPhone() ? 50 : 30)) { lastDraw = now; fxUpdate(now); requestRender(); }
      // The funnel keeps spinning while paused, so the loop runs for as long as a run is on screen.
      st.raf = requestAnimationFrame(tick);
    };
    st.raf = requestAnimationFrame(tick);
  }
  function play() {
    if (!st.run) return;
    if (st.t >= 1) { st.t = 0; AU.dirty = true; }
    st.playing = true;
    ensureLoop();
    renderHud();
    audioUpdate("play");
  }
  function pause() { st.playing = false; renderHud(); audioUpdate("pause"); }
  function seek(f) {
    st.t = clamp(f, 0, 1);
    AU.dirty = true; // sound jumps to the matching spot the next time it plays
    if (st.playing) audioUpdate("seek");
    paintProgress();
    fxUpdate(performance.now());
    renderHud();
  }

  // ------------------------------------------------------------------ run
  function runAtAim() {
    if (!st.aim || !st.data) return false;
    if (st.via.length) st.pathDone = true;
    var o = options(st.aim);
    var tr = buildTrack(o);
    // A drawn path sets the time on the ground: length / forward speed.
    if (o.via.length) o.minutes = clamp(tr.km / (o.mph * MI_KM) * 60, 0.5, 600);
    var run = {
      lon: o.lon, lat: o.lat, ef: o.ef, minutes: o.minutes, mph: o.mph, heading: o.heading, night: o.night, warned: o.warned, wobble: o.wobble,
      drawn: o.via.length > 0, pts: tr.pts, km: tr.km, widthM: widthM(o.ef, o.widthPct), popStatus: "loading", chunks: null
    };
    audioStop();
    st.run = run;
    st.t = 0;
    st.playing = false;
    AU.dirty = true;
    if (st.sound) audioEnsure(); // start loading the clip from the Run click
    clearAim();
    drawRun();
    flyToRun(run);
    renderHud();
    // The live counter sits low in the panel on short screens: bring it into view.
    setTimeout(function () { var cEl = $("tn-counter"); if (cEl && cEl.scrollIntoView) { try { cEl.scrollIntoView({ block: "nearest" }); } catch (e) {} } }, 60);
    lookupPeople(run).then(function () {
      if (st.run !== run) return;
      renderHud();
    });
    // Start moving straight away; counts fill in as the population comes back.
    setTimeout(function () { if (st.run === run && st.on) play(); }, 900);
    return true;
  }
  function flyToRun(run) {
    var v = viewer(), C = root.Cesium;
    if (!v || !C) return;
    var w = 180, s = 90, e = -180, n = -90;
    run.pts.forEach(function (p) { w = Math.min(w, p.lon); e = Math.max(e, p.lon); s = Math.min(s, p.lat); n = Math.max(n, p.lat); });
    var padLat = Math.max(0.12, (n - s) * 0.35), padLon = Math.max(0.12 / Math.max(0.2, Math.cos(run.lat * Math.PI / 180)), (e - w) * 0.35);
    // Phones: the panel covers the lower half, so leave extra room below.
    var extraS = isPhone() ? (n - s + padLat * 2) * 0.9 : 0;
    // Desktop: the panel docks on the right, so leave extra room on the east side.
    var extraE = !isPhone() ? (e - w + padLon * 2) * 0.6 : 0;
    try {
      v.camera.flyTo({ destination: C.Rectangle.fromDegrees(w - padLon, s - padLat - extraS, e + padLon + extraE, n + padLat), duration: 1.2 });
    } catch (err) {}
  }
  function clearRun() {
    audioStop();
    st.popSeq += 1;
    st.run = null;
    st.t = 0;
    st.playing = false;
    clearRunEnts();
    requestRender();
  }

  // ------------------------------------------------------------------ map input
  function drillHits(position) {
    var v = viewer();
    if (!v) return [];
    try { return v.scene.drillPick(position, 6) || []; } catch (e) { return []; }
  }
  function hitTn(position) {
    var hits = drillHits(position);
    for (var i = 0; i < hits.length; i += 1) {
      var e = hits[i] && hits[i].id;
      if (e && e._tn && st.src && st.src.entities.contains(e)) return e;
    }
    return null;
  }
  function ownsPick(position) {
    if (!st.on) return false;
    var e = hitTn(position);
    return Boolean(e);
  }
  function groundAt(position) {
    var v = viewer(), C = root.Cesium;
    if (!v || !C || !position) return null;
    var c = v.camera.pickEllipsoid(position, v.scene.globe.ellipsoid);
    if (!c && v.camera.getPickRay && v.scene.globe && v.scene.globe.pick) {
      var ray = v.camera.getPickRay(position);
      if (ray) c = v.scene.globe.pick(ray, v.scene);
    }
    if (!c) return null;
    var g = C.Cartographic.fromCartesian(c);
    return { lon: C.Math.toDegrees(g.longitude), lat: C.Math.toDegrees(g.latitude) };
  }
  function nearScreen(pos, p) {
    var v = viewer(), C = root.Cesium;
    if (!v || !C || !p || !pos) return false;
    var w = C.SceneTransforms.worldToWindowCoordinates(v.scene, cart(p));
    var pad = isPhone() ? 44 : 26;
    return Boolean(w && Math.abs(w.x - pos.x) < pad && Math.abs(w.y - pos.y) < pad);
  }
  function handleClick(position) {
    if (!st.on) return false;
    if (performance.now() - st.justDragged < 400) return true;
    var e = hitTn(position);
    var now = performance.now(), last = st.lastClick;
    var quick = last && now - last.t < 450 && Math.abs(position.x - last.x) < 16 && Math.abs(position.y - last.y) < 16;
    st.lastClick = { t: now, x: position.x, y: position.y };
    // A drawn path in progress: clicks add bend points; a quick second click (double-click / double-tap) sets lift-off.
    if (st.aim && !st.pathDone) {
      if (quick) { if (st.via.length) finishPath(); return true; }
      if (!st.via.length && st.aim && (nearScreen(position, st.aim.end) || nearScreen(position, st.aim))) return true;
      var gp = groundAt(position);
      if (!gp) return false;
      hideCard();
      st.hudClosed = false;
      addPoint(gp);
      return true;
    }
    if (e && (e._tn.type === "path" || e._tn.type === "marker") && st.run && !st.aim) { openResults(); return true; }
    if (!st.via.length && st.aim && (nearScreen(position, st.aim.end) || nearScreen(position, st.aim))) return true;
    var g = groundAt(position);
    if (!g) return false;
    hideCard();
    clearAim();
    st.lastClick = { t: now, x: position.x, y: position.y };
    st.aim = { lon: g.lon, lat: g.lat };
    st.hudClosed = false;
    drawAim();
    renderHud();
    return true;
  }
  // Drag the end handle to set heading and length, with the touchdown fixed.
  // Drag the start handle to move the touchdown, with the end point fixed.
  // Time on the ground is length / forward speed, clamped to the slider's range.
  // A drag on either handle must not pan or rotate the globe.
  function bindDrag() {
    var v = viewer(), C = root.Cesium;
    if (!v || !C || st.dragHandler) return;
    var h = new C.ScreenSpaceEventHandler(v.scene.canvas);
    var near = function (pos, p) {
      if (!p || !pos) return false;
      var w = C.SceneTransforms.worldToWindowCoordinates(v.scene, cart(p));
      var pad = isPhone() ? 48 : 30;
      return w && Math.abs(w.x - pos.x) < pad && Math.abs(w.y - pos.y) < pad;
    };
    var screenDist = function (pos, p) {
      if (!p || !pos) return 1e9;
      var w = C.SceneTransforms.worldToWindowCoordinates(v.scene, cart(p));
      return w ? Math.hypot(w.x - pos.x, w.y - pos.y) : 1e9;
    };
    var whichHandle = function (pos) {
      if (!st.aim || st.via.length) return null;
      var nEnd = near(pos, st.aim.end), nStart = near(pos, st.aim);
      if (nEnd && nStart) return screenDist(pos, st.aim.end) <= screenDist(pos, st.aim) ? "end" : "start";
      if (nEnd) return "end";
      if (nStart) return "start";
      return null;
    };
    var setLengthHeading = function (from, to) {
      var km = distKm(from, to);
      if (km < 0.02) return false;
      var hdg = Math.round(bearing(from, to));
      if (hdg >= 360) hdg -= 360;
      st.heading = hdg;
      var maxKm = lengthKm({ minutes: MAX_MINUTES, mph: st.mph });
      var minKm = lengthKm({ minutes: MIN_MINUTES, mph: st.mph });
      var used = clamp(km, minKm, maxKm);
      st.minutes = clamp(Math.round(minutesFromKm(used, st.mph)), MIN_MINUTES, MAX_MINUTES);
      return used;
    };
    var applyDrag = function (g) {
      if (st.drag.from === "start") {
        var end = st.drag.end || st.aim.end;
        if (!end) return;
        var km = distKm(g, end);
        if (km < 0.02) return;
        st.drag.moved = true;
        var maxKm = lengthKm({ minutes: MAX_MINUTES, mph: st.mph });
        var minKm = lengthKm({ minutes: MIN_MINUTES, mph: st.mph });
        var used = clamp(km, minKm, maxKm);
        var start = g;
        // If the drag exceeds the slider range, keep the start on the line
        // from the fixed end through the pointer, at the clamped distance.
        if (km > maxKm || km < minKm) start = dest(end.lon, end.lat, bearing(end, g), used);
        st.aim.lon = start.lon;
        st.aim.lat = start.lat;
        setLengthHeading(start, end);
        drawAim();
        renderHud();
        return;
      }
      var used = setLengthHeading(st.aim, g);
      if (used === false) return;
      st.drag.moved = true;
      drawAim();
      renderHud();
    };
    var down = function (ev) {
      if (!st.on || !st.aim || st.via.length) return;
      var from = whichHandle(ev.position);
      if (!from) return;
      var end = st.aim.end ? { lon: st.aim.end.lon, lat: st.aim.end.lat } : null;
      st.drag = { from: from, moved: false, end: end };
      v.scene.screenSpaceCameraController.enableInputs = false;
      if (v.scene.canvas) v.scene.canvas.style.cursor = "grabbing";
    };
    var move = function (ev) {
      var pos = ev.endPosition || ev.position;
      if (st.drag && st.aim) {
        var g = groundAt(pos);
        if (g) applyDrag(g);
        return;
      }
      if (v.scene.canvas) v.scene.canvas.style.cursor = (st.on && whichHandle(pos)) ? "grab" : "";
    };
    var up = function () {
      if (!st.drag) return;
      if (st.drag.moved) st.justDragged = performance.now();
      st.drag = null;
      v.scene.screenSpaceCameraController.enableInputs = true;
      if (v.scene.canvas) v.scene.canvas.style.cursor = "";
    };
    h.setInputAction(down, C.ScreenSpaceEventType.LEFT_DOWN);
    h.setInputAction(move, C.ScreenSpaceEventType.MOUSE_MOVE);
    h.setInputAction(up, C.ScreenSpaceEventType.LEFT_UP);
    st.dragHandler = h;
  }

  // ------------------------------------------------------------------ HUD
  function mount() {
    if ($("tn-hud")) return;
    var anchor = $("hz-hud") || $("effects-hud");
    var host = anchor ? anchor.parentNode : document.body;
    var hud = document.createElement("div");
    hud.id = "tn-hud";
    hud.className = "effects-hud hz-hud tn-hud";
    hud.hidden = true;
    hud.setAttribute("role", "dialog");
    hud.setAttribute("aria-labelledby", "tn-title");
    var efBtns = [0, 1, 2, 3, 4, 5].map(function (k) { return '<button type="button" class="hz-tab tn-ef" data-tn-ef="' + k + '" aria-pressed="false">EF' + k + "</button>"; }).join("");
    hud.innerHTML =
      '<div class="effects-hud-head"><h2 id="tn-title">' + svg("nuke-mark") + " Tornado Simulator</h2>" +
      '<button type="button" id="tn-close" class="pin-card-close" aria-label="Close">×</button></div>' +
      '<p class="effects-lede" id="tn-lede"></p>' +
      '<div class="tn-body" id="tn-body">' +
      '  <p class="tn-label">Strength (Enhanced Fujita scale)</p>' +
      '  <div class="hz-tabs tn-efs" id="tn-efs" role="group" aria-label="EF rating">' + efBtns + "</div>" +
      '  <p class="tn-ef-info" id="tn-ef-info"></p>' +
      '  <label class="tn-range"><span>Path width <strong id="tn-wid-v"></strong></span><input type="range" id="tn-wid" min="25" max="300" step="5" value="100" aria-label="Path width, percent of typical for this rating"></label>' +
      '  <label class="tn-range"><span>Time on the ground <strong id="tn-min-v"></strong></span><input type="range" id="tn-min" min="1" max="180" step="1" value="20" aria-label="Time on the ground in minutes"></label>' +
      '  <label class="tn-range"><span>Forward speed <strong id="tn-mph-v"></strong></span><input type="range" id="tn-mph" min="5" max="70" step="1" value="30" aria-label="Forward speed in miles per hour"></label>' +
      '  <label class="tn-range"><span>Heading <strong id="tn-hdg-v"></strong></span><input type="range" id="tn-hdg" min="0" max="355" step="5" value="60" aria-label="Heading in degrees from north"></label>' +
      '  <p class="tn-path" id="tn-path"></p>' +
      '  <div class="tn-toggles">' +
      '    <div class="hz-seq tn-seg" role="group" aria-label="Time of day"><button type="button" class="hz-seg" data-tn-night="0">Day</button><button type="button" class="hz-seg" data-tn-night="1">Night</button></div>' +
      '    <div class="hz-seq tn-seg" role="group" aria-label="Warning"><button type="button" class="hz-seg" data-tn-warn="1">Warning</button><button type="button" class="hz-seg" data-tn-warn="0">No warning</button></div>' +
      "  </div>" +
      '  <div class="tn-checks"><label class="hz-check"><input type="checkbox" id="tn-wobble" checked> <span>Natural wobble</span></label>' +
      '  <label class="hz-check"><input type="checkbox" id="tn-clouds" checked> <span>Storm clouds</span></label></div>' +
      '  <div class="sim-run"><p class="hz-place" id="tn-place"></p>' +
      '  <div class="tn-pathbar" id="tn-pathbar" role="group" aria-label="Draw the path">' +
      '    <button type="button" class="hz-play" id="tn-finish" disabled>Finish path</button>' +
      '    <button type="button" class="hz-play" id="tn-undo" disabled>Undo point</button>' +
      '    <button type="button" class="hz-play" id="tn-clearpath" disabled>Clear</button></div>' +
      '  <button type="button" class="effects-go sim-go" id="tn-go" disabled>Run simulation</button></div>' +
      '  <div class="sim-tl tn-tl" id="tn-tl">' +
      '    <div class="sim-tl-controls">' +
      '      <button type="button" class="hz-play sim-tl-play" id="tn-play" aria-pressed="false">Play</button>' +
      '      <button type="button" class="hz-play sim-tl-reset" id="tn-reset">Reset</button>' +
      '      <span class="sim-tl-speed" role="group" aria-label="Playback speed">' +
      [1, 2, 4].map(function (s) { return '<button type="button" class="hz-chip sim-tl-x" data-tn-speed="' + s + '" aria-pressed="' + (s === 1) + '">' + s + "x</button>"; }).join("") +
      "      </span></div>" +
      '    <input type="range" class="sim-tl-slider" id="tn-scrub" min="0" max="1000" step="1" value="0" aria-label="Position along the path">' +
      '    <p class="sim-tl-readout" id="tn-readout" aria-live="polite"></p>' +
      '    <button type="button" class="hz-linkbtn tn-sound" id="tn-sound" aria-pressed="true">Sound: on</button>' +
      "  </div>" +
      '  <div class="hz-counter tn-counter" id="tn-counter" aria-live="polite"></div>' +
      '  <div class="hz-actions"><button type="button" class="effects-go hz-btn" id="tn-results" disabled>Full results</button>' +
      '  <button type="button" class="effects-go hz-btn" id="tn-clear" disabled>Clear map</button></div>' +
      "</div>" +
      '<p class="hz-disc" id="tn-disc"></p>';
    if (anchor && anchor.nextSibling) host.insertBefore(hud, anchor.nextSibling);
    else host.appendChild(hud);

    var card = document.createElement("div");
    card.id = "tn-card";
    card.className = "hz-card tn-card";
    card.hidden = true;
    card.setAttribute("data-map-popup", "");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-labelledby", "tn-card-title");
    card.innerHTML =
      '<div class="hz-card-head"><h2><span class="hz-swatch" id="tn-card-swatch"></span><span id="tn-card-title"></span></h2>' +
      '<button type="button" id="tn-card-close" class="pin-card-close" aria-label="Close">×</button></div>' +
      '<div class="hz-card-body" id="tn-card-body"></div>';
    host.insertBefore(card, hud.nextSibling);

    var reopenHost = $("effects-reopen") || host;
    var reopen = document.createElement("button");
    reopen.type = "button";
    reopen.id = "open-tn-hud";
    reopen.className = "hz-reopen";
    reopen.hidden = true;
    reopen.setAttribute("aria-label", "Open Tornado Simulator");
    reopen.innerHTML = svg("nuke-mark");
    reopenHost.appendChild(reopen);

    var lab = document.createElement("div");
    lab.id = "tn-map-label";
    lab.className = "tn-map-label";
    lab.hidden = true;
    lab.setAttribute("aria-hidden", "true");
    host.appendChild(lab);
    $("tn-close").addEventListener("click", function () { st.hudClosed = true; renderHud(); });
    reopen.addEventListener("click", function () { st.hudClosed = false; hideCard(); renderHud(); });
    $("tn-card-close").addEventListener("click", hideCard);
    $("tn-efs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-tn-ef]");
      if (!b) return;
      st.ef = Number(b.getAttribute("data-tn-ef"));
      st.widthPct = 100;
      if (st.aim) drawAim();
      renderHud();
    });
    var range = function (id, key) {
      $(id).addEventListener("input", function (e) { st[key] = Number(e.target.value); if (st.aim) drawAim(); renderHud(); });
    };
    range("tn-wid", "widthPct");
    range("tn-min", "minutes");
    range("tn-mph", "mph");
    range("tn-hdg", "heading");
    hud.addEventListener("click", function (e) {
      var n = e.target.closest("[data-tn-night]");
      if (n) { st.night = n.getAttribute("data-tn-night") === "1"; if (st.run) st.run.night = st.night; renderHud(); return; }
      var w = e.target.closest("[data-tn-warn]");
      if (w) { st.warned = w.getAttribute("data-tn-warn") === "1"; if (st.run) st.run.warned = st.warned; renderHud(); return; }
      var sp = e.target.closest("[data-tn-speed]");
      if (sp) { st.speed = Number(sp.getAttribute("data-tn-speed")) || 1; renderHud(); if (st.playing) audioUpdate("speed"); return; }
      if (e.target.closest("#tn-sound")) { setSound(!st.sound); return; }
      if (e.target.closest("[data-tn-retry]")) { retryPop(); return; }
      if (e.target.closest("[data-tn-method]")) { openMethod(); }
    });
    $("tn-wobble").addEventListener("change", function (e) { st.wobble = e.target.checked; if (st.aim) drawAim(); });
    $("tn-clouds").addEventListener("change", function (e) { st.clouds = e.target.checked; drawClouds(); });
    $("tn-go").addEventListener("click", function () { runAtAim(); });
    try { if (root.localStorage.getItem("gsa_tn_sound") === "0") setSound(false); } catch (e) {}
    $("tn-finish").addEventListener("click", finishPath);
    $("tn-undo").addEventListener("click", undoPoint);
    $("tn-clearpath").addEventListener("click", function () { clearAim(); hideCard(); renderHud(); requestRender(); });
    $("tn-play").addEventListener("click", function () { if (st.playing) pause(); else play(); });
    $("tn-reset").addEventListener("click", function () { st.playing = false; audioStop(); seek(0); });
    var scrub = $("tn-scrub");
    scrub.addEventListener("pointerdown", function () { if (st.playing) pause(); });
    scrub.addEventListener("input", function () { if (st.playing) { st.playing = false; audioUpdate("pause"); } seek(Number(scrub.value) / 1000); });
    $("tn-results").addEventListener("click", openResults);
    $("tn-clear").addEventListener("click", function () { clearRun(); clearAim(); hideCard(); renderHud(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && $("tn-card") && !$("tn-card").hidden) hideCard(); });
  }

  function disclaimer() {
    return (st.data && st.data.disclaimer) || "Illustrative estimate for public-safety education, not a prediction. Real tornadoes vary widely.";
  }
  // Compact figures anchored on the map just below the moving tornado.
  var LAB = { w: 0, h: 0, html: "", occ: null };
  function updateLabelText() {
    var el = $("tn-map-label"), run = st.run;
    if (!el) return;
    if (!run || !st.on) { el.hidden = true; return; }
    var c = counts(run, st.t);
    if (!c) { el.hidden = true; return; }
    var html;
    if (run.popStatus === "error") html = '<div class="tn-ml-row"><b>Population data unavailable</b></div>';
    else if (run.popStatus === "loading" && !(c.people > 0)) html = '<div class="tn-ml-row"><b>Estimating…</b></div>';
    else html = '<div class="tn-ml-row"><span><em>Deaths</em><b>' + esc(rangeStr(run, c, c.dLo, c.dHi)) + "</b></span>" +
      "<span><em>Injuries</em><b>" + esc(rangeStr(run, c, c.iLo, c.iHi)) + "</b></span></div>" +
      '<div class="tn-ml-row"><span><em>Damage</em><b>' + esc(c.usdHi > 0 ? usdShort(c.usdLo, c.usdHi) : "$0") + "</b></span></div>";
    if (html !== LAB.html) { LAB.html = html; el.innerHTML = html; LAB.w = 0; }
  }
  function updateLabelPos() {
    var el = $("tn-map-label"), run = st.run, v = viewer(), C = root.Cesium, card = $("tn-card");
    if (!el) return;
    if (!run || !st.on || !v || !C || (card && !card.hidden) || FX.zoomHide || (FX.px > 0 && FX.px < 20)) { if (!el.hidden) el.hidden = true; return; }
    var p = pointAt(run, st.t), pos = cart(p);
    var w = C.SceneTransforms.worldToWindowCoordinates(v.scene, pos);
    if (!LAB.occ) LAB.occ = new C.EllipsoidalOccluder(C.Ellipsoid.WGS84, v.camera.positionWC);
    LAB.occ.cameraPosition = v.camera.positionWC;
    if (!w || !LAB.occ.isPointVisible(pos)) { if (!el.hidden) el.hidden = true; return; }
    if (el.hidden) { el.hidden = false; LAB.w = 0; }
    if (!LAB.w) { LAB.w = el.offsetWidth; LAB.h = el.offsetHeight; }
    var cr = v.canvas.getBoundingClientRect(), hr = el.offsetParent ? el.offsetParent.getBoundingClientRect() : { left: 0, top: 0, width: cr.width };
    var px = FX.px || 0;
    // Just under the sprite's bottom edge (the dust skirt), so the funnel stays clear.
    var below = px * ((FX.H - FX.footY) / FX.H) + 8;
    var x = cr.left - hr.left + w.x - LAB.w / 2, y = cr.top - hr.top + w.y + below;
    var maxX = (el.offsetParent ? el.offsetParent.clientWidth : cr.width) - LAB.w - 4;
    x = clamp(x, 4, Math.max(4, maxX));
    el.style.transform = "translate(" + Math.round(x) + "px," + Math.round(y) + "px)";
  }
  function renderLive() {
    // Only the parts that change while playing.
    var run = st.run;
    if (!run || !$("tn-hud")) return;
    var scrub = $("tn-scrub");
    if (scrub && document.activeElement !== scrub) scrub.value = String(Math.round(st.t * 1000));
    var mins = st.t * run.minutes;
    $("tn-readout").textContent = "Minute " + Math.round(mins) + " of " + Math.round(run.minutes) + " · " +
      (st.t * run.km / MI_KM).toFixed(1) + " of " + (run.km / MI_KM).toFixed(1) + " mi" + (st.t >= 1 ? " · Done" : "");
    $("tn-counter").innerHTML = counterHtml(run, st.t);
    updateLabelText();
    var play = $("tn-play");
    play.textContent = st.playing ? "Pause" : "Play";
    play.setAttribute("aria-pressed", st.playing ? "true" : "false");
  }
  function counterHtml(run, f) {
    var c = counts(run, f);
    if (!c) return "";
    var note = f >= 1 || run.popStatus !== "ok" ? chanceText(c) : "";
    return '<div class="hz-counter-row">' +
      "<span><em>People in path</em><strong>" + esc(peopleStr(run, c)) + "</strong></span>" +
      "<span><em>Deaths</em><strong>" + esc(rangeStr(run, c, c.dLo, c.dHi)) + "</strong></span>" +
      "<span><em>Injuries</em><strong>" + esc(rangeStr(run, c, c.iLo, c.iHi)) + "</strong></span></div>" +
      '<div class="hz-counter-row">' +
      "<span><em>Homes destroyed</em><strong>" + esc(oneStr(run, c, c.destroyed)) + "</strong></span>" +
      "<span><em>Homes damaged</em><strong>" + esc(oneStr(run, c, c.damaged)) + "</strong></span>" +
      "<span><em>Damage</em><strong>" + esc(usdStr(run, c)) + "</strong></span></div>" +
      '<p class="hz-counter-label">' + esc(popNote(run)) + "</p>" +
      (run.popStatus === "error" ? '<button type="button" class="hz-linkbtn" data-tn-retry>Try the population lookup again</button> ' : "") +
      (note && run.popStatus !== "error" ? '<p class="hz-counter-label tn-chance">' + esc(note) + "</p>" : "") +
      '<button type="button" class="hz-linkbtn" data-tn-method>How this estimate works</button>';
  }
  function popNote(run) {
    if (run.popStatus === "loading") return "Looking up people along the path…";
    if (run.popStatus === "error") return "Population data unavailable right now, so people, deaths and losses can't be estimated.";
    if (run.popStatus === "partial") return "Some parts of the path did not load and use the average of the rest. " + (run.night ? "Night" : "Day") + ", " + (run.warned ? "warning issued" : "no warning") + ".";
    return "Counts so far along the path. " + (run.night ? "Night" : "Day") + ", " + (run.warned ? "warning issued" : "no warning") + ". Illustrative, not a prediction.";
  }
  function render() {
    var nodes = document.querySelectorAll('[data-sim-toggle="tornado"], [data-welcome-hz="tornado"]');
    for (var j = 0; j < nodes.length; j += 1) {
      nodes[j].classList.toggle("on", st.on);
      nodes[j].setAttribute("aria-pressed", st.on ? "true" : "false");
    }
    var counts = document.querySelectorAll('[data-sim-count="tornado"]');
    for (var k = 0; k < counts.length; k += 1) counts[k].textContent = st.on ? (st.error ? "ERR" : st.data ? "EF0–5" : "…") : "—";
    if (typeof root.gsSyncLayerGroups === "function") { try { root.gsSyncLayerGroups(); } catch (e) {} }
    if (root.GsaWelcome && root.GsaWelcome.syncCategoryIcons) { try { root.GsaWelcome.syncCategoryIcons(); } catch (e) {} }
    renderHud();
  }
  function renderHud() {
    var hud = $("tn-hud");
    if (!hud) return;
    var reopen = $("open-tn-hud");
    if (!st.on) { hud.hidden = true; if (reopen) reopen.hidden = true; return; }
    hud.hidden = st.hudClosed;
    if (reopen) reopen.hidden = !st.hudClosed;
    hud.classList.toggle("has-origin", Boolean(st.run));
    hud.classList.toggle("has-aim", Boolean(st.aim));
    $("tn-disc").textContent = disclaimer();
    if (st.error || !st.data) {
      $("tn-lede").hidden = false;
      $("tn-lede").textContent = st.error || "Loading…";
      $("tn-body").hidden = true;
      return;
    }
    $("tn-body").hidden = false;
    $("tn-lede").hidden = Boolean(st.run) || Boolean(st.aim);
    $("tn-lede").textContent = st.data.lede;
    var r = efRow(st.ef);
    Array.prototype.forEach.call(hud.querySelectorAll("[data-tn-ef]"), function (b) {
      var on = Number(b.getAttribute("data-tn-ef")) === st.ef;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $("tn-ef-info").innerHTML = "<strong>EF" + st.ef + " · " + esc(r.wind) + "</strong> · typical path width " + esc(widthText(r.width_m)) + "<br><span>" + esc(r.damage) + "</span>";
    $("tn-wid").value = String(st.widthPct);
    $("tn-wid-v").textContent = widthText(widthM(st.ef)) + (st.widthPct === 100 ? " · typical" : " · " + st.widthPct + "% of typical");
    var drawn = Boolean(st.aim && st.via.length);
    var drawnKm = drawn && st.aim.km ? st.aim.km : 0;
    var minsShown = drawn ? clamp(drawnKm / (st.mph * MI_KM) * 60, 0.5, 600) : st.minutes;
    $("tn-min").value = String(clamp(Math.round(minsShown), MIN_MINUTES, MAX_MINUTES));
    $("tn-min").disabled = drawn;
    $("tn-hdg").disabled = drawn;
    $("tn-min").setAttribute("aria-readonly", drawn ? "true" : "false");
    $("tn-mph").value = String(st.mph);
    $("tn-hdg").value = String(st.heading);
    $("tn-min-v").textContent = drawn ? minutesText(Math.max(1, Math.round(minsShown))) + " · set by path length ÷ speed" : minutesText(st.minutes);
    $("tn-mph-v").textContent = st.mph + " mph (" + Math.round(st.mph * MI_KM) + " km/h)";
    $("tn-hdg-v").textContent = st.heading + "° toward " + compass(st.heading);
    var L = drawn && drawnKm ? drawnKm : lengthKm({ minutes: st.minutes, mph: st.mph });
    var area = L * widthM(st.ef) / 1000;
    $("tn-path").textContent = "Path: " + (L / MI_KM).toFixed(1) + " mi (" + L.toFixed(1) + " km) long × " + widthText(widthM(st.ef)) + " wide · " +
      area.toFixed(area < 10 ? 2 : 1) + " km² (" + (area / 2.58999).toFixed(area < 10 ? 2 : 1) + " sq mi)";
    Array.prototype.forEach.call(hud.querySelectorAll("[data-tn-night]"), function (b) {
      var on = (b.getAttribute("data-tn-night") === "1") === st.night;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    Array.prototype.forEach.call(hud.querySelectorAll("[data-tn-warn]"), function (b) {
      var on = (b.getAttribute("data-tn-warn") === "1") === st.warned;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    Array.prototype.forEach.call(hud.querySelectorAll("[data-tn-speed]"), function (b) {
      var on = Number(b.getAttribute("data-tn-speed")) === st.speed;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    $("tn-wobble").checked = st.wobble;
    $("tn-clouds").checked = st.clouds;
    var verb = isPhone() ? "Tap" : "Click";
    var vl = verb.toLowerCase();
    $("tn-place").textContent = st.aim
      ? (st.via.length
          ? (st.pathDone
              ? "Path set: touchdown, " + (st.via.length - 1) + " bend point" + (st.via.length === 2 ? "" : "s") + " and lift-off, " + (drawnKm / MI_KM).toFixed(1) + " mi long. Press Run simulation, or Undo point to keep drawing."
              : "Touchdown plus " + st.via.length + " point" + (st.via.length === 1 ? "" : "s") + " so far, " + (drawnKm / MI_KM).toFixed(1) + " mi. " + verb + " to add bend points. Double-" + vl + " or press Finish path to set lift-off.")
          : "Touchdown: " + placeText(st.aim.lon, st.aim.lat) + ". Drag the start handle to move the touchdown (the end stays put), or drag the end handle to set the path length and heading. Time on the ground follows that length. The slider also lengthens or shortens the path from the touchdown. " + verb + " again to draw a bending path (bend points, then double-" + vl + " to lift off).")
      : st.run
        ? "Touchdown: " + placeText(st.run.lon, st.run.lat) + ". " + verb + " the path for full results, or " + vl + " somewhere else to start a new path."
        : verb + " the globe to set where the tornado touches down.";
    $("tn-finish").disabled = !(st.aim && st.via.length && !st.pathDone);
    $("tn-undo").disabled = !st.aim;
    $("tn-clearpath").disabled = !st.aim;
    $("tn-go").disabled = !st.aim;
    $("tn-go").textContent = st.run && st.aim ? "Run simulation here" : "Run simulation";
    $("tn-tl").classList.toggle("is-off", !st.run);
    $("tn-play").disabled = !st.run;
    $("tn-reset").disabled = !st.run;
    $("tn-scrub").disabled = !st.run;
    $("tn-results").disabled = !st.run;
    $("tn-clear").disabled = !st.run && !st.aim;
    if (st.run) {
      renderLive();
    } else {
      updateLabelText();
      $("tn-readout").textContent = "Run the simulation to watch the tornado move.";
      $("tn-counter").innerHTML = "";
      $("tn-scrub").value = "0";
      $("tn-play").textContent = "Play";
    }
  }
  function widthText(m) {
    var yd = m / 0.9144;
    return (m >= 1000 ? (m / 1000).toFixed(1) + " km" : Math.round(m / 10) * 10 + " m") + " (" + Math.round(yd / 10) * 10 + " yd)";
  }

  // ------------------------------------------------------------------ cards
  function showCard(title, color, html) {
    var card = $("tn-card");
    if (!card) return;
    // Mobile cards are full screen: close the panel and the layer picker first.
    st.hudClosed = true;
    renderHud();
    if (root.GsaWelcome && root.GsaWelcome.close) { try { root.GsaWelcome.close(); } catch (e) {} }
    $("tn-card-title").textContent = title;
    $("tn-card-swatch").style.background = color || "#94a3b8";
    $("tn-card-body").innerHTML = html + '<p class="hz-disc">' + esc(disclaimer()) + "</p>";
    $("tn-card-body").scrollTop = 0;
    card.hidden = false;
  }
  function hideCard() { var c = $("tn-card"); if (c) c.hidden = true; }
  function row(k, v) { return "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>"; }
  function sourcesHtml() {
    var src = (st.data && st.data.sources) || [];
    return "<h3>Sources</h3><ul>" + src.map(function (s) { return "<li>" + esc(s.title) + " · " + esc(s.publisher) + "</li>"; }).join("") + "</ul>";
  }
  function openResults() {
    var run = st.run;
    if (!run) return;
    var r = efRow(run.ef);
    var c = counts(run, 1);
    var areaKm2 = run.km * run.widthM / 1000;
    var wait = run.popStatus === "loading";
    var html = '<p class="hz-card-kicker">Full path · ' + esc(placeText(run.lon, run.lat)) + "</p>" +
      '<dl class="hz-facts">' +
      row("Rating", "EF" + run.ef + " · " + r.wind) +
      row("Time on ground", minutesText(run.minutes) + " at " + run.mph + " mph") +
      row("Heading", run.heading + "° toward " + compass(run.heading)) +
      row("Path length", (run.km / MI_KM).toFixed(1) + " mi (" + run.km.toFixed(1) + " km)") +
      row("Path width", widthText(run.widthM)) +
      row("Path area", areaKm2.toFixed(2) + " km² (" + (areaKm2 / 2.58999).toFixed(2) + " sq mi)") +
      row("People in path", peopleStr(run, c)) +
      row("Estimated deaths", rangeStr(run, c, c.dLo, c.dHi)) +
      (run.popStatus !== "error" && !wait && c.dHi < 1 ? row("Chance of any death", chanceRange(c)) : "") +
      row("Estimated injuries", rangeStr(run, c, c.iLo, c.iHi)) +
      row("Homes in path", oneStr(run, c, c.homes)) +
      row("Homes destroyed", oneStr(run, c, c.destroyed)) +
      row("Homes damaged", oneStr(run, c, c.damaged) + (run.popStatus === "error" || wait ? "" : " (including destroyed)")) +
      row("Estimated damage", usdStr(run, c) + (run.popStatus === "error" || wait ? "" : " (" + st.data.dollars_year + " US dollars)")) +
      row("Time of day", run.night ? "Night" : "Day") +
      row("Warning", run.warned ? "Warning issued" : "No warning") +
      "</dl>" +
      (run.popStatus === "error" ? '<p><strong>Population data unavailable.</strong> The lookup did not answer, so people, deaths, injuries and damage can\'t be estimated yet. <button type="button" class="hz-linkbtn" data-tn-retry-card>Try again</button></p>' : wait ? "<p>Estimating from population data…</p>" : "") +
      "<h3>What EF" + run.ef + " damage looks like</h3><p>" + esc(r.damage) + "</p>" +
      "<h3>Stay safe</h3><ul>" + (st.data.safety || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" +
      '<p><button type="button" class="hz-linkbtn" data-tn-method-card>How this estimate works</button></p>' +
      sourcesHtml();
    showCard("EF" + run.ef + " tornado · results", efColor(run.ef), html);
    var b = $("tn-card-body").querySelector("[data-tn-method-card]");
    if (b) b.addEventListener("click", openMethod);
    var rb = $("tn-card-body").querySelector("[data-tn-retry-card]");
    if (rb) rb.addEventListener("click", function () { retryPop(); });
  }
  function retryPop() {
    var run = st.run;
    if (!run) return;
    run.popStatus = "loading";
    renderHud();
    lookupPeople(run).then(function () {
      if (st.run !== run) return;
      renderHud();
      var card = $("tn-card");
      if (card && !card.hidden && $("tn-card-title").textContent.indexOf("results") > -1) openResults();
    });
  }
  function openMethod() {
    var d = st.data;
    if (!d) return;
    var rowsHtml = "<table class=\"tn-table\"><thead><tr><th>EF</th><th>Tornadoes</th><th>Deaths per 100,000 in path</th><th>Injuries per 100,000</th><th>Damage per person</th></tr></thead><tbody>" +
      d.ef.map(function (r, k) {
        return "<tr><td>EF" + k + "</td><td>" + fmtInt(r.n) + "</td><td>" + (r.deaths_per_person.lo * 1e5).toFixed(1) + "–" + (r.deaths_per_person.hi * 1e5).toFixed(1) +
          "</td><td>" + (r.injuries_per_person.lo * 1e5).toFixed(0) + "–" + (r.injuries_per_person.hi * 1e5).toFixed(0) +
          "</td><td>" + esc(usd(r.loss_per_person_usd.lo)) + "–" + esc(usd(r.loss_per_person_usd.hi)) + "</td></tr>";
      }).join("") + "</tbody></table>";
    var html = (d.method || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
      "<h3>Rates from the NOAA tornado record</h3>" + rowsHtml +
      "<h3>Checked against real tornadoes</h3><ul>" + (d.checks || []).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" +
      sourcesHtml();
    showCard("How the tornado estimate works", "#94a3b8", html);
  }

  // ------------------------------------------------------------------ activation
  function setActive(on) {
    mount();
    on = Boolean(on);
    if (on === st.on) { if (on) { st.hudClosed = false; renderHud(); } return; }
    if (on) {
      // One simulator at a time: the others also listen for globe taps.
      if (root.GsaHazardSim && root.GsaHazardSim.clearOwn) { try { root.GsaHazardSim.clearOwn(); } catch (e) {} }
      if (root.GsaMap && root.GsaMap.isOn && root.GsaMap.isOn("effects")) { try { root.GsaMap.setLayer("effects", false); } catch (e) {} }
      st.on = true;
      st.hudClosed = false;
      bindDrag();
      render();
      loadData().then(function () { render(); }, function () { render(); });
    } else {
      st.on = false;
      clearAim();
      clearRun();
      hideCard();
      if (st.drag) { st.drag = null; var v = viewer(); if (v) v.scene.screenSpaceCameraController.enableInputs = true; }
      render();
    }
  }
  function hideHud() { if (st.on) { st.hudClosed = true; renderHud(); } }
  function init(o) { ctx = o || ctx; mount(); render(); }
  function bindRail() {
    var rail = document.querySelector(".rail .live-overlays");
    if (!rail || rail.dataset.tnBound) return;
    rail.dataset.tnBound = "1";
    // hazard-sim.js routes [data-sim-toggle="tornado"] here (see its bindRail).
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); bindRail(); });
  else { mount(); bindRail(); }

  root.GsaTornadoSim = {
    init: init,
    setActive: setActive,
    isOn: function () { return st.on; },
    clearAll: function () { if (st.on) setActive(false); },
    hideHud: hideHud,
    ownsPick: ownsPick,
    handleClick: handleClick,
    // Helpers for tests (no side effects beyond the simulator).
    setAim: function (lon, lat) { clearAim(); st.aim = { lon: lon, lat: lat }; drawAim(); renderHud(); },
    addPoint: function (lon, lat) { return addPoint({ lon: lon, lat: lat }); },
    finish: finishPath,
    undo: undoPoint,
    set: function (o) { Object.keys(o || {}).forEach(function (k) { if (k in st) st[k] = o[k]; }); if (st.aim) drawAim(); renderHud(); },
    run: runAtAim,
    seek: seek,
    play: play,
    pause: pause,
    model: { buildTrack: buildTrack, counts: counts, rates: rates, stripRing: stripRing, lengthKm: lengthKm },
    screenXY: function (lon, lat) {
      var v = viewer();
      if (!v) return null;
      var w = root.Cesium.SceneTransforms.worldToWindowCoordinates(v.scene, root.Cesium.Cartesian3.fromDegrees(lon, lat));
      return w ? { x: w.x, y: w.y } : null;
    },
    cameraHeight: function (h) {
      var v = viewer(), C = root.Cesium;
      if (!v || !C) return 0;
      if (h > 0) {
        var p = st.run ? pointAt(st.run, st.t) : st.aim || { lon: -94.59, lat: 37.05 };
        try { v.camera.setView({ destination: C.Cartesian3.fromDegrees(p.lon, p.lat, h) }); } catch (e) {}
      }
      try { return C.Cartographic.fromCartesian(v.camera.position).height; } catch (e) { return 0; }
    },
    audio: function () {
      var f = function (a) { return a ? { t: Math.round(a.currentTime * 10) / 10, paused: a.paused, vol: Math.round(a.volume * 100) / 100, rate: a.playbackRate, dur: Math.round((a.duration || 0) * 10) / 10, err: a.error ? a.error.code : 0, rs: a.readyState } : null; };
      return { sound: st.sound, active: AU.active, blocked: AU.blocked, damage: f(AU.dmg) };
    },
    state: function () {
      var run = st.run;
      var c = run ? counts(run, st.t) : null;
      var full = run ? counts(run, 1) : null;
      return { on: st.on, ef: st.ef, widthPct: st.widthPct, minutes: st.minutes, mph: st.mph, heading: st.heading, night: st.night, warned: st.warned, clouds: st.cloudEnts.length,
        aim: st.aim ? { lon: st.aim.lon, lat: st.aim.lat, end: st.aim.end } : null, via: st.via.length, pathDone: st.pathDone, aimKm: st.aim ? st.aim.km : null, t: st.t, playing: st.playing, speed: st.speed,
        run: run ? { km: run.km, widthM: run.widthM, popStatus: run.popStatus, chunks: run.chunks ? run.chunks.length : 0, now: c, full: full } : null,
        drawn: st.runEnts.length, data: Boolean(st.data), error: st.error,
        pathOn: st.drawChunks ? st.drawChunks.filter(function (c) { return c.shown; }).length : 0,
        funnel: (function () { var fade = st.run && FX.bbs.length ? liftFade() : -1; return fade < 0 ? "none" : fade <= 0 ? "gone" : FX.zoomHide ? "hidden" : fade < 0.999 ? "fading" : "on"; })(),
        liftFade: st.run ? liftFade() : 1,
        funnelPx: FX.px || 0, funnelM: FX.worldH || 0, realPx: FX.realPx || 0, camH: Math.round(FX.camH || 0), zoomHide: Boolean(FX.zoomHide), mpp: FX.mpp || 0 };
    }
  };
})(window);
