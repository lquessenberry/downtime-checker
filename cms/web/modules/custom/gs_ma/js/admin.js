(function (Drupal, once) {
  Drupal.behaviors.gsMaBuilder = {
    attach(context) {
      once('gs-ma-builder', '#gs-ma-canvas', context).forEach((root) => {
        const camps = (drupalSettings.gsMa && drupalSettings.gsMa.campaigns) || [];
        const doc = root.ownerDocument;
        const text = (value) => (value === null || value === undefined ? '' : String(value));
        const fragment = doc.createDocumentFragment();
        camps.forEach((c) => {
          const section = doc.createElement('section');
          section.className = 'gs-ma-campaign';
          const heading = doc.createElement('h3');
          heading.textContent = text(c.label);
          const meta = doc.createElement('p');
          meta.textContent = text(c.domain) + ' · ' + text(c.list);
          const graph = doc.createElement('div');
          const steps = (c.graph && c.graph.steps) || {};
          Object.keys(steps).forEach((id, index) => {
            const s = steps[id];
            const kind = s.type || 'action';
            const label = s.action || s.type || id;
            if (index > 0) {
              const arrow = doc.createElement('span');
              arrow.setAttribute('aria-hidden', 'true');
              arrow.textContent = ' → ';
              graph.appendChild(arrow);
            }
            const node = doc.createElement('span');
            node.setAttribute('class', 'gs-ma-node ' + text(kind));
            node.setAttribute('data-step', id);
            node.appendChild(doc.createTextNode(id));
            node.appendChild(doc.createElement('br'));
            node.appendChild(doc.createTextNode(text(label)));
            graph.appendChild(node);
          });
          section.appendChild(heading);
          section.appendChild(meta);
          section.appendChild(graph);
          fragment.appendChild(section);
        });
        root.textContent = '';
        root.appendChild(fragment);
      });
    },
  };
})(Drupal, once);
