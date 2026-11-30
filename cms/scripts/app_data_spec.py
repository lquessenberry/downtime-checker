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
        "threshold_unit": [("none", "None (fireball edge)"), ("psi", "psi (overpressure)"), ("cal_cm2", "cal/cm² (heat)"),
                           ("rem", "rem (radiation dose)")],
    },
    "extend": {
        "gs_simulator": [
            YIELD, BURST, ALT,
            ("field_weapon_year", "integer", "Year", {},
             H("The year the weapon was first used, tested or fielded. Shown next to the name in the weapon list.", 1945)),
            ("field_weapon_country", "string", "Country", {},
             H("The country that built or tested it, as visitors would say it.", "United States")),
            ("field_weapon_status", "list_string", "Weapon status", {"list": "weapon_status"},
             H("Whether it is in service, retired, a test device or an estimate. Sorts the weapon list and labels each entry.", "retired")),
            REF_URL,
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
