(function () {
  const key = 'gs_ma_vid';
  let vid = localStorage.getItem(key);
  if (!vid) {
    vid = 'v' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(key, vid);
  }
  const params = new URLSearchParams(location.search);
  const path = location.pathname;
  let type = 'visit';
  if (path.indexOf('/wiki') === 0) type = 'wiki';
  else if (path.indexOf('/globe') === 0 || path.indexOf('/go/map') === 0) type = 'map';
  else if (path.indexOf('/explore') === 0 && path.indexOf('quiz') !== -1) type = 'quiz';
  else if (path.indexOf('/explore') === 0 || path.indexOf('/tour') !== -1) type = 'tour';
  const body = {
    type,
    visitor_id: vid,
    path,
    domain: location.hostname.replace(/^www\./, ''),
    utm_source: params.get('utm_source') || '',
    utm_medium: params.get('utm_medium') || '',
    utm_campaign: params.get('utm_campaign') || '',
    utm_term: params.get('utm_term') || '',
    utm_content: params.get('utm_content') || '',
  };
  fetch('/gs/ma/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    credentials: 'same-origin',
    keepalive: true,
  }).catch(function () {});
})();
