/**
 * @file
 * Three-step wizard for long simulator forms on phones.
 *
 * Steps: 1 location/preset, 2 parameters, 3 results. Back/Next and the step
 * buttons move between them; focus moves to the shown step panel and a polite
 * live region announces the step. Above 800px every panel is shown and the
 * controls are hidden by CSS.
 *
 * API: element.gsMobileUiSimStepper.go(n), .next(), .back(), .current().
 * Events: "gs-mobile-step-change" (bubbles) with detail { step }.
 */
(function (Drupal, once) {
  'use strict';

  var MOBILE = '(max-width: 800px)';

  function setup(root) {
    var panels = Array.prototype.slice.call(root.querySelectorAll('[data-gs-mobile-stepper-panel]'));
    var steps = Array.prototype.slice.call(root.querySelectorAll('[data-gs-mobile-stepper-goto]'));
    var back = root.querySelector('[data-gs-mobile-stepper-back]');
    var next = root.querySelector('[data-gs-mobile-stepper-next]');
    var status = root.querySelector('[data-gs-mobile-stepper-status]');
    var current = parseInt(root.getAttribute('data-gs-mobile-step'), 10) || 1;

    function show(n, focus) {
      n = Math.max(1, Math.min(panels.length, n));
      current = n;
      root.setAttribute('data-gs-mobile-step', String(n));
      panels.forEach(function (p) {
        p.classList.toggle('is-gs-mobile-active', parseInt(p.getAttribute('data-gs-mobile-stepper-panel'), 10) === n);
      });
      steps.forEach(function (b) {
        if (parseInt(b.getAttribute('data-gs-mobile-stepper-goto'), 10) === n) {
          b.setAttribute('aria-current', 'step');
        }
        else {
          b.removeAttribute('aria-current');
        }
      });
      if (back) {
        back.setAttribute('aria-disabled', n === 1 ? 'true' : 'false');
      }
      if (next) {
        next.hidden = n === panels.length;
      }
      if (focus) {
        if (status) {
          var labelEl = steps[n - 1] ? steps[n - 1].querySelector('.gs-mobile-stepper__name') : null;
          status.textContent = Drupal.t('Step @n of @total: @name', {
            '@n': n,
            '@total': panels.length,
            '@name': labelEl ? labelEl.textContent.trim() : ''
          });
        }
        if (window.matchMedia(MOBILE).matches && panels[n - 1]) {
          panels[n - 1].focus();
        }
      }
      root.dispatchEvent(new CustomEvent('gs-mobile-step-change', { bubbles: true, detail: { step: n } }));
    }

    steps.forEach(function (b) {
      b.addEventListener('click', function () {
        show(parseInt(b.getAttribute('data-gs-mobile-stepper-goto'), 10), true);
      });
    });
    if (back) {
      back.addEventListener('click', function () {
        if (current > 1) {
          show(current - 1, true);
        }
      });
    }
    if (next) {
      next.addEventListener('click', function () {
        show(current + 1, true);
      });
    }
    root.gsMobileUiSimStepper = {
      go: function (n) { show(n, false); },
      next: function () { show(current + 1, false); },
      back: function () { show(current - 1, false); },
      current: function () { return current; }
    };
    root.setAttribute('data-gs-mobile-ready', 'true');
    show(current, false);
  }

  Drupal.behaviors.gsMobileUiSimStepper = {
    attach: function (context) {
      once('gs-mobile-stepper', '[data-gs-mobile-stepper]', context).forEach(setup);
    }
  };
})(Drupal, once);
