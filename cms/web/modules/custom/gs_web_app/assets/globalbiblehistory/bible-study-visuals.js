/* Interactive visuals for the globalbiblehistory.app prophecy studies (Fall of Tyre, Cyrus Named in
 * Advance, Fall of Nineveh) and the Parables category, on the study page and in Presentation Mode.
 * Steps come from the Drupal study content (timeline, places, passages). Labels and the parable
 * ministry placement come from the Drupal "shared wording" content; DEFAULTS are fallbacks only. */
(function () {
'use strict';
var DEFAULTS = {
  v_timeline: 'Interactive Timeline',
  v_hint: 'Select any step to read it, or press Play to walk through the timeline.',
  v_play: '▶ Play', v_pause: '⏸ Pause', v_prev: '⏮ Prev', v_next: 'Next ⏭', v_reset: '↺ Reset',
  v_read: 'Read this step ↓', v_step: 'Step', v_of: 'of', v_start: 'Select a step, or press ▶ Play.',
  v_fulfills: 'Verse tied to this step', v_history: 'Historical record', v_sources: 'Sources',
  v_map: 'Map', v_diagram: 'Diagram',
  tyre_title: 'The Fall of Tyre — From Ezekiel’s Prophecy to Alexander’s Causeway',
  tyre_span: 'About 254 years from the prophecy (c. 586 BC) to the fall of the island city (332 BC)',
  tyre_diagram: 'Tyre: the mainland city, the island and Alexander’s causeway',
  tyre_mainland: 'Old Tyre (mainland city)', tyre_island: 'Island city of Tyre', tyre_causeway: 'Causeway, 332 BC',
  tyre_sea: 'Mediterranean Sea', tyre_strait: 'Strait, about 700 m (4 stadia)',
  tyre_diagram_note: 'Alexander’s men built the causeway from the mainland toward the island, using rubble from the old mainland city (Diodorus Siculus 17.40; Quintus Curtius 4.2; Arrian, Anabasis 2.18). The strait was about four stadia wide (Diodorus 17.40). Sand later built up along the causeway and joined the island to the mainland. Positions are schematic.',
  cyrus_title: 'Cyrus Named in Advance — Isaiah to the Decree',
  cyrus_gap: 'Roughly 150 years',
  cyrus_gap_note: 'From Isaiah’s naming of Cyrus (Isaiah’s ministry, 8th century BC, about 700 BC) to Cyrus taking Babylon in 539 BC.',
  nineveh_title: 'The Fall of Nineveh — Nahum’s Prophecy and the Record of 612 BC',
  nineveh_span: 'Nahum (between 663 and 612 BC) → the fall of Nineveh, 612 BC',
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
var PROPHECIES = { 'bp-fall-of-tyre': 'tyre', 'bp-cyrus-named': 'cyrus', 'bp-fall-of-nineveh': 'nineveh' };
var LAZARUS = 'parable-rich-man-lazarus';
var PRODIGAL = 'parable-prodigal-son';
var TRIO = ['parable-lost-sheep', 'parable-lost-coin', 'parable-prodigal-son'];
var COLORS = ['#f59e0b', '#38bdf8', '#a78bfa', '#f87171', '#34d399', '#f472b6', '#fbbf24'];
var REGION_COLORS = { galilee: '#38bdf8', judea: '#f59e0b', perea: '#a78bfa' };

function cfg() { return (window.drupalSettings && window.drupalSettings.gsBibleStudies) || {}; }
function lab(k) { var l = cfg().labels || {}; return (l[k] !== undefined && l[k] !== '') ? l[k] : (DEFAULTS[k] !== undefined ? DEFAULTS[k] : ''); }
function placeOf(id) { var l = cfg().labels || {}, k = id.replace(/-/g, '_'); return String(l[k] || PLACE_DEFAULTS[k] || ''); }
function phaseName(n) { var l = cfg().labels || {}, k = 'phase_' + String(n).replace('.', '_'); return l[k] || PHASE_DEFAULTS[k] || ''; }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function S() { return window.GsBibleStudies; }
function isParable(id) { return /^parable-/.test(id || ''); }
function owns(id) { return !!(PROPHECIES[id] || isParable(id)); }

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
function controls(active, n, playing, key) {
  return '<div class="gbv-controls" role="group" aria-label="' + esc(lab('v_timeline')) + '">' +
    '<button type="button" class="btn small" data-gbv-ctl="prev" data-gbv-key="' + key + '"' + (active <= 0 ? ' disabled' : '') + '>' + esc(lab('v_prev')) + '</button>' +
    '<button type="button" class="btn small gold" data-gbv-ctl="play" data-gbv-key="' + key + '" aria-pressed="' + (playing ? 'true' : 'false') + '">' + esc(playing ? lab('v_pause') : lab('v_play')) + '</button>' +
    '<button type="button" class="btn small" data-gbv-ctl="next" data-gbv-key="' + key + '"' + (active >= n - 1 ? ' disabled' : '') + '>' + esc(lab('v_next')) + '</button>' +
    '<button type="button" class="btn small ghost" data-gbv-ctl="reset" data-gbv-key="' + key + '">' + esc(lab('v_reset')) + '</button>' +
    '<span class="gbv-indicator">' + (active >= 0 ? esc(lab('v_step') + ' ' + (active + 1) + ' ' + lab('v_of') + ' ' + n) : esc(lab('v_step') + ' 0 ' + lab('v_of') + ' ' + n)) + '</span></div>';
}

/* ---------- maps and diagrams ---------- */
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
  if (PROPHECIES[id]) {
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
  } else if (isParable(id)) {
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
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.gbv-node')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe); else observe();
}

/* ---------- Presentation Mode ---------- */
var present = { jump: null, pick: null, lazarus: null, prodigal: null, pstep: 0 };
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
  var p = PROPHECIES[d.id] ? presentProphecy(d.id, PROPHECIES[d.id]) : presentParable(d.id);
  return p.then(function (v) { m.visual = v; return m; }).catch(function () { return m; });
}

window.GsBibleStudyVisuals = { categoryId: CAT_PRESENT, categoryModel: categoryModel, attach: attach, owns: owns, defaults: DEFAULTS, placeDefaults: PLACE_DEFAULTS, phaseDefaults: PHASE_DEFAULTS, stepsOf: stepsOf, parableInfo: parableInfo, gospelList: gospelList };
})();
