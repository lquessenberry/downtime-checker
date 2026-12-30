/* Prophecy visuals for the globalbiblehistory.app Website View (Single Directory Component gbh-prophecy-visuals).
 * The Fall of Tyre, Cyrus Named in Advance and the Fall of Nineveh are shown here.
 * Shared map and page helpers come from GsBibleStudyVisuals (loaded first through
 * this library's dependency on gs_web_app/gbh_parable_visuals). */
(function () {
'use strict';
var IDS = ['bp-fall-of-tyre', 'bp-cyrus-named', 'bp-fall-of-nineveh'];
var V = window.GsBibleStudyVisuals;
var PROPHECY_DEFAULTS = {
  v_hint: 'Select any step to read it, or press Play to walk through the timeline.',
  v_read: 'Read this step ↓',
  v_start: 'Select a step, or press ▶ Play.',
  v_fulfills: 'Verse tied to this step',
  v_history: 'Historical record',
  v_sources: 'Sources',
  v_diagram: 'Diagram',
  tyre_title: 'The Fall of Tyre — From Ezekiel’s Prophecy to Alexander’s Causeway',
  tyre_span: 'About 254 years from the prophecy (c. 586 BC) to the fall of the island city (332 BC)',
  tyre_diagram: 'Tyre: the mainland city, the island and Alexander’s causeway',
  tyre_mainland: 'Old Tyre (mainland city)',
  tyre_island: 'Island city of Tyre',
  tyre_causeway: 'Causeway, 332 BC',
  tyre_sea: 'Mediterranean Sea',
  tyre_strait: 'Strait, about 700 m (4 stadia)',
  tyre_diagram_note: 'Alexander’s men built the causeway from the mainland toward the island, using rubble from the old mainland city (Diodorus Siculus 17.40; Quintus Curtius 4.2; Arrian, Anabasis 2.18). The strait was about four stadia wide (Diodorus 17.40). Sand later built up along the causeway and joined the island to the mainland. Positions are schematic.',
  cyrus_title: 'Cyrus Named in Advance — Isaiah to the Decree',
  cyrus_gap: 'Roughly 150 years',
  cyrus_gap_note: 'From Isaiah’s naming of Cyrus (Isaiah’s ministry, 8th century BC, about 700 BC) to Cyrus taking Babylon in 539 BC.',
  nineveh_title: 'The Fall of Nineveh — Nahum’s Prophecy and the Record of 612 BC',
  nineveh_span: 'Nahum (between 663 and 612 BC) → the fall of Nineveh, 612 BC',
};
var H = V && V.register ? V.register({
  defaults: PROPHECY_DEFAULTS,
  owns: function (id) { return Object.prototype.hasOwnProperty.call(PROPHECIES, id); },
  mountPage: mountProphecyPage,
  onClick: prophecyClick,
  present: function (id) { return presentProphecy(id, PROPHECIES[id]); },
  stepsOf: stepsOf
}) : {};
var S=H.S, detail=H.detail, esc=H.esc, lab=H.lab, makeMap=H.makeMap, page=H.page,
    pinIcon=H.pinIcon, present=H.present, scrollToEntry=H.scrollToEntry, stopPlay=H.stopPlay, controls=H.controls;

var PROPHECIES = { 'bp-fall-of-tyre': 'tyre', 'bp-cyrus-named': 'cyrus', 'bp-fall-of-nineveh': 'nineveh' };
var COLORS = ['#f59e0b', '#38bdf8', '#a78bfa', '#f87171', '#34d399', '#f472b6', '#fbbf24'];
/* ---------- prophecy timeline model ---------- */
function stepsOf(d) {
  return S().parse.timeline(d.timeline || '').map(function (e, i) {
    return { i: i, date: adDate(e.date), title: e.title, place: e.place, lat: e.lat, lon: e.lon, ref: e.ref || '', verse: e.verse || '', scripture: e.scripture || '', history: e.history || '', source: e.source || '' };
  });
}
/* Modern-era dates (AD) are labelled so they are not read as BC. */
function adDate(date) {
  var t = String(date || '').trim();
  if (/\bBC\b|\bAD\b|\bCE\b/i.test(t)) return t;
  var m = /^(c\.\s*)?(\d{3,4})\b/.exec(t);
  if (m && Number(m[2]) >= 500 && !/century/i.test(t)) return 'AD ' + t;
  return t;
}
function findStep(steps, re) { for (var i = 0; i < steps.length; i++) if (re.test(steps[i].date + ' ' + steps[i].title)) return i; return -1; }
function wrap(text, max) {
  var words = String(text || '').split(/\s+/), lines = [], cur = '';
  words.forEach(function (w) { if ((cur + ' ' + w).trim().length > max) { if (cur) lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
  if (cur) lines.push(cur);
  return lines;
}
function arcPath(x1, x2, y, h) {
  var c = (x1 + x2) / 2, rx = (x2 - x1) / 2, k = 0.5523;
  return 'M ' + x1 + ' ' + y + ' C ' + x1 + ' ' + (y - h * k) + ' ' + (c - rx * k) + ' ' + (y - h) + ' ' + c + ' ' + (y - h) + ' C ' + (c + rx * k) + ' ' + (y - h) + ' ' + x2 + ' ' + (y - h * k) + ' ' + x2 + ' ' + y;
}
function textW(t, fs, bold) { return String(t || '').length * fs * (bold ? 0.6 : 0.54); }
function fitLines(text, maxW, fs, bold) {
  var words = String(text || '').split(/\s+/).filter(Boolean), lines = [], cur = '';
  words.forEach(function (w) { var t = (cur + ' ' + w).trim(); if (cur && textW(t, fs, bold) > maxW) { lines.push(cur); cur = w; } else cur = t; });
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}
function timelineSvg(kind, steps, active, attr) {
  var n = steps.length, W = 760, pad = 22, x0 = 84, x1 = 676;
  var X = steps.map(function (s, i) { return n === 1 ? W / 2 : x0 + i * (x1 - x0) / (n - 1); });
  var spans = [];
  if (kind === 'tyre') {
    var a = findStep(steps, /Ezekiel announces|586/i), b = -1;
    steps.forEach(function (s, i) { if (/332/.test(s.date) && /falls/i.test(s.title)) b = i; });
    if (b < 0) b = findStep(steps, /island city falls/i);
    if (a >= 0 && b > a) spans.push({ a: a, b: b, label: 'Prophecy → fulfillment: ' + lab('tyre_span'), col: '#f87171' });
  } else if (kind === 'cyrus') {
    var c0 = findStep(steps, /Isaiah names/i); if (c0 < 0) c0 = 0;
    var c1 = findStep(steps, /Babylon falls/i); if (c1 < 0) c1 = findStep(steps, /539/);
    if (c1 > c0) spans.push({ a: c0, b: c1, label: 'Prophecy → fulfillment: ' + lab('cyrus_gap') + ' (c. 700 BC → 539 BC)', col: '#f87171' });
  } else if (kind === 'nineveh') {
    var n0 = findStep(steps, /Nahum|flood|663\s*[–-]\s*612/i);
    if (n0 < 0) n0 = findStep(steps, /663/);
    var n1 = findStep(steps, /Nineveh falls/i);
    if (n1 < 0) n1 = findStep(steps, /^612 BC/);
    if (n0 >= 0 && n1 > n0) spans.push({ a: n0, b: n1, label: 'Prophecy → fulfillment: ' + lab('nineveh_span'), col: '#f87171' });
  }
  // Title: wraps to fit inside the card.
  var titleFs = 24, titleLines = fitLines(lab(kind + '_title'), W - 2 * pad - 8, titleFs, true);
  var titleY = 16 + titleFs;
  var cursor = titleY + (titleLines.length - 1) * (titleFs + 6) + 14;
  // Span labels sit above their arc, wrapped and kept inside the card.
  spans.forEach(function (sp) {
    sp.lines = fitLines(sp.label, W - 2 * pad - 8, 17, true);
    sp.labelTop = cursor;
    cursor += sp.lines.length * 21 + 6;
    sp.h = 64;
    sp.base = cursor + sp.h;
    cursor = sp.base;
  });
  var y = spans.length ? cursor : cursor + 26;
  // Step labels under the line, each kept inside the card and clear of its neighbours.
  var slot = n > 1 ? (x1 - x0) / (n - 1) : W - 2 * pad;
  var dateFs = n > 6 ? 13 : 15, titleFs2 = 12.5;
  var labs = steps.map(function (st, i) {
    var maxW = Math.min(slot - 6, 2 * Math.min(X[i] - pad, W - pad - X[i]));
    return { dl: fitLines(st.date, maxW, dateFs, true), tl: fitLines(st.title, maxW, titleFs2, false) };
  });
  var below = 0;
  labs.forEach(function (l) { below = Math.max(below, 50 + (l.dl.length - 1) * 18 + 4 + l.tl.length * 15); });
  var h = y + below + 16;
  var s = '<svg class="gbv-svg" viewBox="0 0 ' + W + ' ' + h + '" role="group" aria-label="' + esc(lab(kind + '_title')) + '">' +
    '<rect x="2" y="2" width="' + (W - 4) + '" height="' + (h - 4) + '" rx="14" fill="#0B1120" stroke="#3a4a6b" stroke-width="1.5"/>' +
    titleLines.map(function (t, j) { return '<text class="gbv-title" x="' + W / 2 + '" y="' + (titleY + j * (titleFs + 6)) + '" text-anchor="middle" fill="#f3d58a" font-family="Georgia,serif" font-size="' + titleFs + '" font-weight="700">' + esc(t) + '</text>'; }).join('');
  spans.forEach(function (sp) {
    s += sp.lines.map(function (t, j) { return '<text class="gbv-span" x="' + W / 2 + '" y="' + (sp.labelTop + 16 + j * 21) + '" text-anchor="middle" fill="#fca5a5" font-size="17" font-weight="800">' + esc(t) + '</text>'; }).join('') +
      '<path class="gbv-arc" data-gbv-arc="' + sp.a + '-' + sp.b + '" d="' + arcPath(X[sp.a], X[sp.b], sp.base, sp.h) + '" fill="none" stroke="' + sp.col + '" stroke-width="3.5"/>' +
      '<circle cx="' + X[sp.a] + '" cy="' + sp.base + '" r="4" fill="' + sp.col + '"/><circle cx="' + X[sp.b] + '" cy="' + sp.base + '" r="4" fill="' + sp.col + '"/>';
  });
  s += '<line x1="' + (X[0] - 24) + '" y1="' + y + '" x2="' + (X[n - 1] + 24) + '" y2="' + y + '" stroke="rgba(255,255,255,0.18)" stroke-width="6" stroke-linecap="round"/>';
  if (active > 0) s += '<line class="gbv-progress" x1="' + X[0] + '" y1="' + y + '" x2="' + X[active] + '" y2="' + y + '" stroke="#fde68a" stroke-width="6" stroke-linecap="round"/>';
  steps.forEach(function (st, i) {
    var on = i === active, reached = active >= 0 && i < active, col = COLORS[i % COLORS.length], x = X[i];
    var dl = labs[i].dl, tl = labs[i].tl, base = y + 50;
    s += '<g class="gbv-node' + (on ? ' is-active' : reached ? ' is-reached' : '') + '" role="button" tabindex="0" ' + attr(i) + ' aria-label="' + esc(st.date + ' — ' + st.title) + '">' +
      '<rect x="' + (x - slot / 2 + 2) + '" y="' + (y - 22) + '" width="' + (slot - 4) + '" height="' + (below - 20) + '" rx="8" fill="transparent"/>' +
      (on ? '<circle class="gbv-pulse" cx="' + x + '" cy="' + y + '" r="15" fill="none" stroke="#fde047" stroke-width="3"/>' : '') +
      '<circle cx="' + x + '" cy="' + y + '" r="' + (on ? 13 : 9) + '" fill="' + col + '" stroke="' + (on ? '#fde047' : '#ffffff') + '" stroke-width="' + (on ? 3.5 : 2.5) + '"/>' +
      '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" fill="#05070d" font-size="12" font-weight="800">' + (i + 1) + '</text>';
    dl.forEach(function (t, j) { s += '<text class="gbv-date" x="' + x + '" y="' + (base + j * 18) + '" text-anchor="middle" fill="' + (on ? '#fde047' : '#f8fafc') + '" font-size="' + dateFs + '" font-weight="800">' + esc(t) + '</text>'; });
    tl.forEach(function (t, j) { s += '<text class="gbv-stitle" x="' + x + '" y="' + (base + dl.length * 18 + 4 + j * 15) + '" text-anchor="middle" fill="' + (on ? '#fde047' : '#cbd5e1') + '" font-size="' + titleFs2 + '">' + esc(t) + '</text>'; });
    s += '</g>';
  });
  return s + '</svg>';
}
function stepList(steps, active, attr) {
  return '<ol class="gbv-list">' + steps.map(function (st, i) {
    return '<li><button type="button" class="gbv-stop' + (i === active ? ' is-active' : (active >= 0 && i < active ? ' is-reached' : '')) + '" ' + attr(i) + ' style="--c:' + COLORS[i % COLORS.length] + '"><span class="gbv-dot">' + (i + 1) + '</span><span class="gbv-txt"><b>' + esc(st.date) + '</b><span>' + esc(st.title) + (st.ref ? ' · ' + esc(st.ref) : '') + '</span></span></button></li>';
  }).join('') + '</ol>';
}
function nowHtml(steps, active, readAttr) {
  var n = steps.length, h = '<div class="gbv-now" aria-live="polite">';
  if (active < 0 || !steps[active]) return h + '<div class="eyebrow">' + esc(lab('v_step').toUpperCase()) + '</div><p class="muted">' + esc(lab('v_start')) + '</p></div>';
  var st = steps[active];
  h += '<div class="eyebrow">' + esc(lab('v_step')) + ' ' + (active + 1) + ' ' + esc(lab('v_of')) + ' ' + n + ' · ' + esc(st.date) + '</div><h3>' + esc(st.title) + '</h3>' +
    (st.place ? '<p class="muted">📍 ' + esc(st.place) + '</p>' : '') +
    '<div class="gbv-compare"><div class="gbv-side"><h4>' + esc(lab('v_fulfills')) + '</h4>' + (st.ref ? '<p class="scripture">' + esc(st.ref) + '</p>' : '') + (st.verse ? '<blockquote>“' + (window.GsWordsOfChrist ? window.GsWordsOfChrist.html(st.verse, st.ref, esc) : esc(st.verse)) + '”</blockquote>' : '') + (st.scripture ? '<p>' + esc(st.scripture) + '</p>' : '') + '</div>' +
    '<div class="gbv-side"><h4>' + esc(lab('v_history')) + '</h4>' + (st.history ? '<p>' + esc(st.history) + '</p>' : '') + (st.source ? '<p class="muted gbv-src">' + esc(lab('v_sources')) + ': ' + esc(st.source) + '</p>' : '') + '</div></div>' +
    (readAttr ? '<button type="button" class="btn small ghost" ' + readAttr + '>' + esc(lab('v_read')) + '</button>' : '');
  return h + '</div>';
}
function tyreDiagram(steps, active) {
  var causewayOn = active >= 0 && steps[active] && (/causeway|today/i.test(steps[active].title) || (/332/.test(steps[active].date)));
  var siegeOn = active >= 0 && steps[active] && /585|571/.test(steps[active].date);
  var s = '<svg class="gbv-diagram" viewBox="0 0 640 330" role="img" aria-label="' + esc(lab('tyre_diagram')) + '">' +
    '<rect width="640" height="330" rx="12" fill="#0a2a43"/>' +
    '<path d="M0 0 H150 Q175 80 160 165 Q150 250 170 330 H0 Z" fill="#3b4a3a" stroke="#8a9a72" stroke-width="2"/>' +
    '<text x="70" y="30" text-anchor="middle" fill="#d9e2c8" font-size="14" font-weight="700">Mainland</text>' +
    '<text x="420" y="36" text-anchor="middle" fill="#9fd3f0" font-size="16" font-style="italic">' + esc(lab('tyre_sea')) + '</text>' +
    '<ellipse cx="118" cy="170" rx="34" ry="52" fill="' + (siegeOn ? '#b45309' : '#8b7355') + '" stroke="#f3d58a" stroke-width="2"/>' +
    '<rect x="104" y="140" width="10" height="18" fill="#e7d7b1"/><rect x="122" y="160" width="12" height="20" fill="#e7d7b1"/><rect x="108" y="186" width="14" height="14" fill="#e7d7b1"/>' +
    '<text x="118" y="246" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="700">' + esc(lab('tyre_mainland')) + '</text>' +
    '<path d="M160 158 L392 150 L394 190 L160 184 Z" fill="' + (causewayOn ? '#e2b857' : '#8a7a55') + '" stroke="' + (causewayOn ? '#fde047' : '#c2b280') + '" stroke-width="' + (causewayOn ? 3 : 1.5) + '"' + (causewayOn ? '' : ' stroke-dasharray="7 5" opacity="0.75"') + '/>' +
    '<text x="276" y="140" text-anchor="middle" fill="' + (causewayOn ? '#fde047' : '#e7d7b1') + '" font-size="14" font-weight="700">' + esc(lab('tyre_causeway')) + '</text>' +
    '<text x="276" y="212" text-anchor="middle" fill="#9fd3f0" font-size="12">' + esc(lab('tyre_strait')) + '</text>' +
    '<path d="M396 92 Q470 70 520 104 Q548 150 530 214 Q500 262 440 250 Q392 236 392 170 Z" fill="#8b7355" stroke="#f3d58a" stroke-width="3"/>' +
    '<path d="M404 100 Q470 82 512 110 Q536 150 522 208 Q494 250 444 240 Q402 228 402 170 Z" fill="none" stroke="#d6c39a" stroke-width="4" stroke-dasharray="3 3"/>' +
    '<rect x="440" y="130" width="16" height="22" fill="#e7d7b1"/><rect x="470" y="160" width="18" height="24" fill="#e7d7b1"/><rect x="436" y="180" width="14" height="18" fill="#e7d7b1"/>' +
    '<text x="462" y="282" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="700">' + esc(lab('tyre_island')) + '</text>' +
    (siegeOn ? '<text x="118" y="104" text-anchor="middle" fill="#fca5a5" font-size="13" font-weight="700">Babylonian siege</text>' : '') +
    '</svg>';
  return '<figure class="gbv-fig">' + s + '<figcaption>' + esc(lab('tyre_diagram_note')) + '</figcaption></figure>';
}
function prophecyMap(el, steps, places, routeText, active, onPick) {
  return makeMap(el).then(function (mm) {
    if (!mm) { el.innerHTML = '<p class="muted">The map could not be loaded.</p>'; return null; }
    var L = mm.L, map = mm.map, pts = [], markers = [];
        var rp = String(routeText || '').split(';').map(function (p) { return p.split(',').map(Number); }).filter(function (c) { return c.length === 2 && isFinite(c[0]) && isFinite(c[1]); });
    if (rp.length > 1) L.polyline(rp, { color: '#e2b857', weight: 3, dashArray: '6 5' }).addTo(map);
    var seen = {};
    steps.forEach(function (st, i) {
      if (!isFinite(st.lat) || !isFinite(st.lon) || st.lat === null) return;
      var k = st.lat + ',' + st.lon;
      pts.push([st.lat, st.lon]);
      if (seen[k] !== undefined) { markers[seen[k]].owners.push(i); return; }
      seen[k] = markers.length;
      markers.push({ owners: [i], lat: st.lat, lon: st.lon, name: st.place || st.title });
    });
    (places || []).forEach(function (p) {
      if (p.lat === null || !isFinite(p.lat)) return;
      var k = p.lat + ',' + p.lon; pts.push([p.lat, p.lon]);
      if (seen[k] === undefined) { seen[k] = markers.length; markers.push({ owners: [], lat: p.lat, lon: p.lon, name: p.name }); }
    });
    markers.forEach(function (mk) {
      var m = L.marker([mk.lat, mk.lon], { icon: pinIcon(L, '#e2b857', false, ''), title: mk.name }).addTo(map).bindTooltip(esc(mk.name), { direction: 'top' });
      mk.layer = m;
      m.on('click', function () { if (mk.owners.length && onPick) onPick(mk.owners[0]); });
    });
    if (pts.length) map.fitBounds(pts, { padding: [28, 28], maxZoom: 13 }); else map.setView([33, 35], 6);
    setTimeout(function () { map.invalidateSize(); if (pts.length) map.fitBounds(pts, { padding: [28, 28], maxZoom: el.closest('.gbv-present') ? 8 : 13 }); }, 80);
    return { update: function (a) {
      markers.forEach(function (mk) { var on = a >= 0 && mk.owners.indexOf(a) >= 0; mk.layer.setIcon(pinIcon(L, on ? '#fde047' : '#e2b857', on, '')); if (on) mk.layer.setZIndexOffset(1000); });
      if (a >= 0 && steps[a] && isFinite(steps[a].lat) && steps[a].lat !== null && pts.length > 1) map.panTo([steps[a].lat, steps[a].lon], { animate: true });
    } };
  });
}

function prophecyPanelHtml(kind, key) {
  var steps = page.steps, a = page.active;
  var attr = function (i) { return 'data-gbv-step="' + i + '" data-gbv-key="' + key + '"'; };
  var side = kind === 'tyre' ? '<div class="gbv-side-visual"><h3>' + esc(lab('tyre_diagram')) + '</h3>' + tyreDiagram(steps, a) + '</div>' : '';
  return '<section class="map-panel gbv gbv-' + kind + '" id="gbv-panel" aria-label="' + esc(lab(kind + '_title')) + '"><div class="map-toolbar"><h2>🕰 ' + esc(lab('v_timeline')) + ' <span>— ' + esc(lab('v_hint')) + '</span></h2></div>' +
    '<div class="gbv-body">' + controls(a, steps.length, page.playing, key) +
    '<div class="gbv-chart">' + timelineSvg(kind, steps, a, attr) + '</div>' + stepList(steps, a, attr) +
    '<div class="gbv-lower' + (side ? ' has-side' : '') + '">' + nowHtml(steps, a, a >= 0 ? 'data-gbv-read="' + a + '"' : '') + side + '</div>' +
    (kind === 'cyrus' ? '<p class="gbv-note">' + esc(lab('cyrus_gap_note')) + '</p>' : '') +
    '<div class="gbv-mapwrap"><h3>' + esc(lab('v_map')) + '</h3><div class="gbv-map" id="gbv-map"></div></div>' +
    '</div></section>';
}
function paintProphecy(kind) {
  var host = document.getElementById('gbv-panel'); if (!host) return;
  var fresh = document.createElement('div'); fresh.innerHTML = prophecyPanelHtml(kind, 'page');
  host.querySelector('.gbv-body').replaceWith(fresh.querySelector('.gbv-body'));
  mountProphecyMap(kind);
}
function mountProphecyMap(kind) {
  var el = document.getElementById('gbv-map'); if (!el) return;
  var places = S().parse.places((page.d && page.d.places) || '');
  prophecyMap(el, page.steps, places, page.d && page.d.route, page.active, function (i) { stopPlay(); page.active = i; paintProphecy(kind); scrollToEntry(i); }).then(function (m) { page.map = m; if (m) m.update(page.active); });
}
function presentProphecy(id, kind) {
  return detail(id).then(function (d) {
    var steps = stepsOf(d);
    return {
      label: lab('v_timeline'), eyebrow: lab('v_timeline') + ' · ' + lab(kind + '_title'), hint: 'Select any step on the timeline to go to that stop.',
      mount: function (host, index, jump) {
        var at = index, tab = 'timeline';
        present.jump = jump;
        host.classList.add('gbv', 'gbv-present', 'gbv-' + kind);
        function draw() {
          var attr = function (i) { return 'data-gbv-step="' + i + '" data-gbv-key="present"'; };
          var tabs = kind === 'tyre' ? '<div class="gbv-controls" role="group"><button type="button" class="btn small' + (tab === 'timeline' ? ' gold' : '') + '" data-gbv-tab="timeline">🕰 ' + esc(lab('v_timeline')) + '</button><button type="button" class="btn small' + (tab === 'diagram' ? ' gold' : '') + '" data-gbv-tab="diagram">🗺 ' + esc(lab('v_diagram')) + '</button></div>' : '';
          host.innerHTML = tabs + (tab === 'diagram' ? tyreDiagram(steps, at) : '<div class="gbv-chart">' + timelineSvg(kind, steps, at, attr) + '</div>' + stepList(steps, at, attr)) +
            (kind === 'cyrus' ? '<p class="gbv-note">' + esc(lab('cyrus_gap_note')) + '</p>' : '') +
            '<div class="gbv-map" data-gbv-pmap="present"></div>' + nowHtml(steps, at, '');
          var el = host.querySelector('[data-gbv-pmap]');
          prophecyMap(el, steps, S().parse.places(d.places || ''), d.route, at, function (i) { jump(i); }).then(function (m) { if (m) m.update(at); });
          host.querySelectorAll('[data-gbv-tab]').forEach(function (b) { b.addEventListener('click', function () { tab = b.getAttribute('data-gbv-tab'); draw(); }); });
        }
        draw();
        return { update: function (i) { if (i === at) return; at = i; draw(); }, destroy: function () {} };
      }
    };
  });
}

function mountProphecyPage(id, main) {
  if (main.querySelector('#gbv-panel')) return;
  detail(id).then(function (d) {
    if (!document.getElementById('main') || document.querySelector('#gbv-panel')) return;
    var kind = PROPHECIES[id];
    if (page.key !== id) { stopPlay(); page.active = -1; page.key = id; }
    page.d = d; page.steps = stepsOf(d);
    var holder = document.createElement('div'); holder.innerHTML = prophecyPanelHtml(kind, 'page');
    var head = main.querySelector('.page-head');
    if (head) head.after(holder.firstChild); else main.prepend(holder.firstChild);
    mountProphecyMap(kind);
  }).catch(function () {});
}
function prophecyClick(t) {
  var st = t.closest('[data-gbv-step]');
  if (st) {
    var i = Number(st.getAttribute('data-gbv-step'));
    if (st.getAttribute('data-gbv-key') === 'present') { if (present.jump) present.jump(i); return; }
    stopPlay(); page.active = i; paintProphecy(PROPHECIES[page.key]); scrollToEntry(i);
    return;
  }
  var rd = t.closest('[data-gbv-read]');
  if (rd) { scrollToEntry(Number(rd.getAttribute('data-gbv-read'))); return; }
  var c = t.closest('[data-gbv-ctl]');
  if (c) {
    var a = c.getAttribute('data-gbv-ctl'), n = page.steps.length, kind = PROPHECIES[page.key];
    if (c.getAttribute('data-gbv-key') !== 'page' || !kind) return;
    if (a === 'play') {
      if (page.playing) { stopPlay(); paintProphecy(kind); return; }
      if (page.active >= n - 1) page.active = -1;
      page.playing = true; page.active += 1; paintProphecy(kind);
      page.timer = setInterval(function () {
        if (!document.getElementById('gbv-panel')) { stopPlay(); return; }
        if (page.active >= n - 1) { stopPlay(); paintProphecy(kind); return; }
        page.active += 1; paintProphecy(kind);
      }, 4200);
      return;
    }
    stopPlay();
    if (a === 'reset') page.active = -1;
    if (a === 'next') page.active = Math.min(n - 1, page.active + 1);
    if (a === 'prev') page.active = Math.max(0, page.active < 0 ? 0 : page.active - 1);
    paintProphecy(kind);
  }
}
if (document.addEventListener) {
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.gbv-node')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
}
function owns(id) {
  return IDS.indexOf(id) >= 0 && !!(window.GsBibleStudyVisuals && window.GsBibleStudyVisuals.owns(id));
}
window.GsProphecyVisuals = { ids: IDS.slice(), owns: owns, ready: !!(window.GsBibleStudyVisuals && window.GsBibleStudyVisuals.owns) };
})();
