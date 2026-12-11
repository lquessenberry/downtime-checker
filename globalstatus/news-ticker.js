/* Bottom ticker. Headlines from several news feeds, refreshed every 5 minutes.
   The feeds do not allow a browser fetch, so this uses the rss2json proxy.
   Titles are inserted as text. A link is kept only when it is http or https.
   The lines scroll the full width of the bar. This does not type them. */
(function () {
  var FEEDS = [
    { name: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
    { name: "BBC News", url: "https://feeds.bbci.co.uk/news/rss.xml" },
    { name: "NPR", url: "https://feeds.npr.org/1001/rss.xml" },
    { name: "Guardian", url: "https://www.theguardian.com/world/rss" },
    { name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml" },
    { name: "DW", url: "https://rss.dw.com/rdf/rss-en-all" },
    { name: "France 24", url: "https://www.france24.com/en/rss" },
    { name: "ABC", url: "https://abcnews.go.com/abcnews/internationalheadlines" },
    { name: "UN News", url: "https://news.un.org/feed/subscribe/en/news/all/rss.xml" }
  ];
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

  function norm(title) {
    return String(title || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function mix(lists) {
    var used = {};
    var index = [];
    var out = [];
    var f;
    for (f = 0; f < lists.length; f += 1) index.push(0);
    var added = true;
    while (added) {
      added = false;
      for (f = 0; f < lists.length; f += 1) {
        var list = lists[f];
        while (index[f] < list.items.length) {
          var item = list.items[index[f]];
          index[f] += 1;
          var title = item && item.title ? String(item.title).trim() : "";
          var href = item && item.link ? safeLink(item.link) : "";
          var key = norm(title);
          if (!title || !href || !key || used[key]) continue;
          used[key] = true;
          out.push({ title: list.name + " · " + title, link: href });
          added = true;
          break;
        }
      }
    }
    return out;
  }

  function restart(count) {
    track.style.animation = "none";
    void track.offsetWidth;
    track.style.animation = "";
    // Another 40 percent slower. The last pace was max(100, count * 5).
    track.style.animationDuration = Math.round(Math.max(100, count * 5) * 5 / 3) + "s";
    track.style.paddingLeft = "";
  }

  function showItems(items) {
    var frag = document.createDocumentFragment();
    var count = 0;
    items.forEach(function (item) {
      if (count) frag.appendChild(document.createTextNode(" • "));
      var link = document.createElement("a");
      link.href = item.link;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = item.title;
      frag.appendChild(link);
      count += 1;
    });
    if (!count) {
      track.textContent = "News temporarily unavailable";
      return;
    }
    track.replaceChildren(frag);
    restart(count);
  }

  function loadFeed(feed) {
    var rssUrl = encodeURIComponent(feed.url);
    return fetch("https://api.rss2json.com/v1/api.json?rss_url=" + rssUrl)
      .then(function (res) {
        if (!res.ok) throw new Error("bad status");
        return res.json();
      })
      .then(function (data) {
        return { name: feed.name, items: data.items || [] };
      })
      .catch(function () {
        return { name: feed.name, items: [] };
      });
  }

  function loadNews() {
    return Promise.all(FEEDS.map(loadFeed)).then(function (lists) {
      var items = mix(lists);
      if (!items.length) track.textContent = "News temporarily unavailable";
      else showItems(items);
    });
  }

  loadNews();
  setInterval(loadNews, 300000);
})();
