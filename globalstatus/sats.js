/* Global Status SATELLITES layer.
 * Orbits: CelesTrak GP data in OMM JSON (https://celestrak.org/NORAD/documentation/gp-data-formats.php).
 * Positions: satellite.js (MIT, vendored at /vendor/satellite.js/), loaded only when the layer is turned on.
 * CelesTrak refreshes GP data about every 2 hours and asks clients not to re-download it more often,
 * so the parsed elements are cached in localStorage for CACHE_MS.
 */
(function (root) {
  const BASE = "https://celestrak.org/NORAD/elements/gp.php";
  const LIB_URL = "/vendor/satellite.js/satellite.min.js";
  const CACHE_KEY = "gsa.sats.v1";
  const CACHE_MS = 4 * 60 * 60 * 1000;
  const CREDIT = "Orbits: CelesTrak · positions: satellite.js";
  // Starlink has 10,000+ objects. Keep a spread-out sample so phones stay smooth.
  const STARLINK_KEEP = 400;
  const STARLINK_PHONE = 80;
  const GROUPS = [
    { id: "stations", label: "SPACE STATIONS", color: "#ffffff", size: 9 },
    { id: "gps-ops", label: "GPS", color: "#8fe04a", size: 7 },
    { id: "visual", label: "BRIGHTEST", color: "#7fe0ff", size: 6 },
    { id: "starlink", label: "STARLINK", color: "#9aa7c7", size: 4 },
  ];
  const KEEP_FIELDS = [
    "OBJECT_NAME", "OBJECT_ID", "EPOCH", "MEAN_MOTION", "ECCENTRICITY", "INCLINATION",
    "RA_OF_ASC_NODE", "ARG_OF_PERICENTER", "MEAN_ANOMALY", "EPHEMERIS_TYPE", "CLASSIFICATION_TYPE",
    "NORAD_CAT_ID", "ELEMENT_SET_NO", "REV_AT_EPOCH", "BSTAR", "MEAN_MOTION_DOT", "MEAN_MOTION_DDOT",
  ];

  function slim(omm) {
    const out = {};
    for (const key of KEEP_FIELDS) if (omm[key] != null) out[key] = omm[key];
    return out;
  }

  function thin(list, keep) {
    if (!Array.isArray(list) || list.length <= keep) return list || [];
    const step = list.length / keep;
    const out = [];
    for (let i = 0; i < keep; i += 1) out.push(list[Math.floor(i * step)]);
    return out;
  }

  let libPromise = null;
  function loadLib() {
    if (root.satellite && root.satellite.json2satrec) return Promise.resolve(root.satellite);
    if (libPromise) return libPromise;
    libPromise = new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = LIB_URL;
      tag.async = true;
      tag.onload = () => (root.satellite ? resolve(root.satellite) : reject(new Error("SATELLITES: satellite.js missing")));
      tag.onerror = () => {
        libPromise = null;
        reject(new Error("SATELLITES: could not load satellite.js"));
      };
      document.head.appendChild(tag);
    });
    return libPromise;
  }

  function readCache() {
    try {
      const raw = root.localStorage && root.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const body = JSON.parse(raw);
      if (!body || !body.groups || Date.now() - Number(body.at) > CACHE_MS) return null;
      return body;
    } catch (err) {
      return null;
    }
  }

  function writeCache(body) {
    try {
      root.localStorage.setItem(CACHE_KEY, JSON.stringify(body));
    } catch (err) {
      /* Private mode or full storage: still works, just re-downloads next visit. */
    }
  }

  async function fetchGroup(id) {
    const response = await fetch(`${BASE}?GROUP=${encodeURIComponent(id)}&FORMAT=json`);
    if (!response.ok) throw new Error(`CelesTrak ${id} HTTP ${response.status}`);
    const text = await response.text();
    // CelesTrak answers with plain text (not JSON) when a group has not changed or a client is throttled.
    if (!text.trim().startsWith("[")) throw new Error(`CelesTrak ${id}: ${text.trim().slice(0, 80)}`);
    return JSON.parse(text);
  }

  let inflight = null;
  async function fetchElements() {
    const cached = readCache();
    if (cached) return { groups: cached.groups, fetchedAt: cached.at, cached: true };
    if (inflight) return inflight;
    inflight = (async () => {
      const groups = {};
      const errors = [];
      const settled = await Promise.allSettled(GROUPS.map((group) => fetchGroup(group.id)));
      settled.forEach((result, index) => {
        const id = GROUPS[index].id;
        if (result.status === "fulfilled") {
          const list = id === "starlink" ? thin(result.value, STARLINK_KEEP) : result.value;
          groups[id] = list.map(slim);
        } else {
          errors.push(result.reason && result.reason.message ? result.reason.message : String(result.reason));
        }
      });
      if (!Object.keys(groups).length) throw new Error(errors[0] || "CelesTrak unavailable");
      const at = Date.now();
      // Only cache a complete set, so a partial failure is retried next time.
      if (!errors.length) writeCache({ at, groups });
      return { groups, fetchedAt: at, cached: false, errors };
    })();
    try {
      return await inflight;
    } finally {
      inflight = null;
    }
  }

  // Builds one record per satellite with a satrec, deduped by NORAD id (GPS and brightest overlap with stations).
  function buildRecords(lib, groups, phone) {
    const seen = new Set();
    const records = [];
    for (const group of GROUPS) {
      let list = groups[group.id] || [];
      if (group.id === "starlink" && phone) list = thin(list, STARLINK_PHONE);
      for (const omm of list) {
        const norad = Number(omm.NORAD_CAT_ID);
        if (!norad || seen.has(norad)) continue;
        let satrec;
        try {
          satrec = lib.json2satrec(omm);
        } catch (err) {
          continue;
        }
        if (!satrec || satrec.error) continue;
        seen.add(norad);
        records.push({
          id: `sat-${norad}`,
          norad,
          name: String(omm.OBJECT_NAME || norad).trim(),
          intl: omm.OBJECT_ID || "",
          epoch: omm.EPOCH || "",
          group: group.id,
          groupLabel: group.label,
          color: group.color,
          size: group.size,
          satrec,
          lat: null,
          lon: null,
          altKm: null,
          speedKms: null,
        });
      }
    }
    return records;
  }

  // Updates lat/lon/altKm in place. Returns how many have a valid position.
  function propagateAll(lib, records, date) {
    const gmst = lib.gstime(date);
    let ok = 0;
    for (const rec of records) {
      const pv = lib.propagate(rec.satrec, date);
      const pos = pv && pv.position;
      if (!pos || typeof pos !== "object" || !Number.isFinite(pos.x)) {
        rec.lat = null;
        continue;
      }
      const geo = lib.eciToGeodetic(pos, gmst);
      rec.lat = lib.degreesLat(geo.latitude);
      rec.lon = lib.degreesLong(geo.longitude);
      rec.altKm = geo.height;
      const vel = pv.velocity;
      rec.speedKms = vel && Number.isFinite(vel.x) ? Math.hypot(vel.x, vel.y, vel.z) : null;
      if (Number.isFinite(rec.lat) && Number.isFinite(rec.lon) && Number.isFinite(rec.altKm)) ok += 1;
      else rec.lat = null;
    }
    return ok;
  }

  // The click card: where the satellite is, its orbit, and the next passes
  // over the visitor (or the map center). Same dark card as the rest of the site.
  const EARTH_KM = 6378.135;
  const MU = 398600.8;

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fact(label, value) {
    if (value == null || value === "") return "";
    return `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
  }

  function orbitOf(rec) {
    const satrec = rec && rec.satrec;
    const no = satrec && satrec.no;
    if (!Number.isFinite(no) || no <= 0) return null;
    const revPerDay = (no * 1440) / (2 * Math.PI);
    const periodMin = 1440 / revPerDay;
    const n = no / 60;
    const a = Math.pow(MU / (n * n), 1 / 3);
    const e = Number.isFinite(satrec.ecco) ? satrec.ecco : 0;
    const perigee = a * (1 - e) - EARTH_KM;
    const apogee = a * (1 + e) - EARTH_KM;
    const inclDeg = Number.isFinite(satrec.inclo) ? (satrec.inclo * 180) / Math.PI : null;
    let klass = "LEO";
    if (apogee - perigee > 8000 && perigee < 3000) klass = "HEO";
    else if (perigee > 33000 && apogee < 38000 && inclDeg != null && inclDeg < 20) klass = "GEO";
    else if (apogee >= 2000) klass = "MEO";
    return { revPerDay, periodMin, perigee, apogee, inclDeg, klass };
  }

  function launchYear(intl) {
    const text = String(intl || "");
    const full = /^(\d{4})-/.exec(text);
    if (full) return Number(full[1]);
    const short = /^(\d{2})\d{3}/.exec(text);
    if (!short) return null;
    const yy = Number(short[1]);
    return yy >= 57 ? 1900 + yy : 2000 + yy;
  }

  function dataAge(epoch, when) {
    // CelesTrak writes the epoch in UTC and leaves the zone off.
    let text = String(epoch || "").trim();
    if (text && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(text)) text += "Z";
    const t = Date.parse(text);
    if (!Number.isFinite(t)) return "";
    const hours = (when.getTime() - t) / 3600000;
    if (!Number.isFinite(hours) || hours < 0) return "";
    if (hours < 48) return `${hours.toFixed(1)} h old`;
    return `${Math.round(hours / 24)} d old`;
  }

  function compass(az) {
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const n = ((az % 360) + 360) % 360;
    return dirs[Math.round(n / 45) % 8];
  }

  function latlon(lat, lon) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return "";
    const ns = lat >= 0 ? "N" : "S";
    const ew = lon >= 0 ? "E" : "W";
    return `${Math.abs(lat).toFixed(2)}°${ns} ${Math.abs(lon).toFixed(2)}°${ew}`;
  }

  function hhmm(t) {
    const d = new Date(t);
    const h = String(d.getUTCHours()).padStart(2, "0");
    const m = String(d.getUTCMinutes()).padStart(2, "0");
    return `${h}:${m} UTC`;
  }

  function countdown(ms) {
    if (ms <= 30000) return "Up now";
    const min = Math.round(ms / 60000);
    const h = Math.floor(min / 60);
    const rem = min % 60;
    if (h <= 0) return `In ${rem} min`;
    return `In ${h} h ${rem} min`;
  }

  function spanMin(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return "";
    return `${Math.max(1, Math.round(ms / 60000))} min`;
  }

  function isSunlit(pos, rsun) {
    if (!pos || !rsun) return null;
    const sm = Math.hypot(rsun[0], rsun[1], rsun[2]) || 1;
    const along = pos.x * (rsun[0] / sm) + pos.y * (rsun[1] / sm) + pos.z * (rsun[2] / sm);
    if (along >= 0) return true;
    const r2 = pos.x * pos.x + pos.y * pos.y + pos.z * pos.z;
    return r2 - along * along > EARTH_KM * EARTH_KM;
  }

  function lookAt(lib, rec, observer, date) {
    const pv = lib.propagate(rec.satrec, date);
    const pos = pv && pv.position;
    if (!pos || !Number.isFinite(pos.x) || !observer) return null;
    const gmst = lib.gstime(date);
    const ecf = lib.eciToEcf(pos, gmst);
    const ang = lib.ecfToLookAngles({
      longitude: (observer.lon * Math.PI) / 180,
      latitude: (observer.lat * Math.PI) / 180,
      height: 0.05,
    }, ecf);
    const sun = lib.sunPos(lib.jday(date));
    const az = lib.radiansToDegrees(ang.azimuth);
    const el = lib.radiansToDegrees(ang.elevation);
    if (!Number.isFinite(az) || !Number.isFinite(el)) return null;
    return { az: (az + 360) % 360, el, sunlit: isSunlit(pos, sun && sun.rsun) };
  }

  function lightOf(lib, rec, date) {
    if (!lib) return "";
    const pv = lib.propagate(rec.satrec, date);
    const pos = pv && pv.position;
    if (!pos || !Number.isFinite(pos.x)) return "";
    const sun = lib.sunPos(lib.jday(date));
    const on = isSunlit(pos, sun && sun.rsun);
    return on == null ? "" : on ? "Sunlit" : "In shadow";
  }

  function thinSamples(list, keep) {
    if (list.length <= keep) return list.slice();
    const out = [];
    const step = (list.length - 1) / (keep - 1);
    for (let i = 0; i < keep; i += 1) out.push(list[Math.round(i * step)]);
    return out;
  }

  function predictPasses(lib, rec, observer, start) {
    const orbit = orbitOf(rec);
    const leo = !orbit || orbit.periodMin < 225;
    const step = leo ? 20 : 60;
    const hours = leo ? 18 : 36;
    // A pass already overhead started before now. Step back one rise so the
    // arc, the rise direction, and the duration are the whole pass.
    const backMs = leo ? 25 * 60 * 1000 : 12 * 3600000;
    const t0 = start.getTime();
    const t1 = t0 + hours * 3600000;
    const passes = [];
    let open = null;
    for (let t = t0 - backMs; t <= t1 && passes.length < 5; t += step * 1000) {
      const look = lookAt(lib, rec, observer, new Date(t));
      if (!look) continue;
      const up = look.el >= 0;
      if (up && !open) open = { aos: t, aosAz: look.az, maxEl: look.el, samples: [] };
      if (open && up) {
        if (look.el > open.maxEl) open.maxEl = look.el;
        open.samples.push({ t, az: look.az, el: look.el });
        open.losAz = look.az;
      }
      if (open && !up) {
        open.los = t;
        if (open.los >= t0) passes.push(open);
        open = null;
      }
    }
    if (open && passes.length < 5 && open.samples.length && open.samples[open.samples.length - 1].t >= t0) {
      passes.push(open);
    }
    for (const pass of passes) pass.samples = thinSamples(pass.samples, 40);
    return passes;
  }

  function passesFor(lib, rec, observer, when) {
    const key = `${Math.round(observer.lat * 5)}:${Math.round(observer.lon * 5)}`;
    const cache = rec._passCache;
    if (cache && cache.key === key && when.getTime() - cache.at < 120000) return cache.passes;
    const passes = predictPasses(lib, rec, observer, when);
    rec._passCache = { key, at: when.getTime(), passes };
    return passes;
  }

  function skyPoint(az, el) {
    const r = (1 - Math.max(0, Math.min(90, el)) / 90) * 64;
    const a = (az * Math.PI) / 180;
    return [80 + r * Math.sin(a), 80 - r * Math.cos(a)];
  }

  function skySvg(samples, nowLook) {
    let d = "";
    samples.forEach((sample, index) => {
      const p = skyPoint(sample.az, sample.el);
      d += `${index ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    });
    const ends = [samples[0], samples[samples.length - 1]].filter(Boolean).map((sample) => {
      const p = skyPoint(sample.az, sample.el);
      return `<circle class="end" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2"/>`;
    }).join("");
    let mark = `<rect data-sat-mark visibility="hidden" width="6" height="6"/>`;
    if (nowLook && nowLook.el >= 0) {
      const p = skyPoint(nowLook.az, nowLook.el);
      mark = `<rect data-sat-mark class="mark" x="${(p[0] - 3).toFixed(1)}" y="${(p[1] - 3).toFixed(1)}" width="6" height="6"/>`;
    }
    return `<svg class="sat-sky" viewBox="0 0 160 160" role="img" aria-label="Pass across the sky">
      <circle class="ring" cx="80" cy="80" r="64"/><circle class="ring" cx="80" cy="80" r="42"/><circle class="ring" cx="80" cy="80" r="21"/>
      <path class="path" d="${d}"/>${ends}${mark}
      <text x="80" y="12" text-anchor="middle">N</text>
      <text x="150" y="84" text-anchor="middle">E</text>
      <text x="80" y="156" text-anchor="middle">S</text>
      <text x="10" y="84" text-anchor="middle">W</text>
    </svg>`;
  }

  function nowFacts(rec, lib, when) {
    return [
      fact("Alt.", Number.isFinite(rec.altKm) ? `${Math.round(rec.altKm).toLocaleString("en-US")} km` : ""),
      fact("Speed", Number.isFinite(rec.speedKms) ? `${rec.speedKms.toFixed(2)} km/s` : ""),
      fact("Light", lightOf(lib, rec, when)),
      fact("Over", latlon(rec.lat, rec.lon)),
    ].join("");
  }

  function cardHtml(rec, observer) {
    const lib = root.satellite;
    const when = new Date();
    const orbit = orbitOf(rec);
    const passes = lib && observer ? passesFor(lib, rec, observer, when) : [];
    const next = passes[0];
    const nowLook = lib && observer ? lookAt(lib, rec, observer, when) : null;
    const year = launchYear(rec.intl);
    const rows = [
      fact("Period", orbit ? `${orbit.periodMin.toFixed(periodDigits(orbit.periodMin))} min` : ""),
      fact("Per day", orbit ? orbit.revPerDay.toFixed(1) : ""),
      fact("Height", orbit ? `${Math.round(orbit.perigee).toLocaleString("en-US")}–${Math.round(orbit.apogee).toLocaleString("en-US")} km` : ""),
      fact("Tilt", orbit && orbit.inclDeg != null ? `${orbit.inclDeg.toFixed(1)}°` : ""),
      fact("Launched", year ? String(year) : ""),
      fact("Data age", dataAge(rec.epoch, when)),
    ].join("");
    let nextHtml = `<p>Turn on My area, or aim the map, to time passes from a place.</p>`;
    if (observer && next && next.samples.length) {
      const dir = `${compass(next.aosAz)} → ${next.los != null ? compass(next.losAz) : "—"}`;
      const length = next.los != null ? spanMin(next.los - next.aos) : "";
      nextHtml = `<p data-sat-count>${esc(countdown(next.aos - when.getTime()))}</p>
        <p>${esc(hhmm(next.aos))} ${esc(dir)}${length ? ` · ${esc(length)}` : ""}</p>
        <p>Max ${esc(String(Math.round(next.maxEl)))}°</p>
        ${skySvg(next.samples, nowLook)}`;
    } else if (observer) {
      nextHtml = `<p>No pass above the horizon from here in the next day.</p>`;
    }
    const later = passes.slice(1, 5).map((pass) => {
      const length = pass.los != null ? spanMin(pass.los - pass.aos) : "";
      const dir = `${compass(pass.aosAz)} → ${pass.los != null ? compass(pass.losAz) : "—"}`;
      return `<p>${esc(hhmm(pass.aos))} ${esc(dir)} · ${esc(String(Math.round(pass.maxEl)))}°${length ? ` · ${esc(length)}` : ""}</p>`;
    }).join("");
    const where = observer
      ? `From ${observer.mine ? "your location" : "the map center"} ${latlon(observer.lat, observer.lon)}`
      : "";
    const docked = rec.docked && rec.docked.length ? `<p>Docked here: ${esc(rec.docked.join(", "))}</p>` : "";
    const obsKey = observer ? `${Math.round(observer.lat * 5)}:${Math.round(observer.lon * 5)}` : "";
    return `<div class="sat-card" data-norad="${esc(rec.norad)}" data-obs="${esc(obsKey)}" data-aos="${next ? next.aos : ""}">
      <div class="sat-top"><strong>${esc(rec.name)}</strong><span class="sat-class">${esc(orbit ? orbit.klass : "")}</span></div>
      <div class="sat-group">${esc(rec.groupLabel || "")}</div>
      <div class="ac-section">NOW</div>
      <dl class="sat-facts" data-sat-now>${nowFacts(rec, lib, when)}</dl>
      <div class="ac-section">ORBIT</div>
      <dl class="sat-facts">${rows}</dl>
      <p class="sat-id">NORAD ${esc(rec.norad)}${rec.intl ? ` · ${esc(rec.intl)}` : ""}</p>
      ${docked}
      <div class="ac-section">NEXT PASS</div>
      ${nextHtml}
      ${later ? `<div class="ac-section">LATER</div>${later}` : ""}
      ${where ? `<p class="sat-from">${esc(where)}</p>` : ""}
    </div>`;
  }

  function periodDigits(min) {
    return min >= 100 ? 0 : 1;
  }

  function patchCard(rec, observer) {
    const doc = root.document;
    if (!doc || !rec) return false;
    const card = doc.querySelector("#selected-body .sat-card");
    if (!card || card.getAttribute("data-norad") !== String(rec.norad)) return false;
    const obsKey = observer ? `${Math.round(observer.lat * 5)}:${Math.round(observer.lon * 5)}` : "";
    if (card.getAttribute("data-obs") !== obsKey) return false;
    const lib = root.satellite;
    const when = new Date();
    const nowEl = card.querySelector("[data-sat-now]");
    if (nowEl) nowEl.innerHTML = nowFacts(rec, lib, when);
    const countEl = card.querySelector("[data-sat-count]");
    const aos = Number(card.getAttribute("data-aos"));
    if (countEl && Number.isFinite(aos)) countEl.textContent = countdown(aos - when.getTime());
    if (lib && observer) {
      const look = lookAt(lib, rec, observer, when);
      const mark = card.querySelector("[data-sat-mark]");
      if (mark) {
        if (look && look.el >= 0) {
          const p = skyPoint(look.az, look.el);
          mark.setAttribute("x", (p[0] - 3).toFixed(1));
          mark.setAttribute("y", (p[1] - 3).toFixed(1));
          mark.setAttribute("visibility", "visible");
        } else mark.setAttribute("visibility", "hidden");
      }
    }
    return true;
  }

  // One orbit of the point on the ground under the satellite. Split at the
  // date line so the line does not streak across the map. The last propagate
  // puts the record back at `when` for the live pin.
  function groundTrack(lib, rec, when) {
    const orbit = orbitOf(rec);
    if (!lib || !orbit || !when || !rec.satrec) return [];
    const periodMs = orbit.periodMin * 60 * 1000;
    if (!Number.isFinite(periodMs) || periodMs < 10 * 60 * 1000 || periodMs > 48 * 3600000) return [];
    const samples = Math.max(48, Math.min(180, Math.round(orbit.periodMin)));
    const step = periodMs / samples;
    const start = when.getTime();
    const points = [];
    try {
      for (let i = 0; i <= samples; i += 1) {
        const date = new Date(start + i * step);
        const pv = lib.propagate(rec.satrec, date);
        const pos = pv && pv.position;
        if (!pos || !Number.isFinite(pos.x)) continue;
        const geo = lib.eciToGeodetic(pos, lib.gstime(date));
        const lat = lib.degreesLat(geo.latitude);
        const lon = lib.degreesLong(geo.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        points.push({ lat, lon });
      }
    } finally {
      try { lib.propagate(rec.satrec, when); } catch (error) { /* the next pin tick restores it */ }
    }
    const segments = [];
    let current = [];
    for (let i = 0; i < points.length; i += 1) {
      const prev = points[i - 1];
      if (prev && Math.abs(points[i].lon - prev.lon) > 180) {
        if (current.length > 1) segments.push(current);
        current = [];
      }
      current.push(points[i]);
    }
    if (current.length > 1) segments.push(current);
    return segments;
  }

  root.GsaSats = {
    BASE,
    CACHE_KEY,
    CACHE_MS,
    CREDIT,
    GROUPS,
    STARLINK_KEEP,
    STARLINK_PHONE,
    thin,
    loadLib,
    fetchElements,
    buildRecords,
    propagateAll,
    groundTrack,
    cardHtml,
    patchCard,
  };
})(typeof window !== "undefined" ? window : globalThis);
