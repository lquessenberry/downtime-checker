/**
 * Extracts grounded, reader-friendly wiki descriptions directly from the app's
 * own source files in the repo (gazetteer, revelation context, daniel-70-weeks,
 * church history, and pack catalogs). Zero invented facts.
 */
import { execFileSync } from 'node:child_process';

const CACHE = new Map();

function gitShow(repo, ref, relPath) {
  try {
    return execFileSync('git', ['-C', repo, 'show', ref + ':' + relPath], {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return '';
  }
}

// Concise, factual reference entries grounded directly in what each app displays.
// Interpretive positions are attributed naturally to the app.
const CURATED = {
  'patmos-date-comparison': {
    body: `The **Patmos Date Comparison** is a study note embedded on the Patmos pin inside **Global Bible History’s** **Revelation & First-Century Context (AD 65–96)** layer.

It compares two major evangelical and Reformed views on when the Apostle John wrote the Book of Revelation:
- **Early date (c. AD 65–66, Nero’s persecution):** highlighted in Bruce Gore’s lecture framing, noting references to a standing temple (Rev 11:1–2), Nero’s reign, and historical parallels with the First Jewish–Roman War.
- **Traditional late date (c. AD 95–96, Domitian’s reign):** citing early church testimony such as Irenaeus (*Against Heresies* 5.30.3) and conditions matching later imperial persecution.

The app displays both views side-by-side so readers can inspect the historical and biblical arguments behind each dating.`,
  },
  'olivet-discourse-fulfillment-comparison': {
    body: `The **Olivet Discourse Fulfillment Comparison** in **Global Bible History** pairs key passages from Jesus’s sermon on the Mount of Olives (Matthew 24, Mark 13, and Luke 21) alongside historical events documented between AD 30 and the destruction of Jerusalem in AD 70 by Flavius Josephus and Eusebius.

It lives inside the **Fall of Jerusalem** layer so visitors can inspect each biblical verse alongside the first-century historical timeline.`,
  },
  'patmos': {
    body: `Patmos is a small, rocky island in the Aegean Sea, about 60 km southwest of Ephesus, that Rome used as a place of exile. In the New Testament, the Apostle John describes being on Patmos "for the word of God, and for the testimony of Jesus Christ" when he received the visions of the Book of Revelation (Rev 1:9) and was instructed to send them to the seven churches of Asia.

In **Global Bible History**, Patmos anchors the **Revelation & First-Century Context (AD 65–96)** layer and serves as the starting point of the Patmos → Seven Churches mail circuit. The pin card pairs Scripture context with first-century Roman history and presents a side-by-side comparison of two major evangelical and Reformed datings of Revelation: the early date under Nero (c. AD 65–66) and the traditional late date under Domitian (c. AD 95–96).`,
  },
  'daniel-s-70-weeks': {
    body: `Daniel's 70 Weeks refers to the prophecy in Daniel 9:24–27 spanning "seventy weeks" (490 prophetic days), commonly read in historicist and day-for-a-year chronologies as 490 years.

In **Global Bible History**, the interactive **Daniel's 70 Weeks** layer animates this timeline from Artaxerxes's decree in 457 BC to AD 34 (7 weeks: 457–408 BC; 62 weeks: 408 BC–AD 27; 70th week: AD 27–34, centered on the AD 31 Cross), with routes linking Susa and Jerusalem. Because interpreters differ on how to calculate and apply the 70th week, the chart describes its timeline and Hebrew word-study notes as the reading presented in the app.`,
  },
  'daniel-9-27-covenant': {
    body: `Daniel 9:27 describes a figure who "shall confirm the covenant with many for one week" and "cause the sacrifice and the oblation to cease" in the midst of the week.

In **Global Bible History**, the Daniel's 70 Weeks chart presents the interpretation that the "He" in Daniel 9:27 refers to Jesus confirming the covenant at the start of His ministry (AD 27, dated to His baptism by John at the Jordan) and bringing temple sacrifice to fulfillment at the Cross (AD 31). It includes a Hebrew word study on *v'higbir berit larabbim*. Other theological traditions interpret this verse differently, including futurist readings that place the 70th week in the future.`,
  },
  'book-of-revelation': {
    body: `The Book of Revelation (the Apocalypse) is the final book of the New Testament, addressed to seven churches in the Roman province of Asia from exile on Patmos (Rev 1:1–11).

On **Global Bible History**, the **Revelation & First-Century Context (AD 65–96)** layer maps the island of Patmos, the seven churches (Ephesus, Smyrna, Pergamum, Thyatira, Sardis, Philadelphia, and Laodicea), the imperial post road connecting them, and key Roman-era sites including Rome, Jerusalem, Pella, and Masada. Each pin pairs biblical text with historical background and includes a comparison of Nero-era (c. AD 65–66) and Domitian-era (c. AD 95–96) datings.`,
  },
  'church-history': {
    body: `Church History traces the development of Christian communities, councils, monastic movements, the Reformation, global missions, and modern Bible translation from the end of the apostolic age to the present.

In **Global Bible History**, four dated layers organize this span across the globe: **Early Church, Fathers & Councils (AD 100–600)**, **Medieval Church, Monasteries & Pre-Reformers (AD 600–1500)**, **Reformation, Awakenings & Global Missions (AD 1500–1900)**, and **Modern Church, Bible Translation & Israel (AD 1900–Present)**, paired with an interactive **Play Timeline** player covering 64 dated pins.`,
  },
  'fall-of-jerusalem-ad-70': {
    body: `The Fall of Jerusalem in AD 70 marked the climax of the First Jewish–Roman War, when Roman legions under Titus besieged the city and destroyed the Second Temple.

In **Global Bible History**, the **Fall of Jerusalem** layer maps the siege timeline alongside first-century accounts from Flavius Josephus and Eusebius, and includes the app's **Olivet Discourse Fulfillment Comparison** pairing Matthew 24, Mark 13, and Luke 21 with historical events from AD 30 to AD 70.`,
  },
  'first-jewish-roman-war-ad-64-70': {
    body: `The First Jewish–Roman War (AD 66–70, with rising unrest from AD 64) was a major rebellion against Roman rule in Judea culminating in the siege of Jerusalem and the destruction of the Second Temple, followed by the fall of Masada.

**Global Bible History** plots the campaign routes, key fortified sites, the reported Christian flight to Pella, and dated historical pins grounded in Josephus's *Jewish War* and early church histories.`,
  },
  'flavius-josephus': {
    body: `Flavius Josephus (c. AD 37–100) was a first-century Jewish historian and former commander in Galilee whose *Wars of the Jews* and *Antiquities of the Jews* are primary extrabiblical sources for Judea, the Herodian temple, and the siege of Jerusalem in AD 70.

Across **Global Bible History**, Josephus's accounts are cited alongside Scripture in the **Fall of Jerusalem**, **Matthew 24 vs. Josephus**, **Daniel's 70 Weeks**, and **Revelation & First-Century Context** layers.`,
  },
  'matthew-24': {
    body: `Matthew 24 records the Olivet Discourse, delivered by Jesus on the Mount of Olives in response to the disciples' questions about the temple's destruction and the coming age.

In **Global Bible History**, Matthew 24 is compared side-by-side with parallel passages in Mark 13 and Luke 21, as well as with events documented between AD 30 and AD 70 by Flavius Josephus and Eusebius.`,
  },
  'parallel-timeline': {
    body: `The **Parallel Timeline** is an interactive study tool in **Global Bible History** that aligns biblical narrative eras, world empires, prophets, and Church History events side-by-side on a single scrollable track extending from Creation through the present day.`,
  },
  'play-timeline': {
    body: `The **Play Timeline** player steps chronologically through dated map pins, automatically flying the globe between locations as each era unfolds. On **Global Bible History**, dedicated timeline players cover individual biblical eras, the life of Jesus, tribe migrations, the Fall of Jerusalem, and Church History (AD 100–Present, 64 pins).`,
  },
  'ancient-dna': {
    body: `Ancient DNA studies analyze preserved genetic material from archaeological remains to investigate historical population movements and ancestry.

On **Global Bible History**, ancient DNA references appear as supplemental evidence pins within the **Tribe Migrations & Heraldry** layers. Because genetic and historical links to specific ancient tribes are actively debated among scholars, the app presents these pins as illustrative context rather than settled proof.`,
  },
  'tribe-heraldry': {
    body: `Tribe heraldry explores historical emblems, coats of arms, and traditional symbols that later communities associated with the Twelve Tribes of Israel.

On **Global Bible History**, these symbols are displayed alongside place-name trails and migration corridors in the **Tribe Migrations & Heraldry** layer. Readers should view traditional heraldic attributions as historical reception rather than definitive genealogical evidence.`,
  },
  'bruce-gore': {
    body: `Bruce Gore is a teacher and author whose lecture series and book *Apocalypse in Space and Time* inform the historical-chronological framing of several **Global Bible History** layers, including the Church History era sequence (AD 100–Present) and the early-date Nero view presented alongside the traditional Domitian view on the Patmos pin.`,
  },
  'nero': {
    body: `Nero (AD 37–68) was the fifth Roman emperor, reigning from AD 54 to 68. His rule saw the Great Fire of Rome (AD 64), early Roman persecution of Christians, and the outbreak of the First Jewish–Roman War.

In **Global Bible History**, Nero appears in the **Rome to Nero** historical context layer and in the **Revelation & First-Century Context** layer's Patmos date comparison (c. AD 65–66 early date vs. c. AD 95–96 under Domitian).`,
  },
  'nebuchadnezzar-ii': {
    body: `Nebuchadnezzar II (reigned 605–562 BC) was the most prominent ruler of the Neo-Babylonian Empire, remembered for rebuilding Babylon, conquering Jerusalem, and deporting Judah's leadership into the Babylonian Exile.

In **Global Bible History**, Nebuchadnezzar anchors the **Divided Kingdom & Exile** era and the **Nebuchadnezzar's Kingdoms** prophecy layer.`,
  },
  'jesus': {
    body: `Jesus of Nazareth is the central figure of the New Testament Gospels and the **Biblical Footsteps** category in **Global Bible History**, which traces His ministry across Galilee, Judea, Samaria, and Jerusalem. Related layers also connect His Olivet Discourse (Matthew 24, Mark 13, Luke 21) and Daniel's 70 Weeks timeline to first-century history.`,
  },
  'apostle-paul': {
    body: `The Apostle Paul was a first-century missionary and author of numerous New Testament epistles who established Christian communities across Asia Minor, Macedonia, and Greece before traveling to Rome.

**Global Bible History** traces Paul's missionary journeys and key cities — including Antioch, Ephesus, Corinth, Philippi, and Rome — across its early church and atlas layers.`,
  },
  'abraham': {
    body: `Abraham is the patriarch of Genesis whose journey from Ur of the Chaldeans through Haran into Canaan forms the opening narrative of the **Patriarchs & Egypt** era in **Global Bible History**, with key locations including Ur, Hebron, Shechem, and Bethel.`,
  },
  'moses': {
    body: `Moses led the Israelites out of Egypt through Sinai and the wilderness wanderings in the Books of Exodus through Deuteronomy. In **Global Bible History**, Moses anchors the **Exodus, Conquest & Judges** era and the **Exodus Routes** map layers.`,
  },
  'smithsonian-institution': {
    body: `The Smithsonian Institution, founded in 1846 in Washington, D.C., is the world's largest museum, education, and research complex. **Global Bible History** includes a pin referencing an 1856 Smithsonian historical source entry within its Ancient Near East and Genesis context layer.`,
  },
  'software-defined-radio-sdr': {
    body: `Software-Defined Radio (SDR) moves traditional radio tuning, filtering, and demodulation into software using affordable USB receivers (such as RTL-SDR) or capable transceivers.

Across **Global Status** and **SDR Mesh**, the SDR Workbench lets visitors explore mapped WebSDR stations, local scanner and worldwide frequency tables, amateur satellite passes, digital spot networks (FT8/WSPR/CW), and terrain-aware RF coverage overlays. Browser links never start a radio receiver automatically.`,
  },
  'meshtastic': {
    body: `Meshtastic is an open-source project built around low-power LoRa radios for local peer-to-peer text messaging and telemetry. On **Global Status** and **SDR Mesh**, mesh node pins and optional internet-relayed public MQTT feeds appear on the map alongside battery, SNR, and hop visualizations.`,
  },
  'meshcore': {
    body: `MeshCore is a LoRa mesh networking protocol designed for structured repeater-assisted messaging. **SDR Mesh** and **Global Status** track MeshCore-compatible nodes and channel activity within the Mesh Workbench.`,
  },
  'ads-b': {
    body: `ADS-B (Automatic Dependent Surveillance–Broadcast) is the standardized transponder signal broadcast by aircraft with position, altitude, heading, and callsign. On **Global Status** and **SDR Mesh**, live air-traffic layers combine public feeds with optional local HackRF/RTL-SDR decoding.`,
  },
  'websdr': {
    body: `WebSDR is a network of internet-accessible software-defined radio receivers operated worldwide by universities and radio enthusiasts. Both **Global Status** and **SDR Mesh** pin WebSDR stations on the globe so listeners can locate and open receivers by region and band.`,
  },
  'aprs': {
    body: `APRS (Automatic Packet Reporting System) is a digital packet protocol used for real-time position reports, weather telemetry, and short tactical messages. **SDR Mesh** displays mapped APRS stations alongside repeaters and RF coverage layers.`,
  },
  'pyrateradio': {
    body: `PyrateRadio is the analog radio reference documented in the Global Status wiki and referenced across the radio/SDR documentation. Existing PyrateRadio wiki entries are preserved verbatim in the wiki portal.`,
  },
  'flat-earth-azimuthal-view': {
    body: `The **Flat-Earth Azimuthal View** on **No Globe** projects the world onto a north-polar azimuthal equidistant disc, placing the North Pole at the center and Antarctica around the outer rim. Visitors can overlay historical maps such as the 1892 Gleason print and the 1943 Air Age Map alongside live flight routes, sky-dome geometry, and seasonal daylight playback for side-by-side comparison with the 3D globe.`,
  },
  'chicago-skyline-card': {
    body: `The **Chicago Skyline Card** on **No Globe** displays comparative visual renderings of the Chicago skyline as viewed across Lake Michigan, pairing geometry and line-of-sight notes with zoom controls so visitors can examine horizon and visibility calculations directly.`,
  },
  'observation-board': {
    body: `The **Observation Board** lets visitors place pinned discussion topics on the map and reply in threads. Separate boards run independently on **No Globe** and **Global Bigfoot Sightings**, each stored in its own isolated database.`,
  },
  'earthquakes': {
    body: `The **Earthquakes** layer displays live seismic activity from public USGS feeds, while the **Earthquake Simulator** on **Global Sims** lets visitors place custom or historical earthquakes (13 historical events and 5 scenario profiles) to visualize schematic intensity rings and historical summaries.`,
  },
  'hurricane-tracks': {
    body: `The **Hurricane Tracks** layer plots tropical cyclone paths and storm context. On **Global Sims**, the **Hurricane Simulator** includes 15 historical hurricanes and cyclones with schematic storm-surge visualizations and historical event cards.`,
  },
  'tornado-history': {
    body: `On **Global Sims** and **Global History**, the **Tornado Simulator** pairs EF0–EF5 schematic damage-swath modeling with 13 documented historical tornadoes and source-linked historical event write-ups.`,
  },
  'alpr-density-layer': {
    body: `The **ALPR Density Layer** aggregates publicly documented automated license-plate reader camera and agency locations at a **county-level density** scale. It never identifies individuals, street addresses, or demographic groups.`,
  },
};

export function loadAppKnowledge(repo, ref = 'origin/feat/globalstatus-prod') {
  const key = repo + '@' + ref;
  if (CACHE.has(key)) return CACHE.get(key);

  const gazetteer = new Map(); // normalized name -> { n, mn, an, t, dl, la, lo }
  const brcPins = new Map();   // normalized short name -> { name, date, place, hist, scrip }

  try {
    const gazRaw = gitShow(repo, ref, 'sites/bible-atlas/data/gazetteer.json');
    if (gazRaw) {
      const g = JSON.parse(gazRaw);
      for (const p of g.places || []) {
        if (!p || !p.n) continue;
        const k = p.n.toLowerCase().trim();
        if (!gazetteer.has(k)) gazetteer.set(k, p);
      }
    }
  } catch { /* best effort */ }

  try {
    const brcRaw = gitShow(repo, ref, 'sites/bible-revelation-context/bible-revelation-context.js');
    if (brcRaw) {
      const re = /P\("([^"]+)",\s*"([^"]+)",\s*(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?),\s*"[^"]+",\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*"([^"]*)",\s*"([^"]*)",\s*"([^"]+)"/g;
      let m;
      while ((m = re.exec(brcRaw)) !== null) {
        const shortName = m[2].split(/\s+[—–-]\s+/)[0].trim().toLowerCase();
        brcPins.set(shortName, {
          id: m[1],
          name: m[2],
          lat: Number(m[3]),
          lon: Number(m[4]),
          title: m[5],
          date: m[6],
          place: m[7],
          ref: m[8],
          hist: m[11],
        });
      }
    }
  } catch { /* best effort */ }

  const out = { gazetteer, brcPins };
  CACHE.set(key, out);
  return out;
}

/**
 * Returns a rich, app-data-grounded markdown body for a wiki entry slug/label,
 * or null if no app-specific data matches.
 */
export function lookupAppWikiBody(repo, slug, label, entryType, domains = []) {
  if (CURATED[slug]) {
    return CURATED[slug].body;
  }
  const knowledge = loadAppKnowledge(repo);
  const norm = String(label || '').toLowerCase().trim();

  // Check Revelation & First-Century Context pins (exact historical context!)
  const brc = knowledge.brcPins.get(norm);
  if (brc) {
    return `${brc.hist}

On **Global Bible History**, **${brc.title}** (${brc.date}) appears in the **Revelation & First-Century Context (AD 65–96)** layer, located at ${brc.place} and referencing ${brc.ref}.`;
  }

  // Check 1,335-place Biblical gazetteer
  const g = knowledge.gazetteer.get(norm);
  if (g) {
    const bits = [];
    const typeLabel = g.t ? g.t.replace(/_/g, ' ') : 'place';
    let lead = `**${g.n}** is a biblical ${typeLabel}`;
    if (g.mn && g.mn.toLowerCase() !== g.n.toLowerCase()) {
      lead += ` (commonly identified with modern ${g.mn})`;
    }
    if (g.dl) {
      lead += `, active during ${g.dl}`;
    }
    lead += '.';
    bits.push(lead);
    if (Array.isArray(g.an) && g.an.length) {
      bits.push('Also known in Scripture or historical texts as ' + g.an.slice(0, 4).join(', ') + '.');
    }
    if (typeof g.vc === 'number' && g.vc > 0) {
      bits.push(`Referenced ${g.vc} time${g.vc === 1 ? '' : 's'} in the **Global Bible History** gazetteer and plotted on the interactive Bible Atlas globe.`);
    } else {
      bits.push('Plotted in the **Global Bible History** atlas gazetteer for map exploration.');
    }
    return bits.join('\n\n');
  }

  return null;
}

export function cleanHumanTitle(rawTitle) {
  let t = String(rawTitle || '').trim();
  t = t
    .replace(/^Merge pull request #\d+ from \S+\s*/i, '')
    .replace(/\s*\(#\d+\)\s*$/g, '')
    .replace(/^(feat|fix|ci|chore|docs|perf|style|refactor)(\([^)]*\))?:\s*/i, '')
    .replace(/^(?:GS-\d+|bh\d+[a-z]?[-_]\d+)\s*[:—–-]?\s*/i, '')
    .replace(/^Bruce Gore Step \d+\s*[:—–-]?\s*/i, '')
    .replace(/^(globalbiblehistory|globalstatus|noglobe|quietearth|sdr-mesh|globalsims|globalhistory|globalwarhistory|globalbigfootsightings)(\.app)?:\s*/i, '')
    .replace(/\s*\((?:GS-\d+|bh\d+[a-z]?[-_]\d+|ng\d+[a-z]*|bf\d+[a-z]*|PR\s*#\d+)\)\s*/gi, ' ')
    .replace(/\s*;\s*cache\s+[a-z0-9\s/]+$/i, '')
    .replace(/\s*\(no sound\).*$/i, '')
    .replace(/\s*,\s*same setup as .+$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (t.length > 0 && /^[a-z]/.test(t) && !/^(global|sdr|noglobe)/.test(t)) {
    t = t[0].toUpperCase() + t.slice(1);
  }
  return t;
}

// Well-crafted daily newsletter headlines & decks for key multi-update days,
// plus a clean deterministic fallback composer for every other day.
const CURATED_DIGESTS = {
  'globalbiblehistory.app:2026-12-26': {
    headline: 'Global Bible History: Church History Timeline, Revelation Context & Olivet Comparison',
    deck: 'Seven updates expand the atlas from the first century to the present: four Church History era layers with 64 playable timeline pins, a Revelation and Patmos date comparison, a Hebrew word study on Daniel 9:27, and an Olivet Discourse comparison against AD 30–70 history.',
  },
  'globalbiblehistory.app:2026-12-25': {
    headline: 'Global Bible History: Prophecy Layers, Animated Daniel Chart & Tribe Migrations',
    deck: 'Fifteen updates introduce Nebuchadnezzar’s kingdoms, the animated Daniel’s 70 Weeks chart, Exodus routes, Matthew 24 vs. Josephus, ancient DNA and heraldry context pins, and an interactive tribe-migration timeline.',
  },
  'globalbiblehistory.app:2026-12-24': {
    headline: 'Global Bible History: Life of Jesus, Six Biblical Eras & Timeline Player',
    deck: 'Twelve updates launch the dated Biblical era categories, the Life of Jesus footsteps layer, territory overlays, and the interactive Bible Timeline player with automatic map navigation.',
  },
  'globalbiblehistory.app:2026-12-15': {
    headline: 'Global Bible History: Dedicated Biblical Atlas Site Launches',
    deck: 'Global Bible History opens as its own focused map site, carrying over its curated biblical geography and historical layers from Global Status.',
  },
  'globalbiblehistory.app:2026-12-11': {
    headline: 'Global Bible History: Historical Floods & Noah’s Flood Write-Up',
    deck: 'Adds twelve historical flood scenarios to the Flood Simulator, including an entry on Noah’s Flood (Genesis 6–9, KJV) with historical and biblical background notes.',
  },
  'globalbiblehistory.app:2026-11-27': {
    headline: 'Global Bible History: Exodus Route Reference Layer Imported',
    deck: 'Imports the Exodus Route: Traditional Sites layer (11 mapped locations from Pi-Ramesses onward) into the biblical geography catalog.',
  },
  'globalwarhistory.app:2026-12-15': {
    headline: 'Global War History: Dedicated Site Launches with 28 Conflict Layers',
    deck: 'Global War History opens with 28 dedicated map layers covering major battles, campaigns, radar and air-defense sites, nuclear tests, and historic disasters.',
  },
  'globalwarhistory.app:2026-12-08': {
    headline: 'Global War History: Five Major Animated Battle Layers',
    deck: 'Adds dedicated battle layers for the Eastern Front, Western Front (1914–1918), Korean War, Vietnam War, and Napoleonic Wars.',
  },
  'globalhistory.app:2026-12-15': {
    headline: 'Global History: Dedicated Site Launches with 90 Historical Layers',
    deck: 'Global History opens with 90 layers spanning ancient ruins, castles, ghost towns, shipwrecks, explorers, migrations, fossil sites, and historic disasters.',
  },
  'sdr-mesh.app:2026-12-23': {
    headline: 'SDR Mesh: Live Site Mesh Map, HF Digital Spots & RF Coverage',
    deck: 'Connects the Site Mesh Radios map with a two-way LoRa radio bridge and adds HF digital spots (FT8/WSPR/CW), VHF/UHF ham repeaters, and terrain-aware RF coverage overlays.',
  },
  'sdr-mesh.app:2026-12-15': {
    headline: 'SDR Mesh: Dedicated Radio & Mesh Site Launches with 40 Layers',
    deck: 'SDR Mesh opens with 40 layers covering live radio stations, mesh networks, atmospheric and EMF sensors, space centers, and telecom infrastructure.',
  },
  'globalsims.app:2026-12-15': {
    headline: 'Global Sims: Dedicated Simulator Site Launches with 11 Hazard Models',
    deck: 'Global Sims opens with all 11 interactive simulators covering earthquakes, hurricanes, tornadoes, floods, dam breaks, wildfires, volcanoes, asteroids, disease, and schematic hazard scenarios.',
  },
  'globalsims.app:2026-12-12': {
    headline: 'Global Sims: Earthquake Simulator, Historical Photos & Uniform Pickers',
    deck: 'Twelve updates introduce the Earthquake Simulator (13 historical events and 5 scenario profiles), add historical event write-ups and photos across disaster simulators, and standardize custom and historical pickers.',
  },
};

export function lookupCuratedDigestCopy(domain, digestDate) {
  return CURATED_DIGESTS[domain + ':' + digestDate] || null;
}

const CURATED_ENTRY_SUMMARIES = {
  '5ffa41e4': {
    title: 'Church History Layers (AD 100–Present)',
    summary: 'Adds four chronological Church History layers spanning the Early Church, Fathers & Councils (AD 100–600), the Medieval Church and Pre-Reformers (AD 600–1500), the Reformation, Awakenings & Global Missions (AD 1500–1900), and the Modern Church, Bible Translation & Israel (AD 1900–Present).',
  },
  '92ec5a90': {
    title: 'Church History Timeline Player & Extended Parallel Timeline',
    summary: 'Adds an interactive Play Timeline player for Church History (AD 100–Present) and extends the Parallel Timeline comparison chart all the way to the present day.',
  },
  '08c1deb7': {
    title: 'Daniel 9:27 Note in the Daniel’s 70 Weeks Chart',
    summary: 'Updates the existing Daniel’s 70 Weeks chart with a study note and revised date labels reflecting the app’s interpretation that Daniel 9:27 describes a covenant confirmed by Jesus at the start of His ministry rather than a future figure.',
  },
  '97d372ac': {
    title: 'Revelation & First-Century Context (AD 65–96)',
    summary: 'Adds the Revelation & First-Century Context layer with 15 dated pins, two territories, and three mail and decree routes across the Aegean and Roman Mediterranean. Its Patmos pin compares the Nero-era (c. AD 65–66) and Domitian-era (c. AD 95–96) datings side-by-side.',
  },
  '0334f079': {
    title: 'Daniel 9:27 Hebrew Word Study & Baptism Date Note',
    summary: 'Expands the Daniel’s 70 Weeks chart with the app’s reading of AD 27 as Jesus’s baptism by John at the Jordan, a Hebrew word study on Daniel 9:27 (v’higbir berit larabbim), and commentary on the phrase “cause the sacrifice and the offering to cease.”',
  },
  '5b33f34b': {
    title: '15 New Church History Pins (64 Total on Play Timeline)',
    summary: 'Adds 15 dated Church History pins—including Decius and Diocletian, Antony, Gregory the Great, the Crusades, the Western Schism, the Oxford Martyrs, the Huguenots, the Thirty Years’ War, Wesley, and Livingstone—bringing the Church History timeline player to 64 pins.',
  },
  '1c592ef1': {
    title: 'Olivet Discourse Fulfillment Comparison (AD 30–70)',
    summary: 'Adds a comparative view to the Fall of Jerusalem layer pairing passages from Matthew 24, Mark 13, and Luke 21 alongside historical events between AD 30 and the destruction of Jerusalem in AD 70.',
  },
};

export function lookupCuratedEntryCopy(sha) {
  const short = String(sha || '').slice(0, 8);
  return CURATED_ENTRY_SUMMARIES[short] || null;
}
