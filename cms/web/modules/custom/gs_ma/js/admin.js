(function (Drupal, once) {
  Drupal.behaviors.gsMaBuilder = {
    attach(context) {
      once('gs-ma-builder', '#gs-ma-canvas', context).forEach((root) => {
        const camps = (drupalSettings.gsMa && drupalSettings.gsMa.campaigns) || [];
        root.innerHTML = camps.map((c) => {
          const steps = (c.graph && c.graph.steps) || {};
          const nodes = Object.keys(steps).map((id) => {
            const s = steps[id];
            const kind = s.type || 'action';
            const label = s.action || s.type || id;
            return `<span class="gs-ma-node ${kind}" data-step="${id}">${id}<br>${label}</span>`;
          }).join('<span aria-hidden="true"> → </span>');
          return `<section class="gs-ma-campaign"><h3>${c.label}</h3><p>${c.domain} · ${c.list}</p><div>${nodes}</div></section>`;
        }).join('');
      });
    },
  };
})(Drupal, once);
