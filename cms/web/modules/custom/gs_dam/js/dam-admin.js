(function (Drupal) {
  Drupal.behaviors.gsDamAdmin = {
    attach(context) {
      const root = context.querySelector('[data-gs-dam-picker]');
      if (!root || root.dataset.gsDamReady) {
        return;
      }
      root.dataset.gsDamReady = '1';
      root.addEventListener('click', (ev) => {
        const btn = ev.target.closest('[data-gs-dam-pick]');
        if (!btn) {
          return;
        }
        const url = btn.getAttribute('data-url') || '';
        const target = root.getAttribute('data-target');
        if (target) {
          const field = document.querySelector(target);
          if (field) {
            field.value = url;
            field.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        if (navigator.clipboard && url) {
          navigator.clipboard.writeText(url).catch(() => {});
        }
        btn.setAttribute('aria-pressed', 'true');
      });
    },
  };
})(Drupal);
