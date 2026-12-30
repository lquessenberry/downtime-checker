/* globalwarhistory.app Presentation Mode adapter */
(function () {
  "use strict";
  if (!window.SitePresentation) return;
  var V = document.body.dataset.version || "";
  var dataPromise = null;

  function loadIndex() {
    if (!dataPromise) {
      dataPromise = fetch("/globalwarhistory-web/data/index.json?v=" + encodeURIComponent(V))
        .then(function (r) { return r.json(); })
        .catch(function () { return { eras: [], entries: [] }; });
    }
    return dataPromise;
  }

  window.SitePresentation.init({
    siteTitle: "Global War History",
    getData: async function () {
      var data = await loadIndex();
      var eras = data.eras || [];
      var ha = window.GSHistoryAtlas ? await window.GSHistoryAtlas.pickerData() : { categories: [], items: [], taken: new Set() };
      if (ha.eras) eras = ha.eras;
      var entries = ha.entries || (data.entries || []).filter(function (e) { return !ha.taken.has(e.id); });
      var categories = eras.map(function (er) {
        return { id: er.id, title: er.name + " (" + er.range + ")", color: "#e2bd7d" };
      });
      categories.push({ id: "disarmament", title: "Civilian Disarmament & Authoritarian Decrees", color: "#facc15" });
      categories.push({ id: "khazar", title: "Disputed Viewpoints / Khazar Studies", color: "#c084fc" });

      var items = [];
      entries.forEach(function (e) {
        var er = eras[e.era] || { id: "contemporary", name: "War History" };
        var countries = Array.isArray(e.countries) ? e.countries.join(", ") : "";
        var baseItem = {
          id: e.id,
          title: e.title,
          date: e.date || "",
          desc: e._desc || e.excerpt || e.summary || "",
          category: er.id,
          categoryLabel: er.name,
          badge: e.type || e.layer || "Conflict",
          color: (e.cats || []).includes("khazar") ? "#c084fc" : (e.cats || []).includes("disarmament") ? "#facc15" : (e.layer === "History" ? "#60a5fa" : "#f97316"),
          image: e.image ? e.image + "?v=" + encodeURIComponent(V) : "",
          lat: typeof e.lat === "number" ? e.lat : NaN,
          lon: typeof e.lon === "number" ? e.lon : NaN,
          zoom: 6,
          location: e.location || countries,
          meta: countries ? [["Countries & Empires", countries], ["Layer", e.layer || "Conflict"]] : [["Layer", e.layer || "Conflict"]],
          searchText: countries + " " + (e.cats || []).join(" ") + " " + (e.type || ""),
          globeUrl: e._globe || ("/app/globe/?layer=" + encodeURIComponent((e.layer || "conflict").toLowerCase()) + "&entry=" + encodeURIComponent(e.id))
        };
        items.push(baseItem);
        if (Array.isArray(e.cats) && e.cats.includes("disarmament")) {
          items.push(Object.assign({}, baseItem, { id: "dis-" + e.id, category: "disarmament", categoryLabel: "Civilian Disarmament" }));
        }
        if (Array.isArray(e.cats) && e.cats.includes("khazar")) {
          items.push(Object.assign({}, baseItem, { id: "khz-" + e.id, category: "khazar", categoryLabel: "Disputed Viewpoints / Khazar Studies" }));
        }
      });
      if (window.GSHistoryAtlas && window.GSHistoryAtlas.presentationTimeline && ha.entries) {
        return window.GSHistoryAtlas.presentationTimeline(ha.items, items, eras);
      }
      return { categories: ha.categories.concat(categories), items: ha.items.concat(items) };
    },
    getVisualModes: function () {
      return [
        { id: "map", label: "2D Map" },
        { id: "timeline", label: "Chronological Timeline" }
      ];
    }
  });
})();
