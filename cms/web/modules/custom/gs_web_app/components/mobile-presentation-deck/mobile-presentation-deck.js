/**
 * @file
 * Category picker plus one-card-at-a-time swipeable deck for phones.
 *
 * Cards are the children of [data-gs-mobile-deck-track]. Swipe left/right, the
 * Previous/Next buttons, or Left/Right arrow keys on the deck move one card.
 * The category select filters cards by data-gs-mobile-category. If the categories
 * slot holds elements with data-gs-mobile-category, clicking one selects it.
 * The progress bar is a role=progressbar. Above 800px all cards show.
 *
 * API: element.gsMobileUiPresentationDeck.next(), .prev(), .go(i),
 *      .category(key), .index(), .count().
 * Events: "gs-mobile-deck-change" (bubbles) with detail { index, count, category }.
 */
(function (Drupal, once) {
  'use strict';

  var SWIPE = 40;

  function setup(root) {
    var track = root.querySelector('[data-gs-mobile-deck-track]');
    var select = root.querySelector('[data-gs-mobile-deck-select]');
    var cats = root.querySelector('[data-gs-mobile-deck-categories]');
    var prev = root.querySelector('[data-gs-mobile-deck-prev]');
    var next = root.querySelector('[data-gs-mobile-deck-next]');
    var bar = root.querySelector('[data-gs-mobile-deck-progress]');
    var fill = root.querySelector('[data-gs-mobile-deck-progress-fill]');
    var countEl = root.querySelector('[data-gs-mobile-deck-count]');
    if (!track) {
      return;
    }
    var cards = Array.prototype.filter.call(track.children, function (c) {
      return c.nodeType === 1;
    });
    var category = '';
    var index = 0;

    function visible() {
      return cards.filter(function (c) {
        return !category || (c.getAttribute('data-gs-mobile-category') || '') === category;
      });
    }

    function buildOptions() {
      if (!select) {
        return;
      }
      var seen = {};
      var items = [];
      if (cats) {
        Array.prototype.forEach.call(cats.querySelectorAll('[data-gs-mobile-category]'), function (el) {
          var key = el.getAttribute('data-gs-mobile-category');
          if (key && !seen[key]) {
            seen[key] = true;
            items.push({ key: key, label: (el.textContent || key).trim() });
          }
        });
      }
      cards.forEach(function (c) {
        var key = c.getAttribute('data-gs-mobile-category');
        if (key && !seen[key]) {
          seen[key] = true;
          items.push({ key: key, label: c.getAttribute('data-gs-mobile-category-label') || key });
        }
      });
      items.forEach(function (item) {
        var o = document.createElement('option');
        o.value = item.key;
        o.textContent = item.label;
        select.appendChild(o);
      });
      if (!items.length) {
        root.querySelector('[data-gs-mobile-deck-picker]').hidden = true;
      }
    }

    function render() {
      var list = visible();
      if (index >= list.length) {
        index = Math.max(0, list.length - 1);
      }
      cards.forEach(function (c) {
        var inList = list.indexOf(c) !== -1;
        c.classList.toggle('is-gs-mobile-filtered', !inList);
        c.classList.toggle('is-gs-mobile-active', inList && list[index] === c);
        if (inList && list[index] === c) {
          c.setAttribute('aria-roledescription', Drupal.t('slide'));
          c.setAttribute('aria-label', Drupal.t('@n of @total', { '@n': index + 1, '@total': list.length }));
        }
      });
      var total = list.length;
      if (bar) {
        bar.setAttribute('aria-valuemax', String(Math.max(1, total)));
        bar.setAttribute('aria-valuenow', String(total ? index + 1 : 0));
        bar.setAttribute('aria-valuetext', Drupal.t('Card @n of @total', { '@n': total ? index + 1 : 0, '@total': total }));
      }
      if (fill) {
        fill.style.width = (total ? ((index + 1) / total) * 100 : 0) + '%';
      }
      if (countEl) {
        countEl.textContent = (total ? index + 1 : 0) + ' / ' + total;
      }
      if (prev) {
        prev.setAttribute('aria-disabled', index <= 0 ? 'true' : 'false');
      }
      if (next) {
        next.setAttribute('aria-disabled', index >= total - 1 ? 'true' : 'false');
      }
      root.dispatchEvent(new CustomEvent('gs-mobile-deck-change', {
        bubbles: true,
        detail: { index: index, count: total, category: category }
      }));
    }

    function go(i) {
      var total = visible().length;
      index = Math.max(0, Math.min(total - 1, i));
      render();
    }

    function setCategory(key) {
      category = key || '';
      index = 0;
      if (select && select.value !== category) {
        select.value = category;
      }
      if (cats) {
        Array.prototype.forEach.call(cats.querySelectorAll('[data-gs-mobile-category]'), function (el) {
          el.setAttribute('aria-pressed', (el.getAttribute('data-gs-mobile-category') || '') === category ? 'true' : 'false');
        });
      }
      render();
    }

    buildOptions();

    if (select) {
      select.addEventListener('change', function () {
        setCategory(select.value);
      });
    }
    if (cats) {
      cats.addEventListener('click', function (e) {
        var el = e.target.closest('[data-gs-mobile-category]');
        if (el && cats.contains(el)) {
          e.preventDefault();
          setCategory(el.getAttribute('data-gs-mobile-category'));
        }
      });
    }
    if (prev) {
      prev.addEventListener('click', function () { go(index - 1); });
    }
    if (next) {
      next.addEventListener('click', function () { go(index + 1); });
    }
    root.addEventListener('keydown', function (e) {
      if (e.target.closest('select, input, textarea')) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(index + 1);
      }
      else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(index - 1);
      }
    });

    var startX = null;
    var startY = null;
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) {
        return;
      }
      startX = e.clientX;
      startY = e.clientY;
    });
    track.addEventListener('pointerup', function (e) {
      if (startX === null) {
        return;
      }
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      startX = null;
      if (Math.abs(dx) >= SWIPE && Math.abs(dx) > Math.abs(dy)) {
        go(dx < 0 ? index + 1 : index - 1);
      }
    });
    track.addEventListener('pointercancel', function () {
      startX = null;
    });

    root.gsMobileUiPresentationDeck = {
      next: function () { go(index + 1); },
      prev: function () { go(index - 1); },
      go: go,
      category: setCategory,
      index: function () { return index; },
      count: function () { return visible().length; }
    };
    root.setAttribute('data-gs-mobile-ready', 'true');
    render();
  }

  Drupal.behaviors.gsMobileUiPresentationDeck = {
    attach: function (context) {
      once('gs-mobile-deck', '[data-gs-mobile-deck]', context).forEach(setup);
    }
  };
})(Drupal, once);
