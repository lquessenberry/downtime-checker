/* The Life of Moses: From the Plagues to Mount Nebo.
 * Step-through Bible study for the globalbiblehistory.app Website View.
 * Text, steps, map stops and pictures come from Drupal (/app/life-of-moses.json).
 * Works on the study page and in Presentation Mode. */
(function () {
'use strict';
var ID = 'life-of-moses-plagues-to-nebo';
var CAT = 'bible-era-2';
var doc = null, loading = null, owned = {};

function cfg() { return (window.drupalSettings && window.drupalSettings.gsLifeOfMoses) || {}; }
function R() { return window.BibleReader; }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function local(u) { return typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : ''; }

function load() {
  if (doc) return Promise.resolve(doc);
  if (!loading) {
    var url = local(cfg().url) || '/app/life-of-moses.json';
    loading = fetch(url, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) { doc = d && d.study && Array.isArray(d.study.steps) ? d.study : null; return doc; })
      .catch(function () { loading = null; return null; });
  }
  return loading;
}

function addTo(cat) {
  if (!doc || !cat || !cat.layers) return cat;
  var c = (cat.categories || []).filter(function (x) { return x.id === CAT; })[0];
  if (!c) return cat;
  owned[ID] = true;
  cat.layers[ID] = { id: ID, name: doc.title, category: CAT, sub: doc.sub || '', desc: doc.desc || '', group: 'Bible Study', color: '#e2b857', credit: doc.credit || '', kind: 'bible-study-card', webOnly: true, thumb: local(doc.picture) };
  if (c.layers.indexOf(ID) < 0) c.layers.push(ID);
  return cat;
}
function owns(id) { return id === ID && !!doc; }

/* KJV quotations (inside curly quotes) are styled as Scripture. */
function prose(t) {
  var s = esc(t);
  return s.replace(/\u201c([\s\S]*?)\u201d/g, function (m, q) { return '<q class="lom-scripture">\u201c' + q + '\u201d</q>'; });
}

function blocks(step) {
  var h = '', list = null;
  (step.blocks || []).forEach(function (b) {
    if (b.t === 'item' || b.t === 'bullet') {
      var tag = b.t === 'item' ? 'ol' : 'ul';
      if (list !== tag) { if (list) h += '</' + list + '>'; h += '<' + tag + ' class="lom-list">'; list = tag; }
      h += '<li' + (b.t === 'item' && b.n ? ' value="' + esc(b.n) + '"' : '') + '>' + prose(b.text) + '</li>';
      return;
    }
    if (list) { h += '</' + list + '>'; list = null; }
    h += '<p>' + prose(b.text) + '</p>';
  });
  if (list) h += '</' + list + '>';
  return h;
}

function figure(step) {
  var src = local(step.image);
  if (!src) return '';
  return '<figure class="lom-figure"><button type="button" class="image-button" data-enlarge aria-label="Enlarge image: ' + esc(step.imageTitle || step.heading) + '"><img src="' + esc(src) + '" alt="' + esc(step.imageTitle || step.heading) + '" loading="lazy" decoding="async"></button>' +
    '<figcaption>' + esc(step.imageTitle || '') + (step.imageCredit ? ' <span class="lom-credit">' + esc(step.imageCredit) + '</span>' : '') + '</figcaption></figure>';
}

function stepBody(d, i, present) {
  var s = d.steps[i];
  var notes = '';
  if (s.key === 'red-sea') {
    notes = '<p class="lom-mapnote">Map: the pin marks the traditional crossing site near the Gulf of Suez, the location used on this site\u2019s Exodus Route layer. Another proposed crossing is the Gulf of Aqaba at Nuweiba. The painting shows Pharaoh\u2019s chariots overwhelmed by the returning waters. Coral-covered objects reported in the Gulf of Aqaba are claimed by some to be chariot wheels from the crossing; these claims are disputed.</p>';
  }
  if (s.key === 'covenant' || s.key === 'calf' || s.key === 'tabernacle') {
    notes = '<p class="lom-mapnote">Map: Mount Sinai is shown at Jabal Musa in the Sinai Peninsula, the traditional site. Jebel al-Lawz in Midian (Arabia) is another proposed site.</p>';
  }
  return '<div class="lom-step' + (present ? ' lom-present' : '') + '">' +
    '<div class="lom-eyebrow">' + esc([s.phase, s.date].filter(Boolean).join(' \u00b7 ')) + ' \u00b7 Step ' + (i + 1) + ' of ' + d.steps.length + '</div>' +
    '<h3 class="lom-title">' + esc(s.heading) + '</h3>' +
    (s.place ? '<div class="lom-place">\ud83d\udccd ' + esc(s.place) + '</div>' : '') +
    '<div class="lom-grid">' + figure(s) + '<div class="lom-text">' + blocks(s) + notes + '</div></div></div>';
}

function controls(d, i) {
  return '<div class="lom-controls">' +
    '<button type="button" class="btn small" data-lom="prev"' + (i <= 0 ? ' disabled' : '') + '>\u2039 Prev</button>' +
    '<button type="button" class="btn small gold" data-lom="next"' + (i >= d.steps.length - 1 ? ' disabled' : '') + '>Next \u203a</button>' +
    '<span class="lom-count">Step ' + (i + 1) + ' of ' + d.steps.length + '</span></div>' +
    '<ol class="lom-rail">' + d.steps.map(function (s, k) { return '<li><button type="button" data-lom="go" data-i="' + k + '"' + (k === i ? ' class="is-on" aria-current="step"' : '') + '><span>' + (k + 1) + '</span>' + esc(s.heading) + '</button></li>'; }).join('') + '</ol>';
}

function mountInto(host, d, start, present, jump) {
  var at = Math.max(0, Math.min(d.steps.length - 1, start || 0));
  var map = null;
  function draw() {
    if (!map) return;
    map.eachLayer(function (l) { if (l._lom) map.removeLayer(l); });
    var s = d.steps[at];
    (d.route || []).length > 1 && addLine(d.route);
    (d.places || []).forEach(function (p) {
      var on = Number(p.step) === at;
      var m = L.circleMarker([p.lat, p.lon], { radius: on ? 9 : 6, color: on ? '#fde047' : '#e2b857', weight: 2, fillColor: on ? '#f59e0b' : '#1f2937', fillOpacity: 0.9 }).addTo(map);
      m._lom = true;
      m.bindTooltip(esc(p.name) + (p.note ? '<br>' + esc(p.note) : ''), { permanent: on, direction: 'top', className: 'lom-tip' });
      if (typeof p.step === 'number') m.on('click', function () { go(p.step); });
    });
    if (s && s.lat != null) map.setView([s.lat, s.lon], s.key === 'moab' ? 7 : 8, { animate: false });
  }
  function addLine(pts) { var l = L.polyline(pts, { color: '#e2b857', weight: 2, dashArray: '5 6', opacity: 0.7 }).addTo(map); l._lom = true; }
  function paint() {
    host.innerHTML = (present ? '' : controls(d, at)) + '<div class="lom-layout"><div class="lom-main">' + stepBody(d, at, present) + '</div><div class="lom-map" aria-label="Map of the journey"></div></div>' + (present ? '' : controls(d, at));
    var el = host.querySelector('.lom-map');
    map = null;
    if (window.L && el) {
      map = L.map(el, { scrollWheelZoom: false, attributionControl: true }).setView([30, 33.5], 7);
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 17, attribution: 'Esri, HERE, Garmin, \u00a9 OpenStreetMap contributors' }).addTo(map);
      setTimeout(function () { if (map) { map.invalidateSize(); draw(); } }, 60);
    }
    var on = host.querySelector('.lom-rail .is-on');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function go(i) {
    if (i < 0 || i >= d.steps.length) return;
    at = i;
    if (present && jump) { jump(i); return; }
    paint();
  }
  host.onclick = function (e) {
    var b = e.target.closest && e.target.closest('[data-lom]');
    if (!b || !host.contains(b)) return;
    var a = b.getAttribute('data-lom');
    if (a === 'prev') go(at - 1);
    else if (a === 'next') go(at + 1);
    else if (a === 'go') go(Number(b.getAttribute('data-i')) || 0);
  };
  paint();
  return { update: function (i) { if (d.steps[i]) { at = i; paint(); } }, destroy: function () { if (map) { map.remove(); map = null; } } };
}

function model() {
  return load().then(function (d) {
    var m = R().newModel();
    if (!d) { m.custom = '<section class="panel"><p>This study could not be loaded.</p></section>'; return m; }
    m.cmsStudy = true;
    m.credit = d.sources || '';
    var pic = local(d.picture) ? [{ src: d.picture, title: d.title, caption: d.credit || '' }] : [];
    d.steps.forEach(function (s, i) {
      R().addEntry(m, { name: s.heading, desc: '' }, { title: s.heading, date: [s.phase, s.date].filter(Boolean).join(' \u00b7 '), coords: s.lat != null ? [s.lat, s.lon] : undefined, pin: false, images: local(s.image) ? [{ src: s.image, title: s.imageTitle || s.heading, caption: s.imageCredit || '' }] : (i === 0 ? pic : []), html: '<div class="lom lom-slide">' + stepBody(d, i, true) + '</div>' });
    });
    m.visual = { label: 'Step-Through', eyebrow: d.title, hint: 'Use Prev and Next to walk through the study.', mount: function (host, i, jump) { host.classList.add('lom'); return mountInto(host, d, i, true, jump); } };
    var fig = local(d.picture) ? '<figure class="lom-figure lom-cover"><img src="' + esc(d.picture) + '" alt="' + esc(d.title) + '">' + (d.credit ? '<figcaption>' + esc(d.credit) + '</figcaption>' : '') + '</figure>' : '';
    m.custom = '<div class="lom lom-page"><section class="map-panel lom-panel"><div class="map-toolbar"><h2>' + esc(d.title) + ' <span>Select a step, or use Prev and Next to walk through the study.</span></h2></div><div class="lom-host"></div></section>' +
      '<section class="panel lom-lead">' + fig + '<div>' + (d.sub ? '<p class="scripture">' + esc(d.sub) + '</p>' : '') + '<h2>Overview</h2><p>' + esc(d.intro) + '</p>' + (d.sourceNote ? '<p class="lom-credit">' + esc(d.sourceNote) + '</p>' : '') + '</div></section>' +
      (d.sources ? '<section class="panel"><h2>Sources</h2><p>' + esc(d.sources) + '</p></section>' : '') + '</div>';
    var cur = null;
    m.mount = function () { var host = document.querySelector('#main .lom-host'); if (host) { if (cur) cur.destroy(); cur = mountInto(host, d, 0, false); } };
    m.customJump = function (v) { var i = Number(v); if (cur && d.steps[i]) cur.update(i); window.scrollTo(0, 0); };
    return m;
  });
}

window.GsLifeOfMoses = { load: load, addTo: addTo, owns: owns, model: model };
})();
