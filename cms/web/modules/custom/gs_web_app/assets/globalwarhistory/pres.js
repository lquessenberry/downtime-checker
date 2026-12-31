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

  // Optional illustrated sections stored on an era record (for example the
  // Battle of New Orleans). Loaded once per era, only for eras that use them.
  var eraPromises = {};
  function loadEra(id) {
    if (!eraPromises[id]) {
      eraPromises[id] = fetch("/globalwarhistory-web/data/era-" + encodeURIComponent(id) + ".json?v=" + encodeURIComponent(V))
        .then(function (r) { return r.json(); })
        .catch(function () { return {}; });
    }
    return eraPromises[id];
  }

  function escHtml(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function sectionsHtml(sections) {
    return '<div class="gwh-pres-sections">' + sections.map(function (s) {
      var text = Array.isArray(s.text) ? s.text : [];
      return '<section class="gwh-pres-section">' +
        (s.title ? '<h3 class="gwh-pres-section-title">' + escHtml(s.title) + "</h3>" : "") +
        (s.image ? '<figure class="gwh-pres-section-figure"><img src="' + escHtml(s.image) + '" alt="' + escHtml(s.alt || s.caption || s.title || "") + '"' +
          (s.width && s.height ? ' width="' + Number(s.width) + '" height="' + Number(s.height) + '"' : "") +
          ' loading="lazy" decoding="async">' + (s.caption ? "<figcaption>" + escHtml(s.caption) + "</figcaption>" : "") + "</figure>" : "") +
        text.map(function (t) { return "<p>" + escHtml(t) + "</p>"; }).join("") +
        "</section>";
    }).join("") + "</div>";
  }


  function presFigure(o, cls) {
    if (!o || !o.image) return "";
    return '<figure class="' + cls + '"><img src="' + escHtml(o.image) + '" alt="' + escHtml(o.alt || o.caption || o.name || o.title || "") + '"' +
      (o.width && o.height ? ' width="' + Number(o.width) + '" height="' + Number(o.height) + '"' : "") +
      ' loading="lazy" decoding="async">' + (o.caption ? "<figcaption>" + escHtml(o.caption) + "</figcaption>" : "") + "</figure>";
  }
  function presParas(list) {
    return (Array.isArray(list) ? list : []).map(function (t) { return "<p>" + escHtml(t) + "</p>"; }).join("");
  }
  function timelineHtml(tl) {
    var steps = tl && Array.isArray(tl.steps) ? tl.steps : [];
    if (!steps.length) return "";
    return '<section class="gwh-pres-timeline" data-timeline><h3 class="gwh-pres-section-title">' + escHtml(tl.title || "Timeline") + "</h3>" +
      '<div class="gwh-pres-timeline-steps">' + steps.map(function (s, i) {
        return '<div class="gwh-pres-timeline-step" data-timeline-step' + (i ? " hidden" : "") + ">" +
          (s.date ? '<p class="gwh-pres-timeline-date">' + escHtml(s.date) + "</p>" : "") +
          (s.title ? "<h4>" + escHtml(s.title) + "</h4>" : "") + presParas(s.text) + "</div>";
      }).join("") + "</div>" +
      '<div class="gwh-pres-timeline-nav"><button type="button" data-timeline-prev disabled>\u2190 Earlier</button>' +
      '<span data-timeline-pos aria-live="polite">1 / ' + steps.length + "</span>" +
      '<button type="button" data-timeline-next' + (steps.length < 2 ? " disabled" : "") + ">Later \u2192</button></div></section>";
  }
  function topicsHtml(topics) {
    if (!Array.isArray(topics) || !topics.length) return "";
    return '<div class="gwh-pres-topics" data-detail-topics><h3 class="gwh-pres-section-title">More about the campaign</h3>' + topics.map(function (t) {
      return '<details class="gwh-pres-topic"><summary>' + escHtml(t.title || "") + "</summary><div>" + presFigure(t, "gwh-pres-section-figure") + presParas(t.text) + "</div></details>";
    }).join("") + "</div>";
  }
  function peopleHtml(people) {
    var items = people && Array.isArray(people.items) ? people.items : [];
    if (!items.length) return "";
    return '<section class="gwh-pres-people" data-detail-people><h3 class="gwh-pres-section-title">' + escHtml(people.title || "People") + "</h3>" +
      '<div class="gwh-pres-people-grid">' + items.map(function (p) {
        return '<article class="gwh-pres-person">' + presFigure(p, "gwh-pres-person-figure") + "<h4>" + escHtml(p.name || "") + "</h4>" +
          (p.role ? '<p class="gwh-pres-person-role">' + escHtml(p.role) + "</p>" : "") + "<p>" + escHtml(p.bio || "") + "</p></article>";
      }).join("") + "</div></section>";
  }
  window.SitePresentation.init({
    siteTitle: "Global War History",
    getData: async function () {
      var data = await loadIndex();
      var eras = data.eras || [];
      var entries = data.entries || [];
      var categories = eras.map(function (er) {
        return { id: er.id, title: er.name + " (" + er.range + ")", color: "#e2bd7d" };
      });
      categories.push({ id: "disarmament", title: "Civilian Disarmament & Authoritarian Decrees", color: "#facc15" });
      categories.push({ id: "khazar", title: "Disputed Viewpoints / Khazar Studies", color: "#c084fc" });

      var items = [];
      var sectionItems = [];
      entries.forEach(function (e) {
        var er = eras[e.era] || { id: "contemporary", name: "War History" };
        var countries = Array.isArray(e.countries) ? e.countries.join(", ") : "";
        var baseItem = {
          id: e.id,
          title: e.title,
          date: e.date || "",
          desc: e.excerpt || e.summary || "",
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
          globeUrl: "/app/globe/?layer=" + encodeURIComponent((e.layer || "conflict").toLowerCase()) + "&entry=" + encodeURIComponent(e.id)
        };
        items.push(baseItem);
        sectionItems.push({ item: baseItem, entry: e, era: er });
        if (Array.isArray(e.cats) && e.cats.includes("disarmament")) {
          items.push(Object.assign({}, baseItem, { id: "dis-" + e.id, category: "disarmament", categoryLabel: "Civilian Disarmament" }));
        }
        if (Array.isArray(e.cats) && e.cats.includes("khazar")) {
          items.push(Object.assign({}, baseItem, { id: "khz-" + e.id, category: "khazar", categoryLabel: "Disputed Viewpoints / Khazar Studies" }));
        }
      });
      await Promise.all(sectionItems.map(async function (si) {
        if (!si.era || !si.era.id) return;
        var eraData = await loadEra(si.era.id);
        var rec = eraData && eraData[si.entry.id];
        if (!rec) return;
        var html = "";
        if (Array.isArray(rec.sections) && rec.sections.length) html += sectionsHtml(rec.sections);
        if (rec.timeline) html += timelineHtml(rec.timeline);
        if (rec.people) html += peopleHtml(rec.people);
        if (Array.isArray(rec.topics) && rec.topics.length) html += topicsHtml(rec.topics);
        if (html) si.item.extraHtml = html;
      }));
      return { categories: categories, items: items };
    },
    getVisualModes: function () {
      return [
        { id: "map", label: "2D Map" },
        { id: "timeline", label: "Chronological Timeline" }
      ];
    }
  });
})();
