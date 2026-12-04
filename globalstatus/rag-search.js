(function () {
  var q = document.getElementById('q'), out = document.getElementById('out'), meta = document.getElementById('meta');
  var here = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : null; }
  function cite(r) {
    var s = r.source_layer; if (!s) return '';
    var credit = s.credit ? (safeUrl(s.credit_url) ? '<a href="' + esc(s.credit_url) + '" rel="noopener" target="_blank">' + esc(s.credit) + '</a>' : esc(s.credit)) : 'credit: see the layer';
    return '<div class="cite">Layer <b>' + esc(s.name) + '</b>' + (s.group ? ' · ' + esc(s.group) : '') + ' · ' + credit + (s.licence ? ' · ' + esc(s.licence) : '') + '</div>';
  }
  function card(r) {
    var d = r.distance_km != null ? ' · ' + r.distance_km + ' km' : '';
    var link = r.url && safeUrl(r.url) ? ' · <a href="' + esc(r.url) + '" rel="noopener" target="_blank">open source site</a>' : '';
    return '<article class="card" data-type="' + esc(r.type) + '"><h2>' + esc(r.title) + '</h2><span class="tag">' + esc(r.type.replace('_', ' ')) + '</span>' +
      '<span class="cite">' + esc(r.place || '') + d + link + '</span><div class="snip">' + esc(r.snippet) + '</div>' + cite(r) + '</article>';
  }
  function live(t) {
    var sum = t.summary ? Object.keys(t.summary).map(function (k) { return esc(k) + ': ' + esc(t.summary[k]); }).join(' · ') : '';
    return '<article class="card live" data-tool="layer_live"><h2>Live snapshot: ' + esc(t.name) + '</h2><div class="snip">As of <b>' + esc(t.as_of) + '</b> UTC (' + Math.round(t.age_s / 60) + ' min ago)' +
      (t.count != null ? ' · ' + esc(t.count) + ' items' : '') + (sum ? '<br>' + sum : '') + '</div><div class="cite">' + esc(t.note) + (t.credit ? ' Credit: ' + esc(t.credit) : '') + '</div></article>';
  }
  function run(text) {
    if (!text) return;
    q.value = text; meta.textContent = 'Searching…'; out.innerHTML = '';
    var u = 'api/rag/search?q=' + encodeURIComponent(text) + (here ? '&lat=' + here.lat + '&lon=' + here.lon : '');
    var t0 = performance.now();
    fetch(u).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (x) {
      if (!x.ok) { meta.innerHTML = '<span class="err">' + esc(x.j.error || 'Search failed') + '</span>'; return; }
      var j = x.j, p = j.parsed || {};
      meta.textContent = j.results.length + ' results' + (p.place ? ' near/in ' + p.place.name : '') + ' · ' + j.mode + ' search · ' + Math.round(performance.now() - t0) + ' ms';
      out.innerHTML = (j.tools || []).filter(function (t) { return t.tool === 'layer_live'; }).map(live).join('') + j.results.map(card).join('') || '<p class="sub">Nothing found.</p>';
    }).catch(function () { meta.innerHTML = '<span class="err">Search is unavailable right now.</span>'; });
  }
  document.getElementById('f').addEventListener('submit', function (e) { e.preventDefault(); run(q.value.trim()); });
  document.getElementById('chips').addEventListener('click', function (e) { if (e.target.tagName === 'BUTTON' && e.target.id !== 'loc') run(e.target.textContent); });
  document.getElementById('loc').addEventListener('click', function () {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(function (p) { here = { lat: p.coords.latitude.toFixed(3), lon: p.coords.longitude.toFixed(3) }; meta.textContent = 'Using your location for this tab only. Not stored.'; }, function () { meta.textContent = 'Location was not shared.'; });
  });
  var m = /[?&]q=([^&]*)/.exec(location.search); if (m) run(decodeURIComponent(m[1].replace(/\+/g, ' ')));
})();
