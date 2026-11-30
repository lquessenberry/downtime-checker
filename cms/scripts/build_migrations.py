#!/usr/bin/env python3
"""Generate gs_core seed migrations (migrate_plus config entities).

Run from the repo root:  python3 cms/scripts/build_migrations.py
"""
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "cms" / "web" / "modules" / "custom" / "gs_core" / "config" / "install"


def source(file, fields):
    return {"plugin": "url", "data_fetcher_plugin": "file", "data_parser_plugin": "json",
            "urls": ["seed/" + file], "item_selector": "items",
            "fields": [{"name": f, "label": f, "selector": f} for f in fields],
            "ids": {"id" if "id" in fields else "key": {"type": "string"}}}


def lookup(mig, src):
    return [{"plugin": "skip_on_empty", "method": "process", "source": src},
            {"plugin": "migration_lookup", "migration": mig, "no_stub": True}]


def multi(mig, src):
    return {"plugin": "sub_process", "source": src,
            "process": {"target_id": {"plugin": "migration_lookup", "migration": mig, "source": "id",
                                      "no_stub": True}}}


def node(bundle):
    return {"type": {"plugin": "default_value", "default_value": bundle},
            "uid": {"plugin": "default_value", "default_value": 1},
            "status": {"plugin": "default_value", "default_value": 1}}


def term(vid):
    return {"vid": {"plugin": "default_value", "default_value": vid}}


MIGS = {
    "gs_plan_tiers": ("Plan tiers", "plan_tiers.json", ["id", "label", "weight", "description"],
                      dict(term("gs_plan_tier"), name="label", weight="weight", **{
                          "description/value": "description", "field_machine_name": "id", "field_rank": "weight"}),
                      "taxonomy_term", []),
    "gs_languages": ("Languages", "languages.json", ["id", "label"],
                     dict(term("gs_language"), name="label", field_machine_name="id", field_rtl={
                         "plugin": "static_map", "source": "id", "map": {"ar": True, "he": True, "fa": True},
                         "default_value": False}), "taxonomy_term", []),
    "gs_layer_groups": ("Layer groups", "layer_groups.json",
                        ["id", "label", "weight", "description", "picker_id", "view_bbox", "view_bbox_phone", "icon_key"],
                        dict(term("gs_layer_group"), name="label", weight="weight", field_machine_name="id",
                             field_picker_id="picker_id", field_view_bbox="view_bbox",
                             field_view_bbox_phone="view_bbox_phone", field_icon_key="icon_key",
                             **{"description/value": "description"}),
                        "taxonomy_term", []),
    "gs_regions": ("Regions", "regions.json", ["id", "label", "iso2", "region_type", "parent", "wkt"],
                   dict(term("gs_region"), name="label", field_machine_name="id", field_iso_code="iso2",
                        field_region_type="region_type", **{"field_geo/value": "wkt",
                                                            "parent": lookup("gs_regions", "parent")}),
                   "taxonomy_term", []),
    "gs_providers": ("Providers and designators", "providers.json",
                     ["id", "label", "kind", "url", "terms", "is_designator", "legal_status"],
                     dict(node("gs_provider"), title="label", field_machine_name="id", field_terms="terms",
                          field_is_designator="is_designator", field_legal_status="legal_status",
                          field_provider_kind=[{"plugin": "skip_on_empty", "method": "process", "source": "kind"}],
                          **{"field_url/uri": [{"plugin": "skip_on_empty", "method": "process", "source": "url"}]}),
                     "node", []),
    "gs_sources": ("Data sources", "sources.json",
                   ["id", "label", "provider_id", "endpoint", "docs", "access_mode", "cadence_seconds", "license",
                    "storage", "auth", "notes"],
                   dict(node("gs_data_source"), title=[{"plugin": "substr", "source": "label", "start": 0, "length": 255}],
                        field_machine_name="id", field_endpoint="endpoint", field_access_mode="access_mode",
                        field_cadence_seconds="cadence_seconds", field_license_note="license",
                        field_storage_path=[{"plugin": "substr", "source": "storage", "start": 0, "length": 255}],
                        field_auth={"plugin": "static_map", "source": "auth",
                                    "map": {"none": "none", "link-only": "none", "free key": "key"},
                                    "default_value": "none"},
                        field_status={"plugin": "static_map", "source": "access_mode",
                                      "map": {"candidate": "candidate"}, "default_value": "active"},
                        field_provider=lookup("gs_providers", "provider_id"),
                        **{"field_docs_url/uri": [{"plugin": "skip_on_empty", "method": "process", "source": "docs"}],
                           "field_notes/value": "notes"}),
                   "node", ["gs_providers"]),
    "gs_layers": ("Layers", "layers.json",
                  ["key", "name", "group", "sub", "kind", "color", "desc", "credit", "url", "refresh", "origin",
                   "language", "sources_ref", "sensitivity", "opt_in", "min_tier", "weight", "app_module",
                   "legacy_key", "swatch", "legend", "overview_bbox", "nearby", "credit_url", "api_path",
                   "render_config"],
                  dict(node("gs_layer"), title="name", field_machine_name="key", field_subgroup="sub",
                       field_layer_kind="kind", field_color="color", field_credit="credit",
                       field_refresh_seconds="refresh", field_origin="origin", field_sensitivity="sensitivity",
                       field_opt_in="opt_in", field_weight="weight", field_app_module="app_module",
                       field_legacy_key="legacy_key", field_swatch="swatch", field_legend="legend",
                       field_overview_bbox="overview_bbox", field_nearby="nearby", field_api_path="api_path",
                       field_render_config="render_config",
                       field_layer_group=lookup("gs_layer_groups", "group"),
                       field_language=lookup("gs_languages", "language"),
                       field_min_tier=lookup("gs_plan_tiers", "min_tier"),
                       field_sources=multi("gs_sources", "sources_ref"),
                       field_status={"plugin": "default_value", "default_value": "active"},
                       **{"field_description/value": "desc", "field_credit_url/uri": [
                           {"plugin": "skip_on_empty", "method": "process", "source": "credit_url"}]}),
                  "node", ["gs_layer_groups", "gs_languages", "gs_plan_tiers", "gs_sources"]),
    "gs_simulators": ("Simulators", "simulators.json",
                      ["id", "name", "mode", "group", "class", "file", "min_tier", "trial_runs", "weight", "color",
                       "last_reviewed", "parameters"],
                      dict(node("gs_simulator"), title="name", field_machine_name="id", field_hazard_mode="mode",
                           field_sim_group="group", field_sim_class="class", field_data_file="file",
                           field_trial_runs="trial_runs", field_min_tier=lookup("gs_plan_tiers", "min_tier"),
                           field_weight="weight", field_color="color", field_parameters="parameters",
                           field_last_reviewed=[{"plugin": "skip_on_empty", "method": "process", "source": "last_reviewed"}]),
                      "node", ["gs_plan_tiers"]),
    "gs_pins": ("Pins and historical events", "pins.json",
                ["id", "name", "place", "date_label", "summary", "wkt", "pin_type", "layer", "origin", "refs_ref",
                 "details", "category", "sections", "weight"],
                dict(node("gs_pin"), title=[{"plugin": "substr", "source": "name", "start": 0, "length": 255}],
                     field_machine_name="id", field_place=[{"plugin": "substr", "source": "place", "start": 0, "length": 255}],
                     field_date_label=[{"plugin": "substr", "source": "date_label", "start": 0, "length": 255}],
                     field_pin_type="pin_type", field_origin="origin", field_details="details",
                     field_category="category", field_sections="sections", field_weight="weight",
                     field_layers=lookup("gs_layers", "layer"),
                     field_references={"plugin": "sub_process", "source": "refs_ref",
                                       "process": {"uri": "uri"}},
                     **{"field_geo/value": "wkt", "field_summary/value": "summary"}),
                "node", ["gs_layers"]),
}


def main():
    for f in OUT.glob("migrate_plus.migration.gs_*.yml"):
        f.unlink()
    (OUT / "migrate_plus.migration_group.gs_seed.yml").write_text(yaml.safe_dump({
        "langcode": "en", "status": True, "dependencies": {"enforced": {"module": ["gs_core"]}},
        "id": "gs_seed", "label": "Global Status seed",
        "description": "Imports the app's existing catalogs (generated by cms/scripts/build_seed.py).",
        "source_type": "Repo JSON", "module": None, "shared_configuration": None}, sort_keys=False))
    for mid, (label, file, fields, process, dest, deps) in MIGS.items():
        cfg = {"langcode": "en", "status": True, "dependencies": {"enforced": {"module": ["gs_core"]}},
               "id": mid, "class": None, "field_plugin_method": None, "cck_plugin_method": None,
               "migration_tags": ["gs_seed"], "migration_group": "gs_seed", "label": label,
               "source": source(file, fields), "process": process,
               "destination": {"plugin": "entity:" + dest,
                               **({"default_bundle": process["type"]["default_value"]} if dest == "node" else {})},
               "migration_dependencies": {"required": deps, "optional": []}}
        (OUT / ("migrate_plus.migration.%s.yml" % mid)).write_text(
            yaml.safe_dump(cfg, sort_keys=False, allow_unicode=True, width=1000), encoding="utf-8")
    print("wrote", len(MIGS), "migrations")


if __name__ == "__main__":
    main()
