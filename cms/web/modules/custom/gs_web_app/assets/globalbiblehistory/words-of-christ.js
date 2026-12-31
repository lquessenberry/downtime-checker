/* Words of Christ in red across the globalbiblehistory.app Website View.
 * The color is one CSS variable, --gbh-words-of-christ, set from the exported
 * config gs_web_app.globalbiblehistory (words_of_christ_color). The value here
 * is a fallback only. */
(function () {
'use strict';
var DEFAULTS = { words_of_christ_color: '#f54040' };
var settings = window.drupalSettings || {};
var cfg = settings.gsWordsOfChrist || {};
var assetBase = (settings.gsWebApp || {}).assetBase || '/modules/custom/gs_web_app/assets/globalbiblehistory/';
var DATA = cfg.data || assetBase + 'data/words-of-christ.json';
var CLS = 'gbh-woc', DONE = 'gbh-woc-done';
var configured = /^#[0-9a-f]{6}$/i.test(cfg.color || '') ? cfg.color : '';
var color = configured || DEFAULTS.words_of_christ_color;
if (configured && document.documentElement) document.documentElement.style.setProperty('--gbh-words-of-christ', configured);

var ALIAS = { matt: 'Matthew', mt: 'Matthew', mk: 'Mark', mrk: 'Mark', lk: 'Luke', luk: 'Luke', jn: 'John', jhn: 'John', joh: 'John', act: 'Acts', rev: 'Revelation', rv: 'Revelation', '1 cor': '1 Corinthians', '2 cor': '2 Corinthians' };
var BOOKS = 'Genesis|Gen|Exodus|Exod|Ex|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut|Joshua|Josh|Judges|Judg|Ruth|[12] ?Sam(?:uel)?|[12] ?K(?:in)?gs|[12] ?Chron(?:icles)?|[12] ?Chr|Ezra|Nehemiah|Neh|Esther|Esth|Job|Psalms?|Psa?|Proverbs|Prov|Ecclesiastes|Eccl|Song of Solomon|Isaiah|Isa|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek|Daniel|Dan|Hosea|Hos|Joel|Amos|Obadiah|Jonah|Micah|Mic|Nahum|Nah|Habakkuk|Hab|Zephaniah|Zeph|Haggai|Hag|Zechariah|Zech|Malachi|Mal|Matthew|Matt|Mt|Mark|Mrk|Mk|Luke|Luk|Lk|[123] ?John|[123] ?Jn|John|Jhn|Joh|Jn|Acts|Act|Romans|Rom|[12] ?Cor(?:inthians)?|Galatians|Gal|Ephesians|Eph|Philippians|Phil|Colossians|Col|[12] ?Thess(?:alonians)?|[12] ?Tim(?:othy)?|Titus|Philemon|Hebrews|Heb|James|Jas|[12] ?Pet(?:er)?|Jude|Revelation|Rev';
var REF = new RegExp('\\b(' + BOOKS + ')\\.?\\s+(\\d{1,3})(?::(\\d{1,3})(?:\\s*[-–—]\\s*(?:(\\d{1,3}):)?(\\d{1,3}))?)?((?:\\s*[,;]\\s*\\d{1,3}(?::\\d{1,3})?(?:\\s*[-–—]\\s*\\d{1,3})?)*)', 'g');
var D = null, index = null, shared = null, loading = null, N = 5;

function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function tokens(s) { var out = [], re = /[A-Za-z]+/g, m; while ((m = re.exec(s))) out.push({ w: m[0].toLowerCase(), a: m.index, b: m.index + m[0].length }); return out; }
function gram(ws, i) { return ws.slice(i, i + N).join(' '); }

function init(doc) {
  D = {}; index = new Map(); shared = new Set(doc.shared || []);
  Object.keys(doc.books).forEach(function (book) {
    D[book] = {};
    var keys = Object.keys(doc.books[book]);
    keys.forEach(function (k, at) {
      var e = doc.books[book][k], ws = e[0].split(' '), r = e[1] || [0, ws.length], red = ws.map(function () { return false; });
      for (var i = 0; i < r.length; i += 2) {
        for (var j = r[i]; j < r[i + 1]; j++) red[j] = true;
        var seg = { ws: ws.slice(r[i], r[i + 1]), book: book, keys: keys, at: at };
        for (j = 0; j + N <= seg.ws.length; j++) {
          var g = gram(seg.ws, j), l = index.get(g);
          if (!l) index.set(g, l = []);
          if (l.length < 6) l.push([seg, j]);
        }
      }
      D[book][k] = { ws: ws, red: red };
    });
  });
}
function load() {
  if (!loading) loading = fetch(DATA).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { init(d); start(); return true; }).catch(function () { loading = null; return false; });
  return loading;
}
function bookName(b) { var k = b.toLowerCase().replace(/^(\d)\s*/, '$1 '); return ALIAS[k] || b.replace(/^(\d)\s*/, '$1 '); }

// Parses references. Returns {any, verses:[...]} where verses are the red-letter verses cited.
function refs(s) {
  var out = { any: false, verses: [] }, m;
  REF.lastIndex = 0;
  while ((m = REF.exec(s))) {
    if (!m[3]) { if (m[1].length > 3) out.chapter = true; continue; }
    out.any = true;
    var book = D[bookName(m[1])];
    if (!book) continue;
    var c = +m[2], a = +m[3], c2 = m[4] ? +m[4] : c, z = m[5] ? +m[5] : a;
    var take = function (c, a, c2, z) {
      for (var ch = c; ch <= Math.min(c2, c + 3); ch++) for (var v = ch === c ? a : 1; v <= (ch === c2 ? Math.min(z, 180) : 180); v++) if (book[ch + ':' + v]) out.verses.push(book[ch + ':' + v]);
    };
    take(c, a, c2, z);
    (m[6] || '').split(/[,;]/).forEach(function (p) {
      var q = /(\d+)(?::(\d+))?(?:\s*[-–—]\s*(\d+))?/.exec(p); if (!q) return;
      if (q[2]) { c = +q[1]; a = +q[2]; } else a = +q[1];
      take(c, a, c, q[3] ? +q[3] : a);
    });
  }
  return out;
}
function join(list) { var ws = [], red = []; list.forEach(function (v) { ws = ws.concat(v.ws); red = red.concat(v.red); }); return { ws: ws, red: red }; }

// Marks tokens that follow a cited passage, in order.
function align(ws, src, min, flags) {
  var i = 0, from = 0;
  while (i < ws.length) {
    var best = 0, at = -1;
    for (var j = 0; j < src.ws.length; j++) {
      if (src.ws[j] !== ws[i]) continue;
      var n = 1; while (i + n < ws.length && j + n < src.ws.length && ws[i + n] === src.ws[j + n]) n++;
      if (n > best || (n === best && at < from && j >= from)) { best = n; at = j; }
    }
    if (best >= min) {
      for (var k = 0; k < best; k++) if (src.red[at + k]) flags[i + k] = true;
      from = at + best; i += best;
    } else i++;
  }
  return flags;
}
function scan(ws, flags, s, tk, loose) {
  var near = [];
  for (var i = 0; i + N <= ws.length; i++) {
    var g = gram(ws, i), l = index.get(g);
    if (!l || shared.has(g)) continue;
    var top = null;
    l.forEach(function (h) {
      var s = h[0].ws, a = i, b = h[1];
      while (a > 0 && b > 0 && ws[a - 1] === s[b - 1]) { a--; b--; }
      var e = i + N, f = h[1] + N;
      while (e < ws.length && f < s.length && ws[e] === s[f]) { e++; f++; }
      if (!top || e - a > top[1] - top[0]) top = [a, e, b === 0 && f === s.length, h[0]];
    });
    var whole = top[0] === 0 && top[1] === ws.length;
    if ((top[1] - top[0] >= 6 || top[2]) && (loose || whole || quoted(s, tk[top[0]].a))) {
      for (var k = top[0]; k < top[1]; k++) flags[k] = true;
      var g0 = top[3];
      g0.keys.slice(Math.max(0, g0.at - 8), g0.at + 9).forEach(function (key) { near.push(D[g0.book][key]); });
      i = top[1] - 1;
    }
  }
  // Pick up shorter pieces of the same passage around an ellipsis.
  if (near.length) {
    var more = align(ws, join(near), 3, []);
    more.forEach(function (x, i) { if (x && (loose || quoted(s, tk[i].a))) flags[i] = true; });
  }
  return flags;
}
function quoted(s, at) {
  var b = s.slice(0, at);
  return b.lastIndexOf('“') > b.lastIndexOf('”') || (b.split('"').length - 1) % 2 === 1 || (b.lastIndexOf('‘') > b.lastIndexOf('’ '));
}
// Character ranges of the words of Christ in a string.
function ranges(s, tk, flags) {
  var out = [], st = -1;
  for (var i = 0; i <= tk.length; i++) {
    if (i < tk.length && flags[i]) { if (st < 0) st = i; continue; }
    if (st < 0) continue;
    var a = tk[st].a, b = tk[i - 1].b, tail = /^[.,;:!?]+/.exec(s.slice(b));
    if (tail) b += tail[0].length;
    if (i === tk.length && st === 0 && /^\s*$/.test(s.slice(0, a))) a = 0;
    out.push([a, b]); st = -1;
  }
  return out;
}
function find(s, context, loose) {
  if (!D || !s) return [];
  var tk = tokens(s); if (tk.length < 3) return [];
  var ws = tk.map(function (t) { return t.w; }), flags = [];
  var r = refs(s), own = r.any;
  if (!r.any && context) r = refs(context);
  if (r.verses.length) {
    align(ws, join(r.verses), 4, flags);
    if (!flags.some(Boolean)) scan(ws, flags, s, tk, loose);
  } else if (!r.any || (own && !loose && s.length > 300)) scan(ws, flags, s, tk, loose);
  return ranges(s, tk, flags);
}
function wrap(s, rs, e) {
  e = e || esc; var h = '', p = 0;
  rs.forEach(function (r) { h += e(s.slice(p, r[0])) + '<span class="' + CLS + '">' + e(s.slice(r[0], r[1])) + '</span>'; p = r[1]; });
  return h + e(s.slice(p));
}
// HTML for a passage with a known reference. Falls back to plain text until the data is in.
function html(s, ref, e) {
  e = e || esc; s = String(s == null ? '' : s);
  if (!D) return e(s);
  var r = refs(String(ref || '')), rs = [];
  if (!r.any) return e(s);
  if (r.verses.length) {
    var tk = tokens(s), ws = tk.map(function (t) { return t.w; }), src = join(r.verses);
    rs = ranges(s, tk, align(ws, src, ws.length < 3 ? 1 : 2, []));
  }
  return '<span class="' + DONE + '">' + wrap(s, rs, e) + '</span>';
}
function verse(s, book, c, v, e) {
  e = e || esc;
  if (!D) return e(s);
  var x = D[book] && D[book][c + ':' + v];
  if (!x) return '<span class="' + DONE + '">' + e(s) + '</span>';
  var tk = tokens(s);
  var flags = tk.length === x.ws.length ? x.red : align(tk.map(function (t) { return t.w; }), x, 2, []);
  return '<span class="' + DONE + '">' + wrap(s, ranges(s, tk, flags), e) + '</span>';
}

var SKIP = 'script,style,noscript,textarea,input,select,option,svg,nav,h1,h2,h3,h4,h5,h6,button,summary,figcaption,title,#top,#nav,.leaflet-container,.scripture,.eyebrow,.crumb,.feature,.home-hero,.gsv-ref,.gsv-sub,.gsv-jesus,.gsv-prayer,.gsv-chip,.gsv-scene,.' + CLS + ',.' + DONE;
var seen = typeof WeakSet === 'function' ? new WeakSet() : null;
function context(el) {
  // A reference beside the quotation, such as the line above or below it.
  var box = el.closest('p,blockquote,li,td,dd,.gbs-verse,.gsv-verse') || el, t = '';
  if (box !== el) t += ' ' + box.textContent;
  [box.previousElementSibling, box.nextElementSibling].forEach(function (n) { if (n && n.textContent.length < 160) t += ' ' + n.textContent; });
  return t;
}
function mark(node) {
  if (seen.has(node)) return;
  seen.add(node);
  var s = node.nodeValue, el = node.parentElement;
  if (!el || s.length < 12 || el.closest(SKIP)) return;
  if (!/[a-z]{2,} [a-z]+ [a-z]/i.test(s)) return;
  var rs = find(s, context(el), !!el.closest('blockquote,q,td,.verse,.scripture-text,[class*="quote"],[class*="verse"]'));
  if (!rs.length) return;
  var f = document.createDocumentFragment(), p = 0;
  var add = function (t) { if (!t) return; var n = document.createTextNode(t); seen.add(n); f.appendChild(n); };
  rs.forEach(function (r) {
    add(s.slice(p, r[0]));
    var sp = document.createElement('span'); sp.className = CLS; sp.textContent = s.slice(r[0], r[1]); seen.add(sp.firstChild); f.appendChild(sp); p = r[1];
  });
  add(s.slice(p));
  el.replaceChild(f, node);
}
function walk(root) {
  if (root.nodeType === 3) return mark(root);
  if (root.nodeType !== 1 || root.closest(SKIP)) return;
  var w = document.createTreeWalker(root, 4), list = [], n;
  while ((n = w.nextNode())) list.push(n);
  list.forEach(mark);
}
var started = false;
function start() {
  if (started || !document.body || typeof MutationObserver !== 'function') return;
  started = true;
  walk(document.body);
  new MutationObserver(function (ms) {
    ms.forEach(function (m) { if (m.type === 'characterData') { seen.delete(m.target); mark(m.target); } else m.addedNodes.forEach(function (n) { if (n.isConnected) walk(n); }); });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
window.GsWordsOfChrist = { load: load, init: init, find: find, html: html, verse: verse, color: color, defaults: DEFAULTS };
if (document.body && typeof fetch === 'function') load();
})();
