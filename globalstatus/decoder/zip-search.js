/* SPDX-License-Identifier: GPL-3.0-or-later */
/* GS-235: ZIP / Location Frequency Search panel for /decoder/ (sdr-mesh.app).
 * Uses the same /layers-data/sdr-freqs/ dataset and lookup logic as SDR Workbench's SEARCH tab. */
(function () {
  "use strict";
  var FREQ_BASE = "/layers-data/sdr-freqs/";
  var FREQ_V = "zf2";
  var SB_KEY = "gsrScanBankV1";
  var PENDING_KEY = "gsaDecoderPendingMemoriesV1";
  var PICKS_KEY = "gsaDecoderZipPicksV1"; // GS-236: per-row picked channels (Scan Queue)
  var FREQ_SVC_CAT = { 1: "multi", 2: "police", 3: "fire", 4: "ems", 6: "multi", 7: "police", 8: "fire", 9: "ems", 14: "works", 22: "multi", 23: "police", 24: "fire", 25: "ems" };
  var CAT_LABEL = { police: "Police", fire: "Fire", ems: "EMS", multi: "Public safety", works: "Public works", air: "Aviation", rail: "Rail", ham: "Ham", marine: "Marine", wx: "Weather", trunk: "Trunked", other: "Other" };
  var CA_FSA_PROV = { A: "NL", B: "NS", C: "PE", E: "NB", G: "QC", H: "QC", J: "QC", K: "ON", L: "ON", M: "ON", N: "ON", P: "ON", R: "MB", S: "SK", T: "AB", V: "BC", X: "NT", Y: "YT" };
  var PILLS = [["all", "ALL"], ["trunk", "TRUNKED (P25/DMR/NXDN)"], ["ps", "PUBLIC SAFETY"], ["air", "AVIATION"], ["rail", "RAIL"], ["ham", "HAM / MARINE"]];
  var PAGE = 150;

  var S = {
    idx: null, files: new Map(), cc: "US", reg: "", loc: "", locs: [],
    mode: "", zip: "", radius: 25, pill: "all", q: "", sort: "dist",
    status: "", busy: false, place: null, label: "", all: null, rows: [], shown: PAGE, tgOpen: new Set(),
    open: false, min: false, full: false
  };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(m) { return Number(m).toFixed(4).replace(/0$/, ""); }
  function num(n) { return Number(n || 0).toLocaleString("en-US"); }
  function freqCat(svc, text, mhz) {
    var t = String(text || "").toLowerCase();
    var f = Number(mhz) || 0;
    if ((f >= 162.4 && f <= 162.55) || /\b(noaa|nws|weather|wx)\b/.test(t)) return "wx";
    if ((f >= 156 && f <= 162.05) || /\b(marine|coast guard|uscg|vhf marine|ship|port ops|vessel)\b/.test(t)) return "marine";
    if ((f >= 108 && f <= 137) || /\b(airport|unicom|ctaf|atis|awos|asos|rcag|fss|twr|apch|dep|gnd|lcl\/p|cd\/p|aviation|aircraft|approach|airfield|helipad|heliport|aero|flight following|air to ground|air-to-ground|tower|clearance|ctr|radar)\b/.test(t)) return "air";
    if (/\b(railroad|railway|rail|bnsf|amtrak|csx|metrolinx|cn rail|cp rail|via rail)\b|union pacific|norfolk southern/.test(t)) return "rail";
    if (/\b(ham|amateur|ares|races)\b/.test(t)) return "ham";
    if (FREQ_SVC_CAT[svc]) return FREQ_SVC_CAT[svc];
    if (/\b(police|sheriff|rcmp|opp|patrol|law enforcement|constabulary|gendarmerie)\b/.test(t)) return "police";
    if (/\b(fire|fd|vfd|rescue)\b/.test(t)) return "fire";
    if (/\b(ems|ambulance|paramedic|medical|hospital|medevac)\b/.test(t)) return "ems";
    if (/\b(hydro|utility|public works|transit|highway|roads|municipal|city of|town of|county of|water|electric|power)\b/.test(t)) return "works";
    return "other";
  }
  function miles(a, b, c, d) {
    var R = 3958.8, p1 = a * Math.PI / 180, p2 = c * Math.PI / 180;
    var dp = p2 - p1, dl = (d - b) * Math.PI / 180;
    var h = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function freqFile(name) {
    if (!S.files.has(name)) {
      S.files.set(name, fetch(FREQ_BASE + name + "?v=" + FREQ_V, { cache: "force-cache" }).then(function (r) { if (!r.ok) throw new Error(name + " " + r.status); return r.json(); }, function (e) { throw e; }).catch(function (e) { S.files.delete(name); throw e; }));
    }
    return S.files.get(name);
  }
  function tone(t) { if (!t) return ""; if (/^NAC /.test(t)) return t; if (/^D/.test(t)) return "DPL " + t.slice(1); return "PL " + t; }
  function countryObj(cc) { return S.idx ? (S.idx.countries.find(function (c) { return c[0] === cc; }) || null) : null; }
  function regionObj(cc, reg) { var co = countryObj(cc); return co ? (co[3].find(function (r) { return r[0] === reg; }) || null) : null; }

  function collectUsRadius(data, lat, lon, radius, out, nat) {
    (data.c || []).forEach(function (g) {
      var d = nat ? 0 : miles(lat, lon, g[0], g[1]);
      var range = Number(g[2]) || 0;
      if (!nat && d > radius && d > range) return;
      var gname = g[3] || "", sys = g[4] || "", cty = g[5] || "";
      (g[6] || []).forEach(function (f) {
        var desc = f[4] || "";
        var trunkIn = f[1] === "AUTO";
        var mode = trunkIn ? "NFM" : f[1];
        var label = trunkIn ? "TRUNK" : f[1];
        if (!trunkIn && /p25/i.test(desc + " " + gname)) label = "P25";
        else if (/\bdmr\b/i.test(desc)) label = label + " · DMR";
        else if (/nxdn/i.test(desc)) label = label + " · NXDN";
        var cat = trunkIn ? "trunk" : freqCat(f[3], desc + " " + gname, f[0]);
        out.push({ mhz: f[0], mode: mode, label: label, tone: tone(f[2]), agency: gname || sys, sys: sys && sys !== gname ? sys : "", cty: cty, loc: cty ? cty + " County" : gname, desc: desc || (trunkIn ? "Trunked system channel" : ""), dist: d, cat: cat, trunk: trunkIn, nat: Boolean(nat), tune: mode === "AM" ? "AM" : "NFM" });
      });
    });
    (data.t || []).forEach(function (s) {
      var d = nat ? 0 : miles(lat, lon, s[0], s[1]);
      var range = Number(s[2]) || 0;
      if (!nat && d > radius && d > range) return;
      var tgs = (data.g && data.g[String(s[6])]) || [];
      var cats = new Set();
      tgs.forEach(function (tg) { cats.add(freqCat(tg[2], tg[1], 0)); });
      (s[7] || []).forEach(function (m) {
        out.push({ mhz: m, mode: "NFM", label: s[5] || "TRUNK", tone: "", agency: s[4] || "", sys: "", cty: "", loc: s[3] || "", desc: "Trunked site: " + (s[3] || ""), dist: d, cat: "trunk", trunk: true, nat: Boolean(nat), tune: "NFM", tgs: tgs, cats: cats, sysId: s[6] });
      });
    });
    (data.a || []).forEach(function (a) {
      var hasCoord = a[0] != null && a[1] != null;
      var d = null;
      if (nat) d = 0;
      else if (hasCoord) { d = miles(lat, lon, a[0], a[1]); if (d > radius) return; }
      else return;
      var city = a[2] || "", cty = a[3] || "";
      (a[4] || []).forEach(function (f) {
        var mode = f[1] || "AM";
        var desc = f[2] || "";
        out.push({ mhz: f[0], mode: mode, label: mode, tone: "", agency: city, sys: "", cty: cty, loc: city, desc: desc, dist: d, cat: freqCat(0, desc, f[0]), trunk: false, nat: Boolean(nat), tune: mode === "AM" ? "AM" : "NFM" });
      });
    });
  }
  function collectUsBrowse(data, locFilter, out, nat) {
    var cLat = null, cLon = null, isCityOnly = false, targetName = locFilter || "";
    if (locFilter && locFilter.indexOf("city:") === 0) { isCityOnly = true; targetName = locFilter.slice(5); }
    else if (locFilter) {
      var cent = (data.cty || []).find(function (x) { return x[0] === locFilter; });
      if (cent && cent[1] != null && cent[2] != null) { cLat = cent[1]; cLon = cent[2]; }
    }
    var maxR = 25;
    if (!isCityOnly) (data.c || []).forEach(function (g) {
      var gname = g[3] || "", sys = g[4] || "", cty = g[5] || "";
      var d = null;
      if (locFilter && !nat) {
        if (cty === targetName) d = (cLat != null && g[0] != null) ? miles(cLat, cLon, g[0], g[1]) : 0;
        else if (!cty && cLat != null && g[0] != null) { var dd = miles(cLat, cLon, g[0], g[1]); if (dd > maxR && dd > (Number(g[2]) || 0)) return; d = dd; }
        else return;
      }
      (g[6] || []).forEach(function (f) {
        var desc = f[4] || "";
        var trunkIn = f[1] === "AUTO";
        var mode = trunkIn ? "NFM" : f[1];
        var label = trunkIn ? "TRUNK" : f[1];
        if (!trunkIn && /p25/i.test(desc + " " + gname)) label = "P25";
        else if (/\bdmr\b/i.test(desc)) label = label + " · DMR";
        else if (/nxdn/i.test(desc)) label = label + " · NXDN";
        out.push({ mhz: f[0], mode: mode, label: label, tone: tone(f[2]), agency: gname || sys, sys: sys && sys !== gname ? sys : "", cty: cty, loc: cty ? cty + " County" : gname, desc: desc || (trunkIn ? "Trunked system channel" : ""), dist: nat ? 0 : d, cat: trunkIn ? "trunk" : freqCat(f[3], desc + " " + gname, f[0]), trunk: trunkIn, nat: Boolean(nat), tune: mode === "AM" ? "AM" : "NFM" });
      });
    });
    if (!isCityOnly) (data.t || []).forEach(function (s) {
      var d = null;
      if (locFilter && !nat) {
        if (cLat == null || s[0] == null) return;
        var dd = miles(cLat, cLon, s[0], s[1]);
        if (dd > maxR && dd > (Number(s[2]) || 0)) return;
        d = dd;
      }
      var tgs = (data.g && data.g[String(s[6])]) || [];
      var cats = new Set();
      tgs.forEach(function (tg) { cats.add(freqCat(tg[2], tg[1], 0)); });
      (s[7] || []).forEach(function (m) {
        out.push({ mhz: m, mode: "NFM", label: s[5] || "TRUNK", tone: "", agency: s[4] || "", sys: "", cty: "", loc: s[3] || "", desc: "Trunked site: " + (s[3] || ""), dist: nat ? 0 : d, cat: "trunk", trunk: true, nat: Boolean(nat), tune: "NFM", tgs: tgs, cats: cats, sysId: s[6] });
      });
    });
    (data.a || []).forEach(function (a) {
      var city = a[2] || "", cty = a[3] || "";
      var d = null;
      if (locFilter && !nat) {
        if (isCityOnly) { if (city !== targetName) return; }
        else if (cty === targetName) d = (cLat != null && a[0] != null) ? miles(cLat, cLon, a[0], a[1]) : 0;
        else if (cLat != null && a[0] != null) { var dd = miles(cLat, cLon, a[0], a[1]); if (dd > maxR) return; d = dd; }
        else return;
      }
      (a[4] || []).forEach(function (f) {
        var mode = f[1] || "AM";
        var desc = f[2] || "";
        out.push({ mhz: f[0], mode: mode, label: mode, tone: "", agency: city, sys: "", cty: cty, loc: city, desc: desc, dist: nat ? 0 : d, cat: freqCat(0, desc, f[0]), trunk: false, nat: Boolean(nat), tune: mode === "AM" ? "AM" : "NFM" });
      });
    });
  }
  function collectCanada(data, locFilter, postalFilter, out, nat) {
    var stbl = data.s || [];
    var pf = postalFilter ? postalFilter.toUpperCase().replace(/\s+/g, "") : "";
    (data.l || []).forEach(function (entry) {
      var locName = entry[0] || "";
      var pcs = entry[1] || [];
      if (locFilter && locName !== locFilter) return;
      if (pf && !pcs.some(function (p) { var np = p.toUpperCase().replace(/\s+/g, ""); return pf.length >= 6 ? np === pf : np.indexOf(pf) === 0; })) return;
      (entry[2] || []).forEach(function (f) {
        var mode = f[1] === 1 ? "AM" : "NFM";
        var desc = typeof f[2] === "number" ? (stbl[f[2]] || "") : (f[2] || "");
        out.push({ mhz: f[0], mode: mode, label: mode, tone: "", agency: locName, sys: "", cty: "", loc: locName, desc: desc, dist: null, cat: freqCat(0, desc, f[0]), trunk: false, nat: Boolean(nat), tune: mode === "AM" ? "AM" : "NFM" });
      });
    });
  }
  function collectWorld(bundle, cc, regKey, locFilter, out) {
    var cObj = bundle && bundle.c && bundle.c[cc];
    if (!cObj) return;
    var regNames = regKey === "__ALL__" ? Object.keys(cObj) : [regKey];
    regNames.forEach(function (rn) {
      (cObj[rn] || []).forEach(function (entry) {
        var locName = entry[0] || rn;
        if (locFilter && locName !== locFilter) return;
        (entry[1] || []).forEach(function (f) {
          var mode = f[1] === 1 ? "AM" : "NFM";
          var desc = f[2] || "";
          out.push({ mhz: f[0], mode: mode, label: mode, tone: "", agency: locName, sys: regKey === "__ALL__" && rn !== locName ? rn : "", cty: "", loc: locName, desc: desc, dist: null, cat: freqCat(0, desc, f[0]), trunk: false, nat: false, tune: mode === "AM" ? "AM" : "NFM" });
        });
      });
    });
  }

  function loadIndex() {
    if (S.idx) return Promise.resolve(S.idx);
    return freqFile("index.json").then(function (d) { S.idx = d; render(); return d; }, function () { S.status = S.status || "Could not load the country list. You can still enter a US ZIP code."; render(); return null; });
  }

  function browseLoad(keepLoc) {
    var co = countryObj(S.cc);
    if (!co) return Promise.resolve();
    if (!S.reg) {
      S.locs = []; S.loc = ""; S.all = null; S.rows = []; S.place = null;
      S.status = "Choose a " + (S.cc === "US" ? "state" : S.cc === "CA" ? "province" : "region") + ", or enter a ZIP / postal code / place name.";
      render(); return Promise.resolve();
    }
    S.mode = "browse"; S.place = null; S.busy = true; S.shown = PAGE; S.tgOpen.clear();
    var ro = S.reg === "__ALL__" ? null : regionObj(S.cc, S.reg);
    var regLabel = ro ? ro[1] : ("All of " + co[1]);
    S.status = "Loading frequencies for " + regLabel + "…";
    render();
    var out = [], locOpts = [];
    var job;
    if (S.cc === "US") {
      job = Promise.all([freqFile(ro[2] + ".json"), S.reg !== "US" ? freqFile("US.json").catch(function () { return null; }) : null]).then(function (p) {
        var data = p[0], nat = p[1];
        (data.cty || []).forEach(function (c) { locOpts.push({ val: c[0], label: c[0] + " County" }); });
        var ungeo = {};
        (data.a || []).forEach(function (a) { if (!a[3] && a[2]) ungeo[a[2]] = 1; });
        Object.keys(ungeo).sort().forEach(function (city) { locOpts.push({ val: "city:" + city, label: city + " (Aviation)" }); });
        if (!keepLoc || !locOpts.some(function (x) { return x.val === S.loc; })) S.loc = "";
        S.locs = locOpts;
        collectUsBrowse(data, S.loc, out, S.reg === "US");
        if (nat) collectUsBrowse(nat, "", out, true);
        var locLabel = S.loc ? (S.loc.indexOf("city:") === 0 ? S.loc.slice(5) : S.loc + " County") : "";
        S.label = (locLabel ? locLabel + ", " : "") + regLabel + ", US";
      });
    } else if (S.cc === "CA") {
      job = Promise.all([freqFile(ro[2] + ".json"), S.reg !== "NAT" ? freqFile("CA_NAT.json").catch(function () { return null; }) : null]).then(function (p) {
        var data = p[0], nat = p[1];
        (data.l || []).forEach(function (e) { locOpts.push({ val: e[0], label: e[0] + " (" + num((e[2] || []).length) + ")" }); });
        if (!keepLoc || !locOpts.some(function (x) { return x.val === S.loc; })) S.loc = "";
        S.locs = locOpts;
        collectCanada(data, S.loc, "", out, S.reg === "NAT");
        if (nat && !S.loc) collectCanada(nat, "", "", out, true);
        S.label = (S.loc ? S.loc + ", " : "") + regLabel + ", Canada";
      });
    } else {
      var fkey = ro ? ro[2] : co[3][0][2];
      job = freqFile(fkey + ".json").then(function (bundle) {
        var cObj = (bundle && bundle.c && bundle.c[S.cc]) || {};
        var regNames = S.reg === "__ALL__" ? Object.keys(cObj) : [S.reg];
        var locMap = new Map();
        regNames.forEach(function (rn) { (cObj[rn] || []).forEach(function (e) { locMap.set(e[0], (locMap.get(e[0]) || 0) + (e[1] || []).length); }); });
        Array.from(locMap.keys()).sort(function (a, b) { return a.localeCompare(b); }).forEach(function (n) { locOpts.push({ val: n, label: n + " (" + locMap.get(n) + ")" }); });
        if (!keepLoc || !locOpts.some(function (x) { return x.val === S.loc; })) S.loc = "";
        S.locs = locOpts;
        collectWorld(bundle, S.cc, S.reg, S.loc, out);
        S.label = (S.loc ? S.loc + ", " : "") + (S.reg === "__ALL__" ? co[1] : regLabel + ", " + co[1]);
      });
    }
    return job.then(function () { S.all = out; S.busy = false; apply(); }, function () { S.busy = false; S.status = "Could not load frequencies for " + regLabel + ". Check your connection and try again."; }).then(render);
  }

  // Worldwide place-name search: country name, "City, Country", or a city / region name.
  function findPlace(q) {
    if (!S.idx) return null;
    var parts = q.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var cs = S.idx.countries;
    function countryByName(n) { n = n.toLowerCase(); return cs.find(function (c) { return String(c[1]).toLowerCase() === n || String(c[0]).toLowerCase() === n; }) || null; }
    if (parts.length >= 2) {
      var co = countryByName(parts[parts.length - 1]);
      if (co) return { kind: "loc", co: co, name: parts[0] };
    }
    var c1 = countryByName(q);
    if (c1) return { kind: "country", co: c1 };
    var ql = q.toLowerCase();
    for (var i = 0; i < cs.length; i++) {
      var regs = cs[i][3] || [];
      for (var j = 0; j < regs.length; j++) {
        if (String(regs[j][1]).toLowerCase() === ql || (cs[i][0] === "US" && String(regs[j][0]).toLowerCase() === ql)) return { kind: "region", co: cs[i], reg: regs[j][0] };
      }
    }
    return { kind: "loc", co: null, name: q };
  }
  function searchPlaceName(q) {
    return loadIndex().then(function () {
      var hit = findPlace(q);
      if (!hit) { S.status = "Country list unavailable. Enter a 5-digit US ZIP code."; render(); return; }
      if (hit.kind === "country") {
        S.cc = hit.co[0]; S.loc = "";
        var regs = hit.co[3] || [];
        S.reg = (S.cc === "US" || S.cc === "CA") ? (regs.length ? regs[0][0] : "") : (regs.length === 1 ? regs[0][0] : "__ALL__");
        if (S.cc === "US" || S.cc === "CA") { S.status = hit.co[1] + ": choose a " + (S.cc === "US" ? "state" : "province") + " below, or type a city with the country (e.g. Toronto, Canada)."; S.all = null; S.rows = []; render(); return; }
        return browseLoad(false);
      }
      if (hit.kind === "region") { S.cc = hit.co[0]; S.reg = hit.reg; S.loc = ""; return browseLoad(false); }
      // city / location name: scan candidate countries' files
      S.busy = true; S.status = "Searching for “" + q + "”…"; render();
      var name = hit.name, nl = name.toLowerCase();
      var cands = hit.co ? [hit.co] : S.idx.countries.slice();
      var found = [];
      var chain = Promise.resolve();
      cands.forEach(function (co) {
        chain = chain.then(function () {
          if (found.length && !hit.co) return;
          var regs = co[3] || [];
          var files = [];
          regs.forEach(function (r) { if (files.indexOf(r[2]) < 0) files.push(r[2]); });
          return Promise.all(files.map(function (f) { return freqFile(f + ".json").catch(function () { return null; }); })).then(function (datas) {
            datas.forEach(function (d, fi) {
              if (!d) return;
              if (co[0] === "US") {
                (d.cty || []).forEach(function (c) { if (String(c[0]).toLowerCase() === nl) found.push({ co: co, file: files[fi], loc: c[0] }); });
                (d.a || []).forEach(function (a) { if (a[2] && String(a[2]).toLowerCase() === nl) found.push({ co: co, file: files[fi], loc: a[3] ? a[3] : "city:" + a[2] }); });
                // ZIP city names
              } else if (co[0] === "CA") {
                (d.l || []).forEach(function (e) { if (String(e[0]).toLowerCase() === nl) found.push({ co: co, file: files[fi], loc: e[0] }); });
              } else if (d.c && d.c[co[0]]) {
                Object.keys(d.c[co[0]]).forEach(function (rn) { (d.c[co[0]][rn] || []).forEach(function (e) { if (String(e[0]).toLowerCase() === nl) found.push({ co: co, file: files[fi], reg: rn, loc: e[0] }); }); });
              }
            });
          });
        });
      });
      // US city names from the ZIP table (e.g. "Jonesboro")
      // "City, ST" (e.g. Jonesboro, AR) narrows US city names; several ZIPs can share a city name.
      var stWant = "";
      var rawParts = String(q).split(",").map(function (x) { return x.trim(); }).filter(Boolean);
      if (!hit.co && rawParts.length >= 2 && /^[A-Za-z]{2}$/.test(rawParts[rawParts.length - 1])) { stWant = rawParts[rawParts.length - 1].toUpperCase(); name = rawParts[0]; nl = name.toLowerCase(); }
      var zipCities = [];
      if (!hit.co || hit.co[0] === "US") {
        chain = chain.then(function () {
          return Promise.all("0123456789".split("").map(function (n) { return freqFile("zip" + n + ".json").catch(function () { return null; }); })).then(function (parts) {
            parts.forEach(function (p) { if (!p) return; Object.keys(p.zips || {}).forEach(function (z) { var v = p.zips[z]; if (String(v[3]).toLowerCase() === nl && (!stWant || v[0] === stWant)) zipCities.push(z); }); });
            zipCities.sort();
          });
        });
      }
      return chain.then(function () {
        S.busy = false;
        if (zipCities.length && (!hit.co || hit.co[0] === "US")) {
          return lookup(zipCities[0], true).then(function () {
            if (zipCities.length > 1) {
              var others = zipCities.slice(1, 8).join(", ") + (zipCities.length > 8 ? ", …" : "");
              S.status += " · " + zipCities.length + " US ZIPs named “" + name + "”; others: " + others;
              render();
            }
          });
        }
        if (found.length) {
          var f = found[0];
          S.cc = f.co[0];
          var reg = (f.co[3] || []).find(function (r) { return r[2] === f.file && (!f.reg || r[0] === f.reg); }) || (f.co[3] || [])[0];
          S.reg = f.reg || (reg ? reg[0] : "");
          return browseLoad(false).then(function () { S.loc = f.loc; return browseLoad(true); });
        }
        S.status = "No place named “" + q + "” found. Try a US ZIP (72401), a Canadian postal code, a country, or “City, Country”.";
        render();
      }, function () { S.busy = false; S.status = "Could not search place names. Check your connection."; render(); });
    });
  }

  function lookup(raw, fromCity) {
    var q = String(raw || "").trim();
    if (!q) { S.status = "Enter a US ZIP (e.g. 72401), a Canadian postal code, or a city / country."; render(); return Promise.resolve(); }
    var qu = q.toUpperCase();
    if (/^\d{5}$/.test(qu)) {
      S.mode = "zip"; S.zip = qu; S.busy = true; S.status = "Loading frequencies for " + qu + "…"; S.shown = PAGE; S.tgOpen.clear();
      render();
      return freqFile("zip" + qu[0] + ".json").then(function (zt) {
        var place = zt.zips && zt.zips[qu];
        if (!place) { S.status = "ZIP " + qu + " was not found."; S.rows = []; S.place = null; S.all = null; S.busy = false; render(); return; }
        var states = [place[0]];
        var nb = place[5] || "";
        for (var i = 0; i + 1 < nb.length; i += 2) states.push(nb.slice(i, i + 2));
        return Promise.all(states.map(function (s) { return freqFile(s + ".json").catch(function () { return null; }); }).concat([freqFile("US.json").catch(function () { return null; })])).then(function (loaded) {
          var nat = loaded.pop();
          var out = [];
          loaded.forEach(function (d) { if (d) collectUsRadius(d, place[1], place[2], S.radius, out, false); });
          if (nat) collectUsRadius(nat, place[1], place[2], S.radius, out, true);
          S.cc = "US"; S.reg = place[0];
          var locOpts = [];
          if (loaded[0]) (loaded[0].cty || []).forEach(function (c) { locOpts.push({ val: c[0], label: c[0] + " County" }); });
          S.locs = locOpts; S.loc = "";
          S.place = place; S.all = out; S.busy = false; S.cityNote = fromCity ? q : "";
          apply(); render();
        });
      }, function () { S.busy = false; S.status = "Could not load the frequency data. Check your connection and try again."; render(); });
    }
    var ca = qu.match(/^([A-CEGHJ-NPR-TVXY]\d[A-CEGHJ-NPR-TV-Z])(?:\s*(\d[A-CEGHJ-NPR-TV-Z]\d))?$/);
    if (ca && (/\d[A-Z]\d$/.test(qu.replace(/\s+/g, "")) || qu.length === 3)) {
      var fsa = ca[1], full = ca[2] ? fsa + " " + ca[2] : fsa;
      var prov = CA_FSA_PROV[fsa[0]];
      if (prov) {
        S.mode = "postal"; S.zip = full; S.busy = true; S.status = "Loading Canadian frequencies for " + full + "…"; S.shown = PAGE; S.tgOpen.clear();
        render();
        var provs = prov === "NT" ? ["NT", "NU"] : [prov];
        return Promise.all(provs.map(function (p) { return freqFile("CA_" + p + ".json").catch(function () { return null; }); })).then(function (loaded) {
          var out = [], matched = full;
          loaded.forEach(function (d) { if (d) collectCanada(d, "", full, out, false); });
          if (!out.length && ca[2]) { loaded.forEach(function (d) { if (d) collectCanada(d, "", fsa, out, false); }); if (out.length) matched = fsa + " area"; }
          S.cc = "CA"; S.reg = prov; S.loc = "";
          var main = loaded.find(Boolean);
          S.locs = main ? (main.l || []).map(function (e) { return { val: e[0], label: e[0] }; }) : [];
          S.place = null; S.label = matched + ", Canada"; S.all = out; S.busy = false; apply(); render();
        }, function () { S.busy = false; S.status = "Could not load Canadian frequency data."; render(); });
      }
    }
    return searchPlaceName(q);
  }

  function pillMatch(r) {
    var p = S.pill;
    if (p === "all") return true;
    if (p === "trunk") return !!r.trunk;
    var cats = r.trunk && r.cats ? r.cats : null;
    function has(c) { return cats ? cats.has(c) : r.cat === c; }
    if (p === "ps") return ["police", "fire", "ems", "multi"].some(has) || (r.trunk && !cats);
    if (p === "ham") return has("ham") || has("marine");
    return has(p);
  }
  function apply() {
    if (!S.all) { S.rows = []; return; }
    var q = S.q.trim().toLowerCase();
    var rows = S.all.filter(function (r) {
      if (!pillMatch(r)) return false;
      if (q && !(String(r.mhz).indexOf(q) >= 0 || (r.agency + " " + r.desc + " " + r.sys + " " + r.cty + " " + (r.loc || "")).toLowerCase().indexOf(q) >= 0)) return false;
      return true;
    });
    var distOf = function (r) { return r.dist == null ? 1e9 : r.dist; };
    rows.sort(function (a, b) { return (a.nat - b.nat) || (distOf(a) - distOf(b)) || String(a.loc || "").localeCompare(String(b.loc || "")) || (a.mhz - b.mhz); });
    var seen = new Set();
    rows = rows.filter(function (r) { var k = r.mhz + "|" + r.desc + "|" + r.agency; if (seen.has(k)) return false; seen.add(k); return true; });
    if (S.sort === "freq") rows.sort(function (a, b) { return (a.nat - b.nat) || (a.mhz - b.mhz); });
    S.rows = rows;
    var n = num(rows.length) + " frequenc" + (rows.length === 1 ? "y" : "ies");
    if (S.mode === "zip" && S.place) { var p = S.place; S.status = n + " for " + S.zip + " · " + p[3] + ", " + p[0] + (p[4] ? " (" + p[4] + " County)" : "") + " · within " + S.radius + " mi"; }
    else S.status = n + " for " + (S.label || "selection");
  }

  // ------------------------------------------------------------------ actions
  function copyText(text, btn, doneLabel) {
    var ok = function () { if (btn) { var old = btn.textContent; btn.textContent = doneLabel || "COPIED"; setTimeout(function () { btn.textContent = old; }, 1300); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { fallback(text, ok); });
    else fallback(text, ok);
  }
  function fallback(text, ok) {
    try { var ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); ok(); } catch (e) {}
  }
  function rowDesc(r) { return [r.desc, r.agency && r.desc !== r.agency ? r.agency : "", r.sys].filter(Boolean).join(" · "); }
  function listText() { return S.rows.map(function (r) { return fmt(r.mhz) + " " + (r.label || r.mode || "") + " " + rowDesc(r); }).join("\n"); }
  function csvQ(s) { s = String(s == null ? "" : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function onairMode(r) {
    var m = String(r.tune || r.mode || "NFM").toUpperCase();
    if (m === "AM") return "am";
    if (m === "WFM" || m === "FM") return "wfm";
    if (m === "USB") return "usb";
    if (m === "LSB") return "lsb";
    return "nfm";
  }
  function groupName() {
    if (S.mode === "zip" && S.place) return "ZIP " + S.zip + " " + S.place[3];
    return S.label || "SDR Mesh search";
  }
  function memoriesJson(rows) {
    var now = Math.floor(Date.now() / 1000), g = groupName();
    return { format: "onair-memories", version: 1, memories: rows.map(function (r) {
      return { name: (rowDesc(r) || fmt(r.mhz) + " MHz").slice(0, 80), freqHz: Math.round(Number(r.mhz) * 1e6), mode: onairMode(r), group: g, tags: r.trunk ? "trunked" : String(r.cat || ""), notes: [r.label, r.tone].filter(Boolean).join(" "), created: now, scan: !r.trunk };
    }) };
  }
  function onairCsv(rows) {
    var head = "name, frequency_mhz, mode, sub_id, family, std, sample_rate_hz, bandwidth_hz, radio, lna, vga, amp, gain_db, group, tags, notes, colour, last_used, created, favourite, scan, dwell_s, options";
    var g = groupName();
    return head + "\n" + rows.map(function (r) {
      return [csvQ(rowDesc(r) || fmt(r.mhz)), Number(r.mhz).toFixed(4), onairMode(r), "", "", "", "", "", "", "", "", "", "", csvQ(g), r.trunk ? "trunked" : (r.cat || ""), csvQ([r.label, r.tone].filter(Boolean).join(" ")), "", "", "", "", r.trunk ? "" : "1", ""].join(", ");
    }).join("\n") + "\n";
  }
  function plainCsv(rows) {
    return "frequency_mhz,mode,description,agency,tone,category,location,distance_mi\n" + rows.map(function (r) {
      return [Number(r.mhz).toFixed(4), csvQ(r.label || r.mode), csvQ(r.desc), csvQ(r.agency), csvQ(r.tone), csvQ(r.trunk ? "trunked" : r.cat), csvQ(r.loc), r.dist == null ? "" : r.dist.toFixed(1)].join(",");
    }).join("\n") + "\n";
  }
  function download(name, text, type) {
    try {
      var blob = new Blob([text], { type: type || "text/plain" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    } catch (e) { note("Could not start the download."); }
  }
  function slug() { return (S.mode === "zip" ? S.zip : (S.label || "search")).replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "search"; }

  // Shared SDR Workbench Scan Bank (same origin localStorage gsrScanBankV1)
  function sbRead() {
    try { var d = JSON.parse(localStorage.getItem(SB_KEY) || "null"); return d && Array.isArray(d.items) ? d : { v: 1, dwell: 1, items: [] }; } catch (e) { return { v: 1, dwell: 1, items: [] }; }
  }
  function saveToScanBank(rows) {
    var d = sbRead();
    var keyOf = function (c) { return Number(c.mhz).toFixed(4) + "|" + String(c.mode || "").toUpperCase(); };
    var seen = new Set(d.items.map(keyOf));
    var added = 0, dup = 0;
    rows.forEach(function (r) {
      var mode = String(r.label || r.mode || r.tune || "NFM");
      var c = { mhz: Number(r.mhz), mode: mode, tune: ["WFM", "NFM", "AM", "USB", "LSB"].indexOf(r.tune) >= 0 ? r.tune : "NFM", label: mode, desc: String(r.desc || ""), agency: String(r.agency || ""), tone: String(r.tone || ""), category: String(r.trunk ? "trunk" : (r.cat || "")) };
      var k = keyOf(c);
      if (!Number.isFinite(c.mhz) || c.mhz <= 0 || seen.has(k)) { dup++; return; }
      seen.add(k); d.items.push(c); added++;
    });
    try { localStorage.setItem(SB_KEY, JSON.stringify({ v: 1, dwell: d.dwell || 1, items: d.items })); } catch (e) { note("Browser storage is blocked, so Scan Bank could not be saved."); return; }
    note("Saved " + added + (rows === PICKS ? " selected" : "") + " to SDR Workbench Scan Bank" + (dup ? " (" + dup + " already there)" : "") + " · Scan Bank now has " + d.items.length + " channels. Open SDR Workbench → SCAN BANK on the map tab to scan them.");
  }

  // OnAir memories: /onair/data/memories.json in the IDBFS store. OnAir keeps its memory bank in memory once
  // loaded and saves it on every change and on exit, so the merge happens on the NEXT page load, before OnAir
  // starts (see applyPendingMemories below).
  function queueOnAir(rows, replace, what) {
    if (!rows.length) return;
    var pend = memoriesJson(rows);
    try {
      var prev = replace ? null : JSON.parse(localStorage.getItem(PENDING_KEY) || "null");
      if (prev && Array.isArray(prev.memories)) {
        var have = new Set(prev.memories.map(function (m) { return m.freqHz + "|" + m.mode; }));
        pend.memories.forEach(function (m) { var k = m.freqHz + "|" + m.mode; if (!have.has(k)) { have.add(k); prev.memories.push(m); } });
        pend = prev;
      }
      localStorage.setItem(PENDING_KEY, JSON.stringify(pend));
    } catch (e) { note("Browser storage is blocked, so the list could not be queued for OnAir. Use EXPORT ONAIR JSON instead."); return; }
    var n = pend.memories.length;
    noteEl().innerHTML = "<b>" + n + " " + (what ? what + " " : "") + "frequenc" + (n === 1 ? "y" : "ies") + " queued for OnAir Memory.</b> Reload this page to add them to OnAir's Memory (Receive → Memory). " +
      '<button type="button" class="dz-btn dz-primary" data-dz-reload>RELOAD NOW</button> <button type="button" class="dz-btn" data-dz-cancelq>CANCEL</button>';
  }

  // ------------------------------------------------------------------ GS-236: per-row picks (Scan Queue)
  function pickKey(r) { return Number(r.mhz).toFixed(4) + "|" + String(r.desc || "") + "|" + String(r.agency || ""); }
  var PICKS = [];
  var PICKSET = new Set();
  function picksLoad() {
    try { var d = JSON.parse(localStorage.getItem(PICKS_KEY) || "null"); PICKS = d && Array.isArray(d.items) ? d.items.filter(function (x) { return x && Number(x.mhz) > 0; }) : []; } catch (e) { PICKS = []; }
    PICKSET = new Set(PICKS.map(pickKey));
  }
  function picksSave() { try { localStorage.setItem(PICKS_KEY, JSON.stringify({ v: 1, items: PICKS })); } catch (e) { note("Browser storage is blocked, so the Scan Queue could not be saved."); } }
  function addBtnHtml(r, i) {
    var on = PICKSET.has(pickKey(r));
    return '<button type="button" class="dz-btn dz-xs dz-add' + (on ? " added" : "") + '" data-dz-add="' + i + '" aria-pressed="' + on + '" title="' + (on ? "Remove from Scan Queue" : "Add to Scan Queue") + '">' + (on ? "\u2713 ADDED" : "+ ADD") + "</button>";
  }
  function syncRowButtons() {
    if (!panel) return;
    var bs = panel.querySelectorAll("[data-dz-add]");
    for (var j = 0; j < bs.length; j++) {
      var r = S.rows[Number(bs[j].getAttribute("data-dz-add"))];
      if (!r) continue;
      var on = PICKSET.has(pickKey(r));
      bs[j].classList.toggle("added", on);
      bs[j].setAttribute("aria-pressed", String(on));
      bs[j].title = on ? "Remove from Scan Queue" : "Add to Scan Queue";
      var txt = on ? "\u2713 ADDED" : "+ ADD";
      if (bs[j].textContent !== txt) bs[j].textContent = txt;
    }
  }
  function badgeOf(r) { return r.trunk ? (r.label && r.label !== "TRUNK" ? r.label : "TRUNKED") : (r.label || r.mode || ""); }
  function renderQueue() {
    if (!panel) return;
    var q = panel.querySelector("#dz-queue");
    if (!q) return;
    var n = PICKS.length;
    q.classList.toggle("empty", !n);
    q.querySelector("#dz-qtitle").textContent = "SCAN QUEUE (" + n + ")";
    q.querySelector("[data-dz-qload]").textContent = "LOAD SELECTED INTO ONAIR (" + n + ")";
    var list = q.querySelector("#dz-qlist");
    list.innerHTML = n ? PICKS.map(function (r, i) {
      var d = rowDesc(r);
      return '<div class="dz-qitem"><b class="dz-mhz">' + esc(fmt(r.mhz)) + '</b><span class="dz-badge' + (r.trunk ? " trunk" : "") + '">' + esc(badgeOf(r)) + "</span>" +
        '<span class="dz-qdesc" title="' + esc(d) + '">' + (d ? esc(d) : '<span class="dz-muted">No description</span>') + (r.from ? '<span class="dz-cat"> · ' + esc(r.from) + "</span>" : "") + "</span>" +
        '<button type="button" class="dz-qx" data-dz-qrm="' + i + '" title="Remove" aria-label="Remove from Scan Queue">&times;</button></div>';
    }).join("") : '<p class="dz-qempty">Tap <b>+ ADD</b> on any frequency to pick it for scanning.</p>';
  }
  function togglePick(i) {
    var r = S.rows[i];
    if (!r) return;
    var k = pickKey(r);
    if (PICKSET.has(k)) { PICKS = PICKS.filter(function (x) { return pickKey(x) !== k; }); PICKSET.delete(k); }
    else {
      PICKS.push({ mhz: Number(r.mhz), mode: r.mode, label: r.label, tone: r.tone, agency: r.agency, sys: r.sys, cty: r.cty, loc: r.loc, desc: r.desc, cat: r.cat, trunk: !!r.trunk, tune: r.tune, from: S.mode === "zip" && S.zip ? S.zip : (S.label || "") });
      PICKSET.add(k);
    }
    picksSave(); syncRowButtons(); renderQueue();
  }
  function removePick(i) {
    if (i < 0 || i >= PICKS.length) return;
    PICKSET.delete(pickKey(PICKS[i])); PICKS.splice(i, 1);
    picksSave(); syncRowButtons(); renderQueue();
  }
  function clearPicks() {
    PICKS = []; PICKSET = new Set();
    picksSave(); syncRowButtons(); renderQueue();
    note("Scan Queue cleared.");
  }

  // ------------------------------------------------------------------ UI
  var panel, noteBox;
  function noteEl() { return noteBox; }
  function note(t) { if (noteBox) noteBox.textContent = t || ""; }

  function build() {
    var bar = document.getElementById("usb-bar");
    if (!bar || document.getElementById("dz-open")) return;
    var btn = document.createElement("button");
    btn.type = "button"; btn.id = "dz-open"; btn.textContent = "SEARCH FREQS (ZIP)";
    btn.setAttribute("aria-controls", "dz-panel"); btn.setAttribute("aria-expanded", "false");
    var usbBtn = document.getElementById("usb-connect");
    if (usbBtn && usbBtn.nextSibling) bar.insertBefore(btn, usbBtn.nextSibling); else bar.appendChild(btn);
    bar.classList.add("dz-has-search");
    // The bar is display:none until OnAir is ready / WebUSB exists. Search does not need a radio, so show the bar.
    bar.style.display = "flex";
    if (!("usb" in navigator) || !navigator.usb) { if (usbBtn) usbBtn.style.display = "none"; }

    panel = document.createElement("section");
    panel.id = "dz-panel"; panel.hidden = true;
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "ZIP / Location Frequency Search");
    panel.innerHTML =
      '<header class="dz-head" id="dz-head"><span class="dz-title">ZIP / LOCATION FREQUENCY SEARCH</span>' +
      '<span class="dz-win">' +
      '<button type="button" class="dz-wbtn" data-dz-min title="Minimize" aria-label="Minimize">&#8211;</button>' +
      '<button type="button" class="dz-wbtn" data-dz-full title="Full screen" aria-label="Full screen">&#9723;</button>' +
      '<button type="button" class="dz-wbtn" data-dz-close title="Close" aria-label="Close">&times;</button>' +
      "</span></header>" +
      '<div class="dz-body">' +
      '<form class="dz-form" id="dz-form" autocomplete="off">' +
      '<input class="dz-input dz-q" id="dz-q" maxlength="60" placeholder="US ZIP (72401), postal code, city or country" aria-label="ZIP, postal code, city or country">' +
      '<button type="submit" class="dz-btn dz-primary">FIND</button>' +
      '<label class="dz-mini">RADIUS <select class="dz-input" id="dz-radius" aria-label="Search radius">' + [10, 25, 50, 100].map(function (n) { return '<option value="' + n + '"' + (n === 25 ? " selected" : "") + ">" + n + " mi</option>"; }).join("") + "</select></label>" +
      "</form>" +
      '<div class="dz-geo">' +
      '<select class="dz-input" id="dz-cc" aria-label="Country"><option value="US">United States</option></select>' +
      '<select class="dz-input" id="dz-reg" aria-label="State or region"><option value="">— State / Region —</option></select>' +
      '<select class="dz-input" id="dz-loc" aria-label="County or location"><option value="">— All —</option></select>' +
      "</div>" +
      '<div class="dz-opts"><input class="dz-input dz-filter" id="dz-filter" type="search" placeholder="Filter by name, agency, or MHz" aria-label="Filter results">' +
      '<select class="dz-input" id="dz-sort" aria-label="Sort"><option value="dist">NEAREST</option><option value="freq">FREQUENCY</option></select></div>' +
      '<div class="dz-pills" id="dz-pills">' + PILLS.map(function (p) { return '<button type="button" class="dz-pill' + (p[0] === "all" ? " on" : "") + '" data-dz-pill="' + p[0] + '">' + p[1] + "</button>"; }).join("") + "</div>" +
      '<div class="dz-actions" id="dz-actions">' +
      '<button type="button" class="dz-btn" data-dz-copyall>COPY ALL</button>' +
      '<button type="button" class="dz-btn" data-dz-onair title="Adds every filtered frequency to OnAir\'s Memory (Receive → Memory) on the next reload">LOAD ALL FILTERED</button>' +
      '<button type="button" class="dz-btn" data-dz-sb title="Saves to the SDR Workbench Scan Bank shared on sdr-mesh.app">SAVE TO SCAN BANK</button>' +
      '<button type="button" class="dz-btn" data-dz-csv>EXPORT CSV</button>' +
      '<button type="button" class="dz-btn" data-dz-ojson title="OnAir memories JSON: import it in OnAir with Receive → Memory → Import">EXPORT ONAIR JSON</button>' +
      '<button type="button" class="dz-btn" data-dz-ocsv title="OnAir memories CSV: import it in OnAir with Receive → Memory → Import">EXPORT ONAIR CSV</button>' +
      "</div>" +
      '<section class="dz-queue empty" id="dz-queue" aria-label="Scan Queue">' +
      '<div class="dz-qhead"><button type="button" class="dz-qtitle" id="dz-qtitle" data-dz-qtoggle aria-expanded="true" title="Show or hide the Scan Queue">SCAN QUEUE (0)</button>' +
      '<span class="dz-qacts"><button type="button" class="dz-btn dz-xs dz-primary" data-dz-qload title="Adds only the picked channels to OnAir\'s Memory on the next reload">LOAD SELECTED INTO ONAIR (0)</button>' +
      '<button type="button" class="dz-btn dz-xs" data-dz-qsb title="Saves the picked channels to the SDR Workbench Scan Bank">SAVE SELECTED TO SCAN BANK</button>' +
      '<button type="button" class="dz-btn dz-xs" data-dz-qclear title="Remove all picks">CLEAR</button></span></div>' +
      '<div class="dz-qlist" id="dz-qlist"></div></section>' +
      '<p class="dz-status" id="dz-status"></p>' +
      '<p class="dz-note" id="dz-note" role="status"></p>' +
      '<div class="dz-results" id="dz-results"></div>' +
      '<p class="dz-credit">Same data as SDR Workbench → SEARCH: Uniden MasterHPDB, FAA NASR, ISED Canada, OurAirports, GeoNames (CC BY 4.0). Trunked sites: park OnAir on a control channel to follow talkgroups. COPY copies MHz.</p>' +
      "</div>";
    document.body.appendChild(panel);
    noteBox = panel.querySelector("#dz-note");
    picksLoad(); renderQueue();

    // Keep pointer / keyboard events inside the panel from reaching OnAir's canvas handlers.
    ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "wheel", "touchstart", "touchend", "keydown", "keyup", "keypress", "contextmenu"].forEach(function (ev) {
      panel.addEventListener(ev, function (e) { e.stopPropagation(); });
      btn.addEventListener(ev, function (e) { e.stopPropagation(); });
    });
    btn.addEventListener("click", function () { if (S.open && !S.min) closePanel(); else openPanel(); });
    panel.addEventListener("click", onClick);
    panel.addEventListener("change", onChange);
    panel.querySelector("#dz-form").addEventListener("submit", function (e) { e.preventDefault(); lookup(panel.querySelector("#dz-q").value); });
    var ft = 0;
    panel.querySelector("#dz-filter").addEventListener("input", function (e) { clearTimeout(ft); var v = e.target.value; ft = setTimeout(function () { S.q = v; S.shown = PAGE; apply(); renderResults(); }, 120); });
    loadIndex();
  }

  function openPanel() {
    S.open = true; S.min = false;
    panel.hidden = false; panel.classList.remove("dz-minned");
    document.getElementById("dz-open").setAttribute("aria-expanded", "true");
    render();
    setTimeout(function () { var q = document.getElementById("dz-q"); if (q && !S.rows.length) q.focus(); }, 30);
  }
  function closePanel() {
    S.open = false; panel.hidden = true;
    document.getElementById("dz-open").setAttribute("aria-expanded", "false");
    var c = document.getElementById("canvas"); if (c) { try { c.focus({ preventScroll: true }); } catch (e) { c.focus(); } }
  }

  function onClick(e) {
    var t = e.target;
    if (t.closest("[data-dz-close]")) { closePanel(); return; }
    if (t.closest("[data-dz-min]")) { S.min = !S.min; panel.classList.toggle("dz-minned", S.min); var mb = t.closest("[data-dz-min]"); mb.title = S.min ? "Restore" : "Minimize"; mb.innerHTML = S.min ? "&#9633;" : "&#8211;"; if (S.min && S.full) { S.full = false; panel.classList.remove("dz-full"); } return; }
    if (t.closest("[data-dz-full]")) { S.full = !S.full; S.min = false; panel.classList.remove("dz-minned"); panel.classList.toggle("dz-full", S.full); return; }
    if (t.closest("[data-dz-reload]")) { location.reload(); return; }
    if (t.closest("[data-dz-cancelq]")) { try { localStorage.removeItem(PENDING_KEY); } catch (x) {} note("Cancelled. Nothing will be added to OnAir."); return; }
    var pill = t.closest("[data-dz-pill]");
    if (pill) { S.pill = pill.getAttribute("data-dz-pill"); S.shown = PAGE; apply(); render(); return; }
    var more = t.closest("[data-dz-more]");
    if (more) { S.shown += PAGE; renderResults(); return; }
    var ad = t.closest("[data-dz-add]");
    if (ad) { togglePick(Number(ad.getAttribute("data-dz-add"))); return; }
    var qrm = t.closest("[data-dz-qrm]");
    if (qrm) { removePick(Number(qrm.getAttribute("data-dz-qrm"))); return; }
    if (t.closest("[data-dz-qclear]")) { clearPicks(); return; }
    if (t.closest("[data-dz-qtoggle]")) { var qq = panel.querySelector("#dz-queue"); var col = !qq.classList.contains("collapsed"); qq.classList.toggle("collapsed", col); t.closest("[data-dz-qtoggle]").setAttribute("aria-expanded", String(!col)); return; }
    if (t.closest("[data-dz-qload]")) { if (!PICKS.length) { note("Pick some frequencies with + ADD first."); return; } queueOnAir(PICKS.slice(), true, "selected"); return; }
    if (t.closest("[data-dz-qsb]")) { if (!PICKS.length) { note("Pick some frequencies with + ADD first."); return; } saveToScanBank(PICKS); return; }
    var cp = t.closest("[data-dz-copy]");
    if (cp) { var r = S.rows[Number(cp.getAttribute("data-dz-copy"))]; if (r) copyText(fmt(r.mhz), cp); return; }
    var tg = t.closest("[data-dz-tg]");
    if (tg) { var k = tg.getAttribute("data-dz-tg"); if (S.tgOpen.has(k)) S.tgOpen.delete(k); else S.tgOpen.add(k); renderResults(); return; }
    if (!S.rows.length && (t.closest(".dz-actions"))) { note("Search a ZIP or place first."); return; }
    if (t.closest("[data-dz-copyall]")) { copyText(listText(), t.closest("[data-dz-copyall]"), "COPIED " + S.rows.length); note("Copied " + S.rows.length + " lines (MHz Mode Description)."); return; }
    if (t.closest("[data-dz-sb]")) { saveToScanBank(S.rows); return; }
    if (t.closest("[data-dz-onair]")) { queueOnAir(S.rows); return; }
    if (t.closest("[data-dz-csv]")) { download("freqs-" + slug() + ".csv", plainCsv(S.rows), "text/csv"); note("Exported " + S.rows.length + " rows to CSV."); return; }
    if (t.closest("[data-dz-ojson]")) { download("onair-memories-" + slug() + ".json", JSON.stringify(memoriesJson(S.rows), null, 1), "application/json"); note("Exported OnAir memories JSON. In OnAir: Receive → Memory → Import, then pick this file."); return; }
    if (t.closest("[data-dz-ocsv]")) { download("onair-memories-" + slug() + ".csv", onairCsv(S.rows), "text/csv"); note("Exported OnAir memories CSV. In OnAir: Receive → Memory → Import, then pick this file."); return; }
  }
  function onChange(e) {
    var t = e.target;
    if (t.id === "dz-cc") {
      S.cc = t.value; S.loc = ""; S.locs = []; S.all = null; S.rows = []; S.place = null;
      var co = countryObj(S.cc), regs = (co && co[3]) || [];
      S.reg = (S.cc === "US" || S.cc === "CA") ? "" : (regs.length === 1 ? regs[0][0] : "__ALL__");
      if (S.reg) browseLoad(false); else { S.status = "Choose a " + (S.cc === "US" ? "state" : "province") + "."; render(); }
      return;
    }
    if (t.id === "dz-reg") { S.reg = t.value; S.loc = ""; browseLoad(false); return; }
    if (t.id === "dz-loc") { S.loc = t.value; browseLoad(true); return; }
    if (t.id === "dz-radius") { S.radius = Number(t.value) || 25; if (S.mode === "zip" && S.zip) lookup(S.zip); return; }
    if (t.id === "dz-sort") { S.sort = t.value; apply(); renderResults(); return; }
  }

  function syncSelects() {
    if (!S.idx) return;
    var cc = panel.querySelector("#dz-cc"), reg = panel.querySelector("#dz-reg"), loc = panel.querySelector("#dz-loc");
    if (cc.getAttribute("data-n") !== String(S.idx.countries.length)) {
      cc.innerHTML = S.idx.countries.map(function (c) { return '<option value="' + esc(c[0]) + '">' + esc(c[1]) + "</option>"; }).join("");
      cc.setAttribute("data-n", String(S.idx.countries.length));
    }
    cc.value = S.cc;
    var co = countryObj(S.cc), regs = (co && co[3]) || [];
    var rk = S.cc + "|" + regs.length;
    if (reg.getAttribute("data-k") !== rk) {
      var html = (S.cc === "US" || S.cc === "CA") ? '<option value="">— ' + (S.cc === "US" ? "State" : "Province") + " —</option>" : "";
      if (S.cc !== "US" && S.cc !== "CA" && regs.length > 1) html += '<option value="__ALL__">All of ' + esc(co ? co[1] : "") + "</option>";
      html += regs.map(function (r) { return '<option value="' + esc(r[0]) + '">' + esc(r[1]) + "</option>"; }).join("");
      reg.innerHTML = html; reg.setAttribute("data-k", rk);
    }
    reg.value = S.reg;
    var lk = S.cc + "|" + S.reg + "|" + S.locs.length + "|" + (S.locs[0] ? S.locs[0].val : "");
    if (loc.getAttribute("data-k") !== lk) {
      loc.innerHTML = '<option value="">— All —</option>' + S.locs.map(function (l) { return '<option value="' + esc(l.val) + '">' + esc(l.label) + "</option>"; }).join("");
      loc.setAttribute("data-k", lk);
    }
    loc.disabled = !S.locs.length;
    loc.value = S.loc;
  }
  function rowHtml(r, i) {
    var right = r.nat ? "Nationwide" : (r.dist != null ? ((r.dist < 10 ? r.dist.toFixed(1) : Math.round(r.dist)) + " mi") : (r.loc || ""));
    var meta = [r.desc, r.agency && r.desc !== r.agency ? r.agency : "", r.sys].filter(Boolean).map(esc).join(" · ");
    var tg = "";
    if (r.tgs && r.tgs.length) {
      var key = String(r.sysId) + "|" + r.mhz, open = S.tgOpen.has(key);
      tg = '<button type="button" class="dz-tgbtn" data-dz-tg="' + esc(key) + '">' + (open ? "HIDE" : "SHOW") + " " + r.tgs.length + " TALKGROUPS</button>";
      if (open) tg += '<ul class="dz-tgs">' + r.tgs.slice(0, 400).map(function (t) { return "<li><b>" + esc(t[0]) + "</b> " + esc(t[1]) + "</li>"; }).join("") + "</ul>";
    }
    var badge = r.trunk ? (r.label && r.label !== "TRUNK" ? r.label : "TRUNKED") : (r.label || r.mode || "");
    return '<div class="dz-row' + (r.trunk ? " is-trunk" : "") + '">' +
      '<div class="dz-main"><b class="dz-mhz">' + esc(fmt(r.mhz)) + '</b><span class="dz-badge' + (r.trunk ? " trunk" : "") + '">' + esc(badge) + "</span>" +
      (r.tone ? '<span class="dz-tone">' + esc(r.tone) + "</span>" : "") + (right ? '<span class="dz-dist">' + esc(right) + "</span>" : "") +
      '<button type="button" class="dz-btn dz-xs dz-copy" data-dz-copy="' + i + '">COPY</button>' +
      addBtnHtml(r, i) + "</div>" +
      '<div class="dz-desc">' + (meta || '<span class="dz-muted">No description</span>') + '<span class="dz-cat"> · ' + esc(r.trunk ? "Trunked" : (CAT_LABEL[r.cat] || "")) + (r.cty ? " · " + esc(r.cty) + " County" : "") + "</span></div>" + tg + "</div>";
  }
  function renderResults() {
    var res = panel.querySelector("#dz-results");
    panel.querySelector("#dz-status").textContent = S.status || "Enter a US ZIP (e.g. 72401), a Canadian postal code, a city or country, or pick Country → State below.";
    if (S.busy) { res.innerHTML = '<p class="dz-empty">Loading…</p>'; return; }
    if (!S.rows.length) { res.innerHTML = S.all ? '<p class="dz-empty">No frequencies match these filters. Try ALL or a different location.</p>' : ""; return; }
    var list = S.rows.slice(0, S.shown);
    res.innerHTML = list.map(rowHtml).join("") + (S.rows.length > S.shown ? '<button type="button" class="dz-btn dz-wide" data-dz-more>SHOW MORE (' + num(S.rows.length - S.shown) + " left)</button>" : "");
  }
  function render() {
    if (!panel) return;
    syncSelects();
    var pills = panel.querySelectorAll("[data-dz-pill]");
    for (var i = 0; i < pills.length; i++) pills[i].classList.toggle("on", pills[i].getAttribute("data-dz-pill") === S.pill);
    var acts = panel.querySelector("#dz-actions");
    acts.classList.toggle("dz-disabled", !S.rows.length);
    renderResults();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
  window.GsaDecoderZipSearch = { state: S, lookup: lookup, open: openPanel, picks: function () { return PICKS.slice(); } };
})();
