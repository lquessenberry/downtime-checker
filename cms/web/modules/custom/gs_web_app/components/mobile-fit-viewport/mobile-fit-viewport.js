/**
 * @file
 * Fit-to-width frame with explicit zoom buttons for maps, canvases and SVGs.
 *
 * On phones the stage is scaled so its natural width fits the frame. Zoom in
 * and zoom out change the scale in steps; Fit returns to fit-to-width. A
 * sizer element keeps the scroll area the size of the scaled content, so the
 * page itself never scrolls sideways. Above 800px nothing is scaled.
 *
 * API: element.gsMobileUiFitViewport.zoomIn(), .zoomOut(), .fit(), .scale().
 */
(function (Drupal, once) {
  'use strict';

  var MOBILE = '(max-width: 800px)';
  var STEP = 1.5;

  function setup(root) {
    var frame = root.querySelector('[data-gs-mobile-fit-frame]');
    var stage = root.querySelector('[data-gs-mobile-fit-stage]');
    var level = root.querySelector('[data-gs-mobile-fit-level]');
    var maxZoom = parseFloat(root.getAttribute('data-gs-mobile-fit-max')) || 4;
    if (!frame || !stage) {
      return;
    }
    var sizer = document.createElement('div');
    sizer.className = 'gs-mobile-fit__sizer';
    stage.parentNode.insertBefore(sizer, stage);
    sizer.appendChild(stage);

    var natural = 0;
    var naturalH = 0;
    var zoom = 1;

    function measure() {
      stage.style.transform = 'none';
      stage.style.width = '';
      var content = stage.firstElementChild;
      var w = 0;
      var h = 0;
      if (content && content.tagName && content.tagName.toLowerCase() === 'svg' && content.viewBox && content.viewBox.baseVal && content.viewBox.baseVal.width) {
        w = content.viewBox.baseVal.width;
        h = content.viewBox.baseVal.height;
      }
      else if (content && content.tagName === 'CANVAS') {
        w = content.width;
        h = content.height;
      }
      if (!w) {
        w = stage.scrollWidth;
        h = stage.scrollHeight;
      }
      natural = w;
      naturalH = h;
      stage.style.transform = '';
    }

    function apply(announce) {
      if (!window.matchMedia(MOBILE).matches) {
        root.removeAttribute('data-gs-mobile-ready');
        stage.style.width = '';
        sizer.style.width = '';
        sizer.style.height = '';
        return;
      }
      root.setAttribute('data-gs-mobile-ready', 'true');
      measure();
      var fw = frame.clientWidth;
      if (!natural || !fw) {
        return;
      }
      var fit = Math.min(1, fw / natural);
      // Content narrower than the frame still fills it when zoomed out to fit.
      if (natural < fw) {
        fit = fw / natural;
      }
      var scale = fit * zoom;
      stage.style.width = natural + 'px';
      if (naturalH) {
        stage.style.height = naturalH + 'px';
      }
      root.style.setProperty('--gs-mobile-fit-scale', String(scale));
      root.style.setProperty('--gs-mobile-fit-natural', natural + 'px');
      sizer.style.width = Math.ceil(natural * scale) + 'px';
      sizer.style.height = Math.ceil((naturalH || stage.scrollHeight) * scale) + 'px';
      var out = root.querySelector('[data-gs-mobile-zoom="out"]');
      var inn = root.querySelector('[data-gs-mobile-zoom="in"]');
      if (out) {
        out.setAttribute('aria-disabled', zoom <= 1 ? 'true' : 'false');
      }
      if (inn) {
        inn.setAttribute('aria-disabled', zoom >= maxZoom ? 'true' : 'false');
      }
      if (announce && level) {
        level.textContent = Drupal.t('Zoom @pct%', { '@pct': Math.round(zoom * 100) });
      }
    }

    function zoomIn() {
      zoom = Math.min(maxZoom, zoom * STEP);
      apply(true);
    }
    function zoomOut() {
      zoom = Math.max(1, zoom / STEP);
      apply(true);
    }
    function fit() {
      zoom = 1;
      frame.scrollLeft = 0;
      frame.scrollTop = 0;
      apply(true);
    }

    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gs-mobile-zoom]');
      if (!b || !root.contains(b)) {
        return;
      }
      var kind = b.getAttribute('data-gs-mobile-zoom');
      if (kind === 'in') { zoomIn(); }
      else if (kind === 'out') { zoomOut(); }
      else { fit(); }
    });
    root.addEventListener('keydown', function (e) {
      if (e.target.closest('input, textarea, select')) {
        return;
      }
      if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomIn(); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomOut(); }
      else if (e.key === '0') { e.preventDefault(); fit(); }
    });

    var pending = false;
    window.addEventListener('resize', function () {
      if (!pending) {
        pending = true;
        window.requestAnimationFrame(function () {
          pending = false;
          apply(false);
        });
      }
    });
    stage.addEventListener('load', function () { apply(false); }, true);

    root.gsMobileUiFitViewport = {
      zoomIn: zoomIn,
      zoomOut: zoomOut,
      fit: fit,
      scale: function () { return parseFloat(root.style.getPropertyValue('--gs-mobile-fit-scale')) || 1; }
    };
    apply(false);
  }

  Drupal.behaviors.gsMobileUiFitViewport = {
    attach: function (context) {
      once('gs-mobile-fit', '[data-gs-mobile-fit]', context).forEach(setup);
    }
  };
})(Drupal, once);
