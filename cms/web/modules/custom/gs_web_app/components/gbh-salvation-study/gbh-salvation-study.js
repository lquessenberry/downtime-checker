/* "What Must I Do to Be Saved": full-screen guided study for the globalbiblehistory.app Website View.
 * Steps, verses, leader notes and entry wording come from Drupal content (gs_wv_bstudy).
 * DEFAULTS are fallbacks only. Nothing about the reader is saved, sent or counted. */
(function () {
'use strict';
var ID = 'what-must-i-do-to-be-saved', CAT = 'guided-study', HOME_CAT = 'bible-study-tools', GUIDED = 'btl-guided-stories';
var SCENES = ((window.drupalSettings && window.drupalSettings.gsWebApp && window.drupalSettings.gsWebApp.assetBase) || '/modules/custom/gs_web_app/assets/globalbiblehistory/') + 'img/salvation/';
var MEM = 'gbh-guided-study-step';
var DEFAULTS = {"salvation_question":"What must I do to be saved?","salvation_kicker":"Guided Study","salvation_text":"The whole story of Scripture leads to this question. Walk through the answer in nine steps, from the sentence of sin to the cross and the call upon the name of the Lord.","salvation_verse":"For whosoever shall call upon the name of the Lord shall be saved.","salvation_ref":"Romans 10:13","salvation_button":"Begin the study","salvation_end_lead":"Where this leads:","salvation_guided":"Guided Study","salvation_step":"Step","salvation_of":"of","salvation_line":"Line","salvation_back":"Back","salvation_close":"Close study","salvation_prev_line":"Previous line","salvation_next_line":"Next line","salvation_leader":"Leader notes","salvation_leader_none":"There are no extra leader notes for this step.","salvation_keys":"Left and right arrows move between steps. Up and down arrows move between prayer lines. L shows or hides these notes. Escape closes the study."};
var card = null, root = null, st = null, inerted = [], live = null, carry = null;
function cfg() { return (window.drupalSettings && window.drupalSettings.gsBibleStudies) || {}; }
function L(k) { var B = window.GsBibleStudies; return (cfg().labels && cfg().labels[k]) || (B && B.label(k)) || DEFAULTS[k] || ''; }
function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function words(v, ref) {
  if (ref && window.GsWordsOfChrist && String(v).indexOf('{{') < 0) return window.GsWordsOfChrist.html(v, ref, esc);
  return esc(v).replace(/\{\{(.+?)\}\}/g, '<span class="gsv-jesus">$1</span>');
}
function local(u) { return typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : ''; }
function href() { return '#layer=' + ID; }

function addTo(cat, list) {
  card = null;
  (list || []).forEach(function (s) { if (s && s.id === ID && s.category === CAT) card = s; });
  if (!card) return;
  var c = cat.categories.filter(function (x) { return x.id === HOME_CAT; })[0];
  if (!c) { card = null; return; }
  cat.layers[ID] = { id: ID, name: card.title, category: c.id, sub: card.sub || '', desc: card.desc || '', group: '', color: '#C28E5C', credit: '', kind: 'guided-study', webOnly: true, cmsStudy: true, thumb: local(card.picture) || SCENES + 'the-cross.jpg' };
  if (c.layers.indexOf(ID) < 0) c.layers.unshift(ID);
}
function owns(id) { return !!card && id === ID; }

function sections(t) {
  var out = [], cur = null;
  String(t || '').split(/\r?\n/).forEach(function (x) {
    x = x.trim(); if (!x) return;
    if (/^##\s/.test(x)) { cur = { head: x.replace(/^##\s+/, ''), lines: [] }; out.push(cur); }
    else if (cur) cur.lines.push(x);
  });
  return out;
}
function pair(v) { var i = v.indexOf('|'); return i < 0 ? [v.trim(), ''] : [v.slice(0, i).trim(), v.slice(i + 1).trim()]; }
function scene(v) { return /^[a-z0-9-]+\.(jpg|jpeg|png|webp)$/.test(v) ? SCENES + v : local(v); }
function parse(d) {
  var leader = {};
  sections(d.notes).forEach(function (s) { leader[parseInt(s.head, 10)] = s.lines; });
  return sections(d.meaning).map(function (s, i) {
    var o = { n: i + 1, rail: s.head, blocks: [], prayer: [], leader: leader[i + 1] || [], pos: 'center' };
    var group = function (type) { var b = o.blocks[o.blocks.length - 1]; if (!b || b.type !== type) o.blocks.push(b = { type: type, items: [] }); return b; };
    s.lines.forEach(function (x) {
      var m = /^(image|caption|kicker|title|answer|text|note|verse|point|how|prayer|back|stay|next|opens):\s*(.*)$/.exec(x), p;
      if (!m) { var last = o.blocks[o.blocks.length - 1]; if (/^-\s/.test(x) && last && last.type === 'how') last.items.push(x.slice(2)); return; }
      var k = m[1], v = m[2];
      if (k === 'image') { p = pair(v); o.image = scene(p[0]); var fc = /^focus (\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)%$/.exec(p[1]);
        if (fc) { o.focus = [fc[1] / 100, fc[2] / 100]; o.pos = fc[1] + '% ' + fc[2] + '%'; }
        else if (/^[a-z0-9%. ]+$/i.test(p[1])) o.pos = p[1]; }
      else if (k === 'answer' || k === 'text' || k === 'note') o.blocks.push({ type: k, text: v });
      else if (k === 'verse') { p = pair(v); group('verses').items.push({ ref: p[0], text: p[1] }); }
      else if (k === 'point') { p = pair(v); group('points').items.push({ title: p[0], text: p[1] }); }
      else if (k === 'how') o.blocks.push({ type: 'how', text: v, items: [] });
      else if (k === 'prayer') { p = pair(v); group('prayer'); o.prayer.push({ text: p[0], ref: p[1] }); }
      else o[k] = v;
    });
    return o;
  });
}

function body(s, line) {
  var count = esc(L('salvation_line')) + ' ' + (line + 1) + ' ' + esc(L('salvation_of')) + ' ' + s.prayer.length;
  return s.blocks.map(function (b) {
    if (b.type === 'answer') return '<p class="gsv-answer">' + words(b.text) + '</p>';
    if (b.type === 'text') return '<p class="gsv-text">' + words(b.text) + '</p>';
    if (b.type === 'note') return '<p class="gsv-note" tabindex="-1">' + words(b.text) + '</p>';
    if (b.type === 'verses') return '<div class="gsv-stack">' + b.items.map(function (v) { return '<div class="gsv-verse"><p>' + words(v.text, v.ref) + '</p><span class="gsv-ref">' + esc(v.ref) + '</span></div>'; }).join('') + '</div>';
    if (b.type === 'points') return '<ol class="gsv-stack gsv-points">' + b.items.map(function (v, i) { return '<li class="gsv-point"><span class="gsv-num" aria-hidden="true">' + (i + 1) + '</span><div><strong>' + esc(v.title) + '</strong><p>' + words(v.text) + '</p></div></li>'; }).join('') + '</ol>';
    if (b.type === 'how') return '<div class="gsv-how"><div class="gsv-kicker">' + esc(b.text) + '</div><ol>' + b.items.map(function (v) { return '<li>' + words(v) + '</li>'; }).join('') + '</ol></div>';
    if (b.type === 'prayer') return '<ol class="gsv-prayer">' + s.prayer.map(function (v, i) {
      var on = i === line;
      return '<li class="gsv-line' + (on ? ' is-on' : '') + '"' + (on ? ' aria-current="true"' : '') + '><span class="gsv-ln">' + (i + 1) + '</span><div><p>' + esc(v.text) + '</p>' +
        (on ? '<span class="gsv-sub">' + (v.ref ? esc(v.ref) + ' · ' : '') + count + '</span>' : (line < 0 && v.ref ? '<span class="gsv-sub">' + esc(v.ref) + '</span>' : '')) + '</div></li>';
    }).join('') + '</ol>';
    return '';
  }).join('');
}

function remember() { try { sessionStorage.setItem(MEM, String(st.i + 1)); } catch (e) {} }
function recall() { try { return parseInt(sessionStorage.getItem(MEM), 10) || 1; } catch (e) { return 1; } }
function forget() { try { sessionStorage.removeItem(MEM); } catch (e) {} }
function q(s) { return root.querySelector(s); }
// "focus X% Y%" keeps that point of the picture as near the middle of the frame as the crop allows.
function frame(img, s) {
  var w = img.clientWidth, h = img.clientHeight;
  if (!s.focus || !w || !h) { img.style.objectPosition = s.pos; return; }
  var iw = img.naturalWidth || 1280, ih = img.naturalHeight || 720, k = Math.max(w / iw, h / ih);
  var at = function (f, full, box) { var extra = full - box; return extra < 1 ? '50%' : (Math.min(1, Math.max(0, (f * full - box / 2) / extra)) * 100).toFixed(1) + '%'; };
  img.style.objectPosition = at(s.focus[0], iw * k, w) + ' ' + at(s.focus[1], ih * k, h);
}
function onResize() { if (!root) return; fit(); frame(q('.gsv-art img'), st.steps[st.i]); }

function open(d, steps, fromPresentation) {
  if (root) return;
  st = { steps: steps, i: Math.min(Math.max(recall(), 1), steps.length) - 1, line: 0, leader: false, pres: !!fromPresentation, focus: document.activeElement };
  root = document.createElement('div');
  root.className = 'gsv'; root.id = 'gsv';
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', d.title); root.tabIndex = -1;
  root.innerHTML = '<div class="gsv-top"><div class="gsv-brand"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/></svg><span>Global Bible History</span></div>' +
    '<div class="gsv-name">' + esc(d.title) + '</div><div class="gsv-status"><span><span class="gsv-guided">' + esc(L('salvation_guided')) + ' · </span><b class="gsv-count"></b></span>' +
    '<button type="button" class="gsv-x" data-gsv="close" aria-label="' + esc(L('salvation_close')) + '" title="' + esc(L('salvation_close')) + '">×</button></div></div>' +
    '<div class="gsv-main"><div class="gsv-scroll"><div class="gsv-art"><img alt=""><p class="gsv-chip"></p></div>' +
    '<div class="gsv-panel"><div class="gsv-body" aria-live="polite"></div><div class="gsv-actions"></div></div></div>' +
    '<aside class="gsv-drawer" aria-label="' + esc(L('salvation_leader')) + '" hidden></aside></div>' +
    '<div class="gsv-rail" role="navigation" aria-label="' + esc(d.title) + '"></div>';
  inerted = Array.prototype.filter.call(document.body.children, function (el) { return !el.inert && el.tagName !== 'SCRIPT'; });
  inerted.forEach(function (el) { el.inert = true; });
  document.documentElement.classList.add('gsv-lock');
  document.body.appendChild(root);
  root.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', onResize);
  var LP = window.GSLaunchPresentation;
  if (LP) {
    var req = { id: ID };
    Object.defineProperty(req, 'index', { get: function () { return st ? st.i : 0; } });
    var lb = LP.create({ id: ID, title: d.title, bible: req });
    q('.gsv-status').insertBefore(lb, q('.gsv-x'));
  }
  var img = q('.gsv-art img');
  img.addEventListener('load', function () { if (root) frame(img, st.steps[st.i]); });
  img.addEventListener('error', function () {
    var src = img.getAttribute('data-src'), n = Number(img.getAttribute('data-try') || 0) + 1;
    if (!src || n > 4) return;
    img.setAttribute('data-try', n);
    setTimeout(function () { if (img.getAttribute('data-src') === src) img.src = src + (src.indexOf('?') < 0 ? '?' : '&') + 'try=' + n; }, 700 * n);
  });
  // Fetch the other scenes one at a time so the current one arrives first.
  var queue = steps.map(function (s) { return s.image; }).filter(function (u, i, a) { return u && a.indexOf(u) === i; });
  var pull = function () { var u = queue.shift(); if (!u || !root) return; var im = new Image(); im.onload = im.onerror = pull; im.src = u; };
  setTimeout(pull, 400);
  render();
  root.focus({ preventScroll: true });
}
function teardown() {
  forget();
  if (!root) return;
  window.removeEventListener('keydown', onKey, true);
  window.removeEventListener('resize', onResize);
  root.remove(); root = null; st = null;
  inerted.forEach(function (el) { el.inert = false; }); inerted = [];
  document.documentElement.classList.remove('gsv-lock');
}
function close() {
  var keep = st && st.pres, f = st && st.focus;
  teardown();
  if (keep) { if (f && f.focus && document.contains(f)) f.focus(); return; }
  location.hash = 'layer=' + GUIDED;
}
function go(i) {
  if (i < 0 || i >= st.steps.length) return;
  st.i = i; st.line = 0; render();
}
function setLine(n) {
  var s = st.steps[st.i];
  if (n < 0 || n >= s.prayer.length) return;
  st.line = n; render(true);
}
function next() {
  var s = st.steps[st.i];
  if (s.prayer.length && st.line < s.prayer.length - 1) return setLine(st.line + 1);
  if (s.opens) {
    var m = /^(.+?)\s+(\d+)$/.exec(s.opens);
    if (m && window.BibleReader) window.BibleReader.kjvStart = { book: m[1], chapter: Number(m[2]) };
    teardown(); location.hash = 'layer=btl-kjv-reader'; return;
  }
  if (st.i === st.steps.length - 1) return close();
  go(st.i + 1);
}
function back() {
  var s = st.steps[st.i];
  if (s.stay) {
    var n = q('.gsv-note');
    if (n) { n.classList.remove('is-held'); void n.offsetWidth; n.classList.add('is-held'); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); }
    return;
  }
  if (s.prayer.length && st.line > 0) return setLine(st.line - 1);
  go(st.i - 1);
}
function onClick(e) {
  var b = e.target.closest('[data-gsv]'); if (!b) return;
  var a = b.getAttribute('data-gsv');
  if (a === 'next') next(); else if (a === 'back') back(); else if (a === 'close') close();
  else if (a === 'leader') { st.leader = !st.leader; drawer(); }
  else if (a === 'go') go(Number(b.getAttribute('data-i')));
}
function onKey(e) {
  if (!root || e.ctrlKey || e.metaKey || e.altKey || document.getElementById('study-presentation')) return;
  var s = st.steps[st.i], k = e.key, hit = true;
  if (k === 'Escape' || k === 'Esc') close();
  else if (k === 'ArrowRight') go(st.i + 1);
  else if (k === 'ArrowLeft') go(st.i - 1);
  else if (k === 'ArrowDown' && s.prayer.length) setLine(st.line + 1);
  else if (k === 'ArrowUp' && s.prayer.length) setLine(st.line - 1);
  else if (k === 'l' || k === 'L') { st.leader = !st.leader; drawer(); }
  else hit = false;
  if (hit) { e.preventDefault(); e.stopImmediatePropagation(); }
  else if (k === '/') e.stopImmediatePropagation();
}
function drawer() {
  var el = q('.gsv-drawer'), s = st.steps[st.i];
  el.hidden = !st.leader;
  el.innerHTML = !st.leader ? '' : notes(s);
}
function notes(s) {
  return '<div class="gsv-kicker">' + esc(L('salvation_leader')) + ' · ' + esc(L('salvation_step')) + ' ' + s.n + '</div>' +
    (s.leader.length ? s.leader.map(function (t) { return '<p>' + words(t) + '</p>'; }).join('') : '<p>' + esc(L('salvation_leader_none')) + '</p>') +
    '<p class="gsv-keys">' + esc(L('salvation_keys')) + '</p>';
}
// On wide screens, size the text of each step to the room it has, so long steps fit and short ones read well.
function fit() {
  if (!root) return;
  var b = q('.gsv-body'), inner = q('.gsv-inner');
  b.style.removeProperty('--u'); b.style.removeProperty('--lift');
  if (window.innerWidth <= 900 || !inner) return;
  var cs = getComputedStyle(b), room = b.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 4;
  var u = Math.min(1.5, Math.max(1, window.innerHeight / 700), Math.max(.9, b.clientWidth / 600));
  if (root.classList.contains('gsv-wide')) room -= 24;
  // Long steps keep a readable size and scroll inside the panel.
  var floor = st.steps[st.i].blocks.some(function (x) { return x.type === 'verses' && x.items.length > 5; }) ? Math.min(u, Math.max(.92, window.innerHeight / 950)) : .72;
  for (var k = 0; k < 30; k++) {
    b.style.setProperty('--u', u.toFixed(3) + 'px');
    if (inner.offsetHeight <= room || u <= floor) break;
    u -= .03;
  }
  var spare = room - inner.offsetHeight;
  if (spare > 40) b.style.setProperty('--lift', Math.round(spare * .4) + 'px');
}
function render(sameStep) {
  var s = st.steps[st.i], total = st.steps.length;
  var act = document.activeElement && root.contains(document.activeElement) ? document.activeElement.getAttribute('data-gsv') : null;
  remember();
  root.setAttribute('data-step', s.n);
  var long = s.blocks.some(function (b) { return b.type === 'verses' && b.items.length > 5; });
  root.classList.toggle('gsv-wide', s.prayer.length > 0 || long);
  q('.gsv-count').textContent = L('salvation_step') + ' ' + s.n + ' ' + L('salvation_of') + ' ' + total;
  var img = q('.gsv-art img');
  if (s.image && img.getAttribute('data-src') !== s.image) { img.setAttribute('data-src', s.image); img.setAttribute('data-try', 0); img.src = s.image; }
  frame(img, s); img.alt = s.caption || '';
  q('.gsv-chip').textContent = s.caption || ''; q('.gsv-chip').hidden = !s.caption;
  var b = q('.gsv-body');
  b.innerHTML = '<div class="gsv-inner"><div class="gsv-kicker">' + esc(s.kicker) + '</div><h1>' + esc(s.title) + '</h1>' + body(s, st.line) +
    '<button type="button" class="gsv-touch" data-gsv="leader">' + esc(L('salvation_leader')) + '</button></div>';
  var bk = s.stay || s.back || (st.i > 0 ? L('salvation_back') : '');
  q('.gsv-actions').innerHTML = (bk ? '<button type="button" class="gsv-back" data-gsv="back">' + esc(bk) + '</button>' : '') +
    '<button type="button" class="gsv-next" data-gsv="next"><span>' + esc(s.next || '→') + '</span><span aria-hidden="true">→</span></button>';
  var rail = q('.gsv-rail');
  rail.style.setProperty('--n', total);
  rail.innerHTML = st.steps.map(function (x, i) {
    return '<button type="button" data-gsv="go" data-i="' + i + '" class="' + (i === st.i ? 'is-on' : i < st.i ? 'is-done' : '') + '"' + (i === st.i ? ' aria-current="step"' : '') + '><small>' + esc(L('salvation_step')) + ' ' + x.n + '</small><span>' + esc(x.rail) + '</span></button>';
  }).join('');
  var on = rail.querySelector('.is-on');
  if (rail.scrollWidth > rail.clientWidth) rail.scrollLeft = on.offsetLeft - (rail.clientWidth - on.offsetWidth) / 2;
  if (!sameStep || !b.style.getPropertyValue('--u')) fit();
  if (!sameStep) { b.scrollTop = 0; q('.gsv-scroll').scrollTop = 0; }
  else { var ln = q('.gsv-line.is-on'); if (ln) ln.scrollIntoView({ block: 'nearest' }); }
  drawer();
  if (act) { var f = act === 'go' ? on : q('[data-gsv="' + act + '"]'); (f || root).focus({ preventScroll: true }); }
}

// The same study inside Presentation Mode: scene, step rail, prayer lines and leader notes.
function stage(steps, host, index, jump) {
  var me = { i: -1, line: 0, leader: false, steps: steps };
  if (carry && carry.from === host.closest('dialog')) { me.leader = carry.leader; }
  host.classList.add('gsv-scene');
  host.innerHTML = '<figure><img alt=""><figcaption></figcaption><aside class="gsv-drawer" aria-label="' + esc(L('salvation_leader')) + '" hidden></aside></figure>' +
    '<div class="gsv-ctl"></div><div class="gsv-rail" role="navigation" style="--n:' + steps.length + '"></div>';
  var f = function (s) { return host.querySelector(s); };
  var im = f('img'), cap = f('figcaption'), dr = f('.gsv-drawer'), ctl = f('.gsv-ctl'), rail = f('.gsv-rail');
  function paint(scroll) {
    var s = steps[me.i], dlg = host.closest('dialog') || document, slide = dlg.querySelector('.gsv-slide');
    dr.hidden = !me.leader; dr.innerHTML = me.leader ? notes(s) : '';
    ctl.innerHTML = (s.prayer.length ? '<button type="button" data-gsv="up"' + (me.line ? '' : ' disabled') + '>' + esc(L('salvation_prev_line')) + '</button><button type="button" data-gsv="down"' + (me.line < s.prayer.length - 1 ? '' : ' disabled') + '>' + esc(L('salvation_next_line')) + '</button>' : '') +
      '<button type="button" data-gsv="leader" aria-expanded="' + me.leader + '">' + esc(L('salvation_leader')) + '</button>';
    if (slide && s.prayer.length) {
      slide.innerHTML = body(s, me.line);
      var on = slide.querySelector('.gsv-line.is-on');
      if (scroll && on) on.scrollIntoView({ block: 'nearest' });
    }
  }
  me.step = function (n) { var s = steps[me.i]; if (n < 0 || n >= s.prayer.length) return; me.line = n; paint(true); };
  me.toggle = function () { me.leader = !me.leader; paint(); };
  me.host = host;
  function update(i) {
    if (!steps[i]) i = 0;
    if (i !== me.i) {
      var first = me.i < 0;
      me.i = i; me.line = first && st && st.i === i ? st.line : 0;
    }
    var s = steps[i];
    if (s.image) im.src = s.image;
    im.onload = function () { frame(im, s); }; frame(im, s); im.alt = s.caption || s.title;
    cap.textContent = s.caption || ''; cap.hidden = !s.caption;
    rail.innerHTML = steps.map(function (x, k) {
      return '<button type="button" data-gsv="go" data-i="' + k + '" class="' + (k === i ? 'is-on' : k < i ? 'is-done' : '') + '"' + (k === i ? ' aria-current="step"' : '') + '><small>' + esc(L('salvation_step')) + ' ' + x.n + '</small><span>' + esc(x.rail) + '</span></button>';
    }).join('');
    var on = rail.querySelector('.is-on');
    if (rail.scrollWidth > rail.clientWidth) rail.scrollLeft = on.offsetLeft - (rail.clientWidth - on.offsetWidth) / 2;
    paint();
  }
  host.addEventListener('click', function (e) {
    var b = e.target.closest('[data-gsv]'); if (!b) return;
    var a = b.getAttribute('data-gsv');
    if (a === 'go') jump(Number(b.getAttribute('data-i')));
    else if (a === 'up') me.step(me.line - 1);
    else if (a === 'down') me.step(me.line + 1);
    else me.toggle();
    var again = a === 'go' ? rail.querySelector('.is-on') : ctl.querySelector('[data-gsv="' + a + '"]:not([disabled])');
    if (again) again.focus({ preventScroll: true });
  });
  live = me;
  update(index);
  return { update: update, destroy: function () { if (live === me) live = null; carry = { from: host.closest('dialog'), leader: me.leader }; } };
}
// Left, right and Escape stay with Presentation Mode. These add the prayer lines and leader notes.
function stageKey(e) {
  if (!live || !live.host.isConnected || e.ctrlKey || e.metaKey || e.altKey) return false;
  var s = live.steps[live.i], k = e.key;
  if (k === 'ArrowDown' && s.prayer.length) live.step(live.line + 1);
  else if (k === 'ArrowUp' && s.prayer.length) live.step(live.line - 1);
  else if (k === 'l' || k === 'L') live.toggle();
  else return false;
  return true;
}
// Closing Presentation Mode returns to the step it ended on.
function returned(i) {
  carry = null;
  if (root && Number.isInteger(i) && i !== st.i) go(i);
}

function model(d) {
  var R = window.BibleReader, m = R.newModel(), steps = parse(d);
  if (!steps.length) throw new Error('No steps');
  m.cmsStudy = true;
  steps.forEach(function (s) {
    R.addEntry(m, { name: s.title, desc: '' }, { title: s.title, date: s.kicker, pin: false, images: [], html: '<div class="gsv-slide">' + body(s, -1) + '</div>' });
  });
  m.visual = { label: L('salvation_guided'), eyebrow: L('salvation_kicker'), hint: '', mount: function (host, index, jump) { return stage(steps, host, index, jump); } };
  m.custom = '<div id="gsv-mount"></div>';
  m.mount = function () { if (document.getElementById('gsv-mount')) open(d, steps, false); };
  return m;
}
function bandHtml() {
  if (!card) return '';
  var pic = local(card.picture) || SCENES + 'the-cross.jpg';
  return '<section class="gsv-band" aria-labelledby="gsv-band-title"><div class="gsv-band-art"><img src="' + esc(pic) + '" alt=""></div><div class="gsv-band-copy">' +
    '<div class="gsv-kicker">' + esc(L('salvation_kicker')) + '</div><h2 id="gsv-band-title">' + esc(L('salvation_question')) + '</h2>' +
    '<p class="gsv-band-text">' + esc(L('salvation_text')) + '</p>' +
    '<p class="gsv-band-verse">“' + esc(L('salvation_verse')) + '” <span>' + esc(L('salvation_ref')) + '</span></p>' +
    '<a class="gsv-cta" href="' + href() + '">' + esc(L('salvation_button')) + ' <span aria-hidden="true">→</span></a></div></section>';
}
function guidedHtml() {
  if (!card) return '';
  var pic = local(card.picture) || SCENES + 'the-cross.jpg';
  return '<a class="gsv-guided-card" href="' + href() + '"><img src="' + esc(pic) + '" alt=""><span class="gsv-guided-copy"><span class="gsv-kicker">' + esc(L('salvation_kicker')) + '</span><strong>' + esc(card.title) + '</strong><span>' + esc(card.desc) + '</span></span><span class="gsv-cta">' + esc(L('salvation_button')) + ' <span aria-hidden="true">→</span></span></a>';
}
function endHtml(l) {
  if (!card || !l) return '';
  var c = l.category;
  if (c !== 'bible-prophecy' && c !== 'bible-parables' && l.id !== 'btl-messianic-prophecies' && l.id !== 'ba-ev-parables' && l.id !== 'ba-ev-prophecies') return '';
  return '<p class="gsv-end"><span>' + esc(L('salvation_end_lead')) + '</span> <a href="' + href() + '">' + esc(L('salvation_question')) + ' →</a></p>';
}
function header() {
  var row = document.querySelector('#top .row1');
  if (!row || !card || row.querySelector('.gsv-nav')) return;
  var a = document.createElement('a');
  a.className = 'gsv-nav'; a.href = href(); a.textContent = L('salvation_question');
  row.insertBefore(a, row.querySelector('.search-wrap'));
}
if (window.addEventListener) window.addEventListener('hashchange', function () {
  if (!new RegExp('(^#|&)layer=' + ID + '(&|$)').test(location.hash)) teardown();
});
window.GsSalvation = { addTo: addTo, owns: owns, parse: parse, model: model, stageKey: stageKey, returned: returned, bandHtml: bandHtml, guidedHtml: guidedHtml, endHtml: endHtml, header: header, defaults: DEFAULTS };
})();
