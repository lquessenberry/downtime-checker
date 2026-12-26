#!/usr/bin/env python3
"""Build the nine revamped brand-home.html pages and methodology pages from the saved live copies."""
import json, re, html, os, pathlib

SRC = pathlib.Path("/workspace/piece2-landing")
OUT = SRC / "out"
LAYERS = json.load(open(SRC / "prod-e74dc463/sites/site-layers.json"))

def esc(s): return html.escape(s, quote=True)

def chips(names):
    return '<ul class="chips">' + "".join(f"<li>{esc(n)}</li>" for n in names) + "</ul>"

def cards(items):
    out = ['<div class="cols">']
    for h, body in items:
        if isinstance(body, list):
            inner = "<ul>" + "".join(f"<li>{esc(x)}</li>" for x in body) + "</ul>"
        else:
            inner = f"<p>{body}</p>"
        out.append(f"<article><h3>{esc(h)}</h3>{inner}</article>")
    out.append("</div>")
    return "\n".join(out)

def section(id_, kicker, h2, lede, inner, cls=""):
    c = f' class="{cls}"' if cls else ""
    lede_html = f'\n        <p class="lede">{lede}</p>' if lede else ""
    return f'''    <section{c} id="{id_}">
      <div class="wrap">
        <p class="kicker">{kicker}</p>
        <h2>{h2}</h2>{lede_html}
{inner}
      </div>
    </section>'''

def beat_section(id_, kicker, h2, lede, beats):
    arts = []
    for b in beats:
        fig = ""
        cls = "beat plain"
        if b.get("img"):
            cls = "beat"
            fig = f'''        <figure class="shot">
          <img src="{b["img"]}" alt="{esc(b.get("alt",""))}" style="object-position: {b.get("pos","center")}">
        </figure>
'''
        arts.append(f'''      <article class="{cls}">
{fig}        <div class="say">
          <p class="step">{esc(b["step"])}</p>
          <h3>{esc(b["h"])}</h3>
          <p>{b["p"]}</p>
        </div>
      </article>''')
    inner = '        <div class="beats">\n' + "\n".join(arts) + "\n        </div>"
    return section(id_, kicker, h2, lede, inner)

def faq(items, id_="faq"):
    lis = "\n".join(f"          <li><h3>{q}</h3><p>{a}</p></li>" for q, a in items)
    return section(id_, "Questions", "If you're wondering", "", f'        <ul class="faq">\n{lis}\n        </ul>')

def funnel(h2, lede, btn, alt):
    return f'''    <section class="funnel" id="next">
      <div class="wrap">
        <div class="funnel-card">
          <p class="kicker">Next</p>
          <h2>{h2}</h2>
          <p class="lede">{lede}</p>
          <a class="btn" href="/index.html">{btn} <span aria-hidden="true">→</span></a>
          <p class="alt">{alt}</p>
        </div>
      </div>
    </section>'''

TRIAL_ALT = '<a href="/start">Or start a 14-day trial. No card on this step.</a>'
PREVIEW_ALT = '<a href="#ask">Request a preview</a>. No mail is sent, and no account is created.'

def names(site): return [x["name"] for x in LAYERS[site]]

EXTRA_CSS = '''
    /* Piece 2: product sections */
    .chips { display: flex; flex-wrap: wrap; gap: .45rem; margin: 1.2rem 0 0; padding: 0; list-style: none; }
    .chips li { border: 1px solid var(--line); border-radius: 999px; padding: .3rem .75rem; font-size: .86rem; color: var(--text); background: var(--surface); }
    .cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); gap: .8rem; margin-top: 1.6rem; }
    .cols article { padding: 1.05rem 1.1rem 1.1rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
    .cols h3 { margin: 0 0 .4rem; font-size: 1.05rem; }
    .cols p { margin: 0; color: var(--muted); font-size: .95rem; }
    .cols ul { margin: .3rem 0 0; padding-left: 1.1rem; color: var(--muted); font-size: .95rem; }
    .cols li { margin: .15rem 0; }
    .note { margin: 1.3rem 0 0; color: var(--muted); max-width: 44rem; }
    .subhead { margin: 1.8rem 0 0; font-size: 1.05rem; }
'''

PAGES = {}

# ---------------- Global Status ----------------
PAGES["globalstatus.app"] = dict(
  nav=[("#layers", "Live layers"), ("#tools", "Tools and sims"), ("#radio", "Radio and mesh")],
  foot=[("#layers", "Live layers"), ("#tools", "Tools and sims"), ("#radio", "Radio and mesh")],
  main=[
    section("layers", "Live layers", "Air, sea, space, and the grid, on one globe.",
      "The flagship globe pulls public feeds onto one Earth. Filter the sky, follow the grid, and open the news behind a headline.",
      cards([
        ("Air and military traffic", "Live air traffic with an ALL TRAFFIC / MILITARY ONLY filter, plus aircraft emergencies, FAA TFRs, flight delays, airports, and airport weather."),
        ("Sea", "Global maritime traffic, airline routes, and shipping chokepoints."),
        ("Space and weather", "ISS position, satellites, upcoming launches, aurora and space weather, weather radar, US weather alerts, hurricanes, and day and night."),
        ("Hazards", "Earthquakes, volcano alerts, tsunami alerts, wildfires, global disasters, river gauges in flood, and coastal water levels."),
        ("Outages and the grid", "Power outages in the US, UK, Canada, and Australia, US and global internet outages, power lines, and power plants."),
        ("Live cams and news", "Public camera lists sit beside Live Global News from the GDELT Project, so a headline can be read next to the place it came from."),
      ])),
    beat_section("tools", "Tools and simulators", "Grid Tester and eleven simulators.",
      "Beyond the live feeds, the globe carries tools you drive yourself.",
      [
        {"img": "visuals/story-gs-satellite.jpg", "alt": "A satellite above the night side of the Earth, with signal rings over city lights.", "pos": "center",
         "step": "Grid Tester", "h": "Check the grid around a place.", "p": "Grid Tester opens from the globe and looks at power and communications around the spot you pick."},
        {"step": "Eleven simulators", "h": "Run a scenario on the same globe.",
         "p": "Asteroid, chemical and biological weapons, dam break, disease, earthquake, flood and sea-level rise, hurricane, nuclear, tornado, volcano, and wildfire. Each one is a schematic model for learning."},
      ]),
    section("radio", "Radio and mesh", "SDR, mesh nodes, and PyrateRadio.",
      "Scanners, AM/FM towers, cell towers, jammed GPS signals, and global mesh nodes are on the globe. The SDR tools read a receiver, and the PyrateRadio guides cover the radio side.",
      cards([
        ("Radio", ["Scanners", "Global AM FM towers", "USA cell towers", "Global jammed GPS signals"]),
        ("Mesh", ["Global mesh nodes", "Mesh chat on the map"]),
        ("PyrateRadio", ["Radio guides linked from the SDR and mesh tools"]),
      ])),
    faq([
      ("What do I see first?", "A live globe with public layers such as air traffic, ships, and the grid."),
      ("Where is military air traffic?", "Use the MILITARY ONLY filter on the live air traffic layer."),
      ("Where are the simulators?", "The eleven simulators are layers on the same globe, next to Grid Tester."),
    ]),
    funnel("Launch the globe", "Air, sea, space, weather, outages, cams, and news, on one globe.", "Launch the globe", TRIAL_ALT),
  ])

# ---------------- QuietEarth ----------------
qe = LAYERS["quietearth"]
def qe_count(groups): return sum(1 for x in qe if x.get("group") in groups)
PAGES["quietearth.app"] = dict(
  nav=[("#layers", "The catalog"), ("#recovery", "Recovery"), ("#dark", "Darker tools")],
  foot=[("#layers", "The catalog"), ("#recovery", "Recovery"), ("#dark", "Darker tools")],
  main=[
    section("layers", "The catalog", f"{len(qe)} layers, from satellite weather to the deep catalog.",
      "QuietEarth carries the deep catalog: Earth observation from NASA, NOAA, and EUMETSAT, the oceans, hazards, infrastructure, and the layers the flagship keeps apart.",
      cards([
        (f"Weather and satellites ({qe_count({'weather'})})", "Precipitation, humidity, temperature, clouds, water vapor, snow, ocean winds, GOES mosaics, EUMETSAT Meteosat, lightning, storm reports, and tropical cyclones."),
        (f"Water, oceans, and earth ({qe_count({'floods-water','earth-oceans'})})", "Ocean and sea ice, soil moisture, drought and river gauges, coastal water levels, biomes and ecoregions, plate tectonics, trenches, and polar research."),
        (f"Hazards and health ({qe_count({'natural-disasters','health'})})", "USGS and EMSC earthquakes, volcanoes, wildfires, tsunami alerts, atmospheric gases, aerosols, air quality forecasts, and outbreak layers."),
        (f"Sky, cams, and movement ({qe_count({'space','livecams','transportation','news'})})", "True color and night imagery, space centers, live camera lists, air and maritime traffic, shipping chokepoints, and live global news."),
        (f"Power, comms, and emergency ({qe_count({'power-comms','emergency'})})", "Power and internet outages, power plants, energy sites, police, sheriff, fire, EMS, hospitals, sirens, and jails."),
        (f"People and society ({qe_count({'government-infrastructure','global-population','environment-energy'})})", "Population, borders, forms of government, energy and fracking sites, EPA toxic sites, and weather modification projects."),
      ])),
    beat_section("recovery", "Recovery", "Coastlines, biomes, and civil-defense memory.",
      "The recovery side of QuietEarth reads the long aftermath: where the water sits, what grows back, and what civil defense left behind.",
      [
        {"img": "visuals/hero-quietearth.jpg", "alt": "The Earth at the day-night line, with a green band across cloud and coast.", "pos": "72% center",
         "step": "Coastlines and water", "h": "Where the water sits.", "p": "Coastal water levels, sea ice, ocean depths, and vanishing lakes and rivers show how shorelines and water change."},
        {"step": "Biomes", "h": "What grows back.", "p": "Global terrestrial biomes and ecoregions, Köppen climate zones, and soil moisture lay the living cover over the map."},
        {"step": "Civil-defense memory", "h": "What was built to be remembered.", "p": "Sirens, emergency stations, and the most radioactive locations sit with the recovery layers as a record of preparation and aftermath."},
      ]),
    section("dark", "The darker catalog", "Crime, cameras, and surveillance, shown as aggregates.",
      "QuietEarth is where the edgier layers live. Crime and license plate reader layers are shown at county level or as density only. They never identify individuals and are never targeted by race.",
      cards([
        (f"Crime ({qe_count({'crime'})})", "US crime index, violent and property crime, city crime incidents, homicide rates, motor vehicle theft, and the global organized crime index."),
        (f"Surveillance and ALPR ({qe_count({'surveillance'})})", "ALPR agencies and community-mapped ALPR cameras, CCTV, camera registries, face recognition and cell-site simulator agencies, fusion centers, and real-time crime centers."),
        (f"Firearms ({qe_count({'firearms'})})", "US and global gun ownership, concealed carry reciprocity, and state permitless carry status."),
      ])),
    section("access", "Record", "A neutral record.",
      "Hiroshima and Nagasaki are kept as a neutral memorial record.", ""),
    faq([
      ("How many layers are there?", f"{len(qe)} layers across weather, oceans, hazards, infrastructure, crime, and surveillance."),
      ("How detailed are crime and ALPR layers?", "County level or density only. They never identify individuals."),
      ("How does the trial start?", "Use the email form at the top of this page. No card on this step."),
    ]),
    funnel("Enter the aftermath", "The deep catalog, the recovery layers, and the darker tools, on one globe.", "Enter the aftermath", TRIAL_ALT),
  ])

# ---------------- Global Sims ----------------
PAGES["globalsims.app"] = dict(
  nav=[("#layers", "The simulators"), ("#runs", "What they model"), ("#faq", "Questions")],
  foot=[("#layers", "The simulators"), ("#runs", "What they model"), ("#faq", "Questions")],
  main=[
    section("layers", "Eleven simulators", "Pick a scenario and let it run on the globe.",
      "Each simulator is its own layer. Set the inputs, run it, and watch the footprint spread across terrain, coast, and cities.",
      cards([
        ("Storms and weather", ["Hurricane simulator", "Tornado simulator", "Wildfire simulator"]),
        ("Earth and water", ["Earthquake simulator", "Volcano simulator", "Flood &amp; sea-level rise", "Dam break"]),
        ("Impact", ["Asteroid simulator"]),
        ("High consequence", ["Nuke simulator", "Disease simulator", "Chemical &amp; biological weapons simulator"]),
      ]).replace("&amp;amp;", "&amp;")),
    beat_section("runs", "What they model", "Storm track, impact footprint, and spread.",
      "The models are schematic and built for learning: where an effect reaches, how far, and what sits inside it.",
      [
        {"img": "visuals/story-sims-volcano.jpg", "alt": "A volcanic plume rising from the limb of the Earth.", "pos": "70% center",
         "step": "Storms and earth", "h": "A volcano, a hurricane track, a flood line.", "p": "Storm simulators trace a path and wind field. Earthquake, volcano, and dam break draw rings and reach around a point. Flood and sea-level rise shows which ground goes under."},
        {"step": "Impact", "h": "An asteroid, from entry to footprint.", "p": "Set the size and place, and the asteroid simulator draws the impact footprint and its reach."},
        {"step": "High consequence", "h": "Nuclear, disease, and chemical and biological models.", "p": "Named plainly. The nuclear model draws effects radii, disease models spread, and the chemical and biological model shows a plume over the ground."},
      ]),
    section("access", "Models", "Models, not warnings.",
      "Everything here is an illustrative model, not an official forecast. For real emergencies, follow official warnings.", ""),
    faq([
      ("What do I run first?", "Pick a storm, a quake, or an impact, and let that layer run."),
      ("How many simulators are there?", "Eleven: asteroid, chemical and biological weapons, dam break, disease, earthquake, flood and sea-level rise, hurricane, nuclear, tornado, volcano, and wildfire."),
      ("Is there a trial?", "No trial on this site yet. Request a preview on this page. The address stays in the browser. No mail is sent, and no account is created."),
    ]),
    funnel("Run scenario", "Eleven simulators on one globe, from storms to impacts.", "Run scenario", PREVIEW_ALT),
  ])

# ---------------- SDR Mesh ----------------
sdr = LAYERS["sdr-mesh"]
PAGES["sdr-mesh.app"] = dict(
  nav=[("#layers", "The 44 layers"), ("#mesh", "Mesh relay"), ("#faq", "Questions")],
  foot=[("#layers", "The 44 layers"), ("#mesh", "Mesh relay"), ("#faq", "Questions")],
  main=[
    section("layers", f"{len(sdr)} layers", "Local receivers, community feeds, and the radio sky.",
      "SDR Mesh puts what radios hear on the map: your own receiver, community feeds, power and communications sites, and the telescopes listening to the sky.",
      cards([
        ("Local SDR receivers", ["Local ADS-B and UAT aircraft", "Local AIS vessels", "Local APRS stations", "Local ACARS / VDL2", "Local weather balloons", "Local HD radio towers", "Local utility meters", "Local radio GPS units", "Receiver range / live signal", "RF coverage / line of sight"]),
        ("Heard on the bands", ["HF digital spots (FT8/WSPR/CW)", "Ham repeaters (VHF/UHF)", "Amateur satellites (Doppler)", "Scanners"]),
        ("Community feeds", ["Community ADS-B, UAT, AIS, APRS", "Community ACARS / VDL2", "Community weather balloons", "Community HD radio towers", "Community mesh nodes"]),
        ("Power and comms", ["Global AM FM towers", "USA cell towers", "Global jammed GPS signals", "ELF, VLF, and ULF transmission sites", "HAARP and ionospheric heaters", "Ionosonde network", "Submarine cable landings"]),
        ("Radio telescopes and space", ["Global radio telescopes and space communications", "EVLA, VLBA, LOFAR, GMRT", "SuperDARN and meteor radars", "DORIS orbit determination"]),
        ("Navigation", ["US flight navigation aids: VOR, NDB &amp; DME (FAA)"]),
      ]).replace("&amp;amp;", "&amp;")),
    beat_section("mesh", "Mesh and radio", "Mesh nodes, the MQTT mesh relay, and PyrateRadio.",
      "Mesh traffic is mapped where nodes report it, and the radio guides sit beside the receiver tools.",
      [
        {"img": "visuals/story-sdr-connect.jpg", "alt": "Two hands joining a radio connector.", "pos": "center",
         "step": "The receiver", "h": "Plug in a radio.", "p": "An RTL-SDR, HackRF, or PortaPack on your desk feeds the SDR waterfall, and what it hears lands where it was heard. It receives only."},
        {"step": "Mesh relay", "h": "Meshtastic, MeshCore, and the public MQTT mesh feed.", "p": "Pair a Meshtastic or MeshCore node over USB or Bluetooth to see the local mesh nodes it hears, with hops and SNR. Community mesh nodes reported by public networks sit beside them. The mesh chat can include the public MQTT mesh feed, which travels over the internet."},
        {"step": "PyrateRadio", "h": "PyrateRadio guides.", "p": "The PyrateRadio guides cover frequencies and radio practice, linked from the radio and mesh tools."},
      ]),
    faq([
      ("What can I plug in?", "An RTL-SDR, a HackRF, or a PortaPack for the waterfall. A Meshtastic or MeshCore node connects over USB or Bluetooth."),
      ("Does the MQTT mesh feed work without internet?", "No. The public MQTT mesh feed is carried over the internet."),
      ("Is there a trial?", "No trial on this site yet. Request a preview on this page. The address stays in the browser. No mail is sent, and no account is created."),
    ]),
    funnel("Open the map", "Receivers, community feeds, mesh nodes, and radio telescopes on one map.", "Open the map", PREVIEW_ALT),
  ])

# ---------------- No Globe ----------------
PAGES["noglobe.app"] = dict(
  nav=[("#layers", "The tests"), ("#board", "Message board"), ("#faq", "Questions")],
  foot=[("#layers", "The tests"), ("#board", "Message board"), ("#faq", "Questions")],
  main=[
    section("layers", "19 flat-earth tests", "Run each test on The Flat Earth, then compare it with the real globe.",
      "Airline routes and seasons draw on The Flat Earth, and seventeen more tests check shadows, stars, sightlines, and old maps.",
      chips(["Global airline routes", "Seasons", "Eratosthenes shadows", "Bedford Level", "Polaris altitude", "Southern flight times", "Chicago skyline from Michigan", "24-hour Antarctic sun", "Foucault pendulum", "Star trails", "Sun and Moon spotlights", "Gleason's 1892 map", "1943 Air Map of the World", "Antarctic rim", "Distance ruler", "Line of sight over water", "Lunar eclipse", "Gyroscope", "Balloons & GPS"])),
    beat_section("board", "Community", "The message board sits on the map.",
      "Anyone can read the board pins. Tap the map to start a topic at that spot.",
      [
        {"img": "visuals/story-ng-flat.jpg", "alt": "An azimuthal Earth inside a stone ring, from the No Globe splash.", "pos": "center",
         "step": "The board", "h": "Topics pinned where they belong.", "p": "Message board pins from everyone sit on the map beside the tests, so a discussion about a route or a sightline stays next to it."},
        {"img": "visuals/story-ng-globe.jpg", "alt": "The real globe in the No Globe splash, with the question Is it a globe.", "pos": "center",
         "step": "Side by side", "h": "The Flat Earth beside the real globe.", "p": "Each test draws on The Flat Earth and sets the result next to the real globe."},
      ]),
    faq([
      ("What is this?", "The Flat Earth, drawn beside the real globe, with 19 tests you can run."),
      ("Is there a message board?", "Yes. Board pins sit on the map, and you can tap the map to start a topic."),
      ("How does the trial start?", "Use the email form at the top of this page. No card on this step."),
    ]),
    funnel("Test the Flat Earth", "Nineteen tests and the message board on one map.", "Test the Flat Earth", TRIAL_ALT),
  ])

# ---------------- Global History ----------------
gh = LAYERS["globalhistory"]
PAGES["globalhistory.app"] = dict(
  nav=[("#layers", "The 90 layers"), ("#span", "The span"), ("#faq", "Questions")],
  foot=[("#layers", "The 90 layers"), ("#span", "The span"), ("#faq", "Questions")],
  main=[
    section("layers", f"{len(gh)} layers", "World history and archaeology, older to newer.",
      "Ruins, wrecks, fossils, expeditions, battles, and recorded disasters, grouped so you can follow one thread at a time.",
      cards([
        ("Ancient ruins, castles, and ghost towns", "Ancient ruins of Africa, Asia, Europe, and the Americas, lost cities, pyramids, submerged cities, megaliths, classic European castles, and ghost towns."),
        ("Migration and human history", "Human evolution, Native American settlement in Beringia, the Oregon, California, Mormon, and Santa Fe trails, the Amistad route, and the Exodus route."),
        ("Explorers and expeditions", "Marco Polo, Lewis and Clark, the voyage of the Beagle, Shackleton, Everest, K2, and Isabella Bird."),
        ("Shipwrecks and maritime history", "Sunken ships of the Atlantic, Pacific, Indian Ocean, Mediterranean, and Great Lakes, ship graveyards, satellite-visible wrecks, and museum ships."),
        ("Battles, wars, and conquerors", "Alexander the Great, the American Revolution, the Civil War, the Napoleonic Wars, both World Wars, Korea, and Vietnam."),
        ("Fossil sites and cities of the dead", "Fossil sites on every continent, and necropolises and cemeteries."),
        ("Historic air and rail disasters", "Commercial aviation crashes by decade, propeller-era crashes, great train wrecks, and plane boneyards seen by satellite."),
        ("Recorded disasters and outbreaks", "Three Mile Island, Chernobyl, Fukushima, nuclear tests, oil spills, environmental disasters, and historic outbreaks from Ebola to SARS."),
        ("Society, fairs, and climate", "World's fairs and expositions, Olympic venues, company towns, government and borders, and climate-linked rise and fall of civilizations."),
      ])),
    beat_section("span", "The span", "From fossil beds to the last century.",
      "Move from older to newer, or jump straight to the thread you came for.",
      [
        {"img": "visuals/hero-globalhistory.jpg", "alt": "A brass hourglass in front of a cracked ring, on a dark ground.", "pos": "82% center",
         "step": "Deep time", "h": "Fossils, ruins, and early journeys.", "p": "Fossil sites and human evolution open the span, followed by ancient ruins and the travels of Marco Polo."},
        {"step": "The modern record", "h": "Expeditions, wrecks, and recorded disasters.", "p": "Polar and mountain expeditions, shipwrecks, aviation and rail disasters, and the nuclear and outbreak record carry the map into recent history."},
      ]),
    faq([
      ("What do I see first?", "Ruins, wrecks, battles, and journeys, in date order."),
      ("How many layers are there?", f"{len(gh)} world history and archaeology layers."),
      ("How does the trial start?", "Use the email form at the top of this page. No card on this step."),
    ]),
    funnel("Open the map", "Ninety layers of world history and archaeology, from older to newer.", "Open the map", TRIAL_ALT),
  ])

# ---------------- Bible ----------------
bh = LAYERS["globalbiblehistory"]
BH_COUNT = 106  # live panel count on Dec 25, 2026 (prod site-layers after PR #767 and #768); the saved prod-e74dc463 copy still lists 100
PAGES["globalbiblehistory.app"] = dict(
  nav=[("#layers", f"The {BH_COUNT} layers"), ("#timeline", "Timeline"), ("#study", "Study tools")],
  foot=[("#layers", f"The {BH_COUNT} layers"), ("#timeline", "Timeline"), ("#study", "Study tools")],
  main=[
    beat_section("timeline", "Timeline", "Press play, from creation to the early church.",
      "The splash video opens the atlas. Then the chronological player moves pins in date order, and each era can be played on its own.",
      [
        {"img": "visuals/hero-globalbiblehistory.jpg", "alt": "A blank scroll under a sunburst, on a dark stone surface.", "pos": "72% center",
         "step": "Play the timeline", "h": "Eleven timeline players.", "p": "Play the full Bible timeline, or one era: Creation, Flood and Babel; Patriarchs and Egypt; Exodus, Conquest and Judges; the United Kingdom; the Divided Kingdom and Exile; Tribe Migrations and Heraldry; Return, Empires and Maccabees; the Life of Jesus; the Early Church and Revelation; and the Fall of Jerusalem (AD 64–70)."},
        {"step": "Fall of Jerusalem", "h": "Fall of Jerusalem & First Jewish–Roman War (AD 64–70).", "p": "The Fall of Jerusalem layer follows the First Jewish–Roman War from AD 64 to the fall of the city in AD 70, with its own timeline player and a prophecy entry."},
        {"step": "Tribe Migrations and Heraldry", "h": "Follow the tribes after the exile.", "p": "The Tribe Migrations and Heraldry layer and its timeline player trace the tribes from the 740–722 BC exile, with heraldry for each tribe. Ancient DNA and Historical Sources pins sit on the Tribe Migrations and Heraldry layers, tying each stop to published genetic studies and historical sources."},
        {"step": "Daniel's 70 Weeks", "h": "An animated chart of Daniel 9.", "p": "Daniel 9:24–27 is drawn as a live-animated chart, beside Daniel 2, 7, 8 and 11 and the prophetic empires."},
      ]),
    section("layers", f"{BH_COUNT} layers", "Eras, routes, territories, and kingdoms.",
      "Each era carries its places, routes, territories, and the world kingdoms of that time.",
      cards([
        ("Creation to the Patriarchs", "Creation, Eden and early rivers; Noah's flood, Babel and the table of nations; Abraham, Isaac, Jacob and Joseph; Joseph and the Hyksos pharaohs; Sodom and Gomorrah; Jacob's flight and return."),
        ("Exodus, Conquest, and Judges", "Israel's slavery and the 18th Dynasty Exodus, the Exodus route and competing routes, the 42 wilderness stations, Joshua's campaigns, the twelve tribes and cities of refuge, tribal allotments, Egypt, the Hittites and the Judges world, and Samson."),
        ("Kingdoms, prophets, and exile", "Saul, David and Solomon, biblical battles, burial sites, Elijah and Elisha, the divided kingdom, and the exile routes."),
        ("Return, Jesus, and the early church", "Ezra and Nehemiah, the Maccabees, Herod, Jesus and his miracles, ancient Jerusalem in 3D, Paul's journeys, the seven churches, Pentecost, and the Fall of Jerusalem and First Jewish–Roman War (AD 64–70)."),
        ("Bible atlas and events", "All Bible places with confidence, the book and chapter map explorer, ancient roads, rivers and seas, covenant boundaries, parables, covenants, prophecies, and visions."),
        ("Archaeology and history", "Archaeology and history layers set the text beside the record of the ancient world."),
      ])),
    section("study", "Study tools", "Ten study tools and timelines.",
      "",
      chips(["Kings & Prophets Synchronism", "Parallel Bible & World History Timeline", "Genealogy & Lifespan Overlap Bars", "Distance & Travel-Time Calculator", "3D Elevation Cross-Section Profile", "Smart Search", "Guided Study & Kids Story Mode", "KJV Bible Reader (Built-in, Offline)", "Custom Study / Sermon Map Builder", "Weights, Measures, Coins & Hebrew Feasts"])),
    faq([
      ("What do I do first?", "Watch the splash, then press play. The pins move in date order, and you can pause."),
      ("How many layers are there?", f"{BH_COUNT} biblical history layers, including the timeline players and study tools."),
      ("Is there a trial?", "No trial on this site yet. Request a preview on this page. The address stays in the browser. No mail is sent, and no account is created."),
    ]),
    funnel("Open the atlas", "Routes, territories, kingdoms, and the timeline, on one map.", "Open the atlas", PREVIEW_ALT),
  ])

# ---------------- War ----------------
wh = LAYERS["globalwarhistory"]
PAGES["globalwarhistory.app"] = dict(
  nav=[("#layers", "Campaigns"), ("#record", "The record"), ("#faq", "Questions")],
  foot=[("#layers", "Campaigns"), ("#record", "The record"), ("#faq", "Questions")],
  main=[
    section("layers", f"{len(wh)} layers", "Campaigns, battles, and the military record.",
      "Battles and wars are placed on the ground they were fought, read from older to newer, for study and remembrance.",
      cards([
        ("Battles, wars, and conquerors", ["Campaigns of Alexander the Great", "American Revolution battle sites", "American Civil War, 1861–1865", "Napoleonic Wars"]),
        ("The twentieth century", ["Western Front 1914–1918", "WWII battles: the Western Front", "Eastern Front", "Korean War", "Vietnam War"]),
        ("Air defense and radar", ["Global military bases", "Missile defense radars", "Surface-to-air missile sites and shootdowns", "Fortress Russia air defence", "The Russian Woodpeckers (Duga radars)", "Lasers and directed-energy weapons"]),
        ("Conflict record", ["Global conflict tracker", "MH17 shot down by SA-11 Buk (2014)", "Historic air disaster record", "National, statewide, local, and inactive groups"]),
      ])),
    beat_section("record", "Educational record", "Nuclear history, told as a record.",
      "Nuclear tests and disasters are shown as history, with the people affected kept in view.",
      [
        {"img": "visuals/hero-globalwarhistory.jpg", "alt": "A compass rose beside a cracked metal plate on a dark map surface.", "pos": "78% center",
         "step": "Nuclear history", "h": "Detonations, test sites, and survivors.", "p": "Global nuclear detonations and test sites, the 2017 North Korean nuclear test mountain collapse, and Global Nuclear Nightmares (Hibakusha). Hiroshima and Nagasaki are kept as a neutral memorial record."},
      ]),
    faq([
      ("What do I see first?", "Campaign maps, terrain, and the dates, older to newer."),
      ("How many layers are there?", f"{len(wh)} military and conflict history layers."),
      ("Is there a trial?", "No trial on this site yet. Request a preview on this page. The address stays in the browser. No mail is sent, and no account is created."),
    ]),
    funnel("Open the campaigns", "Campaign maps and terrain, older to newer.", "Open the campaigns", PREVIEW_ALT),
  ])

# ---------------- Bigfoot ----------------
bf = LAYERS["globalbigfootsightings"]
regions = [n for n in names("globalbigfootsightings") if n not in ("BIGFOOT", "MESSAGE BOARD", "FAMOUS BIGFOOT ENCOUNTERS")]
PAGES["globalbigfootsightings.app"] = dict(
  nav=[("#layers", "The sightings"), ("#board", "Message board"), ("#faq", "Questions")],
  foot=[("#layers", "The sightings"), ("#board", "Message board"), ("#faq", "Questions")],
  main=[
    beat_section("story", "Opening", "The splash video opens the map.",
      "After the splash, the sightings layers and the famous encounters are ready to turn on.",
      [
        {"img": "visuals/hero-globalbigfootsightings.jpg?v=bf20261225a", "alt": "A tall, shaggy figure half behind a tree in a night forest, with a small amber pin on the map.", "pos": "72% center",
         "step": "Sightings", "h": "Reports, placed where they were called in.", "p": "The Bigfoot layer holds the reports, and Famous Bigfoot Encounters adds the best-known cases."},
      ]),
    section("layers", f"{len(bf)} layers", "North American reports and wild-human traditions worldwide.",
      "Regional layers cover the relatives and look-alikes reported around the world.",
      chips(["Bigfoot", "Famous Bigfoot Encounters"] + [r.title().replace("(","(") for r in regions] + ["Message Board"])),
    section("board", "Community", "The message board.",
      "The message board layer puts community posts on the map, so reports and discussion sit together.",
      ""),
    faq([
      ("What do I see first?", "The splash video, then reported sightings and famous encounters."),
      ("How many layers are there?", f"{len(bf)} layers, including the regional traditions and the message board."),
      ("Is there a trial?", "No trial on this site yet. Request a preview on this page. The address stays in the browser. No mail is sent, and no account is created."),
    ]),
    funnel("Open the map", "Sightings, regional traditions, and the message board on one map.", "Open the map", PREVIEW_ALT),
  ])

def build(domain, spec):
    s = (SRC / f"live-{domain}.html").read_text()
    s = s.replace("  </style>", EXTRA_CSS + "  </style>", 1)
    # nav
    nav_new = '<nav class="links" aria-label="On this page">\n' + "\n".join(f'        <a href="{h}">{esc(t)}</a>' for h, t in spec["nav"]) + "\n      </nav>"
    s, n = re.subn(r'<nav class="links" aria-label="On this page">.*?</nav>', nav_new, s, count=1, flags=re.S)
    assert n == 1
    # main
    a = s.index("<main>")
    b = s.index("</main>")
    main = "  <main>\n" + "\n".join(spec["main"]) + "\n  </main>"
    s = s[:a] + main.lstrip() + s[b + len("</main>"):]
    # footer links: replace story/layers/faq entries
    fa, fb = s.index('<ul class="foot-links">'), s.index("</ul>", s.index('<ul class="foot-links">'))
    foot = s[fa:fb]
    foot = re.sub(r'\s*<li><a href="#(story|layers|faq|access)">[^<]*</a></li>', "", foot)
    ins = "".join(f'\n        <li><a href="{h}">{esc(t)}</a></li>' for h, t in spec["foot"])
    foot = foot.replace('<li><a href="/privacy">', ins.lstrip("\n").join(["", ""]) and ('<li><a href="/privacy">'), 1)
    foot = foot.replace('        <li><a href="/privacy">', ins.strip("\n") + '\n        <li><a href="/methodology/">Methodology</a></li>\n        <li><a href="/privacy">', 1)
    s = s[:fa] + foot + s[fb:]
    # quietearth hero ghost button points at #access which still exists
    return s

for d, spec in PAGES.items():
    out = OUT / d
    out.mkdir(parents=True, exist_ok=True)
    (out / "brand-home.html").write_text(build(d, spec))
    print(d, "ok")

# ---------------- Piece 2 polish: single-caution tweaks ----------------
def polish(domain, s):
    if domain == "globalsims.app":
        s = s.replace(" Illustrative models, not forecasts.", "")
        s = s.replace("Nuclear, disease, and chemical and biological models. Not a forecast.", "Nuclear, disease, and chemical and biological models.")
        s = s.replace("<p>Illustrative models only. Not an official warning.</p>", "<p>Illustrative models only.</p>")
    if domain == "quietearth.app":
        s = s.replace("<p>Illustrative recovery models. Memorials stay a neutral record.</p>", "<p>Illustrative recovery models.</p>")
    if domain == "globalwarhistory.app":
        s = s.replace("They stay a record. A members-only conflict layer waits until you join.", "They stay a record.")
    if domain == "sdr-mesh.app":
        # Carry over the hero and metadata from the landing placed on gsapp-sdrmesh at 8:50 PM CT.
        for old, new in SDR_LIVE_HERO:
            assert old in s, old
            s = s.replace(old, new)
    return s

SDR_LIVE_HERO = [
    ("<title>SDR Mesh | Meshtastic, MeshCore, Repeaters</title>", "<title>SDR Mesh | Waterfall, Mesh, Repeaters</title>"),
    ('content="Meshtastic, MeshCore, ham repeaters, and LoRa, heard together on one map."',
     'content="Plug in an RTL-SDR, HackRF, or PortaPack and watch the waterfall. Or pair a Meshtastic or MeshCore node. Repeaters and HF spots are already on the map."'),
    ('"description": "Meshtastic, MeshCore, ham repeaters, and LoRa, heard together on one map."',
     '"description": "Plug in an RTL-SDR, HackRF, or PortaPack and watch the waterfall. Or pair a Meshtastic or MeshCore node. Repeaters and HF spots are already on the map."'),
    ('<meta name="keywords" content="SDR, mesh network, radio, ham radio, nodes, signal map">',
     '<meta name="keywords" content="SDR, RTL-SDR, HackRF, PortaPack, waterfall, Meshtastic, MeshCore, LoRa, ham repeater, FT8, WSPR, CW">'),
    ("<span>Meshtastic.</span><span>MeshCore.</span><span class=\"accent\">On your map.</span>",
     "<span>Your SDR.</span><span>Your mesh.</span><span class=\"accent\">One map.</span>"),
    ('<p class="sub">Ham repeaters, LoRa, and a node on your desk, heard in one place.</p>',
     '<p class="sub">Plug in an RTL-SDR, a HackRF, or a PortaPack and watch the waterfall. Or pair a Meshtastic or MeshCore node and see who it hears.</p>'),
    ('<p class="foot-line">Meshtastic, MeshCore, ham repeaters, and LoRa.</p>',
     '<p class="foot-line">Your SDR waterfall and your Meshtastic or MeshCore node, on one map.</p>'),
]

# ---------------- Methodology & Data Sources pages ----------------
METH = {
 "globalstatus.app": dict(
   lede="Global Status draws its live layers from public feeds and open datasets, and refreshes them on a schedule.",
   groups=[
     ("Air, sea, and space", ["Live air traffic and aircraft emergencies from public ADS-B aggregators, with FAA temporary flight restrictions, flight delays, airports, and airport weather.", "Maritime traffic from public AIS feeds, beside airline routes and shipping chokepoints.", "ISS position, satellite orbits from public orbital element sets, and upcoming launches."]),
     ("Weather, hazards, and the grid", ["Weather radar, US weather alerts, hurricanes, aurora, and space weather from NOAA and partner agencies.", "Earthquakes from USGS and EMSC, plus volcano, tsunami, wildfire, and disaster alerts, river gauges, and coastal water levels.", "Power outage reports for the US, UK, Canada, and Australia, internet outage reports, and public lists of power lines and power plants."]),
     ("News, cameras, radio, and mesh", ["Live Global News from the GDELT Project, placed beside public camera lists.", "Scanner, AM/FM tower, cell tower, and mesh node lists from public community databases.", "The SDR tools read a receiver you connect yourself, and the PyrateRadio guides cover the radio side."]),
   ],
   notes=["Live feeds can lag, drop out, or carry errors from the source. Positions and counts are shown as received.", "The eleven simulators and Grid Tester are schematic tools for learning, not operational products."]),
 "noglobe.app": dict(
   lede="No Globe draws The Flat Earth and the real globe side by side, and runs each test on both.",
   groups=[
     ("The tests", ["The 19 tests use published geometry: airline routes, seasons, shadows, star and pole altitudes, sightlines over water, and historic maps such as Gleason's 1892 map and the 1943 Air Map of the World.", "Each test is drawn on The Flat Earth and set next to the same test on the globe, so the comparison is visible rather than asserted."]),
     ("Maps", ["Coastlines and borders come from public-domain map data, drawn on The Flat Earth and on the real globe."]),
     ("Community", ["Message board pins are posted by visitors and are shown as community content."]),
   ],
   notes=["Historic maps are shown as published, for study and comparison."]),
 "quietearth.app": dict(
   lede="QuietEarth carries the deep catalog of Earth observation, ocean, hazard, and infrastructure layers, drawn from public and open sources.",
   groups=[
     ("Earth observation and weather", ["Satellite imagery and weather layers from NASA, NOAA, and EUMETSAT, including GOES mosaics and Meteosat.", "Precipitation, humidity, temperature, clouds, water vapor, snow, ocean winds, lightning, and tropical cyclones."]),
     ("Water, oceans, and earth", ["Ocean, sea ice, soil moisture, drought, river gauges, and coastal water levels from public agency datasets.", "Biomes and ecoregions, plate tectonics, trenches, and polar research from published scientific datasets."]),
     ("Hazards, infrastructure, and society", ["Earthquakes from USGS and EMSC, plus volcanoes, wildfires, tsunami alerts, atmospheric gases, aerosols, air quality, and outbreak layers.", "Power and internet outages, power plants, emergency services, population, borders, and EPA site lists from public records.", "Civil-defense archives are drawn from published public records and shown as history."]),
   ],
   notes=["Recovery layers are illustrative models of coastlines, biomes, and the long aftermath.", "Imagery and feeds can lag or carry gaps from the source."]),
 "sdr-mesh.app": dict(
   lede="SDR Mesh maps what radios hear: your own receiver, community feeds, communications sites, and the telescopes listening to the sky.",
   groups=[
     ("Your receiver", ["An RTL-SDR, HackRF, or PortaPack connected to your own computer feeds the SDR waterfall. Local ADS-B, UAT, AIS, APRS, ACARS, weather balloon, and utility meter signals are decoded on your side."]),
     ("Community feeds", ["Community ADS-B, UAT, AIS, APRS, ACARS, weather balloon, HD radio, and mesh node reports come from public community networks.", "HF digital spots (FT8, WSPR, CW), ham repeaters, and amateur satellites come from public spotting and repeater directories."]),
     ("Sites, navigation, and the sky", ["AM/FM towers, cell towers, ELF/VLF/ULF sites, ionosondes, submarine cable landings, and radio telescopes come from public and published lists.", "US flight navigation aids (VOR, NDB, DME) come from FAA data.", "Mesh traffic is mapped from the local mesh nodes a paired Meshtastic or MeshCore node hears and from community mesh nodes reported by public networks, including the public MQTT mesh feed, which is carried over the internet. The PyrateRadio guides cover the radio side."]),
   ],
   notes=["Reception depends on your antenna, location, and the reporting network, so coverage is never complete."]),
 "globalsims.app": dict(
   lede="Global Sims runs eleven simulators on one globe: storms, earth and water, impacts, and high-consequence scenarios.",
   groups=[
     ("How the models work", ["Each simulator takes the inputs you set (place, size, path, or magnitude) and draws the reach of the effect with published, simplified formulas.", "Terrain, coastlines, and borders come from public-domain map data, and cities and population from public datasets, so the footprint can be read against real places."]),
     ("The eleven simulators", ["Hurricane, tornado, wildfire, earthquake, volcano, flood and sea-level rise, dam break, asteroid, nuclear, disease, and chemical and biological weapons."]),
   ],
   notes=["Every simulator is a schematic model built for learning. It shows roughly where an effect reaches and what sits inside it, and it is not a substitute for official guidance."]),
 "globalhistory.app": dict(
   lede="Global History places ruins, wrecks, fossils, expeditions, battles, and recorded disasters on one map, older to newer.",
   groups=[
     ("Places and sites", ["Ancient ruins, castles, ghost towns, fossil sites, and necropolises are compiled from published reference works, public heritage registers, and open geographic databases."]),
     ("Journeys and wrecks", ["Explorer and migration routes follow published accounts. Shipwrecks and air and rail disasters follow public wreck databases and historical records."]),
     ("Recorded disasters", ["Nuclear accidents and tests, oil spills, environmental disasters, and historic outbreaks follow published public records."]),
   ],
   notes=["Historic locations can be approximate, and sources sometimes disagree on dates or places."]),
 "globalbiblehistory.app": dict(
   lede="Global Bible History maps the geography behind the text: places, routes, territories, and kingdoms, in date order.",
   groups=[
     ("Places", ["Bible places are compiled from published gazetteers and atlases, and each place carries a confidence level where identification is debated.", "Archaeological discoveries, inscriptions, and manuscript discoveries follow published excavation reports."]),
     ("Routes, territories, and kingdoms", ["Routes, tribal territories, and world kingdoms are drawn from the text and from published historical atlases. Competing proposals, such as the Exodus routes, are shown side by side."]),
     ("Text and study tools", ["The built-in KJV Bible reader uses the public-domain King James Version.", "Timelines, genealogies, and prophecy charts follow the dates given in the text and in published chronologies."]),
     ("Recent additions", ["Fall of Jerusalem & First Jewish–Roman War (AD 64–70), with its own timeline player.", "Joseph & the Hyksos Pharaohs, Israel's Slavery & the 18th Dynasty Exodus, and Egypt, Hittites & the Judges World.", "Ancient DNA & Historical Sources pins on the Tribe Migrations and Heraldry layers, drawn from published genetic studies and historical sources."]),
   ],
   notes=["Where scholars propose different sites or dates, the atlas shows the proposals rather than settling them."]),
 "globalwarhistory.app": dict(
   lede="Global War History places campaigns, battles, and the military record on the ground where they happened, older to newer.",
   groups=[
     ("Battles and campaigns", ["Battle sites and campaign routes follow published military histories and historical atlases."]),
     ("Air defense and radar", ["Military bases, radars, and air defense sites come from published public lists and historical records."]),
     ("Conflict and disaster records", ["The conflict tracker and air disaster records follow public reporting and published investigation records.", "Nuclear tests and disasters are shown as history, drawn from published public records."]),
   ],
   notes=["Historic positions can be approximate, and sources sometimes disagree on dates or places."]),
 "globalbigfootsightings.app": dict(
   lede="Global Bigfoot Sightings maps reported sightings, famous encounters, and regional wild-human traditions.",
   groups=[
     ("Reports", ["Sightings are reports as they were called in, compiled from published report collections and public accounts. A pin marks where a report was placed, not a confirmed finding."]),
     ("Famous encounters and regional traditions", ["Famous encounters and regional traditions such as the Skunk Ape, Yeti, Yowie, and others follow published accounts and folklore collections."]),
     ("Community", ["Message board posts are written by visitors and are shown as community content."]),
   ],
   notes=["Reports are anecdotal and are presented as reported."]),
}

METH_CSS = '''
    /* Methodology page */
    .meth { padding: 3rem 0 1rem; }
    .meth h1 { margin: .2rem 0 1rem; font-family: Georgia, "Iowan Old Style", Palatino, "Palatino Linotype", serif; font-weight: 500; font-size: clamp(2.2rem, 4vw, 3.4rem); line-height: 1.05; letter-spacing: -.02em; }
    .meth h2 { margin-top: 2.2rem; }
    .meth ul { color: var(--muted); max-width: 46rem; padding-left: 1.2rem; }
    .meth li { margin: .35rem 0; }
    .meth .back { display: flex; flex-wrap: wrap; gap: .7rem; margin: 2.4rem 0 1rem; }
'''

def methodology(domain, home):
    spec = METH[domain]
    brand = re.search(r'class="foot-brand" href="/">(?:<svg.*?</svg>)?([^<]+)</a>', home, re.S).group(1).strip()
    open_label = re.search(r'<a class="open" href="/index.html">([^<]+)</a>', home).group(1).strip()
    head = home[:home.index("<body")]
    title = f"Methodology &amp; Data Sources | {esc(brand)}"
    desc = esc(spec["lede"])
    head = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", head, count=1, flags=re.S)
    head = re.sub(r'(<meta (?:name|property)="(?:description|og:description|twitter:description|og:title|twitter:title)" content=")[^"]*(")',
                  lambda m: m.group(1) + (title if "title" in m.group(0) else desc) + m.group(2), head)
    head = head.replace(f'<link rel="canonical" href="https://{domain}/">', f'<link rel="canonical" href="https://{domain}/methodology/">')
    head = head.replace(f'<meta property="og:url" content="https://{domain}/">', f'<meta property="og:url" content="https://{domain}/methodology/">')
    head = re.sub(r'\s*<script type="application/ld\+json">.*?</script>', "", head, count=1, flags=re.S)
    head = head.replace("  </style>", METH_CSS + "  </style>", 1)
    # header: reuse brand header, swap in-page nav for page links
    hdr_a = home.index('<header class="nav">'); hdr_b = home.index("</header>") + len("</header>")
    header = home[hdr_a:hdr_b]
    header = re.sub(r'<nav class="links" aria-label="On this page">.*?</nav>',
                    '<nav class="links" aria-label="Pages">\n        <a href="/">Home</a>\n        <a href="/index.html">' + esc(open_label) + '</a>\n      </nav>', header, count=1, flags=re.S)
    foot_a = home.index('<footer class="brand-foot">'); foot_b = home.index("</footer>") + len("</footer>")
    footer = home[foot_a:foot_b]
    footer = re.sub(r'href="#', 'href="/#', footer)
    header = re.sub(r'href="#', 'href="/#', header)
    groups = "\n".join(
        f"      <h2>{esc(h)}</h2>\n      <ul>\n" + "\n".join(f"        <li>{esc(x)}</li>" for x in items) + "\n      </ul>"
        for h, items in spec["groups"])
    notes = "\n".join(f"        <li>{esc(x)}</li>" for x in spec["notes"])
    main = f'''  <main class="meth">
    <div class="wrap">
      <p class="kicker">{esc(brand)}</p>
      <h1>Methodology &amp; Data Sources</h1>
      <p class="lede">{desc}</p>
{groups}
      <h2>Good to know</h2>
      <ul>
{notes}
      </ul>
      <div class="back">
        <a class="btn" href="/">Back to {esc(brand)} <span aria-hidden="true">→</span></a>
        <a class="btn ghost" href="/index.html">{esc(open_label)}</a>
      </div>
    </div>
  </main>'''
    return head + "<body>\n  " + header + "\n" + main + "\n  " + footer + "\n</body>\n</html>\n"

for d in PAGES:
    p = OUT / d / "brand-home.html"
    home = polish(d, p.read_text())
    p.write_text(home)
    md = OUT / d / "methodology"
    md.mkdir(parents=True, exist_ok=True)
    (md / "index.html").write_text(methodology(d, home))
    print(d, "polished + methodology")
