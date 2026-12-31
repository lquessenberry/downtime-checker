/* Interactive visuals for the globalbiblehistory.app Parables category, on the study page and in Presentation Mode.
 * Labels and the parable ministry placement come from the Drupal "shared wording" content; DEFAULTS are fallbacks only. */
(function () {
'use strict';
var DEFAULTS = {
  v_timeline: 'Interactive Timeline',
  v_play: '▶ Play',
  v_pause: '⏸ Pause',
  v_prev: '⏮ Prev',
  v_next: 'Next ⏭',
  v_reset: '↺ Reset',
  v_step: 'Step',
  v_of: 'of',
  v_map: 'Map',
  parables_title: 'Where and When Jesus Told the Parables',
  parables_hint: 'Select a pin or a parable on the timeline to open that parable.',
  parables_present_hint: 'The highlighted pin and marker show this parable. Select another pin to open that parable.',
  parables_timeline: 'Timeline of Jesus’ ministry',
  parables_regions: 'Galilee, Judea and Perea (beyond the Jordan)',
  parables_parallels: 'Gospel parallels',
  parables_only: 'Recorded in one Gospel only',
  parables_open: 'Open this parable →',
  parables_here: 'This parable',
  region_galilee: 'Galilee', region_judea: 'Judea', region_perea: 'Perea (beyond the Jordan)',
  lazarus_title: 'The Rich Man and Lazarus — Two Interpretations',
  lazarus_view1: 'Interpretation 1', lazarus_view2: 'Matthew Henry’s view', lazarus_both: 'Side by Side',
  lazarus_note: 'Two interpretations are laid out here for your own study. You decide which reading you find best.',
  prodigal_title: 'The Prodigal Son — A Step-Through Story Path',
  prodigal_hint: 'Use Prev and Next, or select a step on the progress line, to follow the story.',
  prodigal_bg: 'Everyday background',
  prodigal_trio: 'Luke 15 trio',
  prodigal_trio_note: 'Luke 15 tells three parables about what was lost and found: the lost sheep, the lost coin and the lost (prodigal) son.',
  prodigal_steps: 'Luke 15:12|The younger son asks for his share|The younger son asks his father for the portion of goods that would fall to him, and the father divides his living between his sons.|Inheritance: a younger son of two would receive one third of the estate (Deuteronomy 21:17), normally at the father’s death. Asking for it while the father was still alive was unusual.\nLuke 15:13|The far country and wasting it|Not many days later the younger son gathers all together, journeys into a far country and wastes his substance with riotous living.|Far country: leaving the family land meant living among Gentiles, outside the community.\nLuke 15:14–16|The famine and feeding swine|When he has spent all, a mighty famine arises and he begins to be in want. He joins himself to a citizen of that country, who sends him into his fields to feed swine, and he longs to fill his belly with the husks the swine ate.|Feeding swine: pigs were unclean under the law (Leviticus 11:7), so this was a low point for a Jewish listener. The husks were likely carob pods.\nLuke 15:17–19|Coming to himself|He comes to himself and remembers that his father’s hired servants have bread enough and to spare, while he perishes with hunger. He decides to arise, go to his father and ask to be made as one of his hired servants.|Hired servants: day laborers worked for wages and were not part of the household as sons were.\nLuke 15:20|The father sees him “a great way off” and runs|He arises and comes to his father. While he is yet a great way off, his father sees him, has compassion, runs, falls on his neck and kisses him.|Running: for an older man of standing to run was unusual in that culture; the father does not wait for the son to reach the house.\nLuke 15:22–24|The robe, ring, shoes and feast|The son confesses, but the father tells his servants to bring the best robe, a ring for his hand and shoes for his feet, and to kill the fatted calf, “for this my son was dead, and is alive again; he was lost, and is found.”|Robe, ring and shoes: signs that he was restored as a son, not hired as a servant. Servants usually went barefoot; the fatted calf was kept for special feasts.\nLuke 15:25–32|The elder brother and the father’s answer|The elder son comes in from the field, hears music and dancing, and is angry and will not go in. His father comes out and entreats him: “Son, thou art ever with me, and all that I have is thine,” and says it was fitting to be glad, for his brother was dead and is alive again.|Elder brother: the older son would normally receive two thirds of the estate (Deuteronomy 21:17). The parable ends without saying whether he went in.',
  lazarus_points: 'Points to weigh|Jesus told this account to the Pharisees (Luke 16:14), and one reading holds that he used their own beliefs to make his point.|The phrase "Abraham’s bosom" appears nowhere else in Scripture (only Luke 16:22–23). Some believe it was a place where the faithful went before Jesus came.|Hebrews 9:27: "it is appointed unto men once to die, but after this the judgment."|No one is sent to punishment without first being judged.|Matthew Henry’s statements about the soul at death are his own view.'
};
/* Ministry placement of each parable: phase | region. Editable in the Drupal shared wording. */
var PLACE_DEFAULTS = {
  parable_lamp: '1|galilee', parable_wise_builder: '1|galilee',
  parable_new_wine: '2|galilee', parable_two_debtors: '2|galilee',
  parable_sower: '3|galilee', parable_tares: '3|galilee', parable_growing_seed: '3|galilee', parable_mustard_seed: '3|galilee',
  parable_leaven: '3|galilee', parable_dragnet: '3|galilee', parable_hidden_treasure: '3|galilee', parable_pearl: '3|galilee',
  parable_householder: '3|galilee',
  parable_unforgiving_servant: '4|galilee', parable_lost_sheep: '4|galilee',
  parable_good_samaritan: '5|judea', parable_friend_midnight: '5|judea', parable_rich_fool: '5|judea',
  parable_lost_coin: '7|judea', parable_prodigal_son: '7|judea',
  parable_barren_fig: '6|judea', parable_wedding_seat: '6|judea', parable_great_supper: '6|judea',
  parable_unjust_steward: '8|judea', parable_rich_man_lazarus: '8|judea',
  parable_persistent_widow: '9|judea', parable_pharisee_publican: '9|judea',
  parable_vineyard_workers: '10|perea', parable_minas: '10|judea',
  parable_two_sons: '11|judea', parable_wicked_tenants: '11|judea', parable_wedding_feast: '11|judea',
  parable_budding_fig: '12|judea', parable_ten_virgins: '12|judea', parable_talents: '12|judea', parable_sheep_goats: '12|judea',
  parable_thief_in_the_night: '12|judea', parable_faithful_servant: '12|judea', parable_watchful_servants: '12|judea', parable_strong_man: '2.5|galilee', parable_unclean_spirit: '2.5|galilee', parable_children_marketplace: '2.5|galilee', parable_salt: '1|galilee', parable_mote_beam: '1|galilee', parable_tree_fruit: '1|galilee', parable_blind_leading: '4|galilee', parable_counting_the_cost: '6|judea', parable_unprofitable_servants: '8.5|judea', parable_good_shepherd: '5.5|judea', parable_true_vine: '12.5|judea', parable_bridegroom: '2|galilee', parable_adversary: '1|galilee'
};
var PHASE_DEFAULTS = {
  phase_1: 'Early Galilean ministry · Sermon on the Mount',
  phase_2: 'Early Galilean ministry · Capernaum and Galilee',
  phase_3: 'Galilean ministry · parables by the sea (Matthew 13; Mark 4)',
  phase_4: 'Later Galilean ministry',
  phase_5: 'Journey to Jerusalem · early (Luke 10–12)',
  phase_6: 'Journey to Jerusalem · Luke 13–14',
  phase_7: 'Journey to Jerusalem · the lost things (Luke 15)',
  phase_8: 'Journey to Jerusalem · Luke 16',
  phase_9: 'Journey to Jerusalem · later (Luke 18)',
  phase_10: 'Beyond the Jordan and Jericho',
  phase_11: 'Last week · in the Temple',
  phase_12: 'Last week · on the Mount of Olives',
  phase_2_5: 'Galilean ministry · growing opposition (Matthew 11–12)', phase_5_5: 'In Jerusalem · the Good Shepherd (John 10)', phase_8_5: 'Journey to Jerusalem · Luke 17', phase_12_5: 'Last week · the night before the cross (John 15)'
};
var LAZARUS = 'parable-rich-man-lazarus';
var PRODIGAL = 'parable-prodigal-son';
var TRIO = ['parable-lost-sheep', 'parable-lost-coin', 'parable-prodigal-son'];
var REGION_COLORS = { galilee: '#38bdf8', judea: '#f59e0b', perea: '#a78bfa' };

function cfg() { return (window.drupalSettings && window.drupalSettings.gsBibleStudies) || {}; }
function lab(k) { var l = cfg().labels || {}; return (l[k] !== undefined && l[k] !== '') ? l[k] : (DEFAULTS[k] !== undefined ? DEFAULTS[k] : ''); }
function placeOf(id) { var l = cfg().labels || {}, k = id.replace(/-/g, '_'); return String(l[k] || PLACE_DEFAULTS[k] || ''); }
function phaseName(n) { var l = cfg().labels || {}, k = 'phase_' + String(n).replace('.', '_'); return l[k] || PHASE_DEFAULTS[k] || ''; }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function S() { return window.GsBibleStudies; }
function isParable(id) { return /^parable-/.test(id || ''); }
var extension = null;
function owns(id) { return !!(isParable(id) || (extension && extension.owns(id))); }

var details = {};
function detail(id) {
  if (!details[id]) {
    var u = (cfg().url && /^\/(?!\/)/.test(cfg().url)) ? cfg().url : '/app/bible-studies.json';
    details[id] = fetch(u + '?id=' + encodeURIComponent(id), { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(function (e) { delete details[id]; throw e; });
  }
  return details[id];
}
function parableList() {
  return (cfg().studies || []).filter(function (s) { return s && s.category === 'bible-parables'; });
}
// One request for the places of every parable, instead of one per parable.
var placesLoad = null;
function allParables() {
  var u = (cfg().url && /^\/(?!\/)/.test(cfg().url)) ? cfg().url : '/app/bible-studies.json';
  if (!placesLoad) placesLoad = fetch(u + '?places=bible-parables', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .catch(function () { placesLoad = null; return { places: {} }; });
  return placesLoad.then(function (r) { return parableList().map(function (s) { return Object.assign({}, s, { places: (r.places || {})[s.id] || '' }); }); });
}

function controls(active, n, playing, key) {
  return '<div class="gbv-controls" role="group" aria-label="' + esc(lab('v_timeline')) + '">' +
    '<button type="button" class="btn small" data-gbv-ctl="prev" data-gbv-key="' + key + '"' + (active <= 0 ? ' disabled' : '') + '>' + esc(lab('v_prev')) + '</button>' +
    '<button type="button" class="btn small gold" data-gbv-ctl="play" data-gbv-key="' + key + '" aria-pressed="' + (playing ? 'true' : 'false') + '">' + esc(playing ? lab('v_pause') : lab('v_play')) + '</button>' +
    '<button type="button" class="btn small" data-gbv-ctl="next" data-gbv-key="' + key + '"' + (active >= n - 1 ? ' disabled' : '') + '>' + esc(lab('v_next')) + '</button>' +
    '<button type="button" class="btn small ghost" data-gbv-ctl="reset" data-gbv-key="' + key + '">' + esc(lab('v_reset')) + '</button>' +
    '<span class="gbv-indicator">' + (active >= 0 ? esc(lab('v_step') + ' ' + (active + 1) + ' ' + lab('v_of') + ' ' + n) : esc(lab('v_step') + ' 0 ' + lab('v_of') + ' ' + n)) + '</span></div>';
}

/* ---------- maps and diagrams ---------- */
var maps = [];
function leaflet() {
  var R = window.BibleReader;
  if (R && R.presentationMaps && R.presentationMaps.load) return R.presentationMaps.load().then(function () { return window.L; });
  return Promise.resolve(window.L);
}
function makeMap(el, opts) {
  return leaflet().then(function (L) {
    if (!L || !el.isConnected) return null;
    var esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
    var map = L.map(el, { zoomControl: true, scrollWheelZoom: false, attributionControl: true });
    L.tileLayer(esri + 'World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, attribution: 'Esri, HERE, Garmin, &copy; OpenStreetMap contributors' }).addTo(map);
    L.tileLayer(esri + 'World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, opacity: 0.9 }).addTo(map);
    maps.push(map);
    return { L: L, map: map };
  }).catch(function () { return null; });
}
function pinIcon(L, color, on, label) {
  return L.divIcon({ className: 'gbv-pin' + (on ? ' is-active' : ''), html: '<span style="--p:' + color + '">' + esc(label || '') + '</span>', iconSize: [on ? 26 : 18, on ? 26 : 18], iconAnchor: [on ? 13 : 9, on ? 13 : 9] });
}
/* ---------- Lazarus two-interpretation switch ---------- */
function viewParts(v) {
  var ls = String(v || '').split(/\r?\n/), t = /^##\s/.test(ls[0] || '') ? ls.shift().replace(/^##\s+/, '') : '';
  return { title: t, body: ls.join('\n') };
}
function lazarusHtml(d, mode, key) {
  var v1 = viewParts(d.view1), v2 = viewParts(d.view2), mk = S().parse.markup;
  var btn = function (m, t) { return '<button type="button" class="btn small gbv-lsw' + (mode === m ? ' gold' : '') + '" data-gbv-lazarus="' + m + '" data-gbv-key="' + key + '" aria-pressed="' + (mode === m) + '">' + esc(t) + '</button>'; };
  var col = function (v, n) { return '<div class="gbs-view"><span class="eyebrow">' + esc(n) + '</span><h3>' + esc(v.title) + '</h3>' + mk(v.body) + '</div>'; };
  var pts = String(lab('lazarus_points')).split('|');
  return '<div class="gbv-lazarus" data-gbv-lazarus-box="' + key + '"><div class="gbv-lhead"><h3 class="gbv-ltitle">' + esc(lab('lazarus_title')) + '</h3><div class="gbv-controls" role="group" aria-label="' + esc(lab('lazarus_title')) + '">' +
    btn('1', lab('lazarus_view1') + ' · ' + v1.title) + btn('2', lab('lazarus_view2')) + btn('both', lab('lazarus_both')) + '</div></div>' +
    '<p class="muted">' + esc(lab('lazarus_note')) + '</p>' +
    '<div class="gbv-lviews' + (mode === 'both' ? ' is-both' : '') + '">' + (mode !== '2' ? col(v1, lab('lazarus_view1')) : '') + (mode !== '1' ? col(v2, lab('lazarus_view2')) : '') + '</div>' +
    '<div class="gbv-points"><h4>' + esc(pts[0]) + '</h4><ul class="gbs-list">' + pts.slice(1).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div></div>';
}

/* ---------- Prodigal Son step-through story path ---------- */
function kjvVerses(d) {
  var out = {}, m = /##\s*Luke 15[^\n]*\n([\s\S]*?)(?=\n##\s|$)/.exec(String((d && d.passages) || ''));
  if (!m) return out;
  m[1].split(/\r?\n/).forEach(function (ln) { var v = /^\s*(\d+)\s+(.*\S)/.exec(ln); if (v) out[Number(v[1])] = v[2].replace(/\s+,/g, ',').trim(); });
  return out;
}
function prodigalSteps() {
  return String(lab('prodigal_steps')).split(/\r?\n|\\n|\s*\|\|\s*/).map(function (ln) { var p = ln.split('|'); return { ref: p[0] || '', title: p[1] || '', sum: p[2] || '', note: p[3] || '' }; }).filter(function (x) { return x.ref; });
}
function refRange(ref) {
  var m = /(\d+)(?:\s*[–-]\s*(\d+))?\s*$/.exec(ref || '');
  if (!m) return [];
  var a = Number(m[1]), b = m[2] ? Number(m[2]) : a, out = [];
  for (var i = a; i <= b; i++) out.push(i);
  return out;
}
function prodigalHtml(d, step, key, linkTrio) {
  var steps = prodigalSteps(), n = steps.length, vs = kjvVerses(d);
  step = Math.max(0, Math.min(n - 1, step || 0));
  var st = steps[step] || {};
  var attr = function (v) { return 'data-gbv-prodigal="' + v + '" data-gbv-key="' + key + '"'; };
  var verses = refRange(st.ref).map(function (v) { return vs[v] ? '<span class="gbv-pv"><sup>' + v + '</sup> ' + (window.GsWordsOfChrist ? window.GsWordsOfChrist.verse(vs[v], 'Luke', 15, v, esc) : esc(vs[v])) + '</span> ' : ''; }).join('');
  var line = steps.map(function (x, i) {
    return '<li class="gbv-pstep' + (i === step ? ' is-active' : (i < step ? ' is-done' : '')) + '"><button type="button" ' + attr(i) + ' aria-current="' + (i === step) + '" title="' + esc(x.ref + ' · ' + x.title) + '"><span class="gbv-pnum">' + (i + 1) + '</span><span class="gbv-plabel">' + esc(x.title) + '</span></button></li>';
  }).join('');
  var trio = TRIO.map(function (id) {
    var s = (cfg().studies || []).filter(function (x) { return x.id === id; })[0];
    var name = s ? s.title : id, sub = s && s.sub ? ' · ' + s.sub : '';
    if (id === PRODIGAL) return '<span class="gbv-chip is-active" aria-current="true">' + esc(name + sub) + '</span>';
    return linkTrio ? '<a class="gbv-chip" href="#layer=' + id + '">' + esc(name + sub) + '</a>' : '<button type="button" class="gbv-chip" data-gbv-ptrio="' + id + '">' + esc(name + sub) + '</button>';
  }).join('');
  return '<div class="gbv-prodigal" data-gbv-prodigal-box="' + key + '"><div class="gbv-lhead"><h3 class="gbv-ltitle">' + esc(lab('prodigal_title')) + '</h3><span class="muted">' + esc(lab('prodigal_hint')) + '</span></div>' +
    '<ol class="gbv-pline" aria-label="' + esc(lab('prodigal_title')) + '">' + line + '</ol>' +
    '<div class="gbv-controls"><button type="button" class="btn small" ' + attr('prev') + (step === 0 ? ' disabled' : '') + '>' + esc(lab('v_prev')) + '</button>' +
    '<span class="gbv-indicator" aria-live="polite">' + esc(lab('v_step')) + ' ' + (step + 1) + ' ' + esc(lab('v_of')) + ' ' + n + '</span>' +
    '<button type="button" class="btn small gold" ' + attr('next') + (step === n - 1 ? ' disabled' : '') + '>' + esc(lab('v_next')) + '</button></div>' +
    '<div class="gbv-now gbv-pnow"><span class="eyebrow scripture">' + esc(st.ref) + ' · ' + esc(lab('kjv') || 'King James Version') + '</span><h3>' + esc(st.title) + '</h3>' +
    (verses ? '<blockquote class="gbv-pverse">' + verses + '</blockquote>' : '') +
    (st.sum ? '<p>' + esc(st.sum) + '</p>' : '') +
    (st.note ? '<div class="gbv-side"><h4>' + esc(lab('prodigal_bg')) + '</h4><p>' + esc(st.note) + '</p></div>' : '') + '</div>' +
    '<div class="gbv-trio"><b>' + esc(lab('prodigal_trio')) + ':</b> <div class="gbv-chips">' + trio + '</div><p class="muted">' + esc(lab('prodigal_trio_note')) + '</p></div></div>';
}
function prodigalMountPage(d) {
  var panel = document.getElementById('gbv-panel');
  if (!panel || document.querySelector('[data-gbv-prodigal-box="page"]')) return;
  var box = document.createElement('section');
  box.className = 'map-panel gbv gbv-prodigal-panel';
  box.innerHTML = '<div class="gbv-body">' + prodigalHtml(d, page.pstep, 'page', true) + '</div>';
  panel.before(box);
}
function prodigalGo(key, v) {
  var n = prodigalSteps().length;
  var cur = key === 'page' ? page.pstep : (present.pstep || 0), next = cur;
  if (v === 'prev') next = Math.max(0, cur - 1); else if (v === 'next') next = Math.min(n - 1, cur + 1); else next = Number(v) || 0;
  if (key === 'page') {
    page.pstep = next;
    detail(PRODIGAL).then(function (d) { var box = document.querySelector('[data-gbv-prodigal-box="page"]'); if (box) { var f = document.createElement('div'); f.innerHTML = prodigalHtml(d, next, 'page', true); box.replaceWith(f.firstChild); } });
  } else if (present.prodigal) present.prodigal(next);
}

/* ---------- parables shared visual ---------- */
function gospelList(sub) {
  var out = [];
  String(sub || '').replace(/\b(Matthew|Mark|Luke|John)\b/g, function (m) { if (out.indexOf(m) < 0) out.push(m); return m; });
  return out;
}
function parableInfo(list) {
  return list.map(function (d) {
    var p = S().parse.places(d.places || '')[0] || {};
    var pl = placeOf(d.id).split('|');
    return { id: d.id, title: d.title, sub: d.sub || '', place: p.name || '', note: p.note || '', lat: p.lat, lon: p.lon, phase: Number(pl[0]) || 0, region: (pl[1] || '').trim(), gospels: gospelList(d.sub) };
  });
}
function parablesTimeline(infos, sel, attr) {
  var phases = [];
  infos.forEach(function (p) { if (phases.indexOf(p.phase) < 0) phases.push(p.phase); });
  phases.sort(function (a, b) { return a - b; });
  var h = '<div class="gbv-phases" role="list" aria-label="' + esc(lab('parables_timeline')) + '">';
  phases.forEach(function (ph) {
    var items = infos.filter(function (p) { return p.phase === ph; });
    var hot = items.some(function (p) { return p.id === sel; });
    h += '<div class="gbv-phase' + (hot ? ' is-hot' : '') + '" role="listitem"><div class="gbv-phase-name"><span class="gbv-phase-dot"></span>' + esc(phaseName(ph)) + '</div><div class="gbv-chips">' +
      items.map(function (p) { return '<button type="button" class="gbv-chip' + (p.id === sel ? ' is-active' : '') + '" ' + attr(p.id) + ' style="--r:' + (REGION_COLORS[p.region] || '#e2b857') + '" aria-pressed="' + (p.id === sel) + '">' + esc(p.title) + '</button>'; }).join('') + '</div></div>';
  });
  return h + '</div>';
}
function parallelsHtml(p) {
  var all = ['Matthew', 'Mark', 'Luke'];
  if (p.gospels.indexOf('John') >= 0) all.push('John');
  return '<div class="gbv-parallels"><b>' + esc(lab('parables_parallels')) + ':</b> ' + all.map(function (g) {
    var on = p.gospels.indexOf(g) >= 0;
    return '<span class="gbv-gospel' + (on ? ' is-on' : '') + '" title="' + esc(g + (on ? '' : ' — not recorded')) + '">' + (on ? '✓ ' : '– ') + g + '</span>';
  }).join('') + (p.gospels.length === 1 ? ' <span class="muted">(' + esc(lab('parables_only')) + ': ' + esc(p.gospels[0]) + ')</span>' : '') + '<span class="gbv-refs scripture">' + esc(p.sub) + '</span></div>';
}
function parableDetail(p, sel, openAttr) {
  if (!p) return '';
  return '<div class="gbv-now" aria-live="polite"><div class="eyebrow">' + esc(p.id === sel ? lab('parables_here') : lab('parables_title')) + '</div><h3>' + esc(p.title) + '</h3>' +
    (p.place ? '<p class="muted">📍 ' + esc(p.place) + (p.region ? ' · ' + esc(lab('region_' + p.region)) : '') + '</p>' : '') +
    (phaseName(p.phase) ? '<p class="muted">🕰 ' + esc(phaseName(p.phase)) + '</p>' : '') +
    parallelsHtml(p) + (p.note ? '<p>' + esc(p.note) + '</p>' : '') +
    (openAttr && p.id !== sel ? '<a class="btn small gold" href="#layer=' + encodeURIComponent(p.id) + '">' + esc(lab('parables_open')) + '</a>' : '') + '</div>';
}
function legendHtml() {
  return '<div class="gbv-legend">' + ['galilee', 'judea', 'perea'].map(function (r) { return '<span><i style="background:' + REGION_COLORS[r] + '"></i>' + esc(lab('region_' + r)) + '</span>'; }).join('') + '</div>';
}
function parablesMap(el, infos, sel, onPick) {
  return makeMap(el).then(function (mm) {
    if (!mm) { el.innerHTML = '<p class="muted">The map could not be loaded.</p>'; return null; }
    var L = mm.L, map = mm.map, groups = {}, pts = [];
    infos.forEach(function (p) {
      if (p.lat === null || !isFinite(p.lat)) return;
      var k = p.lat.toFixed(3) + ',' + p.lon.toFixed(3);
      (groups[k] = groups[k] || { lat: p.lat, lon: p.lon, items: [] }).items.push(p);
      pts.push([p.lat, p.lon]);
    });
    var layers = [];
    Object.keys(groups).forEach(function (k) {
      var g = groups[k];
      var m = L.marker([g.lat, g.lon], { icon: pinIcon(L, '#e2b857', false, String(g.items.length)) }).addTo(map);
      m.bindTooltip(esc(g.items[0].place) + ' · ' + g.items.length, { direction: 'top' });
      m.on('click', function () { onPick(g.items, k); });
      layers.push({ g: g, k: k, m: m });
    });
    if (pts.length) map.fitBounds(pts, { padding: [18, 18] });
    setTimeout(function () { map.invalidateSize(); if (pts.length) map.fitBounds(pts, { padding: [18, 18], maxZoom: 10 }); }, 80);
    if (window.ResizeObserver) { var fitted = false; new ResizeObserver(function () { map.invalidateSize(); if (!fitted && pts.length && el.clientHeight > 0) { fitted = true; map.fitBounds(pts, { padding: [18, 18], maxZoom: 10 }); } }).observe(el); }
    return { groups: groups, update: function (id) {
      layers.forEach(function (x) {
        var has = x.g.items.some(function (p) { return p.id === id; });
        var reg = x.g.items[0].region;
        x.m.setIcon(pinIcon(L, has ? '#fde047' : (REGION_COLORS[reg] || '#e2b857'), has, String(x.g.items.length)));
        x.m.setZIndexOffset(has ? 1000 : 0);
      });
    }, focus: function (id) {
      var f = layers.filter(function (x) { return x.g.items.some(function (p) { return p.id === id; }); })[0];
      if (f) map.panTo([f.g.lat, f.g.lon], { animate: true });
    } };
  });
}

/* ---------- page (normal view) ---------- */
var page = { key: '', active: -1, playing: false, timer: null, map: null, d: null, steps: [], sel: '', infos: null, lmode: 'both', pstep: 0 };
function stopPlay() { if (page.timer) { clearInterval(page.timer); page.timer = null; } page.playing = false; }
function scrollToEntry(i) {
  var el = document.getElementById('entry-' + i);
  if (!el) return;
  document.querySelectorAll('#main .highlight').forEach(function (x) { x.classList.remove('highlight'); });
  el.classList.add('highlight'); el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function parablesPanelHtml(sel, key, infos, pick) {
  var attr = function (id) { return 'data-gbv-parable="' + esc(id) + '" data-gbv-key="' + key + '"'; };
  var p = infos.filter(function (x) { return x.id === (pick || sel); })[0];
  return '<div class="gbv-pbody"><div class="gbv-pgrid"><div class="gbv-mapwrap"><h3>' + esc(lab('v_map')) + ' · ' + esc(lab('parables_regions')) + '</h3>' + legendHtml() + '<div class="gbv-map" data-gbv-pmap="' + key + '"></div><div class="gbv-group" data-gbv-group="' + key + '"></div></div>' +
    '<div class="gbv-tlwrap"><h3>' + esc(lab('parables_timeline')) + '</h3>' + parablesTimeline(infos, pick || sel, attr) + '</div></div>' +
    parableDetail(p, sel, true) + '</div>';
}
function mountParablesInto(host, sel, key, onPickRef) {
  return allParables().then(function (list) {
    var infos = parableInfo(list);
    page.infos = infos;
    host.innerHTML = parablesPanelHtml(sel, key, infos, sel);
    var el = host.querySelector('[data-gbv-pmap]');
    return parablesMap(el, infos, sel, function (items) {
      var box = host.querySelector('[data-gbv-group]');
      if (!box) return;
      box.innerHTML = '<p class="muted">📍 ' + esc(items[0].place) + '</p><div class="gbv-chips">' + items.map(function (p) { return '<button type="button" class="gbv-chip' + (p.id === sel ? ' is-active' : '') + '" data-gbv-parable="' + esc(p.id) + '" data-gbv-key="' + key + '">' + esc(p.title) + '</button>'; }).join('') + '</div>';
      if (items.length === 1) pickParable(host, sel, key, items[0].id);
    }).then(function (m) { host._gbvMap = m; if (m) m.update(sel); return infos; });
  });
}
function pickParable(host, sel, key, id) {
  if (!page.infos) return;
  var fresh = document.createElement('div');
  var p = page.infos.filter(function (x) { return x.id === id; })[0];
  var now = host.querySelector('.gbv-now');
  if (now) { fresh.innerHTML = parableDetail(p, sel, true); now.replaceWith(fresh.querySelector('.gbv-now')); }
  host.querySelectorAll('[data-gbv-parable]').forEach(function (b) { var on = b.getAttribute('data-gbv-parable') === id; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
  host.querySelectorAll('.gbv-phase').forEach(function (ph) { ph.classList.toggle('is-hot', !!ph.querySelector('.gbv-chip.is-active')); });
  if (host._gbvMap) { host._gbvMap.update(id); host._gbvMap.focus(id); }
}
function lazarusMountPage(d) {
  var sec = document.querySelector('#main .gbs-compare');
  if (!sec || sec.querySelector('.gbv-lazarus')) return;
  var views = sec.querySelector('.gbs-views');
  if (views) views.hidden = true;
  var box = document.createElement('div');
  box.innerHTML = lazarusHtml(d, page.lmode, 'page');
  sec.appendChild(box.firstChild);
}
function mountPage(id) {
  if (!owns(id)) return;
  var main = document.getElementById('main'); if (!main) return;
  if (extension && extension.owns(id)) extension.mountPage(id, main);
  else if (isParable(id)) {
    detail(id).then(function (d) {
      var m = document.getElementById('main'); if (!m || m.querySelector('#gbv-panel')) return;
      if (page.key !== id) { page.key = id; page.lmode = 'both'; page.pstep = 0; }
      var sec = document.createElement('section');
      sec.className = 'map-panel gbv gbv-parables'; sec.id = 'gbv-panel';
      sec.innerHTML = '<div class="map-toolbar"><h2>🕰 ' + esc(lab('parables_title')) + ' <span>— ' + esc(lab('parables_hint')) + '</span></h2></div><div class="gbv-body"></div>';
      var anchor = m.querySelector('.gbs-page') || m.querySelector('#map-panel');
      if (anchor) anchor.before(sec); else m.appendChild(sec);
      mountParablesInto(sec.querySelector('.gbv-body'), id, 'page');
      if (id === LAZARUS) lazarusMountPage(d);
      if (id === PRODIGAL) prodigalMountPage(d);
    }).catch(function () {});
  }
}
function mountCategory() {
  var main = document.getElementById('main'); if (!main) return;
  var grp = main.querySelector('.gbs-group'); if (!grp || main.querySelector('#gbv-panel')) return;
  var sec = document.createElement('section');
  sec.className = 'map-panel gbv gbv-parables'; sec.id = 'gbv-panel';
  sec.innerHTML = '<div class="map-toolbar"><h2>🕰 ' + esc(lab('parables_title')) + ' <span>— ' + esc(lab('parables_hint')) + '</span></h2><div class="actions">' + categoryLaunchHtml() + '</div></div><div class="gbv-body"></div>';
  grp.before(sec);
  mountParablesInto(sec.querySelector('.gbv-body'), '', 'cat');
}
function currentId() {
  var R = window.BibleReader, st = R && R.state;
  if (st && st.route === 'layer') return st.id;
  var m = /(?:^|[#&])layer=([^&]+)/.exec(location.hash || '');
  return m ? decodeURIComponent(m[1]) : '';
}
function check() {
  var main = document.getElementById('main'); if (!main) return;
  var id = currentId();
  if (id && owns(id)) mountPage(id);
  else if (/cat=bible-parables/.test(location.hash || '')) mountCategory();
  if (id !== page.key && !(id && owns(id))) stopPlay();
}
function observe() {
  var main = document.getElementById('main');
  if (!main) { setTimeout(observe, 400); return; }
  var pending = false;
  new MutationObserver(function () { if (pending) return; pending = true; setTimeout(function () { pending = false; check(); }, 30); }).observe(main, { childList: true });
  window.addEventListener('hashchange', function () { setTimeout(check, 60); });
  check();
}

/* ---------- clicks ---------- */
function onClick(e) {
  var t = e.target;
  if (!t || !t.closest) return;
  var lz = t.closest('[data-gbv-lazarus]');
  if (lz) {
    var key = lz.getAttribute('data-gbv-key'), mode = lz.getAttribute('data-gbv-lazarus');
    if (key === 'page') {
      page.lmode = mode;
      detail(LAZARUS).then(function (d) { var box = document.querySelector('[data-gbv-lazarus-box="page"]'); if (box) { var f = document.createElement('div'); f.innerHTML = lazarusHtml(d, mode, 'page'); box.replaceWith(f.firstChild); } });
    } else if (present.lazarus) present.lazarus(mode);
    return;
  }
  var pr = t.closest('[data-gbv-prodigal]');
  if (pr) { if (!pr.disabled) prodigalGo(pr.getAttribute('data-gbv-key'), pr.getAttribute('data-gbv-prodigal')); return; }
  var pt = t.closest('[data-gbv-ptrio]');
  if (pt) {
    var tid = pt.getAttribute('data-gbv-ptrio'), R = window.BibleReader;
    if (R && R.studyPresentation && R.studyPresentation.play) R.studyPresentation.play([tid]);
    return;
  }
  var pb = t.closest('[data-gbv-parable]');
  if (pb) {
    var k2 = pb.getAttribute('data-gbv-key'), pid = pb.getAttribute('data-gbv-parable');
    if (k2 === 'present') { if (present.pick) present.pick(pid); return; }
    var host = pb.closest('.gbv-body');
    if (host) pickParable(host, k2 === 'page' ? page.key : '', k2, pid);
    return;
  }
  if (extension) extension.onClick(t);
}
if (document.addEventListener) {
  document.addEventListener('click', onClick);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe); else observe();
}

/* ---------- Presentation Mode ---------- */
var present = { jump: null, pick: null, lazarus: null, prodigal: null, pstep: 0 };
function presentParable(id) {
  return Promise.all([detail(id), allParables()]).then(function (r) {
    var d = r[0], infos = parableInfo(r[1]);
    return {
      label: 'Parables Map', eyebrow: lab('parables_title'), hint: lab('parables_present_hint'),
      mount: function (host, index, jump) {
        var pick = id, mode = 'both', pstep = 0;
        present.pstep = 0;
        host.classList.add('gbv', 'gbv-present', 'gbv-parables');
        function goTo(pid) {
          var R = window.BibleReader;
          if (pid === id || !R || !R.studyPresentation || !R.studyPresentation.play) return;
          R.studyPresentation.play([pid]);
        }
        present.pick = function (pid) {
          pick = pid;
          draw();
        };
        present.lazarus = function (m) { mode = m; draw(); };
        present.prodigal = function (s) { pstep = s; present.pstep = s; draw(); };
        function draw() {
          var attr = function (pid) { return 'data-gbv-parable="' + esc(pid) + '" data-gbv-key="present"'; };
          var p = infos.filter(function (x) { return x.id === pick; })[0];
          host.innerHTML = (id === LAZARUS ? lazarusHtml(d, mode, 'present') : '') + (id === PRODIGAL ? prodigalHtml(d, pstep, 'present', false) : '') +
            '<div class="gbv-mapwrap"><h3>' + esc(lab('v_map')) + ' · ' + esc(lab('parables_regions')) + '</h3>' + legendHtml() + '<div class="gbv-map" data-gbv-pmap="present"></div></div>' +
            '<div class="gbv-tlwrap"><h3>' + esc(lab('parables_timeline')) + '</h3>' + parablesTimeline(infos, pick, attr) + '</div>' +
            parableDetail(p, id, false) +
            (pick !== id ? '<button type="button" class="btn small gold" data-gbv-open="' + esc(pick) + '">' + esc(lab('parables_open')) + '</button>' : '');
          var el = host.querySelector('[data-gbv-pmap]');
          parablesMap(el, infos, pick, function (items) { present.pick(items.length === 1 ? items[0].id : (items.filter(function (x) { return x.id === id; })[0] || items[0]).id); }).then(function (m) { if (m) m.update(pick); });
          var ob = host.querySelector('[data-gbv-open]');
          if (ob) ob.addEventListener('click', function () { goTo(ob.getAttribute('data-gbv-open')); });
        }
        draw();
        return { update: function () {}, destroy: function () {} };
      }
    };
  });
}
var CAT_PRESENT = 'parables-where-and-when';
function presentCategory() {
  return allParables().then(function (list) {
    var infos = parableInfo(list);
    return {
      label: 'Parables Map', eyebrow: lab('parables_title'), hint: lab('parables_present_hint'),
      mount: function (host) {
        var pick = '';
        host.classList.add('gbv', 'gbv-present', 'gbv-parables', 'gbv-cat-present');
        present.pick = function (pid) { pick = pid; draw(); };
        function draw() {
          var attr = function (pid) { return 'data-gbv-parable="' + esc(pid) + '" data-gbv-key="present"'; };
          var p = infos.filter(function (x) { return x.id === pick; })[0];
          host.innerHTML = '<div class="gbv-pgrid"><div class="gbv-mapwrap"><h3>' + esc(lab('v_map')) + ' · ' + esc(lab('parables_regions')) + '</h3>' + legendHtml() + '<div class="gbv-map" data-gbv-pmap="present"></div></div>' +
            '<div class="gbv-tlwrap"><h3>' + esc(lab('parables_timeline')) + '</h3>' + parablesTimeline(infos, pick, attr) + '</div></div>' +
            parableDetail(p, '', false) +
            (p ? '<button type="button" class="btn small gold" data-gbv-open="' + esc(pick) + '">' + esc(lab('parables_open')) + '</button>' : '');
          var el = host.querySelector('[data-gbv-pmap]');
          parablesMap(el, infos, pick, function (items) { present.pick(items[0].id); }).then(function (m) { if (m) m.update(pick); });
          var ob = host.querySelector('[data-gbv-open]');
          if (ob) ob.addEventListener('click', function () {
            var R = window.BibleReader;
            if (R && R.studyPresentation && R.studyPresentation.play) R.studyPresentation.play([ob.getAttribute('data-gbv-open')]);
          });
        }
        draw();
        return { update: function () {}, destroy: function () {} };
      }
    };
  });
}
function categoryModel() {
  var R = window.BibleReader, m = R.newModel();
  m.cmsStudy = true;
  var title = lab('parables_title');
  m.custom = '<section class="panel gbv"><h2>' + esc(title) + '</h2><p>' + esc(lab('parables_hint')) + '</p></section>';
  // Presentation Mode attaches a custom visual only when the slide count matches the entries.
  // Presentation Mode shows the visual panel only for studies with two or more slides.
  R.addEntry(m, { name: title, desc: '' }, { title: title, pin: false, images: [], html: '<p>' + esc(lab('parables_hint')) + '</p>' });
  R.addEntry(m, { name: lab('parables_timeline'), desc: '' }, { title: lab('parables_timeline'), pin: false, images: [], html: '<p>' + esc(lab('parables_present_hint')) + '</p>' });
  return presentCategory().then(function (v) { m.visual = v; return m; });
}
function categoryLaunchHtml() {
  var LP = window.GSLaunchPresentation;
  if (!LP) return '';
  return LP.html({ id: CAT_PRESENT, title: lab('parables_title'), bible: { id: CAT_PRESENT } });
}
function attach(m, d) {
  if (!m || !d || !owns(d.id)) return Promise.resolve(m);
  var p = isParable(d.id) ? presentParable(d.id) : extension.present(d.id);
  return p.then(function (v) { m.visual = v; return m; }).catch(function () { return m; });
}

window.GsBibleStudyVisuals = { categoryId: CAT_PRESENT, categoryModel: categoryModel, attach: attach, owns: owns, defaults: DEFAULTS, placeDefaults: PLACE_DEFAULTS, phaseDefaults: PHASE_DEFAULTS, stepsOf: function (d) { return extension ? extension.stepsOf(d) : []; }, register: function (api) { extension = api; Object.assign(DEFAULTS, api.defaults || {}); return { S: S, detail: detail, esc: esc, lab: lab, makeMap: makeMap, page: page, pinIcon: pinIcon, present: present, scrollToEntry: scrollToEntry, stopPlay: stopPlay, controls: controls }; }, parableInfo: parableInfo, gospelList: gospelList };
})();
