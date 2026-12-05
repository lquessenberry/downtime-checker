#!/usr/bin/env python3
"""Writes gs_persona/seed/personas.json (the eight hypothesis personas).

Source of truth for the first draft: the 'Global Status buyer personas' Page (Dec 5, 2026).
Run from the repo root:  python3 cms/scripts/build_persona_seed.py
Every persona is seeded as validation status "hypothesis". Layer keys are checked against
gs_core/seed/layers.json and landing ids against gs_marketing/seed/landings.json.
No market statistics: none have a cited source yet.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CUSTOM = ROOT / "cms" / "web" / "modules" / "custom"

P = []


def persona(**kw):
    kw.setdefault("validation", "hypothesis")
    P.append(kw)


persona(
    id="prepared-household", name="Dana Reyes", archetype="Preparedness-minded household", priority="primary", industry="consumer", weight=10,
    summary="Wants one trusted picture of nearby hazards so the family can decide whether to stay, go, or wait.",
    context="Adult in a US household, often in a storm, wildfire, or grid-vulnerable region, planning for outages and severe weather.",
    goals=["Know what is happening near home without opening five official sites.",
           "Understand blast, plume, or outbreak scenarios as education, not as a forecast.",
           "Get a nudge when a warning, outage, or fire appears nearby."],
    pains=["Hazard information is scattered across agencies :: Live map and hazards landings; GLOBAL WILDFIRES, GLOBAL EARTHQUAKES, HURRICANES, GLOBAL WEATHER RADAR, US WEATHER ALERTS, VOLCANO ALERTS, TSUNAMI ALERTS, RIVER GAUGES IN FLOOD (US).",
           "Cannot tell who is in the dark, or who can help :: Outages and infrastructure landings; POWER OUTAGES, internet outages, USA HOSPITALS & TRAUMA CENTERS, USA FIRE DEPARTMENTS, USA POLICE and SHERIFF DEPARTMENTS, population layers.",
           "Nuclear and outbreak stories feel abstract or alarmist :: Nuclear landing, history pins (Trinity, Hiroshima, Nagasaki), yield presets such as Little Boy and Fat Man, and the education-only disclaimer in the help article Are the simulators real predictions?",
           "Learns about a nearby event too late :: Member alerts near you: Severe weather, Earthquakes, Tsunami, Wildfires, Volcanoes, River flooding, Power outages, Unhealthy air, Disease outbreaks."],
    jobs=["When a siren, rumor, or headline hits, open one globe and see whether it affects my county.",
          "When I plan a kit or a route, check hospitals, fire stations, rivers, and the grid around home.",
          "When I want to understand a historic or hypothetical event, run a credited simulator, then close it."],
    triggers=["A tornado, hurricane, wildfire, or winter-storm warning for their county.",
              "A neighborhood outage, or a national story about a detonation, outbreak, or grid failure.",
              "A family argument about how bad it would really be, which sends them to a simulator."],
    features=["Live map, hazards, outages and nuclear landings", "Alerts near you (Member): severe weather, earthquakes, tsunami, wildfires, volcanoes, river flooding, power outages, unhealthy air, disease outbreaks", "Nuclear simulator with history pins and published yield presets", "Hospitals, fire, police and sheriff layers"],
    layers=["nwsalerts", "wildfires", "quakes", "hurricanes", "radar", "volcanoes", "tsunami", "rivers", "outages", "hospitals", "fire", "police", "sheriff", "uspop", "airquality", "disease"],
    landings=["live-map", "hazards", "outages", "nuclear"],
    gaps=["A saved home place with a county watch list, plus actual alert delivery by email or push (alert categories exist; delivery is not wired).",
          "An offline data pack for when the household internet is already down.",
          "A calm what-to-do-next panel that points at official sources, never at advice from the simulators."],
    content_ideas=["Wiki guides: Read a live outage map; What a weather alert looks like on the globe; How to read nuclear rings without treating them as a forecast.",
                   "Landings: live-map, hazards, outages, nuclear; a storm weekend hero tour.",
                   "Newsletter: weekly nearby-hazard digest once mail is on (Resend is the planned provider).",
                   "Forum posts that answer is the power out near me with a landing link and a source credit."],
    channels=["Preparedness forums and Reddit communities", "Local emergency-alert pages", "YouTube weather and homesteading channels", "Neighborhood groups", "NOAA and Ready.gov style official pages"],
    objections=["This looks like fear marketing.", "I already have a weather app, Ready.gov, and the utility outage map.", "The simulators might be mistaken for official guidance.", "Why pay if Free already shows the globe."],
    tiers=["free", "trial", "member"],
    tier_note="Member, after a 14-day trial. Free is the first visit; Try once is the nuclear or disease simulator tease.",
    tag_landings=["global-status", "nuclear", "live-map", "hazards", "outages"],
    tag_kb=["are-simulators-real", "what-is-global-status", "turn-layers-on"],
)

persona(
    id="radio-mesh-operator", name="Marcus Hale", archetype="Ham, SDR, and mesh hobbyist", priority="primary", industry="consumer", weight=20,
    summary="Wants live signals, space weather, and infrastructure context on the same map as the radio already in the shack.",
    context="Licensed amateur or serious scanner and SDR user who also experiments with mesh nodes, APRS, or a local ADS-B feeder.",
    goals=["See aircraft, ships, APRS, mesh, and scanners in one place, including from their own receiver.",
           "Know when GPS is degraded, and when aurora or space weather will change HF conditions.",
           "Share a public, credited map rather than a screenshot of a closed tool."],
    pains=["Signal tools and world maps do not live together :: SDR & MESH group, COMMUNITY FEED, SCANNERS, GLOBAL AM FM TOWERS, GLOBAL MESH NODES, and local SDR layers: ADS-B, AIS, APRS, weather balloons, mesh, UAT, ACARS / VDL2, amateur satellites (Doppler), receiver range.",
           "HF and GPS conditions are a separate chore :: Skies landing; GLOBAL JAMMED GPS SIGNALS, AURORA / SPACE WEATHER, ISS POSITION, SATELLITES, SuperDARN and ionosonde layers, DAY / NIGHT.",
           "Hard to explain failover comms to neighbors :: Public PyrateRadio wiki already in the CMS: P2P / FTA Basics, Key Bands for Analog Failover, Gulf Coast & Caribbean Monitoring, QuietEarth."],
    jobs=["When I plug in an SDR, show local aircraft, vessels, and APRS against the live globe.",
          "When skip or jamming is rumored, check aurora, ionosonde, and GPS interference myself.",
          "When a new operator asks how to stay in touch if the grid fails, send a wiki page, not a rant."],
    triggers=["A geomagnetic storm, visible aurora, or a GPS-issue story.", "A new dongle, mesh node, or ADS-B feeder coming online.", "Field day, a severe-weather net, or a local outage that knocks out cell service."],
    features=["SDR & MESH and COMMUNITY FEED groups", "Skies landing and the space tour", "PyrateRadio wiki: P2P / FTA Basics, Key Bands for Analog Failover, Gulf Coast & Caribbean Monitoring, QuietEarth"],
    layers=["stream", "amfm", "mesh", "jamming", "aurora", "iss", "sats", "daynight", "sdr-adsb", "sdr-ais", "sdr-aprs", "sdr-sonde", "sdr-mesh", "sdr-acars", "sdr-sat", "sdr-range", "community-adsb", "community-aprs", "community-mesh", "cp-superdarn-radars", "cp-global-ionosonde-network"],
    landings=["skies"],
    gaps=["Clearer on-ramps for bringing a local feeder or mesh node into the community feed.",
          "A space-weather and bands briefing tied to AURORA / SPACE WEATHER, written for operators, not astronomers only.",
          "Saved receiver location and range rings that persist across visits (sign-in is still a roadmap item)."],
    content_ideas=["Keep the PyrateRadio wiki as the comms entry; add Global Status wiki pages for SDR setup, community feed, and reading the jamming layer.",
                   "Landings: skies, plus the in-progress space tour; a shack night hero that moves from ADS-B to jamming to aurora.",
                   "Newsletter and forum posts for geomagnetic storms, with credits to the space-weather sources."],
    channels=["QRZ", "ARRL and club nets", "Reddit amateur radio and RTL-SDR threads", "Meshtastic and ADS-B Discord servers", "RepeaterBook", "Amateur satellite lists", "Local hamfests"],
    objections=["I already have SDR software, FlightAware, and a space-weather site.", "FOSS should stay free; I will not pay for a map of public data.", "Community upload and privacy need to be obvious before I share a feed."],
    tiers=["free", "member"],
    tier_note="Member. Free gets them in through wiki and layers; Member unlocks the full catalog and removes ads if gating ships.",
    tag_landings=["skies"],
    tag_wiki=["pyrateradio-home", "pyrateradio-p2p-fta", "pyrateradio-bands", "pyrateradio-gulf-caribbean", "pyrateradio-quietearth"],
)

persona(
    id="county-emergency-manager", name="Priya Shah", archetype="County or regional emergency manager", priority="primary", industry="emergency", weight=30,
    summary="Needs a multi-hazard common operating picture she can brief, without waiting on a vendor GIS project.",
    context="Staff or director in a county, parish, or small-state emergency management office, often covering several hazards with a thin team. First responders are a close adjacent user.",
    goals=["Brief elected officials and incident command with one map of hazards, people, and services.",
           "See infrastructure and response resources next to the live event.",
           "Eventually pull normalized feeds into the tools the office already uses."],
    pains=["Hazards, grid, and services sit in different systems :: Live-map, hazards, outages, and infrastructure landings; outages, radar, alerts, wildfires, quakes, hurricanes, volcanoes, rivers, hospitals, fire, police, sheriff, power plants, USA POWER LINES, USA CELL TOWERS, population.",
           "Cameras and air or sea traffic are a separate login :: LIVE CAMS (US highways, city, Canada and UK roads, border crossings, volcano and nature), LIVE AIR TRAFFIC, GLOBAL MARITIME TRAFFIC, FAA TFR, FLIGHT DELAYS.",
           "Hard to show confidence in a source during a briefing :: Every layer carries a credit; landings name DOE / ORNL ODIN, NASA FIRMS, USGS, NOAA, HIFLD, OpenStreetMap and others. RAG search (phase 1, search-only) can retrieve catalog text."],
    jobs=["When a storm or fire starts, put outages, population, hospitals, and cameras on one globe for the 8 a.m. brief.",
          "When someone asks what else is near that county, search layers instead of hunting folders.",
          "When leadership wants a feed, talk about Data partner API access rather than screen-scraping."],
    triggers=["Activation for weather, wildfire, flood, or a large outage.", "A tabletop exercise, including nuclear or outbreak scenarios.", "Budget season, when a cheap common operating picture is easier to justify than a new GIS contract."],
    features=["Live-map, hazards, outages and infrastructure landings", "Live cams, air traffic, maritime traffic, FAA TFR and flight delays", "Layer credits and the RAG search (phase 1, search-only)", "Data partner API (future)"],
    layers=["outages", "radar", "nwsalerts", "wildfires", "wfigs-incidents", "quakes", "hurricanes", "volcanoes", "rivers", "hospitals", "fire", "police", "sheriff", "powerplants", "powerlines", "celltowers", "uspop", "livecams-ushighways", "livecams-uscity", "aircraft", "ships", "tfr", "delays"],
    landings=["live-map", "hazards", "outages", "infrastructure"],
    gaps=["The Data partner API itself (still described as future).",
          "Saved area briefings, printable or shareable situation snapshots, and org accounts with several seats.",
          "Official-source deep links and timestamps prominent enough for a public information officer.",
          "Insurance and risk teams were named in the stack evaluation as a related Data partner segment; validate them as a sibling to this persona, not a replacement."],
    content_ideas=["Wiki: A county briefing on the globe; Credits you can read aloud; What this is not (not an official warning system).",
                   "Landings aimed at EM and first responders, built from live-map, infrastructure, and hazards.",
                   "ABM outreach to county and state emergency management offices, already named as a starting Data partner segment."],
    channels=["IAEM and state emergency-management associations", "FEMA EMI courses", "County and mutual-aid listservs", "LinkedIn", "Regional fusion or EM briefings", "NWS chat with warning coordination meteorologists"],
    objections=["This is not an accredited warning or dispatch system.", "Procurement, records-retention, and accessibility rules are slow.", "We already pay for WebEOC, GIS, or a state portal.", "Sensitive layers must stay opt-in and coarse; crime data is a policy commitment (county-level, opt-in) and is not in the current 619-layer catalog."],
    tiers=["member", "partner"],
    tier_note="Data partner for the office (sales-led, custom). Member for personal or after-hours use.",
    tag_landings=["live-map", "hazards", "outages", "infrastructure"],
)

persona(
    id="newsroom-researcher", name="Jordan Blake", archetype="Journalist or newsroom researcher", priority="primary", industry="media", weight=40,
    summary="Needs a sourced, fast geographic picture for a breaking story, with credits that can survive an editor.",
    context="Reporter, visuals editor, or researcher at a regional or national newsroom covering disasters, outages, conflict, or infrastructure.",
    goals=["Orient a story on a map in minutes, with a named source on every overlay.",
           "Compare live events with history: past quakes, nuclear tests, outbreaks, or crashes.",
           "Avoid unsourced graphics that the newsroom cannot defend."],
    pains=["Breaking maps are either slow or unsourced :: All shipped landings; live layers with credits; LIVE WORLD NEWS language layers; RAG search over catalog and wiki text.",
           "Conflict, jamming, and traffic are hard to show together :: Skies landing; LIVE AIR TRAFFIC, GLOBAL MARITIME TRAFFIC, GLOBAL JAMMED GPS SIGNALS, GLOBAL CONFLICT TRACKER, GLOBAL MILITARY BASES.",
           "Historical context lives in another tool :: Nuclear history pins and presets; GLOBAL NUCLEAR DETONATIONS AND TEST SITES; Chernobyl and Fukushima history layers; USGS quake archives; aviation-crash history packs."],
    jobs=["When a story breaks, open the matching landing, grab a credited frame, and start calling sources.",
          "When an editor asks says who, point at the layer credit and the timestamp.",
          "When doing a feature, overlay history and live conditions on the same globe."],
    triggers=["A large outage, hurricane, quake, jamming report, or conflict escalation.", "An anniversary of a nuclear test or historic detonation.", "A graphics desk looking for a free, credited globe instead of a one-off commission."],
    features=["All shipped landings", "Layer credits and timestamps", "LIVE WORLD NEWS language layers", "Nuclear history pins and presets", "RAG search over catalog text"],
    layers=["outages", "aircraft", "ships", "jamming", "conflicts", "bases", "wildfires", "quakes", "news-en", "cp-global-nuclear-detonations", "cp-chernobyl-1986-meltdown", "cp-fukushima-2011-meltdown", "usgs-4-5-week"],
    landings=["global-status", "nuclear", "outages", "skies", "hazards"],
    gaps=["Export of a still or short clip with baked-in credits and time, suitable for a newsroom CMS.",
          "Saved collections and a newsroom seat on Data partner.",
          "Stronger search answers that quote sources only, still search-first, never unsourced narration."],
    content_ideas=["Wiki: How to credit a Global Status map in a story; What the jamming layer does and does not show.",
                   "Landing scenarios tied to news pegs: outages, skies, nuclear history, hazards.",
                   "ABM to regional newsrooms, already named as a starting Data partner segment. Short X posts that link a landing when a notable event is on the globe."],
    channels=["IRE and NICAR", "Newsroom Slacks", "X", "Newsletter group chats", "Journalism faculty lists", "Source-document communities"],
    objections=["We cannot publish a map we cannot independently verify.", "NUKEMAP, FIRMS, FlightRadar, and agency maps already exist.", "Legal and standards desks will reject anything that looks unofficial or sensational."],
    tiers=["member", "partner"],
    tier_note="Member for an individual desk. Data partner for a newsroom that wants feeds.",
    tag_landings=["global-status", "nuclear", "outages", "skies", "hazards"],
    tag_kb=["how-fresh-is-the-data"],
)

persona(
    id="noc-sre-engineer", name="Chris Nguyen", archetype="IT, SRE, or NOC staff watching outages", priority="secondary", industry="telecom", weight=50,
    summary="Wants to see whether a customer incident is a local bug or part of a wider power, internet, or routing failure.",
    context="On-call engineer at a mid-size software company, regional ISP, or enterprise NOC who already lives in status pages and traffic dashboards.",
    goals=["Separate an application incident from a regional power or internet outage.", "Show leadership a geographic picture, not only a list of red checks."],
    pains=["Status pages do not show the physical grid or last-mile power :: Outages landing: POWER OUTAGES, USA INTERNET OUTAGES, GLOBAL INTERNET OUTAGES, UNITED KINGDOM POWER OUTAGES, plus Canada and Australia power outages.",
           "Infrastructure context is missing from ping checks :: Infrastructure landing; GLOBAL POWER PLANTS, USA POWER LINES, USA CELL TOWERS, GLOBAL SUBMARINE TELECOMMUNICATION CABLE LANDINGS."],
    jobs=["When error rates jump in one region, check power and internet outages before paging the wrong team.", "When writing an incident review, attach a credited map of the outage footprint."],
    triggers=["A multi-customer incident, a cloud-region scare, or a widely reported fiber or power cut."],
    features=["Outages landing", "Infrastructure landing", "US, UK, Canada and Australia power outage layers", "US and global internet outage layers"],
    layers=["outages", "ukout", "caout", "auout", "inetusa", "inetglobal", "powerplants", "powerlines", "celltowers", "cp-global-submarine-cable-landings"],
    landings=["outages", "infrastructure"],
    gaps=["Webhooks or a Data partner feed into Slack and PagerDuty.", "Saved regions that match service territories, and a comparison with the original downtime-checker catalogs."],
    content_ideas=["Wiki: Is this outage yours or the grid's? Landing: /l/outages. Newsletter flags for large US or global internet events."],
    channels=["Status-page Slack and Discord rooms", "Reddit sysadmin and networking threads", "SRE and NANOG lists", "Vendor outage accounts on X", "Internal incident channels"],
    objections=["Down Detector, IODA, ThousandEyes, and the utility map may already be enough.", "A pretty globe is not an SLO."],
    tiers=["free", "member", "partner"],
    tier_note="Member for an individual on-call. Data partner later if an org wants a feed.",
    tag_landings=["outages", "infrastructure"],
)

persona(
    id="fleet-dispatcher", name="Elena Vasquez", archetype="Traveler, logistics, or fleet dispatcher", priority="secondary", industry="logistics", weight=60,
    summary="Needs to see whether weather, cameras, ports, or air delays will stop a route today, not next week.",
    context="Dispatcher or operations lead for a regional fleet, freight, or delivery team. Travelers and drivers are a lighter, adjacent audience for the same layers.",
    goals=["Reroute around storms, closed crossings, port congestion, or airport delays.", "Confirm conditions with a camera, not only a forecast icon."],
    pains=["511, cameras, weather, and ports are four tabs :: LIVE CAMS including US HIGHWAYS, US CITY CAMERAS, CANADA ROADS, UK ROADS, EUROPE ROADS, ASIA & PACIFIC ROADS, BORDER CROSSINGS; HURRICANES, GLOBAL WEATHER RADAR, US WEATHER ALERTS; GLOBAL MARITIME TRAFFIC, U.S. PRINCIPAL PORTS.",
           "Air cargo and flight holds are a separate world :: Skies landing; LIVE AIR TRAFFIC, FLIGHT DELAYS, FAA TFR, GLOBAL AIRPORTS.",
           "A storm also knocks out fuel, cell, or depots :: Outages and infrastructure landings; power and internet outages, cell towers, hospitals and fire if a driver is stranded."],
    jobs=["When a driver calls about ice, smoke, or a backup, put the highway camera and radar on the same globe.", "When a port or airport stalls, see ships, delays, and weather together."],
    triggers=["A hurricane, blizzard, wildfire smoke day, or a border or port disruption."],
    features=["Live cams layers", "Radar, weather alerts and hurricanes", "Maritime traffic and principal ports", "Air traffic, flight delays and TFRs"],
    layers=["livecams-ushighways", "livecams-uscity", "livecams-canada", "livecams-uk", "livecams-europe", "livecams-asiapac", "livecams-border", "hurricanes", "radar", "nwsalerts", "ships", "bts-ports", "aircraft", "delays", "tfr", "airports", "outages", "celltowers"],
    landings=["skies", "hazards", "outages"],
    gaps=["Route-shaped alerts, not only a radius around one point.", "Deeper, searchable DOT camera coverage as state feeds continue to land, with the agency credit on each still."],
    content_ideas=["Wiki: Read highway cameras with radar and alerts. A dispatch-oriented landing that reuses skies, hazards, and live cams. Seasonal newsletter items before hurricane and winter seasons."],
    channels=["Dispatch software communities", "Freight and trucking forums", "State 511 pages", "DOT camera sites", "Driver Facebook groups", "FlightAware-style aviation tools for air cargo"],
    objections=["The state 511 app and our TMS already do this.", "Cameras go stale, and I will not trust a map that is behind the road."],
    tiers=["free", "member"],
    tier_note="Member. Data partner only if a carrier wants a feed into dispatch software.",
    tag_landings=["skies", "hazards"],
)

persona(
    id="civics-geography-teacher", name="Sam Ortega", archetype="Teacher or student (civics, geography, modern history)", priority="secondary", industry="education", weight=70,
    summary="Wants a careful, credited globe for class, including historic nuclear effects, without turning the lesson into spectacle.",
    context="High-school or early-college teacher, or a student preparing a project, working with limited budget and a need for age-appropriate framing.",
    goals=["Show historic detonations and live Earth systems on real terrain, with sources students can cite.", "Keep the tone educational. Simulators are models, not predictions."],
    pains=["Nuclear history is a diagram, not a place :: Nuclear landing with Trinity, Hiroshima, and Nagasaki in the history set; Little Boy, Fat Man, and Gadget presets; the historic replay now being built; GLOBAL NUCLEAR DETONATIONS AND TEST SITES; hibakusha history layer.",
           "Earth science layers are spread across agency sites :: Hazards landing; quakes, volcanoes, wildfires, hurricanes, plate boundaries, population, DAY / NIGHT, space layers for ISS and aurora.",
           "Students cannot tell a model from a forecast :: Help article Are the simulators real predictions?; credits on every layer; Try once as a supervised classroom run."],
    jobs=["When teaching August 1945 or a test-site lesson, fly the class to the place and show published damage rings, then discuss limits of the model.", "When teaching hazards or climate-adjacent geography, use live and historical layers with named agencies."],
    triggers=["An anniversary, a textbook chapter, or a current event the class wants to locate."],
    features=["Nuclear landing and the historic replay", "Hazards landing", "Layer credits", "Try once simulator run"],
    layers=["wildfires", "quakes", "volcanoes", "hurricanes", "usgs-plates", "uspop", "worldpop", "daynight", "iss", "aurora", "cp-global-nuclear-detonations", "cp-global-nuclear-nightmares-hibakusha", "cp-global-plate-tectonics"],
    landings=["nuclear", "hazards"],
    gaps=["A classroom lesson pack: timed tour, discussion prompts, and a one-page credit sheet.",
          "A teacher-controlled Try once or classroom Member SKU, only if interviews show schools will pay.",
          "Clearer age-appropriate framing for chem/bio and disease simulators, which may be wrong for many classrooms."],
    content_ideas=["Wiki lesson guides for the nuclear history replay and for fires, quakes, and storms. University hazard and geography programs are already a named Data partner ABM segment."],
    channels=["NCSS and geography-teacher associations", "State education Facebook groups", "Department Slack or email lists", "Museum and curriculum sites", "University hazard and geography programs"],
    objections=["Parents and administrators may see the nuclear simulator as inappropriate.", "Schools have no budget, and students will stay on Free forever.", "Chromebooks and blocked WebGL will fail the live globe; poster landings help, but a lesson still has to work offline or on a projector."],
    tiers=["free", "trial"],
    tier_note="Free and Try once are the realistic start. A classroom Member plan is a hypothesis only; school budgets are unproven.",
    tag_landings=["nuclear", "hazards"],
    tag_kb=["are-simulators-real"],
)

persona(
    id="aviation-space-watcher", name="Avery Lin", archetype="Aviation and space enthusiast", priority="secondary", industry="consumer", weight=80,
    summary="Wants to follow aircraft, satellites, aurora, and launch geography as a living sky, not as separate hobby sites.",
    context="Spotter, student pilot, or space-weather follower who already uses flight and satellite trackers and would stay longer if the globe also showed jamming, TFRs, and the day/night line.",
    goals=["Watch live air traffic, the ISS, and satellites against real Earth imagery.", "Understand GPS interference, TFRs, and aurora as part of the same sky."],
    pains=["Aircraft, space, and weather tools do not share a globe :: Skies landing and the in-progress space tour; LIVE AIR TRAFFIC, ISS POSITION, SATELLITES, AURORA / SPACE WEATHER, DAY / NIGHT, GLOBAL SPACE CENTERS AND LAUNCH SITES, radio-telescope and space-communications sites, NASA GIBS imagery layers.",
           "The sky has rules and interference, not only tracks :: FAA TFR, FLIGHT DELAYS, GLOBAL AIRPORTS, GLOBAL JAMMED GPS SIGNALS, Aircraft emergencies alert, amateur satellites (Doppler)."],
    jobs=["When the ISS or a bright pass is due, open the globe and see the track over the night line.", "When a TFR, delay, or jamming story appears, locate it next to live traffic."],
    triggers=["A visible ISS pass, aurora at mid-latitudes, a notable launch, or a widely shared jamming or TFR story."],
    features=["Skies landing and the space tour", "ISS, satellites, aurora and day/night layers", "FAA TFR, flight delays and airports", "GPS jamming layer"],
    layers=["aircraft", "airports", "tfr", "delays", "iss", "sats", "aurora", "daynight", "jamming", "cp-global-space-centers-launch-sites", "cp-global-radio-telescopes", "sdr-sat"],
    landings=["skies", "global-status"],
    gaps=["The guided space-tour landing, with the same instant poster and smooth fly-through as the other heroes.", "Pass predictions and a notify-me alert for ISS or aurora near a saved place."],
    content_ideas=["Wiki: Watch the ISS on Global Status; Read the aurora and jamming layers. Newsletter items on visible aurora and launches, always with credits."],
    channels=["Flight-tracking communities", "ADS-B Discord and forums", "Reddit space and aviation threads", "Space-weather sites", "Launch-viewing groups", "Amateur satellite operators (overlap with Marcus)"],
    objections=["FlightAware, ADS-B sites, and satellite apps already scratch the itch.", "If the tour is slow or the poster is stale, they will bounce."],
    tiers=["free", "member"],
    tier_note="Free to start, Member if alerts, the full simulator catalog, or an ad-free sky tour matter.",
    tag_landings=["skies"],
)


def main():
    layers = {l["key"] for l in json.load(open(CUSTOM / "gs_core/seed/layers.json"))["items"]}
    # hazards, outages, skies and infrastructure ship with feat/cms-landing-scenarios; until that merges,
    # gs_persona skips landings that do not exist yet, and `drush gs:persona:seed` links them later.
    landings = {l["id"] for l in json.load(open(CUSTOM / "gs_marketing/seed/landings.json"))["items"]} | {"hazards", "outages", "skies", "infrastructure"}
    kb = {k["id"] for k in json.load(open(CUSTOM / "gs_support/seed/kb.json"))["items"]}
    wiki = {k["id"] for k in json.load(open(CUSTOM / "gs_support/seed/wiki.json"))["items"]}
    bad = []
    for p in P:
        bad += ["%s layer %s" % (p["id"], k) for k in p["layers"] if k not in layers]
        bad += ["%s landing %s" % (p["id"], k) for k in p["landings"] + p.get("tag_landings", []) if k not in landings]
        bad += ["%s kb %s" % (p["id"], k) for k in p.get("tag_kb", []) if k not in kb]
        bad += ["%s wiki %s" % (p["id"], k) for k in p.get("tag_wiki", []) if k not in wiki]
        assert "osint" not in json.dumps(p).lower(), p["id"]
    if bad:
        raise SystemExit("unknown references:\n  " + "\n  ".join(bad))
    out = CUSTOM / "gs_persona" / "seed" / "personas.json"
    out.write_text(json.dumps({"_doc": "Hypothesis personas (Dec 5, 2026). Seeded add-only by gs_persona; never overwrites edits. Built by cms/scripts/build_persona_seed.py.", "items": P}, indent=1, ensure_ascii=False) + "\n")
    print("wrote", out.relative_to(ROOT), len(P), "personas")


if __name__ == "__main__":
    main()
