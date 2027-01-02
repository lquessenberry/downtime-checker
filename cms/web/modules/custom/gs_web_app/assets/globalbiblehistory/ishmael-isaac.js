/* Ishmael & Isaac full study page for globalbiblehistory.app Website View.
 * Opens as its own full page (#layer=bp-ishmael-isaac), never as a card popup.
 * Smaller in-page popups (photos / details) are draggable, resizable, and have
 * full screen, minimize (–), and close (×) controls, working in Presentation Mode. */
(function () {
  'use strict';

  var STUDY_ID = 'bp-ishmael-isaac'; // Legacy shared dataset and bookmark.
  var ASSET_VERSION = '1.0.5';
  var DATA_URL = '/modules/custom/gs_web_app/assets/globalbiblehistory/data/ishmael-isaac.json';
  var IMG_BASE = '/modules/custom/gs_web_app/assets/globalbiblehistory/img/ishmael-isaac/';
  var dataCache = null;
  var maps = { migration: null, today: null, isaac: null };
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
      var url = DATA_URL + '?v=' + ASSET_VERSION + (v ? '-' + encodeURIComponent(v) : '');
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

  var PAGES = [
    {
      "id": "bp-isaac-son-of-promise",
      "key": "isaac",
      "name": "Isaac — Son of Promise",
      "sub": "Genesis 21–36 · Numbers 2 · Genesis 49",
      "desc": "Isaac’s birth, Mount Moriah, Jacob and Esau, the twelve tribes, Edom, tribal banners, and documented heritage today.",
      "image": "/modules/custom/gs_web_app/assets/globalbiblehistory/img/ishmael-isaac/mount-moriah-jerusalem.webp",
      "ref": "Genesis 17:19; 21:1–5",
      "caption": "View across the Temple area in Jerusalem, 1934. (Library of Congress, Public Domain)."
    },
    {
      "id": "bp-ishmael-twelve-princes",
      "key": "ishmael",
      "name": "Ishmael — Father of Twelve Princes",
      "sub": "Genesis 16–25 · Arabia & Today",
      "desc": "Ishmael and his twelve sons: their migration, the nations associated with them, Paran, Havilah and Shur, and the modern countries connected with these places.",
      "image": "/modules/custom/gs_web_app/assets/globalbiblehistory/img/ishmael-isaac/arabian-desert-tents.webp",
      "ref": "Genesis 17:20; 25:12–18",
      "caption": "Bedouin riders on camels beside desert tents in Jordan, 1934. (Library of Congress, Public Domain)."
    },
    {
      "id": "bp-god-bible-vs-allah",
      "key": "comparison",
      "name": "God of the Bible vs. Allah",
      "sub": "KJV · Pickthall 1930 · History after AD 632",
      "desc": "The branching into Islam, a comparison of the King James Version with Pickthall’s 1930 translation, the spread of Islam after AD 632, and Pew population data.",
      "image": "/modules/custom/gs_web_app/assets/globalbiblehistory/img/ishmael-isaac/mecca-kaaba-upper.webp",
      "ref": "John 3:16; 17:3",
      "caption": "Upper portion of the Kaaba in Mecca, c. 1910 (Library of Congress, Public Domain)."
    }
  ];
  var IDS = PAGES.map(function (p) { return p.id; });

  function resolveId(id) {
    if (id === STUDY_ID) return IDS[0];
    return IDS.indexOf(id) >= 0 ? id : null;
  }

  function pageMeta(id) {
    var resolved = resolveId(id) || IDS[0];
    return PAGES[IDS.indexOf(resolved)];
  }

  function addTo(cat) {
    if (!cat || !cat.layers || !Array.isArray(cat.categories)) return cat;
    var prop = cat.categories.filter(function (c) { return c.id === 'bible-events'; })[0];
    if (!prop) return cat;
    cat.panelImages = cat.panelImages || {};
    delete cat.layers[STUDY_ID];
    delete cat.panelImages[STUDY_ID];
    PAGES.forEach(function (p) {
      cat.layers[p.id] = {
        id: p.id,
        name: p.name,
        category: prop.id,
        sub: p.sub,
        desc: p.desc,
        color: '#e2b857',
        credit: 'KJV (1769), Pickthall (1930), Library of Congress Matson Collection (Public Domain)',
        kind: 'bible-events',
        webOnly: false
      };
      cat.panelImages[p.id] = [{ src: p.image, title: p.name, ref: p.ref, caption: p.caption }];
    });
    cat.categories.forEach(function (c) {
      if (Array.isArray(c.layers)) {
        for (var i = c.layers.length - 1; i >= 0; i--) {
          if (c.layers[i] === STUDY_ID || IDS.indexOf(c.layers[i]) >= 0) c.layers.splice(i, 1);
        }
      }
    });
    prop.layers = IDS.concat(prop.layers || []);
    return cat;
  }

  function owns(id) {
    return id === STUDY_ID || IDS.indexOf(id) >= 0;
  }

  // Old bookmarks open Isaac; replaceState keeps the old address out of history.
  function redirectLegacy() {
    var q = new URLSearchParams(location.hash.slice(1));
    if (q.get('layer') !== STUDY_ID) return;
    q.set('layer', IDS[0]);
    history.replaceState(history.state, '', location.pathname + location.search + '#' + q.toString());
  }
  redirectLegacy();
  window.addEventListener('hashchange', redirectLegacy, true);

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

  function buildCombinedHtml(d) {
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

  function viewData(original, id) {
    var resolved = resolveId(id) || IDS[0];
    var pg = original.pages.filter(function (p) { return p.id === resolved; })[0];
    var d = Object.assign({}, original);
    d.id = pg.id;
    d.title = pg.name;
    d.page = pg;
    d.timeline = pg.timeline.map(function (i) {
      var step = Object.assign({}, original.timeline[i]);
      if (i === 4 && pg.key === 'isaac') {
        step.title = 'Burial of Abraham';
        step.place = 'Hebron (Mamre)';
        step.ref = 'Genesis 25:9–11';
        step.text = 'Isaac and Ishmael bury Abraham together, and God blesses Isaac.';
        step.lat = 31.524; step.lon = 35.11;
      }
      if (i === 11) {
        if (pg.key === 'isaac') {
          step.title = 'Heritage of Isaac Today';
          step.place = 'Jerusalem'; step.lat = 31.778; step.lon = 35.235;
          step.ref = 'Hammer et al. 2009';
          step.text = 'Jerusalem and Israel bear Judah’s Lion and the Menorah; genetic studies report population-level findings about the Kohanim.';
        } else if (pg.key === 'ishmael') {
          step.title = 'Ishmaelite Sites in Modern Countries';
          step.ref = 'Historical and documentary records';
          step.text = 'Ancient sites (Petra, Tayma, Dumat al-Jandal) remain in Jordan and Saudi Arabia; descent from Ishmael is recorded as genealogical tradition.';
        } else {
          step.title = 'Muslim Population Today';
          step.ref = 'Pew Research Center';
          step.text = 'Pew estimates give the global Muslim population, most of whom live outside Arab-speaking countries.';
        }
      }
      return step;
    });
    d.gallery = pg.gallery.map(function (src) {
      return original.gallery.filter(function (g) { return g.src === src; })[0];
    }).filter(Boolean);
    d.sources = pg.sources.map(function (i) { return original.sources[i]; });
    return d;
  }

  function cardsHtml(items, d) {
    return '<div class="ii-grid-3">' + items.map(function (b) {
      return '<article class="ii-card">' +
        photoHtml(b.image, b.heading, b.ref, b.caption, d.heroCredit) +
        '<div class="ii-card-body"><div>' + tagHtml(b.evidence, false) + '</div>' +
        '<h3>' + esc(b.heading) + '</h3>' +
        '<blockquote class="ii-quote">“' + redLetters(b.quote) + '”<cite>' + esc(b.ref) + '</cite></blockquote>' +
        '<p>' + esc(b.text) + '</p></div></article>';
    }).join('') + '</div>';
  }

  function relatedHtml(id) {
    return '<nav class="ii-related" aria-label="Related studies"><span>Related studies:</span>' +
      PAGES.filter(function (p) { return p.id !== id; }).map(function (p) {
        return '<a href="#layer=' + encodeURIComponent(p.id) + '">' + esc(p.name) + ' →</a>';
      }).join('') + '</nav>';
  }

  function element(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function buildHtml(d) {
    var doc = new DOMParser().parseFromString(buildCombinedHtml(d), 'text/html');
    var get = function (id) { return doc.getElementById(id); };
    var key = d.page.key;
    var root = element('<div class="ii-study" id="ii-study-root" data-ii-study="' + esc(d.id) + '"></div>');
    var top = element('<div class="ii-panel"><div class="ii-action-bar">' +
      '<button type="button" class="ii-btn ii-btn-primary" id="ii-play-2d">▶ Play in 2D</button>' +
      '<button type="button" class="ii-btn" id="ii-prev-step">← Prev</button>' +
      '<button type="button" class="ii-btn" id="ii-next-step">Next →</button>' +
      '<a class="ii-btn" href="/app/globe/?layer=' + encodeURIComponent(d.id) + '">🌐 Open in 3D</a>' +
      '<button type="button" class="ii-btn" id="ii-launch-pres">📺 Launch Presentation</button>' +
      '<span class="ii-play-status" id="ii-play-status"></span></div>' +
      relatedHtml(d.id) + '</div>');

    var intro = '';
    if (key === 'isaac' || key === 'ishmael') {
      var line = d.twoLines.filter(function (l) { return l.key === key; })[0];
      intro = '<article class="ii-card ii-intro">' +
        photoHtml(d.page.image, d.page.name, line.cite, d.page.caption, d.heroCredit) +
        '<div class="ii-card-body"><div class="ii-eyebrow">' + esc(line.eyebrow) + ' ' + tagHtml(line.evidence, false) + '</div>' +
        '<h3>' + esc(line.title) + '</h3><p>' + esc(line.summary) + '</p>' +
        '<blockquote class="ii-quote">“' + redLetters(line.verse) + '”<cite>' + esc(line.cite) + '</cite></blockquote>' +
        '<p><strong>Today:</strong> ' + esc(line.today) + '</p></div></article>';
    } else {
      intro = '<article class="ii-card ii-intro">' +
        photoHtml(d.page.image, d.page.name, 'John 17:3 (KJV)', d.page.caption, d.heroCredit) +
        '<div class="ii-card-body"><div class="ii-eyebrow">King James Version ' + tagHtml('Scripture', false) + '</div>' +
        '<h3>The God of Abraham, Revealed in Jesus Christ</h3>' +
        '<blockquote class="ii-quote">“' + redLetters(d.comparison[2].biblePoints[1]) + '”<cite>John 17:3 (KJV)</cite></blockquote>' +
        '<p>The King James Version is the primary account of this study. Quran quotations use only Marmaduke Pickthall’s 1930 translation. Christ’s words are shown in red.</p>' +
        '</div></article>';
      // The comparison bullet already contains its citation.
      intro = intro.replace('<cite>John 17:3 (KJV)</cite>', '<cite>KJV</cite>');
    }
    top.insertAdjacentHTML('beforeend', intro);
    root.appendChild(top);

    var today = get('ii-sec-today');
    var timeline = get('ii-sec-timeline');
    var tree = timeline.querySelector('.ii-tree-root').parentElement;

    function setHeading(sec, title, lede) {
      sec.querySelector('h2').textContent = title;
      if (lede != null) {
        var l = sec.querySelector(':scope > .ii-lede');
        if (l) l.textContent = lede;
      }
    }
    function section(id, title, body) {
      return element('<section class="ii-panel" id="' + id + '"><h2>' + esc(title) + '</h2>' + body + '</section>');
    }

    if (key === 'isaac') {
      root.appendChild(section('ii-sec-biblical', 'Biblical Account of Isaac (KJV)',
        '<p class="ii-lede">Scripture (King James Version) is the primary account. Each item is labeled as Scripture, documented history, or tradition.</p>' +
        '<div class="ii-map-box" id="ii-isaac-map" style="margin-bottom:18px" aria-label="Map of Isaac and his descendants"></div>' +
        cardsHtml(d.isaacAccount, d)));
      var heritage = get('ii-sec-isaac-heritage');
      setHeading(heritage, 'Isaac’s Line: Tribal Banners, Genesis 49 Emblems & Heritage Today');
      root.appendChild(heritage);
    } else if (key === 'ishmael') {
      var ish = section('ii-sec-biblical', 'Birth of Ishmael (KJV)', cardsHtml([d.biblicalAccount[0]], d));
      root.appendChild(ish);
      root.appendChild(get('ii-sec-migration'));
      root.appendChild(section('ii-sec-places', 'Paran, Havilah and Shur', cardsHtml(d.ishmaelPlaces, d)));
      setHeading(today, 'Where Ishmael’s Descendants Are Today',
        'Modern countries containing ancient sites associated with Ishmael’s sons. Place continuity (Petra, Tayma, Dumat al-Jandal) is documented; northern Arab (Adnanite) descent from Ishmael is genealogical tradition.');
      today.querySelector('.ii-action-bar').remove();
      today.querySelector('.ii-callout').remove();
      today.querySelector('.ii-table-wrap').remove();
      today.querySelector('#ii-today-map').setAttribute('aria-label', 'Modern countries associated with Ishmael’s descendants');
      root.appendChild(today);
    } else {
      var islam = get('ii-sec-islam');
      setHeading(islam, 'From the Biblical Account to Islam');
      islam.querySelector('h2').insertAdjacentHTML('afterend',
        '<p class="ii-lede">Scripture traces Isaac’s line through Jacob and Judah to Jesus Christ (Matthew 1:1–16; Galatians 3:16). Ishmael’s line is recorded in Genesis 25:12–18. ' +
        tagHtml('Tradition only', false) + ' Later Arab tradition traces northern Adnanite Arabs to Ishmael through Kedar. ' +
        tagHtml('Documented', false) + ' Islam arose in 7th-century Arabia. These are distinct claims: following Islam does not establish descent from Ishmael.</p>' +
        '<div class="ii-tree" style="margin-bottom:18px">' + tree.querySelector('.ii-tree').innerHTML + '</div>');
      root.appendChild(islam);
      root.appendChild(get('ii-sec-compare'));

      var expansion = section('ii-sec-islam-map', 'Post-632 AD Spread of Islam',
        '<p class="ii-lede">' + tagHtml('Documented', false) + ' Mecca and Medina mark the beginnings of Islam. The dashed lines show the approximate directions of its spread after Muhammad’s death in AD 632, not exact routes.</p>');
      expansion.appendChild(get('ii-today-map'));
      expansion.querySelector('#ii-today-map').setAttribute('aria-label', 'Map of the spread of Islam after AD 632');
      expansion.insertAdjacentHTML('beforeend', '<div class="ii-grid-3" style="margin-top:16px">' + d.islamExpansion.map(function (pt) {
        return '<article class="ii-card"><div class="ii-card-body"><div>' + tagHtml('Documented', false) + '</div><h3>' + esc(pt.name) + '</h3><p>' + esc(pt.detail) + '</p></div></article>';
      }).join('') + '</div>');
      root.appendChild(expansion);

      var pew = section('ii-sec-pew', 'Muslim Population Today — Pew Research Center', '');
      pew.appendChild(today.querySelector('.ii-callout'));
      pew.appendChild(today.querySelector('.ii-table-wrap'));
      root.appendChild(pew);
    }

    tree.id = 'ii-family-tree';
    if (key === 'comparison') {
      tree.remove();
      setHeading(timeline, 'Timeline');
    } else {
      setHeading(timeline, 'Chronological Timeline & Family Tree');
      tree.insertAdjacentHTML('beforeend', '<p class="ii-related-note">See <a href="#layer=' + IDS[key === 'isaac' ? 1 : 0] + '">' +
        esc(PAGES[key === 'isaac' ? 1 : 0].name) + '</a> for the other branch of Abraham’s family.</p>');
    }
    root.appendChild(timeline);
    root.appendChild(get('ii-sec-gallery'));
    root.querySelectorAll('section.ii-panel > h2').forEach(function (h, i) {
      h.textContent = (i + 1) + '. ' + h.textContent.replace(/^\d+\.\s*/, '');
    });
    root.appendChild(element(relatedHtml(d.id)));
    return root.outerHTML;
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

  function presentStudy(d, trigger) {
    if (window.GSLaunchPresentation && typeof window.GSLaunchPresentation.launch === 'function' &&
        window.BibleReader && window.BibleReader.studyPresentation &&
        typeof window.BibleReader.studyPresentation.launchLayer === 'function') {
      return window.GSLaunchPresentation.launch({ id: d.id, title: d.title, bible: { id: d.id } }, trigger);
      }
    if (window.GSLaunchPresentation && typeof window.GSLaunchPresentation.open === 'function') {
    window.GSLaunchPresentation.open({ id: d.id, title: d.title, bible: { id: d.id } });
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
  }

  function mapOptions() {
    return { scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false };
  }

  function refreshMap(map, delay) {
    setTimeout(function () {
      if (!map._mapPane || !document.documentElement.contains(map.getContainer())) return;
      map.invalidateSize({ animate: false });
    }, delay);
  }

  function disposeStudyMaps() {
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    Object.keys(maps).forEach(function (key) {
      var map = maps[key];
      maps[key] = null;
      if (map) {
        try { map.stop(); } catch (e) {}
        try { map.remove(); } catch (e) {}
      }
    });
  }

  function mountStudy(d) {
    var root = document.getElementById('ii-study-root');
    if (!root) return;

    // Clean up prior maps/timers if re-rendered
    disposeStudyMaps();
    var oldPopup = document.getElementById('ii-popup-backdrop');
    if (oldPopup) oldPopup.remove();
    playIndex = 0;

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
      presBtn.addEventListener('click', function () { presentStudy(d, presBtn); });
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
      if (window.BibleReader && typeof window.BibleReader.studyMap === 'function' && window.BibleReader.state &&
          window.BibleReader.state.route === 'layer' && window.BibleReader.state.id === d.id) {
        window.BibleReader.studyMap({ lat: step.lat, lon: step.lon, title: step.title, move: false, focusOnly: true });
      }
      var activeMap = maps.migration || maps.isaac || maps.today;
      if (activeMap && step.lat != null && step.lon != null) {
        activeMap.setView([step.lat, step.lon], 5, { animate: false });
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

    var isaacEl = document.getElementById('ii-isaac-map');
    if (isaacEl) {
      maps.isaac = L.map(isaacEl, mapOptions());
      addDarkTiles(L, maps.isaac);
      var isaacPoints = [];
      d.timeline.forEach(function (step) {
        isaacPoints.push([step.lat, step.lon]);
        L.circleMarker([step.lat, step.lon], { radius: 8, color: '#0b1120', fillColor: '#e2b857', fillOpacity: 0.95, weight: 2 })
          .bindPopup('<strong>' + esc(step.title) + '</strong><br>' + esc(step.place) + ' · ' + esc(step.ref) + '<br>' + esc(step.text))
          .addTo(maps.isaac);
      });
      maps.isaac.fitBounds(isaacPoints, { padding: [30, 30], maxZoom: 8 });
      refreshMap(maps.isaac, 150);
    }

    // Map 1: Migration Map of Ishmael's 12 Sons
    var migEl = document.getElementById('ii-migration-map');
    if (migEl) {
      var m1 = L.map(migEl, mapOptions()).setView([30.4, 38.0], 6);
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
          m1.setView([son.lat, son.lon], 7, { animate: false });
          sonLayers[num].mk.openPopup();
        });
      });

      refreshMap(m1, 150);
    }

    // Map 2: Where Ishmael's Descendants Are Today + Post-632 AD Spread of Islam
    var todayEl = document.getElementById('ii-today-map');
    if (todayEl) {
      var m2 = L.map(todayEl, mapOptions()).setView([29.5, 39.5], 5);
      maps.today = m2;
      addDarkTiles(L, m2);

      var countriesGrp = L.layerGroup();
      var islamGrp = L.layerGroup();
      if (d.page.key === 'comparison') {
        islamGrp.addTo(m2);
        m2.fitBounds(d.islamExpansion.map(function (pt) { return [pt.lat, pt.lon]; }), { padding: [25, 25] });
      } else {
        countriesGrp.addTo(m2);
        if (d.todayCountries.length) {
          m2.fitBounds(d.todayCountries.map(function (c) { return [c.lat, c.lon]; }), { padding: [25, 25], maxZoom: 6 });
        }
      }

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

      refreshMap(m2, 180);
    }

    // Auto-start Play in 2D if opened with &play=1
    if (location.hash.indexOf('play=1') >= 0 && playBtn) {
      playBtn.click();
    }
  }

  async function model(id) {
    var R = window.BibleReader;
    var resolved = resolveId(id) || resolveId(new URLSearchParams(location.hash.slice(1)).get('layer')) || IDS[0];
    var d = viewData(await loadData(), resolved);
    var m = R.newModel();
    m.intro = '';
    m.credit = 'Sources: ' + d.sources.map(function (src) { return src.name; }).join('; ') + '.';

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
      if (step.lat != null && step.lon != null) pts.push([step.lat, step.lon]);
    });
    if (pts.length > 1) {
      R.line(m, pts, 'latlon', '#e2b857', d.title + ' Timeline');
    }

    m.top = relatedHtml(d.id);
    m.custom = buildHtml(d);
    m.mount = function () { mountStudy(d); };
    return m;
  }

  function cardId(card) {
    var explicit = card.getAttribute('data-gbh-card');
    if (owns(explicit)) return explicit;
    var links = card.tagName === 'A' ? [card] : Array.from(card.querySelectorAll('a[href*="#layer="]'));
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href') || '';
      var at = href.indexOf('#');
      if (at < 0) continue;
      var id = new URLSearchParams(href.slice(at + 1)).get('layer');
      if (owns(id)) return id;
    }
    return null;
  }

  // Keep the top-bar classification correct even if an older navigation script is cached.
  function placeInNavigation(groups, catalog) {
    if (!Array.isArray(groups)) return groups;
    var found = {};
    groups.forEach(function (g) {
      (g.sections || []).forEach(function (sec) {
        sec.items = (sec.items || []).filter(function (it) {
          if (IDS.indexOf(it.id) < 0) return true;
          if (!found[it.id]) found[it.id] = { id: it.id, label: it.label, href: '#layer=' + encodeURIComponent(it.id) };
          return false;
        });
      });
    });
    function put(groupId, label, ids) {
      var g = groups.filter(function (x) { return x.id === groupId; })[0];
      if (!g) {
        g = { id: groupId, label: label, sections: [] };
        groups.push(g);
      }
      var sec = g.sections[0];
      if (!sec) {
        sec = { label: label, href: null, hideLabel: true, items: [] };
        g.sections.push(sec);
      }
      var items = ids.map(function (id) {
        return found[id] || (catalog && catalog.layers && catalog.layers[id] ?
          { id: id, label: catalog.layers[id].name, href: '#layer=' + encodeURIComponent(id) } : null);
      }).filter(Boolean);
      sec.items = items.concat(sec.items || []);
    }
    put('people', 'People & Events', IDS);
    put('journeys', 'Journeys', [IDS[1]]);
    return groups.filter(function (g) {
      return (g.sections || []).some(function (sec) { return (sec.items || []).length; });
    });
  }

  function registerNavigation() {
    var nav = window.GSCategoryNav;
    if (!nav || typeof nav.bible !== 'function' || nav.__iiPlacement) return;
    nav.__iiPlacement = true;
    var original = nav.bible;
    nav.bible = function (catalog) {
      var groups = original.apply(this, arguments);
      if (!groups || !catalog || !catalog.layers || !IDS.some(function (id) { return !!catalog.layers[id]; })) return groups;
      return placeInNavigation(groups, catalog);
    };
  }

  function placeHomeCards(root) {
    var R = window.BibleReader;
    if (!R || typeof R.feature !== 'function' || !R.catalog || !R.catalog.layers) return;
    var sections = Array.from(root.querySelectorAll('section.home-section'));
    function title(sec) {
      var h = sec.querySelector(':scope > .section-head > h2');
      return h ? h.textContent.trim() : '';
    }
    sections.forEach(function (sec) {
      if (title(sec) !== 'Featured Prophecy Studies') return;
      sec.querySelectorAll('.feature').forEach(function (c) { if (cardId(c)) c.remove(); });
      sec.querySelectorAll('.ii-mobile-group').forEach(function (g) { if (!g.children.length) g.remove(); });
    });
    if (!R.state || R.state.route !== 'home') return;
    var target = sections.filter(function (sec) { return title(sec) === 'People & Events'; })[0] ||
      sections.filter(function (sec) { return title(sec) === 'People, Atlas & Archaeology'; })[0];
    if (!target || target.querySelector('#ii-home-people')) return;
    if (!IDS.every(function (id) { return !!R.catalog.layers[id]; })) return;
    var grid = document.createElement('div');
    grid.id = 'ii-home-people';
    grid.className = 'features ii-home-people';
    grid.innerHTML = IDS.map(function (id) { return R.feature(id); }).join('');
    var head = target.querySelector(':scope > .section-head');
    if (head) head.insertAdjacentElement('afterend', grid);
    else target.appendChild(grid);
  }

  /* Each card opens its own full page. No "Read study" button. */
  function enhanceCards(root) {
    if (!root) return;
    placeHomeCards(root);
    var groups = [];
    root.querySelectorAll('.feature').forEach(function (card) {
      var id = cardId(card);
      if (!id) return;
      if (id === STUDY_ID) { card.remove(); return; }
      var parent = card.parentElement;
      if (parent && groups.indexOf(parent) < 0) groups.push(parent);
      if (card.dataset.iiEnhanced === id) return;
      card.dataset.iiEnhanced = id;
      card.dataset.iiCardId = id;
      card.classList.add('ii-card-feature');
      card.querySelectorAll('.read-more, a, span, button').forEach(function (rm) {
        if (/^\s*Read study/i.test(rm.textContent || '')) rm.remove();
      });
      card.addEventListener('click', function (e) {
        if (e.target.closest('button, a')) return;
        location.hash = '#layer=' + encodeURIComponent(id);
      });
      function present(e) {
        e.preventDefault();
        e.stopPropagation();
        var trigger = e.currentTarget;
        var R = window.BibleReader;
        if (window.GSLaunchPresentation && typeof window.GSLaunchPresentation.launch === 'function' &&
            R && R.studyPresentation && typeof R.studyPresentation.launchLayer === 'function') {
          window.GSLaunchPresentation.launch({ id: id, title: pageMeta(id).name, bible: { id: id } }, trigger);
          return;
        }
        loadData().then(function (d) { presentStudy(viewData(d, id), trigger); });
      }
      var existingRow = card.querySelector('.feature-actions, .card-actions, .ii-card-actions');
      if (existingRow) {
        if (!/Launch Presentation/i.test(card.textContent || '')) {
          var pBtn = document.createElement('button');
          pBtn.type = 'button';
          pBtn.className = 'ii-btn';
          pBtn.setAttribute('data-ii-card', 'present');
          pBtn.textContent = '📺 Launch Presentation';
          pBtn.addEventListener('click', present);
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
        if (act === '2d') location.hash = '#layer=' + encodeURIComponent(id) + '&play=1';
        else if (act === '3d') location.href = '/app/globe/?layer=' + encodeURIComponent(id);
        else if (act === 'present') present(e);
      });
      body.appendChild(row);
    });

    // Restore mobile-only groups when the viewport becomes wider.
    var mobile = window.matchMedia && window.matchMedia('(max-width: 800px)').matches;
    if (!mobile) {
      root.querySelectorAll('.ii-mobile-group').forEach(function (wrapper) {
        var original = wrapper.nextElementSibling;
        if (original && original.classList.contains('features')) {
          var first = original.firstElementChild;
          Array.from(wrapper.children).forEach(function (c) { original.insertBefore(c, first); });
          if (groups.indexOf(original) < 0) groups.push(original);
        }
        wrapper.remove();
      });
    }

    // Keep the three cards first and adjacent even if other studies reorder the catalog.
    groups.forEach(function (group) {
      if (!group.classList.contains('features')) return;
      var own = IDS.map(function (id) {
        return Array.from(group.children).filter(function (c) { return c.dataset.iiCardId === id; })[0];
      }).filter(Boolean);
      if (own.length !== IDS.length) return;
      own.forEach(function (c, i) {
        if (group.children[i] !== c) group.insertBefore(c, group.children[i] || null);
      });
      own.forEach(function (c) {
        c.querySelectorAll('img').forEach(function (im) { im.loading = 'eager'; });
      });
      if (mobile && group.parentElement) {
        // Show all three related cards on phones; other studies keep their swipe row.
        var wrapper = document.createElement('div');
        wrapper.className = 'ii-mobile-group';
        group.parentElement.insertBefore(wrapper, group);
        own.forEach(function (c) { wrapper.appendChild(c); });
      }
    });
  }

  if (window.matchMedia) {
    var mobileQuery = window.matchMedia('(max-width: 800px)');
    var onMobileChange = function () { enhanceCards(document.getElementById('main')); };
    if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', onMobileChange);
    else if (mobileQuery.addListener) mobileQuery.addListener(onMobileChange);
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
      if (owns(id)) return model(id);
      return special ? special.apply(this, arguments) : Promise.resolve(null);
    };
  }

  document.addEventListener('DOMContentLoaded', function () {
    registerWithReader();
    registerNavigation();
    var mainEl = document.getElementById('main');
    if (!mainEl) return;
    enhanceCards(mainEl);
    new MutationObserver(function () {
      if (!document.getElementById('ii-study-root') && (maps.migration || maps.today || maps.isaac || playTimer)) {
        disposeStudyMaps();
      }
      enhanceCards(mainEl);
    })
      .observe(mainEl, { childList: true, subtree: true });
  });

  window.GsIshmaelIsaac = {
    id: STUDY_ID,
    ids: IDS.slice(),
    redirectLegacy: redirectLegacy,
    addTo: addTo,
    owns: owns,
    model: model,
    openPopup: openPopup
  };
})();
