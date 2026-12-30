/* Global Bible History — KJV Study Reader SDC.
 * Rebuilds all features of the KJV Bible Search desktop tool natively in the
 * globalbiblehistory.app theme. No inline CSS/JS; uses /app/kjv-study/* API. */
(function () {
  'use strict';

  var WORD_RE = /[A-Za-z']+/g;
  var STRONGS_XREF_RE = /\b([HG]\d+)\b/g;

  var WOC_BOOK_MAP = {
    'Revelation of John': 'Revelation',
    'I Corinthians': '1 Corinthians',
    'II Corinthians': '2 Corinthians',
    'I Samuel': '1 Samuel',
    'II Samuel': '2 Samuel',
    'I Kings': '1 Kings',
    'II Kings': '2 Kings',
    'I Chronicles': '1 Chronicles',
    'II Chronicles': '2 Chronicles',
    'I Thessalonians': '1 Thessalonians',
    'II Thessalonians': '2 Thessalonians',
    'I Timothy': '1 Timothy',
    'II Timothy': '2 Timothy',
    'I Peter': '1 Peter',
    'II Peter': '2 Peter',
    'I John': '1 John',
    'II John': '2 John',
    'III John': '3 John'
  };

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function settingsObj() {
    var ds = window.drupalSettings || {};
    var cfg = ds.gsKjvStudy || {};
    var woc = ds.gsWordsOfChrist || {};
    var assetBase = (ds.gsWebApp || {}).assetBase || '/modules/custom/gs_web_app/assets/globalbiblehistory/';
    var color = /^#[0-9a-f]{6}$/i.test(woc.color || '')
      ? woc.color
      : (/^#[0-9a-f]{6}$/i.test(cfg.wordsOfChristColor || '') ? cfg.wordsOfChristColor : '#f54040');
    return {
      apiBase: cfg.apiBase || '/app/kjv-study',
      wordsOfChristColor: color,
      wordsOfChristData: woc.data || cfg.wordsOfChristData || (assetBase + 'data/words-of-christ.json'),
      defaultBook: cfg.defaultBook || 'Genesis',
      defaultChapter: Number(cfg.defaultChapter) || 1
    };
  }

  // Words of Christ red-letter loader (uses window.GsWordsOfChrist when present,
  // otherwise loads words-of-christ.json directly).
  var wocData = null;
  var wocPromise = null;

  function loadWordsOfChrist(url) {
    if (wocData) return Promise.resolve(wocData);
    if (wocPromise) return wocPromise;
    wocPromise = fetch(url)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (doc) {
        wocData = doc && doc.books ? doc.books : {};
        return wocData;
      })
      .catch(function () {
        wocData = {};
        return wocData;
      });
    return wocPromise;
  }

  /**
   * Computes character ranges [start, end] of Words of Christ in a verse text.
   * Uses the word-index ranges stored in words-of-christ.json.
   */
  function christRangesForVerse(bookName, chapter, verse, text) {
    if (!wocData) return [];
    var wocBook = WOC_BOOK_MAP[bookName] || bookName;
    var bookEntries = wocData[wocBook];
    if (!bookEntries) return [];
    var entry = bookEntries[chapter + ':' + verse];
    if (!entry) return [];
    var wordRange = entry[1];
    if (!wordRange) {
      return [[0, text.length]];
    }
    var tokens = [];
    var re = /[A-Za-z]+/g;
    var m;
    while ((m = re.exec(text)) !== null) {
      tokens.push({ a: m.index, b: m.index + m[0].length });
    }
    if (!tokens.length) return [];
    var startIdx = Math.max(0, wordRange[0]);
    var endIdx = Math.min(tokens.length, wordRange[1]);
    if (startIdx >= endIdx) return [];
    return [[tokens[startIdx].a, tokens[endIdx - 1].b]];
  }

  /**
   * Wraps clickable English words AND optional search highlights AND red-letter spans.
   */
  function renderInteractiveVerseHtml(text, opts) {
    opts = opts || {};
    var redRanges = opts.redRanges || [];
    var highlightTerms = opts.highlightTerms || [];
    var wholeWord = opts.wholeWord !== false;
    var caseSensitive = !!opts.caseSensitive;
    var section = opts.section || 'OT';

    function isRed(pos) {
      for (var i = 0; i < redRanges.length; i++) {
        if (pos >= redRanges[i][0] && pos < redRanges[i][1]) return true;
      }
      return false;
    }

    function isMatch(word) {
      if (!highlightTerms.length) return false;
      var w = caseSensitive ? word : word.toLowerCase();
      for (var i = 0; i < highlightTerms.length; i++) {
        var t = caseSensitive ? highlightTerms[i] : highlightTerms[i].toLowerCase();
        if (wholeWord ? (w === t) : (w.indexOf(t) !== -1)) return true;
      }
      return false;
    }

    var out = '';
    var last = 0;
    var re = new RegExp(WORD_RE.source, 'g');
    var m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) {
        var gap = text.slice(last, m.index);
        out += isRed(last) ? ('<span class="gbh-woc">' + esc(gap) + '</span>') : esc(gap);
      }
      var word = m[0];
      var cls = 'kjv-word';
      if (isRed(m.index)) cls += ' gbh-woc';
      if (isMatch(word)) cls += ' is-match';
      out += '<span class="' + cls + '" role="button" tabindex="0" data-kjv-word="' + esc(word) + '" data-kjv-section="' + esc(section) + '">' + esc(word) + '</span>';
      last = m.index + word.length;
    }
    if (last < text.length) {
      var tail = text.slice(last);
      out += isRed(last) ? ('<span class="gbh-woc">' + esc(tail) + '</span>') : esc(tail);
    }
    return out;
  }

  /**
   * Makes English words inside rendered Matthew Henry HTML clickable.
   */
  function makeCommentaryWordsClickable(container, section) {
    var walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    var nodes = [];
    var n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue && /[A-Za-z]{2,}/.test(n.nodeValue)) {
        nodes.push(n);
      }
    }
    nodes.forEach(function (textNode) {
      var s = textNode.nodeValue;
      var frag = document.createDocumentFragment();
      var last = 0;
      var re = new RegExp(WORD_RE.source, 'g');
      var m;
      while ((m = re.exec(s)) !== null) {
        if (m.index > last) {
          frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        }
        var sp = document.createElement('span');
        sp.className = 'kjv-word';
        sp.setAttribute('role', 'button');
        sp.setAttribute('tabindex', '0');
        sp.dataset.kjvWord = m[0];
        sp.dataset.kjvSection = section || 'OT';
        sp.textContent = m[0];
        frag.appendChild(sp);
        last = m.index + m[0].length;
      }
      if (last < s.length) {
        frag.appendChild(document.createTextNode(s.slice(last)));
      }
      if (textNode.parentNode) {
        textNode.parentNode.replaceChild(frag, textNode);
      }
    });
  }

  function renderStrongsCard(entry) {
    var deriv = esc(entry.derivation || '').replace(STRONGS_XREF_RE, '<button type="button" class="kjv-strongs-xref" data-strongs-jump="$1">$1</button>');
    var html = '<article class="kjv-strongs-card">'
      + '<div class="kjv-strongs-head">'
      + '<button type="button" class="kjv-strongs-id" data-strongs-jump="' + esc(entry.id) + '">' + esc(entry.id) + '</button>'
      + '<span class="kjv-lang-badge">' + esc(entry.language) + '</span>'
      + (entry.lemma ? '<span class="kjv-lemma">' + esc(entry.lemma) + '</span>' : '')
      + (entry.translit ? '<span class="kjv-translit">' + esc(entry.translit) + '</span>' : '')
      + '</div>';
    if (entry.pronunciation) {
      html += '<p class="kjv-strongs-meta"><strong>Pronunciation:</strong> ' + esc(entry.pronunciation) + '</p>';
    }
    if (entry.derivation) {
      html += '<p class="kjv-strongs-meta"><strong>Derivation:</strong> ' + deriv + '</p>';
    }
    if (entry.strongs_def) {
      html += '<p class="kjv-strongs-meta"><strong>Definition:</strong> ' + esc(entry.strongs_def) + '</p>';
    }
    if (entry.kjv_def) {
      html += '<p class="kjv-strongs-meta"><strong>KJV Renderings:</strong> ' + esc(entry.kjv_def) + '</p>';
    }
    html += '</article>';
    return html;
  }

  function renderWebsterCard(entry, truncated, onOpenFull) {
    var html = '<article class="kjv-webster-card">'
      + '<h4 class="kjv-webster-head">' + esc(entry.word) + '</h4>'
      + '<p class="kjv-webster-def">' + esc(entry.definition) + '</p>';
    if (truncated && onOpenFull) {
      html += '<div class="kjv-detail-actions"><button type="button" class="kjv-btn kjv-btn-sm" data-dict-full="' + esc(entry.word) + '">Read full Webster 1828 article in Dictionary →</button></div>';
    }
    html += '</article>';
    return html;
  }

  function shortCategory(cat) {
    var s = String(cat || 'Study').split('·')[0].trim();
    return s.length > 26 ? s.slice(0, 24) + '…' : s;
  }

  function renderSitePill(item) {
    return '<a class="kjv-site-pill" href="' + esc(item.href) + '" data-site-layer="' + esc(item.layerId) + '" title="' + esc(item.category + ' — ' + item.title + ' (' + item.ref + ')') + '">'
      + '<span class="kjv-site-pill-cat">' + esc(shortCategory(item.category)) + '</span> '
      + '<span class="kjv-site-pill-title">' + esc(item.title) + '</span>'
      + '</a>';
  }

  function renderSiteLinkGroup(items, maxVisible, labelText, wrapperClass, labelClass) {
    if (!items || !items.length) return '';
    var shown = items.slice(0, maxVisible);
    var extra = items.slice(maxVisible);
    var html = '<div class="' + wrapperClass + '">'
      + '<span class="' + labelClass + '">' + esc(labelText) + '</span>'
      + shown.map(renderSitePill).join('');
    if (extra.length) {
      html += '<span class="kjv-site-extra" hidden>' + extra.map(renderSitePill).join('') + '</span>'
        + '<button type="button" class="kjv-site-more-btn" data-site-expand="1">+' + extra.length + ' more</button>';
    }
    html += '</div>';
    return html;
  }

  function attributionHtml() {
    return '<footer class="kjv-attribution" aria-label="Data sources and attribution">'
      + '<h4>Sources &amp; Attribution</h4>'
      + '<p><strong>King James Version (1769) with Apocrypha.</strong> Public domain. Digital text: <a href="https://github.com/scrollmapper/bible_databases/blob/master/formats/json/KJVA.json" target="_blank" rel="noopener">scrollmapper/bible_databases KJVA.json</a> (repository license MIT; the 1769 KJV text itself is public domain).</p>'
      + '<p><strong>Strong’s Greek dictionary (1890).</strong> Public domain. XML edition by Ulrik Sandborg-Petersen, CC0 1.0: <a href="https://github.com/morphgnt/strongs-dictionary-xml/blob/master/strongsgreek.xml" target="_blank" rel="noopener">morphgnt/strongs-dictionary-xml</a>.</p>'
      + '<p><strong>Strong’s Hebrew dictionary (1890).</strong> Public domain: <a href="https://crosswire.org/ftpmirror/pub/sword/packages/rawzip/StrongsHebrew.zip" target="_blank" rel="noopener">CrossWire SWORD StrongsHebrew</a>. Hebrew script, where matched, is from the public-domain Westminster Leningrad Codex: <a href="https://crosswire.org/ftpmirror/pub/sword/packages/rawzip/WLC.zip" target="_blank" rel="noopener">CrossWire SWORD WLC</a>. Other Hebrew entries show transliteration only.</p>'
      + '<p><strong>Webster’s 1828 dictionary.</strong> Public domain. Extracted from OCR of the University of California scans: <a href="https://archive.org/details/americandictiona01websrich" target="_blank" rel="noopener">Volume 1</a> and <a href="https://archive.org/details/americandictiona02websrich" target="_blank" rel="noopener">Volume 2</a>. This is a partial edition (36,630 headwords) and may contain OCR errors.</p>'
      + '<p><strong>Matthew Henry’s Commentary on the Whole Bible (1708–1710).</strong> Public domain. Markdown edition, CC0: <a href="https://github.com/lyteword/mhenry-complete" target="_blank" rel="noopener">https://github.com/lyteword/mhenry-complete</a>. Henry covers the 66 Old and New Testament books (no commentary on the Apocrypha).</p>'
      + '<p><em>Clicking a word looks up Webster’s 1828 and Strong’s entries for that English word. The verses are not marked with a Strong’s number on each word.</em></p>'
      + '</footer>';
  }

  function mount(container, customOpts) {
    if (!container) return;
    var cfg = Object.assign(settingsObj(), customOpts || {});
    if (document.documentElement) {
      document.documentElement.style.setProperty('--gbh-words-of-christ', cfg.wordsOfChristColor);
    }

    var state = {
      tab: 'browse',
      books: [],
      book: cfg.defaultBook || 'Genesis',
      chapter: cfg.defaultChapter || 1,
      highlightVerse: null,
      chapterView: 'kjv', // 'kjv' | 'commentary'
      chapterData: null,
      commentaryCache: {},
      searchResults: null,
      activeHitIndex: -1,
      wordPanelOpen: false,
      wordQuery: '',
      wordSection: 'OT',
      dictQuery: '',
      dictLang: 'both'
    };

    function api(path, params) {
      var qs = new URLSearchParams(params || {}).toString();
      var url = cfg.apiBase + path + (qs ? ('?' + qs) : '');
      return fetch(url).then(function (r) {
        return r.json().then(function (data) {
          if (!r.ok && !data.error) data.error = 'Request failed (' + r.status + ')';
          return data;
        });
      });
    }

    container.innerHTML = ''
      + '<section class="kjv-study-shell" data-kjv-study-mounted="1" aria-label="King James Version Study Reader">'
      + '  <div class="kjv-study-bar">'
      + '    <div class="kjv-study-tabs" role="tablist" aria-label="Bible study views">'
      + '      <button type="button" class="kjv-tab is-active" role="tab" aria-selected="true" data-kjv-tab="browse">Browse</button>'
      + '      <button type="button" class="kjv-tab" role="tab" aria-selected="false" data-kjv-tab="search">Search</button>'
      + '      <button type="button" class="kjv-tab" role="tab" aria-selected="false" data-kjv-tab="dictionary">Dictionary</button>'
      + '    </div>'
      + '    <form class="kjv-ref-form" id="kjv-ref-form" role="search">'
      + '      <input type="text" class="kjv-ref-input" id="kjv-ref-input" placeholder="Jump to e.g. John 3:16, 1 John 1:1, Ps 23:1, Rev 1" aria-label="Jump to scripture reference">'
      + '      <button type="submit" class="kjv-btn kjv-btn-gold">Go</button>'
      + '    </form>'
      + '  </div>'
      + '  <div id="kjv-global-notice" class="kjv-notice" hidden></div>'
      + '  <div class="kjv-workspace word-closed" id="kjv-workspace">'
      + '    <div class="kjv-main-col">'
      + '      <div id="kjv-tab-browse">'
      + '        <div class="kjv-browse-grid">'
      + '          <aside class="kjv-book-sidebar" id="kjv-book-sidebar" aria-label="Books of the Bible"></aside>'
      + '          <div class="kjv-reader-card">'
      + '            <div class="kjv-chapter-head">'
      + '              <h2 class="kjv-chapter-title" id="kjv-chapter-title">Genesis 1</h2>'
      + '              <div class="kjv-chapter-controls">'
      + '                <div class="kjv-mobile-book-row">'
      + '                  <select id="kjv-book-select" class="kjv-select" aria-label="Book"></select>'
      + '                </div>'
      + '                <select id="kjv-chapter-select" class="kjv-select" aria-label="Chapter"></select>'
      + '                <button type="button" class="kjv-btn kjv-btn-sm" id="kjv-prev-ch">← Prev</button>'
      + '                <button type="button" class="kjv-btn kjv-btn-sm" id="kjv-next-ch">Next →</button>'
      + '                <div class="kjv-view-toggle" role="group" aria-label="Chapter view">'
      + '                  <button type="button" class="is-active" data-kjv-view="kjv">KJV</button>'
      + '                  <button type="button" data-kjv-view="commentary">Matthew Henry</button>'
      + '                </div>'
      + '              </div>'
      + '            </div>'
      + '            <div id="kjv-chapter-notice" class="kjv-notice" hidden></div>'
      + '            <div id="kjv-site-strip" hidden></div>'
      + '            <div id="kjv-chapter-body" class="kjv-verses">Loading Genesis 1…</div>'
      + '          </div>'
      + '        </div>'
      + '      </div>'
      + '      <div id="kjv-tab-search" class="kjv-panel-card" hidden>'
      + '        <form id="kjv-search-form" class="kjv-search-controls">'
      + '          <div class="kjv-search-row">'
      + '            <input type="search" id="kjv-search-q" class="kjv-input" placeholder="Search words or &quot;exact phrase&quot; (e.g. begotten son, &quot;only begotten&quot;)" aria-label="Search King James Version">'
      + '            <button type="submit" class="kjv-btn kjv-btn-gold" id="kjv-search-submit">Search</button>'
      + '          </div>'
      + '          <div class="kjv-options-grid">'
      + '            <div class="kjv-opt-group" role="radiogroup" aria-label="Search mode">'
      + '              <label class="kjv-opt-label"><input type="radio" name="kjv-mode" value="single"> Single word</label>'
      + '              <label class="kjv-opt-label"><input type="radio" name="kjv-mode" value="all" checked> All words</label>'
      + '              <label class="kjv-opt-label"><input type="radio" name="kjv-mode" value="any"> Any word</label>'
      + '              <label class="kjv-opt-label"><input type="radio" name="kjv-mode" value="phrase"> Exact phrase</label>'
      + '              <label class="kjv-opt-label"><input type="radio" name="kjv-mode" value="proximity"> Proximity</label>'
      + '              <label class="kjv-opt-label" id="kjv-prox-wrap" hidden>Window <input type="number" id="kjv-prox-window" class="kjv-prox-input" min="1" max="50" value="5"></label>'
      + '            </div>'
      + '            <div class="kjv-opt-group" aria-label="Sections">'
      + '              <label class="kjv-opt-label"><input type="checkbox" id="kjv-sec-ot" checked> Old Testament</label>'
      + '              <label class="kjv-opt-label"><input type="checkbox" id="kjv-sec-nt" checked> New Testament</label>'
      + '              <label class="kjv-opt-label"><input type="checkbox" id="kjv-sec-apoc" checked> Apocrypha</label>'
      + '            </div>'
      + '            <div class="kjv-opt-group">'
      + '              <label class="kjv-opt-label"><input type="checkbox" id="kjv-whole-word" checked> Whole words only</label>'
      + '              <label class="kjv-opt-label"><input type="checkbox" id="kjv-case-sens"> Case sensitive</label>'
      + '              <label class="kjv-opt-label">Book <select id="kjv-search-book" class="kjv-select"><option value="">All books</option></select></label>'
      + '            </div>'
      + '          </div>'
      + '        </form>'
      + '        <div id="kjv-search-status" class="kjv-notice" hidden></div>'
      + '        <div class="kjv-search-split">'
      + '          <div id="kjv-hit-list" class="kjv-hit-list" aria-label="Search results"></div>'
      + '          <div id="kjv-hit-detail" class="kjv-detail-box"><p class="muted">Run a search and select a verse to inspect its context (±2 verses in the same chapter) or click any word for Webster 1828 &amp; Strong’s definitions.</p></div>'
      + '        </div>'
      + '      </div>'
      + '      <div id="kjv-tab-dictionary" class="kjv-panel-card" hidden>'
      + '        <form id="kjv-dict-form" class="kjv-search-controls">'
      + '          <div class="kjv-search-row">'
      + '            <input type="search" id="kjv-dict-q" class="kjv-input" placeholder="Look up word or Strong’s ID — e.g. faith, H430, G26" aria-label="Dictionary lookup">'
      + '            <select id="kjv-dict-lang" class="kjv-select" aria-label="Strong’s language filter">'
      + '              <option value="both">Both (Hebrew &amp; Greek)</option>'
      + '              <option value="hebrew">Hebrew only</option>'
      + '              <option value="greek">Greek only</option>'
      + '            </select>'
      + '            <button type="submit" class="kjv-btn kjv-btn-gold">Look up</button>'
      + '          </div>'
      + '        </form>'
      + '        <div id="kjv-dict-status" class="kjv-notice" hidden></div>'
      + '        <div id="kjv-dict-results"><p class="muted">Examples: try <strong>faith</strong>, <strong>H430</strong> (Hebrew Elohim), or <strong>G26</strong> (Greek agape).</p></div>'
      + '      </div>'
      + '    </div>'
      + '    <aside class="kjv-word-panel" id="kjv-word-panel" aria-label="Word study panel" hidden>'
      + '      <div class="kjv-word-panel-head">'
      + '        <h3 id="kjv-word-title">Word Study</h3>'
      + '        <button type="button" class="kjv-btn kjv-btn-sm" id="kjv-word-close" aria-label="Close word study panel">Close</button>'
      + '      </div>'
      + '      <div id="kjv-word-body"></div>'
      + '    </aside>'
      + '  </div>'
      + attributionHtml()
      + '</section>';

    function q(sel) { return container.querySelector(sel); }
    function qa(sel) { return Array.prototype.slice.call(container.querySelectorAll(sel)); }

    function showNotice(el, msg, isError) {
      if (!msg) {
        el.hidden = true;
        el.textContent = '';
        el.classList.remove('is-error');
        return;
      }
      el.hidden = false;
      el.textContent = msg;
      el.classList.toggle('is-error', !!isError);
    }

    function setTab(tabName) {
      state.tab = tabName;
      qa('[data-kjv-tab]').forEach(function (btn) {
        var active = btn.dataset.kjvTab === tabName;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      q('#kjv-tab-browse').hidden = tabName !== 'browse';
      q('#kjv-tab-search').hidden = tabName !== 'search';
      q('#kjv-tab-dictionary').hidden = tabName !== 'dictionary';
      showNotice(q('#kjv-global-notice'), '');
    }

    function renderBookSidebar() {
      var groups = [
        { key: 'OT', label: 'Old Testament', open: true },
        { key: 'APOC', label: 'Apocrypha', open: false },
        { key: 'NT', label: 'New Testament', open: true }
      ];
      var html = '';
      var selectHtml = '';
      var searchBookHtml = '<option value="">All books</option>';

      groups.forEach(function (g) {
        var list = state.books.filter(function (b) { return b.section === g.key; });
        html += '<details class="kjv-section-group"' + (g.open ? ' open' : '') + '>'
          + '<summary><span>' + esc(g.label) + '</span><span>' + list.length + '</span></summary>'
          + '<div class="kjv-book-list">';
        selectHtml += '<optgroup label="' + esc(g.label) + '">';
        searchBookHtml += '<optgroup label="' + esc(g.label) + '">';
        list.forEach(function (b) {
          var active = b.name === state.book;
          html += '<button type="button" class="kjv-book-item' + (active ? ' is-active' : '') + '" data-kjv-book="' + esc(b.name) + '">'
            + '<span>' + esc(b.name) + '</span>'
            + '<span class="kjv-book-chcount">' + b.chapters + '</span>'
            + '</button>';
          selectHtml += '<option value="' + esc(b.name) + '"' + (active ? ' selected' : '') + '>' + esc(b.name) + ' (' + b.chapters + ')</option>';
          searchBookHtml += '<option value="' + esc(b.name) + '">' + esc(b.name) + '</option>';
        });
        html += '</div></details>';
        selectHtml += '</optgroup>';
        searchBookHtml += '</optgroup>';
      });

      q('#kjv-book-sidebar').innerHTML = html;
      q('#kjv-book-select').innerHTML = selectHtml;
      q('#kjv-search-book').innerHTML = searchBookHtml;
    }

    function updateActiveBookHighlight() {
      qa('.kjv-book-item').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.dataset.kjvBook === state.book);
      });
      var sel = q('#kjv-book-select');
      if (sel) sel.value = state.book;
    }

    function updateViewToggleButtons() {
      qa('[data-kjv-view]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.dataset.kjvView === state.chapterView);
      });
    }

    function renderChapterBody() {
      var data = state.chapterData;
      if (!data) return;
      q('#kjv-chapter-title').textContent = data.book + ' ' + data.chapter;
      var chSel = q('#kjv-chapter-select');
      var opts = '';
      for (var i = 1; i <= data.chapterCount; i++) {
        opts += '<option value="' + i + '"' + (i === data.chapter ? ' selected' : '') + '>Chapter ' + i + '</option>';
      }
      chSel.innerHTML = opts;
      q('#kjv-prev-ch').disabled = data.chapter <= 1;
      q('#kjv-next-ch').disabled = data.chapter >= data.chapterCount;
      updateActiveBookHighlight();
      updateViewToggleButtons();

      var bodyEl = q('#kjv-chapter-body');
      var noticeEl = q('#kjv-chapter-notice');

      if (state.chapterView === 'commentary') {
        var key = data.book + ':' + data.chapter;
        var cached = state.commentaryCache[key];
        if (cached) {
          displayCommentary(cached);
          return;
        }
        bodyEl.className = 'kjv-commentary';
        bodyEl.textContent = 'Loading Matthew Henry’s commentary…';
        api('/commentary', { book: data.book, chapter: data.chapter }).then(function (comm) {
          state.commentaryCache[key] = comm;
          displayCommentary(comm);
        });
        return;
      }

      showNotice(noticeEl, '');
      var sl = data.siteLinks || { chapter: [], verses: {} };
      var stripEl = q('#kjv-site-strip');
      if (stripEl) {
        if (sl.chapter && sl.chapter.length) {
          stripEl.hidden = false;
          stripEl.innerHTML = renderSiteLinkGroup(sl.chapter, 6, 'On this site:', 'kjv-site-strip', 'kjv-site-strip-label');
        } else {
          stripEl.hidden = true;
          stripEl.innerHTML = '';
        }
      }
      bodyEl.className = 'kjv-verses';
      bodyEl.innerHTML = data.verses.map(function (v) {
        var isTarget = state.highlightVerse && Number(v.verse) === Number(state.highlightVerse);
        var redRanges = christRangesForVerse(data.book, data.chapter, v.verse, v.text);
        var vLinks = (sl.verses && sl.verses[String(v.verse)]) ? sl.verses[String(v.verse)] : [];
        var linksHtml = vLinks.length ? renderSiteLinkGroup(vLinks, 2, 'On this site:', 'kjv-verse-links', 'kjv-verse-links-label') : '';
        return '<div class="kjv-verse' + (isTarget ? ' is-target' : '') + '" data-verse="' + v.verse + '">'
          + '<span class="kjv-vnum">' + v.verse + '</span>'
          + renderInteractiveVerseHtml(v.text, { redRanges: redRanges, section: data.section })
          + linksHtml
          + '</div>';
      }).join('');

      if (state.highlightVerse) {
        var targetEl = bodyEl.querySelector('[data-verse="' + state.highlightVerse + '"]');
        if (targetEl && typeof targetEl.scrollIntoView === 'function') {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }

    function displayCommentary(comm) {
      var bodyEl = q('#kjv-chapter-body');
      var noticeEl = q('#kjv-chapter-notice');
      if (!comm.hasCommentary) {
        // Stay on KJV text and show clear notice!
        state.chapterView = 'kjv';
        updateViewToggleButtons();
        renderChapterBody();
        showNotice(noticeEl, comm.message || 'Matthew Henry did not comment on this book.');
        return;
      }
      showNotice(noticeEl, '');
      bodyEl.className = 'kjv-commentary';
      bodyEl.innerHTML = comm.html;
      makeCommentaryWordsClickable(bodyEl, state.chapterData ? state.chapterData.section : 'OT');
    }

    function loadChapter(book, chapter, highlightVerse, targetView) {
      state.book = book;
      state.chapter = chapter;
      state.highlightVerse = highlightVerse || null;
      if (targetView) state.chapterView = targetView;
      var bodyEl = q('#kjv-chapter-body');
      bodyEl.textContent = 'Loading ' + book + ' ' + chapter + '…';
      return api('/chapter', { book: book, chapter: chapter }).then(function (data) {
        if (data.error) {
          showNotice(q('#kjv-chapter-notice'), data.error, true);
          return;
        }
        state.chapterData = data;
        state.book = data.book;
        state.chapter = data.chapter;
        renderChapterBody();
      });
    }

    function jumpToReference(refText) {
      var raw = (refText || '').trim();
      if (!raw) return;
      api('/chapter', { ref: raw }).then(function (data) {
        if (data.error) {
          showNotice(q('#kjv-global-notice'), data.error, true);
          return;
        }
        showNotice(q('#kjv-global-notice'), '');
        setTab('browse');
        state.chapterView = 'kjv';
        state.chapterData = data;
        state.book = data.book;
        state.chapter = data.chapter;
        state.highlightVerse = data.highlightVerse || 1;
        renderChapterBody();
      });
    }

    // Word Study Side Panel
    function openWordPanel(word, section) {
      var clean = (word || '').trim();
      if (!clean) return;
      state.wordPanelOpen = true;
      state.wordQuery = clean;
      state.wordSection = section || 'OT';
      q('#kjv-workspace').classList.remove('word-closed');
      var panel = q('#kjv-word-panel');
      panel.hidden = false;
      q('#kjv-word-title').textContent = 'Word: “' + clean + '”';
      var body = q('#kjv-word-body');
      body.innerHTML = '<p class="muted">Looking up Webster’s 1828 &amp; Strong’s…</p>';

      api('/word', { word: clean, section: state.wordSection }).then(function (res) {
        var langLabel = res.preferredLanguage
          ? (res.preferredLanguage === 'hebrew' ? 'Preferring Hebrew (Old Testament)' : 'Preferring Greek (' + (state.wordSection === 'APOC' ? 'Apocrypha' : 'New Testament') + ')')
          : 'Hebrew & Greek';
        var html = '<p class="kjv-disclaimer">' + esc(res.note || '') + ' <strong>' + esc(langLabel) + '</strong>' + (res.usedFallback ? ' (fell back to both languages).' : '.') + '</p>';

        html += '<h4 class="kjv-dict-section-title">Webster’s 1828 Dictionary</h4>';
        if (res.webster) {
          html += renderWebsterCard(res.webster, res.websterTruncated, true);
        } else {
          html += '<p class="muted kjv-webster-missing">No 1828 entry for “' + esc(clean) + '”.</p>';
        }

        html += '<h4 class="kjv-dict-section-title">Strong’s Hebrew / Greek (' + (res.strongs ? res.strongs.length : 0) + ')</h4>';
        if (res.strongs && res.strongs.length) {
          html += res.strongs.map(renderStrongsCard).join('');
        } else {
          html += '<p class="muted">No Strong’s gloss entries matched “' + esc(clean) + '”.</p>';
        }
        body.innerHTML = html;
      });
    }

    function closeWordPanel() {
      state.wordPanelOpen = false;
      q('#kjv-word-panel').hidden = true;
      q('#kjv-workspace').classList.add('word-closed');
    }

    // Search Tab
    function runSearch() {
      var query = (q('#kjv-search-q').value || '').trim();
      var modeEl = container.querySelector('input[name="kjv-mode"]:checked');
      var mode = modeEl ? modeEl.value : 'all';
      var sections = [];
      if (q('#kjv-sec-ot').checked) sections.push('OT');
      if (q('#kjv-sec-nt').checked) sections.push('NT');
      if (q('#kjv-sec-apoc').checked) sections.push('APOC');

      var statusEl = q('#kjv-search-status');
      var listEl = q('#kjv-hit-list');
      var detailEl = q('#kjv-hit-detail');

      if (!query) {
        showNotice(statusEl, 'Please enter one or more words to search.', true);
        listEl.innerHTML = '';
        return;
      }
      if (!sections.length) {
        showNotice(statusEl, 'Please select at least one section (Old Testament, New Testament, or Apocrypha).', true);
        listEl.innerHTML = '';
        return;
      }

      showNotice(statusEl, 'Searching…');
      var wholeWord = q('#kjv-whole-word').checked;
      var caseSens = q('#kjv-case-sens').checked;
      var prox = Number(q('#kjv-prox-window').value) || 5;
      var book = q('#kjv-search-book').value || '';

      api('/search', {
        q: query,
        mode: mode,
        sections: sections.join(','),
        whole_word: wholeWord ? '1' : '0',
        case_sensitive: caseSens ? '1' : '0',
        proximity: String(Math.max(1, Math.min(50, prox))),
        book: book
      }).then(function (res) {
        if (res.error) {
          showNotice(statusEl, res.error, true);
          listEl.innerHTML = '';
          return;
        }
        state.searchResults = Object.assign({}, res, { wholeWord: wholeWord, caseSensitive: caseSens });
        state.activeHitIndex = -1;
        var summary = res.total + ' matching verse' + (res.total === 1 ? '' : 's')
          + (res.truncated ? ' (limited to first ' + res.limit + ' hits — narrow your query to see more).' : '.');
        showNotice(statusEl, summary);

        if (!res.hits || !res.hits.length) {
          listEl.innerHTML = '<p class="muted">No verses matched your query.</p>';
          detailEl.innerHTML = '<p class="muted">Try turning off Whole words only, checking more sections, or using Any word mode.</p>';
          return;
        }

        listEl.innerHTML = res.hits.map(function (h, idx) {
          return '<button type="button" class="kjv-hit-btn" data-hit-idx="' + idx + '">'
            + '<span class="kjv-hit-ref">' + esc(h.ref) + '</span>'
            + '<span class="kjv-hit-snip">' + esc(h.snippet) + '</span>'
            + '</button>';
        }).join('');

        selectSearchHit(0);
      });
    }

    function selectSearchHit(idx) {
      var sr = state.searchResults;
      if (!sr || !sr.hits || !sr.hits[idx]) return;
      state.activeHitIndex = idx;
      qa('.kjv-hit-btn').forEach(function (btn) {
        btn.classList.toggle('is-active', Number(btn.dataset.hitIdx) === idx);
      });
      var hit = sr.hits[idx];
      var detailEl = q('#kjv-hit-detail');
      detailEl.innerHTML = '<p class="muted">Loading context for ' + esc(hit.ref) + '…</p>';

      api('/context', { book: hit.book, chapter: hit.chapter, verse: hit.verse }).then(function (ctx) {
        var versesHtml = (ctx.verses || []).map(function (v) {
          var redRanges = christRangesForVerse(hit.book, hit.chapter, v.verse, v.text);
          return '<p class="kjv-verse' + (v.target ? ' is-target' : '') + '">'
            + '<span class="kjv-vnum">' + v.verse + '</span>'
            + renderInteractiveVerseHtml(v.text, {
              redRanges: redRanges,
              highlightTerms: v.target ? (sr.terms || []) : [],
              wholeWord: sr.wholeWord,
              caseSensitive: sr.caseSensitive,
              section: ctx.section || hit.section
            })
            + '</p>';
        }).join('');

        detailEl.innerHTML = '<h3>' + esc(hit.ref) + '</h3>'
          + '<div class="kjv-verses">' + versesHtml + '</div>'
          + '<div class="kjv-detail-actions">'
          + '  <button type="button" class="kjv-btn kjv-btn-gold kjv-btn-sm" id="kjv-open-browse">Open chapter in Browse</button>'
          + (ctx.hasCommentary ? '<button type="button" class="kjv-btn kjv-btn-sm" id="kjv-open-mh">Matthew Henry Commentary</button>' : '<span class="muted">No Matthew Henry commentary for Apocrypha</span>')
          + '</div>';

        var openBtn = detailEl.querySelector('#kjv-open-browse');
        if (openBtn) {
          openBtn.onclick = function () {
            setTab('browse');
            loadChapter(hit.book, hit.chapter, hit.verse, 'kjv');
          };
        }
        var mhBtn = detailEl.querySelector('#kjv-open-mh');
        if (mhBtn) {
          mhBtn.onclick = function () {
            setTab('browse');
            loadChapter(hit.book, hit.chapter, hit.verse, 'commentary');
          };
        }
      });
    }

    // Dictionary Tab
    function runDictionaryLookup(queryOverride, langOverride) {
      var input = q('#kjv-dict-q');
      var langSel = q('#kjv-dict-lang');
      if (queryOverride != null) input.value = queryOverride;
      if (langOverride != null) langSel.value = langOverride;
      var query = (input.value || '').trim();
      var lang = langSel.value || 'both';
      var statusEl = q('#kjv-dict-status');
      var resEl = q('#kjv-dict-results');

      if (!query) {
        showNotice(statusEl, 'Enter an English word (e.g. faith) or a Strong’s ID (e.g. H430, G26).', true);
        return;
      }
      showNotice(statusEl, 'Looking up “' + query + '”…');
      api('/dictionary', { q: query, language: lang }).then(function (data) {
        if (data.error) {
          showNotice(statusEl, data.error, true);
          return;
        }
        var wCount = (data.webster || []).length;
        var sCount = (data.strongs || []).length;
        showNotice(statusEl, 'Found ' + wCount + ' Webster 1828 entr' + (wCount === 1 ? 'y' : 'ies') + ' and ' + sCount + ' Strong’s entr' + (sCount === 1 ? 'y' : 'ies') + '.');

        var html = '';
        if (wCount > 0) {
          html += '<h3 class="kjv-dict-section-title">Webster’s 1828 Dictionary (' + wCount + ')</h3>';
          html += data.webster.map(function (w) { return renderWebsterCard(w, false, false); }).join('');
        }
        if (sCount > 0) {
          html += '<h3 class="kjv-dict-section-title">Strong’s Hebrew &amp; Greek (' + sCount + ')</h3>';
          html += data.strongs.map(renderStrongsCard).join('');
        }
        if (!wCount && query && !/^[HG]?\d+$/i.test(query.trim())) {
          html = '<h3 class="kjv-dict-section-title">Webster’s 1828 Dictionary (0)</h3><p class="muted kjv-webster-missing">No 1828 entry for “' + esc(query) + '”.</p>' + html;
        } else if (wCount && query && query.trim() !== '' && !data.webster.some(function (w) { return w.word === query.trim().toLowerCase(); })) {
          html = '<p class="muted kjv-webster-missing">No 1828 entry for “' + esc(query) + '”.</p>' + html;
        }
        resEl.innerHTML = html;
      });
    }

    // Event bindings
    qa('[data-kjv-tab]').forEach(function (btn) {
      btn.onclick = function () { setTab(btn.dataset.kjvTab); };
    });

    q('#kjv-ref-form').onsubmit = function (e) {
      e.preventDefault();
      jumpToReference(q('#kjv-ref-input').value);
    };

    q('#kjv-book-select').onchange = function () {
      loadChapter(this.value, 1, null, state.chapterView);
    };

    q('#kjv-chapter-select').onchange = function () {
      loadChapter(state.book, Number(this.value) || 1, null, state.chapterView);
    };

    q('#kjv-prev-ch').onclick = function () {
      if (state.chapter > 1) loadChapter(state.book, state.chapter - 1, null, state.chapterView);
    };

    q('#kjv-next-ch').onclick = function () {
      if (state.chapterData && state.chapter < state.chapterData.chapterCount) {
        loadChapter(state.book, state.chapter + 1, null, state.chapterView);
      }
    };

    qa('[data-kjv-view]').forEach(function (btn) {
      btn.onclick = function () {
        state.chapterView = btn.dataset.kjvView;
        renderChapterBody();
      };
    });

    qa('input[name="kjv-mode"]').forEach(function (radio) {
      radio.onchange = function () {
        q('#kjv-prox-wrap').hidden = this.value !== 'proximity';
      };
    });

    q('#kjv-search-form').onsubmit = function (e) {
      e.preventDefault();
      runSearch();
    };

    q('#kjv-dict-form').onsubmit = function (e) {
      e.preventDefault();
      runDictionaryLookup();
    };

    q('#kjv-word-close').onclick = closeWordPanel;

    // Delegated clicks inside the reader shell
    container.addEventListener('click', function (e) {
      var bookBtn = e.target.closest('[data-kjv-book]');
      if (bookBtn) {
        loadChapter(bookBtn.dataset.kjvBook, 1, null, state.chapterView);
        return;
      }
      var wordEl = e.target.closest('[data-kjv-word]');
      if (wordEl) {
        qa('.kjv-word.is-selected').forEach(function (el) { el.classList.remove('is-selected'); });
        wordEl.classList.add('is-selected');
        openWordPanel(wordEl.dataset.kjvWord, wordEl.dataset.kjvSection || (state.chapterData ? state.chapterData.section : 'OT'));
        return;
      }
      var hitBtn = e.target.closest('[data-hit-idx]');
      if (hitBtn) {
        selectSearchHit(Number(hitBtn.dataset.hitIdx));
        return;
      }
      var strongsJump = e.target.closest('[data-strongs-jump]');
      if (strongsJump) {
        setTab('dictionary');
        runDictionaryLookup(strongsJump.dataset.strongsJump, 'both');
        return;
      }
      var expandBtn = e.target.closest('[data-site-expand]');
      if (expandBtn) {
        var extra = expandBtn.previousElementSibling;
        if (extra && extra.classList.contains('kjv-site-extra')) {
          extra.hidden = false;
          extra.style.display = 'contents';
        }
        expandBtn.remove();
        return;
      }
      var dictFull = e.target.closest('[data-dict-full]');
      if (dictFull) {
        setTab('dictionary');
        runDictionaryLookup(dictFull.dataset.dictFull, 'both');
      }
    });

    // Double-click a search hit jumps straight to Browse on that verse
    container.addEventListener('dblclick', function (e) {
      var hitBtn = e.target.closest('[data-hit-idx]');
      if (!hitBtn || !state.searchResults) return;
      var hit = state.searchResults.hits[Number(hitBtn.dataset.hitIdx)];
      if (hit) {
        setTab('browse');
        loadChapter(hit.book, hit.chapter, hit.verse, 'kjv');
      }
    });

    // Keyboard activation for clickable words
    container.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var wordEl = e.target.closest('[data-kjv-word]');
      if (wordEl) {
        e.preventDefault();
        openWordPanel(wordEl.dataset.kjvWord, wordEl.dataset.kjvSection || 'OT');
      }
    });

    // Initial load: books + words of Christ + default Genesis 1
    Promise.all([
      api('/books'),
      loadWordsOfChrist(cfg.wordsOfChristData)
    ]).then(function (results) {
      var booksResp = results[0];
      state.books = (booksResp && booksResp.books) ? booksResp.books : [];
      renderBookSidebar();
      loadChapter(state.book, state.chapter, null, 'kjv');
    });
  }

  window.GbhKjvStudyReader = {
    mount: mount,
    christRangesForVerse: christRangesForVerse
  };
})();
