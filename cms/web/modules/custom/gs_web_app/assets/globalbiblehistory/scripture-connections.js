/* Scripture Connections: interactive cross-reference chart for the globalbiblehistory.app Website View.
 * Content, wording, colors and datasets come from Drupal (drupalSettings.gsScriptureConnections).
 * The values in DEFAULTS are fallbacks only. */
(function () {
'use strict';

var cfg = window.drupalSettings && window.drupalSettings.gsScriptureConnections;
if (!cfg || !cfg.id || !cfg.dataset) return;

var DEFAULTS = {"footer":"{chapters} Chapters • {links} connections • {hint}","reset":"Reset view","zoom_in":"Zoom in","zoom_out":"Zoom out","fit":"Fit","chart_full":"Full screen chart","choose_book":"Book","choose_chapter":"Chapter","choose_verse":"Verse","all_chapters":"Whole book","all_verses":"Whole chapter","kind_book":"Book","kind_chapter":"Chapter","kind_verse":"Verse","kind_link":"Connection","linked":"linked to {ref}","count":"{n} connections","count_one":"1 connection","links_heading":"All connections ({n})","empty":"No connections here for this filter.","prev_chapter":"Previous chapter","next_chapter":"Next chapter","open_ref":"Explore {ref}","back":"Back","more":"Read {n} more verses","less":"Show less","show_more":"Show more connections","minimize":"Minimize","restore":"Restore","fullscreen":"Full Screen","close":"Close Details","resize":"Drag to resize","not_found":"No book or verse matches “{q}”. Try Isaiah 53:5 or John 3.","version":"KJV","chart_label":"Interactive chart of cross-references between the chapters of the Bible","loading":"Drawing connections…","source_tag":"Treasury of Scripture Knowledge","prophecy_tag":"Prophecy","overview_title":"The Whole Bible Connected","overview_text":"This chart joins all {chapters} chapters of the Bible with {links} cross-references. Each arc links two chapters that point to each other, and brighter arcs hold more connections. Select any chapter on the chart to explore it.","stops_meta":"{n} connections","present_label":"Chart","present_eyebrow":"Interactive Chart","present_hint":"Select a chapter or an arc on the chart, or choose any stop.","top_links":"Strongest connections","busy":"Drawing…"};
var FALLBACK_PALETTE = ["#7c4dff","#3b6cff","#14b8d4","#3ccf6e","#c8d62e","#f5a623","#f26b21","#e8322e"];
var LABELS = Object.assign({}, DEFAULTS, cfg.labels || {});

function t(k, vars) {
  var s = String(LABELS[k] != null ? LABELS[k] : k);
  return vars ? s.replace(/\{(\w+)\}/g, function (m, n) { return vars[n] != null ? vars[n] : m; }) : s;
}
function plain(s) { return String(s == null ? '' : s).replace(/(?:https?:\/\/|www\.)\S+/gi, '').trim(); }
function esc(s) { return plain(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function fmt(n) { return Number(n).toLocaleString('en-US'); }
function local(u) { return typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : ''; }
function hex(c, d) { return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(c || '') ? c : d; }
function rgb(c) {
  c = c.slice(1); if (c.length === 3) c = c.replace(/./g, '$&$&');
  var n = parseInt(c, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
var PALETTE = (Array.isArray(cfg.palette) ? cfg.palette : []).filter(function (c) { return hex(c, ''); });
if (PALETTE.length < 2) PALETTE = FALLBACK_PALETTE;
var GOLD = hex(cfg.highlight, '#f6c453'), BARC = hex(cfg.bars, '#aab4c5'), GOLDRGB = rgb(GOLD);

function countText(n) { return n === 1 ? t('count_one') : t('count', { n: fmt(n) }); }

/* ---------- Catalog ---------- */
function addTo(cat) {
  if (!cat || !cat.layers || !Array.isArray(cat.categories)) return cat;
  var find = function (id) { return cat.categories.filter(function (c) { return c.id === id; })[0]; };
  var c = find(cfg.category) || find('bible-study-tools') || cat.categories[0];
  if (!c) return cat;
  cat.layers[cfg.id] = { id: cfg.id, name: plain(cfg.title), category: c.id, sub: plain(cfg.sub), desc: plain(cfg.summary), color: GOLD, credit: '', kind: 'bible-tools', webOnly: true };
  cat.categories.forEach(function (x) { var i = x.layers ? x.layers.indexOf(cfg.id) : -1; if (i >= 0) x.layers.splice(i, 1); });
  var pos = cfg.position > 0 ? Math.min(cfg.position - 1, c.layers.length) : c.layers.length;
  c.layers.splice(pos, 0, cfg.id);
  if (local(cfg.picture)) {
    cat.panelImages = cat.panelImages || {};
    cat.panelImages[cfg.id] = [{ src: local(cfg.picture), title: plain(cfg.title), ref: '', caption: '' }];
  }
  return cat;
}

/* ---------- Data ---------- */
var loading = null, D = null, kjvLoading = null, KJV = null;

function fetchJson(u) {
  return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('Could not load data (' + r.status + ')'); return r.json(); });
}
function loadKjv() {
  if (!kjvLoading) {
    var p = local(cfg.kjv) ? fetchJson(cfg.kjv) : window.BibleReader.get('/bible-release3/data/kjv.json');
    kjvLoading = p.then(function (doc) {
      var out = [];
      doc.books.forEach(function (b) { b[2].forEach(function (ch) { for (var i = 0; i < ch.length; i++) out.push(String(ch[i]).replace(/\s+([,;:.?!])/g, '$1')); }); });
      KJV = out; return out;
    }).catch(function (e) { kjvLoading = null; throw e; });
  }
  return kjvLoading;
}

function linkTable(n, from, to, len) {
  var m = from.length, off = new Int32Array(n + 1), roff = new Int32Array(n + 1), rev = new Int32Array(m), i;
  for (i = 0; i < m; i++) { off[from[i] + 1]++; roff[to[i] + 1]++; }
  for (i = 0; i < n; i++) { off[i + 1] += off[i]; roff[i + 1] += roff[i]; }
  var cur = roff.slice(0, n);
  for (i = 0; i < m; i++) rev[cur[to[i]]++] = i;
  return { n: m, from: from, to: to, len: len, off: off, roff: roff, rev: rev, views: {} };
}

var ALIASES = { psalm: 'psalms', psa: 'psalms', pss: 'psalms', ps: 'psalms', 'song of songs': 'song of solomon', 'song': 'song of solomon', sos: 'song of solomon', canticles: 'song of solomon', revelations: 'revelation', rev: 'revelation', mt: 'matthew', matt: 'matthew', mk: 'mark', lk: 'luke', jn: 'john', jhn: 'john', jas: 'james', jam: 'james', phil: 'philippians', phlm: 'philemon', jdg: 'judges', deut: 'deuteronomy', gen: 'genesis', ex: 'exodus', exo: 'exodus', exod: 'exodus', rom: 'romans', heb: 'hebrews', eph: 'ephesians', gal: 'galatians' };
function norm(s) {
  s = String(s || '').toLowerCase().replace(/[–—]/g, '-').replace(/(\d)\.(\d)/g, '$1:$2').replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
  return s.replace(/^(?:first|i) (?=[a-z]{2})/, '1 ').replace(/^(?:second|ii) (?=[a-z]{2})/, '2 ').replace(/^(?:third|iii) (?=[a-z]{2})/, '3 ').replace(/^([123])(?=[a-z])/, '$1 ');
}
function findBook(q) {
  q = norm(q); if (!q) return -1;
  if (ALIASES[q]) q = ALIASES[q];
  var bs = D.books, pre = -1;
  for (var i = 0; i < bs.length; i++) {
    var n = bs[i].key;
    if (n === q || bs[i].akey === q) return i;
    if (pre < 0 && q.length >= 2 && n.indexOf(q) === 0) pre = i;
  }
  return pre;
}
function parse(q) {
  var s = norm(q), m = /^((?:[123] )?[a-z' ]+?)\s*(\d+)?(?:\s*[: ]\s*(\d+))?(?:\s*-\s*(?:(\d+):)?(\d+))?$/.exec(s);
  if (!m) return null;
  var b = findBook(m[1]); if (b < 0) return null;
  var bk = D.books[b], c = m[2] ? +m[2] : 0, v = m[3] ? +m[3] : 0;
  if (!c) return { kind: 'book', b: b };
  if (bk.n === 1 && !v && m[2]) { v = c; c = 1; }
  if (c < 1 || c > bk.n) return null;
  var ch = bk.c0 + c - 1;
  if (!v) return { kind: 'chapter', b: b, c: ch };
  if (v < 1 || v > D.vc[ch]) return null;
  var vi = D.v0[ch] + v - 1, end = vi;
  if (m[5]) {
    var c2 = m[4] ? bk.c0 + (+m[4]) - 1 : ch, v2 = +m[5];
    if (c2 >= ch && c2 < bk.c0 + bk.n && v2 >= 1) end = Math.max(vi, D.v0[c2] + Math.min(v2, D.vc[c2]) - 1);
  }
  return { kind: 'verse', b: b, c: ch, v: vi, len: end - vi + 1 };
}

function decode(doc, full) {
  if (!doc || doc.format !== 'scripture-connections' || !Array.isArray(doc.books) || (typeof doc.refs !== 'string' && !Array.isArray(doc.links))) throw new Error('Invalid cross-reference dataset');
  var books = [], vc = [], v0 = [], cb = [], cn = [], nC = 0, nV = 0;
  doc.books.forEach(function (b, i) {
    books.push({ name: String(b[0]), abbr: String(b[1] || b[0]), key: norm(b[0]), akey: norm(b[1] || b[0]), c0: nC, n: b[2].length, v0: nV });
    b[2].forEach(function (k, j) { vc.push(k); v0.push(nV); cb.push(i); cn.push(j + 1); nC++; nV += k; });
    books[i].nv = nV - books[i].v0;
  });
  v0.push(nV);
  var vch = new Uint16Array(nV);
  for (var c = 0; c < nC; c++) vch.fill(c, v0[c], v0[c + 1]);
  var bin = atob(doc.refs || ''), bytes = new Uint8Array(bin.length), i;
  for (i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  var p = 0, rd = function () { var r = 0, sh = 0, x; do { x = bytes[p++]; r |= (x & 127) << sh; sh += 7; } while (x & 128 && p < bytes.length); return r; };
  var cap = Math.min(doc.count || 0, bytes.length) || bytes.length;
  var F = new Uint16Array(cap), T = new Uint16Array(cap), L = new Uint16Array(cap), m = 0;
  for (var v = 0; v < nV && p < bytes.length; v++) {
    var k = rd(), prev = 0;
    while (k-- > 0 && p < bytes.length && m < cap) {
      var d = rd(), len = d & 1 ? rd() : 1; prev += d >> 1;
      if (prev < nV) { F[m] = v; T[m] = prev; L[m] = Math.max(1, Math.min(len, nV - prev)); m++; }
    }
  }
  D = { books: books, vc: vc, v0: v0, cb: cb, cn: cn, vch: vch, nC: nC, nV: nV, maxV: Math.max.apply(null, vc) };
  D.ntC = books[39] ? books[39].c0 : nC; D.ntV = D.v0[D.ntC];
  // Editors may also supply readable links: "Isaiah 53:5 => 1 Peter 2:24".
  var extra = [], had = {};
  (Array.isArray(doc.links) ? doc.links : []).forEach(function (line) {
    var pr = String(line).split(/\s*(?:=>|->|→)\s*/), a = pr.length === 2 && parse(pr[0]), b = a && parse(pr[1]);
    if (!a || !b || a.kind !== 'verse' || b.kind !== 'verse' || a.v === b.v || had[a.v + ':' + b.v]) return;
    had[a.v + ':' + b.v] = 1; extra.push([a.v, b.v, b.len]);
  });
  if (extra.length) {
    var allRows = [];
    for (i = 0; i < m; i++) if (!had[F[i] + ':' + T[i]]) allRows.push([F[i], T[i], L[i]]);
    allRows = allRows.concat(extra).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
    F = Uint16Array.from(allRows, function (r) { return r[0]; }); T = Uint16Array.from(allRows, function (r) { return r[1]; }); L = Uint16Array.from(allRows, function (r) { return r[2]; }); m = allRows.length;
  }
  D.all = linkTable(nV, F.subarray(0, m), T.subarray(0, m), L.subarray(0, m));
  // Prophecy pairs from the CMS.
  var rows = [], seen = {}, featured = {};
  ((full && full.prophecies) || []).forEach(function (line) {
    var bar = line.indexOf('|'), pair = (bar < 0 ? line : line.slice(0, bar)).split(/\s*(?:=>|->|→)\s*/);
    if (pair.length !== 2) return;
    var a = parse(pair[0]), b = parse(pair[1]);
    if (!a || !b || a.kind === 'book' || b.kind === 'book') return;
    [a, b].forEach(function (x) { if (x.kind === 'chapter') { x.v = D.v0[x.c]; x.len = D.vc[x.c]; } });
    var key = a.v + ':' + b.v; if (seen[key]) return; seen[key] = 1;
    rows.push([a.v, b.v, b.len, bar < 0 ? '' : line.slice(bar + 1).trim()]);
    featured[a.v * 65536 + b.v] = featured[b.v * 65536 + a.v] = rows.length;
  });
  rows.sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
  D.proph = linkTable(nV, Uint16Array.from(rows, function (r) { return r[0]; }), Uint16Array.from(rows, function (r) { return r[1]; }), Uint16Array.from(rows, function (r) { return r[2]; }));
  D.proph.topic = rows.map(function (r) { return r[3]; });
  D.featured = featured;
  return D;
}
function load() {
  if (!loading) {
    loadKjv().catch(function () {});
    loading = Promise.all([fetchJson(local(cfg.dataset)), cfg.prophecies ? cfg : fetchJson(local(cfg.prophecyUrl))])
      .then(function (r) { return decode(r[0], r[1]); })
      .catch(function (e) { loading = null; throw e; });
  }
  return loading;
}

/* A view is the set of links under one filter, grouped into chapter pairs. */
function getView(filter, book) {
  var tab = filter === 'proph' ? D.proph : D.all, key = filter === 'book' ? 'b' + book : filter;
  if (tab.views[key]) return tab.views[key];
  var lo = 0, hi = D.nV, test;
  if (filter === 'otnt') test = function (i) { return (tab.from[i] < D.ntV) !== (tab.to[i] < D.ntV); };
  else if (filter === 'book') { lo = D.books[book].v0; hi = lo + D.books[book].nv; test = function (i) { var a = tab.from[i], b = tab.to[i]; return (a >= lo && a < hi) || (b >= lo && b < hi); }; }
  else test = function () { return true; };
  var nC = D.nC, grid = new Uint16Array(nC * nC), links = 0, i, a, b;
  for (i = 0; i < tab.n; i++) {
    if (!test(i)) continue;
    links++;
    a = D.vch[tab.from[i]]; b = D.vch[tab.to[i]];
    if (a !== b) grid[a < b ? a * nC + b : b * nC + a]++;
  }
  var A = [], B = [], N = [], per = new Uint32Array(nC);
  for (a = 0; a < nC; a++) for (b = a + 1; b < nC; b++) { var g = grid[a * nC + b]; if (g) { A.push(a); B.push(b); N.push(g); per[a] += g; per[b] += g; } }
  var view = { key: key, filter: filter, book: book, tab: tab, test: test, links: links, n: A.length, A: Uint16Array.from(A), B: Uint16Array.from(B), N: Uint16Array.from(N), per: per };
  if (filter === 'book') Object.keys(tab.views).forEach(function (k) { if (k[0] === 'b') delete tab.views[k]; });
  tab.views[key] = view;
  return view;
}

function selRange(s) {
  if (s.kind === 'book') { var b = D.books[s.b]; return [b.v0, b.v0 + b.nv]; }
  if (s.kind === 'chapter') return [D.v0[s.c], D.v0[s.c + 1]];
  return [s.v, s.v + 1];
}
/* Every link touching a selection, each pair once. */
function linksOf(view, s) {
  var tab = view.tab, r = selRange(s), out = [], v, j, i;
  for (v = r[0]; v < r[1]; v++) {
    for (i = tab.off[v]; i < tab.off[v + 1]; i++) if (view.test(i)) out.push({ i: i, a: v, b: tab.to[i], len: tab.len[i] });
    for (j = tab.roff[v]; j < tab.roff[v + 1]; j++) {
      i = tab.rev[j]; var f = tab.from[i];
      if ((f >= r[0] && f < r[1]) || !view.test(i)) continue;
      var dup = false;
      for (var k = tab.off[v]; k < tab.off[v + 1]; k++) if (tab.to[k] === f) { dup = true; break; }
      if (!dup) out.push({ i: i, a: v, b: f, len: 1 });
    }
  }
  if (!tab.topic) {
    out.forEach(function (l) { l.f = D.featured[l.a * 65536 + l.b] || 0; });
    out.sort(function (x, y) { return (x.f || 1e9) - (y.f || 1e9) || x.a - y.a || x.b - y.b; });
  }
  return out;
}
function ref(v, len) {
  var c = D.vch[v], b = D.cb[c], s = (b === 18 ? 'Psalm' : D.books[b].name) + ' ' + D.cn[c] + ':' + (v - D.v0[c] + 1);
  if (len > 1) { var e = v + len - 1, c2 = D.vch[e]; if (D.cb[c2] === b) s += '–' + (c2 !== c ? D.cn[c2] + ':' : '') + (e - D.v0[c2] + 1); }
  return s;
}
function chRef(c) { var b = D.cb[c]; return D.books[b].n === 1 ? D.books[b].name : (b === 18 ? 'Psalm' : D.books[b].name) + ' ' + D.cn[c]; }
function selRef(s) { return s.kind === 'book' ? D.books[s.b].name : s.kind === 'chapter' ? chRef(s.c) : ref(s.v); }
function selOf(v) { var c = D.vch[v]; return { kind: 'verse', b: D.cb[c], c: c, v: v }; }
function chSel(c) { return { kind: 'chapter', b: D.cb[c], c: c }; }
function same(a, b) { return !!a && !!b && a.kind === b.kind && a.b === b.b && (a.kind === 'book' || a.c === b.c) && (a.kind !== 'verse' || a.v === b.v); }
function inSel(s, c) { return !!s && (s.kind === 'book' ? D.cb[c] === s.b : s.c === c); }

/* ---------- Rendering ---------- */
var RAMP = (function () {
  var stops = PALETTE.map(rgb), out = [];
  for (var i = 0; i < 64; i++) {
    var x = i / 63 * (stops.length - 1), j = Math.min(stops.length - 2, Math.floor(x)), f = x - j;
    out.push([0, 1, 2].map(function (k) { return stops[j][k] + (stops[j + 1][k] - stops[j][k]) * f; }));
  }
  return out;
})();
function distT(d) { return Math.min(1, Math.pow(d / (D.nC * 0.85), 0.8)); }
function distColor(d) { var c = RAMP[Math.round(distT(d) * 63)]; return 'rgb(' + c.map(Math.round).join(',') + ')'; }
/* Additive rasterizer for dense chart layers: every arc adds light to a shared buffer. */
var RINGS = [], RING_AT = new Uint8Array(4097);
for (var rn = 4; rn <= 4400; rn = Math.ceil(rn * 1.12) + 1) {
  var rc0 = new Float64Array(rn), rs0 = new Float64Array(rn);
  for (var ri = 0; ri < rn; ri++) { var an = Math.PI * (ri + 0.5) / rn; rc0[ri] = -Math.cos(an); rs0[ri] = Math.sin(an); }
  RINGS.push({ n: rn, c: rc0, s: rs0 });
}
for (var rq = 0, rj = 0; rq <= 4096; rq++) { while (RINGS[rj].n < rq) rj++; RING_AT[rq] = rj; }
function Accum(W, H) { this.W = W; this.H = H; this.buf = new Float32Array((W + 2) * (H + 2) * 4); }
Accum.prototype.arcs = function (v, i, end, xoff, sx, base, k, st) {
  var W = this.W, P = W * 4, buf = this.buf, A = v.A, B = v.B, N = v.N, WT = st.wt, CT = st.ct, CO = st.co, lim = W - 1, sparse = st.sparse;
  for (; i < end; i++) {
    var cnt = N[i];
    if (cnt < st.lo || cnt > st.hi) continue;
    var a = A[i], b = B[i], x0 = xoff + a * sx, x1 = xoff + b * sx;
    if (x1 < 0 || x0 >= lim) continue;
    var rx = (x1 - x0) * 0.5, ry = Math.max(1.5, rx * k), cx = x0 + rx, len = (rx + ry) * 1.8;
    var want = sparse ? Math.max(6, len / sparse) : len, R = RINGS[RING_AT[want > 4096 ? 4096 : want | 0]], n = R.n, rc = R.c, rs = R.s;
    var w = WT[cnt < 255 ? cnt : 255] * len / n, o3 = CT[b - a] * 3, r = CO[o3] * w, g = CO[o3 + 1] * w, bl = CO[o3 + 2] * w, s, x, y, o;
    var inside = x0 >= 0 && x1 < lim && ry < base;
    if (sparse) ry *= 1 - (((i * 40503) & 255) / 256) / n;
    if (inside && !sparse) {
      for (s = 0; s < n; s++) {
        y = base - rs[s] * ry; var yi = y | 0, f = y - yi, h = 1 - f;
        o = yi * P + (((cx + rc[s] * rx + 0.5) | 0) << 2);
        buf[o] += r * h; buf[o + 1] += g * h; buf[o + 2] += bl * h;
        buf[o + P] += r * f; buf[o + P + 1] += g * f; buf[o + P + 2] += bl * f;
      }
    } else if (inside) {
      for (s = 0; s < n; s++) {
        o = ((base - rs[s] * ry + 0.5) | 0) * P + (((cx + rc[s] * rx + 0.5) | 0) << 2);
        buf[o] += r; buf[o + 1] += g; buf[o + 2] += bl;
      }
    } else {
      for (s = 0; s < n; s++) {
        x = cx + rc[s] * rx; if (x < 0 || x >= lim) continue;
        y = base - rs[s] * ry; if (y < 0) continue;
        o = ((y + 0.5) | 0) * P + (((x + 0.5) | 0) << 2);
        buf[o] += r; buf[o + 1] += g; buf[o + 2] += bl;
      }
    }
  }
};
Accum.prototype.paint = function (ctx, exposure, hotMax) {
  var img = ctx.createImageData(this.W, this.H), d = img.data, buf = this.buf, LUT = new Uint8Array(2048);
  for (var q = 0; q < 2048; q++) LUT[q] = 255 * (1 - Math.exp(-q / 256));
  for (var o = 0; o < d.length; o += 4) {
    var r = buf[o], g = buf[o + 1], b = buf[o + 2], m = r > g ? (r > b ? r : b) : (g > b ? g : b);
    if (m <= 0) continue;
    var e = m * exposure, al = LUT[e * 256 > 2047 ? 2047 : (e * 256) | 0]; if (!al) continue;
    var s = 255 / m, hot = e > 2.5 ? Math.min(hotMax, (e - 2.5) * 0.03) : 0;
    r *= s; g *= s; b *= s;
    d[o] = r + (255 - r) * hot; d[o + 1] = g + (255 - g) * hot; d[o + 2] = b + (255 - b) * hot; d[o + 3] = al;
  }
  ctx.putImageData(img, 0, 0);
};
Accum.prototype.mean = function () {
  var buf = this.buf, sum = 0, cnt = 0;
  for (var o = 0; o < buf.length; o += 4 * 11) { var m = Math.max(buf[o], buf[o + 1], buf[o + 2]); if (m > 0) { sum += m; cnt++; } }
  return cnt ? sum / cnt : 1;
};

function createChart(stage, opts) {
  var C = { zoom: 1, start: 0, view: null, sel: null, hover: null, focus: null, W: 0, H: 0, drawn: 0, destroyed: false };
  var base = document.createElement('canvas'), top = document.createElement('canvas');
  base.className = 'gsc-base'; top.className = 'gsc-top'; top.tabIndex = 0;
  top.setAttribute('role', 'img'); top.setAttribute('aria-label', t('chart_label'));
  stage.appendChild(base); stage.appendChild(top);
  var off = document.createElement('canvas'), offKey = '', job = 0, raf = 0, selArcs = [], hoverArcs = [];
  C.canvas = top;

  function geom() {
    var small = C.W < 600;
    C.pad = small ? 8 : 18;
    C.lab = small ? 24 : 28;
    C.barH = Math.round(Math.max(opts.compact ? 44 : 80, Math.min(140, C.H * 0.28)));
    C.by = C.H - C.lab - 4 - Math.round(C.barH * 0.3);
    C.sx = (C.W - 2 * C.pad) / D.nC * C.zoom;
    C.maxR = C.by - 10;
    C.k = Math.min(3, C.maxR / ((D.nC * C.sx / C.zoom) / 2));
  }
  C.x = function (c) { return C.pad + (c + 0.5 - C.start) * C.sx; };
  function ry(span) { return Math.max(1.5, span / 2 * C.k); }
  C.at = function (x) { return Math.max(0, Math.min(D.nC - 1, Math.floor((x - C.pad) / C.sx + C.start))); };
  function clampView() {
    C.zoom = Math.max(1, Math.min(24, C.zoom));
    C.start = Math.max(0, Math.min(D.nC - D.nC / C.zoom, C.start));
    geom();
  }
  C.zoomBy = function (f, x) {
    var span = D.nC / C.zoom, at = x == null ? 0.5 : Math.max(0, Math.min(1, (x - C.pad) / (C.W - 2 * C.pad)));
    var anchor = C.start + at * span;
    C.zoom *= f; C.zoom = Math.max(1, Math.min(24, C.zoom));
    C.start = anchor - at * (D.nC / C.zoom);
    clampView(); C.refresh(true);
  };
  C.panBy = function (dx) { C.start -= dx / C.sx; clampView(); C.refresh(true); };
  C.fit = function () { C.zoom = 1; C.start = 0; clampView(); C.refresh(); };
  C.reveal = function (c) {
    if (C.zoom <= 1) return;
    var span = D.nC / C.zoom;
    if (c < C.start + 2 || c > C.start + span - 2) { C.start = c - span / 2; clampView(); C.refresh(true); }
  };

  var pending = 0, settle = 0;
  function styleFor() {
    var wt = new Float64Array(256), ct = new Uint8Array(D.nC), co = new Float64Array(192), i;
    for (i = 0; i < D.nC; i++) ct[i] = (distT(i) * 63) | 0;
    for (i = 0; i < 64; i++) for (var j = 0; j < 3; j++) co[i * 3 + j] = RAMP[i][j] / 255;
    return { wt: wt, ct: ct, co: co, lo: 0, hi: 1e9, sparse: 0 };
  }
  function sheet(W, H) { var c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
  /* Draws every chapter pair of the view into a cached layer, in short slices.
   * In dense views the many faint pairs share a soft glow and the strongest
   * pairs are drawn over it as crisp strands. */
  function drawBase() {
    if (!C.view || !C.W || C.destroyed) return;
    var v = C.view, small = C.W < 600, sc = Math.min(opts.compact ? 1 : 1.5, window.devicePixelRatio || 1, 1500 / C.W);
    var key = [v.key, C.W, C.H, C.zoom.toFixed(3), C.start.toFixed(2)].join('|');
    function finish(cv) {
      off = cv; offKey = key; C.drawn = v.n; C.busy = false; C.jobKey = '';
      stage.setAttribute('data-gsc-arcs', String(v.n));
      paintBase();
    }
    if (key === C.jobKey) return;
    var my = ++job;
    if (key === offKey) return finish(off);
    if (C.cache && C.cache[key]) return finish(C.cache[key]);
    C.busy = true; C.jobKey = key;
    var W = Math.max(10, Math.round(C.W * sc)), H = Math.max(10, Math.round(C.H * sc));
    var started = performance.now(), dense = v.n > 5000, x00 = C.x(0), sx0 = C.sx, by0 = C.by - 1, k0 = C.k, layers = [], cut = 255, i, tot = 0;
    var budget = small || opts.compact ? 2200 : 4000;
    if (dense) {
      var hist = new Int32Array(256);
      for (i = 0; i < v.n; i++) hist[v.N[i] < 255 ? v.N[i] : 255]++;
      cut = 256;
      while (cut > 2 && tot + hist[cut - 1] <= budget) tot += hist[--cut];
    }
    function add(kind, div) {
      var st = styleFor();
      if (kind === 0) { st.hi = cut - 1; st.sparse = 2.5; } else if (kind === 1) st.lo = cut;
      for (var q = 1; q < 256; q++) st.wt[q] = kind === 0 ? 0.5 + q * 0.5 : kind === 1 ? sc * 0.8 * Math.sqrt(q / cut) * (C.zoom > 1.5 ? 1.2 : 1) : 0.7 + Math.log(q + 1) * 0.6;
      layers.push({ kind: kind, st: st, f: sc / div, acc: new Accum(Math.ceil(W / div), Math.ceil(H / div)), i: 0 });
    }
    if (dense) { add(0, 3); add(1, 1); } else add(2, 1);
    var cv = sheet(W, H), ctx = cv.getContext('2d'), L = 0;
    (function slice() {
      if (my !== job || C.destroyed) return;
      var end = performance.now() + 30, l;
      while ((l = layers[L])) {
        while (l.i < v.n) {
          if (performance.now() > end) { pending = setTimeout(slice, 0); return; }
          var stop = Math.min(v.n, l.i + 5000);
          l.acc.arcs(v, l.i, stop, x00 * l.f, sx0 * l.f, by0 * l.f, k0, l.st); l.i = stop;
        }
        if (l.kind === 2) l.acc.paint(ctx, Math.max(0.9, 0.75 / l.acc.mean()), 0.35);
        else {
          var tmp = sheet(l.acc.W, l.acc.H);
          if (l.kind === 0) { l.acc.paint(tmp.getContext('2d'), 0.3 / l.acc.mean(), 0); ctx.drawImage(tmp, 0, 0, W, H); }
          else { l.acc.paint(tmp.getContext('2d'), 0.36, 0.35); ctx.drawImage(tmp, 0, 0); }
        }
        L++;
        if (layers[L] && !offKey && L === 1) base.getContext('2d').drawImage(cv, 0, 0, base.width, base.height);
      }
      if (!C.cache || C.cacheN >= 4) { C.cache = {}; C.cacheN = 0; }
      C.cache[key] = cv; C.cacheN++;
      C.ms = Math.round(performance.now() - started);
      finish(cv);
    })();
  }
  function paintBase() {
    var ctx = base.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, base.width, base.height);
    if (offKey) ctx.drawImage(off, 0, 0, base.width, base.height);
    C.offView = { zoom: C.zoom, start: C.start };
  }
  C.refresh = function (lazy) {
    stage.classList.toggle('is-zoomed', C.zoom > 1.01);
    if (opts.onView) opts.onView(C);
    C.draw();
    clearTimeout(settle);
    if (!lazy) { drawBase(); return; }
    job++; C.jobKey = ''; clearTimeout(pending);
    if (offKey && C.offView) {
      var ctx = base.getContext('2d'), r = base.width / C.W, f = C.zoom / C.offView.zoom;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, base.width, base.height);
      ctx.drawImage(off, ((C.offView.start - C.start) * C.sx + C.pad * (1 - f)) * r, 0, base.width * f, base.height);
    }
    settle = setTimeout(drawBase, 140);
  };

  function arcsFor(s) {
    if (!s || !C.view) return [];
    var map = new Map();
    if (s.kind === 'verse') {
      linksOf(C.view, s).forEach(function (l) {
        var o = D.vch[l.b]; if (o === s.c) return;
        var k = o; var e = map.get(k);
        if (e) e.n++; else map.set(k, { a: s.c, b: o, n: 1 });
      });
    } else {
      var v = C.view;
      for (var i = 0; i < v.n; i++) {
        var A = v.A[i], B = v.B[i], ia = inSel(s, A), ib = inSel(s, B);
        if (ia) map.set(i, { a: A, b: B, n: v.N[i] }); else if (ib) map.set(i, { a: B, b: A, n: v.N[i] });
      }
    }
    return Array.from(map.values());
  }
  C.arcs = function () { return selArcs; };
  C.setView = function (v) { C.view = v; selArcs = arcsFor(C.sel); hoverArcs = arcsFor(C.hover); C.refresh(); };
  C.setSel = function (s, focus) { if (!same(s, C.sel)) { C.sel = s; selArcs = arcsFor(s); } C.focus = focus || null; C.draw(); };
  C.setHover = function (s) { if (s === C.hover || same(s, C.hover)) return; C.hover = s; hoverArcs = s ? arcsFor(s) : []; C.draw(); };

  function strokeArc(ctx, a, b) {
    var x0 = C.x(Math.min(a, b)), x1 = C.x(Math.max(a, b));
    if (x1 < -2 || x0 > C.W + 2) return;
    ctx.moveTo(x0, C.by);
    ctx.ellipse((x0 + x1) / 2, C.by, Math.max(0.5, (x1 - x0) / 2), ry(x1 - x0), 0, Math.PI, 2 * Math.PI);
  }
  var labels = [];
  var PRIORITY = [0, 65, 18, 22, 39, 26, 44, 1, 8, 42, 11, 17, 19, 47, 57, 23, 43, 3, 5, 35, 14];
  function drawLabels(ctx, active) {
    labels = [];
    var y = C.H - 9, gap = C.W < 600 ? 14 : 26;
    ctx.font = (C.W < 600 ? 11 : 13) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    var order = [];
    if (active) order.push(active.b);
    if (C.zoom > 2.5) order = order.concat(D.books.map(function (_, i) { return i; }).sort(function (p, q) { return D.books[q].n - D.books[p].n; }));
    else order = order.concat(PRIORITY);
    order.forEach(function (b) {
      var bk = D.books[b]; if (!bk || labels.some(function (l) { return l.b === b; })) return;
      var l0 = C.x(bk.c0), l1 = C.x(bk.c0 + bk.n - 1);
      if (l1 < 0 || l0 > C.W) return;
      var txt = C.W < 600 && C.zoom < 2.5 && !(active && active.b === b) && bk.name.length > 10 ? bk.abbr : bk.name;
      var w = ctx.measureText(txt).width, cx = Math.max(w / 2 + 4, Math.min(C.W - w / 2 - 4, (Math.max(l0, 0) + Math.min(l1, C.W)) / 2));
      if (labels.some(function (l) { return Math.abs(l.cx - cx) < (l.w + w) / 2 + gap; })) return;
      if (C.zoom <= 2.5 && labels.length >= (C.W < 600 ? 6 : 9) ) return;
      labels.push({ b: b, cx: cx, w: w });
      ctx.fillStyle = active && active.b === b ? GOLD : BARC;
      ctx.fillText(txt, cx, y);
    });
  }
  function render() {
    raf = 0;
    if (C.destroyed || !C.W || !C.view) return;
    var ctx = top.getContext('2d'), r = top.width / C.W;
    ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, C.W, C.H);
    var s = C.hover || C.sel, arcs = C.hover ? hoverArcs : selArcs;
    base.style.opacity = s ? '0.26' : '1';
    if (s && arcs.length) {
      var buckets = [[], [], [], []];
      arcs.forEach(function (e) { buckets[e.n >= 8 ? 3 : e.n >= 4 ? 2 : e.n >= 2 ? 1 : 0].push(e); });
      var alpha = Math.max(0.035, Math.min(0.9, 14 / Math.sqrt(arcs.length + 200) * (arcs.length < 60 ? 1 : 0.55)));
      ctx.lineWidth = 1;
      buckets.forEach(function (bk, j) {
        if (!bk.length) return;
        ctx.strokeStyle = 'rgba(' + GOLDRGB.join(',') + ',' + Math.min(1, alpha * (1 + j * 0.8)) + ')';
        ctx.beginPath(); bk.forEach(function (e) { strokeArc(ctx, e.a, e.b); }); ctx.stroke();
      });
    }
    var g0 = C.H - C.lab - 4, lit = new Uint8Array(D.nC), bw = Math.max(0.8, C.sx * (C.sx > 3 ? 0.72 : 0.9));
    arcs.forEach(function (e) { lit[e.b] = 1; });
    var c0 = Math.max(0, Math.floor(C.start)), c1 = Math.min(D.nC - 1, Math.ceil(C.start + D.nC / C.zoom));
    for (var pass = 0; pass < 3; pass++) {
      ctx.fillStyle = pass === 0 ? BARC : GOLD; ctx.globalAlpha = pass === 0 ? (s ? 0.35 : 0.7) : pass === 1 ? 0.7 : 1;
      for (var c = c0; c <= c1; c++) {
        var st = inSel(s, c) ? 2 : lit[c] ? 1 : 0; if (st !== pass) continue;
        var h = Math.max(2, D.vc[c] / D.maxV * C.barH);
        var w = pass === 2 && s.kind !== 'book' ? Math.max(2, bw) : bw;
        ctx.fillRect(C.x(c) - w / 2, g0 - h, w, h);
      }
    }
    ctx.globalAlpha = 1;
    if (C.view.filter === 'book') { var fb = D.books[C.view.book]; ctx.fillStyle = GOLD; ctx.fillRect(C.x(fb.c0) - C.sx / 2, g0 + 1, Math.max(3, fb.n * C.sx), 3); }
    if (C.focus && !C.hover && C.focus[0] !== C.focus[1]) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5; ctx.shadowColor = GOLD; ctx.shadowBlur = 8;
      ctx.beginPath(); strokeArc(ctx, C.focus[0], C.focus[1]); ctx.stroke(); ctx.shadowBlur = 0;
    }
    if (s && s.kind !== 'book') { ctx.fillStyle = GOLD; ctx.shadowColor = GOLD; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(C.x(s.c), C.by, 3.5, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    drawLabels(ctx, s);
  }
  C.draw = function () { if (!raf) raf = requestAnimationFrame(render); };

  C.hitArc = function (x, y, tol) {
    if (y > C.by) return null;
    var best = null, bd = tol || 7, h = C.by - y;
    selArcs.forEach(function (e) {
      var x0 = C.x(Math.min(e.a, e.b)), x1 = C.x(Math.max(e.a, e.b));
      if (x < x0 - bd || x > x1 + bd) return;
      var rx = Math.max(0.5, (x1 - x0) / 2), r = ry(x1 - x0), dx = x - (x0 + x1) / 2;
      var q = Math.sqrt(dx * dx / (rx * rx) + h * h / (r * r)); if (!q) return;
      var d = Math.abs(1 - 1 / q) * Math.sqrt(dx * dx + h * h) - Math.min(2, Math.log(e.n + 1) * 0.6);
      if (d < bd) { bd = d; best = e; }
    });
    return best;
  };
  C.hitLabel = function (x, y) {
    if (y < C.H - C.lab) return -1;
    var l = labels.filter(function (l) { return Math.abs(l.cx - x) < l.w / 2 + 6; })[0];
    return l ? l.b : -1;
  };
  C.arcPoint = function (a, b) { var x0 = C.x(Math.min(a, b)), x1 = C.x(Math.max(a, b)); return [(x0 + x1) / 2, C.by - ry(x1 - x0)]; };

  /* Pointer input: tap, hover, drag to pan, pinch to zoom. */
  var ptrs = new Map(), drag = null, pinch = null, moved = false;
  function pos(e) { var r = top.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  top.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    ptrs.set(e.pointerId, pos(e));
    try { top.setPointerCapture(e.pointerId); } catch (_) {}
    if (ptrs.size === 1) { moved = false; drag = { p: pos(e), start: C.start }; }
    if (ptrs.size === 2) { var ps = Array.from(ptrs.values()); pinch = { d: Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]) || 1, zoom: C.zoom }; moved = true; C.setHover(null); }
  });
  top.addEventListener('pointermove', function (e) {
    var p = pos(e);
    if (!ptrs.has(e.pointerId)) { if (e.pointerType === 'mouse' && opts.onHover) opts.onHover(p[0], p[1]); return; }
    ptrs.set(e.pointerId, p);
    if (pinch && ptrs.size === 2) {
      var ps = Array.from(ptrs.values());
      C.zoomBy(pinch.zoom * Math.hypot(ps[0][0] - ps[1][0], ps[0][1] - ps[1][1]) / pinch.d / C.zoom, (ps[0][0] + ps[1][0]) / 2);
      return;
    }
    if (drag) {
      var dx = p[0] - drag.p[0], dy = p[1] - drag.p[1];
      if (!moved && Math.hypot(dx, dy) > 8) { moved = true; if (opts.onLeave) opts.onLeave(); }
      if (moved && C.zoom > 1) { C.start = drag.start - dx / C.sx; clampView(); C.refresh(true); }
    }
  });
  function up(e, ok) {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (pinch) { if (ptrs.size < 2) { pinch = null; drag = null; } return; }
    if (ok && drag && !moved) { var p = pos(e); opts.onTap(p[0], p[1], e.pointerType !== 'mouse'); }
    drag = null;
  }
  top.addEventListener('pointerup', function (e) { up(e, true); });
  top.addEventListener('pointercancel', function (e) { up(e, false); });
  top.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && opts.onLeave) opts.onLeave(); });
  top.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); C.zoomBy(Math.exp(-e.deltaY * 0.01), pos(e)[0]); }
    else if (C.zoom > 1 && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) { e.preventDefault(); C.panBy(-(e.deltaX || e.deltaY)); }
  }, { passive: false });
  top.addEventListener('keydown', function (e) {
    if (e.key === '+' || e.key === '=') { C.zoomBy(1.6); e.preventDefault(); }
    else if (e.key === '-') { C.zoomBy(1 / 1.6); e.preventDefault(); }
    else if (opts.onKey) opts.onKey(e);
  });
  // Keep two-finger gestures on the chart even when one finger scrolls the page.
  stage.addEventListener('touchmove', function (e) { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });

  function size() {
    var W = Math.round(stage.clientWidth), H = Math.round(stage.clientHeight);
    if (!W || !H || (W === C.W && Math.abs(H - C.H) < 2)) return;
    C.W = W; C.H = H;
    var r = Math.min(2, window.devicePixelRatio || 1);
    base.width = top.width = Math.round(W * r); base.height = top.height = Math.round(H * r);
    geom(); offKey = ''; C.draw();
    clearTimeout(settle);
    if (C.sized) settle = setTimeout(drawBase, 80); else { C.sized = true; drawBase(); }
  }
  var ro = new ResizeObserver(size); ro.observe(stage);
  size();
  C.destroy = function () { C.destroyed = true; job++; clearTimeout(settle); clearTimeout(pending); cancelAnimationFrame(raf); ro.disconnect(); base.remove(); top.remove(); };
  return C;
}


var current = null;
function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }
function icon(n) {
  var p = { search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4', link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', min: 'M6 12h12', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', close: 'M6 6l12 12M18 6 6 18', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6' }[n];
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + p + '"/></svg>';
}
function verseHtml(v, len, all) {
  if (!KJV) return '…';
  len = len || 1; var n = all ? Math.min(len, 200) : Math.min(len, 3), s = [];
  for (var i = 0; i < n; i++) s.push((len > 1 ? '<sup>' + (v + i - D.v0[D.vch[v + i]] + 1) + '</sup> ' : '') + esc(KJV[v + i] || ''));
  return s.join(' ');
}
function topicOf(view, l) {
  if (view.tab.topic) return view.tab.topic[l.i] || '';
  return '';
}

function mountTool(host) {
  if (current) current.destroy();
  var db = findBook(cfg.defaultBook || 'Isaiah'); if (db < 0) db = 22;
  var S = { filter: 'all', book: db, sel: null, links: [], shown: [], pair: null, active: -1, more: false, hoverOn: true, limit: 0, full: false, min: false, chartFull: false, back: [] };
  var filters = [['all', cfg.fAll || 'All'], ['otnt', cfg.fOtNt || 'Old to New'], ['proph', cfg.fProphecy || 'Prophecy to Fulfillment'], ['book', cfg.fBook || 'One book']];
  var bookOpts = D.books.map(function (b, i) { return '<option value="' + i + '">' + esc(b.name) + '</option>'; }).join('');
  function ibtn(act, ic, label) { return '<button type="button" class="gsc-ibtn" data-gsc="' + act + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' + icon(ic) + '</button>'; }
  var root = el('<div class="gsc">' +
    '<div class="gsc-head"><h2 class="gsc-title">' + esc(cfg.heading || cfg.title) + '</h2><p class="gsc-tagline">' + esc(cfg.tagline) + '</p></div>' +
    '<div class="gsc-bar">' +
      '<form class="gsc-search" role="search" autocomplete="off">' + icon('search') + '<input type="search" class="gsc-q" placeholder="' + esc(cfg.search || 'Find a book or verse') + '" aria-label="' + esc(cfg.search || 'Find a book or verse') + '" enterkeyhint="go"><div class="gsc-suggest" hidden></div></form>' +
      '<div class="gsc-pills" role="group" aria-label="' + esc(cfg.heading || cfg.title) + '">' + filters.map(function (f) { return '<button type="button" class="gsc-pill" data-gsc-filter="' + f[0] + '" aria-pressed="' + (f[0] === 'all') + '">' + esc(f[1]) + '</button>'; }).join('') + '</div>' +
      '<label class="gsc-switch"><input type="checkbox" role="switch" class="gsc-hover" checked><span class="gsc-track" aria-hidden="true"></span><span>' + esc(cfg.hover || 'Highlight on hover') + '</span></label>' +
    '</div>' +
    '<div class="gsc-nav">' +
      '<div class="gsc-pick"><select class="gsc-book" aria-label="' + esc(t('choose_book')) + '"><option value="">' + esc(t('choose_book')) + '</option>' + bookOpts + '</select>' +
      '<select class="gsc-ch" aria-label="' + esc(t('choose_chapter')) + '" disabled><option value="">' + esc(t('choose_chapter')) + '</option></select>' +
      '<select class="gsc-vs" aria-label="' + esc(t('choose_verse')) + '" disabled><option value="">' + esc(t('choose_verse')) + '</option></select></div>' +
      '<div class="gsc-tools">' + ibtn('prev', 'left', t('prev_chapter')) + ibtn('next', 'right', t('next_chapter')) +
      '<button type="button" class="gsc-ibtn" data-gsc="out" aria-label="' + esc(t('zoom_out')) + '" title="' + esc(t('zoom_out')) + '">−</button>' +
      '<button type="button" class="gsc-ibtn" data-gsc="in" aria-label="' + esc(t('zoom_in')) + '" title="' + esc(t('zoom_in')) + '">+</button>' +
      '<button type="button" class="gsc-tbtn" data-gsc="reset">' + esc(t('reset')) + '</button>' + ibtn('chartfull', 'full', t('chart_full')) + '</div>' +
    '</div>' +
    '<div class="gsc-msg" role="status" aria-live="polite"></div>' +
    '<div class="gsc-body"><div class="gsc-stage"><div class="gsc-tip" hidden></div></div>' +
    '<div class="gsc-slot" hidden><div class="gsc-card" role="dialog" aria-modal="false" aria-labelledby="gsc-card-title" tabindex="-1">' +
      '<div class="gsc-card-head"><div class="gsc-card-h"><h3 class="gsc-card-title" id="gsc-card-title"></h3><span class="gsc-kind"></span></div><div class="gsc-card-acts">' +
      ibtn('min', 'min', t('minimize')) + ibtn('full', 'full', t('fullscreen')) + ibtn('close', 'close', t('close')) + '</div></div>' +
      '<div class="gsc-card-body"><div class="gsc-detail"></div><div class="gsc-listwrap"><div class="gsc-listhead"></div><div class="gsc-list" role="list"></div></div></div>' +
      '<div class="gsc-card-foot"><button type="button" class="gsc-btn" data-gsc="full">' + icon('full') + '<span>' + esc(t('fullscreen')) + '</span></button><button type="button" class="gsc-btn gsc-primary" data-gsc="close">' + esc(t('close')) + '</button></div>' +
      '<div class="gsc-resize" role="separator" aria-label="' + esc(t('resize')) + '" title="' + esc(t('resize')) + '" tabindex="0"></div>' +
    '</div></div></div>' +
    '<div class="gsc-foot"><p class="gsc-status"></p><div class="gsc-legend"><span>' + esc(cfg.legend || 'Distance') + '</span><span class="gsc-scale"><small>' + esc(cfg.legendLow || 'Near') + '</small><i style="background:linear-gradient(90deg,' + PALETTE.join(',') + ')"></i><small>' + esc(cfg.legendHigh || 'Far') + '</small></span><span class="gsc-strength">' + esc(cfg.strength || '') + '</span></div></div>' +
    (cfg.note ? '<p class="gsc-note">' + esc(cfg.note) + '</p>' : '') + '</div>');
  root.style.setProperty('--gsc-gold', GOLD);
  host.appendChild(root);
  var $ = function (s) { return root.querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var stage = $('.gsc-stage'), tip = $('.gsc-tip'), slot = $('.gsc-slot'), card = $('.gsc-card'), detail = $('.gsc-detail'), list = $('.gsc-list'), body = $('.gsc-card-body'), listwrap = $('.gsc-listwrap');
  var q = $('.gsc-q'), sug = $('.gsc-suggest'), bSel = $('.gsc-book'), cSel = $('.gsc-ch'), vSel = $('.gsc-vs');

  function showTip(x, y, text) {
    if (!text) { tip.hidden = true; return; }
    tip.textContent = text; tip.hidden = false;
    var w = tip.offsetWidth;
    tip.style.transform = 'translate(' + Math.round(Math.max(4, Math.min(chart.W - w - 4, x - w / 2))) + 'px,' + Math.round(Math.max(4, y - 40)) + 'px)';
  }
  function linked(c) { return chart.arcs().filter(function (e) { return e.b === c && e.a !== c; })[0] || null; }
  var chart = createChart(stage, {
    onTap: function (x, y, touch) {
      showTip(''); chart.setHover(null);
      var lb = chart.hitLabel(x, y);
      if (lb >= 0) { select({ kind: 'book', b: lb }); return; }
      var c = chart.at(x);
      if (S.sel && y < chart.by - 26) {
        var arc = chart.hitArc(x, y, touch ? 12 : 7);
        if (arc) { openPair(arc.a, arc.b, true); return; }
      }
      if (S.sel && !inSel(S.sel, c)) { var l = linked(c); if (l) { openPair(l.a, c, false); return; } }
      select(chSel(c));
    },
    onHover: function (x, y) {
      var lb = chart.hitLabel(x, y);
      chart.canvas.style.cursor = lb >= 0 || !S.sel || y >= chart.by ? 'pointer' : '';
      if (!S.hoverOn) return;
      if (lb >= 0) { if (!S.sel) chart.setHover({ kind: 'book', b: lb }); showTip(x, y, D.books[lb].name); return; }
      var c = chart.at(x), s = chSel(c);
      if (S.sel) {
        var arc = y < chart.by - 26 ? chart.hitArc(x, y) : null;
        if (arc) { chart.canvas.style.cursor = 'pointer'; showTip(x, y, chRef(arc.a) + ' ⇄ ' + chRef(arc.b)); return; }
        if (y < chart.by - 26) { showTip(''); return; }
        showTip(x, y, chRef(c)); return;
      }
      chart.setHover(s);
      showTip(x, y, chRef(c) + ' · ' + countText(chart.view.per[c]));
    },
    onLeave: function () { showTip(''); chart.setHover(null); },
    onKey: function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); }
      else if (e.key === 'Enter' && !S.sel) { e.preventDefault(); select(chSel(chart.at(chart.W / 2))); }
    }
  });

  function status() {
    $('.gsc-status').textContent = t('footer', { chapters: fmt(D.nC), links: fmt(chart.view.links), hint: plain(cfg.hint) });
    root.setAttribute('data-gsc-filter-on', S.filter);
    root.setAttribute('data-gsc-links', String(chart.view.links));
  }
  function applyFilter(f, book) {
    S.filter = f; if (book != null) S.book = book;
    else if (f === 'book' && S.sel) S.book = S.sel.b;
    $$('[data-gsc-filter]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-gsc-filter') === f)); });
    chart.setView(getView(f, S.book)); status();
    if (f === 'book' && (!S.sel || S.sel.b !== S.book)) select(D.books[S.book].n === 1 ? chSel(D.books[S.book].c0) : { kind: 'book', b: S.book }, true);
    else if (S.sel) select(S.sel, true);
    else syncPick();
  }
  function syncPick() {
    var s = S.sel; bSel.value = s ? String(s.b) : '';
    if (!s) { cSel.innerHTML = '<option value="">' + esc(t('choose_chapter')) + '</option>'; cSel.disabled = true; }
    else {
      var bk = D.books[s.b], h = '<option value="">' + esc(t('all_chapters')) + '</option>';
      for (var i = 0; i < bk.n; i++) h += '<option value="' + (bk.c0 + i) + '">' + (i + 1) + '</option>';
      cSel.innerHTML = h; cSel.disabled = false; cSel.value = s.kind === 'book' ? '' : String(s.c);
    }
    if (!s || s.kind === 'book') { vSel.innerHTML = '<option value="">' + esc(t('choose_verse')) + '</option>'; vSel.disabled = true; }
    else {
      var o = '<option value="">' + esc(t('all_verses')) + '</option>';
      for (var j = 0; j < D.vc[s.c]; j++) o += '<option value="' + (D.v0[s.c] + j) + '">' + (j + 1) + '</option>';
      vSel.innerHTML = o; vSel.disabled = false; vSel.value = s.kind === 'verse' ? String(s.v) : '';
    }
  }
  function remember() { if (S.sel) { S.back.push({ sel: S.sel, pair: S.pair, active: S.active }); if (S.back.length > 20) S.back.shift(); } }
  function select(s, keep) {
    if (!keep) remember();
    msg('');
    if (S.filter === 'book' && s.b !== S.book && !same(S.sel, s)) { S.book = s.b; chart.setView(getView('book', s.b)); status(); }
    S.sel = s; S.links = linksOf(chart.view, s); S.shown = S.links; S.pair = null; S.active = S.links.length ? 0 : -1; S.more = false;
    chart.setHover(null);
    chart.reveal(s.kind === 'book' ? D.books[s.b].c0 : s.c);
    syncPick(); open(); renderAll();
  }
  function openPair(a, b, exact) {
    remember();
    var one = S.sel.kind === 'book' && exact;
    var sub = S.links.filter(function (l) {
      var ca = D.vch[l.a], cb = D.vch[l.b];
      return one ? (ca === a && cb === b) || (ca === b && cb === a) : cb === b;
    });
    if (!sub.length) { S.back.pop(); select(chSel(b), true); return; }
    S.shown = sub; S.pair = { a: one ? a : null, b: b }; S.active = 0; S.more = false;
    open(); renderAll();
  }
  function back() {
    var p = S.back.pop(); if (!p) return;
    if (S.filter === 'book' && !same(p.sel, S.sel) && p.sel.b !== S.book) { S.book = p.sel.b; chart.setView(getView('book', S.book)); status(); }
    S.sel = p.sel; S.links = linksOf(chart.view, p.sel); S.pair = p.pair; S.more = false;
    S.shown = p.pair ? S.links.filter(function (l) { return pairHas(p.pair, l); }) : S.links;
    S.active = Math.min(p.active, S.shown.length - 1); if (S.active < 0 && S.shown.length) S.active = 0;
    syncPick(); renderAll();
  }
  function pairHas(p, l) { var ca = D.vch[l.a], cb = D.vch[l.b]; return p.a == null ? cb === p.b : (ca === p.a && cb === p.b) || (ca === p.b && cb === p.a); }
  function step(d) {
    var c = S.sel ? (S.sel.kind === 'book' ? D.books[S.sel.b].c0 + (d > 0 ? D.books[S.sel.b].n : -1) : S.sel.c + d) : D.books[db].c0;
    if (c >= 0 && c < D.nC) select(chSel(c), true);
  }

  function col(v, len, color, side) {
    var r = ref(v, len);
    return '<div class="gsc-col" data-gsc-side="' + side + '"><div class="gsc-ref"><i style="background:' + color + '"></i>' + esc(r) + ' (' + esc(t('version')) + ')</div>' +
      '<p class="gsc-verse">' + verseHtml(v, len, S.more) + '</p>' +
      (len > 3 ? '<button type="button" class="gsc-link" data-gsc="more">' + esc(S.more ? t('less') : t('more', { n: len - 3 })) + '</button>' : '') +
      (side === 'b' || S.sel.kind !== 'verse' ? '<button type="button" class="gsc-link" data-gsc-go="' + v + '">' + esc(t('open_ref', { ref: ref(v) })) + '</button>' : '') + '</div>';
  }
  function renderDetail() {
    var l = S.shown[S.active], h = S.back.length ? '<button type="button" class="gsc-link gsc-back" data-gsc="back">← ' + esc(t('back')) + '</button>' : '';
    if (!l) h += (S.sel.kind === 'verse' ? '<p class="gsc-verse">' + verseHtml(S.sel.v) + '</p>' : '') + '<p class="gsc-empty">' + esc(t('empty')) + '</p>';
    else {
      var d = Math.abs(D.vch[l.a] - D.vch[l.b]), tp = topicOf(chart.view, l);
      h += '<div class="gsc-linked">' + icon('link') + '<span>' + esc(t('linked', { ref: ref(l.b, l.len) })) + '</span></div>';
      if (tp) h += '<p class="gsc-topic">' + esc(t('prophecy_tag')) + ': ' + esc(tp) + '</p>';
      h += '<div class="gsc-cols">' + col(l.a, 1, PALETTE[0], 'a') + col(l.b, l.len, distColor(Math.max(d, 0)), 'b') + '</div>';
    }
    detail.innerHTML = h;
    chart.setSel(S.sel, l ? [D.vch[l.a], D.vch[l.b]] : null);
  }
  function renderAll() {
    var title = S.pair ? (S.pair.a == null ? selRef(S.sel) : chRef(S.pair.a)) + ' ⇄ ' + chRef(S.pair.b) : selRef(S.sel);
    $('.gsc-card-title').textContent = title;
    $('.gsc-kind').textContent = t('kind_' + (S.pair ? 'link' : S.sel.kind));
    listwrap.hidden = !S.shown.length;
    $('.gsc-listhead').textContent = t('links_heading', { n: fmt(S.shown.length) });
    list.innerHTML = ''; S.limit = 0;
    appendRows(Math.max(80, S.active + 20));
    renderDetail(); body.scrollTop = 0; list.scrollTop = 0;
  }
  function appendRows(n) {
    var old = list.querySelector('[data-gsc="rows"]'); if (old) old.remove();
    var end = Math.min(S.shown.length, S.limit + n), h = '';
    for (var i = S.limit; i < end; i++) {
      var l = S.shown[i], tp = topicOf(chart.view, l);
      h += '<button type="button" role="listitem" class="gsc-row' + (i === S.active ? ' is-on' : '') + '" data-gsc-row="' + i + '"><i style="background:' + distColor(Math.abs(D.vch[l.a] - D.vch[l.b])) + '"></i><span><b>' + esc(ref(l.a)) + ' ⇄ ' + esc(ref(l.b, l.len)) + '</b><small>' + esc(tp || (KJV ? String(KJV[l.b] || '').slice(0, 110) : '')) + '</small></span></button>';
    }
    S.limit = end;
    if (end < S.shown.length) h += '<button type="button" class="gsc-link gsc-rows" data-gsc="rows">' + esc(t('show_more')) + '</button>';
    list.insertAdjacentHTML('beforeend', h);
  }
  function nearEnd(e) { var x = e.target; if (S.limit < S.shown.length && x.scrollTop + x.clientHeight > x.scrollHeight - 400) appendRows(120); }
  body.addEventListener('scroll', nearEnd, { passive: true }); listwrap.querySelector('.gsc-list').addEventListener('scroll', nearEnd, { passive: true });

  function open() {
    if (slot.hidden) { slot.hidden = false; root.classList.add('has-card'); }
    if (S.min) setMin(false);
    if (!KJV) loadKjv().then(function () { if (root.isConnected && S.sel) renderAll(); }).catch(function () {});
  }
  function lift(node, on) {
    if (!node.showPopover) return;
    if (on) { node.setAttribute('popover', 'manual'); try { node.showPopover(); } catch (_) {} }
    else if (node.hasAttribute('popover')) { try { node.hidePopover(); } catch (_) {} node.removeAttribute('popover'); }
  }
  function setFull(on) {
    if (on === S.full) return;
    S.full = on; card.classList.toggle('is-full', on); lift(card, on);
    if (on && S.min) setMin(false);
    $('.gsc-ibtn[data-gsc="full"]').focus({ preventScroll: true });
  }
  function setMin(on) {
    if (on) setFull(false);
    S.min = on; card.classList.toggle('is-min', on);
    var b = $('.gsc-ibtn[data-gsc="min"]'), lab = t(on ? 'restore' : 'minimize'); b.setAttribute('aria-label', lab); b.title = lab; b.setAttribute('aria-expanded', String(!on));
  }
  function setChartFull(on) {
    S.chartFull = on; root.classList.toggle('is-chartfull', on); lift(root, on);
  }
  function close() {
    if (slot.hidden) return;
    setFull(false); setMin(false);
    var inside = card.contains(document.activeElement);
    slot.hidden = true; root.classList.remove('has-card');
    S.sel = null; S.links = S.shown = []; S.pair = null; S.back = [];
    chart.setSel(null); syncPick();
    if (inside) chart.canvas.focus({ preventScroll: true });
  }
  function onEsc(e) {
    if (e.key !== 'Escape' || !root.isConnected || document.querySelector('#study-presentation[open]')) return;
    if (!sug.hidden) { sug.hidden = true; return; }
    if (S.full) { setFull(false); return; }
    if (!slot.hidden) { close(); return; }
    if (S.chartFull) setChartFull(false);
  }
  document.addEventListener('keydown', onEsc);

  /* Resize handle */
  var grip = $('.gsc-resize'), rs = null;
  function wide() { return window.matchMedia('(min-width: 900px)').matches; }
  function resize(w, h) {
    var maxW = wide() ? $('.gsc-body').clientWidth * 0.7 : $('.gsc-body').clientWidth;
    root.style.setProperty('--gsc-cw', Math.round(Math.max(Math.min(280, maxW), Math.min(maxW, w))) + 'px');
    root.style.setProperty('--gsc-ch', Math.round(Math.max(240, Math.min(window.innerHeight * 1.5, h))) + 'px');
  }
  grip.addEventListener('pointerdown', function (e) { e.preventDefault(); grip.setPointerCapture(e.pointerId); rs = { x: e.clientX, y: e.clientY, w: card.offsetWidth, h: card.offsetHeight }; });
  grip.addEventListener('pointermove', function (e) { if (rs) resize(rs.w + (e.clientX - rs.x) * (wide() ? -1 : 1), rs.h + e.clientY - rs.y); });
  ['pointerup', 'pointercancel'].forEach(function (n) { grip.addEventListener(n, function () { rs = null; }); });
  grip.addEventListener('keydown', function (e) {
    var d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
    if (d) { e.preventDefault(); resize(card.offsetWidth + d[0] * (wide() ? -1 : 1), card.offsetHeight + d[1]); }
  });

  /* Search */
  function msg(s) { $('.gsc-msg').textContent = s; }
  function suggest() {
    var s = norm(q.value); if (!s) { sug.hidden = true; return; }
    var out = [], p = parse(s);
    if (p && p.kind !== 'book') out.push(p);
    else D.books.forEach(function (b, i) { if (out.length < 8 && (b.key.indexOf(s) === 0 || b.key.indexOf(' ' + s) >= 0 || (p && p.b === i))) out.push({ kind: 'book', b: i }); });
    sug.innerHTML = out.map(function (o) { return '<button type="button" data-gsc-pick="' + esc(selRef(o)) + '">' + esc(selRef(o)) + '</button>'; }).join('');
    sug.hidden = !out.length;
  }
  function go(s) {
    if (!s.trim()) return;
    var p = parse(s); sug.hidden = true;
    if (!p) { msg(t('not_found', { q: s.trim() })); return; }
    q.value = selRef(p); q.blur(); select(p);
  }
  q.addEventListener('input', suggest);
  q.addEventListener('blur', function () { setTimeout(function () { if (!root.querySelector('.gsc-search').contains(document.activeElement)) sug.hidden = true; }, 200); });
  $('.gsc-search').addEventListener('submit', function (e) { e.preventDefault(); go(q.value); });
  bSel.addEventListener('change', function () { if (bSel.value === '') return close(); var b = +bSel.value; select(D.books[b].n === 1 ? chSel(D.books[b].c0) : { kind: 'book', b: b }); });
  cSel.addEventListener('change', function () { select(cSel.value === '' ? { kind: 'book', b: S.sel.b } : chSel(+cSel.value)); });
  vSel.addEventListener('change', function () { select(vSel.value === '' ? chSel(S.sel.c) : selOf(+vSel.value)); });
  $('.gsc-hover').addEventListener('change', function (e) { S.hoverOn = e.target.checked; chart.setHover(null); showTip(''); });

  root.addEventListener('click', function (e) {
    var x = e.target.closest('button'); if (!x || !root.contains(x)) return;
    var f = x.getAttribute('data-gsc-filter'); if (f) return applyFilter(f);
    var pk = x.getAttribute('data-gsc-pick'); if (pk) return go(pk);
    var g = x.getAttribute('data-gsc-go'); if (g != null) return select(selOf(+g));
    var r = x.getAttribute('data-gsc-row');
    if (r != null) {
      var on = list.querySelector('.is-on'); if (on) on.classList.remove('is-on');
      x.classList.add('is-on'); S.active = +r; S.more = false; renderDetail(); body.scrollTop = 0; detail.scrollTop = 0; return;
    }
    switch (x.getAttribute('data-gsc')) {
      case 'prev': step(-1); break; case 'next': step(1); break;
      case 'in': chart.zoomBy(1.8, S.sel ? chart.x(S.sel.kind === 'book' ? D.books[S.sel.b].c0 : S.sel.c) : null); break;
      case 'out': chart.zoomBy(1 / 1.8); break;
      case 'reset': close(); q.value = ''; msg(''); chart.zoom = 1; chart.start = 0; chart.fit(); applyFilter('all'); break;
      case 'chartfull': setChartFull(!S.chartFull); break;
      case 'min': setMin(!S.min); break; case 'full': setFull(!S.full); break; case 'close': close(); break;
      case 'back': back(); break; case 'rows': appendRows(200); break;
      case 'more': S.more = !S.more; renderDetail(); break;
    }
  });

  applyFilter('all');
  current = {
    chart: chart, state: S, root: root,
    go: go,
    destroy: function () { document.removeEventListener('keydown', onEsc); chart.destroy(); root.remove(); if (current && current.root === root) current = null; }
  };
  return current;
}
window.addEventListener('hashchange', function () { setTimeout(function () { if (current && !current.root.isConnected) current.destroy(); }, 0); });

/* ---------- Presentation Mode ---------- */
function slides(m, R) {
  var view = getView('all'), stops = [null];
  R.addEntry(m, { title: t('overview_title') }, { date: t('stops_meta', { n: fmt(view.links) }), noImages: true, desc: '',
    html: '<p>' + esc(t('overview_text', { chapters: fmt(D.nC), links: fmt(view.links) })) + '</p>' });
  (cfg.stops || []).forEach(function (line) {
    var s = parse(line); if (!s || stops.some(function (o) { return same(o, s); })) return;
    var ls = linksOf(view, s); if (!ls.length) return;
    ls.forEach(function (l) { l.s = (l.f ? 1e6 - l.f : 0) + (hasLink(view.tab, l.b, l.a) ? 1000 : 0) + ((l.b >= D.ntV) !== (l.a >= D.ntV) ? 100 : 0); });
    var best = ls.slice().sort(function (a, b) { return b.s - a.s; });
    var used = {}, pick = [];
    best.forEach(function (l) { var c = D.vch[l.b]; if (pick.length < 4 && !used[c] && c !== D.vch[l.a]) { used[c] = 1; pick.push(l); } });
    if (!pick.length) pick = ls.slice(0, 3);
    var f = pick[0], h = pickHtml(f);
    if (pick.length > 1) h += '<div class="gsc-ps"><p><b>' + esc(t('top_links')) + '</b></p>' + pick.slice(1).map(function (l) { return '<p><b class="scripture">' + esc(ref(l.a)) + ' ⇄ ' + esc(ref(l.b)) + '</b><br>' + verseHtml(l.b) + '</p>'; }).join('') + '</div>';
    stops.push(s);
    R.addEntry(m, { title: selRef(s) }, { date: t('stops_meta', { n: fmt(ls.length) }), noImages: true, desc: '', html: h });
  });
  m.stops = stops;
}
function hasLink(tab, a, b) { for (var i = tab.off[a]; i < tab.off[a + 1]; i++) if (tab.to[i] === b) return true; return false; }
function pickHtml(l) {
  return '<div class="compare gsc-compare"><div><b class="scripture">' + esc(ref(l.a)) + '</b><blockquote>' + verseHtml(l.a) + '</blockquote></div><div><b class="scripture">' + esc(ref(l.b)) + '</b><blockquote>' + verseHtml(l.b) + '</blockquote></div></div>';
}
function mountVisual(host, index, jump, stops) {
  var view = getView('all'), info = el('<div class="gsc-vinfo" aria-live="polite" hidden></div>'), sel = null, at = -1;
  host.classList.add('gsc-vwrap'); host.style.setProperty('--gsc-gold', GOLD);
  var vstage = el('<div class="gsc-vstage"></div>'); host.appendChild(vstage);
  function show(s, l) {
    sel = s; var ls = s ? linksOf(view, s) : [];
    l = l || ls[0];
    chart.setSel(s, l ? [D.vch[l.a], D.vch[l.b]] : null);
    info.hidden = !s;
    if (s) info.innerHTML = '<b>' + esc(selRef(s)) + '</b> · ' + esc(countText(ls.length)) + (l ? pickHtml(l) : '');
  }
  var chart = createChart(vstage, { compact: true, onTap: function (x, y, touch) {
    var c = chart.at(x), arc = sel && y < chart.by - 26 ? chart.hitArc(x, y, touch ? 12 : 7) : null;
    if (arc) { var l = linksOf(view, sel).filter(function (l) { return D.vch[l.b] === arc.b; })[0]; if (l) return show(sel, l); }
    var i = stops.findIndex(function (s) { return s && inSel(s, c); });
    if (i >= 0 && i !== at) jump(i); else show(same(sel, chSel(c)) ? null : chSel(c));
  } });
  host.appendChild(info);
  chart.setView(view);
  function update(i) {
    if (i === at) return; at = i;
    sel = stops[i] || null; info.hidden = true; chart.setSel(sel);
  }
  update(index);
  return { update: update, destroy: function () { chart.destroy(); } };
}

function model() {
  var R = window.BibleReader, forShow = !!document.getElementById('study-presentation') || (R.studyPresentation && R.studyPresentation.embedded);
  return load().then(function () {
    var m = R.newModel();
    m.custom = '<div class="gsc-host"></div>';
    if (forShow) return loadKjv().then(function () {
      slides(m, R);
      m.visual = { label: plain(t('present_label')), eyebrow: plain(t('present_eyebrow')), hint: plain(t('present_hint')), mount: function (h, i, j) { return mountVisual(h, i, j, m.stops); } };
      return m;
    });
    var inst = null;
    m.mount = function () { var h = R.main().querySelector('.gsc-host'); if (h) inst = mountTool(h); };
    m.customJump = function (s) { if (inst) inst.go(String(s)); };
    return m;
  });
}

window.GsScriptureConnections = {
  owns: function (id) { return id === cfg.id; },
  addTo: addTo, model: model,
  info: function () { return current && { source: cfg.source, links: D.all.n, prophecies: D.proph.n, chapters: D.nC, arcs: current.chart.drawn, view: current.chart.view.links, ms: current.chart.ms, busy: !!current.chart.busy, zoom: current.chart.zoom, start: current.chart.start, lit: current.chart.arcs().length }; },
  chart: function () { return current && current.chart; }
};

})();
