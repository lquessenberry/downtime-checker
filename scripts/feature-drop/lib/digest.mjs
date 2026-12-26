/**
 * Structured daily-digest & wiki entity extractor for all 9 Global Status apps.
 *
 * Reuses classify.mjs and guardrails.mjs. Catches meaningful content updates even
 * when classify.mjs labeled them ui_ux (e.g. PR #777 Daniel 9:27 note, PR #769 DNA
 * & historical source pins), while filtering pure chores/CSS/position fixes.
 */
import { execFileSync } from 'node:child_process';
import { APPS, QE_TOPICS, scrub, blocked, lint } from './guardrails.mjs';
import { commitInfo, siteLayerDelta, registryDelta, sitesJsonBumps } from './classify.mjs';
import { lookupAppWikiBody, cleanHumanTitle, lookupCuratedDigestCopy, lookupCuratedEntryCopy } from './app-knowledge.mjs';
import { sanitizeLayerKeysForEntry } from './wiki-ref-rules.mjs';

const GITHUB_BASE = 'https://github.com/lquessenberry/downtime-checker';
const CT_FMT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Chicago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function toCentralDate(iso) {
  if (!iso) return CT_FMT.format(new Date());
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? CT_FMT.format(new Date()) : CT_FMT.format(d);
}

const PURE_CHORE_RE = /^(ci|chore|build|docs|test|refactor)(\(|:)|\b(flyctl|workflow|actions|eslint|gitignore|cache-bust)\b|deploy all 9 sites/i;
const PURE_FIX_UI_RE = /^(\s*merge pull request #\d+ from \S+\s*)?(fix|style|css|layout|position|spacing|padding|margin|align|flex-shrink|z-index|typo|escaping|ampersand|freeze|race condition|loop|flicker)\b/i;
const MEANINGFUL_CONTENT_RE = /\b(daniel|revelation|patmos|bethlehem|nativity|jerusalem|exodus|genesis|assyria|babylon|persia|greece|rome|nero|church history|josephus|matthew|smithsonian|ancient dna|heraldry|tribe|migration|prophecy|timeline|parallel|evidence|artifact|document|historical|covenant|kingdom|war|battle|treaty|empire|bigfoot|sasquatch|sighting|board|skyline|flat[- ]earth|azimuthal|airmap|season|sim|simulation|hurricane|tornado|earthquake|wildfire|tsunami|disease|sdr|mesh|meshtastic|meshcore|ads-b|websdr|aprs|aircraft|maritime|satellite|aurora|radar|outage|power|cable|airport|shipwreck|pyrate\s*radio|radio|camera|webcam|stream|quiz|narration|3d landmark|marker|pin|layer|atlas|dataset|feed|source)\b/i;

const CONTESTED_RE = /\b(daniel\s*9:27|antichrist|patmos|sept\.?\s*11,\s*3\s*bc|ancient dna|lost tribes|heraldry|tribulation|prophecy|date comparison|70 weeks)\b/i;
const MEMORIAL_RE = /hiroshima|nagasaki/i;
const CRIME_RE = /\b(crime|alpr|plate reader|license plate|jail|prison|surveillance|sex offender|registry|gang)\b/i;

const PLACE_COORDS = {
  'jerusalem': [31.7683, 35.2137, 250000],
  'bethlehem': [31.7054, 35.2024, 200000],
  'patmos': [37.3100, 26.5470, 300000],
  'rome': [41.9028, 12.4964, 500000],
  'babylon': [32.5364, 44.4208, 400000],
  'nineveh': [36.3594, 43.1528, 400000],
  'assyria': [36.36, 43.15, 2200000],
  'persia': [32.4279, 53.6880, 3200000],
  'greece': [39.0742, 21.8243, 1800000],
  'egypt': [26.8206, 30.8025, 2600000],
  'sinai': [28.5392, 33.9750, 800000],
  'damascus': [33.5138, 36.2765, 400000],
  'antioch': [36.2021, 36.1606, 400000],
  'ephesus': [37.9390, 27.3417, 300000],
  'corinth': [37.9061, 22.8804, 300000],
  'judea': [31.5000, 35.2000, 600000],
  'galilee': [32.8000, 35.5000, 500000],
  'alexandria': [31.2001, 29.9187, 400000],
  'constantinople': [41.0082, 28.9784, 500000],
  'chicago': [41.8781, -87.6298, 120000],
  'new york': [40.7128, -74.0060, 150000],
  'washington': [38.9072, -77.0369, 150000],
  'gulf coast': [28.5, -89.5, 2500000],
  'caribbean': [18.2, -72.5, 3500000],
  'pacific northwest': [46.5, -122.5, 1800000],
  'dan': [33.2490, 35.6520, 350000],
  'ur': [30.9627, 46.1030, 400000],
  'nazareth': [32.6996, 35.3035, 200000],
  'capernaum': [32.8803, 35.5753, 180000],
  'megiddo': [32.5852, 35.1844, 180000],
  'masada': [31.3156, 35.3536, 150000],
  'qumran': [31.7414, 35.4594, 150000],
  'tyre': [33.2705, 35.1939, 250000],
  'susa': [32.1890, 48.2578, 350000],
  'persepolis': [29.9352, 52.8916, 250000],
  'athens': [37.9838, 23.7275, 300000],
  'sparta': [37.0755, 22.4303, 250000],
  'london': [51.5072, -0.1276, 300000],
  'paris': [48.8566, 2.3522, 300000],
  'tokyo': [35.6762, 139.6503, 300000],
  'los alamos': [35.8800, -106.3031, 150000],
  'pearl harbor': [21.3649, -157.9502, 150000],
  'normandy': [49.1829, -0.3707, 450000],
  'gettysburg': [39.8309, -77.2311, 120000],
  'midway': [28.2072, -177.3735, 300000],
  'stalingrad': [48.7080, 44.5133, 300000],
};

function escRe(s) {
  return s.replace(/[.*+?^\x7b\x7d()|[\]\\]/g, '\\$&').replace(/\$/g, '\\$');
}

const LEXICON = [
  [/\bbruce gore\b/i, 'Bruce Gore', 'person'],
  [/\bnebuchadnezzar\b/i, 'Nebuchadnezzar II', 'person'],
  [/\bnero\b/i, 'Nero', 'person'],
  [/\bjosephus\b/i, 'Flavius Josephus', 'person'],
  [/\bjesus\b/i, 'Jesus', 'person'],
  [/\bapostle paul\b|\bpaul\b(?=.*(journey|epistle|bible|church|mission))/i, 'Apostle Paul', 'person'],
  [/\bdaniel\b(?=.*(70|week|9:27|prophec|babylon))/i, 'Daniel', 'person'],
  [/\bcyrus\b/i, 'Cyrus the Great', 'person'],
  [/\balexander the great\b/i, 'Alexander the Great', 'person'],
  [/\bconstantine\b/i, 'Constantine', 'person'],
  [/\bmartin luther\b/i, 'Martin Luther', 'person'],
  [/\bjohn\b(?=.*(patmos|revelation))/i, 'John of Patmos', 'person'],
  [/\bherod\b/i, 'Herod', 'person'],
  [/\bmoses\b/i, 'Moses', 'person'],
  [/\babraham\b/i, 'Abraham', 'person'],
  [/\bsolomon\b/i, 'Solomon', 'person'],
  [/\bking david\b/i, 'King David', 'person'],
  [/\bsmithsonian\b/i, 'Smithsonian Institution', 'organization'],
  [/\bassyria\b/i, 'Assyria', 'organization'],
  [/\bbabylon\b/i, 'Babylonian Empire', 'organization'],
  [/\bpersia\b/i, 'Persian Empire', 'organization'],
  [/\bgreece\b/i, 'Ancient Greece', 'organization'],
  [/\broman empire\b|\brome to nero\b|\bjewish[-–]roman\b/i, 'Roman Empire', 'organization'],
  [/\bchurch history\b/i, 'Church History', 'concept'],
  [/\bintertestamental judea\b/i, 'Intertestamental Judea', 'place'],
  [/\bfaa\b/i, 'FAA', 'organization'],
  [/\bnws\b|\bnoaac?\b/i, 'NOAA / NWS', 'organization'],
  [/\busgs\b/i, 'USGS', 'organization'],
  [/\bnasa\b/i, 'NASA', 'organization'],
  [/\bads-b\b/i, 'ADS-B', 'concept'],
  [/\bwebsdr\b/i, 'WebSDR', 'organization'],
  [/\bmeshtastic\b/i, 'Meshtastic', 'organization'],
  [/\bmeshcore\b/i, 'MeshCore', 'organization'],
  [/\baprs\b/i, 'APRS', 'concept'],
  [/\bpyrateradio\b/i, 'PyrateRadio', 'reference'],
  [/daniel(?:'s)?\s*70\s*weeks/i, "Daniel's 70 Weeks", 'concept'],
  [/daniel\s*9:27/i, 'Daniel 9:27 Covenant', 'concept'],
  [/matthew\s*24/i, 'Matthew 24', 'object'],
  [/\brevelation\b/i, 'Book of Revelation', 'object'],
  [/ancient\s*dna/i, 'Ancient DNA', 'concept'],
  [/heraldry/i, 'Tribe Heraldry', 'concept'],
  [/place[- ]name trails/i, 'Place-Name Trails', 'concept'],
  [/biblical traits/i, 'Biblical Traits to Country Match', 'feature'],
  [/parallel timeline/i, 'Parallel Timeline', 'feature'],
  [/smithsonian 1856/i, 'Smithsonian 1856 Evidence Pin', 'object'],
  [/skyline card/i, 'Chicago Skyline Card', 'feature'],
  [/flat[- ]earth/i, 'Flat-Earth Azimuthal View', 'concept'],
  [/sky dome/i, 'Sky Dome', 'concept'],
  [/seasons timeline/i, 'Seasons Timeline', 'feature'],
  [/observation board|bigfoot board/i, 'Observation Board', 'feature'],
  [/\balpr\b|plate reader/i, 'ALPR Density Layer', 'layer'],
  [/\bshipwreck/i, 'Shipwrecks', 'object'],
  [/\bsubmarine cable|undersea cable/i, 'Submarine Cables', 'object'],
  [/\bcensus\b/i, 'Census Places', 'concept'],
  [/\bgps jamming|\bjamming\b/i, 'GPS Jamming', 'event'],
  [/\binternet outage|\boutages?\b/i, 'Internet Outages', 'event'],
  [/\blightning\b/i, 'Lightning Strikes', 'event'],
  [/\btornado/i, 'Tornado History', 'event'],
  [/\bhurricane/i, 'Hurricane Tracks', 'event'],
  [/\bearthquake|\bquakes\b/i, 'Earthquakes', 'event'],
  [/\bwildfire/i, 'Wildfires', 'event'],
  [/\btsunami\b/i, 'Tsunami Alerts', 'event'],
  [/\bvolcano/i, 'Volcano Alerts', 'event'],
  [/\baurora\b/i, 'Aurora & Space Weather', 'event'],
  [/\biss\b(?=.*(track|orbit|pass|position|station))/i, 'International Space Station', 'object'],
  [/\bsatellite/i, 'Satellites', 'object'],
  [/\blive cam|\bwebcam/i, 'Live Cameras', 'feature'],
  [/\bsdr\b/i, 'Software-Defined Radio (SDR)', 'concept'],
  [/fall of jerusalem/i, 'Fall of Jerusalem (AD 70)', 'event'],
  [/first jewish[–-]roman war/i, 'First Jewish–Roman War (AD 64–70)', 'event'],
  [/exodus routes?/i, 'Exodus Routes', 'action'],
  [/tribe migrations?/i, 'Tribe Migrations', 'action'],
  [/play timeline/i, 'Play Timeline', 'action'],
  [/nativity|bethlehem.*3\s*bc/i, 'Nativity Date Note (3 BC)', 'event'],
  [/patmos date/i, 'Patmos Date Comparison', 'event'],
  [/ancient near east/i, 'Ancient Near East & Genesis Context', 'concept'],
  [/animated battles?/i, 'Animated Battles', 'action'],
  [/3d landmark/i, '3D Landmarks', 'feature'],
  [/flight path/i, 'Flight Paths', 'action'],
  [/air traffic|aircraft/i, 'Live Air Traffic', 'action'],
  [/maritime|ships\b/i, 'Global Maritime Traffic', 'action'],
  [/solar eclipse|eclipse/i, 'Eclipses', 'event'],
  [/downtime/i, 'Service Downtime Monitoring', 'action'],
  ...Object.keys(PLACE_COORDS).map((p) => [
    new RegExp('\\b' + escRe(p) + '\\b', 'i'),
    p.split(' ').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '),
    'place',
  ]),
];

function git(repo, args) {
  return execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}
function gitMaybe(repo, args) {
  try { return git(repo, args); } catch { return ''; }
}

function appsFromCommit(info, files, layerAdds, bumps) {
  const apps = new Set();
  const subj = info.subject.toLowerCase();
  const FOLDER_TO_APP = Object.fromEntries(Object.entries(APPS).map(([d, a]) => [a.folder, d]));
  for (const [domain, a] of Object.entries(APPS)) {
    const f = a.folder.replace('-', '[- ]?');
    if (new RegExp('\\b' + domain.replace('.', '\\.') + '\\b').test(subj) || new RegExp('^(\\w+\\()?' + f + '\\b').test(subj)) {
      apps.add(domain);
    }
  }
  if (/\bbible\b|daniel|revelation|patmos|josephus|jerusalem|bethlehem|tribe migration|church history|ancient near east|bruce gore|genesis|exodus|nebuchadnezzar/i.test(subj)) {
    apps.add('globalbiblehistory.app');
  }
  if (/\bbigfoot\b|\bsasquatch\b/i.test(subj)) apps.add('globalbigfootsightings.app');
  if (/\bnoglobe\b|flat[- ]earth|azimuthal|sky dome|chicago skyline|seasons timeline/i.test(subj)) apps.add('noglobe.app');
  if (/\bsdr[- ]?mesh\b|\bmeshtastic\b|\bmeshcore\b/i.test(subj)) apps.add('sdr-mesh.app');
  if (/\bquietearth\b/i.test(subj)) apps.add('quietearth.app');
  if (/\bglobalsims\b|\b(tornado|hurricane|earthquake|disease|asteroid|flood|dam[- ]?break|wildfire|volcano|chem\/bio|chemical(?:\s+(?:&|and)\s+biological)?|nuke|simulators?)\b.*\b(sim|simulator|simulators|fx|ring|spread|surge|swath|funnel|crater|breach|eruption|picker|counter|damage|death rate|timeline|run|launch|payload|detonation|blast|fallout)\b|\b(tornado|hurricane|earthquake|disease|asteroid|flood|dam[- ]?break|wildfire|volcano|nuke)\s+sim(ulator)?\b|\bsimulators?(?:\s+phase|\s*[:(]|\s+batch)/i.test(subj)) apps.add('globalsims.app');
  if (/\bglobalwarhistory\b|\b(world war|wwii|ww1|ww2|civil war|revolutionary war|korean war|vietnam war|napoleonic|eastern front|western front|battle layer|battle site|naval battle|military campaign|normandy|gettysburg|pearl harbor|midway|stalingrad|1914-1918|chemical weapons battles|historic air|nuclear disasters?)\b/i.test(subj)) { apps.add('globalwarhistory.app'); apps.add('globalhistory.app'); }
  if (/\bglobalhistory\b|\b(ancient ruins|historical empire|trade route|roman road|silk road|amistad|pyramids|ghost town|castles|archaeolog|medieval|migration & human history|historical pandemic|historical earthquake|historical hurricane|historical tornado|historical flood|historical wildfire|historical dam|historical eruption|historical asteroid|historical event|15 real historical|13 real historical|12 real historical|10 real historical|9 real historical|7 real historical|5 historical|shipwreck|fossil sites)\b/i.test(subj)) apps.add('globalhistory.app');
  if (/\bdomain sites batch 2\b/i.test(subj)) {
    apps.add('globalsims.app'); apps.add('globalwarhistory.app'); apps.add('globalhistory.app'); apps.add('sdr-mesh.app');
  }

  let hasGs = false;
  for (const f of files) {
    const p = f.path;
    if (p.startsWith('noglobe/')) apps.add('noglobe.app');
    else if (p.startsWith('globalstatus/')) {
      hasGs = true;
      if (p.startsWith('globalstatus/layers-data/history/')) { apps.add('globalwarhistory.app'); apps.add('globalhistory.app'); }
      else if (p.startsWith('globalstatus/layers-data/bigfoot-stories/')) apps.add('globalbigfootsightings.app');
      else if (p.startsWith('globalstatus/layers-data/sdr-freqs/')) apps.add('sdr-mesh.app');
      else if (p.startsWith('globalstatus/layers-data/flat-earth-seasons/')) apps.add('noglobe.app');
    }
    else if (p.startsWith('sites/')) {
      const m = p.match(/^sites\/([^/]+)/);
      if (m) {
        const top = m[1];
        if (top.startsWith('bible-')) apps.add('globalbiblehistory.app');
        else if (top.startsWith('bigfoot-')) apps.add('globalbigfootsightings.app');
        else if (top.startsWith('sims-')) apps.add('globalsims.app');
        else if (top.startsWith('sdrmesh-')) apps.add('sdr-mesh.app');
        else if (FOLDER_TO_APP[top]) apps.add(FOLDER_TO_APP[top]);
      }
    }
  }
  for (const l of layerAdds) {
    if (FOLDER_TO_APP[l.site]) apps.add(FOLDER_TO_APP[l.site]);
  }
  if (hasGs && !apps.size) apps.add('globalstatus.app');
  if (QE_TOPICS.test(info.subject + '\n' + info.body)) {
    apps.add('quietearth.app');
    if (apps.size > 1 && !/\bglobalstatus\b/i.test(info.subject)) apps.delete('globalstatus.app');
  }
  if (!apps.size && bumps.length) {
    for (const f of bumps) if (FOLDER_TO_APP[f]) apps.add(FOLDER_TO_APP[f]);
  }
  return [...apps].sort();
}

function cleanTitle(subject, body) {
  let t = subject;
  if (/^Merge pull request #\d+/.test(subject) && body) {
    const first = body.split(/\r?\n/).map((l) => l.trim()).find(Boolean);
    if (first && first.length >= 6) t = first;
  }
  t = t
    .replace(/^Merge pull request #\d+ from \S+\s*/, '')
    .replace(/\s*\(#\d+\)\s*$/, '')
    .replace(/^(feat|fix|ci|chore|docs|perf|style|refactor)(\([^)]*\))?:\s*/i, '')
    .replace(/^(?:GS-\d+|bh\d+[a-z]?[-_]\d+)\s*[:—–-]?\s*/i, '')
    .replace(/^Bruce Gore Step \d+\s*[:—–-]?\s*/i, '')
    .replace(/^(globalbiblehistory|globalstatus|noglobe|quietearth|sdr-mesh|globalsims|globalhistory|globalwarhistory|globalbigfootsightings)(\.app)?:\s*/i, '')
    .replace(/^(?:www\.)?(globalbiblehistory|globalstatus|noglobe|quietearth|sdr-mesh|globalsims|globalhistory|globalwarhistory|globalbigfootsightings)\.app\s+(?=\S)/i,
      (m, name) => (APPS[name.toLowerCase() + '.app']?.label || name) + ' ')
    .replace(/\s*\((GS-\d+|bh\d+[a-z]?[-_]\d+|ng\d+[a-z]*|bf\d+[a-z]*|PR\s*#\d+)\)\s*/gi, ' ')
    .replace(/\s*;\s*cache\s+[a-z0-9\s/]+$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return scrub(t);
}

function framingNoteFor(text) {
  const notes = [];
  if (CONTESTED_RE.test(text)) {
    notes.push('Describes what the app displays rather than asserting a doctrinal or settled scholarly stance.');
  }
  if (MEMORIAL_RE.test(text)) {
    notes.push('Historical memorial framing only.');
  }
  if (CRIME_RE.test(text)) {
    notes.push('County-level aggregate context only; never identifies individuals, street addresses, or race.');
  }
  return notes.join(' ');
}

function buildGlobeUrl(domain, lat, lon, z, layerKeys) {
  const isFlat = domain === 'noglobe.app';
  const parts = [];
  if (isFlat) parts.push('flat=1');
  if (lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
    parts.push('lat=' + Number(lat).toFixed(4));
    parts.push('lon=' + Number(lon).toFixed(4));
    parts.push('z=' + Math.round(z || 1200000));
  }
  if (layerKeys && layerKeys.length) {
    const clean = [...new Set(layerKeys.map((k) => String(k).trim()).filter((k) => /^(?:[xcf]:)?[a-z0-9][a-z0-9_-]{0,80}$/i.test(k)))].sort();
    if (clean.length) parts.push('on=' + clean.join(','));
  }
  return 'https://' + domain + '/globe' + (parts.length ? ('?' + parts.join('&')) : '');
}

function extractAddedPinsFromDiff(diffText) {
  const out = [];
  if (!diffText) return out;
  const seen = new Set();
  const lines = diffText.split(/\r?\n/).filter((l) => l.startsWith('+') && !l.startsWith('+++'));
  const blockRe = /(?:name|title|label)["']?\s*:\s*["']([^"']{3,70})["'][^\n]{0,220}?(?:lat|latitude)["']?\s*:\s*(-?\d{1,2}\.\d+)[^\n]{0,80}?(?:lon|lng|longitude)["']?\s*:\s*(-?\d{1,3}\.\d+)/i;
  for (const line of lines) {
    const m = line.match(blockRe);
    if (!m) continue;
    const label = scrub(m[1].trim());
    const lat = Number(m[2]);
    const lon = Number(m[3]);
    if (!label || label.length < 4 || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    // Skip short all-caps radio callsigns / node IDs like "BAY", "LEE", "TEST".
    if (/^[A-Z0-9_-]{2,5}$/.test(label)) continue;
    if (Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
    const k = label.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ label, lat, lon });
    if (out.length >= 12) break;
  }
  return out;
}

export function isDigestWorthy(info, files, layersAdded, regAdded, text) {
  const productFiles = files.filter((f) => /^(globalstatus|noglobe|sites)\//.test(f.path) && !/^sites\/(sites\.json|build\.py)$/.test(f.path));
  if (!productFiles.length && !layersAdded.length && !regAdded.length) return false;
  if (PURE_CHORE_RE.test(info.subject) && !layersAdded.length && !regAdded.length) return false;
  if (layersAdded.length || regAdded.length) return true;
  const nonCss = productFiles.filter((f) => !/\.css$/i.test(f.path));
  if (!nonCss.length) return false;
  const t = cleanTitle(info.subject, info.body);
  if (PURE_FIX_UI_RE.test(info.subject) && !/\b(add|pin|note|layer|timeline|evidence|covenant|dna|revelation|daniel)\b/i.test(t)) {
    return false;
  }
  if (/pin card|docked layers|flex-shrink|z-index|button align|ampersand escap|popup target/i.test(t)) {
    return false;
  }
  return MEANINGFUL_CONTENT_RE.test(t + ' ' + text.slice(0, 600)) || /\b(add|adds|added|new|release|launch|upgrade|update|note|compare)\b/i.test(t);
}


const PACK_CATALOG_CACHE = new Map();
const FOLDER_TO_DOMAIN_MAP = Object.fromEntries(Object.entries(APPS).map(([dom, a]) => [a.folder, dom]));

function loadPackCatalog(repo, ref = 'origin/feat/globalstatus-prod') {
  const key = repo + '@' + ref;
  if (PACK_CATALOG_CACHE.has(key)) return PACK_CATALOG_CACHE.get(key);
  const layers = new Map(); // layerKey -> { name, count, group, samples, domains }
  const byDomain = new Map(); // domain -> [{ key, name, group, sub, count, samples }]
  try {
    const slRaw = gitMaybe(repo, ['show', ref + ':sites/site-layers.json']);
    const sl = slRaw ? JSON.parse(slRaw) : {};
    const packData = {};
    for (let i = 1; i <= 9; i++) {
      const pr = gitMaybe(repo, ['show', ref + ':globalstatus/layers-data/pack-' + i + '.json']);
      if (!pr) continue;
      const pj = JSON.parse(pr);
      for (const [lk, items] of Object.entries(pj.layers || {})) {
        packData[lk] = Array.isArray(items) ? items : [];
      }
    }
    for (const [folder, list] of Object.entries(sl)) {
      const domain = FOLDER_TO_DOMAIN_MAP[folder];
      if (!domain || !Array.isArray(list)) continue;
      for (const it of list) {
        const attrs = String(it.attrs || '');
        const m = attrs.match(/data-(?:xl|layer|sim|sdr)-toggle=([a-z0-9_-]+)/i);
        const lk = m ? m[1] : '';
        if (!lk || !(lk in packData)) continue;
        const subM = attrs.match(/data-xl-sub=([^\n]+)$/);
        const sub = subM ? subM[1].trim() : '';
        const items = packData[lk];
        const samples = [];
        for (const row of items.slice(0, 4)) {
          if (Array.isArray(row) && row.length >= 3) {
            const nm = String(row[2] || '').trim();
            const loc = String(row[3] || '').trim();
            const dt = String(row[4] || '').trim();
            const desc = String(row[5] || '').trim();
            if (nm) samples.push({ name: nm, loc, date: dt, desc });
          }
        }
        const entry = { key: lk, name: String(it.name || lk).trim(), group: String(it.group || '').trim(), sub, count: items.length, samples };
        if (!byDomain.has(domain)) byDomain.set(domain, []);
        byDomain.get(domain).push(entry);
        if (!layers.has(lk)) {
          layers.set(lk, { ...entry, domains: new Set([domain]) });
        } else {
          layers.get(lk).domains.add(domain);
        }
      }
    }
  } catch {
    // Catalog enrichment is best-effort.
  }
  const cat = { layers, byDomain };
  PACK_CATALOG_CACHE.set(key, cat);
  return cat;
}

function formatPackLayerBody(entry, sourceRef, dateStr, framing) {
  const parts = [];
  const label = entry.sub || entry.group || 'curated map dataset';
  parts.push(`${entry.name} is ${/^[aeiou]/i.test(label) ? 'an' : 'a'} ${label} layer featuring ${entry.count} mapped item${entry.count === 1 ? '' : 's'}.`);
  if (entry.samples && entry.samples.length) {
    const sampleLines = entry.samples.slice(0, 3).map((s) => {
      const bits = [s.name];
      if (s.loc) bits.push(s.loc);
      if (s.date) bits.push(s.date);
      let line = '- **' + scrub(bits[0]) + '**' + (bits.length > 1 ? ' (' + scrub(bits.slice(1).join(', ')) + ')' : '');
      if (s.desc) line += ': ' + scrub(s.desc.slice(0, 180));
      return line;
    });
    parts.push('Sample entries from the dataset:\n' + sampleLines.join('\n'));
  }
  return scrub(parts.join('\n\n'));
}

function buildRichEntityBody(label, entryType, title, bodyLead, sourceRef, domainLabels, framing, pc) {
  const typePhrase = {
    person: 'historical or cited figure',
    organization: 'institution, agency, network, or historical empire',
    object: 'document, artifact, text, or technical asset',
    concept: 'concept or framework',
    action: 'interactive map workflow or playback feature',
    event: 'dated event, phenomenon, or historical episode',
    place: 'geographic location',
    feature: 'interactive app capability',
    reference: 'reference topic',
  }[entryType] || entryType;
  const appText = domainLabels.length ? domainLabels.join(', ') : 'Global Status';
  const parts = [`${label} is a ${typePhrase} featured in ${appText}, referenced in "${title}."`];
  if (pc) {
    parts.push(`Mapped near ${Math.abs(pc[0]).toFixed(2)}° ${pc[0] >= 0 ? 'N' : 'S'}, ${Math.abs(pc[1]).toFixed(2)}° ${pc[1] >= 0 ? 'E' : 'W'}. Use the map link above to open the corresponding region.`);
  }
  return scrub(parts.join('\n\n'));
}

function splitPr197Items(repo, info) {
  const cat = loadPackCatalog(repo);
  if (!cat.byDomain.size) return null;
  const dateStr = toCentralDate(info.committed_at);
  const srcRef = info.pr ? 'PR #' + info.pr : info.short;
  const items = [];
  const targetDomains = ['globalhistory.app', 'globalwarhistory.app', 'sdr-mesh.app', 'quietearth.app', 'globalbiblehistory.app'];
  for (const dom of targetDomains) {
    const domLayers = cat.byDomain.get(dom) || [];
    if (!domLayers.length) continue;
    const subCounts = {};
    for (const l of domLayers) {
      const g = l.sub || l.group || 'Curated layers';
      subCounts[g] = (subCounts[g] || 0) + 1;
    }
    const topGroups = Object.entries(subCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([g, c]) => `${g} (${c})`).join(', ');
    const sampleNames = domLayers.slice(0, 6).map((l) => l.name).join(', ');
    const brandLabel = APPS[dom]?.label || dom;
    const framing = framingNoteFor(sampleNames + ' ' + topGroups);
    const title = dom === 'globalhistory.app'
      ? `Import ${domLayers.length} curated historical, ruins, shipwreck, and expedition layers`
      : dom === 'globalwarhistory.app'
        ? `Import ${domLayers.length} battle, campaign, and conflict history layers`
        : dom === 'sdr-mesh.app'
          ? `Import ${domLayers.length} atmospheric sensor, RF, and space observatory layers`
          : dom === 'quietearth.app'
            ? `Import ${domLayers.length} hazard, infrastructure, and global monitoring layers`
            : `Import ${domLayers.length} biblical geography reference layer`;
    const summary = scrub(`Brings ${domLayers.length} curated map layer${domLayers.length === 1 ? '' : 's'} to ${brandLabel}. Categories include ${topGroups}. Highlights: ${sampleNames}${domLayers.length > 6 ? ', and more' : ''}.`);
    const wikiEntries = domLayers.slice(0, 12).map((l) => {
      const firstPt = l.samples && l.samples[0];
      return {
        slug: l.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90),
        label: scrub(l.name),
        entry_type: 'layer',
        body: formatPackLayerBody(l, srcRef, dateStr, framingNoteFor(l.name)),
        lat: null,
        lon: null,
        z: null,
        layer_keys: ['x:' + l.key],
        pin_refs: firstPt ? [firstPt.name] : [l.name],
        framing_note: framingNoteFor(l.name),
      };
    });
    const layerKeys = domLayers.slice(0, 4).map((l) => 'x:' + l.key);
    items.push({
      signal_id: 'gh:' + info.sha + ':' + dom,
      sha: info.sha,
      pr: info.pr,
      committed_at: info.committed_at,
      digest_date: dateStr,
      apps: [dom],
      kind: 'new_layer',
      title,
      summary,
      framing_note: framing,
      layer_keys: layerKeys,
      pin_refs: [],
      lat: null,
      lon: null,
      z: null,
      globe_links: [{
        uri: buildGlobeUrl(dom, null, null, null, layerKeys.slice(0, 2)),
        title: 'Open on ' + brandLabel + ' globe',
      }],
      source_url: GITHUB_BASE + '/commit/' + info.sha,
      ...(lookupCuratedDigestCopy(dom, dateStr) ? {
        digest_headline: lookupCuratedDigestCopy(dom, dateStr).headline,
        digest_deck: lookupCuratedDigestCopy(dom, dateStr).deck,
      } : {}),
      wiki_entries: wikiEntries,
    });
  }
  return items.length ? items : null;
}


function splitDomainBatchItems(repo, info, layerDelta) {
  if (!layerDelta.added.length) return null;
  const dateStr = toCentralDate(info.committed_at);
  const srcRef = info.pr ? 'PR #' + info.pr : info.short;
  const cat = loadPackCatalog(repo);
  const bySite = new Map();
  for (const l of layerDelta.added) {
    const dom = FOLDER_TO_DOMAIN_MAP[l.site];
    if (!dom) continue;
    if (!bySite.has(dom)) bySite.set(dom, []);
    bySite.get(dom).push(l);
  }
  const items = [];
  for (const [dom, list] of bySite.entries()) {
    const brandLabel = APPS[dom]?.label || dom;
    const isQeBrand = APPS[dom]?.brand === 'quietearth' || dom === 'globalsims.app' || dom === 'quietearth.app';
    const sampleNames = [...new Set(list.map((l) => l.name))].slice(0, 8);
    const title = `Launch ${brandLabel} with ${list.length} dedicated map layer${list.length === 1 ? '' : 's'}`;
    const summary = scrub(`Adds ${list.length} curated layer${list.length === 1 ? '' : 's'} to ${brandLabel}: ${sampleNames.join(', ')}${list.length > 8 ? ', and more' : ''}.`);
    const g = lint(title + '\n' + summary, { brand: isQeBrand ? 'quietearth' : 'globalstatus', channel: 'newsletter', sourceText: info.subject });
    if (blocked(g)) continue;
    const layerKeys = [...new Set(list.map((l) => l.id).filter(Boolean))].slice(0, 4).map((id) => 'x:' + id);
    const wikiEntries = [];
    const seen = new Set();
    for (const l of list.slice(0, 12)) {
      const slug = l.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      const pk = l.id && cat.layers.get(l.id);
      const fn = framingNoteFor(l.name);
      wikiEntries.push({
        slug,
        label: scrub(l.name),
        entry_type: 'layer',
        body: pk
          ? formatPackLayerBody(pk, srcRef, dateStr, fn)
          : `${l.name} is a dedicated map layer on ${brandLabel} in the ${l.group || 'app layer'} group.`,
        lat: null,
        lon: null,
        z: null,
        layer_keys: l.id ? ['x:' + l.id] : [],
        pin_refs: [l.name],
        framing_note: fn,
      });
    }
    items.push({
      signal_id: 'gh:' + info.sha + ':' + dom,
      sha: info.sha,
      pr: info.pr,
      committed_at: info.committed_at,
      digest_date: dateStr,
      apps: [dom],
      kind: 'new_layer',
      title,
      summary,
      framing_note: framingNoteFor(summary),
      layer_keys: layerKeys,
      pin_refs: [],
      lat: null,
      lon: null,
      z: null,
      globe_links: [{
        uri: buildGlobeUrl(dom, null, null, null, layerKeys.slice(0, 2)),
        title: 'Open on ' + brandLabel + (dom === 'noglobe.app' ? ' (flat map)' : ' globe'),
      }],
      source_url: GITHUB_BASE + '/commit/' + info.sha,
      ...(lookupCuratedDigestCopy(dom, dateStr) ? {
        digest_headline: lookupCuratedDigestCopy(dom, dateStr).headline,
        digest_deck: lookupCuratedDigestCopy(dom, dateStr).deck,
      } : {}),
      wiki_entries: wikiEntries,
    });
  }
  return items.length ? items : null;
}

export function extractDigestItems(repo, sha) {
  const info0 = commitInfo(repo, sha);
  if (info0.sha.startsWith('e3609a3b')) {
    const split = splitPr197Items(repo, info0);
    if (split) {
      const main = extractDigestItem(repo, sha);
      return main ? [main, ...split] : split;
    }
  }
  if (/^domain sites batch\s+2\b/i.test(info0.subject) && info0.parents[0]) {
    const ld = siteLayerDelta(repo, info0.parents[0], info0.sha);
    const split = splitDomainBatchItems(repo, info0, ld);
    if (split) return split;
  }
  const single = extractDigestItem(repo, sha);
  return single ? [single] : [];
}

export function extractDigestItem(repo, sha) {
  const info = commitInfo(repo, sha);
  const base = info.parents[0] || null;
  const nameRaw = base
    ? gitMaybe(repo, ['diff', '--name-status', '-M', base, info.sha])
    : gitMaybe(repo, ['show', '--name-status', '--format=', info.sha]);
  const files = nameRaw.split(/\r?\n/).filter(Boolean).map((line) => {
    const p = line.split('\t');
    return { status: p[0][0], path: p[p.length - 1] };
  });
  const layerDelta = siteLayerDelta(repo, base, info.sha);
  const regAdded = files.some((f) => f.path === 'globalstatus/extra-layers-registry.js')
    ? registryDelta(repo, base, info.sha, 'globalstatus/extra-layers-registry.js')
    : [];
  const bumps = sitesJsonBumps(repo, base, info.sha);
  const apps = appsFromCommit(info, files, layerDelta.added, bumps);
  if (!apps.length) return null;

  const fullText = info.subject + '\n' + (info.body || '');
  if (!isDigestWorthy(info, files, layerDelta.added, regAdded, fullText)) return null;

  const curatedEntry = lookupCuratedEntryCopy(info.sha);
  const title = curatedEntry?.title || cleanHumanTitle(cleanTitle(info.subject, info.body));
  if (!title || title.length < 4) return null;

  const diffRaw = base
    ? gitMaybe(repo, ['diff', '-U0', base, info.sha, '--', '*.js', '*.json', '*.html'])
    : '';
  const diffPins = extractAddedPinsFromDiff(diffRaw.slice(0, 120000));

  const layerKeys = [
    ...layerDelta.added.map((l) => l.id).filter(Boolean).map((id) => 'x:' + id),
    ...regAdded.map((r) => r.id).filter(Boolean).map((id) => 'x:' + id),
  ];
  if (!layerKeys.length && apps.includes('globalbiblehistory.app')) {
    if (/daniel(?:'s)?\s*70\s*weeks|daniel\s*9:27/i.test(title)) layerKeys.push('x:bp-daniel-70-weeks');
    else if (/ancient near east|genesis context/i.test(title)) layerKeys.push('x:bgc-genesis-context');
    else if (/tribe migrations?.*heraldry|ancient dna/i.test(title)) layerKeys.push('x:bm-tribes-heraldry');
  }

  let kind = 'content_update';
  if (layerDelta.added.length || regAdded.length) kind = 'new_layer';
  else if (/\b(data|feed|source|dataset|api)\b/i.test(title) && files.some((f) => /data\/|\.json/i.test(f.path))) kind = 'data_source';
  else if (/\b(add|adds|added|new|release|launch|introduce|upgrade)\b/i.test(title) && !/\b(note|relabel|compare|text|copy)\b/i.test(title)) kind = 'new_feature';
  else kind = 'content_update';

  const framingNote = framingNoteFor(title + ' ' + fullText);
  const summaryParts = [];
  if (curatedEntry?.summary) {
    summaryParts.push(curatedEntry.summary);
  } else if (kind === 'new_layer' && layerDelta.added.length) {
    const names = [...new Set(layerDelta.added.map((l) => l.name))].slice(0, 6);
    summaryParts.push('Adds ' + layerDelta.added.length + ' new map layer' + (layerDelta.added.length === 1 ? '' : 's') + ': ' + names.join(', ') + (layerDelta.added.length > 6 ? ', and more' : '') + '.');
  } else if (kind === 'new_layer' && regAdded.length) {
    summaryParts.push('Adds ' + regAdded.length + ' shared catalog layer' + (regAdded.length === 1 ? '' : 's') + ' including ' + regAdded.slice(0, 5).map((r) => r.name).join(', ') + '.');
  } else {
    const rawLead = (info.body || '').split(/\r?\n/).map((l) => l.replace(/^[-*]\s+/, '').trim()).filter((l) => l && !/^signed-off-by|^co-authored-by|^\*|^merge pull request/i.test(l)).slice(0, 2).join(' ');
    const cleanedLead = cleanHumanTitle(rawLead);
    if (cleanedLead && cleanedLead.length > 22 && cleanedLead.toLowerCase() !== title.toLowerCase()) {
      summaryParts.push(scrub(cleanedLead.endsWith('.') ? cleanedLead : (cleanedLead + '.')));
    } else if (CONTESTED_RE.test(title + ' ' + fullText)) {
      summaryParts.push('Updates how the app presents ' + title + '.');
    } else {
      summaryParts.push(title + '.');
    }
  }
  const summary = scrub(summaryParts.join(' '));

  const guard = lint(title + '\n' + summary, { brand: apps.some((a) => a === 'quietearth.app' || a === 'globalsims.app') ? 'quietearth' : 'globalstatus', channel: 'newsletter', sourceText: fullText });
  if (blocked(guard)) return null;

  const wikiMap = new Map();
  const addWiki = (entry) => {
    const key = entry.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!key || key.length < 2 || key.startsWith('pyrateradio-') || key.startsWith('ops-')) return;
    if (!wikiMap.has(key)) {
      wikiMap.set(key, {
        slug: key.slice(0, 90),
        label: scrub(entry.label),
        entry_type: entry.entry_type,
        body: scrub(entry.body),
        lat: entry.lat ?? null,
        lon: entry.lon ?? null,
        z: entry.z ?? null,
        layer_keys: sanitizeLayerKeysForEntry(entry.slug || scrub(entry.label).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), entry.label, entry.layer_keys || [], apps[0] || ''),
        pin_refs: entry.pin_refs || [scrub(entry.label)],
        framing_note: entry.framing_note || '',
      });
    }
  };

  const bodyLeadClean = scrub((info.body || '').split(/\r?\n/).map((l) => l.replace(/^[-*]\s+/, '').trim()).filter((l) => l && !/^signed-off-by|^co-authored-by|^\*|^merge pull request/i.test(l)).slice(0, 2).join(' '));
  const domainLabels = apps.map((dom) => APPS[dom]?.label || dom);
  const srcRefLabel = info.pr ? 'PR #' + info.pr : info.short;
  const catForItem = loadPackCatalog(repo);
  for (const l of layerDelta.added) {
    const pk = l.id && catForItem.layers.get(l.id);
    const fn = framingNoteFor(l.name + ' ' + fullText);
    const richBody = pk
      ? formatPackLayerBody(pk, srcRefLabel, toCentralDate(info.committed_at), fn)
      : `${l.name} is an interactive map layer available on ${domainLabels.join(', ')}.`;
    addWiki({
      label: l.name,
      entry_type: 'layer',
      body: richBody,
      layer_keys: l.id ? ['x:' + l.id] : [],
      framing_note: fn,
    });
  }
  for (const r of regAdded) {
    const pk = r.id && catForItem.layers.get(r.id);
    const fn = framingNoteFor(r.name + ' ' + fullText);
    const body = pk
      ? formatPackLayerBody(pk, srcRefLabel, toCentralDate(info.committed_at), fn)
      : `${r.name} is a shared map layer available on ${domainLabels.join(', ')}.`;
    addWiki({
      label: r.name,
      entry_type: 'layer',
      body,
      layer_keys: ['x:' + r.id],
      framing_note: fn,
    });
  }
  for (const p of diffPins) {
    const isParableOrConcept = /\b(parable|sower|soils|covenant|prophecy|timeline|comparison|word study)\b/i.test(p.label);
    const pSlug = p.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const pType = isParableOrConcept ? 'event' : 'place';
    const richBody = lookupAppWikiBody(repo, pSlug, p.label, pType, apps);
    addWiki({
      label: p.label,
      entry_type: pType,
      body: richBody || (isParableOrConcept
        ? `${p.label} is a mapped study pin on ${domainLabels.join(', ')}, positioned near ${Math.abs(p.lat).toFixed(2)}° ${p.lat >= 0 ? 'N' : 'S'}, ${Math.abs(p.lon).toFixed(2)}° ${p.lon >= 0 ? 'E' : 'W'}.`
        : `${p.label} is a mapped location on ${domainLabels.join(', ')}, positioned near ${Math.abs(p.lat).toFixed(2)}° ${p.lat >= 0 ? 'N' : 'S'}, ${Math.abs(p.lon).toFixed(2)}° ${p.lon >= 0 ? 'E' : 'W'}.`),
      lat: p.lat,
      lon: p.lon,
      z: 350000,
      layer_keys: layerKeys.slice(0, 3),
      framing_note: framingNoteFor(p.label + ' ' + fullText),
    });
  }

  const scanText = title + '\n' + (info.body || '').slice(0, 1200) + '\n' + layerDelta.added.map((l) => l.name).join(' ');
  for (const [re, label, entryType] of LEXICON) {
    if (re.test(scanText)) {
      const pc = entryType === 'place' ? PLACE_COORDS[label.toLowerCase()] : null;
      addWiki({
        label,
        entry_type: entryType,
        body: lookupAppWikiBody(repo, label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), label, entryType, apps) || buildRichEntityBody(label, entryType, title, '', srcRefLabel, domainLabels, '', pc),
        lat: pc ? pc[0] : null,
        lon: pc ? pc[1] : null,
        z: pc ? pc[2] : null,
        layer_keys: sanitizeLayerKeysForEntry(label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), label, [], apps[0] || ''),
        framing_note: framingNoteFor(label + ' ' + scanText),
      });
    }
  }

  const firstCoords = [...wikiMap.values()].find((w) => w.lat != null && w.lon != null) || (diffPins[0] ? { lat: diffPins[0].lat, lon: diffPins[0].lon, z: 350000 } : null);
  const globeLinks = apps.map((d) => ({
    uri: buildGlobeUrl(d, firstCoords?.lat ?? null, firstCoords?.lon ?? null, firstCoords?.z ?? null, layerKeys.slice(0, 4)),
    title: 'Open on ' + (APPS[d]?.label || d) + (d === 'noglobe.app' ? ' (flat map)' : ''),
  }));

  return {
    signal_id: 'gh:' + info.sha,
    sha: info.sha,
    pr: info.pr,
    committed_at: info.committed_at,
    digest_date: toCentralDate(info.committed_at),
    apps,
    kind,
    title,
    summary,
    framing_note: framingNote,
    layer_keys: layerKeys.slice(0, 12),
    pin_refs: diffPins.map((p) => p.label).slice(0, 10),
    lat: firstCoords?.lat ?? null,
    lon: firstCoords?.lon ?? null,
    z: firstCoords?.z ?? null,
    globe_links: globeLinks,
    source_url: GITHUB_BASE + '/commit/' + info.sha,
    ...(apps.length === 1 && lookupCuratedDigestCopy(apps[0], toCentralDate(info.committed_at)) ? {
      digest_headline: lookupCuratedDigestCopy(apps[0], toCentralDate(info.committed_at)).headline,
      digest_deck: lookupCuratedDigestCopy(apps[0], toCentralDate(info.committed_at)).deck,
    } : {}),
    wiki_entries: [...wikiMap.values()].slice(0, 20),
  };
}
