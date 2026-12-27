/* Bottom ticker. Shows only the Live Global News (GDELT) items from gdelt-news.js:
   the newest ~3 h headlines with real page titles, or newer items if there are
   too few. Only the headline text is shown (no outlet or domain names); the
   " • " separators between items stay. It loads even when the News layer is off. No outbound links: clicking an item flies the globe to its pin and
   opens its card (and turns the layer on if it is off). Titles are plain text. */
(function () {
  var track = document.getElementById("status-track");
  if (!track) return;
  track.dataset.news = "1";
  track.textContent = "Loading news...";
  var SEV = { 1: "#fbbf24", 2: "#f97316", 3: "#ef4444" };
  var lastKey = "";

  function restart(count) {
    track.style.animation = "none";
    void track.offsetWidth;
    track.style.animation = "";
    track.style.animationDuration = Math.round(Math.max(100, count * 5) * 5 / 3) + "s";
    track.style.paddingLeft = "";
  }

  function choose(items) {
    var now = Math.floor(Date.now() / 1000);
    var day = items.filter(function (it) { return it.t >= now - 86400; });
    day.sort(function (a, b) { return b.t - a.t; });
    var recent = day.filter(function (it) { return it.recent && it.r; });
    var out = recent.slice(0, 40);
    if (out.length < 8) {
      var have = {};
      out.forEach(function (it) { have[it.id] = true; });
      for (var i = 0; i < day.length && out.length < 20; i += 1) if (!have[day[i].id]) out.push(day[i]);
      out.sort(function (a, b) { return b.t - a.t; });
    }
    return out;
  }

  function show(items) {
    var list = choose(items || []);
    if (!list.length) {
      if (!lastKey) track.textContent = "News temporarily unavailable";
      return;
    }
    var key = list.map(function (it) { return it.id; }).join(",");
    if (key === lastKey) return;
    lastKey = key;
    var frag = document.createDocumentFragment();
    list.forEach(function (it, i) {
      if (i) frag.appendChild(document.createTextNode(" • "));
      var b = document.createElement("button");
      b.type = "button";
      b.className = "gn-tick";
      b.setAttribute("data-gn-id", String(it.id));
      b.title = "Show this news on the globe";
      var dot = document.createElement("span");
      dot.className = "gn-tick-sev";
      dot.style.background = SEV[it.s] || SEV[1];
      b.appendChild(dot);
      b.appendChild(document.createTextNode(it.h));
      frag.appendChild(b);
    });
    track.replaceChildren(frag);
    restart(list.length);
  }

  track.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("button.gn-tick");
    if (!b) return;
    ev.preventDefault();
    if (window.GsaNews) window.GsaNews.showById(b.getAttribute("data-gn-id"));
  });

  function start() {
    if (!window.GsaNews) { track.textContent = "News temporarily unavailable"; return; }
    window.GsaNews.onUpdate(show);
    window.GsaNews.load(false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
