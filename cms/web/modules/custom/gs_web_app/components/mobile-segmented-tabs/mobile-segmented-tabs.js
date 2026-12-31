/**
 * @file
 * Map / Explore / Details segmented tabs for phones.
 *
 * WAI-ARIA tabs pattern: Left/Right arrows, Home and End move between tabs
 * (automatic activation); only the selected tab is in the tab order. Above
 * 800px the tab list is hidden and all panels show.
 *
 * API: element.gsMobileUiSegmentedTabs.select(n) (1 to 3), .selected().
 * Events: "gs-mobile-tab-change" (bubbles) with detail { tab }.
 */
(function (Drupal, once) {
  'use strict';

  function setup(root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[data-gs-mobile-tab]'));
    var panels = Array.prototype.slice.call(root.querySelectorAll('[data-gs-mobile-tabpanel]'));
    var current = parseInt(root.getAttribute('data-gs-mobile-selected'), 10) || 1;

    function select(n, focus) {
      n = Math.max(1, Math.min(tabs.length, n));
      current = n;
      root.setAttribute('data-gs-mobile-selected', String(n));
      tabs.forEach(function (t, i) {
        var on = i + 1 === n;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.setAttribute('tabindex', on ? '0' : '-1');
        if (on && focus) {
          t.focus();
        }
      });
      panels.forEach(function (p, i) {
        p.classList.toggle('is-gs-mobile-active', i + 1 === n);
      });
      root.dispatchEvent(new CustomEvent('gs-mobile-tab-change', { bubbles: true, detail: { tab: n } }));
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        select(i + 1, false);
      });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') { n = (i + 1) % tabs.length + 1; }
        else if (e.key === 'ArrowLeft') { n = (i - 1 + tabs.length) % tabs.length + 1; }
        else if (e.key === 'Home') { n = 1; }
        else if (e.key === 'End') { n = tabs.length; }
        if (n !== null) {
          e.preventDefault();
          select(n, true);
        }
      });
    });

    root.gsMobileUiSegmentedTabs = {
      select: function (n) { select(n, false); },
      selected: function () { return current; }
    };
    root.setAttribute('data-gs-mobile-ready', 'true');
    select(current, false);
  }

  Drupal.behaviors.gsMobileUiSegmentedTabs = {
    attach: function (context) {
      once('gs-mobile-tabs', '[data-gs-mobile-tabs]', context).forEach(setup);
    }
  };
})(Drupal, once);
