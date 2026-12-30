(function () {
  function openDemo(src, title) {
    let dialog = document.querySelector('dialog.gs-demo-modal');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'gs-demo-modal';
      dialog.innerHTML = '<form method="dialog"><button type="submit" aria-label="Close">Close</button></form><video controls playsinline preload="none"></video>';
      document.body.appendChild(dialog);
    }
    const video = dialog.querySelector('video');
    video.removeAttribute('autoplay');
    video.src = src;
    video.setAttribute('title', title || 'Demo video');
    dialog.showModal();
  }
  document.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-gs-demo]');
    if (!btn) {
      return;
    }
    ev.preventDefault();
    openDemo(btn.getAttribute('data-gs-demo'), btn.getAttribute('data-gs-demo-title') || '');
  });
})();
