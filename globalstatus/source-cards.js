/* Global Status · source cards in the LAYERS picker.
 *
 * A closed disclosure under a layer: what it shows, who publishes it,
 * how fresh it is, and what it leaves out. Plain text. No links.
 * The button is not a layer switch.
 */
(function (root) {
  "use strict";
  var URLISH = /(https?:\/\/|www\.)\S*|tel:\S*/gi;

  function plain(value) {
    return String(value == null ? "" : value).replace(/<[^>]*>/g, " ").replace(URLISH, "").replace(/\s+/g, " ").trim();
  }
  function esc(value) {
    return plain(value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function every(seconds) {
    var n = Number(seconds);
    if (!n || n < 1) return "";
    if (n % 3600 === 0) {
      var hours = n / 3600;
      return "about every " + hours + (hours === 1 ? " hour" : " hours");
    }
    if (n % 60 === 0) {
      var minutes = n / 60;
      return "about every " + minutes + (minutes === 1 ? " minute" : " minutes");
    }
    return "about every " + Math.round(n) + " seconds";
  }
  function line(label, text) {
    return "<p><b>" + esc(label) + "</b> " + esc(text) + "</p>";
  }
  function markup(fields, name) {
    if (!fields || !fields.shows) return "";
    var label = name ? "Source for " + plain(name) : "Source";
    return '<div class="gs-src">' +
      '<button type="button" class="gs-src-open" data-source-open aria-expanded="false" aria-label="' + esc(label) + '">Source</button>' +
      '<div class="gs-src-card" data-source-card hidden>' +
      line("Shows", fields.shows) +
      line("Provider", fields.provider) +
      line("Freshness", fields.freshness) +
      line("Limits", fields.limits) +
      "</div></div>";
  }

  var SAVED = "A saved file on this site. It does not update while you watch.";
  var BLANK = "A blank area is not a claim that nothing is there.";
  var IMAGE = "A map image, not a list of pins.";

  // Built-in layers. Each line is already on the site as a credit, caption, or poll interval.
  var BUILTIN = {
    aircraft: {
      shows: "Aircraft positions from ADS-B.",
      provider: "adsb.lol, ODbL 1.0",
      freshness: "This page reads the server copy about every 45 seconds. The server asks adsb.lol about every 5 minutes.",
      limits: "At most 2,500 aircraft are drawn. A position older than about 15 minutes is dropped. This is not every aircraft."
    },
    airemerg: {
      shows: "Aircraft squawking 7500, 7600, or 7700. 7500 is unlawful interference, 7600 is radio failure, and 7700 is a general emergency.",
      provider: "adsb.lol, ODbL 1.0",
      freshness: "Those squawks are asked in turn with the rest of the aircraft feed, about every 30 minutes. An emergency position is kept about 45 minutes.",
      limits: "This list is not an official alert. Other emergency flags, such as a lifeguard flight, are not this layer."
    },
    ships: {
      shows: "Vessel positions in the part of the map you are looking at.",
      provider: "Open Waters AIS. Norwegian, Finnish, and AISHub positions are named on the map credit when those ships are in view.",
      freshness: "Tiles load again when you move the map, and about every 45 seconds while the layer is on.",
      limits: "Only the tiles in view are loaded, up to 16 at a time. A blank stretch of water is not a claim that no ships are there."
    },
    airports: {
      shows: "Airports.",
      provider: "OurAirports, public domain",
      freshness: SAVED,
      limits: "Large and medium airports show first. Zoom in for small airports and seaplane bases. Closed airports and heliports are left out."
    },
    tfr: {
      shows: "Temporary flight restrictions.",
      provider: "FAA Temporary Flight Restrictions",
      freshness: "This page re-reads the server about every 5 minutes while the layer is on. The server checks the FAA about every 5 to 10 minutes.",
      limits: "Nationwide notices the FAA publishes without a map shape are counted and not drawn."
    },
    delays: {
      shows: "Airports with a ground stop, a ground delay, or another FAA delay.",
      provider: "FAA National Airspace System Status",
      freshness: "This page re-reads the server about every 5 minutes while the layer is on. The server checks about every 5 minutes.",
      limits: "Delays are for flights the FAA manages at that airport. An individual flight may differ."
    },
    airportwx: {
      shows: "Current weather at airports in the area on the map, and the short forecast.",
      provider: "NOAA Aviation Weather Center",
      freshness: "The page reloads when the map moves. The server keeps each area for about 10 minutes.",
      limits: "A wide view shows the center of the map. Zoom in for airports farther out. This is not flight delays or the airport list."
    },
    launches: {
      shows: "Rocket launches planned for the next 30 days, with the rocket, the provider, the pad and the time in UTC.",
      provider: "The Space Devs Launch Library",
      freshness: "This page re-reads the server about every 30 minutes while the layer is on. The server checks the schedule about every 30 minutes.",
      limits: "Dates can slip, and some launches only have a day or a month. A launch with no pad location is counted and not drawn. This is the schedule, not the launch sites layer."
    },
    dams: {
      shows: "Named dams around the Global, from a saved list of OpenStreetMap places. Each card shows the name, and the height or river when the map has it.",
      provider: "OpenStreetMap contributors",
      freshness: "This is a saved list, not a live feed. It was pulled once and is not refreshed on a visit.",
      limits: "Dams without a name and weirs are left out, and OpenStreetMap does not map every dam. It does not show a water level or whether a dam is safe. This is not the dam break simulator."
    },
    iss: {
      shows: "Where the International Space Station is.",
      provider: "wheretheiss.at",
      freshness: "About every 5 seconds while the layer is on.",
      limits: "One station."
    },
    sats: {
      shows: "Satellites, including space stations, GPS, a bright set, and a sample of Starlink.",
      provider: "Orbits: CelesTrak. Positions: satellite.js",
      freshness: "Orbit elements are kept about 4 hours. CelesTrak refreshes them about every 2 hours.",
      limits: "Starlink is a sample, not every satellite in that group."
    },
    aurora: {
      shows: "An aurora forecast and the planetary K index.",
      provider: "NOAA SWPC (OVATION)",
      freshness: "About every 5 minutes while the layer is on.",
      limits: "A forecast, not a photograph of the sky."
    },
    daynight: {
      shows: "Which side of the Earth is in sunlight, plus the Sun and the Moon.",
      provider: "Calculated on this page.",
      freshness: "The clock is set to the current time about every 15 seconds while the layer is on.",
      limits: "Lighting only. It is not a weather forecast."
    },
    sky: {
      shows: "Sun, Moon, planets, and about 5,000 stars for the current time. The two pins mark where the Sun and Moon are directly overhead.",
      provider: "Tycho Catalog Skymap (NASA/GSFC Scientific Visualization Studio), Cesium, Astronomy Engine (Don Cross, MIT), HYG Database (Astronomy Nexus, CC BY-SA 4.0), Western constellation lines (Stellarium sky cultures, CC BY-SA).",
      freshness: "Drawn for the current time while the layer is on.",
      limits: "Planet sizes and distances are not to scale."
    },
    radar: {
      shows: "Weather radar.",
      provider: "RainViewer",
      freshness: "About every 10 minutes while the layer is on.",
      limits: IMAGE
    },
    nwsalerts: {
      shows: "Weather alerts for the United States.",
      provider: "NOAA National Weather Service",
      freshness: "This page checks about every 2 minutes while the layer is on. The server pulls alerts about every 5 minutes.",
      limits: "United States alerts. An empty map is not a claim that no weather is happening."
    },
    hurricanes: {
      shows: "Tropical storms and hurricanes.",
      provider: "NOAA National Hurricane Center",
      freshness: "This page checks about every 5 minutes while the layer is on. The server pulls the center about every 15 minutes.",
      limits: "Active storms. An empty map means none were published, not that the season is over."
    },
    quakes: {
      shows: "Earthquakes of magnitude 2.5 and above in the past day.",
      provider: "USGS",
      freshness: "About every minute while the layer is on. USGS updates that feed about every minute.",
      limits: "Smaller earthquakes are not in this layer."
    },
    volcanoes: {
      shows: "Volcanoes with an elevated alert.",
      provider: "USGS Volcano Hazards Program",
      freshness: "About every 10 minutes while the layer is on.",
      limits: "United States volcanoes. A quiet volcano is not drawn."
    },
    tsunami: {
      shows: "Tsunami alerts.",
      provider: "NOAA/NWS Tsunami Warning Centers (NTWC and PTWC)",
      freshness: "This page checks about every 2 minutes while the layer is on. The server pulls the centers about every 5 minutes.",
      limits: "Alerts only. No alert means the centers have not published one."
    },
    wildfires: {
      shows: "Satellite fire detections from the last 24 hours.",
      provider: "NASA FIRMS (VIIRS), part of NASA EOSDIS",
      freshness: "This page checks about every 15 minutes while the layer is on. The server pulls FIRMS about every 3 hours.",
      limits: "A detection is a hot spot in the last 24 hours, not a measured fire perimeter."
    },
    disasters: {
      shows: "Open disaster events.",
      provider: "GDACS (EC JRC / UN OCHA) and NASA EONET",
      freshness: "About every 60 minutes while the layer is on.",
      limits: "Open events. It is not a full history."
    },
    rivers: {
      shows: "River gauges that are in flood.",
      provider: "NOAA/NWS National Water Prediction Service",
      freshness: "This page checks about every 5 minutes while the layer is on. The server pulls gauges about every 15 minutes.",
      limits: "United States NWS forecast gauges only. No dot does not mean no flooding. Official warnings are in US weather alerts."
    },
    coastal: {
      shows: "Coastal water levels.",
      provider: "NOAA CO-OPS Tides and Currents",
      freshness: "This page checks about every 5 minutes while the layer is on. The server pulls water levels about every 15 minutes.",
      limits: "About 290 United States coastal, Great Lakes, and island stations. Not a global tide map."
    },
    outages: {
      shows: "Power outages by county.",
      provider: "U.S. Department of Energy and Oak Ridge National Laboratory, Outage Data Initiative Nationwide. County locations are U.S. Census centroids.",
      freshness: "This page checks about every 10 minutes.",
      limits: "Counties from utilities that report to DOE/ORNL ODIN, not every United States outage."
    },
    ukout: {
      shows: "Power outages in the United Kingdom.",
      provider: "UK Power Networks, Northern Powergrid, National Grid Electricity Distribution, Electricity North West, and SSEN",
      freshness: "This page checks about every 10 minutes while the layer is on.",
      limits: "SP Energy Networks publishes faults without coordinates. Northern Ireland Electricity does not publish an open point feed."
    },
    caout: {
      shows: "Power outages in Canada.",
      provider: "Hydro-Québec and BC Hydro",
      freshness: "This page checks about every 10 minutes while the layer is on.",
      limits: "Hydro-Québec unplanned outages and BC Hydro outages. Other Canadian utilities are not in an open point feed."
    },
    auout: {
      shows: "Power outages in Australia.",
      provider: "Essential Energy",
      freshness: "This page checks about every 10 minutes while the layer is on.",
      limits: "Essential Energy outage areas. Ausgrid, Energex, Ergon, and Western Power did not publish an open point feed that answered."
    },
    inetusa: {
      shows: "Internet outages in United States states, plus nationwide and territory alerts, and RIPE Atlas test devices in the United States that went offline.",
      provider: "IODA, Georgia Tech (Internet Outage Detection and Analysis), and RIPE Atlas (RIPE NCC)",
      freshness: "This page re-reads the server about every 5 minutes while the layer is on. The server checks about every 5 to 10 minutes.",
      limits: "The last 24 hours. A drop can be a real outage or a measurement change. One RIPE Atlas pin can be a single home or office."
    },
    inetglobal: {
      shows: "Internet outages in countries other than the United States, and RIPE Atlas test devices outside the United States that went offline.",
      provider: "IODA, Georgia Tech (Internet Outage Detection and Analysis), and RIPE Atlas (RIPE NCC)",
      freshness: "This page re-reads the server about every 5 minutes while the layer is on. The server checks about every 5 to 10 minutes.",
      limits: "The last 24 hours. A drop can be a real outage or a measurement change. One RIPE Atlas pin can be a single home or office."
    },
    stream: {
      shows: "Public-safety radio systems you can listen to.",
      provider: "OpenMHz",
      freshness: SAVED,
      limits: "Not every scanner. A pin is a radio system, not a live dispatch view."
    },
    amfm: {
      shows: "AM and FM radio towers, grouped by city.",
      provider: "A saved station list on this site. The file does not name a publisher.",
      freshness: "Saved station list. The site does not contact a publisher again while you watch.",
      limits: "One pin per city. Stations at that pin do not each get their own tower location."
    },
    celltowers: {
      shows: "Registered antenna structures and cellular license sites in the United States and its territories.",
      provider: "FCC Antenna Structure Registration and FCC cellular license sites (public records)",
      freshness: SAVED,
      limits: "Every registered site is shown at every zoom. The FCC tower file does not list tenants, so most towers show the owner only. Carriers are named only where an FCC cellular license lists the site."
    },
    powerlines: {
      shows: "High-voltage electric transmission lines in the United States.",
      provider: "HIFLD U.S. Electric Power Transmission Lines (archive, Sep 30, 2024), public U.S. government data",
      freshness: "A saved copy, not a live feed.",
      limits: "Lines built since Sep 30, 2024 are not shown. 230 kV and up show at every zoom. Zoom in for smaller lines."
    },
    powerplants: {
      shows: "Power plants, colored by main fuel and sized by capacity.",
      provider: "World Resources Institute, Global Power Plant Database v1.3 (CC BY 4.0). U.S. Energy Information Administration (EIA-860M, October 2026).",
      freshness: "A saved copy. Outside the United States the database was last updated in 2021. United States and Puerto Rico use the October 2026 EIA operating-generator inventory.",
      limits: "Plants of 50 MW and up show at every zoom. Zoom in for smaller plants."
    },
    mesh: {
      shows: "Mesh radio nodes.",
      provider: "meshmap.net",
      freshness: "This page checks about every minute while the layer is on. The server keeps a copy for about 90 seconds.",
      limits: "Nodes that map published. A missing node may be off, or not on that map."
    },
    jamming: {
      shows: "Areas where GPS reports look degraded, heavy, or severe.",
      provider: "GPSInterference",
      freshness: "This page reads the server about every minute. The server asks GPSInterference about every 15 minutes.",
      limits: "At most about 1,400 areas. A dot is a reported interference area, not a confirmed jammer."
    },
    police: {
      shows: "Police stations in the United States and its territories.",
      provider: "USGS National Structures Dataset (The National Map), via Esri U.S. Federal Datasets (CC BY 4.0). Counties: U.S. Census Bureau",
      freshness: SAVED,
      limits: "City, town, state, campus, and tribal police. Sheriff's offices are a separate layer. Zoom in to see every station. The file has no phone numbers."
    },
    sheriff: {
      shows: "Sheriff's offices and substations in the United States.",
      provider: "USGS National Structures Dataset (The National Map), via Esri U.S. Federal Datasets (CC BY 4.0). Counties: U.S. Census Bureau",
      freshness: SAVED,
      limits: "Stations whose name says sheriff. Office locations only. Zoom in to see every office. The file has no phone numbers."
    },
    fire: {
      shows: "Fire stations, volunteer fire companies, and EMS stations in the United States and its territories.",
      provider: "USGS The National Map, Structures (public domain). Counties: U.S. Census Bureau",
      freshness: SAVED,
      limits: "The type is read from the station name. Zoom in to see every station. The file has no phone numbers."
    },
    hospitals: {
      shows: "Open hospitals in the United States and its territories. Trauma centers are drawn larger.",
      provider: "HIFLD Next Hospitals v1.1.0 (public domain), CMS Care Compare Oct 2026",
      freshness: SAVED,
      limits: "Every trauma center shows at any distance. Zoom in to see every hospital. Trauma levels come from the state-reported text."
    },
    bases: {
      shows: "Military bases and barracks.",
      provider: "© OpenStreetMap contributors (ODbL)",
      freshness: SAVED,
      limits: "Community-mapped and incomplete. A blank area does not mean no base."
    },
    conflicts: {
      shows: "Conflict theaters.",
      provider: "Council on Foreign Relations Global Conflict Tracker",
      freshness: SAVED,
      limits: "Theater markers from that tracker. It is not a list of individual incidents."
    },
    disease: {
      shows: "Human disease alerts from the past week.",
      provider: "HealthMap, Boston Children's Hospital Computational Epidemiology Group",
      freshness: "This page checks about every 3 minutes while the layer is on. The server keeps a copy for about 3 minutes.",
      limits: "News and official alerts HealthMap collected. It is not a line list of cases."
    },
    animal: {
      shows: "Animal disease events.",
      provider: "GIDEON public outbreak events",
      freshness: "This page checks about every 10 minutes while the layer is on. The server keeps a copy for about 10 minutes.",
      limits: "Rows GIDEON marks as animal events, including older ones. It is not the WOAH WAHIS database."
    },
    hunger: {
      shows: "Prevalence of undernourishment by country.",
      provider: "Food and Agriculture Organization of the United Nations, FAO Hunger Map",
      freshness: "A saved copy of the 2024 three-year average. It does not update while you watch.",
      limits: "Countries FAO leaves as no data are not pinned. Pin color follows FAO bands."
    },
    airquality: {
      shows: "Air-quality monitors and smoke plumes in the United States.",
      provider: "EPA AirNow and NOAA HMS Smoke",
      freshness: "This page re-reads the server about every 10 minutes while the layer is on. The server checks about every 15 minutes.",
      limits: "Monitor readings and smoke plumes. A gap can be a monitor that is offline."
    },
    gunsusa: {
      shows: "Share of households that own guns, and gun-ownership licenses, by state.",
      provider: "World Population Review, from Pew / CBS News",
      freshness: "A saved copy of the 2022 table. It does not update while you watch.",
      limits: "The District of Columbia has no household percentage in the source table."
    },
    gunsworld: {
      shows: "Civilian guns per 100 people, plus civilian, military, and law-enforcement firearm totals.",
      provider: "World Population Review, from the Small Arms Survey 2017",
      freshness: "A saved copy of the 2017 table. It does not update while you watch.",
      limits: "One pin for the entire United States. Indonesia and Taiwan have no per-person rate in the source table."
    },
    ccw: {
      shows: "What a state's concealed-carry permit means in each other state.",
      provider: "State Attorney General and State Police reciprocity lists (public records)",
      freshness: "A saved copy last checked in November 2026. It does not update while you watch.",
      limits: "State outlines are a simplified Census file. Laws can change after that check."
    },
    militianational: {
      shows: "Nationwide militia groups.",
      provider: "Wikipedia, List of militia organizations in the United States",
      freshness: SAVED,
      limits: "Pins are placed near the geographic center of the contiguous United States."
    },
    militiastate: {
      shows: "Statewide militia groups.",
      provider: "Wikipedia, List of militia organizations in the United States",
      freshness: SAVED,
      limits: "Pins are placed within the listed state."
    },
    militialocal: {
      shows: "Local militia groups.",
      provider: "Wikipedia, List of militia organizations in the United States",
      freshness: SAVED,
      limits: "Pins use the listed city, county, or region."
    },
    militiainactive: {
      shows: "Inactive militia groups.",
      provider: "Wikipedia, List of militia organizations in the United States",
      freshness: SAVED,
      limits: "Pins are placed within the listed state."
    },
    uspop: {
      shows: "People per square mile for each state.",
      provider: "Esri USA States Generalized Boundaries",
      freshness: "Loaded from Esri when the layer is turned on. It is not refreshed while you watch.",
      limits: "Fifty states. The District of Columbia is left out."
    },
    worldpop: {
      shows: "Population density for the whole Earth, about 1 km squares, for 2015.",
      provider: "CIESIN GPWv4, NASA SEDAC",
      freshness: "The picture loads when the layer is turned on. The year is 2015.",
      limits: "A click estimates the people in that square. It is not an address count."
    },
    ufo: {
      shows: "UFO reports filed from 2020 on. A pin is a report someone filed.",
      provider: "NUFORC, via The UAP Atlas",
      freshness: "Loaded when the layer is turned on. It is not refreshed while you watch.",
      limits: "City-level, not a pinpoint. Report text is not included."
    },
    bigfoot: {
      shows: "Bigfoot sighting reports. A pin is a report, not a confirmed animal.",
      provider: "The public BigfootMap.com sightings layer",
      freshness: "Loaded when the layer is turned on. It is not refreshed while you watch.",
      limits: "Reports from that public layer. It is not a wildlife survey."
    }
  };

  function forKey(key) {
    var fields = BUILTIN[key];
    if (!fields) return "";
    return markup(fields, key);
  }

  function extraFresh(layer) {
    var kind = String(layer.kind || "");
    if (kind === "goes-loop") return "Six recent frames, about ten minutes apart.";
    if (/^(wmts|wms|arcgis|arcgis-image)$/.test(kind)) return "Drawn from the provider when the layer is on.";
    if (kind === "pack" || /alpr|cctv-cameras|speed-cameras|emergency-sirens|ambulance-stations|jails-prisons/.test(kind)) return SAVED;
    var url = String(layer.url || "");
    if (url.indexOf("/layers-data/") === 0) return SAVED;
    if (layer.refresh) return "The page asks the provider again " + every(layer.refresh) + " while the layer is on and this tab is visible.";
    if (kind === "points" || kind === "shapes" || kind === "lines") return "Loaded from the provider when the layer is turned on. It is not refreshed while you watch.";
    return "Loaded when the layer is turned on.";
  }
  function extraLimits(layer) {
    var kind = String(layer.kind || "");
    if (layer.note) return layer.note;
    if (kind === "goes-loop" || /^(wmts|wms|arcgis|arcgis-image)$/.test(kind)) return IMAGE;
    return BLANK;
  }
  function forExtra(layer) {
    if (!layer) return "";
    return markup({
      shows: layer.desc || layer.name,
      provider: layer.credit || "Not named on this layer",
      freshness: extraFresh(layer),
      limits: extraLimits(layer)
    }, layer.name);
  }
  var extraByKey = null;
  function extraMap() {
    if (extraByKey) return extraByKey;
    extraByKey = new Map(((root.GSX_REGISTRY && root.GSX_REGISTRY.layers) || []).map(function (layer) {
      return [layer.key, layer];
    }));
    return extraByKey;
  }
  function forExtraKey(key) {
    return forExtra(extraMap().get(key));
  }

  function forCam(layer) {
    if (!layer) return "";
    return markup({
      shows: layer.desc || layer.name,
      provider: layer.credit || "The road, city, border, or science agency named above",
      freshness: "The camera list loads when the layer is switched on. A still picture refreshes about every 45 seconds while that camera card is open.",
      limits: "Public cameras from the lists this site already has. A pin is one camera."
    }, layer.name);
  }
  function forUsa() {
    return markup({
      shows: "Every United States traffic-camera layer: state DOT lists, US highways, and US cities.",
      provider: "The same agencies as those three layers",
      freshness: "Each list loads when this switch turns that layer on. A still picture refreshes about every 45 seconds while that camera card is open.",
      limits: "Cameras at the same spot from more than one source are shown once. Volcano cameras and the border layer are not included."
    }, "ALL USA CAMS");
  }
  function forCommunity(layer) {
    if (!layer) return "";
    return markup({
      shows: layer.desc || layer.name,
      provider: "People who opted to share from their own devices",
      freshness: "The page checks the share feed about every 20 seconds while a community layer is on.",
      limits: "When the matching map layer is also on, a target that layer already has is not drawn twice. Pagers, tire sensors, Bluetooth, meters, radio GPS units, and audio are never shared or shown here."
    }, layer.name);
  }
  function forSdr(layer) {
    if (!layer) return "";
    var limits = "One radio hears one band at a time. The layer you switch on last is tuned. Nothing runs until you click Connect SDR.";
    if (layer.key === "sat") limits = "This list works without a radio. " + limits;
    if (layer.key === "range") limits = "Rings are around your own receiver. " + limits;
    return markup({
      shows: layer.desc || layer.name,
      provider: "Your own radio and antenna",
      freshness: "Live while a radio is connected.",
      limits: limits
    }, layer.name);
  }

  root.GsaSourceCards = {
    forKey: forKey,
    forExtra: forExtra,
    forExtraKey: forExtraKey,
    forCam: forCam,
    forUsa: forUsa,
    forCommunity: forCommunity,
    forSdr: forSdr,
    plain: plain
  };
})(window);
