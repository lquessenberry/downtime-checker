"""Spec for gs_app_data (read by build_app_data.py).

Same shape as module_specs.py: every field is (name, type, label, extra, help).
"node_types" are new bundles owned by gs_app_data; "extend" adds fields to
existing gs_core bundles (gs_simulator, gs_layer ...) without touching gs_core's
own config. Reused field names keep their existing storage.
"""
from module_specs import H, MN, STATUS, NOTES

WEIGHT = ("field_weight", "integer", "Order", {}, H("Lower numbers list first. Leave empty for alphabetical.", 10))
REF_URL = ("field_reference_url", "link", "Source", {},
           H("Where the number comes from: a public report, archive or reference page. Shown as the citation in the app.",
             "https://ota.fas.org/reports/7906.pdf"))
YIELD = ("field_yield_kt", "float", "Yield (kilotons)", {"min": 0},
         H("Explosive yield in kilotons of TNT. 1 megaton = 1000. Small devices can use decimals (0.02 = 20 tons).", 15))
BURST = ("field_burst_type", "list_string", "Burst type", {"list": "burst_type"},
         H("The default for this weapon; visitors can switch. Airburst: above the ground, wider blast, little fallout. Ground burst: at the surface, smaller rings, heavy fallout.", "air",
           "The simulator sets each ring's radius from the yield, this burst type and the burst height."))
ALT = ("field_burst_altitude_m", "integer", "Default burst height (metres)", {"min": 0},
       H("Height above the ground for an airburst. Leave empty and the simulator uses the height that spreads 5 psi furthest for this yield. Ignored for ground bursts.", 580))

SIM = ("field_simulator", "entity_reference", "Simulator", {"target": ("node", ["gs_simulator"]), "required": True},
       H("The simulator (weapon, chemical, biological agent or disease) this belongs to.", "COVID-19"))
TEXT = ("field_zone_text", "string_long", "Text", {},
        H("Plain sentences shown to visitors. No HTML.", "Patients are isolated and given supportive care."))
PCT = lambda name, label, help, ex: (name, "float", label, {"min": 0, "max": 100}, H(help, ex))
COUNT = lambda name, label, help: (name, "integer", label, {"min": 0}, H(help, 137))

APP_DATA = {
    "group": "gs_app_data", "group_label": "Global Status app data",
    "group_description": "Simulator catalogs, layer counts, ticker, station links, alert categories and the ideas backlog.",
    "lists": {
        "burst_type": [("air", "Airburst"), ("surface", "Ground (surface) burst")],
        "weapon_status": [("in_service", "In service"), ("retired", "Retired"), ("test_only", "Test device only"),
                          ("designed", "Designed, never built or deployed"), ("improvised", "Improvised device (estimate)"),
                          ("hypothetical", "Hypothetical")],
        "blast_effect": [("fireball", "Fireball"), ("overpressure", "Blast overpressure"), ("thermal", "Thermal (burns)"),
                         ("radiation", "Prompt radiation")],
        "place_kind": [("history", "History (event or use)"), ("origin", "Origin or discovery"), ("possession", "Country with a programme or stockpile"),
                       ("test_site", "Test site"), ("design", "Design or production site")],
        "card_field": [("title", "Name"), ("distance", "Distance from you"), ("place", "Place and region"), ("updated", "Last updated"),
                       ("status", "Online or offline"), ("source", "Source credit"), ("link", "Website or stream link"),
                       ("summary", "Summary"), ("caveat", "Caveat")],
        "ticker_kind": [("info", "Information"), ("alert", "Alert"), ("feature", "New feature"), ("status", "Service status")],
        "alert_severity": [("minor", "Minor"), ("moderate", "Moderate"), ("severe", "Severe"), ("extreme", "Extreme")],
        "data_mode": [("live", "Live (updates on a schedule)"), ("static", "Static (saved data, changes by hand)")],
        "count_source": [("features", "Count the layer's pins or features"), ("endpoint", "Ask a count endpoint"),
                         ("fixed", "Show the fixed number below"), ("none", "No count")],
        "threshold_unit": [("none", "None (fireball edge)"), ("psi", "psi (overpressure)"), ("cal_cm2", "cal/cm² (heat)"),
                           ("rem", "rem (radiation dose)")],
    },
    "extend": {
        "gs_layer": [
            ("field_data_mode", "list_string", "Live or static", {"list": "data_mode"},
             H("Live layers update on a schedule and count as online or offline. Static layers show saved data.", "live")),
            ("field_update_cadence", "integer", "Updates every (seconds)", {"min": 0},
             H("How often the feed behind this layer is refreshed, in seconds, as shown to visitors (\"updated every 3 min\"). 0 or empty for static layers.", 180,
               "This is the published schedule. Server polling is set on the job (Wiring): never faster than every 5 minutes, or 3 for aircraft.")),
            ("field_count_when_off", "boolean", "Show count when off", {},
             H("Tick to keep this layer's count visible in the panel even when the layer is switched off.")),
            ("field_count_source", "list_string", "Count comes from", {"list": "count_source"},
             H("Where the panel's number comes from: the layer's own pins, a count endpoint, a fixed number, or no count.", "features")),
            ("field_count_endpoint", "string", "Count endpoint", {"max": 255},
             H("Path or URL that returns {\"count\": n} when Count comes from is a count endpoint. Leave empty otherwise.", "/api/v1/counts/aircraft.json")),
            ("field_static_count", "integer", "Fixed count", {"min": 0},
             H("The number to show when Count comes from is a fixed number, for example the size of a saved dataset.", 139645)),
            ("field_count_label", "string", "Count label", {"max": 64},
             H("Short word after the number, plural. Leave empty for the default (\"items\").", "towers")),
            ("field_show_tally", "boolean", "Show online / offline tally", {},
             H("Tick for live feeds where each item can be online or offline (stations, nodes, cameras). The panel shows both numbers.")),
        ],
        "gs_data_source": [
            ("field_free_tier_only", "boolean", "Free tier only", {},
             H("Tick when this source's licence keeps it out of paid plans. The app then offers it on the free tier only.", None,
               "For example GPL-3 historical borders, or GADM. The licence acknowledgement lists the restriction.")),
        ],
        "gs_simulator": [
            YIELD, BURST, ALT,
            ("field_weapon_year", "integer", "Year", {},
             H("The year the weapon was first used, tested or fielded. Shown next to the name in the weapon list.", 1945)),
            ("field_weapon_country", "string", "Country", {},
             H("The country that built or tested it, as visitors would say it.", "United States")),
            ("field_weapon_status", "list_string", "Weapon status", {"list": "weapon_status"},
             H("Whether it is in service, retired, a test device or an estimate. Sorts the weapon list and labels each entry.", "retired")),
            REF_URL,
            PCT("field_treated_cfr", "Deaths with care (%)", "Share of cases who die with medical care and control measures, as a percent. Shown as the treated outcome.", 0.9),
            PCT("field_untreated_cfr", "Deaths without care (%)", "Share of cases who die without care, as a percent. Shown as the untreated outcome.", 0.9),
        ],
    },
    "extend_terms": {
        "gs_layer_group": [
            ("field_group_expanded", "boolean", "Open by default", {},
             H("Tick to show this group opened in the layer panel the first time someone visits. Leave unticked to show it folded.")),
            ("field_card_fields", "list_string", "Pin card fields", {"list": "card_field", "cardinality": -1},
             H("Which details a pin card shows for pins in this group's layers, in this order. Leave empty for the default card.", "distance",
               "Used by the pin-radius panel: tapping a pin within the chosen radius opens a card with these fields.")),
        ],
    },
    "node_types": {
        "gs_blast_zone": {
            "label": "Nuke Simulator zone",
            "intro": "One damage ring the Nuke Simulator draws around ground zero: its colour, the effect threshold that sets its edge, and the share of people killed or injured inside it. The app works out the radius for each yield; this record holds the labels, colours and percentages.",
            "checklist": ["Percentages are for people inside this ring, not totals", "Cite a public source for the threshold and percentages", "Colours run from the most damaged (red) outward to the least (yellow)"],
            "fields": [
                MN,
                ("field_effect", "list_string", "Effect", {"list": "blast_effect", "required": True},
                 H("Which physical effect sets the edge of this ring.", "overpressure")),
                ("field_threshold", "float", "Threshold", {"min": 0},
                 H("The value at the ring's outer edge, in the unit below. For overpressure, 5 means the ring ends where the blast falls to 5 psi. Leave empty for the fireball.", 5)),
                ("field_threshold_unit", "list_string", "Threshold unit", {"list": "threshold_unit", "default": "psi"},
                 H("The unit of the threshold.", "psi")),
                ("field_color", "string", "Colour (#hex)", {},
                 H("The fill colour of the ring on the globe, as a hex code.", "#e65100")),
                ("field_fatality_percent", "integer", "Killed (%)", {"min": 0, "max": 100},
                 H("The share of people inside this ring who die, from 0 to 100. The simulator shows deaths as a percentage by distance, never as a total.", 50)),
                ("field_injury_percent", "integer", "Injured (%)", {"min": 0, "max": 100},
                 H("The share of people inside this ring who are injured but survive, from 0 to 100.", 40)),
                ("field_zone_text", "string_long", "Popup text", {},
                 H("One or two plain sentences shown when a visitor taps the ring.", "Most buildings collapse. About half the people here are killed.")),
                WEIGHT, REF_URL, STATUS, NOTES,
            ]},
        "gs_sim_ring": {
            "label": "Simulator ring",
            "intro": "One ring drawn around the starting point of a chemical, biological or disease simulation, like Isolation & care or Contact tracing. Sizes are relative (0 to 1) and the app scales them. Rings grow over time with the simulator's timeline steps.",
            "checklist": ["Rings show how a response is organized, not a measured distance", "Order inner to outer"],
            "fields": [MN, SIM,
                       ("field_ring_radius", "float", "Relative size", {"min": 0, "max": 1},
                        H("The ring's size from 0 to 1, relative to the largest ring at the first step.", 0.22)),
                       ("field_ring_share", "float", "Share of cases", {"min": 0, "max": 1},
                        H("The share of cases expected inside this ring, from 0 to 1. Leave empty when it does not apply.", 0.22)),
                       ("field_color", "string", "Colour (#hex)", {}, H("The ring colour, as a hex code.", "#ef4444")),
                       TEXT, WEIGHT, STATUS]},
        "gs_sim_stage": {
            "label": "Simulator stage",
            "intro": "One stage of illness or exposure in a simulator, like Incubation or Severe signs: when it happens, which ring it belongs to and what people experience.",
            "checklist": ["Plain words a visitor understands", "When is a time span, e.g. 2 to 14 days"],
            "fields": [MN, SIM,
                       ("field_stage_when", "string", "When", {}, H("When this stage happens, in plain words.", "2 to 14 days")),
                       ("field_stage_ring", "string", "Ring", {}, H("The machine name of the ring this stage belongs to (the part after the colon).", "care")),
                       TEXT,
                       ("field_untreated_remaining", "string", "Time left untreated", {}, H("How long an untreated person has from this stage, in plain words. Leave empty when it does not apply.", "~10 to 21 days")),
                       WEIGHT, STATUS]},
        "gs_sim_step": {
            "label": "Simulator timeline step",
            "intro": "One step on a simulator's timeline (Day 1, Week 2, Month 1 ...). The rings grow from step to step, and each step gives illustrative infections and deaths with and without care for the slider.",
            "checklist": ["Figures are illustrative, not predictions", "Days count from the first case (day 0)"],
            "fields": [MN, SIM,
                       ("field_day", "integer", "Day", {"min": 0}, H("Days since the first case or release. The timeline slider orders steps by this.", 14)),
                       TEXT,
                       COUNT("field_treated_infections", "Infections with care", "Illustrative people infected by this day with care and control measures."),
                       COUNT("field_treated_deaths", "Deaths with care", "Illustrative deaths by this day with care and control measures."),
                       COUNT("field_untreated_infections", "Infections without care", "Illustrative people infected by this day without care."),
                       COUNT("field_untreated_deaths", "Deaths without care", "Illustrative deaths by this day without care."),
                       ("field_cohorts", "string_long", "Ring stages (JSON)", {},
                        H("Which stage each ring is at on this day, as JSON: ring machine name to stage machine name.", '{"care": "progressive"}')),
                       ("field_ring_sizes", "string_long", "Ring sizes (JSON)", {},
                        H("How far each ring has grown by this day, as JSON: ring machine name to a share of its full size (0 to 1).", '{"site": 0.2, "exposure": 0.55}')),
                       WEIGHT, STATUS]},
        "gs_sim_place": {
            "label": "Simulator historic place",
            "intro": "A historic place pinned while a simulator is open: a test site, where a weapon was used or designed, where a disease was first found, or a country with a programme. Pins are hidden again when the simulator closes.",
            "checklist": ["Country-level pins for programmes and stockpiles, never a private site", "Cite the source in the summary"],
            "fields": [MN, SIM,
                       ("field_place_kind", "list_string", "Kind", {"list": "place_kind", "default": "history"},
                        H("What happened here. Programmes and stockpiles are pinned at the country's centre.", "test_site")),
                       ("field_geo", "geofield", "Location", {}, H("Where the pin goes: latitude and longitude.", "34.3946, 132.4548")),
                       ("field_place", "string", "Place", {}, H("The place name as visitors would say it.", "Hiroshima, Japan")),
                       ("field_date_label", "string", "Years", {}, H("When, as shown on the pin.", "1945")),
                       ("field_summary", "text_long", "Summary", {}, H("One or two plain sentences.", "First combat use.")),
                       WEIGHT, STATUS]},
        "gs_ticker_item": {
            "label": "Ticker message",
            "intro": "A message in the ticker along the bottom of the map. Keep it to one short sentence. Messages can start and stop on their own dates; live counts and offline feeds are added by the app.",
            "checklist": ["One sentence, under 160 characters", "No intelligence-agency jargon", "Set an end date for anything time-limited"],
            "fields": [MN,
                       ("field_ticker_text", "string", "Message", {"required": True},
                        H("The words that scroll past. Plain text, one sentence, at most 160 characters.", "Live air traffic now updates every 3 minutes.")),
                       ("field_ticker_kind", "list_string", "Kind", {"list": "ticker_kind", "default": "info"},
                        H("Sets the colour and the small label in front of the message.", "feature")),
                       ("field_ticker_link", "link", "Link", {},
                        H("Optional page to open when the message is tapped.", "https://globalstatus.app/#layers")),
                       ("field_show_from", "datetime", "Show from", {},
                        H("First moment the message appears. Leave empty to show it straight away.", "2026-12-01 09:00")),
                       ("field_show_until", "datetime", "Show until", {},
                        H("Last moment the message appears. Leave empty to keep it until it is paused.", "2026-12-08 23:59")),
                       WEIGHT, STATUS, NOTES]},
        "gs_alert_category": {
            "label": "Alert category",
            "intro": "A kind of alert visitors can follow, such as severe weather or earthquakes: which layers feed it, whether it is on for new visitors, how close an event must be and how serious before it is shown. Visitors can change these for themselves.",
            "checklist": ["Name it the way visitors would", "Pick the layers that feed it", "Start new categories off unless they matter to almost everyone"],
            "fields": [MN,
                       ("field_alert_description", "string_long", "Description", {},
                        H("One plain sentence shown under the name in the alert settings.", "Tornado, flood and winter storm warnings from the National Weather Service.")),
                       ("field_alert_layers", "entity_reference", "Layers that feed it", {"target": ("node", ["gs_layer"]), "cardinality": -1},
                        H("The layers whose new items raise an alert in this category.", "US WEATHER ALERTS")),
                       ("field_default_on", "boolean", "On for new visitors", {},
                        H("Tick to switch this category on for people who have not chosen yet.")),
                       ("field_default_radius_mi", "integer", "Alert distance (miles)", {"min": 1, "max": 5000},
                        H("Alert only for events within this distance of the visitor, unless they change it.", 50)),
                       ("field_min_severity", "list_string", "Lowest severity", {"list": "alert_severity", "default": "moderate"},
                        H("Events below this level are not alerted. Sources without a severity count as moderate.", "severe")),
                       ("field_icon_key", "string", "Icon key", {"max": 64},
                        H("Key of the icon shown with the alert (Icons on Content). Leave empty for the layer's icon.", "alert-weather")),
                       WEIGHT, STATUS, NOTES]},
        "gs_nuke_preset": {
            "label": "Nuke Simulator preset",
            "intro": "A hypothetical yield the Nuke Simulator offers beside the historic weapons, like 1 megaton airburst. Historic weapons live on the Simulators list; presets are round numbers for what-if questions.",
            "checklist": ["Name says it is hypothetical", "Yield in kilotons (1 Mt = 1000)"],
            "fields": [MN, YIELD, BURST, ALT, WEIGHT, STATUS, NOTES]},
    },
    "extra_config": {
        "gs_app_data.nuke": {
            "layer_label": "Nuke Simulator",
            "theme": "wopr",
            "default_weapon": "nuke-little-boy",
            "default_burst": "air",
            "show_mushroom_pin": True,
            "pin_icon_key": "mushroom-cloud",
            "show_radius_rings": True,
            "max_concurrent": 3,
            "start_at_user_location": True,
            "pin_historic_places": True,
            "casualty_display": "percent_by_distance",
            "labels": {
                "panel_title": "Nuke Simulator", "detonate": "Detonate", "clear": "Clear",
                "choose_weapon": "Choose a weapon", "historic": "Historic weapons", "hypothetical": "Hypothetical yields",
                "yield": "Yield (kilotons)", "burst_type": "Burst type", "airburst": "Airburst", "surface": "Ground burst",
                "burst_height": "Burst height (m)", "deaths_by_distance": "Deaths by distance",
                "click_map": "Click the map to choose ground zero", "defcon": "DEFCON",
            },
            "disclaimer": "Estimates for education only, from public declassified sources. Real effects depend on weather, terrain, buildings and warning time.",
        },
    },
}

# Layer panel defaults and the bulk-edit action (config/install, kept by the builder).
APP_DATA["extra_config"]["gs_app_data.layer_panel"] = {'show_counts': True, 'count_when_off_default': True, 'default_count_label': 'items', 'tally_online_label': 'online', 'tally_offline_label': 'offline', 'schedule': [{'key': 'aircraft', 'label': 'Aircraft positions', 'seconds': 180, 'layers': ['aircraft'], 'note': 'Two sources in one job. At most 500 requests a day to the aircraft API.'}, {'key': 'aircraft-military', 'label': 'Military aircraft', 'seconds': 900, 'layers': ['aircraft'], 'note': 'Rides on the aircraft job, on its own 15-minute timer.'}, {'key': 'down-detector', 'label': 'Down detector', 'seconds': 600, 'layers': ['inetusa', 'inetglobal'], 'note': ''}, {'key': 'downage-test', 'label': 'Downage test (grid status scan)', 'seconds': 900, 'layers': [], 'note': 'Results are shared with everyone online, so only one scan runs at a time.'}], 'pin_radius': {'radii_mi': [10, 25, 50, 100, 250], 'default_mi': 50, 'max_results': 10}}
APP_DATA["extra_config"]["system.action.gs_app_data_bulk_edit_layers"] = {'langcode': 'en', 'status': True, 'dependencies': {'module': ['gs_app_data', 'node']}, 'id': 'gs_app_data_bulk_edit_layers', 'label': 'Layers: move to a group or change live/static, counts, order', 'type': 'node', 'plugin': 'gs_app_data_bulk_edit_layers', 'configuration': {}}

APP_DATA["extra_config"]["gs_app_data.ticker"] = {
    "enabled": True, "label": "LIVE", "speed": 60, "max_items": 12, "separator": " \u2022 ",
    "auto_offline_feeds": True, "auto_counts": True, "auto_alerts": True,
}

# Historical borders year slider (B10). Lee, 30 Nov 2026: aourednik/historical-basemaps,
# GPL-3.0, credited in the licence registry, free tier only (like GADM).
APP_DATA["extra_config"]["gs_app_data.historical_borders"] = {
    "enabled": True,
    "layer_key": "historical-borders",
    "label": "Historical borders",
    "source_key": "historical-borders",
    "base_path": "/data/historical-borders/",
    "default_year": 1914,
    "include_present": True,
    "snapshots": [
        {"year": 1914, "label": "Eve of World War I", "file": "world_1914.geojson"},
        {"year": 1920, "label": "After World War I", "file": "world_1920.geojson"},
        {"year": 1930, "label": "Interwar years", "file": "world_1930.geojson"},
        {"year": 1938, "label": "Eve of World War II", "file": "world_1938.geojson"},
        {"year": 1945, "label": "End of World War II", "file": "world_1945.geojson"},
        {"year": 1960, "label": "Decolonisation", "file": "world_1960.geojson"},
        {"year": 1994, "label": "After the Cold War", "file": "world_1994.geojson"},
        {"year": 2000, "label": "2000", "file": "world_2000.geojson"},
        {"year": 2010, "label": "2010", "file": "world_2010.geojson"},
    ],
}
