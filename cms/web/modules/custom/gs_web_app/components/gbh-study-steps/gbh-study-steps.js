/* Step-through studies for the globalbiblehistory.app Website View.
 * A Drupal Bible study (gs_wv_bstudy) whose Timeline field starts with "visual:" is shown as an
 * interactive step-through on its page and in Presentation Mode. Steps, wording, readings, links,
 * map points and pictures all come from that content. DEFAULTS are fallbacks only. */
(function () {
'use strict';
var DEFAULTS = {"gsp_label":"Step-Through","gsp_hint":"Select a step, or use Prev and Next to walk through the study.","gsp_present_hint":"Select any step to go to it.","gsp_prev":"‹ Prev","gsp_next":"Next ›","gsp_play":"▶ Play","gsp_pause":"⏸ Pause","gsp_step":"Step","gsp_of":"of","gsp_left":"Prophecy","gsp_right":"Fulfillment","gsp_first":"Christian reading","gsp_second":"Jewish reading","gsp_both":"Both readings","gsp_readings":"Different readings","gsp_decide":"These readings are set side by side for your own study. Weigh the passages and decide for yourself.","gsp_map":"Map","gsp_all":"Show all","gsp_nomap":"The map could not be loaded.","gsp_sources":"Sources","gsp_words":"Key words","gsp_filter":"Show","gsp_filter_all":"All","gsp_related":"Related studies","gsp_open":"Open","gsp_present":"Present","gsp_full_list":"Present all 365 instead","gsp_back_guide":"Back to the guided presentation","gsp_home_cta":"Read study →","gsp_layers":"Map layers"};
var PICS = '/modules/custom/gs_web_app/seed/bible_studies/img/steps/';
var GUIDE = 'study-guide';
var COLORS = ['#f59e0b', '#38bdf8', '#a78bfa', '#34d399', '#f472b6', '#fb923c'];
var SETTINGS = ['visual', 'hint', 'left', 'right', 'first', 'second', 'map', 'basemap', 'zoom', 'filter', 'readings', 'related', 'curve'];
var MULTI = ['also', 'nt', 'link', 'image', 'word', 'bar', 'branch', 'path'];
var ONE = ['ref', 'verse', 'scripture', 'ntref', 'ntverse', 'history', 'source', 'kind', 'phase', 'first', 'second', 'zoom', 'diagram', 'left', 'right', 'layer'];
var guides = {};

function cfg() { return (window.drupalSettings && window.drupalSettings.gsBibleStudies) || {}; }
function lab(k) { var l = cfg().labels || {}; return l[k] || DEFAULTS[k] || ''; }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function S() { return window.GsBibleStudies; }
function R() { return window.BibleReader; }
function cols(t) { return String(t || '').split('|').map(function (x) { return x.trim(); }); }
function num(v) { return v !== undefined && v !== null && v !== '' && isFinite(Number(v)) ? Number(v) : null; }
function local(u) { return typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : ''; }
function said(t, ref) { var W = window.GsWordsOfChrist; return W ? W.html(t, ref, esc) : esc(t); }
function mk(t) { return S().parse.markup(t || ''); }
function pts(t) { return String(t || '').split(';').map(function (p) { var c = p.split(',').map(function (x) { return num(x.trim()); }); return c.length === 2 && c[0] !== null && c[1] !== null ? c : null; }).filter(Boolean); }
function pair(t) { var c = cols(t); return { ref: c[0], text: c.slice(1).join(' | ') }; }
function linkOf(t) {
  var c = cols(t), m = /^([a-z0-9][a-z0-9_-]*)(?:#([a-z0-9]+))?$/i.exec(c[0] || '');
  if (!m) return null;
  var l = R() && R().catalog && R().catalog.layers[m[1]];
  if (R() && R().catalog && !l) return null;
  return { id: m[1], entry: m[2] || '', label: c[1] || (l && l.name) || m[1], href: '#layer=' + m[1] + (m[2] ? '&entry=' + m[2] : '') };
}

/* ---------- content ---------- */
function isSteps(t) { return /^\s*visual\s*:/i.test(String(t || '')); }
function parse(d) {
  var set = { related: [] }, steps = [], cur = null;
  String(d.timeline || '').split(/\r?\n/).forEach(function (x) {
    x = x.trim(); if (!x) return;
    if (/^##\s/.test(x)) {
      var c = cols(x.replace(/^##\s+/, ''));
      cur = { i: steps.length, date: c[0] || '', title: c[1] || c[0], place: c[2] || '', lat: num(c[3]), lon: num(c[4]) };
      MULTI.forEach(function (k) { cur[k] = []; });
      steps.push(cur); return;
    }
    var m = /^([a-z]+)\s*:\s*(.*)$/i.exec(x), k = m ? m[1].toLowerCase() : '', v = m ? m[2] : x;
    if (!cur) { if (k === 'related') set.related.push(v); else if (SETTINGS.indexOf(k) >= 0) set[k] = v; return; }
    if (MULTI.indexOf(k) >= 0) cur[k].push(v);
    else if (ONE.indexOf(k) >= 0) cur[k] = (cur[k] ? cur[k] + ' ' : '') + v;
    else cur.history = (cur.history ? cur.history + ' ' : '') + x;
  });
  var phases = [], kinds = [];
  steps.forEach(function (s) {
    s.ot = (s.ref ? [{ ref: s.ref, text: s.verse || '' }] : []).concat(s.also.map(pair));
    s.nts = (s.ntref ? [{ ref: s.ntref, text: s.ntverse || '' }] : []).concat(s.nt.map(pair));
    s.links = s.link.map(linkOf).filter(Boolean);
    s.pics = s.image.map(function (t) { var c = cols(t), src = /^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/.test(c[0]) ? PICS + c[0] : local(c[0]); return src ? { src: src, title: c[1] || s.title, caption: [c[1], c[2]].filter(Boolean).join(' · ') } : null; }).filter(Boolean);
    s.paths = s.path.map(function (t) { var c = cols(t); return { pts: pts(c[0]), color: /^#[0-9a-f]{6}$/i.test(c[1] || '') ? c[1] : '#e2b857', name: c[2] || '' }; }).filter(function (p) { return p.pts.length > 1; });
    if (s.phase && phases.indexOf(s.phase) < 0) phases.push(s.phase);
    if (s.kind && kinds.indexOf(s.kind) < 0) kinds.push(s.kind);
    s.color = COLORS[Math.max(0, phases.indexOf(s.phase)) % COLORS.length];
  });
  var places = String(d.places || '').split(/\r?\n/).map(function (x) { var c = cols(x); return { name: c[0], lat: num(c[1]), lon: num(c[2]), note: c[3] || '', layer: c[4] || '' }; }).filter(function (p) { return p.name && p.lat !== null && p.lon !== null; });
  var view = function (v) { var ls = String(v || '').trim().split(/\r?\n/), t = /^##\s/.test(ls[0] || '') ? ls.shift().replace(/^##\s+/, '') : ''; return v ? { title: t, body: ls.join('\n') } : null; };
  return { d: d, set: set, steps: steps, phases: phases, kinds: kinds, places: places, route: pts(d.route), views: [view(d.view1), view(d.view2)].filter(Boolean),
    related: set.related.map(linkOf).filter(Boolean), hasMap: set.map !== 'off' && steps.some(function (s) { return s.lat !== null; }),
    hasReadings: steps.some(function (s) { return s.first || s.second; }) };
}
function opt(g, k) { return g.set[k] || lab('gsp_' + k); }

/* ---------- pieces ---------- */
function verse(v) { return '<div class="gsp-verse"><span class="scripture">' + esc(v.ref) + '</span>' + (v.text ? '<blockquote>' + said(v.text, v.ref) + '</blockquote>' : '') + '</div>'; }
function side(title, list, cls) {
  if (!list.length) return '';
  return '<div class="gsp-side ' + cls + '"><h4>' + esc(title) + '</h4>' + list.map(verse).join('') + '</div>';
}
function sides(g, s) {
  var a = side(s.left || opt(g, 'left'), s.ot, 'gsp-a'), b = side(s.right || opt(g, 'right'), s.nts, 'gsp-b');
  var note = [s.scripture, s.history].filter(Boolean).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
  var box = note ? '<div class="gsp-note' + (b ? '' : ' gsp-side gsp-b') + '">' + (b ? '' : '<h4>' + esc(s.right || opt(g, 'right')) + '</h4>') + note + '</div>' : '';
  if (!b && box) return '<div class="gsp-sides' + (a ? '' : ' gsp-one') + '">' + a + box + '</div>';
  return '<div class="gsp-sides' + (a && b ? '' : ' gsp-one') + '">' + a + b + '</div>' + box;
}
function readings(g, s, mode) {
  var one = function (k) { return s[k] && (mode === 'both' || mode === k) ? '<div class="gsp-reading gsp-r-' + k + '"><h5>' + esc(opt(g, k)) + '</h5><p>' + esc(s[k]) + '</p></div>' : ''; };
  var h = one('first') + one('second');
  return h ? '<div class="gsp-readings' + (mode === 'both' && s.first && s.second ? '' : ' gsp-one') + '">' + h + '</div>' : '';
}
function words(s, live) {
  if (!s.word.length) return '';
  return '<div class="gsp-words"><span class="gsp-mini">' + esc(lab('gsp_words')) + '</span>' + s.word.map(function (w) {
    var c = cols(w);
    return live ? '<details class="gsp-word"><summary>' + esc(c[0]) + '</summary><p>' + esc(c[1] || '') + '</p></details>' : '<p class="gsp-wordline"><b>' + esc(c[0]) + ':</b> ' + esc(c[1] || '') + '</p>';
  }).join('') + '</div>';
}
function meta(s) { return '<div class="gsp-meta">' + (s.kind ? '<span class="gsp-kind">' + esc(s.kind) + '</span>' : '') + (s.place ? '<span class="gsp-place">📍 ' + esc(s.place) + '</span>' : '') + '</div>'; }
function src(s) { return s.source ? '<p class="gsp-src">' + esc(lab('gsp_sources')) + ': ' + esc(s.source) + '</p>' : ''; }
function figs(s) {
  return s.pics.length ? '<div class="gsp-figs gsp-figs' + Math.min(s.pics.length, 2) + '">' + s.pics.map(function (p) {
    return '<figure><button type="button" class="image-button" data-enlarge aria-label="Enlarge image: ' + esc(p.title) + '"><img src="' + esc(p.src) + '" alt="' + esc(p.title) + '" decoding="async"></button><figcaption>' + esc(p.caption) + '</figcaption></figure>';
  }).join('') + '</div>' : '';
}
function links(list, present) {
  if (!list.length) return '';
  return '<div class="gsp-links">' + list.map(function (l) {
    return present ? '<button type="button" class="btn small" data-gsp-go="' + esc(l.id) + '" data-gsp-entry="' + esc(l.entry) + '">' + esc(l.label) + ' →</button>' : '<a class="btn small" href="' + esc(l.href) + '">' + esc(l.label) + ' →</a>';
  }).join('') + '</div>';
}

/* ---------- diagrams, filled from the step's content ---------- */
function bars(s) {
  var rows = s.bar.map(cols).map(function (c) { return { name: c[0], v: num(c[1]) || 0, text: c[2] || c[1], color: /^#[0-9a-f]{6}$/i.test(c[3] || '') ? c[3] : '#e2b857' }; });
  var max = Math.max.apply(null, rows.map(function (r) { return r.v; }).concat([1]));
  return '<div class="gsp-diagram"><h4>' + esc(s.diagram) + '</h4>' + rows.map(function (r) {
    return '<div class="gsp-bar"><div class="gsp-bar-t"><span>' + esc(r.name) + '</span><b>' + esc(r.text) + '</b></div><div class="gsp-bar-track"><span style="width:' + Math.max(2, Math.round(r.v / max * 100)) + '%;background:' + r.color + '"></span></div></div>';
  }).join('') + '</div>';
}
var TREE = [[95, 150], [505, 150], [185, 80], [415, 80], [300, 45], [300, 330]];
function tree(s, pick, live) {
  var br = s.branch.map(cols).slice(0, TREE.length);
  var svg = '<svg viewBox="0 0 600 360" class="gsp-tree" aria-hidden="true"><path d="M285 340 C290 280 288 230 292 190 L308 190 C312 230 310 280 318 340 Z" fill="#8b6b47"/><path d="M300 340 L230 352 M300 340 L370 352 M300 340 L300 358" stroke="#8b6b47" stroke-width="6" stroke-linecap="round"/>';
  br.forEach(function (b, i) {
    var p = TREE[i], kind = b[1] || '', col = kind === 'broken' ? '#94a3b8' : kind === 'grafted' ? '#38bdf8' : kind === 'root' ? '#d6a85c' : '#6fbf73';
    if (p[1] < 300) {
      var from = kind === 'broken' ? [300 + (p[0] - 300) * 0.35, 210 + (p[1] - 210) * 0.35] : [300, 215];
      svg += '<path d="M' + from[0] + ' ' + from[1] + ' Q' + ((300 + p[0]) / 2) + ' ' + (p[1] + 60) + ' ' + p[0] + ' ' + p[1] + '" fill="none" stroke="' + (kind === 'grafted' ? col : '#8b6b47') + '" stroke-width="9" stroke-linecap="round"' + (kind === 'broken' ? ' stroke-dasharray="14 10"' : '') + '/>';
      svg += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="54" ry="34" fill="' + col + '" fill-opacity="' + (i === pick ? 1 : 0.8) + '" stroke="' + (i === pick ? '#fff' : col) + '" stroke-width="' + (i === pick ? 6 : 2) + '"/>';
    } else svg += '<ellipse cx="' + p[0] + '" cy="' + (p[1] + 8) + '" rx="80" ry="20" fill="' + col + '" fill-opacity="' + (i === pick ? 1 : 0.8) + '" stroke="' + (i === pick ? '#fff' : col) + '" stroke-width="3"/>';
    svg += '<text x="' + p[0] + '" y="' + (p[1] + (p[1] < 300 ? 9 : 15)) + '" text-anchor="middle" font-size="' + (p[1] < 300 ? 26 : 20) + '" font-weight="800" fill="#05070d">' + (i + 1) + '</text>';
  });
  svg += '</svg>';
  var cur = br[pick] || br[0] || [];
  return '<div class="gsp-diagram gsp-treebox"><h4>' + esc(s.diagram) + '</h4>' + svg + '<div><div class="gsp-branches">' + br.map(function (b, i) {
    return live ? '<button type="button" class="gsp-chip' + (i === pick ? ' is-on' : '') + '" data-gsp-branch="' + i + '" aria-pressed="' + (i === pick) + '">' + (i + 1) + '. ' + esc(b[0]) + '</button>' : '';
  }).join('') + '</div>' + (live ? '<div class="gsp-branch-now" aria-live="polite">' + verse({ ref: cur[2] || '', text: cur[3] || '' }) + '</div>' : '') + '</div></div>';
}
function diagram(s, pick, live) { return s.branch.length ? tree(s, pick, live) : s.bar.length ? bars(s) : ''; }

/* ---------- step rail ---------- */
function rail(g, at, filter, P) {
  var h = '', last = null;
  g.steps.forEach(function (s, i) {
    if (s.phase !== last) { if (last !== null) h += '</div></div>'; last = s.phase; h += '<div class="gsp-phase" style="--c:' + s.color + ';' + (P ? '' : 'flex-grow:' + g.steps.filter(function (x) { return x.phase === s.phase; }).length) + '">' + (s.phase ? '<span class="gsp-phase-name">' + esc(s.phase) + '</span>' : '') + '<div class="gsp-dots">'; }
    var off = filter && s.kind !== filter;
    h += '<button type="button" class="gsp-dot' + (i === at ? ' is-on' : i < at ? ' is-past' : '') + '" data-gsp-step="' + i + '" title="' + esc(s.date + ' — ' + s.title) + '" aria-label="' + esc(lab('gsp_step') + ' ' + (i + 1) + ': ' + s.title) + '"' + (i === at ? ' aria-current="step"' : '') + (off ? ' disabled' : '') + '>' + (i + 1) + '</button>';
  });
  return '<div class="gsp-rail">' + h + (last !== null ? '</div></div>' : '') + '</div>';
}
function list(g, at, filter) {
  var h = '', last = null;
  g.steps.forEach(function (s, i) {
    if (filter && s.kind !== filter) return;
    if (s.phase && s.phase !== last) { last = s.phase; h += '<li class="gsp-lhead" style="--c:' + s.color + '">' + esc(s.phase) + '</li>'; }
    h += '<li><button type="button" class="gsp-stop' + (i === at ? ' is-on' : i < at ? ' is-past' : '') + '" style="--c:' + s.color + '" data-gsp-step="' + i + '"' + (i === at ? ' aria-current="step"' : '') + '><span class="gsp-num">' + (i + 1) + '</span><span class="gsp-copy"><b>' + esc(s.title) + '</b><span>' + esc([s.ref, s.ntref].filter(Boolean).join(' → ') || s.date) + '</span></span></button></li>';
  });
  return '<ol class="gsp-list">' + h + '</ol>';
}
function switches(g, st, P) {
  var chip = function (attr, v, t, on) { return '<button type="button" class="gsp-chip' + (on ? ' is-on' : '') + '" ' + attr + '="' + esc(v) + '" aria-pressed="' + on + '">' + esc(t) + '</button>'; };
  var h = '';
  if (g.hasReadings && !P) h += '<div class="gsp-switch" role="group" aria-label="' + esc(opt(g, 'readings')) + '">' + chip('data-gsp-mode', 'both', lab('gsp_both'), st.mode === 'both') + chip('data-gsp-mode', 'first', opt(g, 'first'), st.mode === 'first') + chip('data-gsp-mode', 'second', opt(g, 'second'), st.mode === 'second') + '</div>';
  if (g.set.filter && g.kinds.length > 1) h += '<div class="gsp-switch" role="group" aria-label="' + esc(g.set.filter) + '"><span class="gsp-mini">' + esc(g.set.filter) + '</span>' + chip('data-gsp-filter', '', lab('gsp_filter_all'), !st.filter) + g.kinds.map(function (k) { return chip('data-gsp-filter', k, k, st.filter === k); }).join('') + '</div>';
  return h;
}

/* ---------- map ---------- */
function makeMap(el, g, onPick) {
  var api = { at: -1, off: {}, dead: false, update: function (i) { api.at = i; if (api.draw) api.draw(); }, toggle: function (n) { api.off[n] = !api.off[n]; if (api.draw) api.draw(true); }, all: function () { if (api.fit) api.fit(); }, destroy: function () { api.dead = true; if (api.ro) api.ro.disconnect(); if (api.map) { try { api.map.remove(); } catch (e) {} api.map = null; } } };
  var PM = R().presentationMaps;
  Promise.resolve(PM && PM.load ? PM.load() : null).then(function () {
    var L = window.L;
    if (api.dead || !el.isConnected) return;
    if (!L) { el.innerHTML = '<p class="gsp-src">' + esc(lab('gsp_nomap')) + '</p>'; return; }
    var B = (PM && PM.basemaps) || {}, b = B[g.set.basemap] || B[R().basemap] || B.dark;
    var map = api.map = L.map(el, { zoomControl: true, zoomSnap: 0.25, scrollWheelZoom: false, attributionControl: false, keyboard: false });
    var tiles = [], credit = el.parentNode.querySelector('.gsp-credit');
    var base = function (defs, c, fb) {
      tiles.forEach(function (t) { map.removeLayer(t); }); tiles = [];
      if (credit) credit.textContent = c || '';
      var errs = 0;
      (defs || []).forEach(function (d, j) {
        var t = L.tileLayer(d.url, { maxZoom: 18, maxNativeZoom: d.max, opacity: d.opacity == null ? 1 : d.opacity, className: d.cls || '', referrerPolicy: 'strict-origin-when-cross-origin' }).addTo(map);
        if (fb && j === 0) t.on('tileerror', function () { if (++errs === 4 && !api.dead) base(b.fallback, b.fallbackCredit, false); });
        tiles.push(t);
      });
    };
    if (b) base(b.layers, b.credit, true);
    var layer = L.layerGroup().addTo(map), all = [], maxZ = num(g.set.zoom) || 13;
    g.steps.forEach(function (s) { if (s.lat !== null) { all.push([s.lat, s.lon]); s.paths.forEach(function (p) { all = all.concat(p.pts); }); } });
    g.places.forEach(function (p) { all.push([p.lat, p.lon]); });
    var frame = function (ps, z) { var px = Math.min(110, el.clientWidth / 4); if (ps.length) map.fitBounds(ps, { paddingTopLeft: [px, 70], paddingBottomRight: [px, 36], maxZoom: z || maxZ, animate: false }); };
    var view = function () {
      var s = g.steps[api.at];
      if (!s || s.lat === null) return frame(all);
      var z = num(s.zoom), ps = [[s.lat, s.lon]];
      s.paths.forEach(function (p) { ps = ps.concat(p.pts); });
      if (ps.length > 1) frame(ps, z || 16); else if (z) map.setView(ps[0], z, { animate: false }); else frame(all);
    };
    api.fit = function () { frame(all); };
    api.draw = function (keep) {
      if (!keep) view();
      layer.clearLayers();
      var s = g.steps[api.at] || {}, seen = {};
      if (g.route.length > 1) L.polyline(g.route, { color: '#e2b857', weight: 2, opacity: 0.55, dashArray: '5 6', interactive: false }).addTo(layer);
      (s.paths || []).forEach(function (p) { var ln = L.polyline(p.pts, { color: p.color, weight: 4, opacity: 0.95 }).addTo(layer); if (p.name) ln.bindTooltip(esc(p.name), { sticky: true }); });
      var pin = function (lat, lon, name, color, on, owners, note) {
        var n = on ? 24 : 14;
        var m = L.marker([lat, lon], { icon: L.divIcon({ className: 'gsp-pin' + (on ? ' is-on' : ''), html: '<span style="background:' + color + '"></span>', iconSize: [n, n], iconAnchor: [n / 2, n / 2] }), zIndexOffset: on ? 1000 : 0, keyboard: false, title: name }).addTo(layer);
        var dir = 'top', off = [0, -n / 2];
        if (on) { var x = map.latLngToContainerPoint([lat, lon]).x, wd = el.clientWidth; if (x < wd * 0.35) { dir = 'right'; off = [n / 2, 0]; } else if (x > wd * 0.65) { dir = 'left'; off = [-n / 2, 0]; } }
        m.bindTooltip(esc(name) + (note && !on ? '<br>' + esc(note) : ''), { direction: dir, offset: off, permanent: on, className: 'gsp-tip' });
        if (owners && owners.length) m.on('click', function () { onPick(owners[0]); });
      };
      var marks = [];
      g.steps.forEach(function (x, i) {
        if (x.lat === null) return;
        var k = x.lat + ',' + x.lon;
        if (!seen[k]) { seen[k] = { s: x, owners: [] }; marks.push(seen[k]); }
        seen[k].owners.push(i);
      });
      g.places.forEach(function (p) { if (!seen[p.lat + ',' + p.lon] && !api.off[p.layer]) pin(p.lat, p.lon, p.name, '#94a3b8', false, null, p.note); });
      marks.forEach(function (mk2) {
        var on = mk2.owners.indexOf(api.at) >= 0;
        if (!on && mk2.s.layer && api.off[mk2.s.layer]) return;
        pin(mk2.s.lat, mk2.s.lon, on ? s.place || s.title : mk2.s.place || mk2.s.title, on ? '#fde047' : mk2.s.color, on, mk2.owners);
      });
    };
    api.draw();
    if (window.ResizeObserver) { api.ro = new ResizeObserver(function () { if (api.map) { map.invalidateSize({ animate: false }); api.draw(); } }); api.ro.observe(el); }
  }).catch(function () { if (!api.dead) el.innerHTML = '<p class="gsp-src">' + esc(lab('gsp_nomap')) + '</p>'; });
  return api;
}
function mapShell(g) {
  var names = [];
  g.steps.concat(g.places).forEach(function (x) { if (x.layer && names.indexOf(x.layer) < 0) names.push(x.layer); });
  return '<div class="gsp-mapbox"><div class="gsp-maphead"><span class="gsp-mini">' + esc(lab('gsp_map')) + '</span>' + names.map(function (n) { return '<button type="button" class="gsp-chip is-on" data-gsp-layer="' + esc(n) + '" aria-pressed="true">' + esc(n) + '</button>'; }).join('') + '<button type="button" class="gsp-chip" data-gsp-all>' + esc(lab('gsp_all')) + '</button></div><div class="gsp-map"></div><div class="gsp-legend"></div><div class="gsp-credit"></div></div>';
}
function legend(s) { return s.paths.filter(function (p) { return p.name; }).map(function (p) { return '<span><i style="background:' + p.color + '"></i>' + esc(p.name) + '</span>'; }).join(''); }

/* ---------- one live step-through, for the page or for Presentation Mode ---------- */
function mount(host, g, o) {
  var st = { at: Math.max(0, Math.min(g.steps.length - 1, o.at || 0)), mode: 'both', filter: '', pick: 0, timer: null };
  var P = !!o.present;
  host.classList.add('gsp', P ? 'gsp-present' : 'gsp-live');
  host.classList.toggle('gsp-hasmap', g.hasMap);
  host.innerHTML = (P ? '' : '<div class="gsp-top"><div class="gsp-ctl"></div><div class="gsp-sw"></div></div><div class="gsp-railbox"></div>') +
    (P ? (g.hasMap ? '<div class="gsp-railbox"></div>' + mapShell(g) : '') + '<div class="gsp-extra"></div><div class="gsp-sw"></div>' + (g.hasMap ? '' : '<div class="gsp-listbox"></div>')
      : '<div class="gsp-main"><div class="gsp-now" aria-live="polite"></div>' + (g.hasMap ? '<div class="gsp-aside">' + mapShell(g) + '<div class="gsp-extra"></div></div>' : '') + '</div>');
  var q = function (c) { return host.querySelector('.' + c); };
  var shown = function () { return g.steps.filter(function (s) { return !st.filter || s.kind === st.filter; }).map(function (s) { return s.i; }); };
  var step = function (d) { var l = shown(), k = l.indexOf(st.at) + d; return k >= 0 && k < l.length ? l[k] : -1; };
  var stop = function () { if (st.timer) { clearInterval(st.timer); st.timer = null; } };
  var go = function (i) { if (i < 0 || !g.steps[i]) return; if (P) o.jump(i); else set(i); };
  var map = g.hasMap ? makeMap(q('gsp-map'), g, function (i) { stop(); go(i); }) : null;
  function set(i) { if (i !== st.at) st.pick = 0; st.at = i; paint(); if (map) map.update(i); }
  function ctl() {
    if (P) return;
    q('gsp-ctl').innerHTML = '<button type="button" class="btn small" data-gsp-ctl="prev"' + (step(-1) < 0 ? ' disabled' : '') + '>' + esc(lab('gsp_prev')) + '</button><button type="button" class="btn small" data-gsp-ctl="play" aria-pressed="' + !!st.timer + '">' + esc(lab(st.timer ? 'gsp_pause' : 'gsp_play')) + '</button><button type="button" class="btn small gold" data-gsp-ctl="next"' + (step(1) < 0 ? ' disabled' : '') + '>' + esc(lab('gsp_next')) + '</button><span class="gsp-count">' + esc(lab('gsp_step') + ' ' + (st.at + 1) + ' ' + lab('gsp_of') + ' ' + g.steps.length) + '</span>';
  }
  function paint() {
    var s = g.steps[st.at], dg = diagram(s, st.pick, true);
    ctl();
    q('gsp-sw').innerHTML = switches(g, st, P);
    if (q('gsp-railbox')) q('gsp-railbox').innerHTML = rail(g, st.at, st.filter, P);
    if (q('gsp-legend')) q('gsp-legend').innerHTML = legend(s);
    if (P) {
      q('gsp-extra').innerHTML = (s.bar.length ? '' : dg) + links(s.links, true) + (o.extra || '');
      if (!g.hasMap) q('gsp-listbox').innerHTML = list(g, st.at, st.filter);
      var on = host.querySelector('.gsp-stop.is-on'), sc = host.closest('.sp-tl-scroll'), lb = q('gsp-listbox');
      if (on && lb.scrollHeight > lb.clientHeight + 2) lb.scrollTop = on.offsetTop - lb.clientHeight / 3;
      if (on && sc && !g.hasMap && !dg) { var r = on.getBoundingClientRect(), b = sc.getBoundingClientRect(); if (r.bottom > b.bottom || r.top < b.top) sc.scrollTop += r.top - b.top - b.height / 3; }
      return;
    }
    if (g.hasMap) q('gsp-extra').innerHTML = dg;
    q('gsp-now').innerHTML = '<div class="gsp-eyebrow" style="--c:' + s.color + '">' + esc([s.phase, s.date].filter(Boolean).join(' · ')) + '</div><h3>' + esc(s.title) + '</h3>' + meta(s) + sides(g, s) + words(s, true) + (g.hasMap ? '' : dg) + figs(s) + readings(g, s, st.mode) + links(s.links) + src(s);
  }
  host.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('button'); if (!t || !host.contains(t)) return;
    var a = function (n) { return t.getAttribute('data-gsp-' + n); };
    if (a('step') !== null) { stop(); go(Number(a('step'))); }
    else if (a('mode')) { st.mode = a('mode'); paint(); }
    else if (a('filter') !== null) { stop(); st.filter = a('filter'); var l = shown(); if (l.indexOf(st.at) < 0) { paint(); go(l[0]); } else paint(); }
    else if (a('branch') !== null) { st.pick = Number(a('branch')); paint(); }
    else if (a('layer') !== null && map) { map.toggle(a('layer')); var on = !map.off[a('layer')]; t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', String(on)); }
    else if (a('all') !== null && map) map.all();
    else if (a('full') !== null && o.full) o.full();
    else if (a('go')) {
      var id = a('go'), en = a('entry'), SP = R().studyPresentation;
      if (/^p/.test(en) || !SP) location.hash = 'layer=' + id + (en ? '&entry=' + en : '');
      else SP.play([id], /^\d+$/.test(en) ? Number(en) : 0);
    }
    else if (a('ctl') === 'prev' || a('ctl') === 'next') { stop(); go(step(a('ctl') === 'next' ? 1 : -1)); }
    else if (a('ctl') === 'play') {
      if (st.timer) stop();
      else {
        if (step(1) < 0) set(shown()[0]);
        st.timer = setInterval(function () { if (!host.isConnected || step(1) < 0) { stop(); if (host.isConnected) ctl(); return; } set(step(1)); }, 9000);
      }
      ctl();
    }
  });
  set(st.at);
  return { update: function (i) { if (g.steps[i] && i !== st.at) { if (st.filter && g.steps[i].kind !== st.filter) st.filter = ''; set(i); } else if (!g.steps[i]) { /* the closing slide */ } }, destroy: function () { stop(); if (map) map.destroy(); } };
}

/* ---------- model ---------- */
function viewsHtml(g) {
  if (!g.views.length) return '';
  return '<p class="gsp-decide">' + esc(lab('gsp_decide')) + '</p><div class="gbs-views">' + g.views.map(function (v, i) { return '<div class="gbs-view gsp-r-' + (i ? 'second' : 'first') + '"><h3>' + esc(v.title) + '</h3>' + mk(v.body) + '</div>'; }).join('') + '</div>';
}
function slideHtml(g, s) {
  return '<div class="gsp gsp-slide">' + meta(s) + sides(g, s) + words(s, false) + (s.bar.length ? bars(s) : '') + readings(g, s, 'both') + src(s) + '</div>';
}
function fill(m, g, extra) {
  var d = g.d, pic = local(d.picture) && !extra ? [{ src: d.picture, title: d.title, caption: d.credit || '' }] : [];
  g.steps.forEach(function (s, i) {
    R().addEntry(m, { name: s.title, desc: s.history || s.scripture || '' }, { title: s.title, date: [s.phase, s.date].filter(Boolean).join(' · '), coords: s.lat !== null ? [s.lat, s.lon] : undefined, pin: false, images: s.pics.length ? s.pics : i === 0 ? pic : [], html: slideHtml(g, s) });
  });
  if (g.views.length) {
    var t = opt(g, 'readings');
    R().addEntry(m, { name: t, desc: lab('gsp_decide') }, { title: t, date: '', pin: false, images: [], html: '<div class="gbs gsp gsp-slide">' + viewsHtml(g) + '</div>' });
  }
  m.visual = { label: lab('gsp_label'), eyebrow: g.set.visual || lab('gsp_label'), hint: g.set.hint || lab('gsp_present_hint'),
    mount: function (host, i, jump) { return mount(host, g, { present: true, at: i, jump: jump, extra: extra ? extra.html : '', full: extra && extra.full }); } };
  return m;
}
function panel(g) {
  return '<section class="map-panel gsp-panel"><div class="map-toolbar"><h2>' + esc(g.set.visual) + ' <span>' + esc(g.set.hint || lab('gsp_hint')) + '</span></h2></div><div class="gsp-host"></div></section>';
}
function live(g) {
  var host = document.querySelector('#main .gsp-host');
  if (!host) return null;
  if (live.cur) live.cur.destroy();
  return (live.cur = mount(host, g, {}));
}
function model(d) {
  var g = parse(d), m = R().newModel();
  m.cmsStudy = true; m.credit = d.sources || ''; m.mapAfter = true;
  fill(m, g);
  var fig = local(d.picture) ? '<figure class="gbs-figure"><button type="button" class="image-button" data-enlarge aria-label="Enlarge image: ' + esc(d.title) + '"><img src="' + esc(d.picture) + '" alt="' + esc(d.title) + '"></button>' + (d.credit ? '<figcaption>' + esc(d.credit) + '</figcaption>' : '') + '</figure>' : '';
  m.custom = '<div class="gbs gsp-page">' + panel(g) +
    '<section class="panel gbs gbs-lead">' + fig + '<div>' + (d.sub ? '<p class="scripture">' + esc(d.sub) + '</p>' : '') + '<h2>' + esc(S().label('overview')) + '</h2>' + mk(d.intro) + mk(d.meaning) + '</div></section>' +
    (g.views.length ? '<section class="panel gbs gsp"><h2>' + esc(opt(g, 'readings')) + '</h2>' + viewsHtml(g) + '</section>' : '') +
    (d.passages ? '<section class="panel gbs"><h2>' + esc(S().label('says') || 'Scripture') + '</h2>' + S().parse.passages(d.passages).map(function (p) { return '<h3 class="scripture">' + esc(p.ref) + '</h3><p>' + p.verses.map(function (v) { return '<sup>' + esc(v[0]) + '</sup> ' + said(v[1], p.ref); }).join(' ') + '</p>'; }).join('') + '</section>' : '') +
    (d.notes ? '<section class="panel gbs">' + (/^##\s/.test(d.notes) ? '' : '<h2>' + esc(S().label('notes')) + '</h2>') + mk(d.notes) + '</section>' : '') +
    (g.related.length ? '<section class="panel gbs gsp"><h2>' + esc(lab('gsp_related')) + '</h2>' + links(g.related) + '</section>' : '') + '</div>';
  var cur = null;
  m.mount = function () { cur = live(g); };
  m.customJump = function (v) { var i = Number(v); if (cur && g.steps[i]) cur.update(i); window.scrollTo(0, 0); };
  return m;
}

/* ---------- guided presentation attached to an existing study ---------- */
function addTo(list2) { guides = {}; (list2 || []).forEach(function (s) { if (s && s.category === GUIDE && s.group) guides[s.group] = s.id; }); }
function hasGuide(id) { return Object.prototype.hasOwnProperty.call(guides, id); }
function guide(id) {
  var W = window.GsWordsOfChrist;
  return Promise.all([S().get(guides[id]), W ? W.load() : null]).then(function (r) { var g = parse(r[0]); return g.steps.length > 1 ? g : null; }).catch(function () { return null; });
}
function attachGuide(id, m) {
  if (!hasGuide(id)) return Promise.resolve(m);
  return guide(id).then(function (g) {
    if (!g) return m;
    m.top = (m.top || '') + '<div class="gbs">' + panel(g) + '</div>';
    var before = m.mount; m.mount = function () { if (before) before(); live(g); };
    return m;
  });
}
function guideModel(id, full) {
  return guide(id).then(function (g) {
    if (!g) return null;
    return fill(R().newModel(), g, { html: full ? '<div class="gsp-links"><button type="button" class="btn small ghost" data-gsp-full>' + esc(lab('gsp_full_list')) + '</button></div>' : '', full: full });
  });
}
window.GsStudySteps = { guideCategory: GUIDE, isSteps: isSteps, parse: parse, model: model, addTo: addTo, hasGuide: hasGuide, attachGuide: attachGuide, guideModel: guideModel, defaults: DEFAULTS };
})();
