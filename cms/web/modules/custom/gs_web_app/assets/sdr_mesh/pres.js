/* sdr-mesh.app Presentation Mode adapter — Live Waterfall/Spectrum, Terrain LOS & 2D Map */
(function () {
  "use strict";
  if (!window.SitePresentation) return;
  var V = document.body.dataset.version || "";
  var imgBase = (function () { var el = document.querySelector("[data-gs-image-base]"); var b = (el && el.getAttribute("data-gs-image-base")) || ""; return b ? b.replace(/\/?$/, "/") : "/sdrmesh-web/img/"; })();

  // Geographic-first keys (Mesh / Repeaters / Terrain / Towers / Facilities)
  var GEO_FIRST = new Set([
    "core-mesh", "mqtt", "core-celltowers", "x-faa-navaids",
    "sdr-mesh", "sdr-sitemesh", "sdr-repeaters", "sdr-rfcov",
    "cf-mesh",
    "x-cp-global-submarine-cable-landings", "x-cp-haarp-gakona",
    "x-cp-global-radio-telescopes", "x-cp-doris-system",
    "x-cp-giant-metrewave-radio-telescope", "x-cp-expanded-very-large-array",
    "x-cp-low-frequency-array-lofar", "x-cp-very-long-baseline-array",
    "tool-mesh", "tool-gchat", "tool-share"
  ]);

  var TERRAIN_CAPABLE = new Set([
    "sdr-rfcov", "sdr-repeaters", "core-mesh", "mqtt", "sdr-mesh", "sdr-sitemesh", "cf-mesh", "tool-mesh", "core-celltowers"
  ]);

  // Tailored RF signal profiles for smooth animated Waterfall / Spectrum canvas
  var SIGNALS = {
    "core-amfm": { centerMHz: 98.5, spanMHz: 2.4, mode: "WFM / Broadcast", bandLabel: "FM 88–108 MHz", pattern: "fmhd" },
    "core-stream": { centerMHz: 154.28, spanMHz: 1.5, mode: "NFM / P25 Scanner", bandLabel: "VHF Public Safety", pattern: "carriers", carriers: [-0.45, -0.1, 0.0, 0.32, 0.6] },
    "core-mesh": { centerMHz: 906.875, spanMHz: 1.0, mode: "LoRa CSS (LongFast)", bandLabel: "915 MHz ISM", pattern: "lora" },
    "mqtt": { centerMHz: 906.875, spanMHz: 1.0, mode: "LoRa MQTT Bridge", bandLabel: "915 MHz ISM", pattern: "lora" },
    "core-celltowers": { centerMHz: 751.0, spanMHz: 10.0, mode: "LTE / 5G NR OFDM", bandLabel: "700 MHz Band 13", pattern: "fmhd" },
    "core-jamming": { centerMHz: 1575.42, spanMHz: 4.0, mode: "GPS L1 Interference", bandLabel: "L-Band 1575 MHz", pattern: "sweep", carriers: [-0.2, 0.0, 0.2] },
    "x-faa-navaids": { centerMHz: 114.2, spanMHz: 2.0, mode: "VOR / DME AM", bandLabel: "VHF Nav 108–118 MHz", pattern: "carriers", carriers: [-0.3, 0.0, 0.3] },
    "sdr-sat": { centerMHz: 145.8, spanMHz: 0.5, mode: "ISS / AMSAT Doppler", bandLabel: "2m Satellite", pattern: "carriers", carriers: [-0.15, 0.0, 0.18] },
    "sdr-adsb": { centerMHz: 1090.0, spanMHz: 4.0, mode: "ADS-B Mode-S PPM", bandLabel: "1090 MHz", pattern: "adsb" },
    "cf-adsb": { centerMHz: 1090.0, spanMHz: 4.0, mode: "ADS-B Mode-S PPM", bandLabel: "1090 MHz", pattern: "adsb" },
    "sdr-uat": { centerMHz: 978.0, spanMHz: 2.0, mode: "UAT / FIS-B GFSK", bandLabel: "978 MHz", pattern: "adsb" },
    "cf-uat": { centerMHz: 978.0, spanMHz: 2.0, mode: "UAT / FIS-B GFSK", bandLabel: "978 MHz", pattern: "adsb" },
    "sdr-acars": { centerMHz: 131.55, spanMHz: 0.5, mode: "ACARS AM-MSK", bandLabel: "VHF Airband", pattern: "aprs" },
    "cf-acars": { centerMHz: 131.55, spanMHz: 0.5, mode: "ACARS / VDL2", bandLabel: "VHF Airband", pattern: "aprs" },
    "sdr-ais": { centerMHz: 161.975, spanMHz: 0.25, mode: "Marine AIS GMSK", bandLabel: "VHF Marine", pattern: "aprs" },
    "cf-ais": { centerMHz: 161.975, spanMHz: 0.25, mode: "Marine AIS GMSK", bandLabel: "VHF Marine", pattern: "aprs" },
    "sdr-aprs": { centerMHz: 144.39, spanMHz: 0.2, mode: "APRS 1200 AFSK", bandLabel: "2m Packet", pattern: "aprs" },
    "cf-aprs": { centerMHz: 144.39, spanMHz: 0.2, mode: "APRS 1200 AFSK", bandLabel: "2m Packet", pattern: "aprs" },
    "sdr-hd": { centerMHz: 101.1, spanMHz: 0.6, mode: "FM + HD Radio IBOC", bandLabel: "FM Digital", pattern: "fmhd" },
    "cf-hd": { centerMHz: 101.1, spanMHz: 0.6, mode: "FM + HD Radio IBOC", bandLabel: "FM Digital", pattern: "fmhd" },
    "sdr-mesh": { centerMHz: 906.875, spanMHz: 1.0, mode: "LoRa Meshtastic", bandLabel: "906.875 MHz", pattern: "lora" },
    "sdr-sitemesh": { centerMHz: 906.875, spanMHz: 1.0, mode: "Site Mesh LoRa", bandLabel: "906.875 MHz", pattern: "lora" },
    "cf-mesh": { centerMHz: 906.875, spanMHz: 1.0, mode: "Community LoRa Mesh", bandLabel: "906.875 MHz", pattern: "lora" },
    "sdr-dispatch": { centerMHz: 851.5, spanMHz: 2.0, mode: "P25 / DMR / NXDN", bandLabel: "800 MHz Trunked", pattern: "carriers", carriers: [-0.5, -0.15, 0.0, 0.25, 0.55] },
    "sdr-meter": { centerMHz: 915.0, spanMHz: 4.0, mode: "ISM AMR OOK/FSK", bandLabel: "910–920 MHz", pattern: "aprs" },
    "sdr-sonde": { centerMHz: 403.0, spanMHz: 2.0, mode: "Radiosonde GFSK", bandLabel: "400–406 MHz", pattern: "carriers", carriers: [-0.22, 0.0, 0.35] },
    "cf-sonde": { centerMHz: 403.0, spanMHz: 2.0, mode: "Radiosonde GFSK", bandLabel: "400–406 MHz", pattern: "carriers", carriers: [-0.22, 0.0, 0.35] },
    "sdr-lte": { centerMHz: 739.0, spanMHz: 10.0, mode: "LTE WEA / ETWS", bandLabel: "700 MHz LTE", pattern: "fmhd" },
    "sdr-range": { centerMHz: 433.92, spanMHz: 2.0, mode: "Live Signal Monitor", bandLabel: "70cm / ISM", pattern: "sweep", carriers: [-0.3, 0.0, 0.4] },
    "sdr-hfspots": { centerMHz: 14.074, spanMHz: 0.05, mode: "HF FT8 / WSPR / CW", bandLabel: "20m HF Band", pattern: "ft8" },
    "sdr-repeaters": { centerMHz: 146.94, spanMHz: 1.0, mode: "VHF/UHF Repeater FM", bandLabel: "2m / 70cm Amateur", pattern: "carriers", carriers: [-0.4, 0.0, 0.4] },
    "sdr-rfcov": { centerMHz: 906.875, spanMHz: 1.0, mode: "RF Fresnel LOS", bandLabel: "VHF/UHF/915 MHz", pattern: "lora" },
    "x-cp-global-elf-vlf-transmitters": { centerMHz: 0.024, spanMHz: 0.01, mode: "VLF MSK Beacon", bandLabel: "3–30 kHz VLF", pattern: "carriers", carriers: [-0.25, 0.0, 0.28] },
    "x-cp-global-haarp-ionospheric-heaters": { centerMHz: 4.5, spanMHz: 0.5, mode: "HF Ionospheric Heater", bandLabel: "2.8–10 MHz HF", pattern: "sweep", carriers: [0.0] },
    "x-cp-haarp-gakona": { centerMHz: 3.3, spanMHz: 0.5, mode: "HAARP HF Array", bandLabel: "HF Research", pattern: "sweep", carriers: [0.0] },
    "x-cp-global-radio-telescopes": { centerMHz: 1420.405, spanMHz: 4.0, mode: "HI 21cm Continuum", bandLabel: "L-Band Astronomy", pattern: "continuum" },
    "x-cp-expanded-very-large-array": { centerMHz: 1420.405, spanMHz: 4.0, mode: "VLA Interferometer", bandLabel: "1–50 GHz", pattern: "continuum" },
    "tool-tuner": { centerMHz: 100.1, spanMHz: 2.4, mode: "HackRF / RTL-SDR Tuner", bandLabel: "1 MHz – 6 GHz", pattern: "fmhd" },
    "tool-freqs": { centerMHz: 155.475, spanMHz: 2.0, mode: "ZIP Frequency Scanner", bandLabel: "VHF/UHF Local", pattern: "carriers", carriers: [-0.4, -0.1, 0.0, 0.25, 0.5] },
    "tool-devices": { centerMHz: 433.92, spanMHz: 4.0, mode: "HackRF / PortaPack IQ", bandLabel: "Wideband SDR", pattern: "sweep", carriers: [-0.35, 0.0, 0.35] },
    "tool-scanbank": { centerMHz: 162.55, spanMHz: 1.0, mode: "Scan Bank Channel", bandLabel: "VHF / UHF / 800", pattern: "carriers", carriers: [-0.3, 0.0, 0.25] },
    "tool-trunked": { centerMHz: 852.3875, spanMHz: 2.4, mode: "P25 / DMR Control Ch", bandLabel: "700/800 MHz Trunked", pattern: "carriers", carriers: [-0.5, -0.2, 0.0, 0.3, 0.55] },
    "tool-tvsats": { centerMHz: 551.0, spanMHz: 6.0, mode: "ATSC / DVB-T / Sat", bandLabel: "UHF TV Channel 27", pattern: "fmhd" },
    "tool-spectrum": { centerMHz: 915.0, spanMHz: 20.0, mode: "Wideband Sweep", bandLabel: "HackRF 20 MHz Span", pattern: "sweep", carriers: [-0.6, -0.2, 0.15, 0.5] },
    "tool-voice": { centerMHz: 162.55, spanMHz: 0.5, mode: "NOAA Weather / NFM", bandLabel: "162.4–162.55 MHz", pattern: "carriers", carriers: [-0.25, 0.0, 0.25] },
    "tool-pagers": { centerMHz: 152.84, spanMHz: 0.3, mode: "POCSAG / FLEX FSK", bandLabel: "VHF Paging", pattern: "aprs" },
    "tool-ble": { centerMHz: 2440.0, spanMHz: 10.0, mode: "BLE GFSK Advertising", bandLabel: "2.4 GHz ISM", pattern: "sweep", carriers: [-0.45, 0.0, 0.45] },
    "tool-trains": { centerMHz: 160.92, spanMHz: 1.0, mode: "AAR Rail NFM / LTE", bandLabel: "160–161 MHz Rail", pattern: "carriers", carriers: [-0.3, 0.0, 0.35] },
    "tool-fpv": { centerMHz: 5805.0, spanMHz: 16.0, mode: "Analog FPV FM Video", bandLabel: "5.8 GHz Raceband", pattern: "fmhd" },
    "tool-tx": { centerMHz: 146.52, spanMHz: 0.5, mode: "CW / SSTV / Test Tone", bandLabel: "Authorized Ham TX", pattern: "ft8" },
    "tool-capture": { centerMHz: 144.39, spanMHz: 1.0, mode: "IQ & Audio Recorder", bandLabel: "Signal Capture", pattern: "aprs" },
    "tool-log": { centerMHz: 14.074, spanMHz: 0.1, mode: "Decoded Signal Log", bandLabel: "Multi-Band RX", pattern: "ft8" }
  };

  var LOCS = {
    "x-cp-haarp-gakona": [62.392, -145.151, "Gakona, Alaska", 7],
    "x-cp-expanded-very-large-array": [34.079, -107.618, "Socorro, New Mexico (VLA)", 7],
    "x-cp-giant-metrewave-radio-telescope": [19.093, 74.051, "Pune, India (GMRT)", 7],
    "x-cp-low-frequency-array-lofar": [52.915, 6.870, "Exloo, Netherlands (LOFAR)", 6],
    "x-cp-very-long-baseline-array": [34.301, -108.119, "Pie Town / VLBA Network", 4],
    "x-cp-global-radio-telescopes": [38.433, -79.840, "Green Bank & Global Observatories", 3],
    "core-mesh": [39.8, -98.5, "Global Meshtastic & LoRa Network", 3],
    "mqtt": [39.8, -98.5, "Public MQTT Mesh Feed", 3],
    "sdr-repeaters": [35.84, -90.70, "Regional VHF/UHF Amateur Repeaters", 6],
    "sdr-rfcov": [35.84, -90.70, "Terrain & Fresnel Line-of-Sight Coverage", 7],
    "core-celltowers": [38.9, -96.5, "United States Antenna Structures", 4],
    "x-faa-navaids": [39.5, -98.0, "US VOR / NDB / DME Navigation Aids", 4]
  };

  window.SitePresentation.init({
    siteTitle: "SDR Mesh",
    getData: function () {
      var cat = window.SdrCatalog;
      if (!cat) return { categories: [], items: [] };
      var categories = cat.groups.map(function (g) {
        return { id: g[0], title: g[1], color: "#8ee0b5" };
      });
      var items = [];
      cat.layers.forEach(function (l) {
        var loc = LOCS[l.id] || [38.5, -96.5, "Global / Receiver Coverage", 4];
        items.push({
          id: l.id,
          title: l.title,
          desc: l.desc,
          category: l.group,
          categoryLabel: (cat.groups.find(function (g) { return g[0] === l.group; }) || ["", l.group])[1],
          color: l.color || "#38bdf8",
          image: (typeof window.GS_REWRITE_ASSET_URL === "function" ? window.GS_REWRITE_ASSET_URL(imgBase + l.img + ".webp?v=" + encodeURIComponent(V)) : imgBase + l.img + ".webp?v=" + encodeURIComponent(V)),
          lat: loc[0],
          lon: loc[1],
          location: loc[2],
          zoom: loc[3],
          signal: SIGNALS[l.id] || { centerMHz: 146.52, spanMHz: 2.0, mode: "RF / SDR", bandLabel: "VHF/UHF", pattern: "carriers", carriers: [-0.3, 0.0, 0.3] },
          extraHtml: window.SdrSignalHistory ? window.SdrSignalHistory.renderPresentationHtml(l.id) : "",
          globeUrl: "/app/globe/?splash=0&welcome=0&on=" + encodeURIComponent(l.id)
        });
      });
      cat.tools.forEach(function (t) {
        var tid = "tool-" + t.id;
        items.push({
          id: tid,
          title: t.title,
          desc: t.desc,
          category: "tools",
          categoryLabel: "SDR, HackRF and mesh tools",
          badge: "Interactive Tool",
          color: "#8ee0b5",
          image: (typeof window.GS_REWRITE_ASSET_URL === "function" ? window.GS_REWRITE_ASSET_URL(imgBase + t.img + ".webp?v=" + encodeURIComponent(V)) : imgBase + t.img + ".webp?v=" + encodeURIComponent(V)),
          lat: 38.5,
          lon: -96.5,
          location: "Receiver Workbench",
          zoom: 4,
          signal: SIGNALS[tid] || { centerMHz: 146.52, spanMHz: 2.0, mode: "SDR Tool", bandLabel: "Wideband", pattern: "sweep", carriers: [-0.3, 0.0, 0.3] },
          extraHtml: window.SdrSignalHistory ? window.SdrSignalHistory.renderPresentationHtml(tid) : "",
          globeUrl: "/app/globe/?splash=0&welcome=0&tool=" + encodeURIComponent(t.tab || t.id)
        });
      });
      return { categories: categories, items: items };
    },
    getVisualModes: function (item) {
      var geoFirst = GEO_FIRST.has(item.id);
      var hasTerrain = TERRAIN_CAPABLE.has(item.id);
      if (geoFirst) {
        var modes = [{ id: "map", label: "2D Map" }];
        if (hasTerrain) modes.push({ id: "terrain", label: "Terrain / LOS" });
        modes.push({ id: "waterfall", label: "Waterfall / Signal" });
        return modes;
      }
      var sigModes = [
        { id: "waterfall", label: "Waterfall / Signal" },
        { id: "map", label: "2D Map" }
      ];
      if (hasTerrain) sigModes.push({ id: "terrain", label: "Terrain / LOS" });
      return sigModes;
    }
  });
})();
