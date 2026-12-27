/* noglobe.app: RESOURCES & ABOUT (Will, Dec 16 2026).
 * A header button opens a panel with what the site is, the sites from Will's research list,
 * Rowbotham's Zetetic Astronomy, Behind the Curve, and the data sources the tests use.
 * Links open in a new tab. Original code for this project.
 */
(function () {
  "use strict";
  var GROUPS = [
    ["FLAT EARTH ORGANIZATIONS AND SITES", [
      ["The Flat Earth Society", "https://www.tfes.org/", "Long-running society; wiki and archives, including Rowbotham's writings."],
      ["The Flat Earth Society forum", "https://www.theflatearthsociety.org/forum/", "Discussion forums."],
      ["Flat Earth Dave", "https://flatearthdave.com/", "Videos, podcasts and interviews."],
      ["FlatPlaneWorld", "https://www.flatplaneworld.com/", "Historical and modern flat Earth literature."]
    ]],
    ["INTERACTIVE MAPS AND SIMULATORS", [
      ["FlatAtlas", "https://flatatlas.app/", "3D flat Earth map placing the Sun, Moon and planets by common flat models."],
      ["FlatAtlas Evidence Lab", "https://flatatlas.app/lab", "Claims with flat and globe predictions side by side."],
      ["FlatAtlas map guide", "https://flatatlas.org/flat-earth-map/", "How the flat map is drawn."],
      ["FlatMap.World Sun and Moon", "https://flatmap.world/sun-moon/", "North-pole-centred map with Sun and Moon tracking."],
      ["Gleason map explorer (theflatearth.ca)", "https://theflatearth.ca/", "Gleason-style map explorer."],
      ["Flat Earth Map (AEQD) guide", "https://flat-earth-map.org/en/guide", "Azimuthal equidistant map centred on the North Pole."],
      ["Metabunk flat Earth route simulator", "https://www.metabunk.org/flat/", "Shortest routes on a globe, a flat map and a standard map."],
      ["3D Solar System: flat Earth", "https://3dsolarsystem.online/flat-earth/", "Flat map and globe side by side for several tests."],
      ["Empirical Earth", "https://empiricalearth.com/", "Claims with interactive models and data tables."]
    ]],
    ["BOOK AND FILM", [
      ["Zetetic Astronomy: Earth Not a Globe (Samuel Rowbotham, \u201cParallax\u201d)", "https://www.gutenberg.org/ebooks/69892", "The 19th-century book behind the Bedford Level claims. Free at Project Gutenberg."],
      ["Behind the Curve (2018)", "https://en.wikipedia.org/wiki/Behind_the_Curve", "Documentary following flat Earth researchers and their gyroscope and light tests."]
    ]],
    ["DATA USED BY THE TESTS ON THIS SITE", [
      ["NASA lunar eclipses 2021\u20132030", "https://eclipse.gsfc.nasa.gov/LEdecade/LEdecade2021.html", "LUNAR ECLIPSE dates, types and visibility (Fred Espenak, NASA GSFC)."],
      ["NOAA solar calculator", "https://gml.noaa.gov/grad/solcalc/", "Sun declination formulas used by ERATOSTHENES SHADOWS and SEASONS."],
      ["WhatFliesWhere routes", "https://whatflieswhere.com/data/routes", "Airports and scheduled routes (CC BY 4.0)."],
      ["GeoNames", "https://www.geonames.org/", "City positions (CC BY 4.0)."],
      ["Natural Earth", "https://www.naturalearthdata.com/", "Country and coast outlines (public domain)."],
      ["Gleason's 1892 map scan", "https://ark.digitalcommonwealth.org/ark:/50959/7h149v85z", "Boston Public Library, Leventhal Map & Education Center."]
    ]]
  ];
  var ABOUT = [
    "noglobe.app draws the world on a flat disc: a north-pole-centred azimuthal equidistant map, the same layout as Gleason's 1892 map. Most interactive flat Earth maps use this projection.",
    "The FLAT EARTH layers let you run the classic tests yourself. Each test card shows what the globe model predicts, what a flat model predicts, and what has been observed, with its sources. Where a flat model does not fix a number (for example the height of the Sun), the card says so instead of picking one.",
    "Links below go to other sites, which are not part of noglobe.app."
  ];
  var panel = null, lastFocus = null;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function build() {
    if (panel) return panel;
    panel = el("div", "ng-res");
    panel.id = "ng-resources";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Resources and about");
    var box = el("div", "ng-res-box");
    var head = el("div", "ng-res-head");
    head.appendChild(el("h2", "ng-res-title", "RESOURCES & ABOUT"));
    var x = el("button", "ng-res-close", "\u00d7");
    x.type = "button"; x.setAttribute("aria-label", "Close"); x.title = "Close";
    x.addEventListener("click", close);
    head.appendChild(x);
    box.appendChild(head);
    var body = el("div", "ng-res-body");
    body.appendChild(el("h3", "ng-res-h", "ABOUT NOGLOBE.APP"));
    ABOUT.forEach(function (t) { body.appendChild(el("p", "ng-res-p", t)); });
    GROUPS.forEach(function (g) {
      body.appendChild(el("h3", "ng-res-h", g[0]));
      var ul = el("ul", "ng-res-list");
      g[1].forEach(function (it) {
        var li = el("li", "ng-res-item");
        var a = el("a", "ng-res-link", it[0]);
        a.href = it[1]; a.target = "_blank"; a.rel = "noopener noreferrer";
        li.appendChild(a);
        li.appendChild(el("span", "ng-res-desc", it[2]));
        ul.appendChild(li);
      });
      body.appendChild(ul);
    });
    box.appendChild(body);
    panel.appendChild(box);
    panel.addEventListener("click", function (ev) { if (ev.target === panel) close(); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && panel && !panel.hidden) close(); });
    document.body.appendChild(panel);
    return panel;
  }
  function open() {
    build();
    lastFocus = document.activeElement;
    panel.hidden = false;
    sync(true);
    var x = panel.querySelector(".ng-res-close");
    if (x) x.focus();
  }
  function close() {
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    sync(false);
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) { /* gone */ } }
  }
  function sync(on) {
    document.querySelectorAll("[data-ng-resources]").forEach(function (b) { b.setAttribute("aria-expanded", on ? "true" : "false"); });
  }
  function wire() {
    document.querySelectorAll("[data-ng-resources]").forEach(function (b) {
      b.setAttribute("aria-expanded", "false");
      b.addEventListener("click", function () { if (panel && !panel.hidden) close(); else open(); });
    });
  }
  // Phones: the header row has no room for another icon (it would wrap to two rows), so the
  // LAYERS panel gets a RESOURCES & ABOUT button under its title instead.
  function phoneEntry() {
    var card = document.querySelector("#welcome .welcome-card");
    if (!card || card.querySelector(".ng-res-row")) return;
    var sub = card.querySelector(".welcome-sub") || card.querySelector("#welcome-title");
    if (!sub) return;
    var b = el("button", "ng-res-row", "RESOURCES & ABOUT");
    b.type = "button";
    b.setAttribute("data-ng-resources", "");
    b.setAttribute("aria-haspopup", "dialog");
    b.addEventListener("click", function () { if (panel && !panel.hidden) close(); else open(); });
    sub.parentNode.insertBefore(b, sub.nextSibling);
  }
  window.NgResources = { open: open, close: close, groups: GROUPS };
  setTimeout(function tick(n) { phoneEntry(); if (!document.querySelector("#welcome .ng-res-row") && (n || 0) < 100) setTimeout(function () { tick((n || 0) + 1); }, 300); }, 300);
  document.addEventListener("click", function (ev) { if (ev.target.closest && ev.target.closest("[data-welcome-open], #open-categories")) setTimeout(phoneEntry, 50); }, true);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire);
  else wire();
})();
