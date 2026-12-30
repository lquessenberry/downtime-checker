/* noglobe.app Presentation Mode adapter */
(function () {
  "use strict";
  if (!window.SitePresentation) return;
  var V = document.body.dataset.version || "";

  var COORDS = {
    "fe-sightline": { lat: 36.60, lon: -121.89, loc: "Monterey Bay, California (Te Vega)", zoom: 8, path: [[36.60, -121.89], [36.75, -122.15]] },
    "fe-chicago": { lat: 41.88, lon: -87.62, loc: "Lake Michigan — Warren Dunes to Chicago", zoom: 8, path: [[41.91, -86.60], [41.88, -87.62]] },
    "fe-bedford": { lat: 52.53, lon: 0.25, loc: "Old Bedford River, Cambridgeshire, UK", zoom: 11, path: [[52.50, 0.20], [52.57, 0.30]] },
    "fe-balloon": { lat: 35.08, lon: -106.65, loc: "Albuquerque, New Mexico (High-Altitude Launch)", zoom: 6 },
    "fe-eratosthenes": { lat: 27.6, lon: 31.4, loc: "Syene (Aswan) to Alexandria, Egypt", zoom: 5, path: [[24.09, 32.90], [31.20, 29.92]] },
    "fe-ruler": { lat: 40.64, lon: -73.78, loc: "Global Airport Distance Ruler", zoom: 3, path: [[40.64, -73.78], [51.47, -0.45]] },
    "fe-stars": { lat: 45.0, lon: -93.0, loc: "Northern & Southern Celestial Poles", zoom: 3 },
    "fe-polaris": { lat: 48.0, lon: -100.0, loc: "North Celestial Pole / Polaris Latitude", zoom: 3 },
    "fe-antarctic": { lat: -78.5, lon: 166.7, loc: "McMurdo & South Pole, Antarctica", zoom: 3 },
    "fe-eclipse": { lat: 20.0, lon: -40.0, loc: "Global Lunar Eclipse Visibility", zoom: 2 },
    "seasons": { lat: 23.44, lon: 0.0, loc: "Tropic of Cancer to Tropic of Capricorn", zoom: 2 },
    "fe-spotlights": { lat: 0.0, lon: -30.0, loc: "Subsolar & Sublunar Points", zoom: 2 },
    "fe-airmap": { lat: 64.0, lon: -20.0, loc: "1943 Polar Air Routes", zoom: 2, path: [[40.7, -74.0], [64.1, -21.9], [55.7, 37.6]] },
    "fe-gleason": { lat: 40.0, lon: -40.0, loc: "Gleason's 1892 Azimuthal Projection", zoom: 2 },
    "fe-rim": { lat: -72.0, lon: 0.0, loc: "Antarctic Coast & Ice Shelf", zoom: 2 },
    "flight-paths": { lat: 33.94, lon: -118.41, loc: "Global Nonstop Airline Network", zoom: 2, path: [[33.94, -118.41], [-33.94, 151.18]] },
    "fe-south-flights": { lat: -33.86, lon: 151.21, loc: "Sydney – Santiago – Johannesburg Routes", zoom: 2, path: [[-33.86, 151.21], [-33.45, -70.66], [-26.20, 28.04]] },
    "fe-foucault": { lat: 48.846, lon: 2.346, loc: "Panthéon, Paris, France", zoom: 6 },
    "board": { lat: 39.8, lon: -98.5, loc: "Community Discussion Pins", zoom: 3 }
  };

  var GROUPS = [
    { id: "horizon", title: "Horizon, light and distance", color: "#38bdf8", items: [
      ["fe-sightline", "Line of Sight Over Water", "Aim a light or laser across water, or send the schooner Te Vega away from shore. Adjust heights, distance and refraction."],
      ["fe-chicago", "Chicago Skyline from Michigan", "Compare clear and hazy views of Chicago across Lake Michigan, changing the observer's height and the refraction."],
      ["fe-bedford", "Bedford Level", "Repeat the observations along six miles of the Old Bedford River and compare the two historical sighting setups."],
      ["fe-balloon", "Balloons & GPS", "Raise a balloon to see how far the horizon lies, how much it dips and how it appears to a camera, with GPS satellite coverage."],
      ["fe-eratosthenes", "Eratosthenes Shadows", "Choose any two cities and a date to compare noon Sun angles and the shadows cast by vertical sticks."],
      ["fe-ruler", "Distance Ruler", "Measure between two cities or airports and calculate the speed each distance would require for a scheduled flight."]
    ]},
    { id: "sky", title: "Sun, Moon and stars", color: "#fbbf24", items: [
      ["fe-stars", "Star Trails", "See which way the stars circle from a place in the north and from a place in the south, over an exposure you choose."],
      ["fe-polaris", "Polaris Altitude", "Tap any latitude to find the height of Polaris and see where the North Star drops below the horizon."],
      ["fe-antarctic", "24-Hour Antarctic Sun", "Play through the year to follow the Sun at the South Pole and compare daylight in both models."],
      ["fe-eclipse", "Lunar Eclipse", "Animate lunar eclipses from 2021 to 2030 as the Moon passes through Earth's shadow, and see where each was visible."],
      ["seasons", "Seasons", "Move along a year timeline to compare observed daylight and darkness with the flat model's circular spotlight."],
      ["fe-spotlights", "Sun and Moon Spotlights", "Find where the Sun and Moon are directly overhead and follow the day and night boundary as the clock changes."]
    ]},
    { id: "maps", title: "Maps, travel and motion", color: "#a78bfa", items: [
      ["fe-airmap", "1943 Air Map of the World", "Lay the 1943 air map over the disc, change its opacity, and tap a red airline line to compare distances."],
      ["fe-gleason", "Gleason's 1892 Map", "Overlay Gleason's flat map of the world and fade it to compare its coastlines with the modern disc."],
      ["fe-rim", "Antarctic Rim", "Trace the Antarctic coast and ice edge around the outer ring of the disc."],
      ["flight-paths", "Global Airline Routes", "Explore scheduled nonstop airline routes. Filter by region or airport and select a route for its distance and airlines."],
      ["fe-south-flights", "Southern Flight Times", "Compare scheduled nonstop flights across the southern hemisphere with distances measured on the globe and on the flat disc."],
      ["fe-foucault", "Foucault Pendulum", "Pick a latitude to see how fast and in which direction a swinging pendulum appears to rotate."]
    ]}
  ];

  window.SitePresentation.init({
    siteTitle: "No Globe",
    getData: function () {
      var categories = GROUPS.map(function (g) { return { id: g.id, title: g.title, color: g.color }; });
      var items = [];
      GROUPS.forEach(function (g) {
        g.items.forEach(function (it) {
          var c = COORDS[it[0]] || { lat: 20, lon: -20, loc: "Global", zoom: 2 };
          items.push({
            id: it[0],
            title: it[1],
            desc: it[2],
            category: g.id,
            categoryLabel: g.title,
            color: g.color,
            image: "/web-view/img/" + it[0] + ".webp?v=" + encodeURIComponent(V),
            lat: c.lat,
            lon: c.lon,
            zoom: c.zoom,
            location: c.loc,
            path: c.path || null,
            globeUrl: "/app/globe/?splash=0&welcome=0&on=" + encodeURIComponent(it[0])
          });
        });
      });
      return { categories: categories, items: items };
    },
    getVisualModes: function () {
      return [
        { id: "map", label: "2D Map" },
        { id: "experiment", label: "Experiment View" }
      ];
    }
  });
})();
