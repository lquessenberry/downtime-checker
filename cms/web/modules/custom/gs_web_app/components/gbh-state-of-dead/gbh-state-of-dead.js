/* State of the Dead? Single Directory Component for globalbiblehistory.app.
 * Completely independent category: cards, timeline, 2D map, KJV step-through,
 * red-letter words of Christ, and Presentation Mode integration. */
(function () {
'use strict';

var CAT_ID = 'state-of-the-dead';
var URL_ = '/app/state-of-the-dead.json';
var cfg = (window.drupalSettings && window.drupalSettings.gsStateOfDead) || null;
var owned = {};
var cache = {};

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function localUrl(u) {
  return typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : '';
}

function applyChristColor() {
  var c = cfg && typeof cfg.wordsOfChristColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(cfg.wordsOfChristColor)
    ? cfg.wordsOfChristColor
    : '#f54040';
  if (!document.documentElement.style.getPropertyValue('--gbh-words-of-christ')) {
    document.documentElement.style.setProperty('--gbh-words-of-christ', c);
  }
}

function redLetters(text) {
  return esc(text).replace(/\{\{([\s\S]*?)\}\}/g, '<span class="gbh-woc sd-woc">$1</span>');
}

function fetchJson(u) {
  return fetch(u, { credentials: 'same-origin' }).then(function (r) {
    if (!r.ok) throw new Error('Could not load study (' + r.status + ')');
    return r.json();
  });
}

function L(key, fallback) {
  return (cfg && cfg.labels && cfg.labels[key]) || fallback || '';
}

function load() {
  applyChristColor();
  if (cfg) return Promise.resolve(cfg);
  return fetchJson(URL_).then(function (d) {
    cfg = d;
    applyChristColor();
    return d;
  }).catch(function () {
    cfg = { studies: [], category: { id: CAT_ID, label: 'State of the Dead?' }, labels: {} };
    return cfg;
  });
}

function addTo(cat) {
  applyChristColor();
  if (!cfg || !Array.isArray(cfg.studies) || !cfg.studies.length || !cat || !cat.layers || !Array.isArray(cat.categories)) {
    return cat;
  }
  var c = cat.categories.filter(function (x) { return x.id === CAT_ID; })[0];
  if (!c) {
    c = {
      id: CAT_ID,
      label: (cfg.category && cfg.category.label) || 'State of the Dead?',
        thumb: localUrl((cfg && cfg.category && cfg.category.thumb) || '/modules/custom/gs_web_app/seed/state_of_dead/img/sd-category-cover.webp'),
      layers: []
    };
    var at = cat.categories.findIndex(function (x) { return x.id === 'bible-prophecy'; });
    cat.categories.splice(at < 0 ? cat.categories.length : at + 1, 0, c);
  }
  if (!cat.panelImages) cat.panelImages = {};
  cfg.studies.forEach(function (s) {
    if (!s || !s.id) return;
    owned[s.id] = s;
    var pic = localUrl(s.picture);
    cat.layers[s.id] = {
      id: s.id,
      name: s.title,
      category: CAT_ID,
      sub: s.sub || '',
      desc: s.desc || '',
      group: s.group || '',
      color: '#e2b857',
      credit: '',
      kind: 'state-of-dead-study',
      webOnly: true,
      cmsStudy: true,
      thumb: pic
    };
    if (pic && !cat.panelImages[s.id]) {
      cat.panelImages[s.id] = [{ src: pic, title: s.title, caption: '' }];
    }
    if (c.layers.indexOf(s.id) < 0) c.layers.push(s.id);
  });
  return cat;
}

function owns(id) {
  return Object.prototype.hasOwnProperty.call(owned, id);
}

function getStudy(id) {
  if (!cache[id]) {
    var base = localUrl(cfg && cfg.url) || URL_;
    cache[id] = fetchJson(base + '?id=' + encodeURIComponent(id)).catch(function (e) {
      delete cache[id];
      throw e;
    });
  }
  return cache[id];
}

function salvationHref() {
  var R = window.BibleReader;
  if (R && R.catalog && R.catalog.layers && R.catalog.layers['what-must-i-do-to-be-saved']) {
    return '#layer=what-must-i-do-to-be-saved';
  }
  return '#cat=bible-study-tools';
}

function buildModel(d) {
  applyChristColor();
  var pic = localUrl(d.picture);
  var passages = Array.isArray(d.passages) ? d.passages : [];
  var timeline = Array.isArray(d.timeline) ? d.timeline : [];
  var places = Array.isArray(d.places) ? d.places : [];
  var siblings = (cfg && Array.isArray(cfg.studies)) ? cfg.studies : [];

  var pins = [];
  var entries = [];

  places.forEach(function (p, i) {
    if (typeof p.lat === 'number' && typeof p.lon === 'number') {
      pins.push({
        lat: p.lat,
        lon: p.lon,
        title: p.name,
        subtitle: d.title,
        desc: p.note || '',
        color: '#e2b857',
        entry: i,
        image: pic ? { src: pic, title: d.title, caption: '' } : null
      });
    }
  });

  entries.push({
    title: d.title,
    subtitle: d.sub || 'State of the Dead?',
    desc: d.intro || d.desc || '',
    date: 'Overview',
    text: d.meaning || '',
    images: pic ? [{ src: pic, title: d.title, caption: '' }] : []
  });

  passages.forEach(function (p, idx) {
    entries.push({
      title: p.ref,
      subtitle: 'KJV Step ' + (idx + 1) + ' of ' + passages.length,
      date: 'Scripture ' + (idx + 1),
      scripture: p.ref,
      desc: redLetters(p.text),
      text: p.note || '',
      images: pic ? [{ src: pic, title: p.ref, caption: '' }] : []
    });
  });

  timeline.forEach(function (t) {
    entries.push({
      title: t.title,
      subtitle: t.place || '',
      date: t.date || '',
      desc: t.summary || '',
      lat: typeof t.lat === 'number' ? t.lat : undefined,
      lon: typeof t.lon === 'number' ? t.lon : undefined,
      images: pic ? [{ src: pic, title: t.title, caption: '' }] : []
    });
  });

  if (d.commonly_taught || d.scripture_answer) {
    entries.push({
      title: L('commonly_taught', 'What Is Commonly Taught — Answered from Scripture'),
      subtitle: 'Scripture Answer',
      date: 'Summary',
      desc: (d.commonly_taught ? 'Commonly taught: ' + d.commonly_taught + ' ' : '') + (d.scripture_answer ? 'Scripture answers: ' + d.scripture_answer : ''),
      images: pic ? [{ src: pic, title: d.title, caption: '' }] : []
    });
  }

  var stepHtml = passages.length ? (
    '<section class="sd-card-panel" data-sd-stepper>' +
      '<div class="sd-step-head">' +
        '<div><div class="sd-kicker">KING JAMES VERSION · RED LETTERS</div><h2>' + esc(L('step_through', 'KJV Verse Step-Through')) + '</h2></div>' +
        '<div class="sd-step-controls">' +
          '<button type="button" class="sd-btn" data-sd-prev aria-label="Previous verse">← Prev</button>' +
          '<button type="button" class="sd-btn sd-btn-primary" data-sd-play aria-label="Play verse step-through">▶ Play</button>' +
          '<button type="button" class="sd-btn" data-sd-next aria-label="Next verse">Next →</button>' +
          '<span class="sd-step-counter" data-sd-counter>1 / ' + passages.length + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="sd-step-stage" data-sd-stage aria-live="polite">' +
        '<div class="sd-verse-ref">' + esc(passages[0].ref) + '</div>' +
        '<blockquote class="sd-verse-quote">' + redLetters(passages[0].text) + '</blockquote>' +
        (passages[0].note ? '<p class="sd-verse-note">' + esc(passages[0].note) + '</p>' : '') +
      '</div>' +
      '<div class="sd-step-dots">' +
        passages.map(function (p, i) {
          return '<button type="button" class="sd-dot' + (i === 0 ? ' active' : '') + '" data-sd-goto="' + i + '">' + esc(p.ref) + '</button>';
        }).join('') +
      '</div>' +
    '</section>'
  ) : '';

  var contrastHtml = (d.commonly_taught || d.scripture_answer) ? (
    '<section class="sd-card-panel">' +
      '<div class="sd-kicker">TESTING EVERY TEACHING BY SCRIPTURE</div>' +
      '<h2>' + esc(L('commonly_taught', 'What Is Commonly Taught — Answered from Scripture')) + '</h2>' +
      '<div class="sd-contrast-grid">' +
        '<div class="sd-contrast-box sd-scripture-box"><h3>' + esc(L('scripture_shows', 'What Scripture Teaches')) + '</h3><p>' + redLetters(d.scripture_answer || d.meaning || '') + '</p></div>' +
        '<div class="sd-contrast-box"><h3>What Is Commonly Taught</h3><p>' + esc(d.commonly_taught || '') + '</p></div>' +
      '</div>' +
    '</section>'
  ) : '';

  var timelineHtml = timeline.length ? (
    '<section class="sd-card-panel">' +
      '<div class="sd-kicker">CHRONOLOGICAL ORDER</div>' +
      '<h2>' + esc(L('timeline_title', 'Historical Timeline')) + '</h2>' +
      '<ol class="sd-timeline">' +
        timeline.map(function (t) {
          return '<li class="sd-tl-item">' +
            '<div class="sd-tl-date">' + esc(t.date) + '</div>' +
            '<div class="sd-tl-body">' +
              '<div class="sd-tl-title">' + esc(t.title) + '</div>' +
              (t.place ? '<div class="sd-tl-place">' + esc(t.place) + '</div>' : '') +
              '<p>' + esc(t.summary) + '</p>' +
            '</div>' +
          '</li>';
        }).join('') +
      '</ol>' +
    '</section>'
  ) : '';

  var siblingsHtml = siblings.length > 1 ? (
    '<section class="sd-card-panel">' +
      '<div class="sd-kicker">STATE OF THE DEAD? CATEGORY</div>' +
      '<h2>All Studies in State of the Dead?</h2>' +
      '<div class="sd-siblings">' +
        siblings.map(function (s) {
          var sp = localUrl(s.picture);
          return '<a class="sd-sib-card' + (s.id === d.id ? ' active' : '') + '" href="#layer=' + encodeURIComponent(s.id) + '&cat=' + encodeURIComponent(CAT_ID) + '">' +
            (sp ? '<img src="' + esc(sp) + '" alt="' + esc(s.title) + '" loading="lazy">' : '') +
            '<strong>' + esc(s.title) + '</strong>' +
          '</a>';
        }).join('') +
      '</div>' +
    '</section>'
  ) : '';

  var salvationHtml =
    '<section class="sd-salvation">' +
      '<div class="sd-salvation-copy">' +
        '<div class="sd-kicker">' + esc(L('salvation_kicker', 'HOPE OF THE RESURRECTION')) + '</div>' +
        '<h2>' + esc(L('salvation_title', 'What must I do to be saved?')) + '</h2>' +
        '<p>' + esc(L('salvation_body', 'Eternal life is the free gift of God through Jesus Christ, realized in full at the resurrection morning.')) + '</p>' +
      '</div>' +
      '<a class="sd-salvation-link" href="' + esc(salvationHref()) + '">' + esc(L('salvation_cta', 'Open the Salvation Study →')) + '</a>' +
    '</section>';

  var customHtml =
    '<div class="sd-study">' +
      '<section class="sd-hero">' +
        (pic ? '<figure class="sd-hero-media"><img src="' + esc(pic) + '" alt="' + esc(d.title) + '"></figure>' : '') +
        '<div class="sd-hero-copy">' +
          '<div class="sd-kicker">' + esc(d.group || 'STATE OF THE DEAD?') + '</div>' +
          '<h2>' + esc(d.title) + '</h2>' +
          (d.sub ? '<div class="sd-subrefs">' + esc(d.sub) + '</div>' : '') +
          '<p>' + redLetters(d.intro || d.desc || '') + '</p>' +
          (d.meaning ? '<p>' + redLetters(d.meaning) + '</p>' : '') +
        '</div>' +
      '</section>' +
      stepHtml +
      contrastHtml +
      timelineHtml +
      salvationHtml +
      siblingsHtml +
      (d.sources ? '<section class="sd-card-panel"><h2>' + esc(L('sources_title', 'Historical & Scriptural Sources')) + '</h2><p class="sd-sources">' + esc(d.sources) + '</p></section>' : '') +
    '</div>';

  return {
    pins: pins,
    shapes: [],
    lines: [],
    entries: entries,
    custom: customHtml,
    mount: function () {
      var box = document.querySelector('[data-sd-stepper]');
      if (!box || !passages.length) return;
      var idx = 0;
      var timer = null;
      var stage = box.querySelector('[data-sd-stage]');
      var counter = box.querySelector('[data-sd-counter]');
      var playBtn = box.querySelector('[data-sd-play]');
      var dots = Array.prototype.slice.call(box.querySelectorAll('[data-sd-goto]'));

      function stop() {
        if (timer) {
          clearInterval(timer);
          timer = null;
        }
        if (playBtn) playBtn.textContent = '▶ Play';
      }

      function render(n) {
        idx = (n + passages.length) % passages.length;
        var p = passages[idx];
        if (stage) {
          stage.innerHTML =
            '<div class="sd-verse-ref">' + esc(p.ref) + '</div>' +
            '<blockquote class="sd-verse-quote">' + redLetters(p.text) + '</blockquote>' +
            (p.note ? '<p class="sd-verse-note">' + esc(p.note) + '</p>' : '');
        }
        if (counter) counter.textContent = (idx + 1) + ' / ' + passages.length;
        dots.forEach(function (dot, i) {
          dot.classList.toggle('active', i === idx);
        });
      }

      var prevBtn = box.querySelector('[data-sd-prev]');
      var nextBtn = box.querySelector('[data-sd-next]');
      if (prevBtn) prevBtn.addEventListener('click', function () { stop(); render(idx - 1); });
      if (nextBtn) nextBtn.addEventListener('click', function () { stop(); render(idx + 1); });
      if (playBtn) {
        playBtn.addEventListener('click', function () {
          if (timer) {
            stop();
          } else {
            playBtn.textContent = '⏸ Pause';
            timer = setInterval(function () { render(idx + 1); }, 6500);
          }
        });
      }
      dots.forEach(function (dot) {
        dot.addEventListener('click', function () {
          stop();
          render(Number(dot.getAttribute('data-sd-goto')) || 0);
        });
      });
    }
  };
}

function model(id) {
  return getStudy(id).then(buildModel);
}

function homeCardHtml() {
  var R = window.BibleReader;
  if (!R || !R.catalog || !cfg || !Array.isArray(cfg.studies) || !cfg.studies.length) return '';
  var catObj = (R.catalog.categories || []).find(function (x) { return x.id === CAT_ID; });
  var label = (catObj && catObj.label) || (cfg.category && cfg.category.label) || '';
  var pic = localUrl((catObj && catObj.thumb) || (cfg.category && cfg.category.thumb) || '/modules/custom/gs_web_app/seed/state_of_dead/img/sd-category-cover.webp');
  var preview = cfg.studies.slice(0, 3).map(function (s) { return s.title; }).join(' · ');
  var countLabel = cfg.studies.length + ' ' + L('studies_label', 'studies') + ' →';
  return '<a class="category-card pictured-card sd-home-card" href="#cat=' + CAT_ID + '">' +
    (pic ? R.img(pic, label, 'feature-img card-thumb') : '') +
    '<h3>' + esc(label) + '</h3>' +
    '<p>' + esc(preview) + '</p>' +
    '<span>' + esc(countLabel) + '</span></a>';
}

window.GsStateOfDead = {
  homeCardHtml: homeCardHtml,
  load: load,
  addTo: addTo,
  owns: owns,
  model: model,
  redLetters: redLetters
};
})();
