/* History atlas shared by globalhistory.app and globalwarhistory.app.
 * Content, placement, order and wording come from Drupal (gs_wv_hist).
 * The bundled seed and the strings below are fallbacks only. */
(function () {
  "use strict";
  if (window.GSHistoryAtlas) return;
  const SEED = "/modules/custom/gs_web_app/seed/history_atlas/";
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const lines = t => String(t || "").split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const list = t => String(t || "").split(/[,;\n]/).map(s => s.trim()).filter(Boolean);
  const cols = t => t.split("|").map(s => s.trim());
  const num = v => (v === "" || v == null || !isFinite(Number(v))) ? null : Number(v);
  const clean = v => String(v == null ? "" : v).replace(/<[^>]*>/g, " ").trim();

  const FALLBACK = { play: "Play in 2D", globe: "Open in 3D", more: "Show more", less: "Show fewer", remaining: "remaining", places: "places", steps: "stops", timeline: "Timeline", map: "Map", inside: "Inside this", related: "Related", part_of: "Part of", autoplay: "Play", pause: "Pause", prev: "Previous", next: "Next", close: "Close", read: "Open details", commanders: "Commanders", casualties: "Forces and casualties", undated: "Date not recorded", involvement: "Dates of involvement", step_seconds: "6", slides_max: "60", empty: "No places are available for this layer right now.", hide: "Hide from map", show: "Show on map", fit: "Show all", play_timeline: "Play timeline in 2D", badge: "Map layer", pin_active: "#22c55e", stop_color: "#fbbf24", base_map: "satellite", read_study: "Read study" };

  /* ---------- dates ---------- */
  const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const MRE = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/;
  const GEO = { cambrian: [540, 485], devonian: [419, 359], carboniferous: [359, 299], permian: [299, 252], triassic: [252, 201], jurassic: [201, 145], cretaceous: [145, 66], eocene: [56, 34], oligocene: [34, 23], miocene: [23, 5.3], pleistocene: [2.6, 0.01] };
  const WORDS = [["phoenician", -800], ["middle kingdom", -2000], ["new kingdom", -1550], ["ptolemaic", -300], ["lycian", -400], ["greek", -500], ["classical", -400], ["republican", -200], ["roman", 100], ["medieval", 1100], ["neolithic", -4000], ["ming", 1400], ["british colonial", 1900], ["ice age", -20000]];
  function monthDay(d) {
    const s = String(d || "").toLowerCase(), m = MRE.exec(s);
    if (!m) {
      const w = /\b(spring|summer|autumn|fall|winter)\b/.exec(s);
      return w ? [{ spring: 4, summer: 7, autumn: 10, fall: 10, winter: 12 }[w[1]], 0] : null;
    }
    const a = /^\.?\s*(\d{1,2})(?!\d)/.exec(s.slice(m.index + m[0].length));
    const b = /(?:^|\D)(\d{1,2})\s*(?:[-–]\s*\d{1,2}\s*)?$/.exec(s.slice(0, m.index));
    return [MON.indexOf(m[1].slice(0, 3)) + 1, Math.min(31, Number(b ? b[1] : a ? a[1] : 0))];
  }
  function yearOf(d) {
    const s = String(d || "").toLowerCase().replace(/[–—]/g, "-").replace(/(\d),(\d{3})/g, "$1$2");
    let m;
    if ((m = /(\d+(?:\.\d+)?)\s*million\s*-/.exec(s))) return -m[1] * 1e6;
    if ((m = /(\d+(?:\.\d+)?)(?:\s*million)?(?:\s*-\s*\d+(?:\.\d+)?)?[\s-]*(million|billion)[\s-]*year/.exec(s))) return -m[1] * (m[2] === "billion" ? 1e9 : 1e6);
    if ((m = /(\d+)(?:\s*-\s*\d+)?\s*years/.exec(s))) return 2000 - m[1];
    if ((m = new RegExp("(?:(early|middle|late)\\s*)?(" + Object.keys(GEO).join("|") + ")").exec(s))) {
      const [a, b] = GEO[m[2]];
      return -1e6 * (!m[1] || m[1] === "early" ? a : m[1] === "middle" ? (a + b) / 2 : b + (a - b) / 3);
    }
    const BC = "\\s*(?:bce|bc|b\\.c\\.)(?:\\b|$)";
    if ((m = new RegExp("(\\d+)(?:st|nd|rd|th)\\s*millennium" + BC).exec(s))) return -m[1] * 1000;
    const c = /(\d+)(?:st|nd|rd|th)(?:\s*-\s*\d+(?:st|nd|rd|th))?\s*centur(?:y|ies)(\s*(?:bce|bc)\b)?/.exec(s);
    const re = /(?:^|[^\d.:])(\d{1,5})s?(?![\d:]|st|nd|rd|th)/g;
    let found = null, y;
    while ((y = re.exec(s))) {
      const v = Number(y[1]), at = y.index + y[0].indexOf(y[1]), rest = s.slice(y.index + y[0].length), pre = s.slice(0, at);
      let bc = new RegExp("^(?:\\s*-\\s*\\d+)?" + BC).test(rest);
      const ad = /^(?:\s*-\s*\d+)?\s*(?:ad|ce)\b/.test(rest) || /\bad\s*$/.test(pre);
      if (v < 100 && !(bc || ad)) continue;
      if (v < 1000 && !(bc || ad) && new RegExp(BC).test(s)) bc = true;
      found = [at, bc ? -v : v]; break;
    }
    if (c && (!found || c.index < found[0])) return c[2] ? -c[1] * 100 : (c[1] - 1) * 100;
    if (found) return found[1];
    for (const [w, v] of WORDS) if (new RegExp("\\b" + w).test(s)) return v;
    return null;
  }
  function dateKey(d, year) {
    const y = year != null ? year : yearOf(d);
    if (y == null) return null;
    const md = (y > 1000 || (y < 0 && y > -1000)) ? monthDay(d) : null;
    return y + (md ? (md[0] * 32 + md[1]) / 1000 : 0);
  }

  /* ---------- loading ---------- */
  let docPromise = null, readyResolve;
  const ready = new Promise(r => { readyResolve = r; });
  function siteKey() {
    const s = (window.drupalSettings && window.drupalSettings.gsWebApp) || {};
    const el = document.querySelector("[data-gs-web-app]");
    return s.siteKey || (el && el.getAttribute("data-gs-web-app")) || "";
  }
  function getJSON(u) { return fetch(u, { credentials: "same-origin" }).then(r => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); }); }
  function load(site) {
    if (!docPromise) {
      const cfg = (window.drupalSettings && window.drupalSettings.gsHistoryAtlas) || {};
      const fallback = () => getJSON(SEED + "atlas.json").then(d => ({ source: "fallback", site, hidden: [], items: d.items.filter(i => i.site === site).map(i => i.picture ? Object.assign({}, i, { picture: SEED + i.picture }) : i) }));
      docPromise = (cfg.url ? getJSON(cfg.url).then(d => { if (!d || !Array.isArray(d.items)) throw new Error("bad atlas"); return d; }) : fallback())
        .catch(err => { console.warn(err); return fallback(); })
        .catch(err => { console.error(err); return { source: "none", items: [], hidden: [] }; });
    }
    return docPromise;
  }
  function options(t) {
    const o = {};
    lines(t).forEach(l => { const m = /^([a-z0-9_]+)\s*=\s*(.+)$/.exec(l); if (m) o[m[1]] = m[2].trim(); });
    return o;
  }

  /* ---------- model ---------- */
  let A = null; // adapter
  let S = Object.assign({}, FALLBACK);
  let items = [], byId = new Map(), sections = [], categories = [], eraStarts = [];
  let aliases = new Map(), aliasText = new Map(), absorbed = new Map(), extraRows = { era: [], layer: [], viewpoint: [] }, hiddenIds = new Set();
  const canon = c => aliases.get(norm(c)) || c;
  const canonList = t => Array.from(new Set(list(t).map(canon)));
  const color = (v, d) => /^#[0-9a-f]{3,8}$/i.test(v || "") ? v : d;

  /* Details: "Heading: text" per line, or "## Heading" followed by any text. */
  function parseDetails(text) {
    const s = String(text || "").replace(/\r/g, "");
    if (!/^## /.test(s.trim())) return lines(s).map(l => { const i = l.indexOf(":"); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : ["", l]; });
    return s.trim().split(/\n(?=## )/).map(b => { const i = b.indexOf("\n"); return i < 0 ? [b.slice(3).trim(), ""] : [b.slice(3, i).trim(), b.slice(i + 1).trim()]; });
  }
  function splitViews(all) {
    const out = { details: [], views: [], dates: [] };
    all.forEach(([k, v]) => {
      if (k.startsWith("View:")) { const c = cols(k.slice(5)); out.views.push({ label: c[0], title: c.slice(1).join(" | "), text: v.split(/\n\s*\n/).filter(Boolean) }); }
      else if (k.startsWith("Proposed date:")) out.dates.push([k.slice(14).trim(), v]);
      else out.details.push([k, v]);
    });
    return out;
  }
  let filter = { country: "", category: "all", query: "", era: -1 };
  let entriesById = new Map();
  const expanded = new Set();
  const t = k => S[k] || FALLBACK[k] || k;

  function eraOf(y) { let i = 0; eraStarts.forEach((b, n) => { if (y >= b) i = n + 1; }); return i; }
  function parseItem(r) {
    const o = options(r.options);
    const it = {
      id: r.id, kind: r.kind, title: r.title || r.id, cats: list(r.category), countries: canonList(r.countries), date: r.date || "",
      start: num(r.start), end: num(r.end), weight: Number(r.weight) || 0, parent: r.parent || "", related: list(r.related),
      location: r.location || "", summary: r.summary || "", globe: r.globe || "", image: r.picture || "", credit: r.credit || "", o,
      inv: new Map(), steps: null, children: []
    };
    Object.assign(it, splitViews(parseDetails(r.details)));
    lines(r.involvement).forEach(l => { const c = cols(l); if (c[0] && num(c[1]) != null) it.inv.set(canon(c[0]), { start: num(c[1]), end: num(c[2]), date: c[3] || c[1], title: c[4] || "" }); });
    if (r.kind === "item" && r.timeline) {
      it.authored = true;
      it.steps = lines(r.timeline).map((l, n) => { const c = cols(l); const s = mkStep(c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], canonList(c[9])); s.n = n; return s; }).filter(s => s.title);
      order(it);
    }
    return it;
  }
  function mkStep(date, title, place, lat, lon, text, cmd, cas, link, countries) {
    return { date: clean(date), title: clean(title), place: clean(place), lat: num(lat), lon: num(lon), text: clean(text), cmd: clean(cmd), cas: clean(cas), link: link || "", countries: countries || [], key: dateKey(date) };
  }
  function order(it) {
    if (it.o.order === "route") return;
    it.steps = it.steps.map((s, i) => [s, i]).sort((a, b) => {
      const x = a[0].key, y = b[0].key;
      if (x == null || y == null) return x == null && y == null ? a[1] - b[1] : x == null ? 1 : -1;
      return x - y || a[1] - b[1];
    }).map(p => p[0]);
  }
  function fromPoints(it, pts) {
    it.steps = (pts || []).map(p => mkStep(p[4], p[2] || it.title, p[3], p[0], p[1], p[5]));
    order(it);
    return it.steps;
  }
  function ensure(it) {
    if (it.steps) return Promise.resolve(it.steps);
    if (it.o.builtin === "yes" && A.builtin) {
      return Promise.resolve(A.builtin(it.id).map(e => { const s = mkStep(e.date, e.title, e.location, e.lat, e.lon, e.excerpt || e.summary, "", "", e.id); s.key = dateKey(e.date, e.year); return s; }));
    }
    if (!it.loading) it.loading = Promise.resolve(A.points(it.id)).then(p => fromPoints(it, p)).catch(err => { it.loading = null; throw err; });
    return it.loading;
  }

  /* The item as seen under the chosen country. */
  function view(it, country) {
    const c = country === undefined ? filter.country : country;
    const v = c && it.inv.get(c);
    if (!v) return { it, title: it.title, date: it.date, start: it.start, end: it.end, inv: null, country: "" };
    return { it, title: v.title || it.title, date: v.date, start: v.start, end: v.end, inv: v, country: c };
  }
  function stepsFor(v, all) {
    if (!v.inv) return all;
    // A country present for the whole span sees the whole timeline.
    if (v.inv.start === v.it.start && (v.inv.end == null ? v.it.end : v.inv.end) === v.it.end && v.inv.date === v.it.date) return all;
    const end = v.inv.end == null ? Infinity : v.inv.end;
    const inRange = all.filter(s => s.key != null && s.key >= v.inv.start && s.key < end + 1);
    const tagged = inRange.filter(s => s.countries.includes(v.country));
    return tagged.length ? tagged : inRange.length ? inRange : all;
  }
  function sectionOf(it) { return sections.find(s => s.cats.some(c => it.cats.includes(c))) || null; }
  const byDate = (a, b) => ((a.start == null ? Infinity : a.start) - (b.start == null ? Infinity : b.start)) || (a.it.weight - b.it.weight) || ((dateKey(a.date, a.start) || 0) - (dateKey(b.date, b.start) || 0)) || a.title.localeCompare(b.title);
  const alpha = s => s.replace(/^the\s+/i, "");
  function sorter(sec) {
    const k = sec && sec.o.sort;
    if (k === "alpha") return (a, b) => (a.it.weight - b.it.weight) || alpha(a.title).localeCompare(alpha(b.title));
    if (k === "weight") return (a, b) => (a.it.weight - b.it.weight) || byDate(a, b);
    return byDate;
  }
  function hay(it) {
    if (!it.hay) it.hay = norm([it.title, it.date, it.location, it.summary, it.countries.join(" "), aliasFor(it.countries), it.details.map(d => d.join(" ")).join(" "), (it.steps && it.steps.length < 500 ? it.steps.map(s => s.title).join(" ") : "")].join(" "));
    return it.hay;
  }
  function matches(it, f, ignoreEra) {
    if (f.country && !it.countries.includes(f.country)) return false;
    if (f.category && f.category !== "all" && !it.cats.includes(f.category)) return false;
    if (A.layerOn && !A.layerOn(it.o.layer || A.defaultLayer)) return false;
    if (!ignoreEra && f.era >= 0) {
      const v = view(it, f.country);
      if (v.start == null || it.o.builtin === "yes") return false;
      const a = eraOf(v.start), b = eraOf(v.end == null ? v.start : v.end);
      if (f.era < a || f.era > b) return false;
    }
    if (f.query) { const h = hay(it); if (!norm(f.query).split(/\s+/).filter(Boolean).every(w => h.includes(w))) return false; }
    return true;
  }
  /* A folded item stays inside its parent while the parent is in the same view. */
  function topLevel(it, f, ignoreEra) {
    if (!matches(it, f, ignoreEra)) return false;
    const p = it.parent && byId.get(it.parent);
    return !(p && p !== it && matches(p, f, ignoreEra));
  }

  function setup(adapter, doc, entries) {
    A = adapter;
    const rows = doc.items || [];
    rows.filter(r => r.kind === "settings").forEach(r => {
      Object.assign(S, options(r.options));
      lines(r.timeline).forEach(l => { const c = cols(l), a = list(c[1]); if (c[0] && a.length) { aliasText.set(c[0], a.join(" ")); a.forEach(x => aliases.set(norm(x), c[0])); } });
    });
    eraStarts = list(S.era_starts).map(Number);
    const hidden = hiddenIds = new Set(doc.hidden || []);
    const reg = new Map();
    rows.filter(r => r.kind === "register").forEach(r => lines(r.timeline).forEach(l => { const c = cols(l); if (c[0]) reg.set(c[0], c); }));
    const parsed = rows.map(parseItem);
    const w = (a, b) => (a.weight - b.weight) || a.title.localeCompare(b.title);
    sections = parsed.filter(i => i.kind === "section").sort(w);
    categories = parsed.filter(i => i.kind === "category").sort(w).map(i => [i.id, i.title]);
    Object.keys(extraRows).forEach(k => { extraRows[k] = parsed.filter(i => i.kind === k).sort(w); });
    (A.eras || []).forEach(er => { const x = extraRows.era.find(i => i.id === "era-" + er.id); if (x) { er.name = x.title; if (x.date) er.range = x.date; } });
    const K = A.countryKey;
    const kept = [];
    const raw = new Map(parsed.filter(i => i.kind === "item").map(i => [i.id, i]));
    const own = new Map(parsed.filter(i => i.kind === "entry").map(i => [i.id, i]));
    raw.forEach(it => list(it.o.absorbs).forEach(id => absorbed.set(id, it.id)));
    const known = new Set(entries.map(e => e.id));
    // Entries created in the CMS have no bundled counterpart.
    const added = [];
    own.forEach(it => {
      if (known.has(it.id) || it.start == null || num(it.o.lat) == null || num(it.o.lon) == null) return;
      const e = { id: it.id, title: it.title, date: it.date, year: it.start, era: eraOf(it.start), layer: it.o.layer || A.defaultLayer, cats: it.cats, location: it.location, lat: num(it.o.lat), lon: num(it.o.lon), image: it.image, type: it.o.badge || "" };
      e[K] = it.countries; e[A.textKey] = excerpt(it.summary);
      added.push(e);
    });
    entries.concat(added).forEach((e, n) => {
      if (hidden.has(e.id) || absorbed.has(e.id)) return;
      e._n = n; e._w = 0; e._era0 = e.era;
      e[K] = Array.from(new Set((e[K] || []).map(canon)));
      const r = reg.get(e.id);
      if (r) {
        if (num(r[1]) != null && num(r[1]) !== e.year) { e.year = num(r[1]); if (eraStarts.length) e.era = eraOf(e.year); }
        e._w = num(r[2]) || 0;
        if (r.length > 3) e[K] = canonList(r[3]);
        if (r.length > 4 && r[4]) e.cats = list(r[4]);
      }
      const it = raw.get(e.id) || own.get(e.id);
      if (it) {
        it.entry = e;
        if (!it.image) it.image = e.image;
        if (!it.location) it.location = e.location;
        if (!it.date) it.date = e.date;
        if (it.start == null) it.start = e.year;
        if (!it.countries.length) it.countries = e[K];
        if (!it.cats.length) it.cats = e.cats;
        if (it.kind === "entry" || !sectionOf(it)) {
          // An ordinary timeline entry, edited in the CMS.
          e.title = it.title; e.date = it.date; e.image = it.image; e.location = it.location; e[K] = it.countries; e.cats = it.cats; e._w = it.weight;
          if (it.start !== e.year) { e.year = it.start; if (eraStarts.length) e.era = eraOf(e.year); }
          if (num(it.o.lat) != null && num(it.o.lon) != null) { e.lat = num(it.o.lat); e.lon = num(it.o.lon); }
          if (it.o.layer) e.layer = it.o.layer;
          if (it.o.badge) e.type = it.o.badge;
          if (it.summary && !sameStart(e[A.textKey], it.summary)) e[A.textKey] = excerpt(it.summary);
          if (it.kind === "entry") {
            if (it.views.length) e.views = true; else if (it.summary) delete e.views;
            if (it.o.viewpoint_regions) e.viewpoint_regions = canonList(it.o.viewpoint_regions);
            if (it.o.viewpoint_eras) e.viewpoint_eras = list(it.o.viewpoint_eras);
          }
          e._atlas = it; raw.delete(e.id);
        }
        else return;
      }
      kept.push(e);
    });
    items = Array.from(raw.values());
    byId = new Map(items.map(i => [i.id, i]));
    items.forEach(it => {
      const L0 = A.layer(it.id);
      if (L0) {
        it.legacy = L0; it.count = L0.count || (L0.points && L0.points.length) || 0;
        if (!it.image) it.image = A.layerImage(it.id);
        if (!it.summary) it.summary = L0.desc || "";
        if (L0.points && !it.steps) fromPoints(it, L0.points);
      }
      const p = it.parent && byId.get(it.parent);
      if (p && p !== it) p.children.push(it);
    });
    entriesById = new Map(kept.map(e => [e.id, e]));
    kept.sort(cmpEntry);
    bind();
    readyResolve(api);
    return kept;
  }
  function sameStart(short, full) {
    const a = String(short || "").replace(/(…|\.\.\.)$/, "").replace(/\s+/g, " ").trim(), b = String(full).replace(/\s+/g, " ").trim();
    return !!a && (a === b || (/(…|\.\.\.)$/.test(short) && b.startsWith(a)));
  }
  function aliasFor(cs) { return cs.map(c => aliasText.get(c) || "").join(" "); }
  /* The full text of an entry when the CMS has it, otherwise null. */
  function entryDetail(e) {
    const o = e._atlas;
    if (!o || !o.summary) return null;
    const d = { summary: o.summary, details: o.details.slice(), caption: o.credit };
    if (o.inv.size) d.details.push([t("involvement"), Array.from(o.inv.entries()).map(([c, x]) => c + ": " + x.date).join("; ")]);
    if (o.views.length) d.views = o.views;
    if (o.dates.length) d.dates = o.dates;
    return d;
  }
  function viewpoints(fallback) {
    if (!extraRows.viewpoint.length && !Array.from(hiddenIds).some(id => id.startsWith("viewpoint-"))) return fallback;
    return extraRows.viewpoint.map(i => ({ id: i.id.replace(/^viewpoint-/, ""), title: i.title, intro: i.summary, views: i.views, regions: i.countries, eras: list(i.o.eras), period: { from: i.start, to: i.end, label: i.date } }));
  }
  /* Settings of a map layer: { name, color, on }. */
  function layerCfg(id, d) {
    const x = extraRows.layer.find(i => (i.o.layer || i.id) === id) || byId.get(id);
    if (!x) return d;
    return { name: x.title, color: color(x.o.color, d.color), on: x.o.visible ? x.o.visible === "yes" : d.on };
  }
  function setting(k, d) { return S[k] || d; }
  /* Some stored start years mark a later event within the displayed range.
   * Place those timeline cards at the beginning shown on the card, without
   * changing CMS content. Approximate dates keep a more precise stored year
   * when that year falls inside the displayed starting period. */
  function displayedStart(date, stored) {
    let s = String(date || "").toLowerCase().replace(/[–—]/g, "-").replace(/(\d),(?=\d{3}\b)/g, "$1").trim();
    s = s.replace(/^(?:c\.|ca\.|circa|about|original|from|after)\s+/, "");
    const month = MRE.source;
    s = s.replace(new RegExp("^\\d{1,2}(?:\\s*(?:-|and|or)\\s*\\d{1,2})?\\s+" + month + "\\s*,?\\s*"), "");
    s = s.replace(new RegExp("^" + month + "(?:\\s+(?:\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2})(?!\\d))?(?:\\s*(?:-|and|or)\\s*(?:" + month + "\\s*)?\\d{1,2}(?!\\d))?(?:\\s*-\\s*" + month + "(?:\\s+\\d{1,2}(?!\\d))?)?\\s*,?\\s*"), "");
    s = s.replace(new RegExp("^" + month + "\\s*-\\s*"), "");
    s = s.replace(/^(?:spring|summer|autumn|fall|winter)(?:\s+of)?\s+/, "");
    let m = /^(?:(early|middle|mid|late)[\s-]*)?(\d+)(?:st|nd|rd|th)\s*(?:-\s*(?:(?:early|middle|mid|late)\s*)?\d+(?:st|nd|rd|th)\s*)?(centur(?:y|ies)|millennium|millennia)(\s*(?:bce|bc\b|b\.c\.|ad\b|ce\b))?/.exec(s);
    let begin, end;
    if (m) {
      const n = Number(m[2]), unit = m[3].startsWith("mil") ? 1000 : 100;
      const bc = /bc|b\.c/.test(m[4] || "");
      begin = bc ? -n * unit : (n - 1) * unit + 1;
      end = bc ? -(n - 1) * unit : n * unit;
      if (m[1] === "late") begin += Math.floor(unit * 2 / 3);
      else if (m[1] === "mid" || m[1] === "middle") begin += Math.floor(unit / 3);
      if (m[1] === "early") end = begin + Math.floor(unit / 3);
      else if (m[1] === "mid" || m[1] === "middle") end = begin + Math.floor(unit / 3) + 1;
    } else {
      if (/^\d+(?:\.\d+)?\s*(?:-|million|billion|thousand|years)/.test(s) && /\b(?:million|billion|thousand|years ago)\b/.test(s.split(/[;(]/)[0])) return stored;
      m = /^(ad\s+|bc\s+)?(\d+)(s)?(?![\d.]|st\b|nd\b|rd\b|th\b)/.exec(s);
      if (!m) return stored;
      const n = Number(m[2]), rest = s.slice(m[0].length);
      let bc = /^bc/.test(m[1] || "");
      const first = rest.split(/[;(,]/)[0];
      // The era marker may follow either the first year or the end of its range.
      const range = /^\s*(?:(?:-|to|or)\s*(?:ad\s*)?\d+s?\s*)?/.exec(first);
      const suffix = first.slice(range ? range[0].length : 0);
      if (/^(?:bce|bc\b|b\.c\.)/.test(suffix)) bc = true;
      if (!m[1] && n < 100 && !bc && !/^(?:ad\b|ce\b)/.test(suffix)) return stored;
      begin = bc ? -n : n;
      end = begin + (m[3] ? 9 : 0);
    }
    if (!dated(stored)) return begin;
    return Number(stored) > end ? begin : Number(stored);
  }

  /* Strict date order: earliest start first, then the month and day, then the
   * seeded weight. Cards and entries without any date go last. */
  const dated = y => y != null && y !== "" && Number.isFinite(Number(y));
  function cmpEntry(a, b) {
    const ay = dated(a.year) ? Number(a.year) : Infinity, by = dated(b.year) ? Number(b.year) : Infinity;
    if (ay !== by) return ay < by ? -1 : 1;
    const ak = dated(a.year) ? dateKey(a.date, Number(a.year)) : null, bk = dated(b.year) ? dateKey(b.date, Number(b.year)) : null;
    return ((ak == null ? 0 : ak) - (bk == null ? 0 : bk)) || ((a._w || 0) - (b._w || 0)) || ((a._n || 0) - (b._n || 0));
  }
  /* The start a layer card is placed by: its own start (or the chosen country's
   * start of involvement), else the year in its date text, else the earliest
   * dated stop it contains. Null when nothing is dated. */
  function cardStart(it, v) {
    if (dated(v.start)) return Number(v.start);
    const y = yearOf(v.date || it.date);
    if (y != null) return y;
    const keys = (it.steps || []).map(s => s.key != null ? s.key : yearOf(s.date)).filter(k => k != null && Number.isFinite(k));
    return keys.length ? Math.floor(Math.min(...keys)) : null;
  }
  function excerpt(s) { s = String(s).replace(/\s+/g, " "); return s.length > 230 ? s.slice(0, 227).replace(/\s+\S*$/, "") + "…" : s; }

  /* Ordinary entries under a country, with that country's own dates. */
  function entryView(e, country) {
    const it = e._atlas;
    if (!it || !country || !it.inv.has(country)) return e;
    const v = view(it, country);
    return Object.assign({}, e, { title: v.title, date: v.date, year: v.start, era: eraStarts.length ? eraOf(v.start) : e.era });
  }
  /* Every top-level layer card joins the timeline, whatever section it was
   * grouped in, so wars, journeys, collections and entries appear together in
   * date order. */
  function inlineEntries(f) {
    const lastEra = Math.max(0, (A.eras || []).length - 1);
    return items.filter(it => topLevel(it, f, true)).map(it => {
      const v = view(it, f.country), c = center(it), st = cardStart(it, v);
      const e = { id: it.id, title: v.title, date: v.date, year: st, era: st == null ? lastEra : eraOf(st), cats: it.cats, layer: it.o.layer || A.defaultLayer, location: it.location || it.countries.slice(0, 3).join(", "), lat: c[0], lon: c[1], image: it.image, type: it.o.badge || t("badge"), _w: it.weight, _n: 1e6, _inline: it };
      e[A.countryKey] = it.countries; e[A.textKey] = excerpt(it.summary);
      return e;
    });
  }
  function timelineEntry(e) {
    const st = displayedStart(e.date, e.year);
    if (st === e.year || (dated(st) && dated(e.year) && Number(st) === Number(e.year))) return e;
    return Object.assign({}, e, { year: st, era: st == null ? e.era : eraOf(st) });
  }
  function merge(entries, f) {
    const out = entries.map(e => entryView(e, f.country)).concat(inlineEntries(f)).map(timelineEntry);
    return out.sort(cmpEntry);
  }
  function center(it) {
    if (num(it.o.lat) != null && num(it.o.lon) != null) return [num(it.o.lat), num(it.o.lon)];
    if (it.entry) return [it.entry.lat, it.entry.lon];
    const s = (it.steps || []).find(hasPos);
    return s ? [s.lat, s.lon] : [NaN, NaN];
  }
  const hasPos = s => s.lat != null && s.lon != null && Math.abs(s.lat) <= 90 && Math.abs(s.lon) <= 180;
  /* Items with their own stops and no globe layer draw those stops on the globe. */
  function pinsUrl(it, s) {
    const cfg = (window.drupalSettings && window.drupalSettings.gsHistoryAtlas) || {};
    if (!cfg.globe || !it.authored) return "";
    const v = view(it), all = it.steps.filter(hasPos), steps = stepsFor(v, it.steps).filter(hasPos);
    if (!steps.length) return "";
    const q = new URLSearchParams({ site: A.site || siteKey(), atlas: it.id });
    if (v.inv) q.set("atlas_country", v.country);
    // Carry the order and selection shown here.
    if (steps.length <= 1000 && (steps.length !== all.length || steps.some((x, i) => x !== all[i]))) q.set("atlas_pick", steps.map(x => x.n).join(","));
    let c, z;
    if (s) { q.set("atlas_stop", String(s.n)); c = [s.lat, s.lon]; z = 400000; }
    else {
      const X = lons(steps), la = steps.map(x => x.lat), lo = steps.map(X);
      const a = Math.min(...la), b = Math.max(...la), w = Math.min(...lo), e = Math.max(...lo);
      c = [(a + b) / 2, ((w + e) / 2 + 540) % 360 - 180];
      z = Math.round(Math.max(500000, Math.min(16000000, Math.max(b - a, (e - w) * Math.cos(c[0] * Math.PI / 180) * 0.7) * 190000)));
    }
    q.set("lat", c[0].toFixed(4)); q.set("lon", c[1].toFixed(4)); q.set("z", String(z));
    return cfg.globe + "?" + q.toString();
  }
  function globeUrl(it, s) {
    if (!it.globe) { const u = pinsUrl(it, s); if (u) return u; }
    if (it.entry && !s) return A.globe(it.entry);
    if (it.globe) return "/app/globe/?" + new URLSearchParams(s ? { layer: it.globe, lat: String(s.lat), lon: String(s.lon) } : { layer: it.globe }).toString();
    const c = s ? [s.lat, s.lon] : center(it);
    return A.globe({ id: it.id, layer: it.o.layer || A.defaultLayer, lat: c[0], lon: c[1] });
  }
  function count(it) { return it.steps ? it.steps.length : (it.count || 0); }
  function countries() {
    const m = new Map();
    items.forEach(it => it.countries.forEach(c => { if (topLevel(it, { country: c, category: "all", query: "", era: -1 }, true)) m.set(c, (m.get(c) || 0) + 1); }));
    return m;
  }
  function catCount(c) { return items.filter(it => topLevel(it, { country: "", category: c, query: "", era: -1 }, true)).length; }
  function quick() { return S.quick ? list(S.quick).map(q => { const p = q.split("="); return [canon(p[0].trim()), (p[1] || p[0]).trim()]; }) : null; }
  function usFilter(f) { return (S.us_category && f.category === S.us_category && !f.country) ? Object.assign({}, f, { country: S.us_country }) : f; }

  /* ---------- presentation ---------- */
  function deck(v) {
    const it = v.it;
    return ensure(it).catch(() => []).then(all => {
      const steps = stepsFor(v, all), max = Number(t("slides_max")) || 60;
      const pts = steps.filter(hasPos);
      const stride = Math.max(1, Math.ceil(pts.length / 180));
      const points = pts.filter((_, i) => i % stride === 0).map(s => ({ lat: s.lat, lon: s.lon, label: esc(s.title) }));
      const c = center(it);
      let zoom = 4;
      if (pts.length > 1) {
        const la = points.map(p => p.lat), lo = points.map(p => p.lon);
        const span = Math.max(Math.max(...la) - Math.min(...la), (Math.max(...lo) - Math.min(...lo)) / 1.5);
        zoom = span > 120 ? 2 : span > 60 ? 2 : span > 25 ? 3 : span > 10 ? 4 : span > 4 ? 5 : 7;
        c[0] = (Math.max(...la) + Math.min(...la)) / 2; c[1] = (Math.max(...lo) + Math.min(...lo)) / 2;
      }
      const first = it.summary.split(/\n\s*\n/)[0] || it.title;
      const slides = it.details.filter(d => d[0] && d[0] !== "Sources").map(d => ({ title: d[0], desc: d[1], badge: v.title, lat: NaN, lon: NaN }));
      const pick = steps.length > max ? Array.from({ length: max }, (_, i) => steps[Math.floor(i * (steps.length - 1) / (max - 1))]) : steps;
      pick.forEach(s => {
        const e = s.link && entriesById.get(s.link);
        const meta = [];
        if (s.cmd) meta.push([t("commanders"), s.cmd]);
        if (s.cas) meta.push([t("casualties"), s.cas]);
        slides.push({ title: s.title, date: s.date || t("undated"), desc: s.text || first, location: s.place, lat: hasPos(s) ? s.lat : NaN, lon: hasPos(s) ? s.lon : NaN, zoom: Math.min(9, Math.max(5, zoom + 2)), image: (e && e.image) || it.image, meta, points: null, badge: v.title, globeUrl: hasPos(s) ? globeUrl(it, s) : globeUrl(it) });
      });
      return { id: it.id, title: v.title, desc: first, date: v.date, location: it.location || it.countries.slice(0, 4).join(", "), image: it.image, lat: pts.length > 1 ? NaN : c[0], lon: pts.length > 1 ? NaN : c[1], zoom, points: steps.length > max ? points : null, categoryLabel: (sectionOf(it) || {}).title || "", badge: it.o.badge || t("badge"), globeUrl: globeUrl(it), slides };
    });
  }
  function launch(v) {
    const LP = window.GSLaunchPresentation;
    return LP ? LP.html({ id: v.it.id, ids: [], title: v.title, fallback: () => deck(v) }) : "";
  }

  /* ---------- cards ---------- */
  function card(it, v) {
    v = v || view(it);
    const id = esc(it.id), n = v.inv && it.steps ? stepsFor(v, it.steps).length : count(it);
    const unit = it.legacy && !it.details.some(d => d[0] !== "Sources") && !it.o.absorbs ? t("places") : t("steps");
    const where = [n ? n.toLocaleString() + " " + unit : "", it.location || it.countries.slice(0, 3).join(", ")].filter(Boolean).join(" · ");
    
    const img = '<button type="button" class="card-image" data-ha-open="' + id + '" aria-label="' + esc(t("read") + ": " + v.title) + '"><img src="' + esc(it.image) + '" alt="' + esc(v.title) + '" width="800" height="500" loading="lazy" decoding="async"></button>';
    const actions = '<div class="card-actions"><button type="button" class="btn" data-ha-play="' + id + '">' + esc(t("play")) + '</button><a class="btn primary" href="' + esc(globeUrl(it)) + '">' + esc(t("globe")) + "</a>" + launch(v) + "</div>";
    const title = '<h4><button type="button" class="card-title" data-ha-open="' + id + '" title="' + esc(v.title) + '">' + esc(v.title) + "</button></h4>";
    const sum = '<p class="card-summary">' + esc(excerpt(it.summary)) + "</p>";
    const loc = '<p class="card-location" title="' + esc(where) + '">' + esc(where) + "</p>";
    const open = '<article class="card layer-card ha-card" data-layer-card="' + id + '" data-ha-start="' + esc(v.start) + '">';
    const badge = esc(it.o.badge || t("badge"));
    return A.inside
      ? open + img + '<div class="card-body"><div class="card-meta"><span class="date">' + esc(v.date) + '</span><span class="kind">' + badge + "</span></div>" + title + loc + sum + actions + "</div></article>"
      : open + img + '<div class="ha-main"><div class="card-body"><div class="card-meta"><span>' + esc(v.date) + '</span><span class="tag">' + badge + "</span></div>" + title + sum + loc + "</div>" + actions + "</div></article>";
  }
  function render(f) {
    filter = usFilter(f);
    let shown = 0;
    ["above", "below"].forEach(place => {
      const host = document.getElementById("ha-" + place);
      if (!host) return;
      // Sections grouped by category are no longer drawn above or below the
      // timeline; their cards are placed in the timeline by date (inlineEntries).
      host.innerHTML = sections.filter(s => s.o.placement === "inline" && (s.o.placement || "above") === place).map(sec => {
        const vs = items.filter(it => sectionOf(it) === sec && topLevel(it, filter)).map(it => view(it)).sort(sorter(sec));
        if (!vs.length) return "";
        shown += vs.length;
        const lim = Number(sec.o.limit) || 0, all = expanded.has(sec.id) || !lim || vs.length <= lim;
        const vis = all ? vs : vs.slice(0, lim);
        const more = lim && vs.length > lim ? '<div class="ha-more"><button type="button" class="btn" data-ha-more="' + esc(sec.id) + '">' + esc(all ? t("less") : t("more") + " (" + (vs.length - lim) + " " + t("remaining") + ")") + "</button></div>" : "";
        const head = '<div class="ha-head' + (sec.image ? " ha-banner" : "") + '">' + (sec.image ? '<img src="' + esc(sec.image) + '" alt="" title="' + esc(sec.credit) + '" width="800" height="500" loading="lazy">' : "") +
          "<div>" + (sec.o.eyebrow ? '<p class="eyebrow">' + esc(sec.o.eyebrow) + "</p>" : "") + '<h2 id="' + esc(sec.id) + '-title">' + esc(sec.title) + "</h2>" + (sec.summary ? "<p>" + esc(sec.summary) + "</p>" : "") + "</div></div>";
        return '<section class="ha-section" id="' + esc(sec.id) + '" data-ha-section="' + esc(sec.id) + '" aria-labelledby="' + esc(sec.id) + '-title">' + head + '<div class="cards ha-grid" data-n="' + vis.length + '">' + vis.map(v => card(v.it, v)).join("") + "</div>" + more + "</section>";
      }).join("");
    });
    return shown;
  }

  /* ---------- map helpers ---------- */
  function lons(steps) {
    // Keep Pacific-spanning sets together across the antimeridian.
    const p = steps.filter(hasPos);
    const west = p.some(s => s.lon < -100), east = p.some(s => s.lon > 100), mid = p.some(s => s.lon > -60 && s.lon < 60);
    return s => (west && east && !mid && s.lon < 0) ? s.lon + 360 : s.lon;
  }
  function drawPins(group, steps, onPick, route) {
    group.clearLayers();
    const X = lons(steps), pts = [];
    const big = steps.length > 3000, stride = big ? Math.ceil(steps.length / 2500) : 1;
    const fill = color(t("stop_color"), "#fbbf24");
    const keepDated = big && steps.filter(s => s.key != null).length < 1500;
    steps.forEach((s, i) => {
      if (!hasPos(s) || (i % stride && !(keepDated && s.key != null))) return;
      const ll = [s.lat, X(s)]; pts.push(ll);
      const m = L.circleMarker(ll, { radius: big ? 3 : 7, weight: big ? 0.5 : 2, color: "#0b1120", fillColor: fill, fillOpacity: 0.95 });
      if (!big) m.bindTooltip((i + 1) + ". " + esc(s.title), { direction: "top" });
      m.on("click", () => onPick(i));
      group.addLayer(m);
    });
    if (route && pts.length > 1) group.addLayer(L.polyline(pts, { color: fill, weight: 2, dashArray: "6 6", interactive: false }));
    return { X, pts };
  }
  function fit(map, pts) { if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 8, animate: false }); }
  function ring(map, old, ll) {
    if (old) map.removeLayer(old);
    return L.circleMarker(ll, { radius: 12, color: "#fff", weight: 3, fillColor: color(t("pin_active"), "#22c55e"), fillOpacity: 1, interactive: false }).addTo(map);
  }
  function stepBody(s, it) {
    return '<p class="ha-step-meta">' + esc([s.date || t("undated"), s.place].filter(Boolean).join(" · ")) + "</p><h3 class=\"ha-step-title\">" + esc(s.title) + "</h3>" +
      (s.text ? "<p>" + esc(s.text) + "</p>" : "") +
      (s.cmd ? "<p><b>" + esc(t("commanders")) + ":</b> " + esc(s.cmd) + "</p>" : "") +
      (s.cas ? "<p><b>" + esc(t("casualties")) + ":</b> " + esc(s.cas) + "</p>" : "");
  }
  function controls() {
    return '<div class="ha-controls"><button type="button" class="btn" data-ha="prev" aria-label="' + esc(t("prev")) + '">←</button><button type="button" class="btn" data-ha="auto" aria-pressed="false">' + esc(t("autoplay")) + '</button><button type="button" class="btn" data-ha="next" aria-label="' + esc(t("next")) + '">→</button></div>';
  }
  function stepper(root, steps, onShow) {
    const st = { i: 0, timer: 0 };
    const q = k => root.querySelector('[data-ha="' + k + '"]');
    st.stop = () => { clearInterval(st.timer); st.timer = 0; const b = q("auto"); if (b) { b.textContent = t("autoplay"); b.setAttribute("aria-pressed", "false"); } };
    st.go = i => {
      if (!steps.length) return;
      st.i = Math.max(0, Math.min(steps.length - 1, i));
      q("prev").disabled = st.i === 0; q("next").disabled = st.i === steps.length - 1;
      root.querySelector(".ha-count").textContent = (st.i + 1).toLocaleString() + " / " + steps.length.toLocaleString();
      onShow(steps[st.i], st.i);
      if (st.i === steps.length - 1) st.stop();
    };
    root.addEventListener("click", e => {
      const b = e.target.closest("[data-ha]"); if (!b) return;
      const k = b.dataset.ha;
      if (k === "prev") { st.stop(); st.go(st.i - 1); }
      else if (k === "next") { st.stop(); st.go(st.i + 1); }
      else if (k === "auto") {
        if (st.timer) return st.stop();
        if (st.i >= steps.length - 1) st.go(0);
        b.textContent = t("pause"); b.setAttribute("aria-pressed", "true");
        st.timer = setInterval(() => st.go(st.i + 1), (Number(t("step_seconds")) || 6) * 1000);
      }
    });
    return st;
  }

  /* ---------- Play in 2D on the main map ---------- */
  let player = null, playReq = 0;
  function stopPlayer() {
    playReq++;
    if (!player) return;
    player.st.stop();
    A.map.removeLayer(player.group);
    if (player.mark) A.map.removeLayer(player.mark);
    player.el.remove(); player = null;
    A.solo(false);
  }
  function play(id, given) {
    const it = given ? given.it : byId.get(id); if (!it) return;
    const v = given ? given.v : view(it);
    closeDetail(true);
    stopPlayer();
    A.beforePlay && A.beforePlay();
    const req = playReq;
    return (given ? Promise.resolve(given.steps) : ensure(it)).catch(() => []).then(all => {
      if (req !== playReq) return;
      const steps = given ? all : stepsFor(v, all);
      const el = document.createElement("div");
      el.className = "ha-player"; el.id = "ha-player"; el.setAttribute("role", "region"); el.setAttribute("aria-label", v.title);
      el.dataset.haLayer = it.id;
      el.innerHTML = '<div class="ha-player-head"><span class="ha-player-name">' + esc(v.title) + '</span><span class="ha-count" aria-live="polite"></span><button type="button" class="ha-x" data-ha="close" aria-label="' + esc(t("close")) + '">×</button></div><div class="ha-step"></div><div class="ha-player-foot">' + controls() + '<button type="button" class="btn" data-ha="read">' + esc(t("read")) + "</button></div>";
      A.playerHost().appendChild(el);
      A.solo(true);
      const group = L.layerGroup().addTo(A.map);
      const P = player = { el, group, mark: null, it };
      const d = drawPins(group, steps, i => { P.st.stop(); P.st.go(i); }, it.o.order === "route");
      P.st = stepper(el, steps, s => {
        el.querySelector(".ha-step").innerHTML = stepBody(s, it);
        el.dataset.haStep = s.link || "";
        if (hasPos(s)) {
          const ll = [s.lat, d.X(s)];
          P.mark = ring(A.map, P.mark, ll);
          const zz = Math.max(4, Math.min(8, P.zoom + 1));
          // Keep the active pin in the open part of the map above the step card.
          const lift = Math.min(el.offsetHeight, A.map.getSize().y * 0.6) / 2;
          A.map.setView(A.map.unproject(A.map.project(ll, zz).add([0, lift]), zz), zz, { animate: false });
        }
      });
      el.addEventListener("click", e => {
        const b = e.target.closest("[data-ha]"); if (!b) return;
        if (b.dataset.ha === "close") stopPlayer();
        if (b.dataset.ha === "read") { P.st.stop(); const s = steps[P.st.i]; if (given && s) A.openEntry(s.link); else open(it.id, P.st.i); }
      });
      A.scrollToMap();
      A.map.invalidateSize({ pan: false });
      fit(A.map, d.pts); P.zoom = A.map.getZoom();
      if (!steps.length) { el.querySelector(".ha-step").innerHTML = "<p>" + esc(t("empty")) + "</p>"; el.querySelector(".ha-controls").hidden = true; return; }
      P.st.go(given ? given.at || 0 : 0);
    });
  }
  function playEntries(title, entries, at, id) {
    const it = { id: id || "timeline", title, o: {} };
    return play(null, { it, v: { it, title }, at: at || 0, steps: entries.map(e => mkStep(e.date, e.title, e.location, e.lat, e.lon, e[A.textKey], "", "", e.id)) });
  }
  /* The group an ordinary entry is played with: its own era in the current view,
   * or the featured section its card sits in. */
  function scope(id, shown, section) {
    let pool = shown.some(e => e.id === id) ? shown : Array.from(entriesById.values());
    const e = pool.find(x => x.id === id);
    if (!e) return null;
    const inView = pool === shown;
    let group, name;
    if (section) { group = pool.filter(x => x.cats.includes(section.cat)); name = section.title; }
    else { group = pool.filter(x => x.era === e.era); name = ((A.eras || [])[e.era] || {}).name || t("timeline"); }
    const who = inView ? (filter.country || "") : "";
    return { title: [who, name].filter(Boolean).join(" · "), list: group, at: group.indexOf(e) };
  }
  function playEntry(id, shown, section) {
    if (byId.has(id)) return play(id);
    const s = scope(id, shown, section);
    return s ? playEntries(s.title, s.list, s.at, id) : null;
  }

  /* ---------- detail window ---------- */
  let D = null;
  function closeDetail(quiet) {
    if (!D) return;
    const d = D; D = null;
    if (d.st) d.st.stop();
    if (d.map) d.map.remove();
    d.el.remove();
    document.documentElement.classList.remove("ha-lock");
    if (!quiet && d.back && document.contains(d.back)) d.back.focus({ preventScroll: true });
  }
  function linkChip(id) {
    const it = byId.get(id), e = !it && entriesById.get(id);
    if (!it && !e) return "";
    return '<button type="button" class="ha-chip" ' + (it ? 'data-ha-open="' : 'data-ha-entry="') + esc(id) + '">' + esc(it ? it.title : e.title) + "</button>";
  }
  function open(id, at) {
    const it = byId.get(id); if (!it) return false;
    const v = view(it);
    const back = D ? D.back : document.activeElement;
    closeDetail(true);
    if (player) player.st.stop();
    const el = document.createElement("div");
    el.className = "ha-modal";
    const parent = it.parent && byId.get(it.parent);
    const rel = it.related.map(linkChip).join("");
    const inv = Array.from(it.inv.entries()).map(([c, x]) => "<li><b>" + esc(c) + ":</b> " + esc(x.date) + "</li>").join("");
    const kids = it.children.map(k => view(k)).sort(byDate);
    const paras = it.summary.split(/\n\s*\n/).filter(Boolean).map(p => "<p>" + esc(p) + "</p>").join("");
    const toggle = it.legacy && A.toggle ? '<button type="button" class="btn" data-ha="toggle">' + esc(A.isOn(it.id) ? t("hide") : t("show")) + "</button>" : "";
    el.innerHTML = '<section class="ha-dialog" role="dialog" aria-modal="true" aria-labelledby="ha-title" data-ha-item="' + esc(it.id) + '">' +
      '<header class="ha-dialog-head"><div><p class="ha-kicker">' + esc([v.date, it.location].filter(Boolean).join(" · ")) + '</p><h2 id="ha-title">' + esc(v.title) + '</h2></div><button type="button" class="ha-x" data-ha="close" aria-label="' + esc(t("close")) + '">×</button></header>' +
      '<div class="ha-dialog-body">' +
      '<div class="detail-actions ha-actions"><button type="button" class="btn" data-ha-play="' + esc(it.id) + '">' + esc(t("play")) + '</button><a class="btn primary" href="' + esc(globeUrl(it)) + '">' + esc(t("globe")) + "</a>" + toggle + launch(v) + "</div>" +
      (parent ? '<p class="ha-parent">' + esc(t("part_of")) + " " + linkChip(parent.id) + "</p>" : "") +
      '<div class="ha-stage"><div class="ha-mapbox"><div class="ha-map" role="application" aria-label="' + esc(t("map") + ": " + v.title) + '"></div><button type="button" class="btn ha-fit" data-ha="fit">' + esc(t("fit")) + "</button></div>" +
      '<div class="ha-side"><div class="ha-side-top"><span class="ha-count" aria-live="polite"></span>' + controls() + '</div><div class="ha-step" aria-live="polite"></div><ol class="ha-list" aria-label="' + esc(t("timeline")) + '"></ol></div></div>' +
      (kids.length ? '<h3 class="ha-h">' + esc(t("inside")) + '</h3><div class="cards ha-grid ha-sub" data-n="' + kids.length + '">' + kids.map(k => card(k.it, k)).join("") + "</div>" : "") +
      '<div class="ha-about"><figure>' + '<img src="' + esc(it.image) + '" alt="' + esc(v.title) + '" width="800" height="500">' + (it.credit ? "<figcaption>" + esc(it.credit) + "</figcaption>" : "") + "</figure><div>" + paras +
      '<div class="ha-chips">' + it.countries.map(c => '<button type="button" class="ha-chip" data-ha-country="' + esc(c) + '">' + esc(c) + "</button>").join("") + "</div></div></div>" +
      (it.details.length || inv ? '<dl class="ha-details">' + it.details.map(d => "<div><dt>" + esc(d[0]) + "</dt><dd>" + esc(d[1]).replace(/\n/g, "<br>") + "</dd></div>").join("") + (inv ? "<div><dt>" + esc(t("involvement")) + "</dt><dd><ul>" + inv + "</ul></dd></div>" : "") + "</dl>" : "") +
      (rel ? '<h3 class="ha-h">' + esc(t("related")) + '</h3><div class="ha-chips">' + rel + "</div>" : "") +
      "</div></section>";
    document.body.appendChild(el);
    document.documentElement.classList.add("ha-lock");
    const d = D = { el, back, it };
    el.addEventListener("click", e => {
      if (e.target === el) return closeDetail();
      const b = e.target.closest("[data-ha]"); if (!b) return;
      if (b.dataset.ha === "close") closeDetail();
      if (b.dataset.ha === "toggle") Promise.resolve(A.toggle(it.id)).then(() => { b.textContent = A.isOn(it.id) ? t("hide") : t("show"); });
    });
    el.querySelector(".ha-x").focus({ preventScroll: true });
    const mapEl = el.querySelector(".ha-map");
    d.map = L.map(mapEl, { zoomControl: true, attributionControl: false, minZoom: 1, maxZoom: 18, preferCanvas: true, worldCopyJump: true });
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 18 }).addTo(d.map);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", { maxZoom: 18 }).addTo(d.map);
    const c = center(it);
    d.map.setView(isFinite(c[0]) ? c : [25, 10], isFinite(c[0]) ? 4 : 1);
    ensure(it).catch(() => []).then(all => {
      if (D !== d) return;
      const steps = stepsFor(v, all);
      const box = el.querySelector(".ha-step"), ol = el.querySelector(".ha-list");
      if (!steps.length) { box.innerHTML = "<p>" + esc(t("empty")) + "</p>"; el.querySelector(".ha-side-top").hidden = true; return; }
      const group = L.layerGroup().addTo(d.map);
      const pins = drawPins(group, steps, i => { d.st.stop(); d.st.go(i, true); }, it.o.order === "route");
      fit(d.map, pins.pts);
      const z = d.map.getZoom();
      const shownList = steps.slice(0, 400);
      ol.innerHTML = shownList.map((s, i) => '<li><button type="button" data-i="' + i + '"><span>' + esc(s.date || t("undated")) + "</span>" + esc(s.title) + "</button></li>").join("");
      let mark = null, cur = null;
      d.st = stepper(el.querySelector(".ha-stage"), steps, (s, i) => {
        box.innerHTML = stepBody(s, it) + (s.link && entriesById.has(s.link) ? '<button type="button" class="ha-chip" data-ha-entry="' + esc(s.link) + '">' + esc(t("read")) + "</button>" : "");
        if (cur) cur.removeAttribute("aria-current");
        cur = ol.children[i] && ol.children[i].firstChild;
        if (cur) { cur.setAttribute("aria-current", "step"); ol.scrollTop = Math.max(0, cur.parentNode.offsetTop - ol.clientHeight / 2 + 20); }
        if (hasPos(s)) {
          const ll = [s.lat, pins.X(s)];
          mark = ring(d.map, mark, ll);
          if (d.moved) d.map.setView(ll, Math.max(z, Math.min(8, z + 1)), { animate: false });
        }
        d.moved = true;
      });
      ol.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) { d.st.stop(); d.st.go(Number(b.dataset.i)); } });
      el.querySelector(".ha-fit").addEventListener("click", () => fit(d.map, pins.pts));
      d.st.go(at || 0);
    });
    return true;
  }

  let bound = false;
  function bind() {
    if (bound) return; bound = true;
    document.addEventListener("click", e => {
      const b = e.target.closest && e.target.closest("[data-ha-open],[data-ha-play],[data-ha-more],[data-ha-entry],[data-ha-country]");
      if (!b) return;
      const ds = b.dataset;
      if (ds.haOpen) open(ds.haOpen);
      else if (ds.haPlay) play(ds.haPlay);
      else if (ds.haMore) { expanded.has(ds.haMore) ? expanded.delete(ds.haMore) : expanded.add(ds.haMore); render(filter); }
      else if (ds.haEntry) { closeDetail(true); A.openEntry(ds.haEntry); }
      else if (ds.haCountry) { closeDetail(true); A.chooseCountry(ds.haCountry); }
    });
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape" || !D || document.body.classList.contains("sp-open")) return;
      e.stopPropagation(); closeDetail();
    }, true);
  }

  /* Items offered in the Presentation Mode picker. */
  function pickerData() {
    return Promise.race([ready, new Promise(r => setTimeout(() => r(null), 8000))]).then(a => {
      if (!a) return { categories: [], items: [], taken: new Set() };
      const cats = sections.map(s => ({ id: "ha-" + s.id, title: s.title, color: "#fbbf24" }));
      const out = items.map(it => view(it, "")).sort(byDate).map(v => {
        const it = v.it, s = sectionOf(it), c = center(it);
        return { id: it.id, title: it.title, date: it.date, desc: excerpt(it.summary), category: s ? "ha-" + s.id : "", categoryLabel: s ? s.title : "", badge: it.o.badge || t("badge"), color: "#fbbf24", image: it.image, lat: c[0], lon: c[1], zoom: 5, location: it.location || it.countries.slice(0, 3).join(", "), meta: [], searchText: it.countries.join(" "), globeUrl: globeUrl(it), points: (it.steps || []).filter(hasPos).slice(0, 180).map(p => ({ lat: p.lat, lon: p.lon, label: esc(p.title) })) };
      });
      const entries = Array.from(entriesById.values()).map(e0 => {
        const e = entryView(e0, filter.country);
        return Object.assign({}, e, { _desc: e._atlas && e._atlas.summary ? e._atlas.summary : e[A.textKey], _globe: A.globe(e) });
      });
      out.forEach(x => {
        const stored = byId.get(x.id) ? view(byId.get(x.id), "").start : null;
        x._timelineStart = displayedStart(x.date, stored);
      });
      out.sort((a, b) => {
        const ay = dated(a._timelineStart) ? Number(a._timelineStart) : Infinity, by = dated(b._timelineStart) ? Number(b._timelineStart) : Infinity;
        return ay === by ? 0 : ay < by ? -1 : 1;
      });
      const timelineEntries = entries.map(timelineEntry).sort(cmpEntry);
      return { categories: cats, items: out, taken: new Set(items.map(i => i.id)), entries: timelineEntries, eras: A.eras };
    });
  }

  /* Presentation picker: layer cards and entries together, divided only by era. */
  function presentationTimeline(layers, pickerItems, eras) {
    const cats = eras.map(er => ({ id: er.id, title: er.name + " (" + er.range + ")", color: "#e2b857" }));
    const entryIds = new Map(Array.from(entriesById.values()).map(e => {
      const v = timelineEntry(entryView(e, filter.country));
      return [e.id, v];
    }));
    const ordered = [];
    layers.forEach(x => {
      const it = byId.get(x.id);
      let y = x._timelineStart;
      if (!dated(y) && it) y = cardStart(it, view(it, ""));
      ordered.push(Object.assign({}, x, { year: dated(y) ? Number(y) : null }));
    });
    pickerItems.forEach(x => {
      if ((x.id.startsWith("dis-") || x.id.startsWith("khz-")) && !entryIds.has(x.id)) {
        const original = x.id.slice(x.id.indexOf("-") + 1);
        if (entryIds.has(original)) return;
      }
      const e = entryIds.get(x.id);
      ordered.push(Object.assign({}, x, { year: e ? e.year : displayedStart(x.date, null) }));
    });
    ordered.forEach((x, n) => { x._n = n; });
    ordered.sort(cmpEntry);
    ordered.forEach(x => {
      const i = dated(x.year) ? eraOf(Number(x.year)) : Math.max(0, eras.length - 1);
      const er = eras[i];
      if (er) {
        x.category = er.id;
        x.categoryLabel = er.name;
      }
    });
    return { categories: cats, items: ordered };
  }

  const api = { presentationTimeline, load, setup, render, merge, card, open, play, playEntries, playEntry, scope, entryDetail, viewpoints, layerCfg, setting, canon, aliasFor: c => aliasText.get(c) || "", resolve: id => absorbed.get(id) || id, color: (k, d) => color(S[k], d), list: k => list(S[k]), stopPlayer, closeDetail, countries, catCount, quick, pickerData, displayedStart, dateKey, yearOf, label: t, has: id => byId.has(id), get: id => byId.get(id), categories: () => categories, playing: () => !!player, view: (id, c) => view(byId.get(id), c), steps: (id, c) => { const v = view(byId.get(id), c); return ensure(v.it).then(s => stepsFor(v, s)); }, all: () => items.slice(), siteKey };
  window.GSHistoryAtlas = api;
})();
