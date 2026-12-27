/* globalbiblehistory.app only (GS-257): Whole-world ancient kingdom territory polygon overlays
 * (c. 4000 BC to AD 100) loaded on-demand from simplified Historical Basemaps GeoJSON snapshots.
 * Renders cleanly beneath the 7 Biblical territory layers (zIndex 2/3 vs 10-30).
 * Zero outbound links. 100% dated. Does not touch cesium.css or sky.js.
 */
(function (root) {
  "use strict";

  var KIND = "bible-world-kingdoms";
  var DATA_VERSION = "bh20261224j-258";
  var BASE_ALPHA = 0.30;

  var LAYERS = [
    {
      key: "bt-wk-era-0",
      slug: "era-0",
      group: "bible-era-0",
      catLabel: "c. 4000–2100 BC · Creation, Flood & Babel",
      name: "World Kingdoms: c. 4000–2100 BC",
      sub: "Creation, Flood & Babel",
      color: "#4db6ac",
      yearStart: -4000,
      yearEnd: -2100,
      dateLabel: "c. 4000–2100 BC",
      flyCenter: [25.0, 48.0, 13200000],
      desc: "Color-coded whole-world ancient civilizations c. 4000–2100 BC: Old Kingdom Egypt, Sumer & Ur, Elam, Indus Valley, Minoan Crete, Kerma, Norte Chico (Caral), and more."
    },
    {
      key: "bt-wk-era-1",
      slug: "era-1",
      group: "bible-era-1",
      catLabel: "2100–1500 BC · Patriarchs & Egypt",
      name: "World Kingdoms: 2100–1500 BC",
      sub: "Patriarchs & Egypt",
      color: "#5c9ce6",
      yearStart: -2100,
      yearEnd: -1500,
      dateLabel: "c. 2100–1500 BC",
      flyCenter: [26.0, 48.0, 13500000],
      desc: "Color-coded whole-world ancient kingdoms c. 2100–1500 BC: Middle Kingdom Egypt, Sumer & Ur III, Hittites, Elam, Indus Valley, Xia China, Minoan Crete, Kerma, and the Americas."
    },
    {
      key: "bt-wk-era-2",
      slug: "era-2",
      group: "bible-era-2",
      catLabel: "1500–1050 BC · Exodus, Conquest & Judges",
      name: "World Kingdoms: 1500–1050 BC",
      sub: "Exodus, Conquest & Judges",
      color: "#52c47d",
      yearStart: -1500,
      yearEnd: -1050,
      dateLabel: "c. 1500–1050 BC",
      flyCenter: [26.0, 46.0, 13500000],
      desc: "Color-coded whole-world ancient kingdoms c. 1500–1050 BC: New Kingdom Egypt, Hittites, Assyria, Babylonia, Elam, Kush, Saba, Shang China, Vedic India, Greek City-States, and Olmecs."
    },
    {
      key: "bt-wk-era-3",
      slug: "era-3",
      group: "bible-era-3",
      catLabel: "1050–930 BC · United Kingdom",
      name: "World Kingdoms: 1050–930 BC",
      sub: "United Kingdom",
      color: "#e5a93c",
      yearStart: -1050,
      yearEnd: -930,
      dateLabel: "c. 1050–930 BC",
      flyCenter: [26.0, 46.0, 13500000],
      desc: "Color-coded whole-world ancient kingdoms c. 1050–930 BC: Egypt, Assyria, Babylonia, Elam, Kush, Saba (Sheba), Zhou China, Vedic India, Olmecs, and Chavin."
    },
    {
      key: "bt-wk-era-4",
      slug: "era-4",
      group: "bible-era-4",
      catLabel: "930–586 BC · Divided Kingdom & Exile",
      name: "World Kingdoms: 930–586 BC",
      sub: "Divided Kingdom & Exile",
      color: "#e06c75",
      yearStart: -930,
      yearEnd: -586,
      dateLabel: "c. 930–586 BC",
      flyCenter: [26.0, 46.0, 13500000],
      desc: "Color-coded whole-world ancient kingdoms c. 930–586 BC: Assyria, Babylonia, Egypt, Kush, Urartu, Phrygians, Greek City-States, Zhou China, Vedic India, Olmecs, and Chavin."
    },
    {
      key: "bt-wk-era-5",
      slug: "era-5",
      group: "bible-era-5",
      catLabel: "586–5 BC · Return, Empires & Maccabees",
      name: "World Kingdoms: 586–5 BC",
      sub: "Return, Empires & Maccabees",
      color: "#b07fe8",
      yearStart: -586,
      yearEnd: -5,
      dateLabel: "c. 586–5 BC",
      flyCenter: [26.0, 46.0, 13800000],
      desc: "Color-coded whole-world empires c. 586–5 BC: Seleucid & Ptolemaic Kingdoms, Parthia, Roman Republic, Carthage, Mauryan India, Han China, Celts, Nabataea, Maya, and Teotihuacan."
    },
    {
      key: "bt-wk-jesus",
      slug: "jesus",
      group: "biblical-footsteps",
      catLabel: "5 BC – AD 33 · Life of Jesus",
      name: "World Kingdoms: 5 BC – AD 33",
      sub: "Life of Jesus",
      color: "#4ec3e0",
      yearStart: -5,
      yearEnd: 33,
      dateLabel: "5 BC – AD 33",
      flyCenter: [26.0, 46.0, 13800000],
      desc: "Color-coded whole-world empires in the time of Jesus: Roman Empire, Parthian Empire, Han China, Satavahana India, Aksum, Kush (Meroe), Nabataea, Xiongnu, Maya, Teotihuacan, and Moche."
    },
    {
      key: "bt-wk-era-6",
      slug: "era-6",
      group: "bible-era-6",
      catLabel: "AD 30 – AD 100 · Early Church & Revelation",
      name: "World Kingdoms: AD 30 – AD 100",
      sub: "Early Church & Revelation",
      color: "#e88554",
      yearStart: 30,
      yearEnd: 100,
      dateLabel: "AD 30 – AD 100",
      flyCenter: [26.0, 46.0, 13800000],
      desc: "Color-coded whole-world empires AD 30–100: Roman Empire, Parthian Empire, Kushan Empire, Satavahana India, Han China, Aksum, Meroe, Dacia, Maya, Teotihuacan, Moche, and Nazca."
    }
  ];

  // Curated flagship c. 4000-2100 BC kingdoms so Territories timeline mode starts right at era-0
  var ERA0_TIMELINE_IDS = [
    "wk-era-0-sumer-ur",
    "wk-era-0-old-kingdom-egypt",
    "wk-era-0-elam",
    "wk-era-0-indus-valley-civilization",
    "wk-era-0-minoan-crete",
    "wk-era-0-norte-chico-caral"
  ];

  var byLayer = {};
  var byCat = {};
  var allKeys = [];
  var dataCache = {};
  var sources = {};
  var entityMap = {};
  var highlighted = null;
  var viewerRef = null;

  var REG = root.GSX_REGISTRY;
  var COUNTS = {"bt-wk-era-0":21,"bt-wk-era-1":33,"bt-wk-era-2":41,"bt-wk-era-3":42,"bt-wk-era-4":46,"bt-wk-era-5":57,"bt-wk-jesus":56,"bt-wk-era-6":60};
  LAYERS.forEach(function (def) {
    byLayer[def.key] = def;
    byCat[def.group] = def.key;
    allKeys.push(def.key);
  });
  if (REG && REG.layers) {
    LAYERS.forEach(function (def) {
      if (REG.layers.some(function (x) { return x.key === def.key; })) return;
      REG.layers.push({
        key: def.key,
        name: def.name,
        group: def.group,
        sub: def.sub,
        kind: KIND,
        color: def.color,
        count: COUNTS[def.key] || 0,
        desc: def.desc,
        credit: "Historical Basemaps (simplified world snapshot)"
      });
    });
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getViewer() {
    if (viewerRef && !viewerRef.isDestroyed()) return viewerRef;
    var v = root.viewer || root._viewer || root.gsaViewer;
    if (v && !v.isDestroyed()) {
      viewerRef = v;
      return v;
    }
    return null;
  }

  function fetchEraData(def) {
    if (dataCache[def.key]) return Promise.resolve(dataCache[def.key]);
    var url = "/bible-world-kingdoms/data/" + def.slug + ".json?v=" + DATA_VERSION;
    return fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status + " loading " + url);
        return r.json();
      })
      .then(function (json) {
        dataCache[def.key] = json;
        return json;
      });
  }

  function flyToLayer(viewer, def) {
    if (root.__gsaTimelineStepping) return;
    if (!viewer || viewer.isDestroyed() || !root.Cesium || !def) return;
    try {
      var Cesium = root.Cesium;
      var fc = def.flyCenter || [26.0, 46.0, 13500000];
      viewer.camera.cancelFlight();
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(fc[1], fc[0], fc[2]),
        duration: 1.05
      });
      if (viewer.scene && viewer.scene.requestRender) viewer.scene.requestRender();
    } catch (e) {}
  }

  function flyToKingdom(layerKey, kingdomId) {
    var v = getViewer();
    var data = dataCache[layerKey];
    if (!v || v.isDestroyed() || !root.Cesium || !data) return;
    var k = null;
    for (var i = 0; i < data.kingdoms.length; i += 1) {
      if (data.kingdoms[i].id === kingdomId) { k = data.kingdoms[i]; break; }
    }
    if (!k) return;
    try {
      var Cesium = root.Cesium;
      var pts = [];
      (k.rings && k.rings[0] ? k.rings[0] : []).forEach(function (pt) {
        pts.push(Cesium.Cartesian3.fromDegrees(pt[0], pt[1], 0));
      });
      if (!pts.length) {
        v.camera.flyTo({
          destination: Cesium.Cartesian3.fromDegrees(k.center[1], k.center[0], 3200000),
          duration: 0.9
        });
        return;
      }
      var sphere = Cesium.BoundingSphere.fromPoints(pts);
      var range = Math.max(sphere.radius * 3.0, 1800000);
      v.camera.cancelFlight();
      v.camera.flyToBoundingSphere(sphere, {
        duration: 0.9,
        offset: new Cesium.HeadingPitchRange(0, -Math.PI / 2, range)
      });
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    } catch (e) {}
  }

  function clearHighlight() {
    if (!highlighted || !root.Cesium) return;
    var rec = entityMap[highlighted.layerKey] && entityMap[highlighted.layerKey][highlighted.kingdomId];
    if (rec && rec.entities) {
      var Cesium = root.Cesium;
      var baseFill = Cesium.Color.fromCssColorString(rec.baseColor).withAlpha(BASE_ALPHA);
      var baseLine = Cesium.Color.fromCssColorString(rec.baseColor).brighten(0.32, new Cesium.Color()).withAlpha(0.88);
      rec.entities.forEach(function (ent) {
        if (ent.polygon) ent.polygon.material = baseFill;
        if (ent.polyline) {
          ent.polyline.material = baseLine;
          ent.polyline.width = 1.6;
        }
      });
    }
    highlighted = null;
  }

  function highlight(layerKey, kingdomId) {
    clearHighlight();
    if (!root.Cesium) return;
    var rec = entityMap[layerKey] && entityMap[layerKey][kingdomId];
    if (!rec || !rec.entities) return;
    var Cesium = root.Cesium;
    var hiFill = Cesium.Color.fromCssColorString(rec.baseColor).withAlpha(0.56);
    rec.entities.forEach(function (ent) {
      if (ent.polygon) ent.polygon.material = hiFill;
      if (ent.polyline) {
        ent.polyline.material = Cesium.Color.WHITE;
        ent.polyline.width = 3.0;
      }
    });
    highlighted = { layerKey: layerKey, kingdomId: kingdomId };
    var v = getViewer();
    if (v && !v.isDestroyed() && v.scene && v.scene.requestRender) v.scene.requestRender();
  }

  function makeItem(def, k, sourceLabel) {
    return {
      xl: true,
      xlKey: def.key,
      btWorldKingdom: true,
      kingdomId: k.id,
      layer: "xl:" + def.key,
      kind: def.name,
      name: k.name,
      shortName: k.shortName,
      region: k.region,
      catLabel: def.catLabel,
      lat: k.center[0],
      lon: k.center[1],
      yearStart: k.yearStart,
      yearEnd: k.yearEnd,
      dateLabel: k.dateLabel,
      color: k.color,
      summary: k.summary,
      source: sourceLabel || "Historical Basemaps (simplified world snapshot)"
    };
  }

  function addLayer(Lr, s, api) {
    var def = byLayer[Lr.key];
    var v = api.viewer();
    viewerRef = v;
    if (!def || !v || v.isDestroyed() || !root.Cesium) return null;
    removeLayer(Lr);

    return fetchEraData(def).then(function (data) {
      if (!v || v.isDestroyed() || !root.Cesium) return null;
      var Cesium = root.Cesium;
      var ds = new Cesium.CustomDataSource("bible-wk-" + def.key);
      entityMap[def.key] = {};

      (data.kingdoms || []).forEach(function (k) {
        var fillColor = Cesium.Color.fromCssColorString(k.color).withAlpha(BASE_ALPHA);
        var lineColor = Cesium.Color.fromCssColorString(k.color).brighten(0.32, new Cesium.Color()).withAlpha(0.88);
        var item = makeItem(def, k, data.source);
        var ents = [];

        (k.rings || []).forEach(function (ring, rIdx) {
          var flat = [];
          for (var i = 0; i < ring.length; i += 1) {
            flat.push(ring[i][0], ring[i][1]);
          }
          if (flat.length < 6) return;
          var positions = Cesium.Cartesian3.fromDegreesArray(flat);
          var closed = positions.concat([positions[0]]);
          var spec = {
            name: k.name,
            polygon: {
              hierarchy: new Cesium.PolygonHierarchy(positions),
              material: fillColor,
              zIndex: 2
            },
            polyline: {
              positions: closed,
              width: 1.6,
              material: lineColor,
              clampToGround: true,
              zIndex: 3
            }
          };
          if (rIdx === 0 && k.center && k.center.length === 2) {
            spec.position = Cesium.Cartesian3.fromDegrees(k.center[1], k.center[0], 0);
            spec.label = {
              text: k.shortName,
              font: "700 11.5px 'Inter', system-ui, -apple-system, sans-serif",
              fillColor: Cesium.Color.WHITE,
              outlineColor: Cesium.Color.fromCssColorString("#060c14"),
              outlineWidth: 3.2,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              verticalOrigin: Cesium.VerticalOrigin.CENTER,
              horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
              disableDepthTestDistance: Number.POSITIVE_INFINITY,
              distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 15500000),
              scaleByDistance: new Cesium.NearFarScalar(1500000, 1.0, 14000000, 0.62)
            };
          }
          var ent = ds.entities.add(spec);
          ent._xl = item;
          ents.push(ent);
        });

        if (ents.length) {
          entityMap[def.key][k.id] = { entities: ents, kingdom: k, baseColor: k.color };
        }
      });

      v.dataSources.add(ds);
      sources[def.key] = ds;
      s.count = (data.kingdoms || []).length;
      flyToLayer(v, def);
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
      return { ds: ds };
    });
  }

  function removeLayer(Lr) {
    var key = Lr && Lr.key ? Lr.key : Lr;
    if (highlighted && highlighted.layerKey === key) highlighted = null;
    var ds = sources[key];
    delete sources[key];
    delete entityMap[key];
    if (!ds) return;
    var v = getViewer();
    if (v && !v.isDestroyed()) {
      try { v.dataSources.remove(ds, true); } catch (e) {}
      if (v.scene && v.scene.requestRender) v.scene.requestRender();
    }
  }

  function popupHtml(item) {
    var def = byLayer[item.xlKey] || {};
    var data = dataCache[item.xlKey];
    if (item.xlKey && item.kingdomId) {
      highlight(item.xlKey, item.kingdomId);
    }
    var out = [];
    out.push('<span class="bf-kicker bwk-kicker">' + esc(((def.catLabel || item.catLabel || "") + " · WORLD KINGDOMS").toUpperCase()) + "</span>");
    out.push('<span class="bwk-swatch-row"><i class="bwk-swatch" style="background:' + esc(item.color || def.color || "#4db6ac") + '"></i><span class="bwk-region">' + esc(item.region || "Ancient World") + "</span></span>");
    if (item.dateLabel) {
      out.push('<span class="bf-date-main be-date" data-year-start="' + esc(item.yearStart) + '" data-year-end="' + esc(item.yearEnd) + '">' + esc(item.dateLabel) + "</span>");
    }
    out.push('<span class="bf-event be-event" data-year-start="' + esc(item.yearStart) + '" data-year-end="' + esc(item.yearEnd) + '">' +
      '<span class="bf-text">' + esc(item.summary || "") + "</span></span>");
    if ((item.xlKey === "bt-wk-era-0" || item.xlKey === "bt-wk-era-1" || item.xlKey === "bt-wk-era-2" || item.xlKey === "bt-wk-era-5" || item.xlKey === "bt-wk-jesus" || item.xlKey === "bt-wk-era-6" || item.xlKey === "bt-wk-era-3" || item.xlKey === "bt-wk-era-4") && root.GsaBibleScenesHtml) {
      var kingdomPic = root.GsaBibleScenesHtml(item.xlKey + "|" + item.name);
      if (kingdomPic) out.splice(1, 0, kingdomPic);
    }
    if (data && data.kingdoms && data.kingdoms.length) {
      var sameRegion = data.kingdoms.filter(function (k) { return k.region === item.region; });
      var list = sameRegion.length >= 3 ? sameRegion : data.kingdoms.slice(0, 14);
      out.push('<span class="bwk-legend">' + list.slice(0, 14).map(function (k) {
        var cls = k.id === item.kingdomId ? "bwk-legend-item is-active" : "bwk-legend-item";
        return '<span class="' + cls + '"><i style="background:' + esc(k.color) + '"></i>' + esc(k.shortName) + "</span>";
      }).join("") + "</span>");
    }
    if (item.source) {
      out.push('<span class="gsx-card-credit">' + esc(item.source) + "</span>");
    }
    return out.map(function (x) { return "<br>" + x; }).join("");
  }

  // Flagship era-0 entries so Bible Timeline Territories mode starts cleanly at c. 4000-2100 BC
  function getEra0TimelineEntries() {
    var def = byLayer["bt-wk-era-0"];
    if (!def) return [];
    var fallback = [
      { id: "wk-era-0-sumer-ur", name: "Sumer & Ur", shortName: "Sumer & Ur", region: "Near East & Mediterranean", center: [31.0, 46.1], color: "#52c47d", summary: "Sumerian city-states of southern Mesopotamia including Ur, Uruk, and Eridu, cradle of cuneiform writing and the ancestral homeland of Abraham." },
      { id: "wk-era-0-old-kingdom-egypt", name: "Old Kingdom Egypt", shortName: "Old Kingdom Egypt", region: "Near East & Mediterranean", center: [26.8, 30.8], color: "#e5a93c", summary: "Early Dynastic and Old Kingdom Egypt along the Nile Valley, builder of the Great Pyramids and contemporary with early post-Flood civilizations." },
      { id: "wk-era-0-elam", name: "Elam", shortName: "Elam", region: "Near East & Mediterranean", center: [28.65, 54.17], color: "#e06c75", summary: "Ancient civilization of southwestern Iran centered at Susa, long-standing rival and neighbor of Mesopotamia and mentioned in Genesis 14." },
      { id: "wk-era-0-indus-valley-civilization", name: "Indus Valley Civilization", shortName: "Indus Valley", region: "South Asia & India", center: [27.5, 68.5], color: "#5c9ce6", summary: "Urban Bronze Age civilization along the Indus River (Harappa and Mohenjo-daro), trading by sea with Mesopotamia." },
      { id: "wk-era-0-minoan-crete", name: "Minoan Crete", shortName: "Minoan Crete", region: "Europe & Mediterranean", center: [35.2, 24.9], color: "#4ec3e0", summary: "Seafaring Bronze Age civilization of Crete (Caphtor), influential across the eastern Mediterranean." },
      { id: "wk-era-0-norte-chico-caral", name: "Norte Chico (Caral)", shortName: "Norte Chico", region: "South America", center: [-10.8, -77.5], color: "#b07fe8", summary: "Earliest known urban civilization of the Americas in coastal Peru, building monumental pyramids around 3000–1800 BC." }
    ];
    var cached = dataCache["bt-wk-era-0"];
    var list = fallback;
    if (cached && cached.kingdoms) {
      var byId = {};
      cached.kingdoms.forEach(function (k) { byId[k.id] = k; });
      list = ERA0_TIMELINE_IDS.map(function (id, idx) { return byId[id] || fallback[idx]; }).filter(Boolean);
    }
    return list.map(function (k, idx) {
      var item = makeItem(def, {
        id: k.id,
        name: k.name,
        shortName: k.shortName,
        region: k.region,
        center: k.center,
        yearStart: def.yearStart,
        yearEnd: def.yearEnd,
        dateLabel: def.dateLabel,
        color: k.color,
        summary: k.summary
      }, "Historical Basemaps (c. 3000 BC world snapshot, simplified)");
      return {
        entryKind: "world-kingdom",
        layerKey: def.key,
        layerName: def.name,
        layerColor: k.color,
        catId: def.group,
        catLabel: def.catLabel,
        catOrder: 0,
        layerOrder: 0,
        pinOrder: idx,
        kingdomId: k.id,
        name: k.name,
        shortName: k.shortName,
        lat: k.center[0],
        lon: k.center[1],
        region: k.region,
        yearStart: def.yearStart,
        yearEnd: def.yearEnd,
        dateLabel: def.dateLabel,
        item: item
      };
    });
  }

  var loader = {
    add: addLayer,
    remove: removeLayer,
    popupHtml: popupHtml
  };

  var registered = false;
  function register() {
    if (registered || !root.GsaExtraLayers || !root.GsaExtraLayers.register) return;
    root.GsaExtraLayers.register(KIND, loader);
    registered = true;
    allKeys.forEach(function (k) {
      var s = root.GsaExtraLayers.state && root.GsaExtraLayers.state[k];
      if (s && s.on && s.error) {
        root.GsaExtraLayers.setActive(k, false);
        root.GsaExtraLayers.setActive(k, true);
      }
    });
  }
  register();
  var tries = 0;
  var poll = setInterval(function () {
    register();
    if (registered || ++tries > 400) clearInterval(poll);
  }, 25);
  document.addEventListener("DOMContentLoaded", register);

  root.GsaBibleWorldKingdoms = {
    kind: KIND,
    layers: LAYERS,
    byLayer: byLayer,
    byCat: byCat,
    allKeys: allKeys,
    dataCache: dataCache,
    fetchEraData: fetchEraData,
    getEra0TimelineEntries: getEra0TimelineEntries,
    highlight: highlight,
    clearHighlight: clearHighlight,
    flyToKingdom: flyToKingdom,
    popupHtml: popupHtml
  };
})(window);
