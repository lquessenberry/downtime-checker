(function () {
  var btn = document.querySelector('[data-gsb-menu-toggle]');
  var drawer = document.querySelector('[data-gsb-menu-drawer]');
  if (btn && drawer) {
    btn.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  var sel = document.querySelector('[data-gsb-preview-select]');
  if (sel) {
    sel.addEventListener('change', function () {
      var d = sel.value;
      if (!d) return;
      var u = new URL(window.location.href);
      u.searchParams.set('brand_preview', d);
      window.location.href = u.toString();
    });
  }
})();
