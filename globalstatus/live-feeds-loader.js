/* Global Status · LIVE FEEDS loader (NOAA / USGS / EPA / FAA / NIFC / EMSC / snapshots)
 *
 * points  GeoJSON URLs, ArcGIS FeatureServer layers (paged), or a static snapshot in
 *         layers-data/snapshots/ (feeds without CORS: GVP volcanoes, NDBC buoys, AERONET).
 *         Polygon features become a pin at their centre.
 * shapes  Polygons from ArcGIS FeatureServer layers (generalised on the server), drawn
 *         with Cesium GeoJsonDataSource. Several sources can make one layer.
 * lines   Large polyline sets (FAA ATS routes: ~18,000), drawn as one PolylineCollection.
 *
 * Every request is wrapped: a failing source shows "ERR" and a plain note in the menu,
 * never an exception. Cards are plain text built from a fixed list of fields per layer.
 * Live layers with a refresh interval reload while on and the tab is visible.
 */
(function (root) {
  const timers = new Map();

  async function getJson(url) {
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), 30000) : 0;
    try {
      const r = await fetch(url, ctl ? { signal: ctl.signal } : {});
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.json();
    } finally {
      if (t) clearTimeout(t);
    }
  }

  function arcQuery(base, L, offset, extra) {
    return base + "/query?where=" + encodeURIComponent(L.where || "1=1") + "&outFields=" + encodeURIComponent(L.outFields || "*") +
      "&returnGeometry=true&outSR=4326&f=geojson&resultRecordCount=2000&resultOffset=" + offset + (extra || "");
  }

  async function arcAll(base, L, token, s, extra, maxPages) {
    const feats = [];
    for (let page = 0, off = 0; page < (maxPages || 15); page += 1) {
      const body = await getJson(arcQuery(base, L, off, extra));
      if (token !== s.token) return null;
      if (body && body.error) throw new Error(String(body.error.message || "query error"));
      const f = (body && body.features) || [];
      feats.push(...f);
      if (f.length < 2000 && !(body.properties && body.properties.exceededTransferLimit)) break;
      if (!f.length) break;
      off += f.length;
    }
    return feats;
  }

  function centre(geom) {
    if (!geom) return null;
    const c = geom.coordinates;
    if (geom.type === "Point") return [c[0], c[1]];
    let ring = null;
    if (geom.type === "Polygon") ring = c[0];
    else if (geom.type === "MultiPolygon") ring = c[0] && c[0][0];
    else if (geom.type === "LineString") ring = c;
    else if (geom.type === "MultiPoint") ring = c;
    if (!ring || !ring.length) return null;
    let x = 0, y = 0;
    for (const p of ring) { x += p[0]; y += p[1]; }
    return [x / ring.length, y / ring.length];
  }

  function featureItem(L, f, api) {
    const pos = centre(f.geometry);
    if (!pos) return null;
    const p = Object.assign({}, f.properties || {});
    if (p.depth == null && f.geometry && f.geometry.type === "Point" && f.geometry.coordinates.length > 2) p.depth = f.geometry.coordinates[2];
    const facts = [];
    for (const fd of L.fields || []) {
      const v = api.fmtVal(p[fd[0]], fd[2]);
      if (v) facts.push([fd[1], v]);
    }
    const name = api.plain(p[L.title] != null ? p[L.title] : (p.name || p.NAME || p.title || L.name));
    const it = { lat: pos[1], lon: pos[0], name: name || L.name, facts };
    if (p.mag != null && Number.isFinite(Number(p.mag))) it.size = Math.max(5, Math.min(16, 4 + Number(p.mag) * 1.7));
    return it;
  }

  function schedule(L, s, api, token, fn) {
    if (!L.refresh) return;
    clearInterval(timers.get(L.key));
    timers.set(L.key, setInterval(() => {
      if (document.hidden || token !== s.token || !s.on) return;
      fn().catch(() => {});
    }, L.refresh * 1000));
  }
  function unschedule(L) { clearInterval(timers.get(L.key)); timers.delete(L.key); }

  const points = {
    async add(L, s, api, token) {
      const load = async () => {
        let items = [];
        if (L.fmt === "snap") {
          const rows = await getJson(L.url);
          items = root.GsaCustomPacks.rowsToItems(rows);
        } else if (L.fmt === "arcgis") {
          const feats = await arcAll(L.url, L, token, s);
          if (!feats) return null;
          items = feats.map((f) => featureItem(L, f, api)).filter(Boolean);
        } else {
          const body = await getJson(L.url);
          items = ((body && body.features) || []).map((f) => featureItem(L, f, api)).filter(Boolean);
        }
        if (token !== s.token) return null;
        const h = api.drawPins(L, s, items);
        api.render(L.key);
        return h;
      };
      const h = await load();
      schedule(L, s, api, token, load);
      return h;
    },
    remove(L, s, api) { unschedule(L); api.removePins(L); },
  };

  const DM_LABEL = ["D0 Abnormally Dry", "D1 Moderate Drought", "D2 Severe Drought", "D3 Extreme Drought", "D4 Exceptional Drought"];

  const shapes = {
    async add(L, s, api, token) {
      const Cesium = root.Cesium;
      const v = api.viewer();
      const sources = L.sources || [L.url];
      const all = [];
      for (const src of sources) {
        const feats = await arcAll(src, L, token, s, "&maxAllowableOffset=0.02&geometryPrecision=3", 5);
        if (!feats) return null;
        all.push(...feats);
      }
      const ds = await Cesium.GeoJsonDataSource.load({ type: "FeatureCollection", features: all }, {
        stroke: Cesium.Color.fromCssColorString(L.fill || "#b9d3e6"),
        fill: Cesium.Color.fromCssColorString(L.fill || "#b9d3e6").withAlpha(0.28),
        strokeWidth: 1.5,
        clampToGround: false,
      });
      if (token !== s.token) return null;
      for (const e of ds.entities.values) {
        const props = {};
        if (e.properties) for (const n of e.properties.propertyNames) props[n] = e.properties[n].getValue();
        if (L.styleBy && L.palette && e.polygon) {
          const col = L.palette[String(props[L.styleBy])];
          if (col) {
            e.polygon.material = Cesium.Color.fromCssColorString(col).withAlpha(0.45);
            e.polygon.outlineColor = Cesium.Color.fromCssColorString(col);
          }
        }
        if (e.polygon) { e.polygon.height = 0; e.polygon.outline = false; }
        const pos = e.polygon && e.polygon.hierarchy ? e.polygon.hierarchy.getValue(Cesium.JulianDate.now()) : null;
        let lat = NaN, lon = NaN;
        if (pos && pos.positions && pos.positions.length) {
          const c = Cesium.Cartographic.fromCartesian(Cesium.BoundingSphere.fromPoints(pos.positions).center);
          lat = Cesium.Math.toDegrees(c.latitude); lon = Cesium.Math.toDegrees(c.longitude);
        }
        const facts = [];
        for (const fd of L.fields || []) {
          let val = props[fd[0]];
          if (L.key === "usdm" && fd[0] === "DM") val = DM_LABEL[Number(val)] || val;
          const t = api.fmtVal(val, fd[2]);
          if (t) facts.push([fd[1], t]);
        }
        let name = props[L.title];
        if (L.key === "usdm") name = DM_LABEL[Number(props.DM)] || "Drought area";
        e.name = undefined;
        e.description = undefined;
        e._xl = { xl: true, xlKey: L.key, layer: "xl:" + L.key, kind: L.name, name: api.plain(name || L.name), lat, lon, facts };
      }
      await v.dataSources.add(ds);
      s.count = all.length;
      return { ds };
    },
    remove(L, s, api) {
      const v = api.viewer();
      if (s.handle && s.handle.ds && v && !v.isDestroyed()) v.dataSources.remove(s.handle.ds, true);
    },
  };

  const lines = {
    async add(L, s, api, token) {
      const Cesium = root.Cesium;
      const v = api.viewer();
      // Name and type fields: FAA ATS routes by default; a layer can name its own (plate boundaries).
      const lf = L.lineFields || ["IDENT", "TYPE_CODE"], ll = L.lineLabels || ["Route", "Type"];
      const feats = await arcAll(L.url, Object.assign({}, L, { outFields: lf.join(",") }), token, s, "&maxAllowableOffset=0.01&geometryPrecision=3", 12);
      if (!feats) return null;
      const coll = new Cesium.PolylineCollection();
      const mat = Cesium.Material.fromType("Color", { color: Cesium.Color.fromCssColorString(L.stroke || "#9cc0e6").withAlpha(0.55) });
      let n = 0;
      for (const f of feats) {
        const g = f.geometry;
        if (!g) continue;
        const parts = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
        const p = f.properties || {};
        const item = { xl: true, xlKey: L.key, layer: "xl:" + L.key, kind: L.name, name: api.plain(p[lf[0]] || ll[0]),
          facts: [[ll[0], api.plain(p[lf[0]])], [ll[1], api.plain(p[lf[1]])]].filter((x) => x[1]) };
        for (const part of parts) {
          if (part.length < 2) continue;
          const flat = [];
          for (const c of part) flat.push(c[0], c[1]);
          const mid = part[Math.floor(part.length / 2)];
          item.lat = mid[1]; item.lon = mid[0];
          coll.add({ positions: Cesium.Cartesian3.fromDegreesArray(flat), width: 1.2, material: mat, id: item });
        }
        n += 1;
      }
      if (token !== s.token) { coll.destroy(); return null; }
      v.scene.primitives.add(coll);
      s.count = n;
      return { coll };
    },
    remove(L, s, api) {
      const v = api.viewer();
      if (s.handle && s.handle.coll && v && !v.isDestroyed()) v.scene.primitives.remove(s.handle.coll);
    },
  };

  // ALPR CAMERAS (OpenStreetMap) and AGENCIES (EFF Atlas): alpr-cameras.js is fetched on first toggle only.
  let alprScript = null;
  function alprModule() {
    if (root.GsaAlpr) return Promise.resolve(root.GsaAlpr);
    if (!alprScript) {
      alprScript = new Promise((resolve, reject) => {
        const el = document.createElement("script");
        el.src = "/alpr-cameras.js?v=20261211u1";
        el.async = true;
        el.onload = () => (root.GsaAlpr ? resolve(root.GsaAlpr) : reject(new Error("ALPR module missing")));
        el.onerror = () => { alprScript = null; reject(new Error("could not load the ALPR module")); };
        document.head.appendChild(el);
      });
    }
    return alprScript;
  }
  function alprStub(which) {
    return {
      async add(L, s, api, token) { return (await alprModule())[which].add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaAlpr) root.GsaAlpr[which].remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaAlpr ? root.GsaAlpr.popupHtml(item, opts, api) : ""; },
    };
  }

  // CENSUS PLACES (cities, towns, unincorporated communities): census-places.js is fetched on first toggle only.
  let cpScript = null;
  function censusModule() {
    if (root.GsaCensusPlaces) return Promise.resolve(root.GsaCensusPlaces.loader);
    if (!cpScript) {
      cpScript = new Promise((resolve, reject) => {
        const el = document.createElement("script");
        el.src = "/census-places.js?v=20261205cp1";
        el.async = true;
        el.onload = () => (root.GsaCensusPlaces ? resolve(root.GsaCensusPlaces.loader) : reject(new Error("places module missing")));
        el.onerror = () => { cpScript = null; reject(new Error("could not load the places module")); };
        document.head.appendChild(el);
      });
    }
    return cpScript;
  }
  const censusPlaces = {
    async add(L, s, api, token) { return (await censusModule()).add(L, s, api, token); },
    remove(L, s, api) { if (root.GsaCensusPlaces) root.GsaCensusPlaces.loader.remove(L, s, api); },
    popupHtml(item, opts, api) { return root.GsaCensusPlaces ? root.GsaCensusPlaces.popupHtml(item, opts, api) : ""; },
    pickAt(position) { return root.GsaCensusPlaces ? root.GsaCensusPlaces.pickAt(position) : null; },
  };

  // AVIATION ACCIDENTS (NTSB): aviation-incidents.js is fetched on first toggle only.
  let avScript = null;
  function aviationModule() {
    if (root.GsaAviation) return Promise.resolve(root.GsaAviation.loader);
    if (!avScript) {
      avScript = new Promise((resolve, reject) => {
        const el = document.createElement("script");
        el.src = "/aviation-incidents.js?v=20261205av1";
        el.async = true;
        el.onload = () => (root.GsaAviation ? resolve(root.GsaAviation.loader) : reject(new Error("aviation module missing")));
        el.onerror = () => { avScript = null; reject(new Error("could not load the aviation module")); };
        document.head.appendChild(el);
      });
    }
    return avScript;
  }
  const aviation = {
    async add(L, s, api, token) { return (await aviationModule()).add(L, s, api, token); },
    remove(L, s, api) { if (root.GsaAviation) root.GsaAviation.loader.remove(L, s, api); },
    popupHtml(item, opts, api) { return root.GsaAviation ? root.GsaAviation.popupHtml(item, opts, api) : ""; },
  };

  // CCTV CAMERAS (OpenStreetMap): cctv-cameras.js is fetched on first toggle only.
  let cctvScript = null;
  function cctvModule() {
    if (root.GsaCctv) return Promise.resolve(root.GsaCctv);
    if (!cctvScript) {
      cctvScript = new Promise((resolve, reject) => {
        const el = document.createElement("script");
        el.src = "/cctv-cameras.js?v=20261207rad1";
        el.async = true;
        el.onload = () => (root.GsaCctv ? resolve(root.GsaCctv) : reject(new Error("CCTV module missing")));
        el.onerror = () => { cctvScript = null; reject(new Error("could not load the CCTV module")); };
        document.head.appendChild(el);
      });
    }
    return cctvScript;
  }
  const cctvStub = {
    async add(L, s, api, token) { return (await cctvModule()).cameras.add(L, s, api, token); },
    remove(L, s, api) { if (root.GsaCctv) root.GsaCctv.cameras.remove(L, s, api); },
    popupHtml(item, opts, api) { return root.GsaCctv ? root.GsaCctv.popupHtml(item, opts, api) : ""; },
  };

  root.GsaLiveFeeds = { points, shapes, lines, aviation, censusPlaces };
  if (root.GsaExtraLayers) {
    root.GsaExtraLayers.register("points", points);
    root.GsaExtraLayers.register("shapes", shapes);
    root.GsaExtraLayers.register("lines", lines);
    root.GsaExtraLayers.register("alpr-cameras", alprStub("cameras"));
    root.GsaExtraLayers.register("alpr-agencies", alprStub("agencies"));
    root.GsaExtraLayers.register("aviation-history", aviation);
    root.GsaExtraLayers.register("census-places", censusPlaces);
    root.GsaExtraLayers.register("alpr-cellsite", alprStub("cellsite"));
    root.GsaExtraLayers.register("alpr-face", alprStub("face"));
    // The nine other EFF Atlas technologies (body-worn cameras, drones, and so on): one kind each, same module.
    ["bodycam", "drone", "platform", "registry", "rtcc", "gunshot", "policing", "analytics", "fusion"].forEach(function (k) {
      root.GsaExtraLayers.register("alpr-" + k, alprStub(k));
    });
    root.GsaExtraLayers.register("cctv-cameras", cctvStub);

    // SPEED & RED-LIGHT CAMERAS (OpenStreetMap): speed-cameras.js is fetched on first toggle only.
    let speedScript = null;
    function speedModule() {
      if (root.GsaSpeed) return Promise.resolve(root.GsaSpeed);
      if (!speedScript) {
        speedScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/speed-cameras.js?v=20261211u1";
          el.async = true;
          el.onload = () => (root.GsaSpeed ? resolve(root.GsaSpeed) : reject(new Error("speed camera module missing")));
          el.onerror = () => { speedScript = null; reject(new Error("could not load the speed camera module")); };
          document.head.appendChild(el);
        });
      }
      return speedScript;
    }
    const speedStub = {
      async add(L, s, api, token) { return (await speedModule()).cameras.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaSpeed) root.GsaSpeed.cameras.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaSpeed ? root.GsaSpeed.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("speed-cameras", speedStub);

    // TORNADO & EMERGENCY SIRENS (OpenStreetMap): emergency-sirens.js is fetched on first toggle only.
    let sirenScript = null;
    function sirenModule() {
      if (root.GsaSiren) return Promise.resolve(root.GsaSiren);
      if (!sirenScript) {
        sirenScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/emergency-sirens.js?v=20261207u14";
          el.async = true;
          el.onload = () => (root.GsaSiren ? resolve(root.GsaSiren) : reject(new Error("siren module missing")));
          el.onerror = () => { sirenScript = null; reject(new Error("could not load the siren module")); };
          document.head.appendChild(el);
        });
      }
      return sirenScript;
    }
    const sirenStub = {
      async add(L, s, api, token) { return (await sirenModule()).sirens.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaSiren) root.GsaSiren.sirens.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaSiren ? root.GsaSiren.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("emergency-sirens", sirenStub);

    // EMS / AMBULANCE STATIONS (OpenStreetMap): ambulance-stations.js is fetched on first toggle only.
    let emsScript = null;
    function emsModule() {
      if (root.GsaEms) return Promise.resolve(root.GsaEms);
      if (!emsScript) {
        emsScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/ambulance-stations.js?v=20261207ems1";
          el.async = true;
          el.onload = () => (root.GsaEms ? resolve(root.GsaEms) : reject(new Error("ambulance station module missing")));
          el.onerror = () => { emsScript = null; reject(new Error("could not load the ambulance station module")); };
          document.head.appendChild(el);
        });
      }
      return emsScript;
    }
    const emsStub = {
      async add(L, s, api, token) { return (await emsModule()).stations.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaEms) root.GsaEms.stations.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaEms ? root.GsaEms.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("ambulance-stations", emsStub);

    // JAILS & PRISONS (OpenStreetMap): jails-prisons.js is fetched on first toggle only.
    let jailScript = null;
    function jailModule() {
      if (root.GsaJails) return Promise.resolve(root.GsaJails);
      if (!jailScript) {
        jailScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/jails-prisons.js?v=20261207jail1";
          el.async = true;
          el.onload = () => (root.GsaJails ? resolve(root.GsaJails) : reject(new Error("jail module missing")));
          el.onerror = () => { jailScript = null; reject(new Error("could not load the jail module")); };
          document.head.appendChild(el);
        });
      }
      return jailScript;
    }
    const jailStub = {
      async add(L, s, api, token) { return (await jailModule()).prisons.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaJails) root.GsaJails.prisons.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaJails ? root.GsaJails.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("jails-prisons", jailStub);

    // EASTERN FRONT (Wikidata): east-front.js is fetched on first toggle only.
    let eastFrontScript = null;
    function eastFrontModule() {
      if (root.GsaEastFront) return Promise.resolve(root.GsaEastFront);
      if (!eastFrontScript) {
        eastFrontScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/east-front.js?v=20261208ef1";
          el.async = true;
          el.onload = () => (root.GsaEastFront ? resolve(root.GsaEastFront) : reject(new Error("eastern front module missing")));
          el.onerror = () => { eastFrontScript = null; reject(new Error("could not load the eastern front module")); };
          document.head.appendChild(el);
        });
      }
      return eastFrontScript;
    }
    const eastFrontStub = {
      async add(L, s, api, token) { return (await eastFrontModule()).battles.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaEastFront) root.GsaEastFront.battles.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaEastFront ? root.GsaEastFront.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("eastfront", eastFrontStub);

    // WESTERN FRONT (Wikidata): west-front.js is fetched on first toggle only.
    let westFrontScript = null;
    function westFrontModule() {
      if (root.GsaWestFront) return Promise.resolve(root.GsaWestFront);
      if (!westFrontScript) {
        westFrontScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/west-front.js?v=20261208wf1";
          el.async = true;
          el.onload = () => (root.GsaWestFront ? resolve(root.GsaWestFront) : reject(new Error("western front module missing")));
          el.onerror = () => { westFrontScript = null; reject(new Error("could not load the western front module")); };
          document.head.appendChild(el);
        });
      }
      return westFrontScript;
    }
    const westFrontStub = {
      async add(L, s, api, token) { return (await westFrontModule()).battles.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaWestFront) root.GsaWestFront.battles.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaWestFront ? root.GsaWestFront.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("westfront", westFrontStub);

    // KOREAN WAR (Wikidata): korean-war.js is fetched on first toggle only.
    let koreanWarScript = null;
    function koreanWarModule() {
      if (root.GsaKoreanWar) return Promise.resolve(root.GsaKoreanWar);
      if (!koreanWarScript) {
        koreanWarScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/korean-war.js?v=20261208kw1";
          el.async = true;
          el.onload = () => (root.GsaKoreanWar ? resolve(root.GsaKoreanWar) : reject(new Error("korean war module missing")));
          el.onerror = () => { koreanWarScript = null; reject(new Error("could not load the korean war module")); };
          document.head.appendChild(el);
        });
      }
      return koreanWarScript;
    }
    const koreanWarStub = {
      async add(L, s, api, token) { return (await koreanWarModule()).battles.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaKoreanWar) root.GsaKoreanWar.battles.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaKoreanWar ? root.GsaKoreanWar.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("koreawar", koreanWarStub);

    // VIETNAM WAR (Wikidata): vietnam-war.js is fetched on first toggle only.
    let vietnamWarScript = null;
    function vietnamWarModule() {
      if (root.GsaVietnamWar) return Promise.resolve(root.GsaVietnamWar);
      if (!vietnamWarScript) {
        vietnamWarScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/vietnam-war.js?v=20261208vn1";
          el.async = true;
          el.onload = () => (root.GsaVietnamWar ? resolve(root.GsaVietnamWar) : reject(new Error("vietnam war module missing")));
          el.onerror = () => { vietnamWarScript = null; reject(new Error("could not load the vietnam war module")); };
          document.head.appendChild(el);
        });
      }
      return vietnamWarScript;
    }
    const vietnamWarStub = {
      async add(L, s, api, token) { return (await vietnamWarModule()).battles.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaVietnamWar) root.GsaVietnamWar.battles.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaVietnamWar ? root.GsaVietnamWar.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("vietnamwar", vietnamWarStub);

    // NAPOLEONIC WARS (Wikidata): napoleonic.js is fetched on first toggle only.
    let napoleonicScript = null;
    function napoleonicModule() {
      if (root.GsaNapoleonic) return Promise.resolve(root.GsaNapoleonic);
      if (!napoleonicScript) {
        napoleonicScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/napoleonic.js?v=20261208np1";
          el.async = true;
          el.onload = () => (root.GsaNapoleonic ? resolve(root.GsaNapoleonic) : reject(new Error("napoleonic module missing")));
          el.onerror = () => { napoleonicScript = null; reject(new Error("could not load the napoleonic module")); };
          document.head.appendChild(el);
        });
      }
      return napoleonicScript;
    }
    const napoleonicStub = {
      async add(L, s, api, token) { return (await napoleonicModule()).battles.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaNapoleonic) root.GsaNapoleonic.battles.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaNapoleonic ? root.GsaNapoleonic.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("napoleonic", napoleonicStub);

    // STORM REPORTS (NOAA SPC, saved 1 to 8 December 2026): spc-storms.js is fetched on first toggle only.
    let stormScript = null;
    function stormModule() {
      if (root.GsaStormReports) return Promise.resolve(root.GsaStormReports);
      if (!stormScript) {
        stormScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/spc-storms.js?v=20261208sp1";
          el.async = true;
          el.onload = () => (root.GsaStormReports ? resolve(root.GsaStormReports) : reject(new Error("storm reports module missing")));
          el.onerror = () => { stormScript = null; reject(new Error("could not load the storm reports module")); };
          document.head.appendChild(el);
        });
      }
      return stormScript;
    }
    const stormStub = {
      async add(L, s, api, token) { return (await stormModule()).storms.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaStormReports) root.GsaStormReports.storms.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaStormReports ? root.GsaStormReports.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("spc-storms", stormStub);

    // GLOBAL AIRLINE ROUTES (static pack): flight-paths.js is fetched on first toggle only.
    let flightPathsScript = null;
    function flightPathsModule() {
      if (root.GsaFlightPaths) return Promise.resolve(root.GsaFlightPaths);
      if (!flightPathsScript) {
        flightPathsScript = new Promise((resolve, reject) => {
          const el = document.createElement("script");
          el.src = "/flight-paths.js?v=20261214fp2";
          el.async = true;
          el.onload = () => (root.GsaFlightPaths ? resolve(root.GsaFlightPaths) : reject(new Error("flight paths module missing")));
          el.onerror = () => { flightPathsScript = null; reject(new Error("could not load the flight paths module")); };
          document.head.appendChild(el);
        });
      }
      return flightPathsScript;
    }
    const flightPathsStub = {
      async add(L, s, api, token) { return (await flightPathsModule()).loader.add(L, s, api, token); },
      remove(L, s, api) { if (root.GsaFlightPaths) root.GsaFlightPaths.loader.remove(L, s, api); },
      popupHtml(item, opts, api) { return root.GsaFlightPaths ? root.GsaFlightPaths.loader.popupHtml(item, opts, api) : ""; },
    };
    root.GsaExtraLayers.register("flight-paths", flightPathsStub);


  }
})(window);
