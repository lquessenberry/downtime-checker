/**
 * @file
 * Collapsible bottom sheet for simulator and filter inputs (phones only).
 *
 * The toggle is a real button with aria-expanded/aria-controls. Escape
 * collapses an open sheet and returns focus to the toggle. On desktop the
 * sheet markup stays in normal flow and nothing is changed.
 *
 * API: element.gsMobileFormSheet.open(), .close().
 * Events: "gsm-sheet-toggle" (bubbles) with detail { open }.
 */
(function (Drupal, once) {
  'use strict';

  var MOBILE = '(max-width: 800px)';

  function isMobile() {
    return window.matchMedia(MOBILE).matches;
  }

  function setOpen(sheet, open, focusToggle) {
    var toggle = sheet.querySelector('[data-gsm-sheet-toggle]');
    sheet.setAttribute('data-gsm-open', open ? 'true' : 'false');
    if (toggle) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (focusToggle) {
        toggle.focus();
      }
    }
    sheet.dispatchEvent(new CustomEvent('gsm-sheet-toggle', { bubbles: true, detail: { open: open } }));
  }

  Drupal.behaviors.gsMobileFormSheet = {
    attach: function (context) {
      once('gsm-sheet', '[data-gsm-sheet]', context).forEach(function (sheet) {
        var toggle = sheet.querySelector('[data-gsm-sheet-toggle]');
        if (!toggle) {
          return;
        }
        toggle.addEventListener('click', function () {
          if (!isMobile()) {
            return;
          }
          setOpen(sheet, sheet.getAttribute('data-gsm-open') !== 'true', false);
        });
        sheet.addEventListener('keydown', function (e) {
          if (e.key === 'Escape' && isMobile() && sheet.getAttribute('data-gsm-open') === 'true') {
            e.stopPropagation();
            setOpen(sheet, false, true);
          }
        });
        sheet.gsMobileFormSheet = {
          open: function () { setOpen(sheet, true, false); },
          close: function () { setOpen(sheet, false, false); }
        };
      });
    }
  };
})(Drupal, once);
