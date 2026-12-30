/* globalbigfootsightings.app Presentation Mode adapter */
(function () {
  "use strict";
  if (!window.SitePresentation) return;
  var V = document.body.dataset.version || "";
  var dataCache = null;

  async function loadReports() {
    if (dataCache) return dataCache;
    var bf = [], cr = {};
    try { bf = await fetch("/bigfoot-web/data/bigfoot.json?v=" + encodeURIComponent(V)).then(function (r) { return r.json(); }); } catch (e) {}
    try { cr = await fetch("/bigfoot-web/data/cryptids.json?v=" + encodeURIComponent(V)).then(function (r) { return r.json(); }); } catch (e) {}
    // bigfoot.json is packed: rows are [id, lat, lon, placeIndex, typeIndex, ...].
    var bfRows = [];
    if (bf && Array.isArray(bf.rows)) {
      bf.rows.forEach(function (r) {
        if (!Array.isArray(r) || typeof r[1] !== "number" || typeof r[2] !== "number") return;
        var place = (Array.isArray(bf.places) && bf.places[r[3]]) || "Location not specified";
        var type = (Array.isArray(bf.types) && bf.types[r[4]]) || "Bigfoot";
        bfRows.push({ id: r[0], lat: r[1], lon: r[2], t: type + " · " + place, st: place });
      });
    } else if (Array.isArray(bf)) {
      bfRows = bf;
    }
    // cryptids.json is a flat array; group it by each record's k field.
    var crByKey = {};
    if (Array.isArray(cr)) {
      cr.forEach(function (p) {
        if (!p || !p.k) return;
        (crByKey[p.k] = crByKey[p.k] || []).push(p);
      });
    } else if (cr && typeof cr === "object") {
      crByKey = cr;
    }
    dataCache = { bf: bfRows, cr: crByKey };
    return dataCache;
  }

  window.SitePresentation.init({
    siteTitle: "Global Bigfoot Sightings",
    getData: async function () {
      var catalog = window.BF_CATALOG || [];
      var reports = await loadReports();
      var catNames = [];
      var seen = new Set();
      catalog.forEach(function (c) {
        if (!seen.has(c.category)) { seen.add(c.category); catNames.push(c.category); }
      });
      var categories = catNames.map(function (name) {
        return { id: name, title: name, color: "#ffcf5a" };
      });
      categories.push({ id: "featured-reports", title: "Featured Bigfoot Sighting Reports", color: "#fb923c" });

      var items = [];
      catalog.forEach(function (c) {
        var pts = [];
        var lat = 44.5, lon = -121.5;
        if (c.k === "bigfoot" && reports.bf.length) {
          pts = reports.bf.slice(0, 120).map(function (r) { return { lat: r.lat, lon: r.lon, label: r.t || r.st || "Bigfoot sighting" }; });
          lat = 45.5; lon = -122.0;
        } else if (reports.cr && Array.isArray(reports.cr[c.k]) && reports.cr[c.k].length) {
          var arr = reports.cr[c.k];
          pts = arr.map(function (r) { return { lat: r.lat, lon: r.lon, label: r.n || r.t || c.title }; });
          if (typeof arr[0].lat === "number") { lat = arr[0].lat; lon = arr[0].lon; }
        }
        items.push({
          id: "cat-" + c.k,
          title: c.title,
          desc: c.desc || "",
          category: c.category,
          categoryLabel: c.category,
          badge: (c.count ? c.count.toLocaleString() + " reports" : c.region),
          color: c.color || "#ffcf5a",
          image: "/bigfoot-web/img/" + c.k + ".webp?v=" + encodeURIComponent(V),
          lat: lat,
          lon: lon,
          zoom: 5,
          location: c.region || "Worldwide",
          points: pts,
          globeUrl: "/app/globe/?splash=0&welcome=0&layer=" + encodeURIComponent(c.k) + "&on=" + encodeURIComponent(c.k)
        });
      });

      // Add top 40 notable individual Bigfoot sighting reports
      reports.bf.slice(0, 40).forEach(function (r, idx) {
        if (typeof r.lat !== "number" || typeof r.lon !== "number") return;
        items.push({
          id: "rep-" + idx,
          title: r.t || ((r.c ? r.c + ", " : "") + (r.st || "Sighting #" + (idx + 1))),
          date: r.d || r.y || "",
          desc: r.s || r.obs || "Reported Bigfoot encounter.",
          category: "featured-reports",
          categoryLabel: "Featured Sighting Reports",
          badge: r.cl || "Report",
          color: "#ffcf5a",
          image: "/bigfoot-web/img/bigfoot.webp?v=" + encodeURIComponent(V),
          lat: r.lat,
          lon: r.lon,
          zoom: 8,
          location: [r.c, r.st].filter(Boolean).join(", ") || "North America",
          globeUrl: "/app/globe/?splash=0&welcome=0&layer=bigfoot&on=bigfoot"
        });
      });

      return { categories: categories, items: items };
    }
  });
})();
