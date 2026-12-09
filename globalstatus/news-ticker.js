/* Bottom ticker. BBC News headlines, refreshed every 5 minutes.
   The BBC feed does not allow a browser fetch, so this uses the rss2json proxy.
   Titles are inserted as text. A link is kept only when it is http or https. */
(function () {
  var FEED = "https://feeds.bbci.co.uk/news/world/rss.xml";
  var track = document.getElementById("status-track");
  if (!track) return;
  track.dataset.news = "1";
  track.textContent = "Loading news...";

  function safeLink(url) {
    try {
      var parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return "";
      return parsed.href;
    } catch (error) {
      return "";
    }
  }

  function restart() {
    track.style.animation = "none";
    void track.offsetWidth;
    track.style.animation = "";
  }

  function showItems(items) {
    var frag = document.createDocumentFragment();
    var count = 0;
    items.forEach(function (item) {
      var title = item && item.title ? String(item.title).trim() : "";
      var href = item && item.link ? safeLink(item.link) : "";
      if (!title || !href) return;
      if (count) frag.appendChild(document.createTextNode(" • "));
      var link = document.createElement("a");
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = title;
      frag.appendChild(link);
      count += 1;
    });
    if (!count) {
      track.textContent = "News temporarily unavailable";
      return;
    }
    track.replaceChildren(frag);
    restart();
  }

  function loadNews() {
    var rssUrl = encodeURIComponent(FEED);
    return fetch("https://api.rss2json.com/v1/api.json?rss_url=" + rssUrl)
      .then(function (res) {
        if (!res.ok) throw new Error("bad status");
        return res.json();
      })
      .then(function (data) {
        if (!data.items || !data.items.length) throw new Error("No items");
        showItems(data.items);
      })
      .catch(function () {
        track.textContent = "News temporarily unavailable";
      });
  }

  loadNews();
  setInterval(loadNews, 300000);
})();
