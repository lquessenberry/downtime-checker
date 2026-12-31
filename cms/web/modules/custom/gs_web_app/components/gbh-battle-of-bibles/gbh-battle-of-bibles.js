(function () {
  'use strict';

  var DEFAULT_LAYER_ID = 'bch-battle-of-bibles';
  var DEFAULT_CATEGORY = 'bible-era-7';
  var DEFAULT_RED = '#f54040';

  function cfg() {
    var ds = window.drupalSettings && window.drupalSettings.gsBattleOfBibles;
    return ds && typeof ds === 'object' ? ds : {};
  }

  function layerId() {
    return cfg().layerId || DEFAULT_LAYER_ID;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMarkedVerse(raw) {
    if (!raw) {
      return '<span class="gbh-bob-absent">Not in this translation’s main text (often noted in a footnote).</span>';
    }
    var out = '';
    var i = 0;
    while (i < raw.length) {
      var ch = raw[i];
      if (ch === '{') {
        out += '<span class="gbh-bob-red">';
      } else if (ch === '}') {
        out += '</span>';
      } else if (ch === '[') {
        out += '<mark class="gbh-bob-diff">';
      } else if (ch === ']') {
        out += '</mark>';
      } else {
        out += esc(ch);
      }
      i += 1;
    }
    return out;
  }

  function catLabel(c) {
    if (c === 'whole') return 'Whole verse';
    if (c === 'phrase') return 'Omitted phrase';
    return 'Wording / meaning';
  }

  function groupLabel(g) {
    if (g === 'early') return 'Early Copies';
    if (g === 'manuscripts') return 'Key Manuscripts';
    if (g === 'translations') return 'Major Translations';
    return 'All Places';
  }

  var dataPromise = null;
  function loadData() {
    if (!dataPromise) {
      var url = cfg().dataUrl || '/app/battle-of-bibles.json';
      dataPromise = fetch(url, { credentials: 'same-origin' })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .catch(function (err) {
          dataPromise = null;
          throw err;
        });
    }
    return dataPromise;
  }

  function addTo(cat) {
    if (!cat || !cat.layers || !Array.isArray(cat.categories)) return;
    var s = cfg();
    var id = layerId();
    var parentId = s.category || DEFAULT_CATEGORY;
    if (!cat.layers[id]) {
      cat.layers[id] = {
        id: id,
        name: s.title || 'The Battle of the Bibles',
        desc: s.subtitle || 'How the Bible was copied, preserved and translated, and why different translations sometimes read differently.',
        category: parentId,
        thumb: s.thumb || ''
      };
    }
    var homeId = 'bible-battle-of-bibles';
    var own = cat.categories.find(function (c) { return c.id === homeId; });
    if (!own) {
      own = { id: homeId, label: s.title || 'The Battle of the Bibles', layers: [], thumb: s.thumb || '' };
      var at = cat.categories.findIndex(function (c) { return c.id === parentId; });
      cat.categories.splice(at < 0 ? cat.categories.length : at + 1, 0, own);
    }
    if (own.layers.indexOf(id) === -1) own.layers.push(id);
    cat.layers[id].category = homeId;
    var target = cat.categories.find(function (c) { return c.id === parentId; });
    if (target && Array.isArray(target.layers) && target.layers.indexOf(id) === -1) {
      target.layers.push(id);
    }
  }

  function owns(id) {
    return id === layerId();
  }

  function buildPresentationEntries(data) {
    var cards = Array.isArray(data.cards) ? data.cards : [];
    var redColor = data.wordsOfChristColor || DEFAULT_RED;
    return cards.map(function (c, idx) {
      var html = '<p>' + esc(c.intro || c.desc || '') + '</p>'
        + '<div class="compare">'
        + '<div><b>Traditional / Received Text View</b><p>' + esc(c.view1 || '') + '</p></div>'
        + '<div><b>Critical-Text / Modern Scholarship View</b><p>' + esc(c.view2 || '') + '</p></div>'
        + '</div>';
      if (c.id === 'bob-card-09' && Array.isArray(data.verses) && data.verses.length) {
        var sample = data.verses.find(function (v) { return v.ref === 'Matthew 18:11'; }) || data.verses[0];
        html += '<p class="gbh-bob-pres-quote"><b>' + esc(sample.ref) + ' (KJV):</b> ' + formatMarkedVerse(sample.kjv) + '</p>';
      }
      var imgs = c.picture ? [{ src: c.picture, title: c.title, caption: c.desc }] : [];
      return {
        title: (idx + 1) + '. ' + c.title,
        date: c.date || '',
        section: 'The Battle of the Bibles',
        desc: c.desc || '',
        html: html,
        images: imgs,
        lat: typeof c.lat === 'number' ? c.lat : undefined,
        lon: typeof c.lon === 'number' ? c.lon : undefined
      };
    });
  }

  function buildMapPins(data) {
    var places = Array.isArray(data.places) ? data.places : [];
    return places.map(function (p) {
      return {
        title: p.name,
        lat: p.lat,
        lon: p.lon,
        desc: groupLabel(p.group) + ' — ' + p.detail,
        group: p.group
      };
    });
  }

  function renderCardDetail(card) {
    var sourcesHtml = '';
    if (Array.isArray(card.sources) && card.sources.length) {
      sourcesHtml = '<div class="gbh-bob-sources"><strong>Historical references:</strong><ul>'
        + card.sources.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('')
        + '</ul></div>';
    }
    return '<div class="gbh-bob-detail-grid">'
      + '<img class="gbh-bob-detail-img" src="' + esc(card.picture) + '" alt="' + esc(card.title) + '" loading="lazy">'
      + '<div>'
      + '<div class="gbh-bob-detail-meta">Part ' + esc(card.order) + (card.date ? ' · ' + esc(card.date) : '') + '</div>'
      + '<h4>' + esc(card.title) + '</h4>'
      + '<p class="gbh-bob-detail-intro">' + esc(card.intro) + '</p>'
      + '<div class="gbh-bob-views">'
      + '<div class="gbh-bob-view"><h5>Traditional / Received Text View</h5><p>' + esc(card.view1) + '</p></div>'
      + '<div class="gbh-bob-view"><h5>Critical-Text / Modern View</h5><p>' + esc(card.view2) + '</p></div>'
      + '</div>'
      + sourcesHtml
      + '</div></div>';
  }

  function renderVerseCompare(v) {
    if (!v) {
      return '<p class="gbh-bob-section-note">No matching verse found. Try searching by book name (e.g. Matthew, John, Acts, 1 Timothy).</p>';
    }
    var nivCol = '';
    if (v.niv) {
      var nivBody = v.niv.text ? formatMarkedVerse(v.niv.text) : '<span class="gbh-bob-absent">Omitted from main text.</span>';
      var nivFoot = v.niv.footnote ? '<p class="gbh-bob-compare-note"><em>NIV footnote:</em> ' + esc(v.niv.footnote) + '</p>' : '';
      nivCol = '<div class="gbh-bob-col gbh-bob-col-niv">'
        + '<div class="gbh-bob-col-label">New International Version (NIV®)</div>'
        + '<p class="gbh-bob-verse-text">' + nivBody + '</p>'
        + nivFoot
        + '</div>';
    }
    return '<div class="gbh-bob-compare-head">'
      + '<h4 class="gbh-bob-compare-ref">' + esc(v.ref) + ' — ' + esc(v.topic) + '</h4>'
      + '<span class="gbh-bob-badge">' + esc(catLabel(v.cat)) + ' · ' + esc(v.kind) + '</span>'
      + '</div>'
      + '<div class="gbh-bob-cols">'
      + '<div class="gbh-bob-col">'
      + '<div class="gbh-bob-col-label">King James Version (KJV · Received Text)</div>'
      + '<p class="gbh-bob-verse-text">' + formatMarkedVerse(v.kjv) + '</p>'
      + '</div>'
      + '<div class="gbh-bob-col">'
      + '<div class="gbh-bob-col-label">Berean Standard Bible (BSB · Critical Text)</div>'
      + '<p class="gbh-bob-verse-text">' + formatMarkedVerse(v.bsb) + '</p>'
      + '</div>'
      + nivCol
      + '</div>'
      + '<p class="gbh-bob-compare-note"><strong>Why they differ:</strong> ' + esc(v.note) + '</p>';
  }

  function mountInteractive(root, data) {
    if (!root) return;
    var redColor = data.wordsOfChristColor || cfg().wordsOfChristColor || DEFAULT_RED;
    root.style.setProperty('--gs-words-of-christ', redColor);

    var cards = Array.isArray(data.cards) ? data.cards : [];
    var verses = Array.isArray(data.verses) ? data.verses : [];
    var timeline = Array.isArray(data.timeline) ? data.timeline : [];
    var places = Array.isArray(data.places) ? data.places : [];

    var selectedCardId = cards[0] ? cards[0].id : '';
    var selectedVerseId = verses[1] ? verses[1].id : (verses[0] ? verses[0].id : '');
    var verseFilter = 'all';
    var verseQuery = '';
    var placeFilter = 'all';

    var detailEl = root.querySelector('[data-bob-detail]');
    var cardEls = Array.prototype.slice.call(root.querySelectorAll('[data-bob-card]'));
    var compareEl = root.querySelector('[data-bob-compare]');
    var verseListEl = root.querySelector('[data-bob-verse-list]');
    var searchInput = root.querySelector('[data-bob-search]');
    var filterBtns = Array.prototype.slice.call(root.querySelectorAll('[data-bob-vfilter]'));
    var placeBtns = Array.prototype.slice.call(root.querySelectorAll('[data-bob-pfilter]'));
    var placesWrap = root.querySelector('[data-bob-places]');
    var tabBtns = Array.prototype.slice.call(root.querySelectorAll('[data-bob-jump]'));

    function panMap(lat, lon) {
      if (typeof lat !== 'number' || typeof lon !== 'number') return;
      var R = window.BibleReader;
      if (R && R.map && typeof R.map.setView === 'function') {
        try { R.map.setView([lat, lon], 6, { animate: true }); } catch (e) {}
      }
    }

    function selectCard(id, scrollToDetail) {
      var card = cards.find(function (c) { return c.id === id; }) || cards[0];
      if (!card) return;
      selectedCardId = card.id;
      cardEls.forEach(function (btn) {
        btn.classList.toggle('is-selected', btn.getAttribute('data-bob-card') === card.id);
      });
      if (detailEl) {
        detailEl.innerHTML = renderCardDetail(card);
        if (scrollToDetail) {
          detailEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
      panMap(card.lat, card.lon);
    }

    function filteredVerses() {
      var q = verseQuery.trim().toLowerCase();
      return verses.filter(function (v) {
        if (verseFilter !== 'all' && v.cat !== verseFilter) return false;
        if (!q) return true;
        return (v.ref + ' ' + v.topic + ' ' + v.note).toLowerCase().indexOf(q) !== -1;
      });
    }

    function renderVerseList() {
      var list = filteredVerses();
      if (!list.some(function (v) { return v.id === selectedVerseId; })) {
        selectedVerseId = list[0] ? list[0].id : '';
      }
      var active = list.find(function (v) { return v.id === selectedVerseId; }) || null;
      if (compareEl) compareEl.innerHTML = renderVerseCompare(active);
      if (!verseListEl) return;
      verseListEl.innerHTML = list.map(function (v) {
        var isAct = v.id === selectedVerseId ? ' is-active' : '';
        return '<button type="button" class="gbh-bob-verse-btn' + isAct + '" data-bob-vid="' + esc(v.id) + '">'
          + '<strong>' + esc(v.ref) + '</strong>'
          + '<span>' + esc(v.topic) + '</span>'
          + '</button>';
      }).join('');
      Array.prototype.slice.call(verseListEl.querySelectorAll('[data-bob-vid]')).forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedVerseId = btn.getAttribute('data-bob-vid') || '';
          renderVerseList();
        });
      });
    }

    function renderPlaces() {
      if (!placesWrap) return;
      var list = placeFilter === 'all' ? places : places.filter(function (p) { return p.group === placeFilter; });
      placesWrap.innerHTML = list.map(function (p) {
        return '<button type="button" class="gbh-bob-place" data-lat="' + esc(p.lat) + '" data-lon="' + esc(p.lon) + '">'
          + '<strong>' + esc(p.name) + '</strong>'
          + '<span>' + esc(p.detail) + '</span>'
          + '</button>';
      }).join('');
      Array.prototype.slice.call(placesWrap.querySelectorAll('.gbh-bob-place')).forEach(function (btn) {
        btn.addEventListener('click', function () {
          panMap(parseFloat(btn.getAttribute('data-lat')), parseFloat(btn.getAttribute('data-lon')));
        });
      });
    }

    cardEls.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cid = btn.getAttribute('data-bob-card') || '';
        selectCard(cid, true);
        if (cid === 'bob-card-09') {
          var vsec = root.querySelector('#bob-verses');
          if (vsec) vsec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        verseQuery = searchInput.value || '';
        renderVerseList();
      });
    }

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        verseFilter = btn.getAttribute('data-bob-vfilter') || 'all';
        filterBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        renderVerseList();
      });
    });

    placeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        placeFilter = btn.getAttribute('data-bob-pfilter') || 'all';
        placeBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        renderPlaces();
      });
    });

    Array.prototype.slice.call(root.querySelectorAll('[data-bob-tl-card]')).forEach(function (item) {
      item.addEventListener('click', function () {
        var cid = item.getAttribute('data-bob-tl-card') || '';
        var lat = parseFloat(item.getAttribute('data-lat'));
        var lon = parseFloat(item.getAttribute('data-lon'));
        selectCard(cid, false);
        if (!isNaN(lat) && !isNaN(lon)) panMap(lat, lon);
      });
    });

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('data-bob-jump');
        tabBtns.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        var el = targetId ? root.querySelector('#' + targetId) : null;
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    selectCard(selectedCardId, false);
    renderVerseList();
    renderPlaces();
  }

  function buildCustomHtml(data) {
    var cards = Array.isArray(data.cards) ? data.cards : [];
    var timeline = Array.isArray(data.timeline) ? data.timeline : [];
    var redColor = data.wordsOfChristColor || cfg().wordsOfChristColor || DEFAULT_RED;

    var cardsHtml = cards.map(function (c) {
      return '<button type="button" class="gbh-bob-card" data-bob-card="' + esc(c.id) + '">'
        + '<div class="gbh-bob-card-media">'
        + '<img src="' + esc(c.picture) + '" alt="' + esc(c.title) + '" loading="lazy">'
        + '<span class="gbh-bob-card-num">' + esc(c.order) + '</span>'
        + '</div>'
        + '<div class="gbh-bob-card-body">'
        + '<h4 class="gbh-bob-card-title">' + esc(c.title) + '</h4>'
        + '<p class="gbh-bob-card-desc">' + esc(c.desc) + '</p>'
        + '</div>'
        + '</button>';
    }).join('');

    var tlHtml = timeline.map(function (t) {
      return '<li class="gbh-bob-tl-item" tabindex="0" data-bob-tl-card="' + esc(t.card) + '" data-lat="' + esc(t.lat) + '" data-lon="' + esc(t.lon) + '">'
        + '<div class="gbh-bob-tl-date">' + esc(t.date) + '</div>'
        + '<div class="gbh-bob-tl-title">' + esc(t.title) + '</div>'
        + '<p class="gbh-bob-tl-detail">' + esc(t.detail) + '</p>'
        + '</li>';
    }).join('');

    return '<section class="gbh-bob" data-bob-root data-words-of-christ-color="' + esc(redColor) + '">'
      + '<header class="gbh-bob-hero">'
      + '<p class="gbh-bob-kicker">Bible History · Manuscripts &amp; Translations</p>'
      + '<h2 class="gbh-bob-title">' + esc(data.title || 'The Battle of the Bibles') + '</h2>'
      + '<p class="gbh-bob-sub">' + esc(data.subtitle || '') + '</p>'
      + '<div class="gbh-bob-tabs">'
      + '<button type="button" class="gbh-bob-tab is-active" data-bob-jump="bob-cards">11 Topics</button>'
      + '<button type="button" class="gbh-bob-tab" data-bob-jump="bob-verses">Compare 37 Verses</button>'
      + '<button type="button" class="gbh-bob-tab" data-bob-jump="bob-timeline">Chronological Timeline</button>'
      + '<button type="button" class="gbh-bob-tab" data-bob-jump="bob-places">21 Historic Places</button>'
      + '</div>'
      + '</header>'

      + '<section class="gbh-bob-section" id="bob-cards">'
      + '<div class="gbh-bob-section-head"><h3>Explore the Story</h3><p class="gbh-bob-section-note">Select any card to read both views side by side.</p></div>'
      + '<div class="gbh-bob-cards">' + cardsHtml + '</div>'
      + '<div class="gbh-bob-detail" data-bob-detail></div>'
      + '</section>'

      + '<section class="gbh-bob-section" id="bob-verses">'
      + '<div class="gbh-bob-section-head"><h3>Compare the Verses (KJV · BSB · NIV)</h3><p class="gbh-bob-section-note">Christ’s words appear in red; differing phrases are highlighted.</p></div>'
      + '<div class="gbh-bob-controls">'
      + '<input type="search" class="gbh-bob-search" data-bob-search placeholder="Search book, verse, or topic (e.g. Matthew 18:11, 1 Timothy 3:16)…" aria-label="Search compared verses">'
      + '<div class="gbh-bob-filters">'
      + '<button type="button" class="gbh-bob-chip is-active" data-bob-vfilter="all">All (37)</button>'
      + '<button type="button" class="gbh-bob-chip" data-bob-vfilter="whole">Whole verses (16)</button>'
      + '<button type="button" class="gbh-bob-chip" data-bob-vfilter="phrase">Omitted phrases (11)</button>'
      + '<button type="button" class="gbh-bob-chip" data-bob-vfilter="meaning">Wording differences (10)</button>'
      + '</div>'
      + '</div>'
      + '<div class="gbh-bob-compare" data-bob-compare></div>'
      + '<div class="gbh-bob-verse-list" data-bob-verse-list></div>'
      + '<p class="gbh-bob-copyright">' + esc(data.nivNotice || '') + '</p>'
      + '</section>'

      + '<section class="gbh-bob-section" id="bob-timeline">'
      + '<div class="gbh-bob-section-head"><h3>Chronological Timeline</h3><p class="gbh-bob-section-note">Click any milestone to jump to its topic and map location.</p></div>'
      + '<ol class="gbh-bob-timeline">' + tlHtml + '</ol>'
      + '</section>'

      + '<section class="gbh-bob-section" id="bob-places">'
      + '<div class="gbh-bob-section-head"><h3>Where the Story Happened</h3><p class="gbh-bob-section-note">Filter the 21 historic sites and click any city to pan the map.</p></div>'
      + '<div class="gbh-bob-filters">'
      + '<button type="button" class="gbh-bob-chip is-active" data-bob-pfilter="all">All Places (21)</button>'
      + '<button type="button" class="gbh-bob-chip" data-bob-pfilter="early">Early Copies (8)</button>'
      + '<button type="button" class="gbh-bob-chip" data-bob-pfilter="manuscripts">Key Manuscripts (6)</button>'
      + '<button type="button" class="gbh-bob-chip" data-bob-pfilter="translations">Major Translations (7)</button>'
      + '</div>'
      + '<div class="gbh-bob-places" data-bob-places></div>'
      + '</section>'
      + '</section>';
  }

  function model() {
    return loadData().then(function (data) {
      return {
        custom: buildCustomHtml(data),
        entries: buildPresentationEntries(data),
        pins: buildMapPins(data),
        lines: [],
        shapes: [],
        mount: function () {
          var root = document.querySelector('[data-bob-root]');
          mountInteractive(root, data);
        }
      };
    });
  }

  window.GsBattleOfBibles = {
    homeCategory: 'bible-battle-of-bibles',
    addTo: addTo,
    owns: owns,
    model: model,
    loadData: loadData,
    formatMarkedVerse: formatMarkedVerse
  };
})();
