/* Global Status · CRIME category (base layers).
 *
 * Seven layers, all off by default, each its own switch:
 *   U.S. Crime Index              FBI CDE estimated crimes by state (state choropleth)
 *   U.S. Violent Crime            FBI CDE, state choropleth
 *   U.S. Property Crime           FBI CDE, state choropleth
 *   Motor Vehicle Theft           FBI CDE, state choropleth
 *   Global Homicide Rates         UNODC, country choropleth
 *   Global Organized Crime Index  GI-TOC 2025, country choropleth
 *   Maritime Piracy               NGA ASAM archive, single-dot pins, never clustered
 *   U.S. Active Shooter Incidents FBI active shooter reports 2000-2025, one pin per incident (city center)
 *   Global Mass Shootings         Rockefeller Institute Global Mass Shooting Database, 99 incidents outside the U.S.
 *   U.S. Firearm Deaths           CDC firearm death rate by state, 2024 (state choropleth)
 *   Global Prisons                OpenStreetMap amenity=prison, about 15,700 single-dot pins
 *   U.S. Registered Sex Offenders NCMEC 2017 registry counts per 100,000 by state (state choropleth)
 *   City Crime Incidents          recent reported incidents in 15 cities, from each city's official open-data portal
 *                                 (served by /api/city-crime, which caches each city for 6 hours)
 *
 * Data is pre-processed into /layers-data/crime/ by scripts/crime/build_crime_layers.py.
 * Shapes come from /geo/us-states.json, /geo/countries.geojson and
 * /layers-data/crime/small-countries.json. The browser never calls other sites.
 * Registered as extra-layer kind "crime", so toggles, the LAYERS picker, search,
 * group counts and Clear all behave like the other extra layers.
 * Cards use the shared #selected card and are plain text: no links.
 */
(function (root) {
  "use strict";
  const REG = root.GSX_REGISTRY;
  if (!REG) return;

  const V = "20261215zz24";
  const DATA = "/layers-data/crime/";
  const KIND = "crime";

  const FBI_CREDIT = "Source: FBI Crime Data Explorer, estimated crimes by state (public domain).";
  const LAYERS = [
    {
      key: "crime-us-index", name: "U.S. Crime Index", order: 1, mode: "us", metric: "index", color: "#f97316",
      desc: "Each state's violent plus property crime rate as a percent of the U.S. rate. 100 means the same as the national average, 150 means 50% higher.",
    },
    {
      key: "crime-us-violent", name: "U.S. Violent Crime", order: 2, mode: "us", metric: "violent_crime", color: "#ef4444",
      desc: "Violent crime rate per 100,000 people by state: homicide, rape, robbery and aggravated assault.",
    },
    {
      key: "crime-us-property", name: "U.S. Property Crime", order: 3, mode: "us", metric: "property_crime", color: "#fb923c",
      desc: "Property crime rate per 100,000 people by state: burglary, larceny-theft and motor vehicle theft.",
    },
    {
      key: "crime-us-mvt", name: "Motor Vehicle Theft", order: 4, mode: "us", metric: "motor_vehicle_theft", color: "#facc15",
      desc: "Motor vehicle theft rate per 100,000 people by state.",
    },
    {
      key: "crime-homicide", name: "Global Homicide Rates", order: 5, mode: "country", metric: "homicide", color: "#dc2626",
      desc: "Intentional homicide rate per 100,000 people by country, latest year reported by each country.",
    },
    {
      key: "crime-organized", name: "Global Organized Crime Index", order: 6, mode: "country", metric: "criminality", color: "#a855f7",
      desc: "Organized crime criminality score by country, 1 (low) to 10 (high), from the Global Organized Crime Index.",
    },
    {
      key: "crime-piracy", name: "Maritime Piracy", order: 7, mode: "piracy", color: "#22d3ee",
      desc: "Reported piracy, armed robbery and other anti-shipping incidents at sea, 1978 to June 2024, from the NGA Anti-Shipping Activity Messages archive. Each incident is its own dot.",
    },
    {
      key: "crime-active-shooter", name: "U.S. Active Shooter Incidents", order: 8, mode: "fbi", color: "#fb7185",
      desc: "Every shooting the FBI has designated an active shooter incident in the U.S., 2000 to 2025 (590 incidents). An active shooter is someone actively engaged in killing or attempting to kill people in a populated area. Each pin sits at the center of the city where it happened.",
    },
    {
      key: "crime-mass-shootings", name: "Global Mass Shootings", order: 9, mode: "mass", color: "#f472b6",
      desc: "Public mass shootings outside the U.S., 2000 to 2025 (99 incidents in 30 countries), from the Rockefeller Institute of Government's Global Mass Shooting Database. A mass shooting here is at least four people killed, not counting the shooter, in a public place within 24 hours.",
    },
    {
      key: "crime-firearm-deaths", name: "U.S. Firearm Deaths", order: 10, mode: "cdc", metric: "firearm", color: "#f97316",
      desc: "Firearm deaths per 100,000 people in 2024 by state, from the CDC: all firearm deaths, with the firearm homicide and firearm suicide rates on each card.",
    },
    {
      key: "crime-prisons", name: "Global Prisons", order: 11, mode: "prison", color: "#a78bfa",
      desc: "Prisons and jails around the world as mapped by volunteers on OpenStreetMap (about 15,700 sites). Each pin is one site; the card shows the name, operator and capacity where mapped. Community-mapped, so coverage is uneven between countries.",
    },
    {
      key: "crime-sex-offenders", name: "U.S. Registered Sex Offenders", order: 12, mode: "reg", metric: "registry", color: "#f59e0b",
      desc: "Registered sex offenders per 100,000 residents by state in 2017, from the National Center for Missing and Exploited Children (861,837 on the registries in all, 264 per 100,000). Registry rules differ by state, so rates compare registries, not offending.",
    },
    {
      key: "crime-city-incidents", name: "City Crime Incidents", order: 13, mode: "city", color: "#f43f5e",
      desc: "Recently reported crime incidents in 15 cities: New York City, Los Angeles, Chicago, Philadelphia, San Diego, Dallas, Fort Worth, Columbus, Charlotte, San Francisco, Seattle, Washington D.C., Detroit, Toronto and Montreal. Each pin is one incident from that city's official open-data portal, covering the latest two weeks the city has published (up to 3,000 per city). Cities publish on different schedules, so the dates differ.",
    },
  ];
  for (const L of LAYERS) {
    if (!REG.layers.some((x) => x.key === L.key)) {
      REG.layers.push({ key: L.key, name: L.name, group: "crime", sub: "", kind: KIND, color: L.color, desc: L.desc, credit: "" });
    }
  }

  // ------------------------------------------------------------------ helpers
  const URLISH = /(https?:\/\/|www\.)\S*/gi;
  function plain(v) { return String(v == null ? "" : v).replace(/<[^>]*>/g, " ").replace(URLISH, "").replace(/\s+/g, " ").trim(); }
  function esc(v) { return plain(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function num(v, d) { return Number(v).toLocaleString("en-US", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function rate(count, pop) { return pop > 0 && count != null ? (count / pop) * 100000 : null; }

  const cache = new Map();
  function getJson(url) {
    if (!cache.has(url)) {
      const p = fetch(url).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
      p.catch(() => cache.delete(url));
      cache.set(url, p);
    }
    return cache.get(url);
  }
  function getGz(url) {
    if (!cache.has(url)) {
      const p = fetch(url).then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        if (typeof root.DecompressionStream !== "function") throw new Error("this browser cannot unzip the file");
        return r.arrayBuffer();
      }).then((buf) => new Response(new Blob([buf]).stream().pipeThrough(new root.DecompressionStream("gzip"))).json());
      p.catch(() => cache.delete(url));
      cache.set(url, p);
    }
    return cache.get(url);
  }

  // ------------------------------------------------------------------ colour scales
  const NO_DATA = "#475569";
  const SCALES = {
    ratio: [
      { max: 0.5, color: "#fef9c3", label: "Under half the U.S. rate" },
      { max: 0.75, color: "#fde047", label: "50–75% of the U.S. rate" },
      { max: 1.0, color: "#fb923c", label: "75–100% of the U.S. rate" },
      { max: 1.5, color: "#ef4444", label: "100–150% of the U.S. rate" },
      { max: Infinity, color: "#7f1d1d", label: "Over 150% of the U.S. rate" },
    ],
    homicide: [
      { max: 1, color: "#fef9c3", label: "Under 1" },
      { max: 3, color: "#fde047", label: "1–3" },
      { max: 7, color: "#fb923c", label: "3–7" },
      { max: 15, color: "#ef4444", label: "7–15" },
      { max: Infinity, color: "#7f1d1d", label: "15 and over" },
    ],
    firearm: [
      { max: 8, color: "#fef9c3", label: "Under 8" },
      { max: 12, color: "#fde047", label: "8–12" },
      { max: 16, color: "#fb923c", label: "12–16" },
      { max: 20, color: "#ef4444", label: "16–20" },
      { max: Infinity, color: "#7f1d1d", label: "20 and over" },
    ],
    registry: [
      { max: 150, color: "#fef9c3", label: "Under 150" },
      { max: 225, color: "#fde047", label: "150–225" },
      { max: 300, color: "#fb923c", label: "225–300" },
      { max: 400, color: "#ef4444", label: "300–400" },
      { max: Infinity, color: "#7f1d1d", label: "400 and over" },
    ],
    criminality: [
      { max: 3, color: "#fef9c3", label: "Under 3" },
      { max: 4.5, color: "#fde047", label: "3–4.5" },
      { max: 6, color: "#fb923c", label: "4.5–6" },
      { max: 7, color: "#ef4444", label: "6–7" },
      { max: Infinity, color: "#7f1d1d", label: "7 and over" },
    ],
  };
  function scaleFor(L) {
    if (L.mode === "us") return SCALES.ratio;
    if (L.mode === "cdc") return SCALES.firearm;
    if (L.mode === "reg") return SCALES.registry;
    return L.metric === "homicide" ? SCALES.homicide : SCALES.criminality;
  }
  function bandColor(scale, v) {
    if (v == null || !Number.isFinite(v)) return NO_DATA;
    for (const b of scale) if (v < b.max) return b.color;
    return scale[scale.length - 1].color;
  }

  // ------------------------------------------------------------------ legend
  function legendHtml(L) {
    if (L.mode === "piracy") {
      return '<div class="crime-legend" data-crime-legend="' + L.key + '"><span><i style="background:#22d3ee"></i>2020–2024</span>' +
        '<span><i style="background:#0e7490"></i>Before 2020</span></div>';
    }
    if (L.mode === "city") {
      return '<div class="crime-legend" data-crime-legend="' + L.key + '"><span><i style="background:' + L.color + '"></i>One reported incident</span></div>';
    }
    if (L.mode === "prison") {
    }
    if (L.mode === "fbi" || L.mode === "mass") {
      return '<div class="crime-legend" data-crime-legend="' + L.key + '"><span><i style="background:' + L.color + '"></i>' + (L.mode === "fbi" ? "One FBI active shooter incident" : "One mass shooting") + "</span></div>";
    }
    const scale = scaleFor(L);
    if (L.mode === "cdc") {
      return '<div class="crime-legend" data-crime-legend="' + L.key + '"><b>Firearm deaths per 100,000 people, 2024</b>' +
        scale.map((b) => '<span><i style="background:' + b.color + '"></i>' + esc(b.label) + "</span>").join("") +
        '<span><i style="background:' + NO_DATA + '"></i>No data</span></div>';
    }
    if (L.mode === "reg") {
      return '<div class="crime-legend" data-crime-legend="' + L.key + '"><b>Registered sex offenders per 100,000 people, 2017</b>' +
        scale.map((b) => '<span><i style="background:' + b.color + '"></i>' + esc(b.label) + "</span>").join("") +
        '<span><i style="background:' + NO_DATA + '"></i>No data</span></div>';
    }
    const title = L.mode === "us" ? "Compared with the U.S. rate" : L.metric === "homicide" ? "Homicides per 100,000 people" : "Criminality score (1–10)";
    return '<div class="crime-legend" data-crime-legend="' + L.key + '"><b>' + esc(title) + "</b>" +
      scale.map((b) => '<span><i style="background:' + b.color + '"></i>' + esc(b.label) + "</span>").join("") +
      '<span><i style="background:' + NO_DATA + '"></i>No data</span></div>';
  }
  function placeLegends() {
    for (const L of LAYERS) {
      for (const note of document.querySelectorAll('[data-xl-note="' + L.key + '"]')) {
        const on = !note.hidden;
        let lg = note.parentNode.querySelector('[data-crime-legend="' + L.key + '"]');
        if (on && !lg) {
          note.insertAdjacentHTML("afterend", legendHtml(L));
        } else if (!on && lg) {
          lg.remove();
        }
      }
    }
  }

  // ------------------------------------------------------------------ shapes
  let shapesPromise = null;
  function loadShapes() {
    if (!shapesPromise) {
      shapesPromise = Promise.all([
        getJson("/geo/us-states.json"),
        getJson("/geo/countries.geojson"),
        getJson(DATA + "small-countries.json?v=" + V),
      ]).then(([us, world, small]) => {
        const states = {};
        for (const [code, s] of Object.entries(us.states || {})) states[code] = { rings: s.rings || [], c: s.c, name: s.name };
        const countries = {};
        for (const f of world.features || []) {
          const iso = String((f.properties && f.properties.iso) || "").toUpperCase();
          const g = f.geometry;
          if (!iso || !g) continue;
          const polys = g.type === "MultiPolygon" ? g.coordinates : g.type === "Polygon" ? [g.coordinates] : [];
          countries[iso] = { rings: polys.map((p) => p[0]).filter(Boolean) };
        }
        for (const [iso, s] of Object.entries((small && small.countries) || {})) {
          if (!countries[iso]) countries[iso] = { rings: s.rings || [], c: s.c };
        }
        return { states, countries };
      }).catch((e) => { shapesPromise = null; throw e; });
    }
    return shapesPromise;
  }

  function ringCenter(rings) {
    let best = null;
    for (const r of rings) if (!best || r.length > best.length) best = r;
    if (!best || !best.length) return [0, 0];
    let x = 0, y = 0;
    for (const p of best) { x += p[0]; y += p[1]; }
    return [x / best.length, y / best.length];
  }

  function drawShapes(L, s, api, shapes, rows) {
    const Cesium = root.Cesium;
    const v = api.viewer();
    const ds = new Cesium.CustomDataSource("crime-" + L.key);
    const scale = scaleFor(L);
    let drawn = 0;
    for (const row of rows) {
      const shape = row.shape;
      if (!shape || !shape.rings.length) continue;
      const color = Cesium.Color.fromCssColorString(bandColor(scale, row.value));
      const center = shape.c || ringCenter(shape.rings);
      for (const ring of shape.rings) {
        if (!ring || ring.length < 3) continue;
        const flat = [];
        for (const pt of ring) flat.push(pt[0], pt[1]);
        const positions = Cesium.Cartesian3.fromDegreesArray(flat);
        const e = ds.entities.add({
          position: Cesium.Cartesian3.fromDegrees(center[0], center[1], 0),
          polygon: {
            hierarchy: new Cesium.PolygonHierarchy(positions),
            material: color.withAlpha(row.value == null ? 0.3 : 0.62),
            height: 0,
            perPositionHeight: false,
          },
          polyline: { positions: positions.concat([positions[0]]), width: 1, material: Cesium.Color.WHITE.withAlpha(0.55), clampToGround: true },
        });
        e._xl = { xl: true, xlKey: L.key, layer: "xl:" + L.key, kind: L.name, name: row.name, lat: center[1], lon: center[0], crime: row.card };
      }
      drawn += 1;
    }
    v.dataSources.add(ds);
    s.count = drawn;
    return { ds };
  }

  // ------------------------------------------------------------------ U.S. rows
  function usRows(L, us, shapes) {
    const nat = us.national || {};
    const natViolent = rate(nat.violent_crime, nat.population);
    const natProperty = rate(nat.property_crime, nat.population);
    const natTotal = rate((nat.violent_crime || 0) + (nat.property_crime || 0), nat.population);
    const natMetric = L.metric === "index" ? natTotal : rate(nat[L.metric], nat.population);
    const rows = [];
    for (const [code, st] of Object.entries(us.states || {})) {
      const shape = shapes.states[code];
      const pop = st.population;
      const violent = rate(st.violent_crime, pop);
      const property = rate(st.property_crime, pop);
      const total = rate((st.violent_crime || 0) + (st.property_crime || 0), pop);
      const value = L.metric === "index" ? (total != null && natTotal ? total / natTotal : null)
        : (rate(st[L.metric], pop) != null && natMetric ? rate(st[L.metric], pop) / natMetric : null);
      const note = us.notes && us.notes[code] ? String(us.notes[code]).replace(/^\d+\s*/, "") : "";
      rows.push({
        shape, value, name: st.name,
        card: {
          type: "us", metric: L.metric, year: us.year, name: st.name, pop,
          index: total != null && natTotal ? (total / natTotal) * 100 : null,
          total, natTotal, violent, natViolent, property, natProperty,
          homicide: rate(st.homicide, pop), rape: rate(st.rape_revised, pop), robbery: rate(st.robbery, pop), assault: rate(st.aggravated_assault, pop),
          burglary: rate(st.burglary, pop), larceny: rate(st.larceny, pop), mvt: rate(st.motor_vehicle_theft, pop),
          natHomicide: rate(nat.homicide, nat.population), natRape: rate(nat.rape_revised, nat.population), natRobbery: rate(nat.robbery, nat.population),
          natAssault: rate(nat.aggravated_assault, nat.population), natBurglary: rate(nat.burglary, nat.population), natLarceny: rate(nat.larceny, nat.population),
          natMvt: rate(nat.motor_vehicle_theft, nat.population),
          counts: { violent: st.violent_crime, property: st.property_crime, mvt: st.motor_vehicle_theft },
          note,
        },
      });
    }
    return rows;
  }

  function cdcRows(L, data, shapes) {
    const rows = [];
    const nat = data.national || {};
    for (const [code, st] of Object.entries(data.states || {})) {
      const shape = shapes.states[code];
      const all = st.all || {};
      rows.push({
        shape, value: all.rate == null ? null : all.rate, name: st.name,
        card: { type: "firearm", name: st.name, year: data.year, all, homicide: st.homicide || {}, suicide: st.suicide || {}, nat },
      });
    }
    return rows;
  }

  function registryRows(L, data, shapes) {
    const rows = [];
    for (const [code, st] of Object.entries(data.states || {})) {
      rows.push({
        shape: shapes.states[code], value: st.rate == null ? null : st.rate, name: st.name,
        card: { type: "registry", name: st.name, year: data.year, count: st.count, rate: st.rate, nat: data.national, territories: data.territories },
      });
    }
    return rows;
  }

  const CITY_IDS = ["nyc", "la", "chicago", "philadelphia", "sandiego", "dallas", "fortworth", "columbus", "charlotte", "sanfrancisco", "seattle", "dc", "detroit", "toronto", "montreal"];

  async function drawCities(L, s, api) {
    const results = new Array(CITY_IDS.length);
    let next = 0;
    async function worker() {
      while (next < CITY_IDS.length) {
        const i = next;
        next += 1;
        try {
          const r = await fetch("/api/city-crime?city=" + CITY_IDS[i], { credentials: "omit" });
          const d = r.ok ? await r.json() : null;
          results[i] = d && d.ok ? d : null;
        } catch (e) {
          results[i] = null;
        }
      }
    }
    await Promise.all([worker(), worker(), worker()]);
    const items = [];
    let missing = 0;
    results.forEach((d) => {
      if (!d) { missing += 1; return; }
      for (const r of d.items || []) {
        items.push({
          lat: r[0], lon: r[1], name: "",
          crime: { type: "city", city: d.name, credit: d.credit, when: r[2], offense: r[3], place: r[4] },
          size: 5,
        });
      }
    });
    if (!items.length) throw new Error("no city incidents available");
    const h = api.drawPins(L, s, items);
    s.count = items.length;
    s.missingCities = missing;
    return h;
  }

  function cityWhen(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/.exec(String(v || ""));
    if (!m) return String(v || "");
    let out = longDate(m[1] + "-" + m[2] + "-" + m[3]);
    if (m[4] && !(m[4] === "00" && m[5] === "00")) {
      const h = Number(m[4]);
      out += ", " + ((h % 12) || 12) + ":" + m[5] + " " + (h < 12 ? "AM" : "PM") + " local time";
    }
    return out;
  }

  function drawPrisons(L, s, api, data) {
    const items = (data.rows || []).map((r, i) => ({
      lat: r[0], lon: r[1], name: "",
      crime: { type: "prison", name: r[2], operator: r[3], capacity: r[4], kind: r[5], i },
      size: 5,
    }));
    const h = api.drawPins(L, s, items);
    s.count = items.length;
    return h;
  }

  function countryRows(L, data, shapes) {
    const rows = [];
    const seen = new Set();
    for (const [iso, c] of Object.entries(data.countries || {})) {
      const shape = shapes.countries[iso];
      seen.add(iso);
      const value = L.metric === "homicide" ? c.rate : c.criminality;
      rows.push({ shape, value, name: c.name, card: Object.assign({ type: L.metric, iso, year: c.year || data.year, count: data.count }, c) });
    }
    // Countries with a shape but no figure are drawn grey as "no data".
    for (const [iso, shape] of Object.entries(shapes.countries)) {
      if (seen.has(iso) || iso === "ATA") continue;
      rows.push({ shape, value: null, name: "", card: { type: L.metric, iso, nodata: true, year: data.year } });
    }
    return rows;
  }

  // ------------------------------------------------------------------ piracy
  const piracy = { points: null, details: null, detailsPromise: null };

  function drawPiracy(L, s, api, data) {
    const Cesium = root.Cesium;
    const items = data.items.map((r, i) => ({
      lat: r[0], lon: r[1], name: "",
      crime: { type: "piracy", i, date: r[2], kind: data.types[r[3]], vesselType: data.vesselTypes[r[4]], vessel: r[5], ref: r[6] },
      size: 7,
    }));
    const h = api.drawPins(L, s, items);
    const recent = Cesium.Color.fromCssColorString("#22d3ee");
    const older = Cesium.Color.fromCssColorString("#0e7490");
    const c = h.points;
    for (let i = 0; i < c.length; i += 1) {
      const p = c.get(i);
      const y = Number(String(p.id && p.id.crime ? p.id.crime.date : "").slice(0, 4));
      p.color = y >= 2020 ? recent : older.withAlpha(0.85);
    }
    piracy.points = c;
    s.count = items.length;
    // Descriptions load in the background; cards show them once ready.
    if (!piracy.detailsPromise) {
      piracy.detailsPromise = getGz(DATA + "piracy-details.json.gz?v=" + V).then((d) => { piracy.details = d; return d; }).catch(() => null);
    }
    return h;
  }

  // ------------------------------------------------------------------ incident pins (FBI, Rockefeller)
  function drawIncidents(L, s, api, data) {
    let items;
    if (L.mode === "fbi") {
      items = data.items.map((r, i) => ({
        lat: r[0], lon: r[1], name: "",
        crime: { type: "fbi", date: r[2], title: r[3], city: r[4], st: r[5], cat: r[6], text: r[7], i },
        size: 6,
      }));
    } else {
      items = data.items.map((r, i) => ({
        lat: r[0], lon: r[1], name: "",
        crime: { type: "mass", date: r[2], country: r[3], city: r[4], place: r[5], cat: r[6], killed: r[7], wounded: r[8], weapons: r[9], i },
        size: 7,
      }));
    }
    const h = api.drawPins(L, s, items);
    s.count = items.length;
    return h;
  }
  function longDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return months[Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1];
  }

  // ------------------------------------------------------------------ loader
  const loader = {
    async add(L0, s, api) {
      const L = LAYERS.find((x) => x.key === L0.key);
      if (L.mode === "piracy") {
        const data = await getGz(DATA + "piracy.json.gz?v=" + V);
        return drawPiracy(L, s, api, data);
      }
      if (L.mode === "fbi") {
        return drawIncidents(L, s, api, await getJson(DATA + "active-shooter.json?v=" + V));
      }
      if (L.mode === "mass") {
        return drawIncidents(L, s, api, await getJson(DATA + "mass-shootings.json?v=" + V));
      }
      if (L.mode === "city") {
        return drawCities(L, s, api);
      }
      if (L.mode === "prison") {
        return drawPrisons(L, s, api, await getGz(DATA + "prisons.json.gz?v=" + V));
      }
      const shapes = await loadShapes();
      if (L.mode === "reg") {
        const reg = await getJson(DATA + "sex-offender-registry.json?v=" + V);
        return drawShapes(L, s, api, shapes, registryRows(L, reg, shapes));
      }
      if (L.mode === "cdc") {
        const cdc = await getJson(DATA + "firearm-deaths.json?v=" + V);
        return drawShapes(L, s, api, shapes, cdcRows(L, cdc, shapes));
      }
      if (L.mode === "us") {
        const us = await getJson(DATA + "us-crime.json?v=" + V);
        return drawShapes(L, s, api, shapes, usRows(L, us, shapes));
      }
      const data = await getJson(DATA + (L.metric === "homicide" ? "homicide.json" : "organized-crime.json") + "?v=" + V);
      return drawShapes(L, s, api, shapes, countryRows(L, data, shapes));
    },
    remove(L0, s, api) {
      const h = s.handle;
      const v = api.viewer();
      if (h && h.ds && v && !v.isDestroyed()) v.dataSources.remove(h.ds, true);
      if (h && h.points) api.removePins(L0);
      setTimeout(placeLegends, 0);
    },
    popupHtml(item) {
      const c = item.crime;
      if (!c) return "";
      const facts = [];
      let title = item.name || "";
      let note = "";
      let credit = "";
      const vs = (a, b) => (a != null && b ? " (" + num((a / b) * 100) + "% of U.S.)" : "");
      if (c.type === "us") {
        title = c.name;
        if (c.metric === "index") {
          facts.push(["Crime index", c.index == null ? "No data" : num(c.index) + " (U.S. = 100)"]);
          facts.push(["Violent + property rate", c.total == null ? "No data" : num(c.total, 1) + " per 100,000"]);
          facts.push(["U.S. rate", num(c.natTotal, 1) + " per 100,000"]);
          facts.push(["Violent crime rate", num(c.violent, 1) + vs(c.violent, c.natViolent)]);
          facts.push(["Property crime rate", num(c.property, 1) + vs(c.property, c.natProperty)]);
          note = "Index = the state's violent plus property crime rate divided by the U.S. rate, times 100.";
        } else if (c.metric === "violent_crime") {
          facts.push(["Violent crime rate", num(c.violent, 1) + " per 100,000" + vs(c.violent, c.natViolent)]);
          facts.push(["U.S. rate", num(c.natViolent, 1) + " per 100,000"]);
          facts.push(["Homicide", num(c.homicide, 1) + vs(c.homicide, c.natHomicide)]);
          facts.push(["Rape", num(c.rape, 1) + vs(c.rape, c.natRape)]);
          facts.push(["Robbery", num(c.robbery, 1) + vs(c.robbery, c.natRobbery)]);
          facts.push(["Aggravated assault", num(c.assault, 1) + vs(c.assault, c.natAssault)]);
          facts.push(["Violent crimes", num(c.counts.violent)]);
        } else if (c.metric === "property_crime") {
          facts.push(["Property crime rate", num(c.property, 1) + " per 100,000" + vs(c.property, c.natProperty)]);
          facts.push(["U.S. rate", num(c.natProperty, 1) + " per 100,000"]);
          facts.push(["Burglary", num(c.burglary, 1) + vs(c.burglary, c.natBurglary)]);
          facts.push(["Larceny-theft", num(c.larceny, 1) + vs(c.larceny, c.natLarceny)]);
          facts.push(["Motor vehicle theft", num(c.mvt, 1) + vs(c.mvt, c.natMvt)]);
          facts.push(["Property crimes", num(c.counts.property)]);
        } else {
          facts.push(["Motor vehicle theft rate", num(c.mvt, 1) + " per 100,000" + vs(c.mvt, c.natMvt)]);
          facts.push(["U.S. rate", num(c.natMvt, 1) + " per 100,000"]);
          facts.push(["Motor vehicle thefts", num(c.counts.mvt)]);
        }
        facts.push(["Population", num(c.pop)]);
        facts.push(["Data year", String(c.year)]);
        if (c.note) note = (note ? note + " " : "") + c.note;
        credit = FBI_CREDIT + " Rates are per 100,000 people.";
      } else if (c.type === "homicide") {
        if (c.nodata) {
          facts.push(["Homicide rate", "No data reported"]);
          credit = "Source: UNODC intentional homicide statistics.";
        } else {
          title = c.name;
          facts.push(["Homicide rate", num(c.rate, 2) + " per 100,000 people"]);
          facts.push(["Data year", String(c.year)]);
          if (c.iso === "GBR") note = "England and Wales figure.";
          credit = "Source: UNODC, victims of intentional homicide, rate per 100,000 population. The latest year each country reported is shown.";
        }
      } else if (c.type === "criminality") {
        if (c.nodata) {
          facts.push(["Criminality score", "No data"]);
          credit = "Source: Global Organized Crime Index, Global Initiative Against Transnational Organized Crime (GI-TOC).";
        } else {
          title = c.name;
          facts.push(["Criminality", num(c.criminality, 2) + " / 10"]);
          facts.push(["Rank", c.rank + " of " + c.count]);
          facts.push(["Criminal markets", num(c.markets, 2) + " / 10"]);
          facts.push(["Criminal actors", num(c.actors, 2) + " / 10"]);
          facts.push(["Resilience", num(c.resilience, 2) + " / 10"]);
          if (c.topMarkets && c.topMarkets.length) facts.push(["Top markets", c.topMarkets.map((m) => m[0] + " " + num(m[1], 1)).join("; ")]);
          if (c.topActors && c.topActors.length) facts.push(["Main actors", c.topActors.map((m) => m[0] + " " + num(m[1], 1)).join("; ")]);
          facts.push(["Data year", String(c.year)]);
          credit = "Source: Global Organized Crime Index 2025, Global Initiative Against Transnational Organized Crime (GI-TOC). Higher criminality means more organized crime; higher resilience means a stronger response.";
        }
      } else if (c.type === "firearm") {
        title = c.name;
        const all = c.all || {}, hom = c.homicide || {}, sui = c.suicide || {}, nat = c.nat || {};
        const r1 = (o) => (o && o.rate != null ? num(o.rate, 1) + " per 100,000" : "No data");
        facts.push(["Firearm death rate", r1(all)]);
        if (all.count != null) facts.push(["Firearm deaths", num(all.count)]);
        if (nat.all) facts.push(["U.S. rate", num(nat.all.rate, 1) + " per 100,000"]);
        facts.push(["Firearm homicides", r1(hom) + (hom.count != null ? " (" + num(hom.count) + " deaths)" : "")]);
        facts.push(["Firearm suicides", r1(sui) + (sui.count != null ? " (" + num(sui.count) + " deaths)" : "")]);
        facts.push(["Data year", String(c.year)]);
        note = "Deaths by state of residence. Suicide is the larger part of firearm deaths in most states.";
        credit = "Source: CDC National Center for Injury Prevention and Control, Mapping Injury, Overdose, and Violence dashboard, based on NCHS National Vital Statistics System data (public domain).";
      } else if (c.type === "city") {
        title = c.offense || "Reported incident";
        facts.push(["City", c.city]);
        facts.push(["When", cityWhen(c.when)]);
        if (c.place) facts.push(["Place", c.place]);
        note = "Reported incidents are not the same as convictions. Locations are approximate, usually a block or intersection.";
        credit = "Source: " + c.credit + ".";
      } else if (c.type === "prison") {
        title = c.name || "Prison or jail";
        if (c.operator) facts.push(["Operator", c.operator]);
        if (c.kind) facts.push(["Operator type", c.kind.charAt(0).toUpperCase() + c.kind.slice(1)]);
        if (c.capacity) facts.push(["Capacity", num(c.capacity)]);
        facts.push(["Position", item.lat.toFixed(3) + ", " + item.lon.toFixed(3)]);
        credit = "Source: OpenStreetMap contributors (ODbL), amenity=prison. Community-mapped: sites, names and capacities may be missing or out of date.";
      } else if (c.type === "registry") {
        title = c.name;
        facts.push(["Registered sex offenders", num(c.count)]);
        facts.push(["Per 100,000 residents", num(c.rate)]);
        if (c.nat) facts.push(["U.S. rate", num(c.nat.rate) + " per 100,000"]);
        facts.push(["Data year", String(c.year)]);
        note = "Counts the people on the state registry at the time of the survey. States decide who must register and for how long, so a higher rate can reflect broader rules rather than more offending.";
        credit = "Source: National Center for Missing and Exploited Children (NCMEC), Map of Registered Sex Offenders in the United States, prepared May 24, 2017, from state sex offender registries and U.S. Census Bureau population. Territories are not shown.";
      } else if (c.type === "fbi") {
        title = c.title;
        facts.push(["Date", longDate(c.date)]);
        facts.push(["Place", c.city + ", " + c.st]);
        if (c.cat) facts.push(["Location type", c.cat]);
        note = c.text;
        credit = "Source: FBI active shooter incident reports, 2000 to 2025 (public domain). The pin is the city center, not the exact spot.";
      } else if (c.type === "mass") {
        title = c.place || c.city;
        facts.push(["Date", longDate(c.date)]);
        facts.push(["Place", (c.city ? c.city + ", " : "") + c.country]);
        if (c.cat) facts.push(["Location type", c.cat]);
        facts.push(["Killed", num(c.killed)]);
        facts.push(["Wounded", num(c.wounded)]);
        if (c.weapons && c.weapons.length) facts.push(["Firearms", c.weapons.join(", ")]);
        credit = "Source: Global Mass Shooting Database, Rockefeller Institute of Government (Dr. Jason R. Silva), 2000 to 2025. Mass shooting: at least four people killed, not counting the offender, in a public place within 24 hours.";
      } else if (c.type === "piracy") {
        title = c.kind || "Anti-shipping incident";
        facts.push(["Date", c.date]);
        if (c.vessel) facts.push(["Vessel", c.vessel]);
        else if (c.vesselType) facts.push(["Vessel", c.vesselType]);
        facts.push(["Position", item.lat.toFixed(2) + ", " + item.lon.toFixed(2)]);
        if (c.ref) facts.push(["Report", "ASAM " + c.ref]);
        const d = piracy.details && piracy.details[c.i];
        if (d) note = d;
        facts.push(["Data year", c.date.slice(0, 4)]);
        credit = "Source: NGA Anti-Shipping Activity Messages (ASAM) archive, public domain. Covers 1978 to June 30, 2024, when the archive stopped being updated.";
      }
      return "<span data-crime-card hidden></span><br><strong>" + esc(String(title || "No data").toUpperCase()) + "</strong>" +
        '<br><dl class="nearby-facts gsx-facts crime-facts">' + facts.map(([k, v]) => "<div><dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>").join("") + "</dl>" +
        (note ? '<br><span class="crime-card-note">' + esc(note) + "</span>" : "") +
        '<br><span class="gsx-card-credit">' + esc(credit) + "</span>";
    },
  };

  function registerLoader() {
    if (root.GsaExtraLayers) root.GsaExtraLayers.register(KIND, loader);
  }
  if (root.GsaExtraLayers) registerLoader();
  else document.addEventListener("DOMContentLoaded", registerLoader);

  // Layer order inside CRIME is alphabetical by displayed name (layer-sort.js, Will Dec 15 2026).
  // The old plan-order reorder is off so it does not fight the alphabetical sort.
  // Only touches the DOM when the order is actually wrong, so the observers below settle.
  const ORDER = LAYERS.map((L) => L.key);
  const isBlock = (n) => n && n.matches && (n.matches(".gsx-note") || n.matches(".crime-legend"));
  function keyOf(b) { return b.getAttribute("data-xl-toggle") || b.getAttribute("data-welcome-xl"); }
  function reorderGroup(g) {
    const btns = Array.from(g.children).filter((c) => c.matches && (c.matches("[data-xl-toggle^='crime-']") || c.matches("[data-welcome-xl^='crime-']")));
    if (btns.length < 2) return;
    const sorted = btns.slice().sort((a, b) => ORDER.indexOf(keyOf(a)) - ORDER.indexOf(keyOf(b)));
    if (btns.every((b, i) => b === sorted[i])) return;
    const marker = document.createComment("crime");
    g.insertBefore(marker, btns[0]);
    const blocks = sorted.map((b) => {
      const block = [b];
      let n = b.nextElementSibling;
      while (isBlock(n)) { block.push(n); n = n.nextElementSibling; }
      return block;
    });
    let ref = marker;
    for (const block of blocks) for (const el of block) { ref.after(el); ref = el; }
    marker.remove();
  }
  function reorder() {
    if (root.GsaLayerSort) return;
    const g = document.getElementById("group-crime");
    if (g) reorderGroup(g);
    for (const d of document.querySelectorAll(".welcome-drop")) reorderGroup(d);
  }
  let queued = false;
  function soon() {
    if (queued) return;
    queued = true;
    setTimeout(() => { queued = false; reorder(); placeLegends(); }, 30);
  }

  function watch() {
    reorder();
    const rail = document.querySelector(".rail .live-overlays");
    if (rail) rail.addEventListener("click", soon);
    document.addEventListener("click", (ev) => {
      if (ev.target.closest && ev.target.closest("[data-welcome-xl], [data-welcome-toggle], [data-welcome-layer], [data-xl-toggle]")) soon();
    });
    const obs = new MutationObserver(soon);
    const g = document.getElementById("group-crime");
    if (g) obs.observe(g, { childList: true });
    const welcome = document.getElementById("welcome");
    if (welcome) obs.observe(welcome, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watch);
  else watch();

  root.GsaCrime = { LAYERS: LAYERS.map((L) => L.key), reorder, placeLegends };
})(window);
