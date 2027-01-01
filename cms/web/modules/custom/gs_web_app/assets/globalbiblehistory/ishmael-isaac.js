/* Ishmael & Isaac full study page for globalbiblehistory.app Website View.
 * Opens as its own full page (#layer=bp-ishmael-isaac), never as a card popup.
 * Smaller in-page popups (photos / details) are draggable, resizable, and have
 * full screen, minimize (–), and close (×) controls, working in Presentation Mode. */
(function () {
  'use strict';

  var STUDY_ID = 'bp-ishmael-isaac';
  var DATA_URL = '/modules/custom/gs_web_app/assets/globalbiblehistory/data/ishmael-isaac.json';
  var IMG_BASE = '/modules/custom/gs_web_app/assets/globalbiblehistory/img/ishmael-isaac/';
  var dataCache = null;
  var maps = { migration: null, today: null };
  var playTimer = null;
  var playIndex = 0;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function redLetters(v) {
    return esc(v).replace(/\{\{([^}]+)\}\}/g, '<span class="ii-red words-of-christ">$1</span>');
  }

  function tagHtml(ev, disputed) {
    var cls = ev === 'Scripture' ? 'ii-tag-scripture'
      : ev === 'Documented' ? 'ii-tag-documented'
      : ev === 'Tradition only' ? 'ii-tag-tradition' : 'ii-tag-unknown';
    return '<span class="ii-tag ' + cls + '">' + esc(ev) + '</span>'
      + (disputed ? '<span class="ii-tag ii-tag-disputed">Disputed link</span>' : '');
  }

  function loadData() {
    if (!dataCache) {
      var v = document.body && document.body.dataset ? document.body.dataset.version : '';
      var url = DATA_URL + (v ? '?v=' + encodeURIComponent(v) : '');
      dataCache = fetch(url, { credentials: 'same-origin', cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('Could not load Ishmael & Isaac study (' + r.status + ')');
        return r.json();
      }).catch(function (e) {
        dataCache = null;
        throw e;
      });
    }
    return dataCache;
  }

  function addTo(cat) {
    if (!cat || !cat.layers || !Array.isArray(cat.categories)) return cat;
    var prop = cat.categories.filter(function (c) { return c.id === 'bible-prophecy'; })[0] || cat.categories[0];
    if (!prop) return cat;
    cat.layers[STUDY_ID] = {
      id: STUDY_ID,
      name: 'Ishmael & Isaac: Two Lines, Migration & God of the Bible vs. Allah',
      category: prop.id,
      sub: 'Genesis 16–25 · Galatians 4 · Arabia & Today',
      desc: 'Follow the biblical separation of Ishmael and Isaac, map the migration of Ishmael\'s twelve sons and where they are today, explore Isaac\'s tribal standards and documented heritage, and compare the God of the Bible (KJV) with Allah of the Quran.',
      color: '#e2b857',
      credit: 'KJV (1769), Pickthall (1930), Library of Congress Matson Collection (Public Domain)',
      kind: 'bible-prophecy',
      webOnly: false
    };
    cat.categories.forEach(function (c) {
      var idx = c.layers ? c.layers.indexOf(STUDY_ID) : -1;
      if (idx >= 0) c.layers.splice(idx, 1);
    });
    prop.layers.unshift(STUDY_ID);
    cat.panelImages = cat.panelImages || {};
    cat.panelImages[STUDY_ID] = [{
      src: IMG_BASE + 'arabian-desert-tents.webp',
      title: 'Ishmael & Isaac: Two Lines and Migration',
      ref: 'Genesis 17:19–21; 25:12–18',
      caption: 'Pastoral desert tents and camels in Jordan, 1934 (Library of Congress, Public Domain).'
    }];
    return cat;
  }

  function owns(id) {
    return id === STUDY_ID;
  }

  /* ---------- Draggable, resizable, fullscreen/minimize/close popup ---------- */
  function openPopup(opts) {
    var existing = document.getElementById('ii-popup-backdrop');
    if (existing) existing.remove();

    var backdrop = document.createElement('div');
    backdrop.id = 'ii-popup-backdrop';
    backdrop.className = 'ii-popup-backdrop';

    var win = document.createElement('div');
    win.className = 'ii-popup';
    win.setAttribute('role', 'dialog');
    win.setAttribute('aria-label', opts.title || 'Study detail');
    win.innerHTML =
      '<div class="ii-popup-head">' +
        '<div class="ii-popup-title">' + esc(opts.title || 'Study detail') + '</div>' +
        '<div class="ii-popup-controls">' +
          '<button type="button" class="ii-popup-ctl" data-ii-ctl="min" title="Minimize" aria-label="Minimize">–</button>' +
          '<button type="button" class="ii-popup-ctl" data-ii-ctl="full" title="Full screen" aria-label="Full screen">⛶</button>' +
          '<button type="button" class="ii-popup-ctl" data-ii-ctl="close" title="Close" aria-label="Close">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="ii-popup-body">' + (opts.html || '') + '</div>' +
      '<div class="ii-popup-resize" title="Drag to resize" aria-label="Resize popup"></div>';

    backdrop.appendChild(win);
    document.body.appendChild(backdrop);

    var head = win.querySelector('.ii-popup-head');
    var resizer = win.querySelector('.ii-popup-resize');
    var drag = null;

    win.querySelector('[data-ii-ctl="close"]').onclick = function () { backdrop.remove(); };
    function clearInlineGeom() {
      win.style.left = '';
      win.style.top = '';
      win.style.width = '';
      win.style.height = '';
      win.classList.remove('is-dragged');
    }
    win.querySelector('[data-ii-ctl="min"]').onclick = function () {
      clearInlineGeom();
      win.classList.remove('is-fullscreen');
      win.classList.toggle('is-minimized');
    };
    win.querySelector('[data-ii-ctl="full"]').onclick = function () {
      clearInlineGeom();
      win.classList.remove('is-minimized');
      win.classList.toggle('is-fullscreen');
    };

    head.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button') || win.classList.contains('is-fullscreen')) return;
      var rect = win.getBoundingClientRect();
      win.classList.add('is-dragged');
      win.style.left = rect.left + 'px';
      win.style.top = rect.top + 'px';
      drag = { kind: 'move', x: e.clientX, y: e.clientY, left: rect.left, top: rect.top, w: rect.width, h: rect.height };
      head.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    resizer.addEventListener('pointerdown', function (e) {
      if (win.classList.contains('is-fullscreen') || win.classList.contains('is-minimized')) return;
      var rect = win.getBoundingClientRect();
      win.classList.add('is-dragged');
      win.style.left = rect.left + 'px';
      win.style.top = rect.top + 'px';
      win.style.width = rect.width + 'px';
      win.style.height = rect.height + 'px';
      drag = { kind: 'resize', x: e.clientX, y: e.clientY, left: rect.left, top: rect.top, w: rect.width, h: rect.height };
      resizer.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    function onMove(e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      var dy = e.clientY - drag.y;
      if (drag.kind === 'move') {
        win.style.left = Math.max(8, Math.min(window.innerWidth - 120, drag.left + dx)) + 'px';
        win.style.top = Math.max(8, Math.min(window.innerHeight - 60, drag.top + dy)) + 'px';
      } else {
        win.style.width = Math.max(300, Math.min(window.innerWidth - drag.left - 8, drag.w + dx)) + 'px';
        win.style.height = Math.max(220, Math.min(window.innerHeight - drag.top - 8, drag.h + dy)) + 'px';
      }
    }
    function onUp() { drag = null; }
    head.addEventListener('pointermove', onMove);
    head.addEventListener('pointerup', onUp);
    resizer.addEventListener('pointermove', onMove);
    resizer.addEventListener('pointerup', onUp);
  }

  function photoHtml(src, title, ref, caption, credit) {
    return '<button type="button" class="ii-photo-btn" data-ii-photo="' + esc(src) +
      '" data-ii-title="' + esc(title) + '" data-ii-ref="' + esc(ref || '') +
      '" data-ii-cap="' + esc(caption || '') + '" data-ii-credit="' + esc(credit || '') + '">' +
      '<img src="' + esc(src) + '" alt="' + esc(title) + '" decoding="async"></button>' +
      (caption ? '<div class="ii-photo-cap">' + esc(caption) + '</div>' : '');
  }

  function buildHtml(d) {
    var h = '<div class="ii-study" id="ii-study-root">';

    // Action toolbar
    h += '<div class="ii-panel">' +
      '<div class="ii-action-bar">' +
        '<button type="button" class="ii-btn ii-btn-primary" id="ii-play-2d">▶ Play in 2D</button>' +
        '<button type="button" class="ii-btn" id="ii-prev-step">← Prev</button>' +
        '<button type="button" class="ii-btn" id="ii-next-step">Next →</button>' +
        '<a class="ii-btn" href="/app/globe/?layer=' + encodeURIComponent(STUDY_ID) + '">🌐 Open in 3D</a>' +
        '<button type="button" class="ii-btn" id="ii-launch-pres">📺 Launch Presentation</button>' +
        '<span class="ii-play-status" id="ii-play-status"></span>' +
      '</div>' +
      '<div class="ii-grid-2">' + d.twoLines.map(function (line) {
        return '<article class="ii-card">' +
          photoHtml(line.image, line.title, line.cite, line.imageAlt, d.heroCredit) +
          '<div class="ii-card-body">' +
            '<div class="ii-eyebrow">' + esc(line.eyebrow) + ' ' + tagHtml(line.evidence, false) + '</div>' +
            '<h3>' + esc(line.title) + '</h3>' +
            '<p>' + esc(line.summary) + '</p>' +
            '<blockquote class="ii-quote">“' + redLetters(line.verse) + '”<cite>' + esc(line.cite) + '</cite></blockquote>' +
            '<p><strong>Today:</strong> ' + esc(line.today) + '</p>' +
          '</div></article>';
      }).join('') + '</div>' +
    '</div>';

    // Section 1: Biblical Account (KJV)
    h += '<section class="ii-panel" id="ii-sec-biblical">' +
      '<h2>1. Biblical Account of Ishmael and Isaac (KJV)</h2>' +
      '<p class="ii-lede">Scripture (King James Version) is the primary account: God established His everlasting covenant with Isaac, while blessing Ishmael to become a great nation through twelve princes.</p>' +
      '<div class="ii-grid-3">' + d.biblicalAccount.map(function (b) {
        return '<article class="ii-card">' +
          photoHtml(b.image, b.heading, b.ref, b.caption, d.heroCredit) +
          '<div class="ii-card-body">' +
            '<div>' + tagHtml(b.evidence, false) + '</div>' +
            '<h3>' + esc(b.heading) + '</h3>' +
            '<blockquote class="ii-quote">“' + redLetters(b.quote) + '”<cite>' + esc(b.ref) + '</cite></blockquote>' +
            '<p>' + esc(b.text) + '</p>' +
          '</div></article>';
      }).join('') + '</div>' +
    '</section>';

    // Section 2: Interactive Migration Map of Ishmael's 12 Sons
    h += '<section class="ii-panel" id="ii-sec-migration">' +
      '<h2>2. Migration Map of Ishmael’s Twelve Sons (Genesis 25:12–18)</h2>' +
      '<p class="ii-lede">Interactive 2D map tracing the separation from Hebron and Beersheba into the Wilderness of Paran and the documented or traditional territories of Ishmael’s sons across northern Arabia and the Levant. Click any son below to focus the map.</p>' +
      '<div class="ii-chips" id="ii-son-chips">' +
        '<button type="button" class="ii-chip is-active" data-son="all">All 12 Sons</button>' +
        d.sons.map(function (s) {
          var unp = s.lat == null ? ' is-unpinned' : '';
          return '<button type="button" class="ii-chip' + unp + '" data-son="' + s.n + '">' + s.n + '. ' + esc(s.name) + (s.lat == null ? ' (unpinned)' : '') + '</button>';
        }).join('') +
      '</div>' +
      '<div class="ii-map-box" id="ii-migration-map" aria-label="Migration map of Ishmael’s twelve sons"></div>' +
      '<div class="ii-callout">' + esc(d.migrationNote) + '</div>' +
      '<div class="ii-table-wrap"><table class="ii-table"><thead><tr>' +
        '<th>#</th><th>Son</th><th>Ancient Nation / Record</th><th>Evidence</th><th>Modern Region</th><th>Where They Are Today</th>' +
      '</tr></thead><tbody>' +
      d.sons.map(function (s) {
        return '<tr>' +
          '<td>' + s.n + '</td>' +
          '<td><strong>' + esc(s.name) + '</strong></td>' +
          '<td>' + esc(s.nation) + '<br><small>' + esc(s.detail) + '</small></td>' +
          '<td>' + tagHtml(s.evidence, s.disputed) + '</td>' +
          '<td>' + esc(s.modern) + '</td>' +
          '<td>' + tagHtml(s.todayEvidence, false) + ' ' + esc(s.today) + '</td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></div>' +
    '</section>';

    // Section 3: Interactive Today Map & Where Ishmael's Descendants Are Today
    h += '<section class="ii-panel" id="ii-sec-today">' +
      '<h2>3. Where Ishmael’s Descendants Are Today & Post-632 AD Expansion</h2>' +
      '<p class="ii-lede">Switch between the modern countries containing ancient Ishmaelite sites and the historical expansion of Islam after AD 632. Place continuity (Petra, Tayma, Dumat al-Jandal) is documented; northern Arab (Adnanite) descent from Ishmael is genealogical tradition.</p>' +
      '<div class="ii-action-bar">' +
        '<button type="button" class="ii-btn is-active" data-today-mode="countries">Modern Countries (Ancient Sons)</button>' +
        '<button type="button" class="ii-btn" data-today-mode="islam">Post-632 AD Spread of Islam</button>' +
        '<button type="button" class="ii-btn" data-today-mode="both">Show Both Layers</button>' +
      '</div>' +
      '<div class="ii-map-box" id="ii-today-map" aria-label="Modern countries map showing where Ishmael’s descendants and Islamic regions are today"></div>' +
      '<div class="ii-grid-3" style="margin-top:16px">' + d.todayCountries.map(function (c) {
        return '<article class="ii-card"><div class="ii-card-body">' +
          '<div class="ii-eyebrow">' + esc(c.country) + ' ' + tagHtml(c.evidence, false) + '</div>' +
          '<p><strong>Ancient links:</strong> ' + esc(c.ancientLinks) + '</p>' +
          '<p>' + esc(c.detail) + '</p>' +
        '</div></article>';
      }).join('') + '</div>' +
      '<div class="ii-callout"><strong>Global Muslim Population (' + esc(d.pewPopulation.global) + '):</strong> ' +
        esc(d.pewPopulation.arabShare) + ' <em>(' + esc(d.pewPopulation.source) + ')</em></div>' +
      '<div class="ii-table-wrap"><table class="ii-table"><thead><tr><th>Rank</th><th>Country</th><th>Estimated Muslim Population</th><th>Region</th></tr></thead><tbody>' +
      d.pewPopulation.countries.map(function (c) {
        return '<tr><td>' + c.rank + '</td><td><strong>' + esc(c.country) + '</strong></td><td>' + esc(c.pop) + '</td><td>' + esc(c.region) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>' +
    '</section>';

    // Section 4: Isaac's Line — Heraldry, Tribal Standards & Documented Traits Today
    h += '<section class="ii-panel" id="ii-sec-isaac-heritage">' +
      '<h2>4. Isaac’s Line: Tribal Heraldry, Banners & Documented Traits Today</h2>' +
      '<p class="ii-lede">' + esc(d.isaacHeritage.intro) + '</p>' +
      '<h3>Biblical Tribal Emblems (Numbers 2 & Genesis 49)</h3>' +
      '<div class="ii-table-wrap"><table class="ii-table"><thead><tr><th>Tribe</th><th>Biblical Emblem / Blessing</th><th>Scripture</th><th>Evidence</th><th>Seen Today</th></tr></thead><tbody>' +
      d.isaacHeritage.tribes.map(function (t) {
        return '<tr><td><strong>' + esc(t.tribe) + '</strong></td><td>' + esc(t.emblem) + '</td><td>' + esc(t.ref) + '</td><td>' + tagHtml(t.evidence, false) + '</td><td>' + esc(t.modern) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>' +
      '<h3 style="margin-top:18px">Modern Heraldry, Civic Emblems & Edom (Esau’s Line)</h3>' +
      '<div class="ii-grid-2">' + d.isaacHeritage.modernSymbols.map(function (s) {
        return '<article class="ii-card"><div class="ii-card-body">' +
          '<div>' + tagHtml(s.evidence, false) + '</div>' +
          '<h3>' + esc(s.title) + '</h3>' +
          '<p>' + esc(s.detail) + '</p>' +
        '</div></article>';
      }).join('') + '</div>' +
      '<div class="ii-card" style="margin-top:16px"><div class="ii-card-body">' +
        '<div>' + tagHtml(d.isaacHeritage.genetics.evidence, false) + '</div>' +
        '<h3>' + esc(d.isaacHeritage.genetics.heading) + '</h3>' +
        '<p class="ii-lede" style="margin-bottom:8px">' + esc(d.isaacHeritage.genetics.caveat) + '</p>' +
        d.isaacHeritage.genetics.studies.map(function (st) {
          return '<div style="padding:10px 12px;border-radius:10px;background:rgba(15,23,42,0.7);border:1px solid rgba(255,255,255,0.1)">' +
            '<div><strong>' + esc(st.citation) + '</strong></div>' +
            '<p style="margin:6px 0 0">' + esc(st.finding) + '</p>' +
          '</div>';
        }).join('') +
      '</div></div>' +
    '</section>';

    // Section 5: Islamic Perspective (Pickthall 1930)
    h += '<section class="ii-panel" id="ii-sec-islam">' +
      '<h2>5. Islamic Perspective & Branching into Islam</h2>' +
      '<div class="ii-grid-2">' +
        '<div class="ii-card"><div class="ii-card-body">' +
          '<div>' + tagHtml(d.islamicView.evidence, false) + '</div>' +
          '<p>' + esc(d.islamicView.intro) + '</p>' +
          '<blockquote class="ii-quote">“' + esc(d.islamicView.quote) + '”<cite>' + esc(d.islamicView.quoteRef) + '</cite></blockquote>' +
          '<p>' + esc(d.islamicView.note) + '</p>' +
        '</div></div>' +
        '<div class="ii-card">' +
          photoHtml(d.islamicView.image, 'Mecca and the Kaaba (c. 1910)', d.islamicView.quoteRef, d.islamicView.caption, d.heroCredit) +
        '</div>' +
      '</div>' +
    '</section>';

    // Section 6: God of the Bible (KJV) vs. Allah of the Quran
    h += '<section class="ii-panel" id="ii-sec-compare">' +
      '<h2>6. God of the Bible (KJV) vs. Allah of the Quran (Pickthall 1930)</h2>' +
      '<p class="ii-lede">Both texts claim the God of Abraham, yet the primary texts describe fundamentally different natures of God, Jesus Christ, and salvation. Christ’s words in the KJV are shown in red.</p>' +
      d.comparison.map(function (c) {
        return '<div style="margin-bottom:18px"><h3>' + esc(c.topic) + '</h3>' +
          '<div class="ii-grid-2">' +
            '<article class="ii-card"><div class="ii-card-body">' +
              '<div class="ii-eyebrow">' + esc(c.bibleTitle) + '</div>' +
              '<ul>' + c.biblePoints.map(function (p) { return '<li>' + redLetters(p) + '</li>'; }).join('') + '</ul>' +
            '</div></article>' +
            '<article class="ii-card"><div class="ii-card-body">' +
              '<div class="ii-eyebrow">' + esc(c.quranTitle) + '</div>' +
              '<ul>' + c.quranPoints.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
            '</div></article>' +
          '</div></div>';
      }).join('') +
      '<div class="ii-callout"><strong>Summary & Conclusion:</strong><ul>' +
        d.conclusion.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') +
      '</ul></div>' +
    '</section>';

    // Section 7: Chronological Timeline & Family Tree
    h += '<section class="ii-panel" id="ii-sec-timeline">' +
      '<h2>7. Chronological Timeline & Family Tree</h2>' +
      '<p class="ii-lede">Click any timeline step to focus the map on its location, or press Play in 2D at the top to step through automatically.</p>' +
      '<div class="ii-timeline-list" id="ii-timeline-list">' +
      d.timeline.map(function (step, idx) {
        return '<button type="button" class="ii-step" data-ii-step="' + idx + '">' +
          '<div class="ii-step-date">' + esc(step.date) + ' · ' + esc(step.place) + ' ' + tagHtml(step.evidence, false) + '</div>' +
          '<div><strong>' + esc(step.title) + '</strong></div>' +
          '<div><small>' + esc(step.ref) + '</small></div>' +
          '<p style="margin:6px 0 0;color:#cbd5e1">' + esc(step.text) + '</p>' +
        '</button>';
      }).join('') +
      '</div>' +
      '<div style="margin-top:20px">' +
        '<div class="ii-tree-root">Abraham (Abram) — Father of Many Nations (Genesis 17:4–5)</div>' +
        '<div class="ii-tree">' +
          '<div class="ii-tree-branch"><div class="ii-eyebrow">Via Sarah (Covenant of Promise)</div>' +
            '<h3>Isaac</h3>' +
            '<p><strong>Jacob (Israel)</strong> → Twelve Tribes of Israel (Judah, Levi/Aaron/Kohanim, Benjamin, Joseph, Dan, etc.) → <strong>Jesus Christ</strong> (Matthew 1; Galatians 3:16)</p>' +
            '<p><strong>Esau (Edom)</strong> → Mount Seir → later Idumaea (Genesis 36)</p>' +
          '</div>' +
          '<div class="ii-tree-branch"><div class="ii-eyebrow">Via Hagar (Great Nation Outside Promise)</div>' +
            '<h3>Ishmael</h3>' +
            '<p><strong>Twelve Princes (Genesis 25:13–16):</strong> Nebajoth, Kedar, Adbeel, Mibsam, Mishma, Dumah, Massa, Hadar, Tema, Jetur, Naphish, Kedemah.</p>' +
            '<p><strong>Later Tradition:</strong> Northern Adnanite Arabs traced through Kedar (Tradition only); Islam arose in 7th-century Arabia.</p>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';

    // Section 8: Public-Domain Photo Gallery & Sources
    h += '<section class="ii-panel" id="ii-sec-gallery">' +
      '<h2>8. Historic Public-Domain Photographs (Library of Congress)</h2>' +
      '<p class="ii-lede">Click any photograph to open it in a movable, resizable popup with full-screen, minimize, and close controls.</p>' +
      '<div class="ii-grid-3">' + d.gallery.map(function (g) {
        return '<article class="ii-card">' +
          photoHtml(g.src, g.title, g.ref, g.title + ' — ' + g.caption, g.credit) +
          '<div class="ii-card-body"><small style="color:#94a3b8">' + esc(g.ref) + ' · ' + esc(g.credit) + '</small></div>' +
        '</article>';
      }).join('') + '</div>' +
      '<h3 style="margin-top:20px">Verified Sources & Public-Domain Rights</h3>' +
      '<div class="ii-table-wrap"><table class="ii-table"><thead><tr><th>Source</th><th>Rights</th><th>Use in Study</th></tr></thead><tbody>' +
      d.sources.map(function (s) {
        return '<tr><td><strong>' + esc(s.name) + '</strong></td><td>' + esc(s.rights) + '</td><td>' + esc(s.note) + '</td></tr>';
      }).join('') +
      '</tbody></table></div>' +
    '</section>';

    h += '</div>';
    return h;
  }

  function addDarkTiles(L, map) {
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      attribution: '&copy; Esri',
      maxZoom: 16
    }).addTo(map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 16,
      opacity: 0.9
    }).addTo(map);
  }

  function mountStudy(d) {
    var root = document.getElementById('ii-study-root');
    if (!root) return;

    // Clean up prior maps/timers if re-rendered
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    if (maps.migration) { try { maps.migration.remove(); } catch (e) {} maps.migration = null; }
    if (maps.today) { try { maps.today.remove(); } catch (e) {} maps.today = null; }

    // Wire photo popups (draggable, resizable, fullscreen/min/close)
    root.querySelectorAll('[data-ii-photo]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var src = btn.getAttribute('data-ii-photo');
        var title = btn.getAttribute('data-ii-title') || '';
        var ref = btn.getAttribute('data-ii-ref') || '';
        var cap = btn.getAttribute('data-ii-cap') || '';
        var credit = btn.getAttribute('data-ii-credit') || '';
        openPopup({
          title: title,
          html: '<img src="' + esc(src) + '" alt="' + esc(title) + '">' +
            (ref ? '<p style="color:#e2b857;font-weight:600">' + esc(ref) + '</p>' : '') +
            (cap ? '<p>' + esc(cap) + '</p>' : '') +
            (credit ? '<p style="font-size:0.84rem;color:#94a3b8">' + esc(credit) + '</p>' : '')
        });
      });
    });

    // Launch Presentation button
    var presBtn = document.getElementById('ii-launch-pres');
    if (presBtn) {
      presBtn.addEventListener('click', function () {
        if (window.GSLaunchPresentation && typeof window.GSLaunchPresentation.open === 'function') {
          window.GSLaunchPresentation.open({ id: STUDY_ID, title: d.title, bible: { id: STUDY_ID } });
        } else {
          // Fallback full-screen presentation popup using our draggable/resizable/fullscreen window
          var idx = 0;
          var slides = d.gallery;
          function renderSlide() {
            var s = slides[idx];
            var body = document.querySelector('#ii-popup-backdrop .ii-popup-body');
            var ttl = document.querySelector('#ii-popup-backdrop .ii-popup-title');
            if (ttl) ttl.textContent = 'Presentation (' + (idx + 1) + '/' + slides.length + ') — ' + s.title;
            if (body) {
              body.innerHTML = '<img src="' + esc(s.src) + '" alt="' + esc(s.title) + '">' +
                '<p style="color:#e2b857;font-weight:700">' + esc(s.ref) + '</p>' +
                '<p>' + esc(s.caption) + '</p>' +
                '<div class="ii-action-bar">' +
                  '<button type="button" class="ii-btn" id="ii-pres-prev">← Previous</button>' +
                  '<button type="button" class="ii-btn ii-btn-primary" id="ii-pres-next">Next →</button>' +
                '</div>';
              document.getElementById('ii-pres-prev').onclick = function () { idx = (idx - 1 + slides.length) % slides.length; renderSlide(); };
              document.getElementById('ii-pres-next').onclick = function () { idx = (idx + 1) % slides.length; renderSlide(); };
            }
          }
          openPopup({ title: 'Presentation — ' + d.title, html: '' });
          var win = document.querySelector('#ii-popup-backdrop .ii-popup');
          if (win) win.classList.add('is-fullscreen');
          renderSlide();
        }
      });
    }

    // Play in 2D / Timeline step controls
    var statusEl = document.getElementById('ii-play-status');
    var playBtn = document.getElementById('ii-play-2d');
    function selectStep(i) {
      playIndex = ((i % d.timeline.length) + d.timeline.length) % d.timeline.length;
      var step = d.timeline[playIndex];
      root.querySelectorAll('.ii-step').forEach(function (el, k) {
        el.classList.toggle('is-active', k === playIndex);
      });
      if (statusEl) statusEl.textContent = 'Step ' + (playIndex + 1) + '/' + d.timeline.length + ': ' + step.date + ' — ' + step.title + ' (' + step.place + ')';
      if (window.BibleReader && typeof window.BibleReader.selectPin === 'function' && window.BibleReader.state && window.BibleReader.state.model) {
        var pins = window.BibleReader.state.model.pins || [];
        if (pins[playIndex]) window.BibleReader.selectPin(playIndex);
      }
      if (maps.migration && step.lat && step.lon) {
        maps.migration.flyTo([step.lat, step.lon], 6, { duration: 0.6 });
      }
    }
    root.querySelectorAll('[data-ii-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectStep(Number(btn.getAttribute('data-ii-step')));
      });
    });
    if (document.getElementById('ii-prev-step')) {
      document.getElementById('ii-prev-step').onclick = function () { selectStep(playIndex - 1); };
    }
    if (document.getElementById('ii-next-step')) {
      document.getElementById('ii-next-step').onclick = function () { selectStep(playIndex + 1); };
    }
    if (playBtn) {
      playBtn.onclick = function () {
        if (playTimer) {
          clearInterval(playTimer);
          playTimer = null;
          playBtn.textContent = '▶ Play in 2D';
        } else {
          selectStep(playIndex);
          playBtn.textContent = '⏸ Pause 2D';
          playTimer = setInterval(function () { selectStep(playIndex + 1); }, 3200);
        }
      };
    }

    // Build the two dedicated Leaflet maps (Migration Map + Today Map)
    if (typeof window.L === 'undefined') return;
    var L = window.L;

    // Map 1: Migration Map of Ishmael's 12 Sons
    var migEl = document.getElementById('ii-migration-map');
    if (migEl) {
      var m1 = L.map(migEl, { scrollWheelZoom: false }).setView([30.4, 38.0], 6);
      maps.migration = m1;
      addDarkTiles(L, m1);

      var sonLayers = {};
      var paran = [30.15, 34.15];
      var beersheba = [31.252, 34.791];
      var hebron = [31.524, 35.110];

      // Origin route: Hebron -> Beersheba -> Paran
      L.polyline([hebron, beersheba, paran], { color: '#6ee7b7', weight: 3, dashArray: '6 5' }).addTo(m1);
      d.migrationOrigins.forEach(function (o) {
        L.circleMarker([o.lat, o.lon], { radius: 7, color: '#6ee7b7', fillColor: '#10b981', fillOpacity: 0.9, weight: 2 })
          .bindPopup('<strong>' + esc(o.name) + '</strong><br>' + esc(o.role))
          .addTo(m1);
      });

      d.sons.forEach(function (s) {
        if (s.lat == null || s.lon == null) return;
        var col = s.evidence === 'Documented' ? '#7dd3fc' : s.evidence === 'Tradition only' ? '#f3d58a' : s.evidence === 'Scripture' ? '#6ee7b7' : '#cbd5e1';
        var grp = L.layerGroup().addTo(m1);
        L.polyline([paran, [s.lat, s.lon]], { color: col, weight: 2, opacity: 0.65, dashArray: '4 4' }).addTo(grp);
        L.circle([s.lat, s.lon], { radius: (s.radiusKm || 90) * 1000, color: col, fillColor: col, fillOpacity: 0.14, weight: 1.5 }).addTo(grp);
        var mk = L.circleMarker([s.lat, s.lon], { radius: 8, color: '#0b1120', fillColor: col, fillOpacity: 0.95, weight: 2 })
          .bindPopup('<strong>' + s.n + '. ' + esc(s.name) + '</strong> (' + esc(s.evidence) + ')<br>' + esc(s.nation) + '<br><em>Modern: ' + esc(s.modern) + '</em>')
          .addTo(grp);
        sonLayers[s.n] = { grp: grp, mk: mk, son: s };
      });

      var chips = root.querySelectorAll('#ii-son-chips .ii-chip');
      chips.forEach(function (ch) {
        ch.addEventListener('click', function () {
          chips.forEach(function (x) { x.classList.remove('is-active'); });
          ch.classList.add('is-active');
          var val = ch.getAttribute('data-son');
          if (val === 'all') {
            Object.keys(sonLayers).forEach(function (k) { sonLayers[k].grp.addTo(m1); });
            m1.setView([30.4, 38.0], 6);
            return;
          }
          var num = Number(val);
          var son = d.sons.filter(function (x) { return x.n === num; })[0];
          if (!son || son.lat == null) {
            openPopup({
              title: (son ? son.n + '. ' + son.name + ' (Unpinned)' : 'Unpinned Son'),
              html: '<p>' + esc(son ? son.detail : '') + '</p><p><strong>Today:</strong> ' + esc(son ? son.today : '') + '</p>'
            });
            return;
          }
          Object.keys(sonLayers).forEach(function (k) {
            if (Number(k) === num) sonLayers[k].grp.addTo(m1);
            else m1.removeLayer(sonLayers[k].grp);
          });
          m1.flyTo([son.lat, son.lon], 7, { duration: 0.5 });
          sonLayers[num].mk.openPopup();
        });
      });

      setTimeout(function () { m1.invalidateSize(); }, 150);
    }

    // Map 2: Where Ishmael's Descendants Are Today + Post-632 AD Spread of Islam
    var todayEl = document.getElementById('ii-today-map');
    if (todayEl) {
      var m2 = L.map(todayEl, { scrollWheelZoom: false }).setView([29.5, 39.5], 5);
      maps.today = m2;
      addDarkTiles(L, m2);

      var countriesGrp = L.layerGroup().addTo(m2);
      var islamGrp = L.layerGroup();

      d.todayCountries.forEach(function (c) {
        var col = c.evidence === 'Documented' ? '#7dd3fc' : c.evidence === 'Tradition only' ? '#f3d58a' : '#cbd5e1';
        L.circle([c.lat, c.lon], { radius: 220000, color: col, fillColor: col, fillOpacity: 0.16, weight: 2 }).addTo(countriesGrp);
        L.circleMarker([c.lat, c.lon], { radius: 9, color: '#0b1120', fillColor: col, fillOpacity: 0.95, weight: 2 })
          .bindPopup('<strong>' + esc(c.country) + '</strong> (' + esc(c.evidence) + ')<br><strong>Links:</strong> ' + esc(c.ancientLinks) + '<br>' + esc(c.detail))
          .addTo(countriesGrp);
      });

      var mecca = [21.4225, 39.8262];
      d.islamExpansion.forEach(function (pt, idx) {
        if (idx > 0) {
          L.polyline([mecca, [pt.lat, pt.lon]], { color: '#f59e0b', weight: 2, opacity: 0.7, dashArray: '5 5' }).addTo(islamGrp);
        }
        L.circleMarker([pt.lat, pt.lon], { radius: 8, color: '#0b1120', fillColor: '#f59e0b', fillOpacity: 0.95, weight: 2 })
          .bindPopup('<strong>' + esc(pt.name) + '</strong><br>' + esc(pt.detail))
          .addTo(islamGrp);
      });

      var modeBtns = root.querySelectorAll('[data-today-mode]');
      modeBtns.forEach(function (b) {
        b.addEventListener('click', function () {
          modeBtns.forEach(function (x) { x.classList.remove('is-active'); });
          b.classList.add('is-active');
          var mode = b.getAttribute('data-today-mode');
          if (mode === 'countries') {
            countriesGrp.addTo(m2); m2.removeLayer(islamGrp); m2.setView([29.5, 39.5], 5);
          } else if (mode === 'islam') {
            m2.removeLayer(countriesGrp); islamGrp.addTo(m2); m2.setView([29.0, 32.0], 3);
          } else {
            countriesGrp.addTo(m2); islamGrp.addTo(m2); m2.setView([29.0, 35.0], 4);
          }
        });
      });

      setTimeout(function () { m2.invalidateSize(); }, 180);
    }

    // Auto-start Play in 2D if opened with &play=1
    if (location.hash.indexOf('play=1') >= 0 && playBtn) {
      playBtn.click();
    }
  }

  async function model() {
    var R = window.BibleReader;
    var d = await loadData();
    var m = R.newModel();
    m.intro = '';
    m.credit = 'Sources: King James Version (1769, Public Domain); Marmaduke Pickthall Koran (1930, Public Domain); Library of Congress Matson Collection (Public Domain); Pew Research Center; Skorecki et al. (1997), Thomas et al. (1998), Hammer et al. (2009).';

    // Populate top BibleReader map pins & lines from the chronological timeline
    var pts = [];
    d.timeline.forEach(function (step) {
      R.addEntry(m, {
        name: step.title,
        dateLabel: step.date,
        lat: step.lat,
        lon: step.lon,
        desc: step.place + ' — ' + step.text,
        scripture: step.ref
      });
      if (step.lat && step.lon) pts.push([step.lat, step.lon]);
    });
    if (pts.length > 1) {
      R.line(m, pts, 'latlon', '#e2b857', 'Ishmael & Isaac Timeline');
    }

    m.custom = buildHtml(d);
    m.mount = function () { mountStudy(d); };
    return m;
  }

  /* Enhance the bp-ishmael-isaac card on home/category views:
   * - Card itself is clickable to open the full page (#layer=bp-ishmael-isaac)
   * - NO "Read study" button
   * - Action buttons: Play in 2D, Open in 3D, Launch Presentation */
  function enhanceCards(root) {
    if (!root) return;
    var cards = [];
    root.querySelectorAll('a.feature[href*="' + STUDY_ID + '"]').forEach(function (el) { cards.push(el); });
    root.querySelectorAll('.feature').forEach(function (el) {
      if (el.tagName !== 'A' && el.querySelector('a[href*="' + STUDY_ID + '"]')) cards.push(el);
    });
    cards.forEach(function (card) {
      if (card.dataset.iiEnhanced) return;
      card.dataset.iiEnhanced = '1';
      card.classList.add('ii-card-feature');
      card.querySelectorAll('.read-more, a, span').forEach(function (rm) { if (/^\s*Read study/i.test(rm.textContent || '')) rm.remove(); });
      if (card.tagName !== 'A') {
        card.addEventListener('click', function (e) {
          if (e.target.closest('button, a')) return;
          location.hash = '#layer=' + encodeURIComponent(STUDY_ID);
        });
      }
      var hasPres = /Launch Presentation/i.test(card.textContent || '');
      var existingRow = card.querySelector('.feature-actions, .card-actions, .ii-card-actions');
      if (existingRow) {
        if (!hasPres) {
          var pBtn = document.createElement('button');
          pBtn.type = 'button';
          pBtn.className = 'ii-btn';
          pBtn.setAttribute('data-ii-card', 'present');
          pBtn.textContent = '📺 Launch Presentation';
          pBtn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (window.GSLaunchPresentation && typeof window.GSLaunchPresentation.open === 'function') {
              window.GSLaunchPresentation.open({ id: STUDY_ID, title: 'Ishmael & Isaac', bible: { id: STUDY_ID } });
            } else {
              location.hash = '#layer=' + encodeURIComponent(STUDY_ID);
            }
          });
          existingRow.appendChild(pBtn);
        }
        return;
      }
      var body = card.querySelector('div') || card;
      var row = document.createElement('div');
      row.className = 'ii-card-actions';
      row.innerHTML =
        '<button type="button" class="ii-btn ii-btn-primary" data-ii-card="2d">▶ Play in 2D</button>' +
        '<button type="button" class="ii-btn" data-ii-card="3d">🌐 Open in 3D</button>' +
        '<button type="button" class="ii-btn" data-ii-card="present">📺 Launch Presentation</button>';
      row.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-ii-card]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        var act = btn.getAttribute('data-ii-card');
        if (act === '2d') {
          location.hash = '#layer=' + encodeURIComponent(STUDY_ID) + '&play=1';
        } else if (act === '3d') {
          location.href = '/app/globe/?layer=' + encodeURIComponent(STUDY_ID);
        } else if (act === 'present') {
          if (window.GSLaunchPresentation && typeof window.GSLaunchPresentation.open === 'function') {
            window.GSLaunchPresentation.open({ id: STUDY_ID, title: 'Ishmael & Isaac', bible: { id: STUDY_ID } });
          } else {
            location.hash = '#layer=' + encodeURIComponent(STUDY_ID);
          }
        }
      });
      body.appendChild(row);
    });
  }

  // Register independently of cached reader.js and studies.js versions.
  function registerWithReader() {
    var R = window.BibleReader;
    if (!R || R.__ishmaelIsaacRegistered) return;
    R.__ishmaelIsaacRegistered = true;
    var catalog = R.catalog;
    if (catalog) addTo(catalog);
    Object.defineProperty(R, 'catalog', {
      configurable: true,
      enumerable: true,
      get: function () { return catalog; },
      set: function (value) { catalog = addTo(value); }
    });
    var special = R.loadSpecial;
    R.loadSpecial = function (id) {
      if (owns(id)) return model();
      return special ? special.apply(this, arguments) : Promise.resolve(null);
    };
  }

  document.addEventListener('DOMContentLoaded', function () {
    registerWithReader();
    var mainEl = document.getElementById('main');
    if (!mainEl) return;
    enhanceCards(mainEl);
    new MutationObserver(function () { enhanceCards(mainEl); })
      .observe(mainEl, { childList: true, subtree: true });
  });

  window.GsIshmaelIsaac = {
    id: STUDY_ID,
    addTo: addTo,
    owns: owns,
    model: model,
    openPopup: openPopup
  };
})();
