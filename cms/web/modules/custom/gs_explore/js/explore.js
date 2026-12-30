(function () {
  function sid() {
    try {
      var k = 'gsx_sid';
      var v = localStorage.getItem(k);
      if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(k, v); }
      return v;
    } catch (e) { return 'anon'; }
  }
  function send(type, detail) {
    var url = document.body.getAttribute('data-gsx-event-url') || '/explore/event';
    var payload = JSON.stringify({ type: type, path: location.pathname, sid: sid(), detail: detail || '' });
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([payload], { type: 'application/json' }));
    } else {
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: payload, credentials: 'same-origin' }).catch(function () {});
    }
  }
  document.querySelectorAll('[data-gsx-map]').forEach(function (a) {
    a.addEventListener('click', function () { send('map_open', a.getAttribute('href') || ''); });
  });
  var share = document.querySelector('[data-gsx-share]');
  if (share) {
    share.addEventListener('click', function (ev) {
      send('result_share', share.getAttribute('href') || '');
      if (navigator.clipboard && share.getAttribute('href')) {
        ev.preventDefault();
        navigator.clipboard.writeText(location.origin + share.getAttribute('href')).catch(function () {});
      }
    });
  }
  document.querySelectorAll('form[data-gs-funnel-form], form[action="/gs/funnel/subscribe"]').forEach(function (form) {
    form.addEventListener('submit', function (ev) {
      send('lead_submit', form.querySelector('[name=list]:checked') ? form.querySelector('[name=list]:checked').value : (form.querySelector('[name=list]') || {}).value || '');
      if (!window.fetch) { return; }
      ev.preventDefault();
      var data = new FormData(form);
      fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' }, credentials: 'same-origin' })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.ok, j: j }; }); })
        .then(function (res) {
          var st = form.querySelector('.gsx-status');
          if (st) { st.textContent = res.ok ? 'Thanks. Check your inbox. You can unsubscribe from any email.' : 'Please check the email and consent box, then try again.'; }
        })
        .catch(function () { form.submit(); });
    });
  });
})();
