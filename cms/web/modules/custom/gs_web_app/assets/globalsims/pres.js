/* globalsims.app Presentation Mode adapter */
(function () {
  "use strict";
  if (!window.SitePresentation) return;
  var V = document.body.dataset.version || "";

  var SIMS = [
    { id: "asteroid", group: "natural", title: "Asteroid Simulator", desc: "Change the size, speed and angle of an incoming asteroid to see its entry, crater and impact rings.", lat: 35.027, lon: -110.0, loc: "Meteor Crater, Arizona", zoom: 7, color: "#fb923c", rings: [{ km: 18, color: "#ef4444", label: "Crater & Vaporization (18 km)" }, { km: 65, color: "#f97316", label: "Severe Blast (65 km)" }, { km: 150, color: "#fbbf24", label: "Thermal & Shockwave (150 km)" }] },
    { id: "earthquake", group: "natural", title: "Earthquake Simulator", desc: "Set the magnitude and depth to see shaking zones, damage estimates and historical earthquakes.", lat: 34.05, lon: -118.24, loc: "Los Angeles, California", zoom: 7, color: "#f59e0b", rings: [{ km: 25, color: "#ef4444", label: "MMI VIII–IX Severe Shaking" }, { km: 75, color: "#f97316", label: "MMI VI–VII Strong Shaking" }, { km: 150, color: "#facc15", label: "MMI IV–V Moderate Shaking" }] },
    { id: "volcano", group: "natural", title: "Volcano Simulator", desc: "Adjust eruption strength and wind to follow ash, lava and other volcanic hazards.", lat: 40.821, lon: 14.426, loc: "Mount Vesuvius, Italy", zoom: 8, color: "#ef4444", rings: [{ km: 12, color: "#dc2626", label: "Pyroclastic Flow Zone (12 km)" }, { km: 40, color: "#f97316", label: "Heavy Tephra Fall (40 km)" }, { km: 100, color: "#fbbf24", label: "Ash Plume Dispersion (100 km)" }] },
    { id: "hurricane", group: "natural", title: "Hurricane Simulator", desc: "Choose a storm category and direction to map wind zones, storm surge and the storm's path.", lat: 25.76, lon: -80.19, loc: "Miami, Florida", zoom: 6, color: "#38bdf8", rings: [{ km: 55, color: "#ef4444", label: "Eyewall & Cat-4 Winds" }, { km: 160, color: "#38bdf8", label: "Hurricane-Force Wind Field" }, { km: 340, color: "#7dd3fc", label: "Tropical Storm Wind Field" }] },
    { id: "tornado", group: "natural", title: "Tornado Simulator", desc: "Draw a tornado path and choose its strength to see the damage along its track.", lat: 35.47, lon: -97.52, loc: "Oklahoma City, Oklahoma", zoom: 9, color: "#a78bfa", rings: [{ km: 6, color: "#ef4444", label: "EF4–EF5 Core Track" }, { km: 18, color: "#a78bfa", label: "Debris & Wind Corridor" }], path: [[35.33, -97.72], [35.47, -97.52], [35.61, -97.31]] },
    { id: "wildfire", group: "natural", title: "Wildfire Simulator", desc: "Change wind, slope and fuel moisture to watch a wildfire spread over time.", lat: 39.76, lon: -121.62, loc: "Paradise, California", zoom: 9, color: "#f97316", rings: [{ km: 10, color: "#ef4444", label: "Active Fire Front" }, { km: 28, color: "#f97316", label: "Ember Cast & Evacuation Zone" }] },
    { id: "effects", group: "impacts", title: "Nuke Simulator", desc: "Choose a yield and an airburst or surface burst to compare blast, heat and radiation rings.", lat: 32.78, lon: -96.8, loc: "Dallas, Texas", zoom: 9, color: "#f43f5e", rings: [{ km: 4, color: "#ef4444", label: "Fireball & 20 psi Overpressure" }, { km: 12, color: "#f97316", label: "5 psi Blast & Thermal Pulse" }, { km: 28, color: "#fbbf24", label: "Light Blast & Fallout Zone" }] },
    { id: "chembio", group: "impacts", title: "Chemical & Biological Weapons Simulator", desc: "Explore how an airborne hazard spreads, and compare the scenario with historical events.", lat: 32.78, lon: -96.8, loc: "Dallas, Texas", zoom: 9, color: "#a3e635", rings: [{ km: 8, color: "#84cc16", label: "Primary Aerosol Plume" }, { km: 24, color: "#bef264", label: "Downwind Dispersion Zone" }] },
    { id: "dambreak", group: "impacts", title: "Dam Break", desc: "Set the dam height and stored water volume to follow the flood wave downstream.", lat: 43.91, lon: -111.54, loc: "Teton Dam, Idaho", zoom: 8, color: "#0ea5e9", rings: [{ km: 18, color: "#0284c7", label: "Initial Flood Wave" }, { km: 50, color: "#38bdf8", label: "Downstream Valley Inundation" }], path: [[43.91, -111.54], [43.82, -111.79], [43.65, -112.03]] },
    { id: "flood", group: "impacts", title: "Flood & Sea-Level Rise", desc: "Raise the water level suddenly or gradually to see which low-lying areas become flooded.", lat: 25.77, lon: -80.13, loc: "Miami Beach, Florida", zoom: 9, color: "#22d3ee", rings: [{ km: 12, color: "#06b6d4", label: "Coastal Surge Inundation" }, { km: 30, color: "#67e8f9", label: "Low-Lying Drainage Basin" }] },
    { id: "disease", group: "impacts", title: "Disease Simulator", desc: "Follow an outbreak over time, compare care scenarios and replay historical pandemics.", lat: 32.78, lon: -96.8, loc: "Dallas Metro Area", zoom: 7, color: "#ec4899", rings: [{ km: 35, color: "#ec4899", label: "Initial Outbreak Cluster" }, { km: 120, color: "#f472b6", label: "Regional Transmission Radius" }] }
  ];

  var GROUPS = [
    { id: "natural", title: "Natural disasters", color: "#fb923c" },
    { id: "impacts", title: "Water, outbreaks and weapons", color: "#38bdf8" }
  ];

  window.SitePresentation.init({
    siteTitle: "Global Sims",
    getData: function () {
      var groupMap = { natural: "Natural disasters", impacts: "Water, outbreaks and weapons" };
      var items = SIMS.map(function (s) {
        return {
          id: s.id,
          title: s.title,
          desc: s.desc,
          category: s.group,
          categoryLabel: groupMap[s.group],
          color: s.color,
          image: "/sims-web/img/" + s.id + ".webp?v=" + encodeURIComponent(V),
          lat: s.lat,
          lon: s.lon,
          zoom: s.zoom,
          location: s.loc,
          rings: s.rings,
          path: s.path || null,
          globeUrl: "/app/globe/?sim=" + encodeURIComponent(s.id)
        };
      });
      return { categories: GROUPS, items: items };
    }
  });
})();
