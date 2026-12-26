/**
 * Shared canonical rules for mapping wiki references to app /globe URLs,
 * interactive toggle keys (for simulators/SDR layers not serialized into URLs),
 * and deduplicated screenshot capture keys.
 *
 * Used by both digest.mjs (so reconciliation never reverts fixes) and
 * capture-wiki-screenshots.mjs (for Playwright batch capture).
 */
import crypto from 'node:crypto';

/**
 * Valid built-in data-layer-toggle keys confirmed on live Global Status apps.
 * Keep in sync with globalstatus/index.html.
 */
export const BUILTIN_LAYER_KEYS = new Set([
  'effects', 'seasons', 'aircraft', 'airemerg', 'ships', 'airports', 'tfr',
  'delays', 'airportwx', 'iss', 'sats', 'launches', 'aurora', 'daynight',
  'sky', 'radar', 'nwsalerts', 'hurricanes', 'quakes', 'volcanoes', 'tsunami',
  'wildfires', 'disasters', 'rivers', 'coastal', 'dams', 'outages', 'ukout',
  'caout', 'auout', 'inetusa', 'inetglobal', 'stream', 'amfm', 'celltowers',
  'powerlines', 'powerplants', 'mesh', 'jamming', 'police', 'sheriff', 'fire',
  'hospitals', 'conflicts', 'bases', 'disease', 'animal', 'hunger', 'airquality',
  'gunsusa', 'gunsworld', 'ccw', 'militianational', 'militiastate',
  'militialocal', 'militiainactive', 'uspop', 'worldpop', 'ufo', 'bigfoot',
  'board',
  // Bigfoot / cryptid regional layers (present on globalbigfootsightings.app)
  'crbigfoot', 'crskunkape', 'crfouke', 'crgrassman', 'crmomo', 'crwoodbooger',
  'crurayuli', 'cryeti', 'cryeren', 'crorangpendek', 'crhibagon', 'cralmas',
  'cralmasty', 'crchuchunya', 'crnguoirung', 'crbarmanu', 'crmandeburung',
  'crnittaewo', 'cryowie', 'crmaero', 'crmapinguari', 'crsisimite',
  'crgreyman', 'cragogwe', 'crnandibear',
]);

/**
 * SDR layers stay out of shareable URLs on purpose; capture clicks [data-sdr-toggle].
 */
export const SDR_TOGGLE_BY_SLUG = {
  'hf-digital-spots-ft8-wspr-cw': 'hfspots',
  'ham-repeaters-vhf-uhf': 'repeaters',
  'rf-coverage-line-of-sight': 'rfcov',
};

/**
 * Simulator toggles are not serialized in map links; capture clicks [data-sim-toggle].
 */
export const SIM_TOGGLE_BY_SLUG = {
  'asteroid-simulator': 'asteroid',
  'chemical-biological-weapons-simulator': 'chembio',
  'dam-break': 'dambreak',
  'disease-simulator': 'disease',
  'earthquake-simulator': 'earthquake',
  'flood-sea-level-rise': 'flood',
  'hurricane-simulator': 'hurricane',
  'tornado-simulator': 'tornado',
  'volcano-simulator': 'volcano',
  'wildfire-simulator': 'wildfire',
};

/**
 * Slug -> built-in layer key(s) for bare /globe links.
 * Some keys (cr*, board) exist only on globalbigfootsightings.app; on other
 * domains we fall back cleanly to 'bigfoot' or omit unavailable creature keys.
 */
export const BUILTIN_BY_SLUG = {
  'earthquakes': 'quakes',
  'usgs': 'quakes',
  'global-maritime-traffic': 'ships',
  'internet-outages': 'inetglobal',
  'live-air-traffic': 'aircraft',
  'ads-b': 'aircraft',
  'satellites': 'sats',
  'nasa': 'sats',
  'volcano-alerts': 'volcanoes',
  'wildfires': 'wildfires',
  'hurricane-tracks': 'hurricanes',
  'tsunami-alerts': 'tsunami',
  'tornado-history': 'nwsalerts',
  'noaa-nws': 'nwsalerts',
  'faa': 'delays',
  'meshtastic': 'mesh',
  'meshcore': 'mesh',
  'site-mesh-radios': 'mesh',
  'service-downtime-monitoring': 'outages',
  'websdr': 'stream',
  'software-defined-radio-sdr': 'stream',
  'nuke-simulator': 'effects',
  'bigfoot': 'bigfoot',
  'bigfoot-sightings': 'bigfoot',
  'famous-bigfoot-encounters': 'crbigfoot',
  'message-board': 'board',
  'skunk-ape-florida': 'crskunkape',
  'fouke-monster-arkansas': 'crfouke',
  'grassman-ohio': 'crgrassman',
  'momo-missouri': 'crmomo',
  'woodbooger-virginia': 'crwoodbooger',
  'urayuli-alaska': 'crurayuli',
  'yeti-himalayas': 'cryeti',
  'yeren-china': 'cryeren',
  'orang-pendek-sumatra': 'crorangpendek',
  'hibagon-japan': 'crhibagon',
  'almas-mongolia-central-asia': 'cralmas',
  'almasty-caucasus': 'cralmasty',
  'chuchunya-siberia': 'crchuchunya',
  'nguoi-rung-vietnam': 'crnguoirung',
  'barmanu-pakistan': 'crbarmanu',
  'mande-burung-india': 'crmandeburung',
  'nittaewo-sri-lanka': 'crnittaewo',
  'yowie-australia': 'cryowie',
  'maero-new-zealand': 'crmaero',
};

const BIGFOOT_ONLY_KEYS = new Set([
  'board', 'crbigfoot', 'crskunkape', 'crfouke', 'crgrassman', 'crmomo',
  'crwoodbooger', 'crurayuli', 'cryeti', 'cryeren', 'crorangpendek',
  'crhibagon', 'cralmas', 'cralmasty', 'crchuchunya', 'crnguoirung',
  'crbarmanu', 'crmandeburung', 'crnittaewo', 'cryowie', 'crmaero',
  'crmapinguari', 'crsisimite', 'crgreyman', 'cragogwe', 'crnandibear',
]);

/**
 * Default PyrateRadio page -> app /globe mapping (never remove/hide PyrateRadio).
 */
export const PYRATERADIO_DOMAIN_BY_SLUG = {
  'pyrateradio-quietearth': { domain: 'quietearth.app', url: 'https://quietearth.app/globe?on=stream,amfm&splash=0&welcome=0', title: 'Open QuietEarth radio layers' },
  'pyrateradio-home': { domain: 'sdr-mesh.app', url: 'https://sdr-mesh.app/globe?on=stream,amfm', title: 'Open SDR & Mesh radio map' },
  'pyrateradio-p2p-fta': { domain: 'sdr-mesh.app', url: 'https://sdr-mesh.app/globe?on=stream,mesh', title: 'Open SDR & Mesh radio map' },
  'pyrateradio-bands': { domain: 'sdr-mesh.app', url: 'https://sdr-mesh.app/globe?on=stream,amfm', title: 'Open SDR & Mesh radio map' },
  'pyrateradio-gulf-caribbean': { domain: 'sdr-mesh.app', url: 'https://sdr-mesh.app/globe?lat=25.5000&lon=-85.5000&z=3800000&on=stream,amfm', title: 'Open Gulf Coast & Caribbean radio map' },
};

/**
 * Camera hints for bare feature pages that deserve a meaningful view.
 */
const CAMERA_BY_SLUG = {
  'flat-earth-azimuthal-view': { flat: '1' },
  'fall-of-jerusalem-ad-70': { lat: '31.7683', lon: '35.2137', z: '120000' },
  'skunk-ape-florida': { lat: '25.9000', lon: '-81.0000', z: '900000' },
  'fouke-monster-arkansas': { lat: '33.2600', lon: '-93.8900', z: '700000' },
  'grassman-ohio': { lat: '40.4000', lon: '-82.7000', z: '900000' },
  'momo-missouri': { lat: '39.4500', lon: '-91.0500', z: '700000' },
  'woodbooger-virginia': { lat: '36.9300', lon: '-82.6300', z: '700000' },
  'urayuli-alaska': { lat: '61.5000', lon: '-159.0000', z: '2600000' },
  'yeti-himalayas': { lat: '28.0000', lon: '86.9000', z: '2200000' },
  'yeren-china': { lat: '31.7000', lon: '110.3000', z: '1800000' },
  'orang-pendek-sumatra': { lat: '-2.0000', lon: '101.4000', z: '1600000' },
  'hibagon-japan': { lat: '35.0700', lon: '133.0500', z: '1100000' },
  'almas-mongolia-central-asia': { lat: '45.5000', lon: '98.0000', z: '3200000' },
  'almasty-caucasus': { lat: '43.3000', lon: '43.0000', z: '1600000' },
  'chuchunya-siberia': { lat: '64.0000', lon: '135.0000', z: '3800000' },
  'nguoi-rung-vietnam': { lat: '14.5000', lon: '108.0000', z: '1600000' },
  'barmanu-pakistan': { lat: '35.8000', lon: '71.8000', z: '1400000' },
  'mande-burung-india': { lat: '25.5000', lon: '90.8000', z: '1200000' },
  'nittaewo-sri-lanka': { lat: '7.5000', lon: '80.7000', z: '900000' },
  'yowie-australia': { lat: '-33.7000', lon: '150.3000', z: '1800000' },
  'maero-new-zealand': { lat: '-42.5000', lon: '171.8000', z: '1400000' },
};

/**
 * Fallback layer-key inference from slug/title when not in explicit table.
 */
export function inferBuiltinLayerKey(slug, title = '', domain = '') {
  const s = String(slug || '').toLowerCase();
  if (BUILTIN_BY_SLUG[s]) {
    const k = BUILTIN_BY_SLUG[s];
    if (BIGFOOT_ONLY_KEYS.has(k) && domain && domain !== 'globalbigfootsightings.app') {
      return k.startsWith('cr') ? 'bigfoot' : null;
    }
    return k;
  }
  const t = s + ' ' + String(title || '').toLowerCase();
  if (/\b(bigfoot|sasquatch)\b/.test(t) && !/\bexodus\b/.test(t)) return 'bigfoot';
  if (/\bearthquakes?|usgs\b/.test(t)) return 'quakes';
  if (/\bmaritime|ships?|ais\b/.test(t)) return 'ships';
  if (/\binternet outage/.test(t)) return 'inetglobal';
  if (/\bair traffic|ads-b|aircraft\b/.test(t)) return 'aircraft';
  if (/\bsatellites?\b/.test(t)) return 'sats';
  if (/\bvolcan/.test(t)) return 'volcanoes';
  if (/\bwildfire/.test(t)) return 'wildfires';
  if (/\bhurricane/.test(t)) return 'hurricanes';
  if (/\btsunami/.test(t)) return 'tsunami';
  if (/\bmeshtastic|meshcore\b/.test(t)) return 'mesh';
  if (/\bfaa\b/.test(t)) return 'delays';
  return null;
}

/**
 * Normalize & fix a single wiki reference globe URL.
 */
export function resolveWikiReference({ slug, title = '', uri = '', domain = '', linkTitle = '' }) {
  const s = String(slug || '').toLowerCase();
  let parsed;
  try {
    parsed = new URL(uri);
  } catch {
    return null;
  }
  let appDomain = (domain || parsed.hostname || '').toLowerCase();
  const params = new URLSearchParams(parsed.search);
  let changed = false;
  let reason = '';
  let captureMode = 'url';
  let toggleKey = '';

  // 0. Rewrite misrouted cross-domain references to the app that actually renders them.
  const mappedKey = BUILTIN_BY_SLUG[s];
  if (mappedKey && mappedKey.startsWith('cr') && appDomain === 'globalstatus.app') {
    appDomain = 'globalbigfootsightings.app';
    params.set('on', mappedKey);
    changed = true;
    reason = 'redirect_cryptid_to_bigfoot_app';
  } else if (s === 'flat-earth-azimuthal-view' && appDomain === 'globalstatus.app' && params.get('flat') === '1') {
    appDomain = 'noglobe.app';
    changed = true;
    reason = 'redirect_flat_earth_to_noglobe';
  } else if (s === 'bigfoot-sightings' && appDomain === 'globalbiblehistory.app') {
    appDomain = 'globalbigfootsightings.app';
    params.set('on', 'bigfoot');
    changed = true;
    reason = 'redirect_bigfoot_from_bible_app';
  } else if ((s === 'exodus-route-traditional-sites' || s === 'exodus-routes') && appDomain === 'globalbigfootsightings.app') {
    appDomain = 'globalbiblehistory.app';
    changed = true;
    reason = 'redirect_exodus_from_bigfoot_app';
  }

  // 1. Fix Bigfoot Sightings wrongly pointing at Exodus route.
  const onRaw = params.get('on') || '';
  const onParts = onRaw ? onRaw.split(',').map((x) => x.trim()).filter(Boolean) : [];
  if (onParts.includes('x:cp-exodus-route-traditional-sites') && /bigfoot|sasquatch/i.test(s + ' ' + title)) {
    const fixed = onParts.filter((x) => x !== 'x:cp-exodus-route-traditional-sites');
    if (!fixed.includes('bigfoot')) fixed.push('bigfoot');
    params.set('on', fixed.join(','));
    changed = true;
    reason = 'fixed_bigfoot_exodus_bug';
  }

  // 2. Passive SDR RF map layers (never starts hardware radio).
  if (SDR_TOGGLE_BY_SLUG[s] && appDomain === 'sdr-mesh.app') {
    captureMode = 'sdr_toggle';
    toggleKey = SDR_TOGGLE_BY_SLUG[s];
    params.set('sdr', toggleKey);
    if (params.has('on')) {
      const cleaned = (params.get('on') || '').split(',').filter((x) => !['hfspots', 'repeaters', 'rfcov'].includes(x));
      if (cleaned.length) params.set('on', cleaned.join(','));
      else params.delete('on');
    }
    changed = true;
    reason = reason || 'sdr_deep_link';
  }
  // 3. Passive simulators open directly via sim=<id>.
  else if (SIM_TOGGLE_BY_SLUG[s] && appDomain === 'globalsims.app') {
    captureMode = 'sim_toggle';
    toggleKey = SIM_TOGGLE_BY_SLUG[s];
    params.set('sim', toggleKey);
    changed = true;
    reason = reason || 'sim_deep_link';
  }
  // 4. Bare /globe links: infer built-in layer + optional camera hint.
  else if (!params.get('on') && parsed.pathname.replace(/\/$/, '') === '/globe') {
    const builtin = inferBuiltinLayerKey(s, title, appDomain);
    if (builtin) {
      params.set('on', builtin);
      changed = true;
      reason = reason || 'mapped_bare_to_builtin';
    }
    if (s === 'flat-earth-azimuthal-view') {
      if (appDomain === 'noglobe.app' && params.get('flat') !== '1') {
        params.set('flat', '1');
        changed = true;
      } else if (appDomain === 'globalstatus.app' && !params.get('on')) {
        params.set('flat', '1');
        changed = true;
        reason = 'flat_earth_param';
      }
    }
    const cam = CAMERA_BY_SLUG[s];
    if (cam) {
      for (const [k, v] of Object.entries(cam)) {
        if (!params.has(k)) {
          params.set(k, v);
          changed = true;
        }
      }
    }
    if (s === 'live-cameras' && !params.get('on')) {
      captureMode = 'cam_toggle';
      toggleKey = 'livecams';
      reason = 'live_cameras_toggle';
    }
  }

  // Strip Retail & Grocery keys removed in PR #518.
  const REMOVED_KEYS = new Set(['x:walmart', 'x:lowes', 'x:kroger', 'x:target']);
  if (params.has('on')) {
    const kept = (params.get('on') || '').split(',').map((x) => x.trim()).filter((x) => x && !REMOVED_KEYS.has(x));
    if (kept.length) params.set('on', kept.join(','));
    else { params.delete('on'); changed = true; reason = reason || 'removed_retail_layer'; }
  }
  // Fill known Bible History & Live Cameras deep links when still bare.
  const EXTRA_BY_SLUG = {
    'live-cameras': { dom: 'globalstatus.app', on: 'c:ushighways' },
    '3d-landmarks': { dom: 'globalbiblehistory.app', on: 'x:ba-3d-landmarks' },
    'play-timeline': { dom: 'globalbiblehistory.app', on: 'x:bt-timeline' },
    'tribe-heraldry': { dom: 'globalbiblehistory.app', on: 'x:bm-tribes-heraldry' },
    'jesus': { dom: 'globalbiblehistory.app', on: 'x:bf-jesus' },
    'church-history': { dom: 'globalbiblehistory.app', on: 'x:bch-early-church-councils,x:bch-medieval-pre-reformers,x:bch-modern-church,x:bch-reformation-missions' },
  };
  if (EXTRA_BY_SLUG[s] && appDomain === EXTRA_BY_SLUG[s].dom && !params.get('on')) {
    params.set('on', EXTRA_BY_SLUG[s].on);
    changed = true;
    reason = reason || 'mapped_known_extra';
  }
  if (s === 'intertestamental-judea' && !params.get('lat')) {
    params.set('lat', '31.7683');
    params.set('lon', '35.2137');
    params.set('z', '450000');
    changed = true;
  }

  // Canonicalize parameter order so identical views dedupe reliably.
  const ordered = new URLSearchParams();
  for (const k of ['flat', 'lat', 'lon', 'z', 'hd', 'pt', 'on', 'sim', 'sdr', 'pin']) {
    if (params.has(k)) {
      let val = params.get(k);
      if ((k === 'on' || k === 'sdr') && val) {
        val = [...new Set(val.split(',').map((x) => x.trim()).filter(Boolean))].sort().join(',');
      }
      if (val) ordered.set(k, val);
    }
  }
  for (const [k, v] of params.entries()) {
    if (!ordered.has(k) && k !== 'embed' && k !== 'splash' && k !== 'welcome') ordered.set(k, v);
  }
  ordered.set('splash', '0');
  ordered.set('welcome', '0');

  const fmtQs = (sp) => [...sp.entries()].map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v).replace(/%3A/gi, ':').replace(/%2C/gi, ',')).join('&');
  const qs = fmtQs(ordered);
  const globeUrl = 'https://' + appDomain + '/globe' + (qs ? '?' + qs : '');

  const DOMAIN_LABELS = {
    'globalstatus.app': 'Global Status',
    'noglobe.app': 'No Globe',
    'quietearth.app': 'Quiet Earth',
    'sdr-mesh.app': 'SDR Mesh',
    'globalsims.app': 'Global Sims',
    'globalhistory.app': 'Global History',
    'globalwarhistory.app': 'Global War History',
    'globalbiblehistory.app': 'Global Bible History',
    'globalbigfootsightings.app': 'Global Bigfoot Sightings',
  };
  let fixedLinkTitle = linkTitle || ('Open on ' + (DOMAIN_LABELS[appDomain] || appDomain));
  if (DOMAIN_LABELS[appDomain]) {
    fixedLinkTitle = fixedLinkTitle.replace(/(\bon\s+)(Global Status|No Globe|Quiet Earth|SDR Mesh|Global Sims|Global History|Global War History|Global Bible History|Global Bigfoot Sightings)\s*$/i, '$1' + DOMAIN_LABELS[appDomain]);
  }

  // Capture URL adds embed=1 so intro splash skips cleanly.
  const capParams = new URLSearchParams(ordered);
  capParams.set('embed', '1');
  const captureUrl = 'https://' + appDomain + '/globe?' + fmtQs(capParams);

  // Dedupe key hashes normalized app + query + capture mode + toggle key.
  const keyMaterial = captureUrl + '|' + captureMode + '|' + toggleKey;
  const captureKey = crypto.createHash('sha256').update(keyMaterial).digest('hex').slice(0, 20);

  return {
    wiki_slug: s,
    app_domain: appDomain,
    globe_url: globeUrl,
    original_url: uri,
    capture_url: captureUrl,
    capture_mode: captureMode,
    toggle_key: toggleKey,
    capture_key: captureKey,
    link_title: fixedLinkTitle,
    changed,
    reason,
  };
}

/**
 * Prevent digest.mjs from attaching cp-exodus-route-traditional-sites to non-Exodus
 * entries (e.g. Bigfoot Sightings) and fill in built-in keys when known.
 */
export function sanitizeLayerKeysForEntry(slug, title, layerKeys, domain = '') {
  const s = String(slug || '').toLowerCase();
  const t = s + ' ' + String(title || '').toLowerCase();
  const keys = Array.isArray(layerKeys) ? layerKeys.filter(Boolean) : [];
  let filtered = keys;
  if (/bigfoot|sasquatch/.test(t) && !/exodus/.test(t)) {
    filtered = filtered.filter((k) => !/cp-exodus/i.test(k));
    if (!filtered.length) filtered = ['bigfoot'];
  }
  if (!filtered.length) {
    const inferred = inferBuiltinLayerKey(s, title, domain);
    if (inferred) filtered = [inferred];
  }
  return [...new Set(filtered)];
}
