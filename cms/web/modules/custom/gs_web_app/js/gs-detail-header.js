/* Category and layer pages show their own title instead of the site header. */
(function () {
  'use strict';
  var shell = null, main = null, site = '', ready = false;
  var active = false, currentTitle = '', interacted = false, moved = [];
  var selection = null, presentationDetail = null;

  function decode(s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }
  function initialDeepLink() {
    var q = new URLSearchParams(location.search);
    var keys = ['layer','layers','on','sim','category','cat','entry','country','era'];
    if (keys.some(function (k) {
      var v = q.get(k);
      return !!v && v !== 'all';
    })) return true;
    return /^#(?:layer|cat|category|sim)=.+/.test(location.hash);
  }
  var startedWithDeepLink = initialDeepLink();
  var previewParam = new URLSearchParams(location.search).get('brand_preview');
  var homeUrl = '/app/' + (previewParam ? '?brand_preview=' + encodeURIComponent(previewParam) : '');

  function findPageTitle() {
    var root = document.getElementById('main-content');
    if (!root) return null;
    var h = root.querySelector('h1.gsb-h1');
    if (!h || (shell && shell.contains(h))) return null;
    var block = h.closest('.gsb-block');
    return block || h;
  }

  function restoreControls() {
    moved.forEach(function (m) {
      if (m.marker.parentNode) {
        m.marker.parentNode.insertBefore(m.el, m.marker);
        m.marker.parentNode.removeChild(m.marker);
      }
    });
    moved = [];
  }

  function move(el, into) {
    if (!el || !el.parentNode) return;
    var marker = document.createComment('detail-header');
    el.parentNode.insertBefore(marker, el);
    into.appendChild(el);
    moved.push({el:el, marker:marker});
  }

  function setActive(on, title) {
    if (!ready) {
      selection = {on:on, title:title};
      return;
    }
    active = !!on;
    currentTitle = on ? String(title || '') : '';
    var pageTitle = findPageTitle();
    if (pageTitle) {
      if (active) pageTitle.setAttribute('data-gs-detail-page-title','hidden');
      else pageTitle.removeAttribute('data-gs-detail-page-title');
    }
    if (active) shell.setAttribute('data-gs-detail','true');
    else shell.removeAttribute('data-gs-detail');

    if (site !== 'globalbiblehistory') {
      if (active && main) {
        if (!presentationDetail) {
          var tpl = document.querySelector('template[data-gs-detail-template]');
          if (tpl && tpl.content.firstElementChild) {
            presentationDetail = tpl.content.firstElementChild.cloneNode(true);
            main.insertBefore(presentationDetail, main.firstElementChild);
          }
        }
        if (presentationDetail) {
          var heading = presentationDetail.querySelector('[data-gs-detail-title]');
          if (heading.textContent !== currentTitle) heading.textContent = currentTitle;
          presentationDetail.querySelector('[data-gs-detail-home]').setAttribute('href', homeUrl);
          presentationDetail.hidden = false;
          if (!moved.length) {
            var actions = presentationDetail.querySelector('[data-gs-detail-actions]');
            var header = shell.querySelector(':scope > header.top');
            if (header) {
              // Keep presentation and discussion controls that live in the site header.
              ['#open-presentation','#header-board'].forEach(function (sel) {
                move(header.querySelector(sel), actions);
              });
            }
            move(main.querySelector(':scope > .intro > .intro-actions'), actions);
          }
        }
      }
      else {
        restoreControls();
        if (presentationDetail) presentationDetail.hidden = true;
      }
    }
    var top = shell.querySelector(':scope > header.top');
    if (top && site === 'globalbiblehistory') {
      document.documentElement.style.setProperty('--header-h', (active ? 0 : top.offsetHeight) + 'px');
    }
  }

  function bibleHash() {
    var h = location.hash.slice(1);
    if (!h || h === 'home') {
      var legacy = new URLSearchParams(location.search).get('on');
      return !h && legacy && !interacted ? legacy : null;
    }
    var q = new URLSearchParams(h);
    if (q.has('layer')) return q.get('layer') || null;
    if (q.has('cat')) return q.get('cat') || null;
    return null;
  }

  var bibleRouting = false;
  var lastBibleHash = location.hash;
  function syncBible() {
    var id = bibleHash();
    setActive(!!id, id || '');
  }

  window.GSDetailHeader = {
    select: function (title) {
      if (!title) {
        // Initial empty filters must leave the front page untouched.
        if (ready && active) setActive(false, '');
        else if (!ready && selection) { selection = {on:false, title:''}; }
        return;
      }
      if (!interacted && !startedWithDeepLink && !active) return;
      setActive(true, title);
    },
    bible: function (isDetail) {
      bibleRouting = true;
      lastBibleHash = location.hash;
      setActive(!!isDetail, isDetail ? bibleHash() : '');
    }
  };
  window.GSDetailHeaderSelect = function (title) { window.GSDetailHeader.select(title); };

  ['pointerdown','click','keydown','change','input'].forEach(function (type) {
    window.addEventListener(type, function (e) {
      // Ignore scripted focus changes; real user input enables single-page selections.
      interacted = true;
    }, true);
  });

  function init() {
    shell = document.querySelector('[data-gs-web-app]');
    if (!shell) return;
    site = shell.getAttribute('data-gs-web-app') || '';
    main = shell.querySelector(':scope > main');
    ready = true;

    if (site === 'globalbiblehistory') {
      if (selection) setActive(selection.on, selection.title);
      else syncBible();
      var changed = function () {
        lastBibleHash = location.hash;
        if (!bibleRouting) syncBible();
      };
      window.addEventListener('hashchange', changed);
      window.addEventListener('popstate', changed);
      // The reader may replace an initial legacy query with a layer hash.
      if (main) {
        new MutationObserver(function () {
          if (location.hash !== lastBibleHash) changed();
        }).observe(main, {childList:true});
      }
    }
    else {
      if (selection) setActive(selection.on, selection.title);

      document.addEventListener('click', function (e) {
        if (!active || !(e.target instanceof Element)) return;
        var a = e.target.closest('a[href="#home"], [data-gs-detail-home]');
        if (!a || !shell.contains(a)) return;
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        location.assign(homeUrl);
      }, true);

      document.addEventListener('click', function (e) {
        if (!(e.target instanceof Element)) return;
        var clear = e.target.closest('#clear-layers,#reset-filters,#reset');
        if (clear && shell.contains(clear)) {
          window.setTimeout(function () { setActive(false, ''); }, 0);
        }
      });

      window.addEventListener('hashchange', function () {
        var m = /^#(?:layer|cat|category|sim)=(.+)$/.exec(location.hash);
        if (!m) return;
        var id = decode(m[1].split('&')[0]);
        var label = id;
        var groups = window.GSCategoryNav && window.GSCategoryNav.getGroups ? (window.GSCategoryNav.getGroups() || []) : [];
        groups.forEach(function (g) {
          if (/^#(?:cat|category)=/.test(location.hash) && String(g.id) === id) label = g.label;
          g.sections.forEach(function (s) {
            s.items.forEach(function (i) {
              if (!/^#(?:cat|category)=/.test(location.hash) && String(i.id) === id) label = i.label;
            });
          });
        });
        setActive(true, label);
      });
    }

    // The site search shortcut must not focus a hidden search field.
    window.addEventListener('keydown', function (e) {
      if (!active || e.key !== '/') return;
      var t = e.target;
      if (t instanceof Element && (t.matches('input,textarea,select') || t.isContentEditable)) return;
      var header = shell.querySelector(':scope > header.top');
      if (header && header.querySelector('input[type="search"]')) e.stopPropagation();
    }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
