/* Bible study cards (prophecy studies and parables) for the globalbiblehistory.app Website View.
 * Cards and page text come from Drupal content (gs_wv_bstudy). DEFAULTS are fallbacks only. */
(function () {
'use strict';
var CAT = 'bible-parables', URL_ = '/app/bible-studies.json';
var DEFAULTS = {"parables":"Parables","parables_intro":"The parables Jesus told, each with the words of Scripture, Matthew Henry's reading, the place where it was told and notes on everyday life in that time. Interpretations are offered for your own study.","home_title":"Parables of Jesus","all_parables":"All parables →","says":"What it says","means":"What it means","where":"Where Jesus told it","background":"Everyday background","overview":"Overview","timeline":"Timeline","notes":"Notes","two_views":"Two interpretations","interpretation":"Interpretation","kjv":"King James Version","parallel":"Parallel accounts","scripture":"Scripture","history":"History","both":"Side by Side","sources":"Sources"};
var cfg = (window.drupalSettings && window.drupalSettings.gsBibleStudies) || null;
var owned = {}, cache = {};
function L(k) { return (cfg && cfg.labels && cfg.labels[k]) || DEFAULTS[k] || ''; }
function local(u) { return typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : ''; }
function fetchJson(u) {
  return fetch(u, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error('Could not load study (' + r.status + ')'); return r.json(); });
}
function load() {
  if (cfg) return Promise.resolve(cfg);
  return fetchJson(URL_).then(function (d) { cfg = d; return d; }).catch(function () { cfg = { studies: [] }; return cfg; });
}
function addTo(cat) {
  if (!cfg || !Array.isArray(cfg.studies) || !cat || !cat.layers || !Array.isArray(cat.categories)) return cat;
  var find = function (id) { return cat.categories.filter(function (c) { return c.id === id; })[0]; };
  if (window.GsSalvation) window.GsSalvation.addTo(cat, cfg.studies);
  if (window.GsStudySteps) window.GsStudySteps.addTo(cfg.studies);
  cfg.studies.forEach(function (s) {
    if (!s || !s.id || s.category === 'guided-study' || s.category === 'study-guide' || (cat.layers[s.id] && !cat.layers[s.id].cmsStudy)) return;
    var c = find(s.category);
    if (!c && s.category === CAT) {
      c = { id: CAT, label: L('parables'), layers: [] };
      var at = cat.categories.indexOf(find('bible-prophecy'));
      cat.categories.splice(at < 0 ? cat.categories.length : at + 1, 0, c);
    }
    if (!c) return;
    owned[s.id] = s;
    cat.layers[s.id] = { id: s.id, name: s.title, category: c.id, sub: s.sub || '', desc: s.desc || '', group: s.group || '', color: '#e2b857', credit: '', kind: 'bible-study-card', webOnly: true, cmsStudy: true, thumb: local(s.picture) };
    if (c.layers.indexOf(s.id) < 0) c.layers.push(s.id);
  });
  var V = window.GsBibleStudyVisuals;
  if (V && V.categoryId && !cat.layers[V.categoryId]) cat.layers[V.categoryId] = { id: V.categoryId, name: L('parables_title'), category: CAT, sub: '', desc: '', group: '', color: '#e2b857', credit: '', kind: 'bible-study-card', webOnly: true, cmsStudy: true };
  return cat;
}
function owns(id) { return Object.prototype.hasOwnProperty.call(owned, id) || !!(window.GsSalvation && window.GsSalvation.owns(id)); }
function lines(t) { return String(t || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
function cols(t) { return t.split('|').map(function (x) { return x.trim(); }); }
function num(v) { return v !== undefined && v !== '' && isFinite(Number(v)) ? Number(v) : null; }
function blocks(t) {
  var out = [], cur = null;
  lines(t).forEach(function (x) {
    if (/^##\s/.test(x)) { cur = { head: x.replace(/^##\s+/, ''), lines: [] }; out.push(cur); }
    else { if (!cur) { cur = { head: '', lines: [] }; out.push(cur); } cur.lines.push(x); }
  });
  return out;
}
function passages(t) {
  return blocks(t).map(function (b) { return { ref: b.head, book: b.head.replace(/\s*\d+:.*$/, ''), verses: b.lines.map(function (x) { var m = /^(\d+)\s+(.*)$/.exec(x); return m ? [m[1], m[2]] : ['', x]; }) }; });
}
function timeline(t) {
  return blocks(t).filter(function (b) { return b.head; }).map(function (b) {
    var c = cols(b.head), e = { date: c[0] || '', title: c[1] || c[0], place: c[2] || '', lat: num(c[3]), lon: num(c[4]) };
    b.lines.forEach(function (x) { var m = /^(ref|verse|scripture|history|source):\s*(.*)$/i.exec(x); var k = m ? m[1].toLowerCase() : 'history'; e[k] = (e[k] ? e[k] + ' ' : '') + (m ? m[2] : x); });
    return e;
  });
}
function places(t) {
  return lines(t).map(function (x) { var c = cols(x); return { name: c[0], lat: num(c[1]), lon: num(c[2]), note: c.slice(3).join(' | ') }; }).filter(function (p) { return p.name; });
}
function route(t) {
  return String(t || '').split(';').map(function (p) { var c = p.split(',').map(function (x) { return num(x.trim()); }); return c.length === 2 && c[0] !== null && c[1] !== null ? c : null; }).filter(Boolean);
}
function said(t, ref) { var W = window.GsWordsOfChrist, esc = window.BibleReader.esc; return W ? W.html(t, ref, esc) : esc(t); }
function markup(t) {
  var esc = window.BibleReader.esc, h = '', ul = false, open = false;
  var close = function () { if (ul) { h += '</ul>'; ul = false; } };
  lines(t).forEach(function (x) {
    var m;
    if ((m = /^-\s+(.*)$/.exec(x))) {
      if (!ul) { h += '<ul class="gbs-list">'; ul = true; }
      var lead = /^([^:?]{2,40}):\s+(.*)$/.exec(m[1]);
      h += '<li>' + (lead ? '<b>' + esc(lead[1]) + ':</b> ' + esc(lead[2]) : esc(m[1])) + '</li>';
      return;
    }
    close();
    if ((m = /^\+\+\+\s*(.*)$/.exec(x))) {
      if (open) { h += '</details>'; open = false; }
      if (m[1]) { h += '<details class="gbs-more"><summary>' + esc(m[1]) + '</summary>'; open = true; }
    }
    else if ((m = /^###\s+(.*)$/.exec(x))) h += '<h4>' + esc(m[1]) + '</h4>';
    else if ((m = /^##\s+(.*)$/.exec(x))) h += '<h3>' + esc(m[1]) + '</h3>';
    else if ((m = /^>\s*(.*)$/.exec(x))) h += '<blockquote class="gbs-quote">“' + esc(m[1]) + '”</blockquote>';
    else if ((m = /^~\s*(.*)$/.exec(x))) h += '<p class="gbs-attrib">' + esc(m[1]) + '</p>';
    else if ((m = /^@\s*([^|]+)\|\s*(.*)$/.exec(x))) h += '<div class="gbs-verse"><span class="scripture">' + esc(m[1]) + '</span> <span>' + said(m[2], m[1]) + '</span></div>';
    else h += '<p>' + esc(x) + '</p>';
  });
  close();
  return h + (open ? '</details>' : '');
}
function get(id) {
  if (!cache[id]) cache[id] = fetchJson((local(cfg && cfg.url) || URL_) + '?id=' + encodeURIComponent(id)).catch(function (e) { delete cache[id]; throw e; });
  return cache[id];
}
function model(id) {
  var W = window.GsWordsOfChrist;
  return Promise.all([get(id), W ? W.load() : null]).then(function (r) {
    var d = r[0];
    if (window.GsSalvation && window.GsSalvation.owns(id)) return window.GsSalvation.model(d);
    var G = window.GsStudySteps;
    if (G && G.isSteps(d.timeline)) return G.model(Object.assign({}, d, { id: id }));
    var m = build(d), V = window.GsBibleStudyVisuals;
    return V && V.owns(id) ? V.attach(m, Object.assign({}, d, { id: id })) : m;
  });
}
function build(d) {
  var R = window.BibleReader, esc = R.esc, m = R.newModel();
  var pic = local(d.picture) ? [{ src: d.picture, title: d.title, caption: '' }] : [];
  var figure = pic.length ? '<figure class="gbs-figure"><button type="button" class="image-button" data-enlarge aria-label="Enlarge image: ' + esc(d.title) + '">' + R.img(d.picture, d.title) + '</button>' + (d.credit ? '<figcaption>' + esc(d.credit) + '</figcaption>' : '') + '</figure>' : '';
  var tl = timeline(d.timeline), ps = passages(d.passages), pl = places(d.places);
  var small = function (t, h) { return '<div class="substudy"><h4>' + esc(t) + '</h4>' + h + '</div>'; };
  var para = function (v, c) { return v ? '<p' + (c ? ' class="' + c + '"' : '') + '>' + esc(v) + '</p>' : ''; };
  var at = function (p) { return p && R.valid(p.lat, p.lon) ? [p.lat, p.lon] : null; };
  var views = [d.view1, d.view2].filter(Boolean).map(function (v, i) {
    var ls = lines(v), t = /^##\s/.test(ls[0] || '') ? ls.shift().replace(/^##\s+/, '') : '';
    return '<div class="gbs-view"><span class="eyebrow">' + esc(L('interpretation')) + ' ' + (i + 1) + '</span><h3>' + esc(t) + '</h3>' + markup(ls.join('\n')) + '</div>';
  }).join('');
  m.credit = d.sources || '';
  m.cmsStudy = true;

  if (tl.length) {
    if (!R.state.view) R.state.view = 'both';
    var view = R.state.view;
    m.controls = R.switcher([['first', L('scripture')], ['historicist', L('history')], ['both', L('both')]], view);
    m.before = '<section class="panel gbs gbs-lead">' + figure + '<div>' + para(d.sub, 'scripture') + '<h2>' + esc(L('overview')) + '</h2>' + markup(d.intro) + markup(d.meaning) + '</div></section>';
    m.listTitle = L('timeline');
    m.cardClass = view === 'both' ? 'single' : '';
    tl.forEach(function (e, i) {
      var sc = para(e.ref, 'scripture') + (e.verse ? '<blockquote>' + said(e.verse, e.ref) + '</blockquote>' : '') + para(e.scripture);
      var hi = para(e.history) + (e.source ? '<p class="muted gbs-src">' + esc(L('sources')) + ': ' + esc(e.source) + '</p>' : '');
      var body = view === 'both' ? '<div class="compare">' + small(L('scripture'), sc) + small(L('history'), hi) + '</div>' : view === 'first' ? sc : hi;
      R.addEntry(m, { name: e.title, dateLabel: e.date, desc: e.history || e.scripture || '', ref: e.ref || '', place: e.place }, { coords: at(e) || undefined, images: i === 0 ? pic : [], html: '<div class="gbs">' + para(e.place ? '📍 ' + e.place : '', 'muted') + body + '</div>' });
    });
    pl.forEach(function (p) { R.addPin(m, { name: p.name, lat: p.lat, lon: p.lon, desc: p.note }, 0); });
    R.line(m, route(d.route), 'latlon', '#e2b857', d.title);
    m.after = (views ? '<section class="panel gbs"><h2>' + esc(L('two_views')) + '</h2><div class="gbs-views">' + views + '</div></section>' : '') +
      (d.notes ? '<section class="panel gbs">' + (/^##\s/.test(d.notes) ? '' : '<h2>' + esc(L('notes')) + '</h2>') + markup(d.notes) + '</section>' : '');
    return m;
  }

  var html = '';
  var add = function (title, meta, body, o) {
    o = o || {};
    var i = R.addEntry(m, { name: title, desc: o.desc || '' }, { title: title, date: meta || '', coords: o.coords || undefined, pin: o.pin !== false, images: o.images || [], html: '<div class="gbs">' + (o.slide || body) + '</div>' });
    if (o.pinTitle && m.pins.length) m.pins[m.pins.length - 1].title = o.pinTitle;
    html += '<section class="panel gbs ' + (o.cls || '') + '" id="entry-' + i + '" tabindex="-1"><h2>' + esc(title) + '</h2>' + body + '</section>';
    return i;
  };
  var books = [];
  ps.forEach(function (p) { var b = books.filter(function (x) { return x.book === p.book; })[0]; if (!b) books.push(b = { book: p.book, items: [] }); b.items.push(p); });
  var text = books.map(function (b) {
    return '<div class="gbs-passage">' + b.items.map(function (p) {
      return '<h3 class="scripture">' + esc(p.ref) + '</h3><p class="gbs-kjv">' + p.verses.map(function (v) { return (v[0] ? '<sup>' + esc(v[0]) + '</sup>' : '') + said(v[1], v[0] ? p.ref.replace(/:.*/, ':' + v[0]) : p.ref); }).join(' ') + '</p>';
    }).join('') + '</div>';
  }).join('');
  var first = pl.filter(at)[0];
  var lead = '<div class="gbs-lead">' + figure + '<div>' + para(d.group, 'eyebrow') + para(d.sub, 'scripture') + markup(d.intro) + (first ? para('📍 ' + first.name, 'muted') : '') + '</div></div>';
  var says = '<p class="gbs-attrib">' + esc(L('kjv')) + (books.length > 1 ? ' · ' + esc(L('parallel')) : '') + '</p><div class="gbs-passages gbs-n' + Math.min(books.length, 3) + '">' + text + '</div>';
  if (ps.length) add(L('says'), d.sub, lead + says, { images: pic, cls: 'gbs-says', slide: markup(d.intro) + says });
  else if (figure || d.intro) add(L('overview'), d.sub, lead, { images: pic });
  if (d.meaning) add(L('means'), '', markup(d.meaning), { cls: 'gbs-means' });
  if (views) add(L('two_views'), '', '<div class="gbs-views">' + views + '</div>', { cls: 'gbs-compare' });
  if (pl.length) {
    var w = add(L('where'), first ? first.name : '', pl.map(function (p) { return '<div class="gbs-place"><h3>📍 ' + esc(p.name) + '</h3>' + para(p.note) + '</div>'; }).join(''), { coords: at(first), desc: first ? first.note : '', pinTitle: first ? first.name : '' });
    pl.filter(at).slice(1).forEach(function (p) { R.addPin(m, { name: p.name, lat: p.lat, lon: p.lon, desc: p.note }, w); });
    R.line(m, route(d.route), 'latlon', '#e2b857', d.title);
  }
  if (d.notes) add(L('background'), '', markup(d.notes));
  m.custom = '<div class="gbs-page">' + html + '</div>';
  m.mapAfter = true;
  return m;
}
function groups(c) {
  var R = window.BibleReader, out = [];
  c.layers.forEach(function (id) {
    var g = (R.catalog.layers[id] || {}).group || '';
    var x = out.filter(function (o) { return o.name === g; })[0];
    if (!x) out.push(x = { name: g, ids: [] });
    x.ids.push(id);
  });
  return out;
}
function grid(ids) { var R = window.BibleReader; return '<div class="features gbs-grid' + (ids.length % 3 && ids.length % 4 === 0 ? ' gbs-grid4' : '') + '">' + ids.map(function (id) { return R.feature(id); }).join('') + '</div>'; }
function homeHtml() {
  var R = window.BibleReader, c = R.catalog.categories.filter(function (x) { return x.id === CAT; })[0];
  if (!c || !c.layers.length) return '';
  var gs = groups(c), pick = gs.map(function (g) { return g.ids[0]; });
  c.layers.forEach(function (id) { if (pick.length < 6 && pick.indexOf(id) < 0) pick.push(id); });
  return '<section class="home-section gbs-home"><div class="section-head"><h2>' + R.esc(L('home_title')) + '</h2><a href="#cat=' + CAT + '">' + R.esc(L('all_parables')) + '</a></div>' + grid(pick.slice(0, 6)) + '</section>';
}
// Studies featured beside the category cards in the home page's People, Atlas & Archaeology section.
function atlasCardsHtml() {
  var R = window.BibleReader;
  return String(L('gsp_home_atlas')).split(',').map(function (x) { return x.trim(); }).filter(function (id) { return owned[id]; }).map(function (id) {
    var s = owned[id], pic = local(s.picture);
    return '<a class="category-card pictured-card gsp-home-card" href="#layer=' + encodeURIComponent(id) + '">' + (pic ? R.img(pic, s.title, 'feature-img card-thumb') : '') + '<h3>' + R.esc(s.title) + '</h3><p>' + R.esc(s.sub || s.desc || '') + '</p><span>' + R.esc(L('gsp_home_cta') || 'Read study →') + '</span></a>';
  }).join('');
}
// Keeps the prophecy grid in full rows when the number of studies changes.
function prophecyGrid(n) { return 'gbs-prophecy-grid' + (n % 5 && n % 3 === 0 ? ' gbs-prophecy-grid3' : ''); }
function categoryHtml(c) {
  if (c.id !== CAT) return '';
  var esc = window.BibleReader.esc, gs = groups(c);
  return '<div class="page-head"><div><div class="crumb"><a href="#home">Home</a> › Category</div><h1>' + esc(c.label) + '</h1><p class="lede">' + esc(L('parables_intro')) + '</p></div></div>' +
    '<div class="gbs-jump">' + gs.map(function (g, i) { return g.name ? '<button type="button" class="btn small" data-gbs-jump="gbs-g' + i + '">' + esc(g.name) + ' (' + g.ids.length + ')</button>' : ''; }).join('') + '</div>' +
    gs.map(function (g, i) { return '<section class="home-section gbs-group" id="gbs-g' + i + '">' + (g.name ? '<div class="section-head"><h2>' + esc(g.name) + '</h2></div>' : '') + grid(g.ids) + '</section>'; }).join('');
}
if (document.addEventListener) document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-gbs-jump]');
  var t = b && document.getElementById(b.getAttribute('data-gbs-jump'));
  if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
window.GsBibleStudies = { load: load, addTo: addTo, owns: owns, model: model, get: get, build: build, homeHtml: homeHtml, atlasCardsHtml: atlasCardsHtml, prophecyGrid: prophecyGrid, categoryHtml: categoryHtml, label: L, parse: { passages: passages, timeline: timeline, places: places, markup: markup } };
})();
