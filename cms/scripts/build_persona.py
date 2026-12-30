#!/usr/bin/env python3
"""Generate gs_persona config (the gs_persona content type, the persona tag field on other bundles) and help.

Run from the repo root:  python3 cms/scripts/build_persona.py
Uses build_config.emit_fields so the YAML matches the other modules exactly. Unlike
build_modules.py it only ever writes inside gs_persona/ and gs_persona/help/, so it cannot disturb
the hand-kept settings in other modules. Never hand-edit the generated files; edit this spec.
"""
import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_config as bc  # noqa: E402
from module_specs import H  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
CUSTOM = ROOT / "cms" / "web" / "modules" / "custom"
MOD = CUSTOM / "gs_persona"
OUT = MOD / "config" / "install"

bc.LIST.update({
    "persona_priority": [("primary", "Primary"), ("secondary", "Secondary")],
    "validation_status": [("hypothesis", "Hypothesis"), ("validated", "Validated")],
    "industry": [],  # reused from gs_crm's storage; only the key is needed here
})

TEXT = {}


def txt(name, label, help_, example=None):
    return (name, "text_long", label, {}, H(help_, example))


def ref(bundles, target="node", card=-1):
    return {"target": (target, bundles), "cardinality": card}


PERSONA_FIELDS = [
    ("field_machine_name", "string", "Machine name", {"required": True}, None),
    ("field_archetype", "string", "Archetype", {"required": True},
     H("The kind of person in a few words. The persona's title is the fictional name; this is what they are.", "County or regional emergency manager")),
    ("field_summary", "text_long", "One-line summary", {},
     H("One sentence: what this person wants from Global Status.", "Needs a multi-hazard common operating picture she can brief, without waiting on a vendor GIS project.")),
    txt("field_persona_context", "Role and context", "Who they are and where they work or live. Plain language; no real people.", "Staff in a county emergency management office, covering several hazards with a thin team."),
    txt("field_persona_goals", "Goals", "What they are trying to get done. One goal per line.", "Brief incident command with one map of hazards, people, and services."),
    txt("field_persona_pains", "Pain points and how the app helps", "One problem per line, then ' :: ' and the Global Status layers or features that solve it. The persona page splits on the two colons.", "Hazards, grid, and services sit in different systems :: Live-map and infrastructure landings; hospitals, fire, police."),
    txt("field_persona_jobs", "Jobs to be done", "One 'When X, I want to Y' job per line.", "When a storm starts, put outages and hospitals on one globe for the 8 a.m. brief."),
    txt("field_persona_triggers", "Trigger moments", "What sends them looking for a tool like this. One moment per line.", "Activation for weather, wildfire, flood, or a large outage."),
    txt("field_persona_features", "Features that solve it", "Named landings, simulators, alerts and other features that serve this persona. One per line.", "Live-map landing; alerts near you."),
    ("field_layers", "entity_reference", "Layers", ref(["gs_layer"]),
     H("The globe layers this persona relies on. Pick the real layers so a layer's page can show who it serves.")),
    ("field_persona_landings", "entity_reference", "Landings", ref(["gs_landing_page"]),
     H("The landing pages (/l/...) written for this persona.")),
    txt("field_persona_gaps", "Feature gaps worth building", "Value-added features this persona would use that do not exist yet. One per line.", "Saved area briefings that can be shared."),
    txt("field_persona_content_ideas", "Content ideas", "Wiki guides, landing scenarios, newsletters and forum posts that would reach them. One per line.", "Wiki: A county briefing on the globe."),
    txt("field_persona_channels", "Where they hang out", "Communities, publications and tools where this persona is found. One per line.", "IAEM and state emergency-management associations"),
    txt("field_persona_objections", "Objections", "What would stop them from trying or paying. One per line.", "We already pay for WebEOC or a state portal."),
    ("field_persona_tiers", "entity_reference", "Likely plan tiers", {"target": ("taxonomy_term", ["gs_plan_tier"]), "cardinality": -1, "widget": "options_buttons"},
     H("The plan tiers this persona is likely to use, from Free to Data partner.", "Member")),
    ("field_persona_tier_note", "string_long", "Pricing note", {},
     H("Why that tier, in a sentence. Prices are test drafts until the pricing decision is made.", "Data partner for the office; Member for personal use.")),
    ("field_persona_priority", "list_string", "Priority", {"list": "persona_priority", "required": True, "default": "secondary"},
     H("Primary personas get the first content series and feature work.", "primary")),
    ("field_industry", "list_string", "Industry", {"list": "industry"},
     H("The CRM industry that matches this persona, so ABM lists and the funnel can be sliced the same way.", "emergency")),
    ("field_validation_status", "list_string", "Validation status", {"list": "validation_status", "required": True, "default": "hypothesis"},
     H("Hypothesis until interviews, signup answers or landing analytics support it. Mark Validated only with evidence noted below.", "hypothesis")),
    ("field_reviewed_on", "datetime", "Last reviewed on", {},
     H("When someone last checked this persona against evidence.")),
    ("field_weight", "integer", "Order", {},
     H("Lower numbers list first.", 10)),
    ("field_notes", "text_long", "Validation notes and evidence", {},
     H("What you learned from interviews, forms or analytics, and what changed in this persona because of it. Not shown to visitors.")),
]

TAG_BUNDLES = ["gs_landing_page", "gs_wiki_page", "gs_kb_article", "gs_content_item", "gs_campaign", "gs_inbound_form",
               "gs_abm_list", "gs_contact", "gs_organization", "gs_opportunity", "gs_layer"]
TAG_HELP = {
    "gs_landing_page": "The personas this landing page is written for. Used by the persona coverage report.",
    "gs_wiki_page": "The personas this wiki page serves. Tagging does not change the page itself.",
    "gs_kb_article": "The personas this help article serves.",
    "gs_content_item": "The personas this planned piece of content is for.",
    "gs_campaign": "The personas this campaign targets, for reports.",
    "gs_inbound_form": "The persona a person who fills this form most likely is. New contacts can be tagged from it.",
    "gs_abm_list": "The personas this account list is built around.",
    "gs_contact": "The personas this person fits, from what they told us or what they did.",
    "gs_organization": "The personas this organization represents (for example a county emergency office is the emergency manager persona).",
    "gs_opportunity": "The personas behind this deal, for win and loss reports.",
    "gs_layer": "The personas who rely on this layer. Editors only; never sent to the app or the public API.",
}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("*.yml"):
        f.unlink()
    # Existing storages elsewhere: reuse (same name and type), only ship new ones.
    existing = {}
    for d in CUSTOM.glob("gs_*/config/install"):
        if d.parent.parent == MOD:
            continue
        for f in d.glob("field.storage.*.yml"):
            cfg = yaml.safe_load(f.read_text())
            existing[cfg["id"]] = cfg
    storages = {}
    bc.dump(OUT / "node.type.gs_persona.yml",
            {"langcode": "en", "status": True, "dependencies": {"enforced": {"module": ["gs_persona"]}}, "name": "Persona",
             "type": "gs_persona", "description": "A buyer persona.", "help": "", "new_revision": True, "preview_mode": 0, "display_submitted": False})
    fields = [(n, ft, lab, ex) for n, ft, lab, ex, _h in PERSONA_FIELDS]
    bc.emit_fields("node", "gs_persona", fields, storages, OUT)
    errors = []
    help_fields = {}
    for n, ft, lab, ex, h in PERSONA_FIELDS:
        if h is None and n == "field_machine_name":
            continue
        help_fields[n] = h
    # The persona tag field (new storage) on each bundle that can be tagged. Field config only: the widget
    # is placed by gs_persona_attach_widgets() so other modules' form displays stay theirs.
    tag = ("field_personas", "entity_reference", "Personas", {"target": ("node", ["gs_persona"]), "cardinality": -1, "widget": "options_buttons"})
    tmp = OUT.parent / "_tmp"
    tmp.mkdir(exist_ok=True)
    tag_help = {}
    for b in TAG_BUNDLES:
        bc.emit_fields("node", b, [tag], storages, tmp)
        src = tmp / ("field.field.node.%s.field_personas.yml" % b)
        (OUT / src.name).write_text(src.read_text())
        tag_help[b] = {"fields": {"field_personas": H(TAG_HELP[b])}}
    for f in tmp.glob("*"):
        f.unlink()
    tmp.rmdir()
    for skey, cfg in storages.items():
        if skey in existing:
            if existing[skey]["type"] != cfg["type"]:
                errors.append("%s type clash" % skey)
            continue
        bc.dump(OUT / ("field.storage.%s.yml" % skey), cfg)
    help_ = {"bundles": {"node": {"gs_persona": {
        "label": "Persona",
        "intro": "A buyer persona: who Global Status is for, the problems they bring, the layers and features that solve them and the content that would reach them. Private to marketing staff and never in the public API or the app export. Every persona starts as a hypothesis; mark it Validated only with evidence.",
        "checklist": ["One person, one problem set", "Real layers and landings linked", "Mark Validated only with evidence in the notes", "Keep prices out of the copy; they are test drafts"],
        "fields": help_fields}, **tag_help}}}
    (MOD / "help").mkdir(exist_ok=True)
    head = ("# GENERATED by cms/scripts/build_persona.py. Do not edit.\n"
            "# Merged into gs_core's catalog at runtime (HelpCatalog::paths()) and by build_help.py.\n")
    (MOD / "help" / "editor-help.yml").write_text(head + yaml.safe_dump(help_, sort_keys=False, allow_unicode=True, width=1000))
    if errors:
        sys.exit("build_persona:\n  " + "\n  ".join(errors))
    import build_help
    build_help.apply()
    print("gs_persona: wrote", len(list(OUT.glob("*.yml"))), "config files")


if __name__ == "__main__":
    main()
