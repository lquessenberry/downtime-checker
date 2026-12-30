/* SDR Workbench · Scanner & RF Upgrades (GS-246)
 * Modular additions for globalstatus.app & sdr-mesh.app:
 *  1. NOAA Weather Radio (7 channels) + SAME (AFSK 520.83 bps ZCZC) alert decoder
 *  2. Local TV Tower Aiming Helper (ZIP/GPS -> distance, bearing, Tune & Scan Local First)
 *  3. Auto Call Recorder (in-memory WAV clips, ring-buffered, Play & Download)
 *  4. CTCSS / DCS Tone Squelch UI & Goertzel detector helpers
 *  5. FM RDS / RadioText display bar (PI, PS, PTY, RT)
 *  6. Analog Video / FPV Viewer (1.2 / 2.4 / 5.8 GHz, H/V-sync line-lock, Pop-Out)
 *  7. Foxhunt / Antenna Aiming S-Meter (large S-unit, RSSI graph, Peak Hold, Aim Beep)
 */
(function (root) {
  "use strict";

  const host = () => (typeof window !== "undefined" ? window.GsaSdrExtrasHost : null);
  const mayhem = () => (typeof window !== "undefined" ? window.GsaSdrMayhem : null);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // =========================================================================
  // 1. CONSTANTS: CTCSS / DCS, NOAA WX, SAME CODES, RBDS PTY, FPV BANDS
  // =========================================================================
  const CTCSS_TONES = [
    67.0, 69.3, 71.9, 74.4, 77.0, 79.7, 82.5, 85.4, 88.5, 91.5,
    94.8, 97.4, 100.0, 103.5, 107.2, 110.9, 114.8, 118.8, 123.0, 127.3,
    131.8, 136.5, 141.3, 146.2, 151.4, 156.7, 162.2, 167.9, 173.8, 179.9,
    186.2, 192.8, 203.5, 210.7, 218.1, 225.7, 233.6, 241.8, 250.3,
  ];
  const DCS_CODES = [
    "D023", "D025", "D026", "D031", "D032", "D043", "D047", "D051",
    "D054", "D065", "D071", "D072", "D073", "D074", "D114", "D115",
    "D116", "D125", "D131", "D132", "D134", "D143", "D152", "D155",
    "D156", "D162", "D165", "D172", "D174", "D205", "D223", "D226",
    "D243", "D244", "D245", "D251", "D261", "D263", "D265", "D271",
    "D306", "D311", "D315", "D331", "D343", "D346", "D351", "D364",
    "D365", "D371", "D411", "D412", "D413", "D423", "D431", "D432",
    "D445", "D464", "D465", "D466", "D503", "D506", "D516", "D532",
    "D546", "D565", "D606", "D612", "D624", "D627", "D631", "D632",
    "D654", "D662", "D664", "D703", "D712", "D723", "D731", "D732",
    "D734", "D743", "D754",
  ];

  const NOAA_WX_CHANNELS = [
    { ch: "WX1", mhz: 162.550, hz: 162550000 },
    { ch: "WX2", mhz: 162.400, hz: 162400000 },
    { ch: "WX3", mhz: 162.475, hz: 162475000 },
    { ch: "WX4", mhz: 162.425, hz: 162425000 },
    { ch: "WX5", mhz: 162.450, hz: 162450000 },
    { ch: "WX6", mhz: 162.500, hz: 162500000 },
    { ch: "WX7", mhz: 162.525, hz: 162525000 },
  ];

  const SAME_EVENTS = {
    TOR: "Tornado Warning", TOA: "Tornado Watch",
    SVR: "Severe Thunderstorm Warning", SVA: "Severe Thunderstorm Watch",
    FFW: "Flash Flood Warning", FFA: "Flash Flood Watch", FFS: "Flash Flood Statement",
    FLW: "Flood Warning", FLA: "Flood Watch", FLS: "Flood Statement",
    WSW: "Winter Storm Warning", WSA: "Winter Storm Watch",
    BZW: "Blizzard Warning", HUW: "Hurricane Warning", HUA: "Hurricane Watch",
    TRW: "Tropical Storm Warning", TRA: "Tropical Storm Watch",
    EWW: "Extreme Wind Warning", SMW: "Special Marine Warning",
    SPS: "Special Weather Statement", SVS: "Severe Weather Statement",
    DSW: "Dust Storm Warning", FRW: "Fire Warning",
    EAN: "Emergency Action Notification", CEM: "Civil Emergency Message",
    CAE: "Child Abduction Emergency (AMBER)", CDW: "Civil Danger Warning",
    LEW: "Law Enforcement Warning", SPW: "Shelter in Place Warning",
    RWT: "Required Weekly Test", RMT: "Required Monthly Test",
    DMO: "Practice / Demo Warning", NPT: "National Periodic Test",
  };
  const SAME_ORGS = { WXR: "National Weather Service", CIV: "Civil Authorities", PEP: "Primary Entry Point", EAS: "Broadcast Station" };

  const RBDS_PTY = [
    "", "News", "Information", "Sports", "Talk", "Rock", "Classic Rock", "Adult Hits",
    "Soft Rock", "Top 40", "Country", "Oldies", "Soft", "Nostalgia", "Jazz", "Classical",
    "R&B", "Soft R&B", "Language", "Religious Music", "Religious Talk", "Personality",
    "Public", "College", "Spanish Talk", "Spanish Music", "Hip Hop", "", "", "Weather",
    "Emergency Test", "Emergency",
  ];

  const FPV_BANDS = {
    R: { name: "5.8 GHz Raceband (R1–R8)", chs: [["R1", 5658], ["R2", 5695], ["R3", 5732], ["R4", 5769], ["R5", 5806], ["R6", 5843], ["R7", 5880], ["R8", 5917]] },
    A: { name: "5.8 GHz Band A (Boscam)", chs: [["A1", 5865], ["A2", 5845], ["A3", 5825], ["A4", 5805], ["A5", 5785], ["A6", 5765], ["A7", 5745], ["A8", 5725]] },
    B: { name: "5.8 GHz Band B", chs: [["B1", 5733], ["B2", 5752], ["B3", 5771], ["B4", 5790], ["B5", 5809], ["B6", 5828], ["B7", 5847], ["B8", 5866]] },
    E: { name: "5.8 GHz Band E", chs: [["E1", 5705], ["E2", 5685], ["E3", 5665], ["E4", 5645], ["E5", 5885], ["E6", 5905], ["E7", 5925], ["E8", 5945]] },
    F: { name: "5.8 GHz Band F (FatShark/IRC)", chs: [["F1", 5740], ["F2", 5760], ["F3", 5780], ["F4", 5800], ["F5", 5820], ["F6", 5840], ["F7", 5860], ["F8", 5880]] },
    G24: { name: "2.4 GHz Analog Video", chs: [["2.4-1", 2410], ["2.4-2", 2430], ["2.4-3", 2450], ["2.4-4", 2470], ["2.4-5", 2490], ["2.4-6", 2370], ["2.4-7", 2390], ["2.4-8", 2510]] },
    G12: { name: "1.2 / 1.3 GHz Analog Video", chs: [["1.2-1", 1080], ["1.2-2", 1120], ["1.2-3", 1160], ["1.2-4", 1200], ["1.2-5", 1240], ["1.2-6", 1258], ["1.2-7", 1280], ["1.2-8", 1320], ["1.2-9", 1360]] },
  };

  // =========================================================================
  // 2. PURE TESTABLE DSP & PARSER HELPERS
  // =========================================================================

  /** Parse a NOAA SAME header string (ZCZC-ORG-EEE-PSSCCC+TTTT-JJJHHMM-LLLLLLLL-) */
  function parseSameHeader(raw) {
    const text = String(raw || "").trim();
    const m = /ZCZC-([A-Z]{3})-([A-Z0-9]{3})-([0-9\-]+)\+(\d{4})-(\d{7})-([A-Za-z0-9\/\s]{1,12})-?/.exec(text);
    if (!m) return null;
    const org = m[1];
    const event = m[2];
    const fips = m[3].split("-").filter((x) => /^\d{6}$/.test(x));
    const durRaw = m[4];
    const durH = parseInt(durRaw.slice(0, 2), 10) || 0;
    const durM = parseInt(durRaw.slice(2, 4), 10) || 0;
    const issued = m[5];
    const julianDay = parseInt(issued.slice(0, 3), 10) || 0;
    const hh = parseInt(issued.slice(3, 5), 10) || 0;
    const mm = parseInt(issued.slice(5, 7), 10) || 0;
    const sender = m[6].trim();
    const durMin = durH * 60 + durM;
    return {
      raw: m[0],
      org,
      orgName: SAME_ORGS[org] || org,
      event,
      eventName: SAME_EVENTS[event] || event,
      fips,
      durationMin: durMin,
      durationText: (durH ? durH + "h " : "") + (durM || !durH ? durM + "m" : "").trim(),
      issued,
      julianDay,
      issuedUtc: String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0") + "Z",
      sender,
      severe: /^(TOR|SVR|FFW|EWW|HUW|BZW|EAN|CEM|CAE|CDW|SPW)$/.test(event),
    };
  }

  /** Encode Float32Array mono PCM [-1..1] to standard 16-bit PCM WAV ArrayBuffer */
  function encodeWav(samples, sampleRate) {
    const sr = Math.max(8000, Math.round(Number(sampleRate) || 48000));
    const len = samples ? samples.length : 0;
    const dataBytes = len * 2;
    const buf = new ArrayBuffer(44 + dataBytes);
    const dv = new DataView(buf);
    const str = (off, s) => { for (let i = 0; i < s.length; i += 1) dv.setUint8(off + i, s.charCodeAt(i)); };
    str(0, "RIFF");
    dv.setUint32(4, 36 + dataBytes, true);
    str(8, "WAVE");
    str(12, "fmt ");
    dv.setUint32(16, 16, true);       // PCM fmt chunk size
    dv.setUint16(20, 1, true);        // PCM format = 1
    dv.setUint16(22, 1, true);        // mono
    dv.setUint32(24, sr, true);       // sample rate
    dv.setUint32(28, sr * 2, true);   // byte rate
    dv.setUint16(32, 2, true);        // block align
    dv.setUint16(34, 16, true);       // bits per sample
    str(36, "data");
    dv.setUint32(40, dataBytes, true);
    for (let i = 0; i < len; i += 1) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      dv.setInt16(44 + i * 2, s < 0 ? Math.round(s * 32768) : Math.round(s * 32767), true);
    }
    return buf;
  }

  /** Goertzel single-frequency power detector (normalized by N^2) */
  function goertzelPower(samples, sampleRate, targetHz) {
    const n = samples.length;
    if (!n || !sampleRate || !targetHz) return 0;
    const k = (n * targetHz) / sampleRate;
    const w = (2 * Math.PI * k) / n;
    const coeff = 2 * Math.cos(w);
    let q0 = 0, q1 = 0, q2 = 0;
    for (let i = 0; i < n; i += 1) {
      q0 = coeff * q1 - q2 + samples[i];
      q2 = q1;
      q1 = q0;
    }
    const power = q1 * q1 + q2 * q2 - q1 * q2 * coeff;
    return power / (n * n);
  }

  /** Detect strongest standard CTCSS tone in audio samples; returns { tone, snr } or null */
  function detectCtcss(samples, sampleRate) {
    if (!samples || samples.length < 256 || !sampleRate) return null;
    let bestTone = 0, bestP = 0, sumP = 0;
    for (let i = 0; i < CTCSS_TONES.length; i += 1) {
      const t = CTCSS_TONES[i];
      const p = goertzelPower(samples, sampleRate, t);
      sumP += p;
      if (p > bestP) { bestP = p; bestTone = t; }
    }
    const avgOther = (sumP - bestP) / Math.max(1, CTCSS_TONES.length - 1);
    const snr = avgOther > 1e-12 ? bestP / avgOther : 0;
    if (bestP > 1e-5 && snr >= 5.5) return { tone: bestTone, snr: +snr.toFixed(1) };
    return null;
  }

  /** Haversine distance (miles) and initial compass bearing (0-359 deg + cardinal) */
  const CARDINALS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  function distanceAndBearing(lat1, lon1, lat2, lon2) {
    const toRad = (d) => (d * Math.PI) / 180;
    const R = 3958.7613; // Earth radius in miles
    const p1 = toRad(lat1), p2 = toRad(lat2);
    const dp = toRad(lat2 - lat1), dl = toRad(lon2 - lon1);
    const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
    const distMi = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    const bearingDeg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    const cardinal = CARDINALS[Math.round(bearingDeg / 22.5) % 16];
    return { miles: +distMi.toFixed(1), bearing: Math.round(bearingDeg), cardinal };
  }

  // =========================================================================
  // 3. COMPACT US FCC DTV TRANSMITTER DATASET (OFFLINE/CORS-FREE)
  // Format: [call, rfCh, virtCh, net, city, state, lat, lon]
  // =========================================================================
  const US_DTV_TOWERS = [
    // Northeast Arkansas & Mid-South (includes Will's local KAIT Ch 27 near Egypt, AR!)
    ["KAIT", 27, "8.1", "ABC / NBC / CW+ / 365BLK", "Jonesboro / Egypt", "AR", 35.8894, -90.9356],
    ["KTEJ", 20, "19.1", "PBS (Arkansas PBS)", "Jonesboro", "AR", 35.8917, -90.4700],
    ["KJNB-LD", 27, "39.1", "FOX / CBS / MeTV", "Jonesboro", "AR", 35.8423, -90.7043],
    ["WMC-TV", 5, "5.1", "NBC", "Memphis", "TN", 35.1681, -89.8839],
    ["WREG-TV", 28, "3.1", "CBS", "Memphis", "TN", 35.1828, -89.8475],
    ["WHBQ-TV", 13, "13.1", "FOX", "Memphis", "TN", 35.1722, -89.8808],
    ["WATN-TV", 25, "24.1", "ABC", "Memphis", "TN", 35.2036, -89.8211],
    ["WKNO", 29, "10.1", "PBS", "Memphis", "TN", 35.1544, -89.8764],
    ["WLMT", 31, "30.1", "CW", "Memphis", "TN", 35.2036, -89.8211],
    ["WPXX-TV", 33, "50.1", "ION", "Memphis", "TN", 35.2036, -89.8211],
    // Central & NW Arkansas
    ["KARK-TV", 32, "4.1", "NBC", "Little Rock", "AR", 34.4728, -92.2261],
    ["KATV", 22, "7.1", "ABC", "Little Rock", "AR", 34.4728, -92.2261],
    ["KTHV", 12, "11.1", "CBS", "Little Rock", "AR", 34.7897, -92.4900],
    ["KLRT-TV", 30, "16.1", "FOX", "Little Rock", "AR", 34.4728, -92.2261],
    ["KETS", 7, "2.1", "PBS", "Little Rock", "AR", 34.4728, -92.2261],
    ["KASN", 34, "38.1", "CW", "Little Rock", "AR", 34.4728, -92.2261],
    ["KHBS", 21, "40.1", "ABC / CW", "Fort Smith", "AR", 35.0706, -94.3653],
    ["KNWA-TV", 33, "51.1", "NBC / FOX", "Fayetteville", "AR", 36.2044, -94.0994],
    ["KFSM-TV", 18, "5.1", "CBS", "Fort Smith", "AR", 35.5128, -94.3653],
    // Missouri & Southern IL
    ["KFVS-TV", 11, "12.1", "CBS / CW", "Cape Girardeau", "MO", 37.4294, -89.5039],
    ["KBSI", 36, "23.1", "FOX", "Cape Girardeau", "MO", 37.4294, -89.5039],
    ["WPSD-TV", 19, "6.1", "NBC", "Paducah", "KY", 37.1825, -88.9767],
    ["WSIL-TV", 34, "3.1", "ABC", "Harrisburg", "IL", 37.6136, -88.9403],
    ["KTVI", 33, "2.1", "FOX", "St. Louis", "MO", 38.5792, -90.3303],
    ["KMOV", 24, "4.1", "CBS", "St. Louis", "MO", 38.5322, -90.2967],
    ["KSDK", 35, "5.1", "NBC", "St. Louis", "MO", 38.5792, -90.3303],
    ["KETC", 23, "9.1", "PBS", "St. Louis", "MO", 38.4819, -90.3358],
    ["KDNL-TV", 31, "30.1", "ABC", "St. Louis", "MO", 38.5792, -90.3303],
    ["KYTV", 19, "3.1", "NBC", "Springfield", "MO", 37.1739, -92.9808],
    ["KOLR", 10, "10.1", "CBS", "Springfield", "MO", 37.2167, -92.9800],
    ["KSPR-LD", 15, "33.1", "ABC", "Springfield", "MO", 37.1739, -92.9808],
    ["WDAF-TV", 34, "4.1", "FOX", "Kansas City", "MO", 39.0725, -94.5964],
    ["KCTV", 24, "5.1", "CBS", "Kansas City", "MO", 39.0486, -94.5819],
    ["KMBC-TV", 29, "9.1", "ABC", "Kansas City", "MO", 39.0836, -94.4800],
    ["KSHB-TV", 36, "41.1", "NBC", "Kansas City", "MO", 39.0725, -94.5964],
    // Tennessee & Kentucky
    ["WKRN-TV", 27, "2.1", "ABC", "Nashville", "TN", 36.2650, -86.7947],
    ["WSMV-TV", 10, "4.1", "NBC", "Nashville", "TN", 36.1394, -86.8764],
    ["WTVF", 36, "5.1", "CBS", "Nashville", "TN", 36.2692, -86.7647],
    ["WZTV", 20, "17.1", "FOX", "Nashville", "TN", 36.1536, -86.8639],
    ["WNPT", 7, "8.1", "PBS", "Nashville", "TN", 36.0467, -86.8286],
    ["WATE-TV", 26, "6.1", "ABC", "Knoxville", "TN", 36.0053, -83.9403],
    ["WBIR-TV", 10, "10.1", "NBC", "Knoxville", "TN", 36.0053, -83.9403],
    ["WVLT-TV", 34, "8.1", "CBS", "Knoxville", "TN", 36.0053, -83.9403],
    ["WAVE", 36, "3.1", "NBC", "Louisville", "KY", 38.3683, -85.8478],
    ["WHAS-TV", 11, "11.1", "ABC", "Louisville", "KY", 38.3564, -85.8489],
    ["WLKY", 14, "32.1", "CBS", "Louisville", "KY", 38.3683, -85.8478],
    // Texas & Oklahoma
    ["KDFW", 35, "4.1", "FOX", "Dallas-Fort Worth", "TX", 32.5850, -96.9728],
    ["KXAS-TV", 24, "5.1", "NBC", "Dallas-Fort Worth", "TX", 32.5850, -96.9728],
    ["WFAA", 8, "8.1", "ABC", "Dallas-Fort Worth", "TX", 32.5850, -96.9728],
    ["KTVT", 19, "11.1", "CBS", "Dallas-Fort Worth", "TX", 32.5850, -96.9728],
    ["KERA-TV", 14, "13.1", "PBS", "Dallas-Fort Worth", "TX", 32.5850, -96.9728],
    ["KPRC-TV", 35, "2.1", "NBC", "Houston", "TX", 29.5744, -95.4986],
    ["KHOU", 11, "11.1", "CBS", "Houston", "TX", 29.5744, -95.4986],
    ["KTRK-TV", 13, "13.1", "ABC", "Houston", "TX", 29.5744, -95.4986],
    ["KRIV", 26, "26.1", "FOX", "Houston", "TX", 29.5744, -95.4986],
    ["KTBC", 7, "7.1", "FOX", "Austin", "TX", 30.3264, -97.7989],
    ["KVUE", 33, "24.1", "ABC", "Austin", "TX", 30.3228, -97.8006],
    ["KXAN-TV", 21, "36.1", "NBC", "Austin", "TX", 30.3228, -97.8006],
    ["KEYE-TV", 34, "42.1", "CBS", "Austin", "TX", 30.3228, -97.8006],
    ["WOAI-TV", 28, "4.1", "NBC", "San Antonio", "TX", 29.2719, -98.2597],
    ["KENS", 29, "5.1", "CBS", "San Antonio", "TX", 29.2719, -98.2597],
    ["KSAT-TV", 12, "12.1", "ABC", "San Antonio", "TX", 29.2719, -98.2597],
    ["KFOR-TV", 27, "4.1", "NBC", "Oklahoma City", "OK", 35.5886, -97.4892],
    ["KOCO-TV", 7, "5.1", "ABC", "Oklahoma City", "OK", 35.5886, -97.4892],
    ["KWTV", 25, "9.1", "CBS", "Oklahoma City", "OK", 35.5886, -97.4892],
    ["KOKH-TV", 24, "25.1", "FOX", "Oklahoma City", "OK", 35.5886, -97.4892],
    ["KJRH-TV", 8, "2.1", "NBC", "Tulsa", "OK", 36.0264, -95.6578],
    ["KOTV", 26, "6.1", "CBS", "Tulsa", "OK", 36.0264, -95.6578],
    ["KTUL", 14, "8.1", "ABC", "Tulsa", "OK", 35.9686, -95.6189],
    // Louisiana, Mississippi, Alabama, Georgia, Florida
    ["WWL-TV", 27, "4.1", "CBS", "New Orleans", "LA", 29.9531, -89.9569],
    ["WDSU", 19, "6.1", "NBC", "New Orleans", "LA", 29.9531, -89.9569],
    ["WVUE-DT", 29, "8.1", "FOX", "New Orleans", "LA", 29.9531, -89.9569],
    ["WGNO", 26, "26.1", "ABC", "New Orleans", "LA", 29.9531, -89.9569],
    ["WLBT", 30, "3.1", "NBC", "Jackson", "MS", 32.2139, -90.4050],
    ["WJTV", 12, "12.1", "CBS", "Jackson", "MS", 32.2400, -90.4067],
    ["WBRC", 29, "6.1", "FOX", "Birmingham", "AL", 33.4864, -86.8069],
    ["WVTM-TV", 7, "13.1", "NBC", "Birmingham", "AL", 33.4864, -86.8069],
    ["WIAT", 30, "42.1", "CBS", "Birmingham", "AL", 33.4864, -86.8069],
    ["WSB-TV", 32, "2.1", "ABC", "Atlanta", "GA", 33.7994, -84.3358],
    ["WAGA-TV", 27, "5.1", "FOX", "Atlanta", "GA", 33.7994, -84.3358],
    ["WXIA-TV", 10, "11.1", "NBC", "Atlanta", "GA", 33.7567, -84.3350],
    ["WANF", 19, "46.1", "CBS", "Atlanta", "GA", 33.8164, -84.2539],
    ["WFOR-TV", 22, "4.1", "CBS", "Miami", "FL", 25.9647, -80.2072],
    ["WTVJ", 31, "6.1", "NBC", "Miami", "FL", 25.9647, -80.2072],
    ["WSVN", 9, "7.1", "FOX", "Miami", "FL", 25.9647, -80.2072],
    ["WPLG", 10, "10.1", "ABC", "Miami", "FL", 25.9647, -80.2072],
    ["WESH", 11, "2.1", "NBC", "Orlando", "FL", 28.5831, -81.0631],
    ["WKMG-TV", 26, "6.1", "CBS", "Orlando", "FL", 28.5831, -81.0631],
    ["WFTV", 35, "9.1", "ABC", "Orlando", "FL", 28.5831, -81.0631],
    ["WFLA-TV", 9, "8.1", "NBC", "Tampa", "FL", 27.8489, -82.2614],
    ["WTSP", 10, "10.1", "CBS", "Tampa", "FL", 28.1844, -82.4694],
    ["WTVT", 12, "13.1", "FOX", "Tampa", "FL", 27.8489, -82.2614],
    ["WFTS-TV", 17, "28.1", "ABC", "Tampa", "FL", 27.8489, -82.2614],
    // Midwest (IL, IN, OH, MI, WI, MN, IA, NE)
    ["WBBM-TV", 12, "2.1", "CBS", "Chicago", "IL", 41.8789, -87.6358],
    ["WMAQ-TV", 33, "5.1", "NBC", "Chicago", "IL", 41.8789, -87.6358],
    ["WLS-TV", 22, "7.1", "ABC", "Chicago", "IL", 41.8789, -87.6358],
    ["WGN-TV", 19, "9.1", "CW", "Chicago", "IL", 41.8988, -87.6229],
    ["WTTW", 25, "11.1", "PBS", "Chicago", "IL", 41.8789, -87.6358],
    ["WFLD", 24, "32.1", "FOX", "Chicago", "IL", 41.8789, -87.6358],
    ["WTTV", 27, "4.1", "CBS", "Indianapolis", "IN", 39.4067, -86.1489],
    ["WRTV", 25, "6.1", "ABC", "Indianapolis", "IN", 39.8969, -86.2014],
    ["WTHR", 13, "13.1", "NBC", "Indianapolis", "IN", 39.8969, -86.2014],
    ["WXIN", 22, "59.1", "FOX", "Indianapolis", "IN", 39.8969, -86.2014],
    ["WKYC", 17, "3.1", "NBC", "Cleveland", "OH", 41.3858, -81.6889],
    ["WEWS-TV", 15, "5.1", "ABC", "Cleveland", "OH", 41.3858, -81.6889],
    ["WJW", 8, "8.1", "FOX", "Cleveland", "OH", 41.3858, -81.6889],
    ["WOIO", 10, "19.1", "CBS", "Cleveland", "OH", 41.3858, -81.6889],
    ["WCMH-TV", 14, "4.1", "NBC", "Columbus", "OH", 39.9614, -83.0211],
    ["WSYX", 28, "6.1", "ABC", "Columbus", "OH", 39.9369, -83.0156],
    ["WBNS-TV", 21, "10.1", "CBS", "Columbus", "OH", 39.9708, -83.0197],
    ["WLWT", 20, "5.1", "NBC", "Cincinnati", "OH", 39.1244, -84.5042],
    ["WCPO-TV", 26, "9.1", "ABC", "Cincinnati", "OH", 39.1244, -84.5042],
    ["WKRC-TV", 12, "12.1", "CBS", "Cincinnati", "OH", 39.1244, -84.5042],
    ["WJBK", 7, "2.1", "FOX", "Detroit", "MI", 42.4594, -83.2494],
    ["WDIV-TV", 32, "4.1", "NBC", "Detroit", "MI", 42.4817, -83.2089],
    ["WXYZ-TV", 25, "7.1", "ABC", "Detroit", "MI", 42.4594, -83.2494],
    ["WWJ-TV", 21, "62.1", "CBS", "Detroit", "MI", 42.4817, -83.2089],
    ["WCCO-TV", 32, "4.1", "CBS", "Minneapolis", "MN", 45.0608, -93.1322],
    ["KSTP-TV", 35, "5.1", "ABC", "Minneapolis", "MN", 45.0608, -93.1322],
    ["KMSP-TV", 9, "9.1", "FOX", "Minneapolis", "MN", 45.0608, -93.1322],
    ["KARE", 31, "11.1", "NBC", "Minneapolis", "MN", 45.0608, -93.1322],
    // Northeast & Mid-Atlantic
    ["WCBS-TV", 36, "2.1", "CBS", "New York", "NY", 40.7128, -74.0134],
    ["WNBC", 35, "4.1", "NBC", "New York", "NY", 40.7128, -74.0134],
    ["WNYW", 27, "5.1", "FOX", "New York", "NY", 40.7484, -73.9857],
    ["WABC-TV", 7, "7.1", "ABC", "New York", "NY", 40.7128, -74.0134],
    ["WNET", 12, "13.1", "PBS", "New York", "NY", 40.7128, -74.0134],
    ["WGBH-TV", 5, "2.1", "PBS", "Boston", "MA", 42.3094, -71.2244],
    ["WBZ-TV", 20, "4.1", "CBS", "Boston", "MA", 42.3094, -71.2244],
    ["WCVB-TV", 33, "5.1", "ABC", "Boston", "MA", 42.3094, -71.2244],
    ["WHDH", 35, "7.1", "IND", "Boston", "MA", 42.3094, -71.2244],
    ["KYW-TV", 30, "3.1", "CBS", "Philadelphia", "PA", 40.0419, -75.2397],
    ["WPVI-TV", 6, "6.1", "ABC", "Philadelphia", "PA", 40.0419, -75.2397],
    ["WCAU", 28, "10.1", "NBC", "Philadelphia", "PA", 40.0419, -75.2397],
    ["WTXF-TV", 31, "29.1", "FOX", "Philadelphia", "PA", 40.0419, -75.2397],
    ["WRC-TV", 34, "4.1", "NBC", "Washington", "DC", 38.9383, -77.0819],
    ["WTTG", 36, "5.1", "FOX", "Washington", "DC", 38.9531, -77.0819],
    ["WJLA-TV", 7, "7.1", "ABC", "Washington", "DC", 38.9503, -77.0772],
    ["WUSA", 9, "9.1", "CBS", "Washington", "DC", 38.9503, -77.0772],
    ["WBTV", 23, "3.1", "CBS", "Charlotte", "NC", 35.3642, -81.1506],
    ["WSOC-TV", 19, "9.1", "ABC", "Charlotte", "NC", 35.2508, -80.7244],
    ["WCNC-TV", 24, "36.1", "NBC", "Charlotte", "NC", 35.3642, -81.1506],
    ["WRAL-TV", 17, "5.1", "NBC", "Raleigh", "NC", 35.6761, -78.5322],
    ["WTVD", 9, "11.1", "ABC", "Raleigh-Durham", "NC", 35.6761, -78.5322],
    // West (CO, AZ, UT, NV, CA, OR, WA)
    ["KWGN-TV", 34, "2.1", "CW", "Denver", "CO", 39.7306, -105.2367],
    ["KCNC-TV", 35, "4.1", "CBS", "Denver", "CO", 39.7306, -105.2367],
    ["KMGH-TV", 7, "7.1", "ABC", "Denver", "CO", 39.7306, -105.2367],
    ["KUSA", 9, "9.1", "NBC", "Denver", "CO", 39.7306, -105.2367],
    ["KTVK", 24, "3.1", "IND", "Phoenix", "AZ", 33.3333, -112.0664],
    ["KPHO-TV", 17, "5.1", "CBS", "Phoenix", "AZ", 33.3333, -112.0664],
    ["KSAZ-TV", 10, "10.1", "FOX", "Phoenix", "AZ", 33.3333, -112.0664],
    ["KPNX", 18, "12.1", "NBC", "Phoenix", "AZ", 33.3333, -112.0664],
    ["KNXV-TV", 15, "15.1", "ABC", "Phoenix", "AZ", 33.3333, -112.0664],
    ["KUTV", 34, "2.1", "CBS", "Salt Lake City", "UT", 40.6606, -112.2019],
    ["KTVX", 30, "4.1", "ABC", "Salt Lake City", "UT", 40.6606, -112.2019],
    ["KSL-TV", 23, "5.1", "NBC", "Salt Lake City", "UT", 40.6606, -112.2019],
    ["KSNV", 22, "3.1", "NBC", "Las Vegas", "NV", 36.0075, -115.0067],
    ["KLAS-TV", 7, "8.1", "CBS", "Las Vegas", "NV", 36.0075, -115.0067],
    ["KTNV-TV", 13, "13.1", "ABC", "Las Vegas", "NV", 36.0075, -115.0067],
    ["KCBS-TV", 31, "2.1", "CBS", "Los Angeles", "CA", 34.2258, -118.0608],
    ["KNBC", 36, "4.1", "NBC", "Los Angeles", "CA", 34.2258, -118.0608],
    ["KTLA", 35, "5.1", "CW", "Los Angeles", "CA", 34.2258, -118.0608],
    ["KABC-TV", 7, "7.1", "ABC", "Los Angeles", "CA", 34.2258, -118.0608],
    ["KTTV", 11, "11.1", "FOX", "Los Angeles", "CA", 34.2258, -118.0608],
    ["KTVU", 31, "2.1", "FOX", "San Francisco", "CA", 37.7553, -122.4528],
    ["KRON-TV", 7, "4.1", "CW", "San Francisco", "CA", 37.7553, -122.4528],
    ["KPIX-TV", 29, "5.1", "CBS", "San Francisco", "CA", 37.7553, -122.4528],
    ["KGO-TV", 12, "7.1", "ABC", "San Francisco", "CA", 37.7553, -122.4528],
    ["KNTV", 13, "11.1", "NBC", "San Francisco", "CA", 37.7553, -122.4528],
    ["KOMO-TV", 30, "4.1", "ABC", "Seattle", "WA", 47.6322, -122.3536],
    ["KING-TV", 25, "5.1", "NBC", "Seattle", "WA", 47.6322, -122.3536],
    ["KIRO-TV", 23, "7.1", "CBS", "Seattle", "WA", 47.6322, -122.3536],
    ["KCPQ", 13, "13.1", "FOX", "Seattle", "WA", 47.5472, -122.7422],
    ["KATU", 24, "2.1", "ABC", "Portland", "OR", 45.5225, -122.7322],
    ["KOIN", 25, "6.1", "CBS", "Portland", "OR", 45.5225, -122.7322],
    ["KGW", 26, "8.1", "NBC", "Portland", "OR", 45.5225, -122.7322],
  ];

  // Compact US 3-digit ZIP prefix fallback centroids (instant offline lookup if online geocoder is blocked)
  const ZIP3_CENTROIDS = {
    "724": [35.8423, -90.7043, "Jonesboro, AR"],
    "722": [34.7465, -92.2896, "Little Rock, AR"],
    "727": [36.0626, -94.1574, "Fayetteville, AR"],
    "729": [35.3859, -94.3985, "Fort Smith, AR"],
    "381": [35.1495, -90.0490, "Memphis, TN"],
    "380": [35.2500, -89.8000, "West TN"],
    "372": [36.1627, -86.7816, "Nashville, TN"],
    "379": [35.9606, -83.9207, "Knoxville, TN"],
    "631": [38.6270, -90.1994, "St. Louis, MO"],
    "637": [37.3059, -89.5181, "Cape Girardeau, MO"],
    "658": [37.2090, -93.2923, "Springfield, MO"],
    "641": [39.0997, -94.5786, "Kansas City, MO"],
    "752": [32.7767, -96.7970, "Dallas, TX"],
    "770": [29.7604, -95.3698, "Houston, TX"],
    "787": [30.2672, -97.7431, "Austin, TX"],
    "782": [29.4241, -98.4936, "San Antonio, TX"],
    "731": [35.4676, -97.5164, "Oklahoma City, OK"],
    "741": [36.1540, -95.9928, "Tulsa, OK"],
    "701": [29.9511, -90.0715, "New Orleans, LA"],
    "303": [33.7490, -84.3880, "Atlanta, GA"],
    "331": [25.7617, -80.1918, "Miami, FL"],
    "328": [28.5383, -81.3792, "Orlando, FL"],
    "336": [27.9506, -82.4572, "Tampa, FL"],
    "606": [41.8781, -87.6298, "Chicago, IL"],
    "462": [39.7684, -86.1581, "Indianapolis, IN"],
    "441": [41.4993, -81.6944, "Cleveland, OH"],
    "432": [39.9612, -82.9988, "Columbus, OH"],
    "452": [39.1031, -84.5120, "Cincinnati, OH"],
    "482": [42.3314, -83.0458, "Detroit, MI"],
    "554": [44.9778, -93.2650, "Minneapolis, MN"],
    "100": [40.7128, -74.0060, "New York, NY"],
    "021": [42.3601, -71.0589, "Boston, MA"],
    "191": [39.9526, -75.1652, "Philadelphia, PA"],
    "200": [38.9072, -77.0369, "Washington, DC"],
    "282": [35.2271, -80.8431, "Charlotte, NC"],
    "276": [35.7796, -78.6382, "Raleigh, NC"],
    "802": [39.7392, -104.9903, "Denver, CO"],
    "850": [33.4484, -112.0740, "Phoenix, AZ"],
    "841": [40.7608, -111.8910, "Salt Lake City, UT"],
    "891": [36.1699, -115.1398, "Las Vegas, NV"],
    "900": [34.0522, -118.2437, "Los Angeles, CA"],
    "941": [37.7749, -122.4194, "San Francisco, CA"],
    "981": [47.6062, -122.3321, "Seattle, WA"],
    "972": [45.5152, -122.6784, "Portland, OR"],
  };

  function findNearbyTvTowers(lat, lon, maxMiles) {
    const cap = Number(maxMiles) > 0 ? Number(maxMiles) : 95;
    const out = [];
    for (let i = 0; i < US_DTV_TOWERS.length; i += 1) {
      const t = US_DTV_TOWERS[i];
      const db = distanceAndBearing(lat, lon, t[6], t[7]);
      if (db.miles <= cap) {
        out.push({
          call: t[0], rfCh: t[1], virtCh: t[2], net: t[3],
          city: t[4], state: t[5], lat: t[6], lon: t[7],
          miles: db.miles, bearing: db.bearing, cardinal: db.cardinal,
        });
      }
    }
    out.sort((a, b) => a.miles - b.miles || a.rfCh - b.rfCh);
    return out;
  }

  // =========================================================================
  // 4. STATE
  // =========================================================================
  const st = {
    // NOAA WX + SAME
    wxScanning: false,
    wxScanIdx: -1,
    wxScanTimer: 0,
    wxLevels: {}, // ch -> dB
    wxNote: "",
    sameAlerts: [],
    sameAcc: [],
    sameBuf: "",
    sameBitAcc: 0,
    sameBitCnt: 0,
    sameByte: 0,
    sameBitPos: 0,
    sameSynced: false,
    sameLastAt: 0,

    // Local TV Tower Aiming Helper
    tvZip: "",
    tvLoc: null, // { lat, lon, label }
    tvTowers: [],
    tvStatus: "",
    tvBusy: false,

    // Auto Call Recorder
    recEnabled: false,
    recClips: [], // [{ id, ts, mhz, mode, tg, durationSec, bytes, url, blob }]
    recBytesTotal: 0,
    recChunks: [],
    recRate: 48000,
    recSamples: 0,
    recStartAt: 0,
    recLastAt: 0,
    recMeta: null,
    recTimer: 0,
    recPlayingId: null,
    recAudioEl: null,

    // CTCSS / DCS
    ctcssMode: "off",
    toneDetected: null, // { ctcss, dcs, snr }

    // FM RDS
    rds: null, // { pi, ps, pty, rt, at }

    // Analog Video / FPV
    fpvRunning: false,
    fpvBand: "R",
    fpvMhz: 5806,
    fpvInvert: false,
    fpvContrast: 1.35,
    fpvStd: "AUTO", // AUTO | NTSC | PAL
    fpvDetectedStd: "NTSC",
    fpvFrames: 0,
    fpvCanvasBuf: null, // ImageData 320x240
    fpvLineY: 0,
    fpvFloor: 0.12,
    fpvPeak: 0.85,
    fpvPopout: null,
    fpvLastDraw: 0,

    // Foxhunt / S-Meter
    foxOpen: false,
    foxBeep: false,
    foxPeak: -120,
    foxLastDb: -120,
    foxHist: new Float32Array(180).fill(-120),
    foxHistPos: 0,
    foxAc: null,
    foxOsc: null,
    foxGain: null,
  };

  const REC_MAX_CLIPS = 50;
  const REC_MAX_BYTES = 25 * 1024 * 1024;
  const REC_HANG_MS = 1200;
  const REC_MAX_SEC = 60;

  // =========================================================================
  // 5. NOAA WX SCAN + LIVE AFSK 520.83 BPS SAME DECODER
  // =========================================================================
  function stopWxScan() {
    st.wxScanning = false;
    clearTimeout(st.wxScanTimer);
    st.wxScanTimer = 0;
  }

  function startWxScan() {
    const h = host();
    if (!h) return;
    if (st.wxScanning) {
      stopWxScan();
      st.wxNote = "NOAA WX scan stopped.";
      renderWxPanels();
      return;
    }
    st.wxScanning = true;
    st.wxScanIdx = -1;
    st.wxLevels = {};
    st.wxNote = "Scanning 7 NOAA Weather Radio channels (162.400–162.550 MHz)…";
    renderWxPanels();

    const step = () => {
      if (!st.wxScanning) return;
      if (st.wxScanIdx >= 0 && st.wxScanIdx < NOAA_WX_CHANNELS.length) {
        const prev = NOAA_WX_CHANNELS[st.wxScanIdx];
        st.wxLevels[prev.ch] = Number.isFinite(st.foxLastDb) ? Math.round(st.foxLastDb) : -100;
      }
      st.wxScanIdx += 1;
      if (st.wxScanIdx >= NOAA_WX_CHANNELS.length) {
        st.wxScanning = false;
        let best = NOAA_WX_CHANNELS[0], bestDb = -999;
        for (const c of NOAA_WX_CHANNELS) {
          const d = st.wxLevels[c.ch];
          if (Number.isFinite(d) && d > bestDb) { bestDb = d; best = c; }
        }
        h.tune(best.hz, "NFM");
        st.wxNote = "Locked strongest NOAA WX: " + best.ch + " (" + best.mhz.toFixed(3) + " MHz · " + (bestDb > -120 ? bestDb + " dB" : "no SDR") + ")";
        if (h.log) h.log(st.wxNote);
        renderWxPanels();
        return;
      }
      const c = NOAA_WX_CHANNELS[st.wxScanIdx];
      st.wxNote = "Checking " + c.ch + " · " + c.mhz.toFixed(3) + " MHz (" + (st.wxScanIdx + 1) + "/7)…";
      h.tune(c.hz, "NFM");
      renderWxPanels();
      st.wxScanTimer = setTimeout(step, h.hasDevice() ? 700 : 180);
    };
    step();
  }

  // Real AFSK 520.833 bps SAME demodulator on live NFM audio
  function feedSameAudio(pcm, rate) {
    if (!pcm || !pcm.length || !rate) return;
    const bitSamples = rate / 520.8333333;
    const win = Math.max(16, Math.round(bitSamples));
    // Append to rolling accumulator
    for (let i = 0; i < pcm.length; i += 1) st.sameAcc.push(pcm[i]);
    if (st.sameAcc.length > rate * 2) st.sameAcc.splice(0, st.sameAcc.length - rate);
    while (st.sameAcc.length >= win) {
      const slice = st.sameAcc.splice(0, win);
      const pMark = goertzelPower(slice, rate, 2083.3333);
      const pSpace = goertzelPower(slice, rate, 1562.5);
      const total = pMark + pSpace;
      if (total < 2e-5) {
        if (st.sameBuf.length > 0 && Date.now() - st.sameLastAt > 3000) st.sameBuf = "";
        st.sameSynced = false;
        st.sameBitPos = 0;
        continue;
      }
      const bit = pMark > pSpace ? 1 : 0;
      if (!st.sameSynced) {
        // Shift LSB-first looking for 0xAB preamble byte (10101011)
        st.sameByte = ((st.sameByte >> 1) | (bit << 7)) & 0xff;
        if (st.sameByte === 0xab) {
          st.sameSynced = true;
          st.sameBitPos = 0;
          st.sameByte = 0;
        }
      } else {
        st.sameByte = (st.sameByte | (bit << st.sameBitPos)) & 0xff;
        st.sameBitPos += 1;
        if (st.sameBitPos === 8) {
          st.sameBitPos = 0;
          const b = st.sameByte;
          st.sameByte = 0;
          if (b === 0xab) continue; // preamble still running
          if (b >= 32 && b <= 126) {
            st.sameBuf += String.fromCharCode(b);
            st.sameLastAt = Date.now();
            if (st.sameBuf.length > 260) st.sameBuf = st.sameBuf.slice(-260);
            if (st.sameBuf.includes("ZCZC-") && st.sameBuf.endsWith("-")) {
              const parsed = parseSameHeader(st.sameBuf);
              if (parsed) {
                recordSameAlert(parsed);
                st.sameBuf = "";
              }
            }
          } else {
            st.sameSynced = false;
          }
        }
      }
    }
  }

  function recordSameAlert(parsed) {
    if (!parsed) return;
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    // Deduplicate identical SAME bursts (NWS sends each header 3 times)
    const dup = st.sameAlerts[0] && st.sameAlerts[0].raw === parsed.raw && (Date.now() - st.sameAlerts[0].at) < 30000;
    if (dup) return;
    st.sameAlerts.unshift(Object.assign({ ts, at: Date.now() }, parsed));
    if (st.sameAlerts.length > 25) st.sameAlerts.length = 25;
    const h = host();
    if (h && h.log) h.log("NOAA SAME ALERT: " + parsed.eventName + " (" + parsed.event + ") · " + parsed.orgName + " · " + parsed.durationText);
    renderWxPanels();
  }

  // =========================================================================
  // 6. AUTO CALL RECORDER (PLAYABLE WAV CLIPS)
  // =========================================================================
  function finalizeCallClip() {
    clearTimeout(st.recTimer);
    st.recTimer = 0;
    if (!st.recChunks.length || st.recSamples < Math.round(st.recRate * 0.25)) {
      st.recChunks = [];
      st.recSamples = 0;
      st.recMeta = null;
      return;
    }
    const merged = new Float32Array(st.recSamples);
    let off = 0;
    for (let i = 0; i < st.recChunks.length; i += 1) {
      merged.set(st.recChunks[i], off);
      off += st.recChunks[i].length;
    }
    const wavBuf = encodeWav(merged, st.recRate);
    const blob = new Blob([wavBuf], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const dur = +(st.recSamples / st.recRate).toFixed(1);
    const meta = st.recMeta || { hz: 0, mode: "NFM", tg: "" };
    const ts = new Date(st.recStartAt || Date.now()).toTimeString().slice(0, 8);
    const clip = {
      id: "c" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      ts,
      mhz: meta.hz ? (meta.hz / 1e6).toFixed(4) : "—",
      mode: meta.tg ? ("TG " + meta.tg) : (meta.mode || "NFM"),
      tg: meta.tg || "",
      durationSec: dur,
      bytes: wavBuf.byteLength,
      url,
      blob,
    };
    st.recClips.unshift(clip);
    st.recBytesTotal += clip.bytes;
    while (st.recClips.length > REC_MAX_CLIPS || st.recBytesTotal > REC_MAX_BYTES) {
      const old = st.recClips.pop();
      if (!old) break;
      st.recBytesTotal -= old.bytes;
      try { URL.revokeObjectURL(old.url); } catch (e) { /* ignore */ }
    }
    st.recChunks = [];
    st.recSamples = 0;
    st.recMeta = null;
    renderCaptureClips();
    renderTunerExtras();
  }

  function onAudio(m, meta) {
    if (!m || !m.pcm || !m.pcm.length || !m.open) return;
    const rate = m.rate || 48000;
    const hz = (meta && meta.hz) || 0;
    // Feed SAME decoder whenever listening near NOAA WX band (162.35–162.60 MHz)
    if (hz >= 162.35e6 && hz <= 162.60e6) {
      feedSameAudio(m.pcm, rate);
    }
    if (!st.recEnabled) return;
    const now = Date.now();
    // If frequency or talkgroup changed mid-call, finalize previous clip first
    if (st.recMeta && (Math.abs((st.recMeta.hz || 0) - hz) > 5000 || (st.recMeta.tg || "") !== ((meta && meta.tg) || ""))) {
      finalizeCallClip();
    }
    if (!st.recChunks.length) {
      st.recStartAt = now;
      st.recRate = rate;
      st.recMeta = { hz, mode: (meta && meta.mode) || "NFM", tg: (meta && meta.tg) || "" };
    }
    const copy = new Float32Array(m.pcm.length);
    copy.set(m.pcm);
    st.recChunks.push(copy);
    st.recSamples += copy.length;
    st.recLastAt = now;
    if (st.recSamples >= st.recRate * REC_MAX_SEC) {
      finalizeCallClip();
      return;
    }
    clearTimeout(st.recTimer);
    st.recTimer = setTimeout(finalizeCallClip, REC_HANG_MS);
  }

  function togglePlayClip(id) {
    const clip = st.recClips.find((c) => c.id === id);
    if (!clip) return;
    if (st.recAudioEl) {
      try { st.recAudioEl.pause(); } catch (e) { /* */ }
      st.recAudioEl = null;
    }
    if (st.recPlayingId === id) {
      st.recPlayingId = null;
      renderCaptureClips();
      return;
    }
    const a = new Audio(clip.url);
    st.recAudioEl = a;
    st.recPlayingId = id;
    a.onended = () => { st.recPlayingId = null; st.recAudioEl = null; renderCaptureClips(); };
    a.play().catch(() => { st.recPlayingId = null; renderCaptureClips(); });
    renderCaptureClips();
  }

  function downloadClip(id) {
    const clip = st.recClips.find((c) => c.id === id);
    if (!clip) return;
    const a = document.createElement("a");
    a.href = clip.url;
    a.download = "sdr-call-" + clip.mhz.replace(".", "_") + "MHz-" + clip.ts.replace(/:/g, "") + ".wav";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function clearClips() {
    if (st.recAudioEl) { try { st.recAudioEl.pause(); } catch (e) { /* */ } st.recAudioEl = null; }
    st.recPlayingId = null;
    for (const c of st.recClips) { try { URL.revokeObjectURL(c.url); } catch (e) { /* */ } }
    st.recClips = [];
    st.recBytesTotal = 0;
    renderCaptureClips();
    renderTunerExtras();
  }

  // =========================================================================
  // 7. LOCAL TV TOWER AIMING HELPER (ZIP / GPS)
  // =========================================================================
  async function lookupTvByZip(zipStr) {
    const z = String(zipStr || "").replace(/\D/g, "").slice(0, 5);
    if (z.length < 5) {
      st.tvStatus = "Enter a 5-digit US ZIP code (or click MY LOCATION).";
      renderLocalTvHelper();
      return;
    }
    st.tvZip = z;
    st.tvBusy = true;
    st.tvStatus = "Looking up ZIP " + z + "…";
    renderLocalTvHelper();

    let lat = null, lon = null, label = "ZIP " + z;
    // Try Zippopotam.us (CORS-friendly) with quick 3s timeout, fall back to built-in ZIP3 centroids
    try {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const t = ctrl ? setTimeout(() => ctrl.abort(), 3000) : 0;
      const res = await fetch("https://api.zippopotam.us/us/" + z, ctrl ? { signal: ctrl.signal } : undefined);
      if (t) clearTimeout(t);
      if (res.ok) {
        const j = await res.json();
        const p = j && j.places && j.places[0];
        if (p && p.latitude && p.longitude) {
          lat = parseFloat(p.latitude);
          lon = parseFloat(p.longitude);
          label = (p["place name"] || "ZIP " + z) + (p["state abbreviation"] ? ", " + p["state abbreviation"] : "");
        }
      }
    } catch (e) { /* offline / CORS fallback below */ }

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      const fb = ZIP3_CENTROIDS[z.slice(0, 3)];
      if (fb) { lat = fb[0]; lon = fb[1]; label = fb[2] + " (ZIP " + z + ")"; }
    }
    st.tvBusy = false;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      st.tvStatus = "Could not geocode ZIP " + z + ". Click MY LOCATION to use GPS/browser location.";
      renderLocalTvHelper();
      return;
    }
    setTvLocation(lat, lon, label);
  }

  function lookupTvByLocation() {
    const h = host();
    const rx = h && h.receiver ? h.receiver() : null;
    if (rx && Number.isFinite(rx.lat) && Number.isFinite(rx.lon)) {
      setTvLocation(rx.lat, rx.lon, rx.name || "Receiver Location");
      return;
    }
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      st.tvBusy = true;
      st.tvStatus = "Getting browser location…";
      renderLocalTvHelper();
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          st.tvBusy = false;
          setTvLocation(pos.coords.latitude, pos.coords.longitude, "My Location");
        },
        () => {
          st.tvBusy = false;
          st.tvStatus = "Location unavailable. Enter a 5-digit US ZIP code instead.";
          renderLocalTvHelper();
        },
        { timeout: 6000 }
      );
      return;
    }
    st.tvStatus = "Enter a 5-digit US ZIP code to find nearby TV towers.";
    renderLocalTvHelper();
  }

  function setTvLocation(lat, lon, label) {
    st.tvLoc = { lat, lon, label };
    st.tvTowers = findNearbyTvTowers(lat, lon, 110);
    st.tvStatus = st.tvTowers.length
      ? st.tvTowers.length + " DTV tower" + (st.tvTowers.length === 1 ? "" : "s") + " within 110 mi of " + label
      : "No major DTV towers within 110 mi of " + label + " in local directory — use SCAN CH 2–36.";
    renderLocalTvHelper();
  }

  // =========================================================================
  // 8. FOXHUNT / ANTENNA AIMING S-METER + PITCH BEEP
  // =========================================================================
  function dbToSUnit(db) {
    if (!Number.isFinite(db) || db <= -115) return "S0";
    // Practical SDR dBFS mapping (-100 dBFS = S1, -52 dBFS = S9, above = S9+dB)
    if (db < -52) {
      const s = Math.max(1, Math.min(9, Math.round((db + 106) / 6)));
      return "S" + s;
    }
    const over = Math.min(60, Math.round((db + 52) / 5) * 5);
    return over > 0 ? "S9+" + over : "S9";
  }

  function stopFoxBeep() {
    st.foxBeep = false;
    if (st.foxOsc) { try { st.foxOsc.stop(); st.foxOsc.disconnect(); } catch (e) { /* */ } st.foxOsc = null; }
    if (st.foxGain) { try { st.foxGain.disconnect(); } catch (e) { /* */ } st.foxGain = null; }
  }

  function startFoxBeep() {
    const AC = typeof window !== "undefined" ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!AC) return;
    if (!st.foxAc) st.foxAc = new AC();
    if (st.foxAc.state === "suspended") st.foxAc.resume().catch(() => {});
    stopFoxBeep();
    const osc = st.foxAc.createOscillator();
    const gain = st.foxAc.createGain();
    osc.type = "sine";
    osc.frequency.value = 440;
    gain.gain.value = 0.06;
    osc.connect(gain);
    gain.connect(st.foxAc.destination);
    osc.start();
    st.foxOsc = osc;
    st.foxGain = gain;
    st.foxBeep = true;
    updateFoxBeepPitch(st.foxLastDb);
  }

  function updateFoxBeepPitch(db) {
    if (!st.foxBeep || !st.foxOsc || !st.foxAc) return;
    const norm = Math.max(0, Math.min(1, (db + 105) / 75));
    const hz = 240 + norm * 1260;
    st.foxOsc.frequency.setTargetAtTime(hz, st.foxAc.currentTime, 0.04);
  }

  function onLevel(db) {
    if (!Number.isFinite(db)) return;
    st.foxLastDb = db;
    if (db > st.foxPeak) st.foxPeak = db;
    st.foxHist[st.foxHistPos] = db;
    st.foxHistPos = (st.foxHistPos + 1) % st.foxHist.length;
    if (st.foxBeep) updateFoxBeepPitch(db);
    if (st.foxOpen) drawFoxMeter();
  }

  function drawFoxMeter() {
    const wb = host() && host().workbench();
    if (!wb) return;
    const box = wb.querySelector("[data-gsr-foxhunt]");
    if (!box || box.hidden) return;
    const su = box.querySelector("[data-fox-sunit]");
    const dbEl = box.querySelector("[data-fox-db]");
    const pkEl = box.querySelector("[data-fox-peak]");
    if (su) su.textContent = dbToSUnit(st.foxLastDb);
    if (dbEl) dbEl.textContent = st.foxLastDb > -119 ? st.foxLastDb.toFixed(1) + " dBFS" : "—";
    if (pkEl) pkEl.textContent = st.foxPeak > -119 ? st.foxPeak.toFixed(1) + " dBFS" : "—";
    const c = box.querySelector("[data-fox-canvas]");
    if (!c) return;
    const g = c.getContext("2d"), W = c.width, H = c.height;
    g.fillStyle = "#081018";
    g.fillRect(0, 0, W, H);
    // Grid lines
    g.strokeStyle = "rgba(148,163,184,0.14)";
    g.lineWidth = 1;
    for (let y = H / 4; y < H; y += H / 4) {
      g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke();
    }
    // Peak line
    if (st.foxPeak > -119) {
      const py = H - Math.max(0, Math.min(1, (st.foxPeak + 110) / 85)) * H;
      g.strokeStyle = "rgba(250,204,21,0.55)";
      g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(0, py); g.lineTo(W, py); g.stroke();
      g.setLineDash([]);
    }
    // Rolling RSSI trace
    g.beginPath();
    const N = st.foxHist.length;
    for (let i = 0; i < N; i += 1) {
      const v = st.foxHist[(st.foxHistPos + i) % N];
      const x = (i / (N - 1)) * W;
      const y = H - Math.max(0, Math.min(1, (v + 110) / 85)) * H;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokeStyle = "#22c55e";
    g.lineWidth = 2;
    g.stroke();
  }

  // =========================================================================
  // 9. ANALOG VIDEO / FPV VIEWER (1.2 / 2.4 / 5.8 GHz)
  // =========================================================================
  function isAnalogVideoActive() { return Boolean(st.fpvRunning); }

  function startFpv() {
    const h = host();
    if (!h) return;
    const M = mayhem();
    if (M && M.stopAll) M.stopAll();
    st.fpvRunning = true;
    st.fpvFrames = 0;
    st.fpvLineY = 0;
    const hz = Math.round(st.fpvMhz * 1e6);
    h.tune(hz, "AM");
    if (h.log) h.log("Analog Video / FPV started at " + st.fpvMhz.toFixed(1) + " MHz");
    renderFpvPane();
  }

  function stopFpv() {
    if (!st.fpvRunning) return;
    st.fpvRunning = false;
    renderFpvPane();
  }

  /** Demodulate raw IQ samples into NTSC/PAL scanlines with H-sync/V-sync line-lock */
  function onVideoSamples(buf, fmt, rate) {
    if (!st.fpvRunning || !buf || !buf.byteLength) return;
    const sr = rate || 8000000;
    const W = 320, H = 240;
    if (!st.fpvCanvasBuf) {
      st.fpvCanvasBuf = new Uint8ClampedArray(W * H * 4);
      for (let i = 3; i < st.fpvCanvasBuf.length; i += 4) st.fpvCanvasBuf[i] = 255;
    }
    const pixels = st.fpvCanvasBuf;
    const isU8 = fmt === "u8";
    const arr = isU8 ? new Uint8Array(buf) : new Int8Array(buf);
    const nSamp = arr.length >> 1;
    // Samples per horizontal line: NTSC 15734.26 Hz, PAL 15625 Hz
    const lineHz = st.fpvStd === "PAL" ? 15625 : 15734.26;
    const sppLine = Math.max(64, Math.round(sr / lineHz));
    const step = Math.max(1, Math.floor(sppLine / W));

    // Estimate sync floor and white peak from a quick subsample
    let mn = 2, mx = 0;
    for (let i = 0; i < nSamp; i += 17) {
      const iv = isU8 ? (arr[i * 2] - 127.5) / 127.5 : arr[i * 2] / 128;
      const qv = isU8 ? (arr[i * 2 + 1] - 127.5) / 127.5 : arr[i * 2 + 1] / 128;
      const mag = Math.hypot(iv, qv);
      if (mag < mn) mn = mag;
      if (mag > mx) mx = mag;
    }
    st.fpvFloor = st.fpvFloor * 0.85 + mn * 0.15;
    st.fpvPeak = st.fpvPeak * 0.85 + Math.max(mn + 0.05, mx) * 0.15;
    const syncThresh = st.fpvFloor + (st.fpvPeak - st.fpvFloor) * 0.22;
    const span = Math.max(0.05, st.fpvPeak - st.fpvFloor);
    const inv = st.fpvInvert;
    const contrast = st.fpvContrast;

    let pos = 0;
    while (pos + sppLine < nSamp) {
      // Hunt for H-sync dip near expected line start
      let syncStart = pos;
      let syncLen = 0;
      const searchEnd = Math.min(nSamp - sppLine, pos + Math.round(sppLine * 0.2));
      for (let k = pos; k < searchEnd; k += 2) {
        const iv = isU8 ? (arr[k * 2] - 127.5) / 127.5 : arr[k * 2] / 128;
        const qv = isU8 ? (arr[k * 2 + 1] - 127.5) / 127.5 : arr[k * 2 + 1] / 128;
        const m = Math.hypot(iv, qv);
        if (m < syncThresh) {
          if (!syncLen) syncStart = k;
          syncLen += 2;
        } else if (syncLen >= 4) {
          break;
        }
      }
      // Long sync pulse -> V-sync reset to top of frame
      if (syncLen > sppLine * 0.25) {
        st.fpvLineY = 0;
        st.fpvFrames += 1;
        pos = syncStart + syncLen;
        continue;
      }
      const lineOff = st.fpvLineY * W * 4;
      const activeStart = syncStart + Math.round(sppLine * 0.14);
      for (let x = 0; x < W; x += 1) {
        const idx = activeStart + Math.floor((x / W) * sppLine * 0.82);
        if (idx >= nSamp) break;
        const iv = isU8 ? (arr[idx * 2] - 127.5) / 127.5 : arr[idx * 2] / 128;
        const qv = isU8 ? (arr[idx * 2 + 1] - 127.5) / 127.5 : arr[idx * 2 + 1] / 128;
        let v = (Math.hypot(iv, qv) - st.fpvFloor) / span;
        if (inv) v = 1 - v;
        v = Math.max(0, Math.min(1, (v - 0.5) * contrast + 0.5));
        const b = Math.round(v * 255);
        const p = lineOff + x * 4;
        pixels[p] = b; pixels[p + 1] = b; pixels[p + 2] = b; pixels[p + 3] = 255;
      }
      st.fpvLineY += 1;
      if (st.fpvLineY >= H) {
        st.fpvLineY = 0;
        st.fpvFrames += 1;
      }
      pos = syncStart + sppLine;
    }

    const now = Date.now();
    if (now - st.fpvLastDraw > 50) {
      st.fpvLastDraw = now;
      drawFpvCanvases();
    }
  }

  function drawFpvCanvases() {
    if (!st.fpvCanvasBuf || typeof document === "undefined") return;
    const canvases = document.querySelectorAll("[data-gsr-fpv-canvas]");
    for (const c of canvases) {
      const g = c.getContext("2d");
      if (!g) continue;
      const img = new ImageData(st.fpvCanvasBuf, 320, 240);
      g.putImageData(img, 0, 0);
    }
  }

  function openFpvPopout() {
    if (typeof document === "undefined") return;
    if (st.fpvPopout && document.body.contains(st.fpvPopout)) {
      st.fpvPopout.hidden = false;
      return;
    }
    const pop = document.createElement("div");
    pop.id = "sdr-fpv-popout";
    pop.className = "gsr-wb gsr-tv-popout";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Analog Video / FPV Viewer");
    pop.style.left = Math.max(20, Math.min(window.innerWidth - 440, 480)) + "px";
    pop.style.top = "78px";
    pop.style.width = "420px";
    pop.innerHTML =
      '<div class="gsr-wb-head" style="user-select:none">' +
        '<span>ANALOG VIDEO / FPV · <b data-fpv-pop-freq>' + st.fpvMhz.toFixed(1) + ' MHz</b></span>' +
        '<div class="gsr-wb-acts">' +
          '<button type="button" class="gsr-wb-min" data-fpv-pop="min" aria-label="Minimize" title="Minimize">−</button>' +
          '<button type="button" class="gsr-wb-fs" data-fpv-pop="fs" aria-label="Full screen" title="Full screen">⛶</button>' +
          '<button type="button" class="gsr-wb-close" data-fpv-pop="close" aria-label="Close" title="Close">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="gsr-fpv-pop-body" style="padding:8px">' +
        '<canvas class="gsr-fpv-canvas" data-gsr-fpv-canvas width="320" height="240" style="width:100%;height:auto;background:#05080d;border-radius:6px;display:block"></canvas>' +
      '</div>';
    document.body.appendChild(pop);
    st.fpvPopout = pop;

    // Draggable title bar (user-select: none)
    const head = pop.querySelector(".gsr-wb-head");
    let drag = null;
    head.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      const r = pop.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      head.setPointerCapture(e.pointerId);
    });
    head.addEventListener("pointermove", (e) => {
      if (!drag) return;
      pop.style.left = Math.max(4, Math.min(window.innerWidth - 120, e.clientX - drag.dx)) + "px";
      pop.style.top = Math.max(4, Math.min(window.innerHeight - 60, e.clientY - drag.dy)) + "px";
    });
    head.addEventListener("pointerup", () => { drag = null; });

    pop.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fpv-pop]");
      if (!btn) return;
      const a = btn.dataset.fpvPop;
      if (a === "close") { pop.remove(); st.fpvPopout = null; }
      else if (a === "min") {
        const body = pop.querySelector(".gsr-fpv-pop-body");
        body.hidden = !body.hidden;
        btn.textContent = body.hidden ? "+" : "−";
      } else if (a === "fs") {
        pop.classList.toggle("is-fullscreen");
      }
    });
    drawFpvCanvases();
  }

  // =========================================================================
  // 10. UI RENDERERS & EVENT WIRING
  // =========================================================================
  function ctcssSelectHtml(cur) {
    let opts = '<option value="off"' + (cur === "off" ? " selected" : "") + '>CTCSS/DCS: OFF</option>';
    opts += '<option value="auto"' + (cur === "auto" ? " selected" : "") + '>AUTO DETECT</option>';
    opts += '<optgroup label="CTCSS PL Tones (Hz)">';
    for (const t of CTCSS_TONES) {
      const v = t.toFixed(1);
      opts += '<option value="' + v + '"' + (cur === v ? " selected" : "") + '>PL ' + v + ' Hz</option>';
    }
    opts += '</optgroup><optgroup label="DCS Codes">';
    for (const d of DCS_CODES) {
      opts += '<option value="' + d + '"' + (cur === d ? " selected" : "") + '>' + d + '</option>';
    }
    opts += '</optgroup>';
    return opts;
  }

  function renderTunerExtras() {
    const wb = host() && host().workbench();
    if (!wb) return;
    const pane = wb.querySelector('[data-gsr-pane="tuner"]');
    if (!pane) return;
    let box = pane.querySelector("[data-gsr-tuner-extras]");
    if (!box) {
      box = document.createElement("div");
      box.className = "gsr-extras-tuner";
      box.setAttribute("data-gsr-tuner-extras", "");
      const hint = pane.querySelector("[data-gsr-bandhint]");
      if (hint) pane.insertBefore(box, hint);
      else pane.appendChild(box);
    }

    const h = host();
    const info = h && h.radioInfo ? h.radioInfo() : { tuned: 0, mode: "WFM" };
    const inFmBand = info.mode === "WFM" && info.tuned >= 87.5e6 && info.tuned <= 108.1e6;
    const r = st.rds;
    const rdsHtml = inFmBand
      ? '<div class="gsr-rds-bar" data-gsr-rds>' +
          '<span class="gsr-rds-tag">FM RDS</span>' +
          '<b class="gsr-rds-ps">' + esc((r && r.ps) || "Scanning RDS…") + '</b>' +
          (r && r.pty ? '<span class="gsr-rds-pty">' + esc(r.pty) + '</span>' : "") +
          (r && r.pi ? '<span class="gsr-rds-pi">PI ' + esc(r.pi) + '</span>' : "") +
          '<span class="gsr-rds-rt">' + esc((r && r.rt) || "Tune a local FM station (88–108 MHz) to decode station name & RadioText.") + '</span>' +
        '</div>'
      : "";

    const toneBadge = st.toneDetected && st.toneDetected.ctcss
      ? '<span class="gsr-tone-badge is-live">PL ' + st.toneDetected.ctcss.toFixed(1) + ' Hz</span>'
      : (st.toneDetected && st.toneDetected.dcs
        ? '<span class="gsr-tone-badge is-live">DCS ' + esc(st.toneDetected.dcs) + '</span>'
        : '<span class="gsr-tone-badge">TONE: —</span>');

    const foxHtml = st.foxOpen
      ? '<div class="gsr-foxhunt-box" data-gsr-foxhunt>' +
          '<div class="gsr-fox-head">' +
            '<span class="gsr-fox-sunit" data-fox-sunit>' + esc(dbToSUnit(st.foxLastDb)) + '</span>' +
            '<span class="gsr-fox-num">NOW <b data-fox-db>' + (st.foxLastDb > -119 ? st.foxLastDb.toFixed(1) + ' dBFS' : '—') + '</b> · PEAK <b data-fox-peak>' + (st.foxPeak > -119 ? st.foxPeak.toFixed(1) + ' dBFS' : '—') + '</b></span>' +
            '<button type="button" class="gsr-btn gsr-xs' + (st.foxBeep ? " gsr-primary" : "") + '" data-extra="fox-beep" aria-pressed="' + (st.foxBeep ? "true" : "false") + '">' + (st.foxBeep ? "AIM BEEP: ON" : "AIM BEEP: OFF") + '</button>' +
            '<button type="button" class="gsr-btn gsr-xs" data-extra="fox-reset">RESET PEAK</button>' +
          '</div>' +
          '<canvas class="gsr-fox-canvas" data-fox-canvas width="540" height="72" aria-label="RSSI signal history"></canvas>' +
        '</div>'
      : "";

    box.innerHTML =
      rdsHtml +
      '<div class="gsr-row gsr-wrap gsr-extras-bar">' +
        '<select class="gsr-select gsr-xs-sel" data-extra-ctcss aria-label="CTCSS or DCS Tone Squelch">' + ctcssSelectHtml(st.ctcssMode) + '</select>' +
        toneBadge +
        '<button type="button" class="gsr-btn gsr-xs' + (st.recEnabled ? " gsr-warn" : "") + '" data-extra="rec-toggle" aria-pressed="' + (st.recEnabled ? "true" : "false") + '">' +
          (st.recEnabled ? "● AUTO REC: ON (" + st.recClips.length + ")" : "AUTO RECORD CALLS (" + st.recClips.length + ")") +
        '</button>' +
        '<button type="button" class="gsr-btn gsr-xs' + (st.foxOpen ? " gsr-primary" : "") + '" data-extra="fox-toggle" aria-pressed="' + (st.foxOpen ? "true" : "false") + '">FOXHUNT / S-METER</button>' +
        '<button type="button" class="gsr-btn gsr-xs' + (st.wxScanning ? " gsr-warn" : "") + '" data-extra="wx-scan">' + (st.wxScanning ? "STOP NOAA WX" : "SCAN NOAA WX") + '</button>' +
      '</div>' +
      foxHtml;

    if (st.foxOpen) drawFoxMeter();
  }

  function renderWxPanels() {
    const wb = host() && host().workbench();
    if (!wb) return;
    const pane = wb.querySelector('[data-gsr-pane="voice"]');
    if (!pane) return;
    let box = pane.querySelector("[data-gsr-noaa-wx]");
    if (!box) {
      box = document.createElement("div");
      box.className = "gsr-noaa-box";
      box.setAttribute("data-gsr-noaa-wx", "");
      pane.insertBefore(box, pane.firstChild);
    }
    const chips = NOAA_WX_CHANNELS.map((c) => {
      const lv = st.wxLevels[c.ch];
      return '<button type="button" class="gsr-chip" data-extra-wx="' + c.hz + '">' + c.ch + ' · ' + c.mhz.toFixed(3) + (Number.isFinite(lv) ? ' (' + lv + ' dB)' : '') + '</button>';
    }).join("");

    const alertsHtml = st.sameAlerts.length
      ? st.sameAlerts.map((a) =>
          '<div class="gsr-same-alert' + (a.severe ? ' is-severe' : '') + '">' +
            '<b>' + esc(a.eventName) + ' (' + esc(a.event) + ')</b> · ' + esc(a.orgName) +
            ' · Duration ' + esc(a.durationText) + ' · Issued ' + esc(a.issuedUtc) +
            (a.fips.length ? ' · FIPS: ' + esc(a.fips.join(", ")) : '') +
            ' <time>' + esc(a.ts) + '</time>' +
          '</div>'
        ).join("")
      : '<p class="gsr-empty">Listening for NOAA SAME (AFSK 520.83 bps ZCZC) emergency alerts whenever tuned to 162.400–162.550 MHz.</p>';

    box.innerHTML =
      '<div class="gsr-group-head"><b>NOAA WEATHER RADIO &amp; SAME ALERTS</b>' +
        '<button type="button" class="gsr-btn gsr-xs ' + (st.wxScanning ? "gsr-warn" : "gsr-primary") + '" data-extra="wx-scan">' + (st.wxScanning ? "STOP WX SCAN" : "SCAN NOAA WX") + '</button>' +
      '</div>' +
      '<div class="gsr-chips">' + chips + '</div>' +
      (st.wxNote ? '<div class="gsr-mayhem-banner">' + esc(st.wxNote) + '</div>' : '') +
      '<div class="gsr-same-log">' + alertsHtml + '</div>';
  }

  function renderCaptureClips() {
    const wb = host() && host().workbench();
    if (!wb) return;
    const pane = wb.querySelector('[data-gsr-pane="capture"]');
    if (!pane) return;
    let box = pane.querySelector("[data-gsr-call-clips]");
    if (!box) {
      box = document.createElement("div");
      box.className = "gsr-clips-box";
      box.setAttribute("data-gsr-call-clips", "");
      pane.appendChild(box);
    }
    const mb = (st.recBytesTotal / 1048576).toFixed(2);
    const rows = st.recClips.map((c) =>
      '<tr>' +
        '<td>' + esc(c.ts) + '</td>' +
        '<td>' + esc(c.mhz) + ' MHz</td>' +
        '<td>' + esc(c.mode) + '</td>' +
        '<td>' + esc(c.durationSec) + ' s</td>' +
        '<td>' +
          '<button type="button" class="gsr-btn gsr-xs" data-extra-play="' + esc(c.id) + '">' + (st.recPlayingId === c.id ? "STOP" : "PLAY") + '</button> ' +
          '<button type="button" class="gsr-btn gsr-xs" data-extra-dl="' + esc(c.id) + '">WAV</button>' +
        '</td>' +
      '</tr>'
    ).join("");

    box.innerHTML =
      '<h4 class="gsr-h">AUTO CALL RECORDER (AUDIO WAV CLIPS)</h4>' +
      '<div class="gsr-row gsr-wrap">' +
        '<button type="button" class="gsr-btn ' + (st.recEnabled ? "gsr-warn" : "gsr-primary") + '" data-extra="rec-toggle" aria-pressed="' + (st.recEnabled ? "true" : "false") + '">' + (st.recEnabled ? "STOP AUTO RECORDING" : "START AUTO RECORD CALLS") + '</button>' +
        '<button type="button" class="gsr-btn" data-extra="rec-clear"' + (st.recClips.length ? "" : " disabled") + '>CLEAR CLIPS</button>' +
        '<span class="gsr-mini">' + st.recClips.length + '/' + REC_MAX_CLIPS + ' clips · ' + mb + '/25 MB</span>' +
      '</div>' +
      (st.recClips.length
        ? '<div class="gsr-list"><table class="gsr-tbl"><thead><tr><th>TIME</th><th>FREQ</th><th>MODE / TG</th><th>LEN</th><th>ACTIONS</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<p class="gsr-empty">Turn on AUTO RECORD CALLS to automatically save decoded analog and trunked voice calls as playable .wav clips.</p>');
  }

  function renderLocalTvHelper(container) {
    const wb = host() && host().workbench();
    const target = container || (wb && wb.querySelector("[data-gsr-local-tv]"));
    if (!target) return;
    const rows = st.tvTowers.slice(0, 18).map((t) =>
      '<tr>' +
        '<td><b>' + esc(t.virtCh) + '</b></td>' +
        '<td>RF ' + esc(t.rfCh) + '</td>' +
        '<td>' + esc(t.call) + '</td>' +
        '<td>' + esc(t.net) + '</td>' +
        '<td>' + esc(t.miles) + ' mi</td>' +
        '<td><b>' + esc(t.bearing) + '° ' + esc(t.cardinal) + '</b></td>' +
        '<td><button type="button" class="gsr-btn gsr-xs" data-extra-tv-tune="' + t.rfCh + '">TUNE</button></td>' +
      '</tr>'
    ).join("");

    target.innerHTML =
      '<div class="gsr-local-tv-card">' +
        '<div class="gsr-group-head"><b>LOCAL TV TOWER AIMING HELPER</b>' +
          (st.tvTowers.length ? '<button type="button" class="gsr-btn gsr-xs gsr-primary" data-extra="tv-scan-local">SCAN LOCAL TOWERS FIRST</button>' : '') +
        '</div>' +
        '<div class="gsr-row gsr-wrap">' +
          '<input class="gsr-input" data-extra-tv-zip placeholder="US ZIP (e.g. 72401)" value="' + esc(st.tvZip) + '" maxlength="5" inputmode="numeric" style="max-width:150px" aria-label="US ZIP code for local TV towers">' +
          '<button type="button" class="gsr-btn gsr-xs gsr-primary" data-extra="tv-zip-go"' + (st.tvBusy ? " disabled" : "") + '>FIND TOWERS</button>' +
          '<button type="button" class="gsr-btn gsr-xs" data-extra="tv-my-loc"' + (st.tvBusy ? " disabled" : "") + '>MY LOCATION</button>' +
        '</div>' +
        (st.tvStatus ? '<div class="gsr-mayhem-banner">' + esc(st.tvStatus) + '</div>' : '') +
        (rows
          ? '<div class="gsr-list"><table class="gsr-tbl"><thead><tr><th>VIRT</th><th>RF CH</th><th>CALL</th><th>NETWORK</th><th>DIST</th><th>AIM</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          : '<p class="gsr-empty">Enter your ZIP or click MY LOCATION to see nearby ATSC towers, physical RF channels, distance, and compass direction to aim your antenna.</p>') +
      '</div>';
  }

  function renderFpvPane(container) {
    const wb = host() && host().workbench();
    const target = container || (wb && wb.querySelector("[data-gsr-fpv-pane]"));
    if (!target) return;
    const band = FPV_BANDS[st.fpvBand] || FPV_BANDS.R;
    const bandOpts = Object.keys(FPV_BANDS).map((k) =>
      '<option value="' + k + '"' + (k === st.fpvBand ? " selected" : "") + '>' + esc(FPV_BANDS[k].name) + '</option>'
    ).join("");
    const chChips = band.chs.map(([lbl, mhz]) =>
      '<button type="button" class="gsr-chip' + (Math.abs(st.fpvMhz - mhz) < 0.5 ? " on" : "") + '" data-extra-fpv-mhz="' + mhz + '">' + esc(lbl) + ' · ' + mhz + '</button>'
    ).join("");

    target.innerHTML =
      '<div class="gsr-fpv-wrap">' +
        '<div class="gsr-row gsr-wrap">' +
          '<select class="gsr-select" data-extra-fpv-band aria-label="FPV Frequency Band">' + bandOpts + '</select>' +
          '<label class="gsr-mini">FREQ <input class="gsr-input gsr-num" data-extra-fpv-input value="' + st.fpvMhz.toFixed(1) + '" inputmode="decimal" style="width:92px"> MHz</label>' +
          '<button type="button" class="gsr-btn ' + (st.fpvRunning ? "gsr-warn" : "gsr-primary") + '" data-extra="fpv-toggle">' + (st.fpvRunning ? "STOP FPV" : "START FPV") + '</button>' +
          '<button type="button" class="gsr-btn" data-extra="fpv-popout">POP OUT FPV</button>' +
        '</div>' +
        '<div class="gsr-chips">' + chChips + '</div>' +
        '<div class="gsr-row gsr-wrap">' +
          '<select class="gsr-select gsr-xs-sel" data-extra-fpv-std aria-label="Video standard">' +
            '<option value="AUTO"' + (st.fpvStd === "AUTO" ? " selected" : "") + '>NTSC / PAL (AUTO)</option>' +
            '<option value="NTSC"' + (st.fpvStd === "NTSC" ? " selected" : "") + '>NTSC (15.734 kHz)</option>' +
            '<option value="PAL"' + (st.fpvStd === "PAL" ? " selected" : "") + '>PAL (15.625 kHz)</option>' +
          '</select>' +
          '<button type="button" class="gsr-btn gsr-xs' + (st.fpvInvert ? " gsr-primary" : "") + '" data-extra="fpv-invert" aria-pressed="' + (st.fpvInvert ? "true" : "false") + '">' + (st.fpvInvert ? "INVERT: ON" : "INVERT: OFF") + '</button>' +
          '<label class="gsr-mini">CONTRAST <input type="range" min="0.5" max="3" step="0.1" value="' + st.fpvContrast + '" data-extra-fpv-contrast></label>' +
        '</div>' +
        '<div class="gsr-sat-stage"><canvas class="gsr-fpv-canvas" data-gsr-fpv-canvas width="320" height="240" style="width:100%;max-width:520px;height:auto;background:#05080d;border-radius:6px;display:block;margin:0 auto"></canvas></div>' +
        '<p class="gsr-hint">Wideband analog NTSC/PAL envelope viewer for 1.2 / 2.4 / 5.8 GHz FPV drone cameras &amp; analog video links (up to HackRF 6 GHz limit). Receive only.</p>' +
      '</div>';
    drawFpvCanvases();
  }

  function onTone(m) {
    st.toneDetected = { ctcss: m.ctcss || 0, dcs: m.dcs || "", snr: m.snr || 0 };
    const wb = host() && host().workbench();
    const badge = wb && wb.querySelector(".gsr-tone-badge");
    if (badge) {
      if (st.toneDetected.ctcss) { badge.textContent = "PL " + st.toneDetected.ctcss.toFixed(1) + " Hz"; badge.classList.add("is-live"); }
      else if (st.toneDetected.dcs) { badge.textContent = "DCS " + st.toneDetected.dcs; badge.classList.add("is-live"); }
      else { badge.textContent = "TONE: —"; badge.classList.remove("is-live"); }
    }
  }

  function onRds(m) {
    st.rds = {
      pi: m.pi || "",
      ps: (m.ps || "").trim(),
      pty: RBDS_PTY[m.pty || 0] || "",
      rt: (m.rt || "").trim(),
      at: Date.now(),
    };
    renderTunerExtras();
  }

  function onClick(t) {
    const h = host();
    const ex = t.closest("[data-extra]");
    if (ex) {
      const a = ex.dataset.extra;
      if (a === "rec-toggle") {
        st.recEnabled = !st.recEnabled;
        if (!st.recEnabled) finalizeCallClip();
        renderTunerExtras();
        renderCaptureClips();
        return true;
      }
      if (a === "rec-clear") { clearClips(); return true; }
      if (a === "wx-scan") { startWxScan(); return true; }
      if (a === "fox-toggle") {
        st.foxOpen = !st.foxOpen;
        if (!st.foxOpen) stopFoxBeep();
        renderTunerExtras();
        return true;
      }
      if (a === "fox-beep") {
        if (st.foxBeep) stopFoxBeep(); else startFoxBeep();
        renderTunerExtras();
        return true;
      }
      if (a === "fox-reset") { st.foxPeak = -120; drawFoxMeter(); return true; }
      if (a === "tv-zip-go") {
        const inp = h && h.workbench() && h.workbench().querySelector("[data-extra-tv-zip]");
        lookupTvByZip(inp ? inp.value : st.tvZip);
        return true;
      }
      if (a === "tv-my-loc") { lookupTvByLocation(); return true; }
      if (a === "tv-scan-local") {
        const chs = Array.from(new Set(st.tvTowers.map((x) => x.rfCh)));
        const M = mayhem();
        if (M && M.startAtscScan) M.startAtscScan(chs);
        return true;
      }
      if (a === "fpv-toggle") { if (st.fpvRunning) stopFpv(); else startFpv(); return true; }
      if (a === "fpv-popout") { openFpvPopout(); return true; }
      if (a === "fpv-invert") { st.fpvInvert = !st.fpvInvert; renderFpvPane(); return true; }
    }
    const wxBtn = t.closest("[data-extra-wx]");
    if (wxBtn && h) { stopWxScan(); h.tune(Number(wxBtn.dataset.extraWx), "NFM"); return true; }
    const playBtn = t.closest("[data-extra-play]");
    if (playBtn) { togglePlayClip(playBtn.dataset.extraPlay); return true; }
    const dlBtn = t.closest("[data-extra-dl]");
    if (dlBtn) { downloadClip(dlBtn.dataset.extraDl); return true; }
    const tvTune = t.closest("[data-extra-tv-tune]");
    if (tvTune) {
      const M = mayhem();
      if (M && M.tuneAtscChannel) M.tuneAtscChannel(Number(tvTune.dataset.extraTvTune));
      return true;
    }
    const fpvMhz = t.closest("[data-extra-fpv-mhz]");
    if (fpvMhz) {
      st.fpvMhz = Number(fpvMhz.dataset.extraFpvMhz);
      if (st.fpvRunning) startFpv(); else renderFpvPane();
      return true;
    }
    return false;
  }

  function onChange(t) {
    const h = host();
    if (t.matches("[data-extra-ctcss]")) {
      st.ctcssMode = t.value || "off";
      if (h && h.setCtcss) h.setCtcss(st.ctcssMode);
      return true;
    }
    if (t.matches("[data-extra-fpv-band]")) {
      st.fpvBand = t.value;
      const b = FPV_BANDS[st.fpvBand];
      if (b && b.chs[0]) st.fpvMhz = b.chs[0][1];
      if (st.fpvRunning) startFpv(); else renderFpvPane();
      return true;
    }
    if (t.matches("[data-extra-fpv-input]")) {
      const v = parseFloat(t.value);
      if (Number.isFinite(v) && v >= 50 && v <= 6000) {
        st.fpvMhz = v;
        if (st.fpvRunning) startFpv();
      }
      return true;
    }
    if (t.matches("[data-extra-fpv-std]")) { st.fpvStd = t.value; return true; }
    if (t.matches("[data-extra-fpv-contrast]")) { st.fpvContrast = parseFloat(t.value) || 1.35; return true; }
    return false;
  }

  function renderIn(tab) {
    if (tab === "tuner") renderTunerExtras();
    else if (tab === "voice") renderWxPanels();
    else if (tab === "capture") renderCaptureClips();
  }

  function onRadioDisconnect() {
    stopWxScan();
    stopFpv();
    stopFoxBeep();
    finalizeCallClip();
  }

  const api = {
    renderIn,
    renderTunerExtras,
    renderWxPanels,
    renderCaptureClips,
    renderLocalTvHelper,
    renderFpvPane,
    onAudio,
    onLevel,
    onTone,
    onRds,
    onVideoSamples,
    isAnalogVideoActive,
    stopFpv,
    onClick,
    onChange,
    onRadioDisconnect,
    setCtcssFromBank: (tone) => {
      st.ctcssMode = tone || "off";
      const h = host();
      if (h && h.setCtcss) h.setCtcss(st.ctcssMode);
      renderTunerExtras();
    },
    lib: {
      CTCSS_TONES,
      DCS_CODES,
      NOAA_WX_CHANNELS,
      US_DTV_TOWERS,
      FPV_BANDS,
      parseSameHeader,
      encodeWav,
      goertzelPower,
      detectCtcss,
      distanceAndBearing,
      findNearbyTvTowers,
      dbToSUnit,
    },
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.GsaSdrExtras = api;
})(typeof window !== "undefined" ? window : globalThis);
