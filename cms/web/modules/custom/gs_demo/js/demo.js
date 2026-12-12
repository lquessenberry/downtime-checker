/**
 * Guided demo player (/demo/{slug}). Replays cached data as a sweep: items
 * are revealed west to east, each flipping to its status, downed ones pulse.
 * Never triggers a scan: data comes from /demo-data/{source} (the CMS reads
 * the poller cache at most every 5 minutes) or the recorded snapshot.
 *
 * Reduced motion: no sweep, no pulse, no auto-play; each step shows its end
 * state. ?gs-demo=static forces that. window.GsDemo.state() for QA.
 */
(function () {
  'use strict';
  var root = document.querySelector('[data-gs-demo]');
  if (!root) { return; }
  var cfg = {};
  try { cfg = JSON.parse(root.getAttribute('data-gs-demo-config') || '{}'); } catch (e) { return; }
  var reduce = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]gs-demo=static\b/.test(location.search);
  var NS = 'http://www.w3.org/2000/svg';
  function q(s) { return root.querySelector(s); }
  var svg = q('[data-gs-demo-svg]'), marksG = q('[data-gs-demo-marks]'), pulsesG = q('[data-gs-demo-pulses]'), sweep = q('[data-gs-demo-sweep]');
  var caption = q('[data-gs-demo-caption]'), badge = q('[data-gs-demo-badge]'), bar = q('[data-gs-demo-bar]'), prog = q('[data-gs-demo-progress]');
  var nowEl = q('[data-gs-demo-now]'), ticker = q('[data-gs-demo-ticker]'), statusEl = q('[data-gs-demo-status]');
  var playBtn = q('[data-gs-demo-act="play"]');
  var map = q('.gs-demo__map');
  var chain = cfg.kind === 'chain';
  var parts = chain ? (cfg.chain || []) : [cfg];
  var seq = [];
  parts.forEach(function (p, pi) {
    if (chain) { seq.push({ pi: pi, lead: true }); }
    (p.steps || []).forEach(function (s, si) { seq.push({ pi: pi, si: si, s: s }); });
  });
  var cache = {};
  var st = { idx: -1, playing: false, phase: 'poster', source: '', recorded: null, live: null, shown: 0, part: -1 };
  var timers = [], raf = 0, vbAnim = 0;

  function clearTimers() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }
  function px(lon) { return (lon + 180) / 360 * 1000; }
  function py(lat) { return (90 - lat) / 180 * 500; }
  function status(t) { if (statusEl) { statusEl.textContent = t; } }

  function load(p) {
    if (!p.source) { return Promise.resolve(null); }
    if (cache[p.source]) { return cache[p.source]; }
    cache[p.source] = fetch(p.dataUrl, { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.json(); })
      .catch(function () {
        return fetch(p.snapshotUrl).then(function (r) { return r.json(); }).then(function (d) { d.recorded = true; d.live = false; return d; });
      })
      .catch(function () { return null; });
    return cache[p.source];
  }

  // Camera: animate the SVG view box. Zoom 1 is the whole world.
  function box(cam) {
    if (!cam) { return [0, 40, 1000, 400]; }
    var w = 1000 / cam[2], h = 400 / cam[2];
    var x = Math.max(0, Math.min(1000 - w, px(cam[0]) - w / 2));
    var y = Math.max(0, Math.min(500 - h, py(cam[1]) - h / 2));
    return [x, y, w, h];
  }
  function setBox(b) {
    svg.setAttribute('viewBox', b.map(function (v) { return v.toFixed(2); }).join(' '));
    svg.style.setProperty('--z', (1000 / b[2]).toFixed(3));
  }
  function fly(cam, ms) {
    if (!svg) { return; }
    cancelAnimationFrame(vbAnim);
    var to = box(cam);
    var from = svg.getAttribute('viewBox').split(/\s+/).map(Number);
    if (reduce || !ms) { setBox(to); return; }
    var t0 = performance.now();
    (function tick(t) {
      var k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      setBox(from.map(function (v, i) { return v + (to[i] - v) * e; }));
      if (k < 1) { vbAnim = requestAnimationFrame(tick); }
    })(t0);
  }

  function matches(it, f) {
    for (var k in f) {
      if (!Object.prototype.hasOwnProperty.call(f, k)) { continue; }
      var v = k === 'kind' ? it[2] : (k === 'group' ? it[1] : it[3]);
      if (f[k].indexOf(v) < 0) { return false; }
    }
    return true;
  }

  function tokens(text, c) {
    return String(text || '').replace(/\{(count|up|degraded|down)\}/g, function (_, k) {
      return fmt(k === 'count' ? c[0] + c[1] + c[2] : c[{ up: 0, degraded: 1, down: 2 }[k]]);
    });
  }

  function setCounts(c) {
    root.querySelectorAll('[data-gs-demo-count]').forEach(function (el) { el.textContent = fmt(c[+el.getAttribute('data-gs-demo-count')]); });
  }
  function setProgress(p) {
    if (bar) { bar.style.width = (p * 100).toFixed(1) + '%'; }
    if (prog) { prog.setAttribute('aria-valuenow', String(Math.round(p * 100))); }
  }
  function tick(text, s) {
    if (!ticker) { return; }
    var li = document.createElement('li');
    li.className = 's' + s;
    li.textContent = text;
    ticker.insertBefore(li, ticker.firstChild);
    while (ticker.children.length > 7) { ticker.removeChild(ticker.lastChild); }
  }

  function setBadge(d) {
    if (!badge || !d) { return; }
    st.recorded = !!d.recorded; st.live = !!d.live;
    root.setAttribute('data-gs-demo-data', d.history ? 'history' : (d.recorded ? 'recorded' : (d.live ? 'cache' : 'stale')));
    if (d.history) { badge.textContent = 'Documented history, cited below'; return; }
    if (d.recorded) { badge.textContent = 'Recorded snapshot' + (d.recordedAt ? ' from ' + new Date(d.recordedAt).toUTCString().slice(5, 22) + ' UTC' : ''); return; }
    var age = d.updated ? Math.max(0, Math.round((Date.now() - Date.parse(d.updated)) / 60000)) : null;
    badge.textContent = 'Cached poller data' + (age !== null && isFinite(age) ? ', ' + (age < 1 ? 'under a minute' : age + ' min') + ' old' : '') + (d.live ? '' : ' (last good copy)');
  }

  function mark(it, pulse) {
    var c = document.createElementNS(NS, 'circle');
    c.setAttribute('class', 'gs-demo__mk s' + it[3]);
    c.setAttribute('cx', px(it[5]).toFixed(1));
    c.setAttribute('cy', py(it[4]).toFixed(1));
    var t = document.createElementNS(NS, 'title');
    t.textContent = it[0] + ' · ' + it[6];
    c.appendChild(t);
    marksG.appendChild(c);
    if (pulse && !reduce && pulsesG.childNodes.length < 60) {
      var p = document.createElementNS(NS, 'circle');
      p.setAttribute('class', 'gs-demo__pulse');
      p.setAttribute('cx', c.getAttribute('cx'));
      p.setAttribute('cy', c.getAttribute('cy'));
      p.style.animationDelay = (Math.random() * 1.2).toFixed(2) + 's';
      pulsesG.appendChild(p);
    }
  }

  function rings(list, upto) {
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'gs-demo__rings');
    g.setAttribute('transform', 'translate(' + px(list[0][5]).toFixed(2) + ' ' + py(list[0][4]).toFixed(2) + ')');
    for (var i = 0; i < upto; i++) {
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('class', 'gs-demo__ring');
      c.setAttribute('r', ((i + 1) * 1.4).toFixed(2));
      g.appendChild(c);
    }
    marksG.appendChild(g);
  }

  function highlight(i) {
    var e = seq[i];
    var n = chain ? e.pi : e.si;
    root.querySelectorAll('[data-gs-demo-go]').forEach(function (b, j) {
      if (j === n) { b.setAttribute('aria-current', 'step'); } else { b.removeAttribute('aria-current'); }
    });
  }

  function summary(p, d) {
    if (!d) { return; }
    var s = d.summary || {}, lg = d.legend || ['Up', 'Slow or partial', 'Down'];
    var tot = q('[data-gs-demo-totals]');
    if (tot) {
      tot.textContent = d.history ? (s.total + ' ' + (d.unit || 'documented damage zones') + '.') :
        fmt(s.total) + ' items: ' + fmt(s.up) + ' ' + lg[0].toLowerCase() + ', ' + fmt(s.degraded) + ' ' + lg[1].toLowerCase() + ', ' + fmt(s.down) + ' ' + lg[2].toLowerCase() + '.' +
        (d.updated ? ' Data from ' + new Date(d.updated).toUTCString().slice(5, 22) + ' UTC.' : '');
    }
    var notes = q('[data-gs-demo-notes]');
    if (notes) {
      notes.textContent = '';
      (s.notes || []).concat(d.legendNotes ? d.legendNotes.map(function (n, i) { return n ? lg[i] + ': ' + n : ''; }) : []).forEach(function (n) {
        if (!n) { return; }
        var li = document.createElement('li'); li.textContent = n; notes.appendChild(li);
      });
    }
    var groups = q('[data-gs-demo-groups]');
    if (groups) {
      groups.textContent = '';
      var per = (d.groups || []).map(function (g) { return { g: g, c: [0, 0, 0] }; });
      (d.items || []).forEach(function (it) { if (per[it[1]]) { per[it[1]].c[it[3]]++; } });
      per.filter(function (r) { return r.c[0] + r.c[1] + r.c[2] > 0; })
        .sort(function (a, b) { return b.c[2] - a.c[2] || b.c[1] - a.c[1]; })
        .forEach(function (r) {
          var li = document.createElement('li');
          li.textContent = r.g + ': ' + (d.history ? r.c[2] + ' ' + (d.unit ? d.unit.replace(/^documented /, '') : 'zones') : fmt(r.c[2]) + ' ' + lg[2].toLowerCase() + ', ' + fmt(r.c[1]) + ' ' + lg[1].toLowerCase() + ', ' + fmt(r.c[0]) + ' ' + lg[0].toLowerCase());
          groups.appendChild(li);
        });
    }
    var tl = q('[data-gs-demo-timeline]');
    if (tl) {
      tl.textContent = '';
      (d.timeline || []).slice(-10).forEach(function (e) {
        var li = document.createElement('li');
        if (e.t) {
          var tm = document.createElement('time'); tm.dateTime = e.t;
          tm.textContent = new Date(e.t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
          li.appendChild(tm); li.appendChild(document.createTextNode(' '));
        }
        li.appendChild(document.createTextNode(e.label));
        tl.appendChild(li);
      });
    }
    var src = q('[data-gs-demo-sources]');
    if (src && d.sources && d.sources.length) {
      src.textContent = '';
      d.sources.forEach(function (x) {
        var li = document.createElement('li'), a;
        if (x.url && /^https:\/\//.test(x.url)) { a = document.createElement('a'); a.href = x.url; a.rel = 'noopener'; a.textContent = x.name; li.appendChild(a); }
        else { li.appendChild(document.createTextNode(x.name)); }
        if (x.credit) { var sp = document.createElement('span'); sp.textContent = x.credit; li.appendChild(sp); }
        src.appendChild(li);
      });
    }
  }

  function showPoster(stp) {
    var pic = q('[data-gs-demo-poster]');
    if (!stp.poster || !map) { return; }
    var next = document.createElement('picture');
    next.className = 'gs-demo__poster';
    next.setAttribute('data-gs-demo-poster', '');
    if (stp.poster.lqip) { next.style.backgroundImage = "url('" + stp.poster.lqip + "')"; }
    if (stp.poster.avif) { var so = document.createElement('source'); so.type = 'image/avif'; so.srcset = stp.poster.avif; next.appendChild(so); }
    var img = document.createElement('img'); img.alt = ''; img.width = 1600; img.height = 900; img.src = stp.poster.webp; next.appendChild(img);
    map.insertBefore(next, map.firstChild ? map.firstChild.nextSibling : null);
    requestAnimationFrame(function () {
      next.classList.add('is-on');
      if (pic) { pic.removeAttribute('data-gs-demo-poster'); pic.classList.remove('is-on'); later(function () { if (pic.parentNode) { pic.parentNode.removeChild(pic); } }, 900); }
    });
  }

  function advance(ms) {
    if (!st.playing) { return; }
    later(function () {
      if (st.idx + 1 < seq.length) { go(st.idx + 1); }
      else { finish(); }
    }, reduce ? 0 : ms);
  }

  function finish() {
    st.playing = false; st.phase = 'done';
    root.setAttribute('data-gs-demo-state', 'done');
    if (playBtn) { playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = 'Replay'; }
    status('Demo finished. The summary is below.');
  }

  function go(i) {
    clearTimers();
    st.idx = i; st.phase = 'step';
    root.setAttribute('data-gs-demo-state', 'playing');
    var e = seq[i], p = parts[e.pi];
    highlight(i);
    if (e.lead) {
      st.part = e.pi;
      if (caption) { caption.textContent = (p.label || p.title) + (p.lead ? ': ' + p.lead : ''); }
      if (marksG) { marksG.textContent = ''; pulsesG.textContent = ''; }
      if (ticker) { ticker.textContent = ''; }
      if (nowEl) { nowEl.textContent = 'Part ' + (e.pi + 1) + ' of ' + parts.length + ': ' + (p.label || p.title); }
      if (p.kind === 'scan') { load(p); }
      advance(2600);
      return;
    }
    var s = e.s;
    if (p.kind === 'tour') {
      if (!svg) { showPoster(s); }
      else { status('This part is a tour; open it on its own page.'); }
      if (caption) { caption.textContent = s.label + (s.caption ? ': ' + s.caption : '') + (s.credit ? ' (' + s.credit + ')' : ''); }
      advance(4200);
      return;
    }
    st.source = p.source;
    status('Loading cached data…');
    load(p).then(function (d) {
      if (st.idx !== i) { return; }
      if (!d) { status('The demo data could not be loaded. The map shows the last poster.'); return; }
      status('');
      setBadge(d);
      if (st.part !== e.pi || !root.getAttribute('data-gs-demo-summarised-' + e.pi)) { summary(p, d); root.setAttribute('data-gs-demo-summarised-' + e.pi, '1'); }
      st.part = e.pi;
      sweepStep(p, s, d, i);
    });
  }

  function sweepStep(p, s, d, i) {
    var items = (d.items || []).filter(function (it) { return matches(it, s.filter || {}); });
    var c = [0, 0, 0];
    marksG.textContent = ''; pulsesG.textContent = '';
    if (ticker) { ticker.textContent = ''; }
    fly(s.camera, 900);
    if (nowEl) { nowEl.textContent = (chain ? (p.label || p.title) + ' · ' : '') + s.label; }
    if (caption) { caption.textContent = s.label + '…'; }
    var done = function () {
      setCounts(c); setProgress(1);
      if (caption) { caption.textContent = tokens(s.caption || s.label, c); }
      if (sweep) { sweep.classList.remove('is-on'); }
      st.shown = items.length;
      advance(d.history ? 3200 : 2600);
    };
    if (d.history) {
      var byPt = {};
      items.forEach(function (it) { (byPt[it[4] + ',' + it[5]] = byPt[it[4] + ',' + it[5]] || []).push(it); });
      var lists = Object.keys(byPt).map(function (k) { return byPt[k]; });
      var n = 0, total = items.length;
      var step = function () {
        marksG.textContent = '';
        n++;
        lists.forEach(function (l) { rings(l, Math.min(n, l.length)); });
        var it = items[n - 1];
        if (it) { c[2]++; tick(it[0] + ' · ' + it[6], 2); }
        setCounts(c); setProgress(n / Math.max(1, total));
        if (n < total && !reduce) { later(step, 1100); } else { if (reduce) { while (n < total) { n++; } marksG.textContent = ''; lists.forEach(function (l) { rings(l, l.length); }); items.forEach(function () { c[2]++; }); c[2] = total; } done(); }
      };
      later(step, reduce ? 0 : 700);
      return;
    }
    items.sort(function (a, b) { return a[5] - b[5]; });
    var vb = box(s.camera), x0 = vb[0], x1 = vb[0] + vb[2];
    if (reduce) {
      items.forEach(function (it) { c[it[3]]++; mark(it, false); });
      done();
      return;
    }
    var dur = Math.max(3200, Math.min(6500, 2600 + items.length * 3));
    var t0 = 0, k = 0, lastTick = 0;
    if (sweep) { sweep.classList.add('is-on'); }
    var frame = function (t) {
      if (!t0) { t0 = t; }
      var f = Math.min(1, (t - t0) / dur);
      var sx = x0 + (x1 - x0) * f;
      if (sweep) { sweep.setAttribute('x', (sx - 40 / (1000 / vb[2])).toFixed(1)); sweep.setAttribute('width', (40 / (1000 / vb[2])).toFixed(2)); }
      var limit = f >= 1 ? Infinity : sx;
      while (k < items.length && px(items[k][5]) <= limit) {
        var it = items[k++];
        c[it[3]]++;
        mark(it, it[3] === 2);
        if (t - lastTick > 140 || it[3] === 2 && t - lastTick > 60) { lastTick = t; tick((d.legend ? d.legend[it[3]] : '') + ' · ' + it[0] + ' · ' + it[6], it[3]); }
      }
      setCounts(c); setProgress(f);
      if (f < 1) { raf = requestAnimationFrame(frame); } else { done(); }
    };
    raf = requestAnimationFrame(frame);
  }

  function play() {
    if (!seq.length) { return; }
    st.playing = true;
    if (playBtn) { playBtn.setAttribute('aria-pressed', 'true'); playBtn.textContent = 'Pause'; }
    go(st.phase === 'done' || st.idx < 0 ? 0 : st.idx);
  }
  function pause() {
    st.playing = false; clearTimers();
    if (playBtn) { playBtn.setAttribute('aria-pressed', 'false'); playBtn.textContent = 'Play'; }
    root.setAttribute('data-gs-demo-state', 'paused');
  }

  root.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-gs-demo-act],[data-gs-demo-go]');
    if (!b) { return; }
    if (b.hasAttribute('data-gs-demo-go')) {
      var n = +b.getAttribute('data-gs-demo-go');
      var idx = seq.findIndex(function (e) { return chain ? e.pi === n : e.si === n; });
      if (idx >= 0) { st.playing = false; if (playBtn) { playBtn.textContent = 'Play'; playBtn.setAttribute('aria-pressed', 'false'); } go(idx); }
      return;
    }
    var act = b.getAttribute('data-gs-demo-act');
    if (act === 'play') { if (st.playing) { pause(); } else { play(); } }
    else if (act === 'next') { var wasPlaying = st.playing; st.playing = false; clearTimers(); if (st.idx + 1 < seq.length) { go(st.idx + 1); } else { finish(); } st.playing = wasPlaying; }
    else if (act === 'summary') {
      pause();
      var sumEl = q('[data-gs-demo-summary]');
      if (sumEl) { sumEl.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
    }
  });

  window.GsDemo = { state: function () { return { idx: st.idx, steps: seq.length, playing: st.playing, phase: st.phase, source: st.source, recorded: st.recorded, live: st.live, shown: st.shown, reduced: reduce }; }, go: go, play: play, pause: pause };

  if (svg) { svg.style.setProperty('--z', (1000 / Number(svg.getAttribute('viewBox').split(/\s+/)[2] || 1000)).toFixed(3)); }
  // Prime the data (one cached request) and fill the summary even without play.
  if (parts[0] && parts[0].kind === 'scan') {
    load(parts[0]).then(function (d) { if (d && st.idx < 0) { setBadge(d); summary(parts[0], d); } });
  }
  if (reduce) {
    root.setAttribute('data-gs-demo-reduced', '1');
    if (seq.length) { go(chain ? 1 % seq.length : 0); }
    return;
  }
  var start = function () { if (st.idx < 0) { play(); } };
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); setTimeout(start, 500); } });
    io.observe(root.querySelector('.gs-demo__stage') || root);
  } else { setTimeout(start, 500); }
})();
