/**
 * Host side of the Next.js admin panels (WOR-34).
 *
 * - Resizes the same-origin frame to its content height ("gs-admin-ui:height").
 * - Relays live values ("gs-admin-ui:values") to the WOR-33 app preview pane
 *   when it is on the page, as a DOM event the pane can listen for.
 * Messages are accepted only from this origin and only from the panel frame.
 */
(function () {
  'use strict';
  var frames = document.querySelectorAll('iframe.gs-nextpanel__frame');
  if (!frames.length) return;
  window.addEventListener('message', function (e) {
    if (e.origin !== window.location.origin || !e.data || typeof e.data !== 'object') return;
    var src = null;
    frames.forEach(function (f) { if (f.contentWindow === e.source) src = f; });
    if (!src) return;
    if (e.data.type === 'gs-admin-ui:height' && typeof e.data.height === 'number') {
      src.style.height = Math.max(480, Math.min(20000, Math.ceil(e.data.height))) + 'px';
    }
    else if (e.data.type === 'gs-admin-ui:values') {
      document.dispatchEvent(new CustomEvent('gs-preview:values', { detail: { panel: e.data.panel, values: e.data.values } }));
    }
  });
})();
