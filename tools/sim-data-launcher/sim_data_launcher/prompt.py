"""Per-item prompts for whichever AI the operator is using."""

from __future__ import annotations

from .sections import CDC_EXTRA_NOTE, ROUTES_NOTE
from .validate import DISCLAIMER

# Public ERG 2024 CWA class planning distances to transcribe and cite.
# initial isolation meters, small-spill km, large-spill km.
ERG_CLASS_DISTANCES = {
    "blister": (200, 0.4, 1.6),
    "blood": (400, 0.9, 3.2),
    "choking": (100, 0.3, 1.1),
    "incapacitating": (1000, 1.7, 7.8),
    "nerve": (400, 1.0, 4.0),
    "tear": (30, 0.2, 0.6),
    "vomiting": (100, 0.6, 1.1),
}

CLASS_TO_ERG = {
    "blister": "blister",
    "blood": "blood",
    "choking": "choking",
    "nerve": "nerve",
    "incapacitating": "incapacitating",
    "riot-control": "tear",
    "vomiting": "vomiting",
}


def build_prompt(section: dict, item: dict) -> str:
    schema = item.get("schema") or section.get("schema") or "(see the section README)"
    destination = item.get("file") or "(this item is written by the launcher)"
    lines = [
        "Write one public-education JSON file for the simulator catalog.",
        "",
        f"Section: {section['id']} ({section['title']})",
        f"id: {item['id']}",
        f"name: {item['name']}",
        f"kind: {section['kind']}",
        f"Output file (write only this path): {destination}",
        f"Schema: {schema}",
        "",
        "Rules:",
        "- schema_version is 1.",
        f'- disclaimer is exactly "{DISCLAIMER}"',
        "- Include every required key. If you cannot find a public number, set that entire field to null.",
        "- Do not use 0, an empty string, or a guessed range in place of an unknown.",
        "- Every non-null number needs low, high, and/or typical, a unit, and at least one source.",
        "- Each source needs a title, a real https URL, and accessed as YYYY-MM-DD.",
        "- If sources disagree, keep the range and say so in note. Do not invent a midpoint.",
        "- Prefer WHO, CDC, ERG 2024, peer-reviewed epidemiology, or an official historical report.",
        "- Do not write numeric toxicity measures, infectious-dose figures, recipes, precursors,",
        "  production steps, culturing steps, strain selection, or dissemination instructions.",
        "- Historical notes are encyclopedia-level: what happened, where, and when.",
        "- Countermeasures are short public labels only, such as vaccine or supportive care.",
        "- This is an illustrative simulation, not a prediction.",
        "- Do not edit site code, workflows, or any other file.",
        "",
    ]
    lines.extend(_addendum(section, item))
    if item.get("safety_note"):
        lines.extend(["", item["safety_note"]])
    return "\n".join(lines).rstrip() + "\n"


def _addendum(section: dict, item: dict) -> list[str]:
    kind = section["kind"]
    if kind == "disease":
        return [
            "Disease notes:",
            "- category and route.primary are the folder name.",
            "- contagious is true only when sustained person-to-person spread is documented.",
            "- r0 is null when a person-to-person R0 is not meaningful. Explain that in spread_note.",
            "- spread_model is one of seir, vector, sanitation, none_p2p, slow_network.",
            "- symptom_stages use rings deaths, severe, symptomatic, exposed, watch, and optional recovered.",
            "- A day number on a stage needs a source.",
        ]
    if kind == "biological":
        lines = [
            "Biological notes:",
            "- Use the same epidemiology fields as a disease record.",
            "- cdc_category matches the folder: A, B, or C.",
            "- initial_exposure is plume_then_seir when person-to-person spread follows a generic",
            "  small or large footprint, and plume_only when illness stays inside that footprint.",
            "- Add historical_tags for the public events that apply to this agent.",
            "- Keep those tags to place, year, and a one-sentence summary.",
        ]
        if item.get("needs_cdc_category_note"):
            lines.append(f'- Set cdc_category_note to exactly: "{CDC_EXTRA_NOTE}"')
        else:
            lines.append("- Set cdc_category_note to null.")
        return lines
    if kind == "chemical":
        return _chemical_lines(section, item)
    if kind == "geo":
        return _geo_lines(item)
    if kind == "finalize":
        return ["The launcher writes this item. You do not need to draft it by hand."]
    return []


def _chemical_lines(section: dict, item: dict) -> list[str]:
    folder = section["folder"].rstrip("/").split("/")[-1]
    lines = [
        "Chemical notes:",
        f"- class is {folder}.",
        "- release_size_allowed is exactly [\"small\", \"large\"].",
        "- stage_effects use zones lethal, severe, mild, and irritant. Qualitative symptoms only.",
        "- lethality_description is public qualitative text, or null. No numeric toxicity measures.",
        "- Cite ERG 2024 for planning distances. If you cannot open the book, leave erg_distances null.",
    ]
    if item.get("erg_kind") == "table3":
        hint = item.get("un_hint") or "the UN number in the table"
        lines.append(
            "- This chemical is in ERG 2024 Table 3. Do not collapse it to one protective-action distance."
        )
        lines.append(
            f"- Transcribe the published rows (container, wind or size, day or night). UN hint: {hint}."
        )
        lines.append("- Set small and large pad fields to null, and initial_isolation_m to null.")
        return lines
    erg_name = CLASS_TO_ERG.get(folder)
    if erg_name:
        isolate, small, large = ERG_CLASS_DISTANCES[erg_name]
        lines.append(
            f"- ERG 2024 CWA class {erg_name}: initial isolation {isolate} m, "
            f"small {small} km, large {large} km."
        )
        lines.append("- Use those figures only when you can cite the 2024 guidebook. Note the edition if it differs.")
        lines.append(f'- Set erg_distances.kind to "cwa_class" and class_name to "{erg_name}".')
    else:
        lines.append("- For a toxic industrial chemical, transcribe ERG Table 1 if a UN number is published.")
        lines.append("- Otherwise leave erg_distances null. Do not invent a single distance.")
    return lines


def _geo_lines(item: dict) -> list[str]:
    if item["id"] == "cities15000":
        return [
            "City notes:",
            "- Use GeoNames cities15000 and/or Natural Earth populated places.",
            "- Keep the GeoNames or Natural Earth attribution in the file.",
            "- No registration-gated downloads, paid APIs, or API keys.",
            "- Fields per place: source_id, name, ascii_name, country_code, admin1, lat, lon, population, timezone, source.",
        ]
    if item["id"] == "airports":
        return [
            "Airport notes:",
            "- Use OurAirports and/or OpenFlights.",
            "- Include IATA or ICAO, name, city, country, lat, lon, and source.",
            "- Keep attribution. No API keys.",
        ]
    if item["id"] == "openflights-routes":
        return [
            "Route notes:",
            f'- The file note must be exactly: "{ROUTES_NOTE}"',
            "- Fields: airline, src, dst, equipment (null if absent).",
            "- A trimmed major-hub subset is fine. Put the trim rule in trim_rule.",
            "- This graph is historical. Do not present it as a live schedule.",
        ]
    if item["id"] == "country-population-density":
        return [
            "Density notes:",
            "- Country-level people per km² from a public no-key source (World Bank, UN WPP, or Natural Earth).",
            "- Fields: iso3, year, people_per_km2, sources.",
            "- If a year is missing, set it to null. Do not interpolate.",
        ]
    return ["Use the schema. Cite the public source. Do not add API keys."]
