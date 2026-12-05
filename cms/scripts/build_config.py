#!/usr/bin/env python3
"""Generate gs_core config/install YAML from one field spec (single source of truth).

Run from the repo root:  python3 cms/scripts/build_config.py
Edit SPEC below, re-run, commit the YAML. Never hand-edit the generated files.
"""
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
MOD = ROOT / "cms" / "web" / "modules" / "custom" / "gs_core"
INSTALL = MOD / "config" / "install"
OPTIONAL = MOD / "config" / "optional"

LIST = {
    "access_mode": [("server_poll", "Server poll (poller writes a snapshot)"),
                    ("client_direct", "Browser fetches upstream directly"),
                    ("static_build", "Built offline into a static file"),
                    ("manual_export", "Manual export only (no scraping)"),
                    ("link_only", "Link only (never fetched)"),
                    ("community", "Community uploads (opt-in)"),
                    ("candidate", "Candidate (catalogued, not wired)"),
                    ("catalog_in_app", "Catalog entry for a wired feed")],
    "auth": [("none", "None"), ("key", "API key"), ("oauth", "OAuth"), ("login", "Account login"),
             ("token_public", "Public browser token")],
    "format": [("json", "JSON"), ("geojson", "GeoJSON"), ("csv", "CSV"), ("xml", "XML"), ("cap", "CAP XML"),
               ("wmts", "WMTS tiles"), ("wms", "WMS"), ("arcgis", "ArcGIS REST"), ("html", "HTML page"),
               ("tiles", "Raster/vector tiles"), ("pmtiles", "PMTiles"), ("other", "Other")],
    "status": [("active", "Active"), ("paused", "Paused"), ("broken", "Broken"), ("candidate", "Candidate"),
               ("retired", "Retired")],
    "layer_kind": [("builtin", "Built-in layer module"), ("pack", "Curated pin pack"), ("wmts", "WMTS imagery"),
                   ("wms", "WMS imagery"), ("arcgis", "ArcGIS features"), ("arcgis-image", "ArcGIS image"),
                   ("points", "Live points"), ("lines", "Lines"), ("shapes", "Shapes"),
                   ("community", "Community feed"), ("livecams", "Live cams"), ("sdr-local", "Local SDR"),
                   ("simulator", "Simulator"), ("pins", "History pins"), ("news", "Live news"),
                   ("aviation-history", "Aviation accidents over time"),
                   ("census-places", "Census places (cities, towns, unincorporated communities)"),
                   ("alpr-cameras", "ALPR cameras (community-mapped)"), ("alpr-agencies", "ALPR agencies (EFF Atlas)"),
                   ("shipwrecks", "Shipwrecks (tiled map layer)")],
    "sensitivity": [("none", "None"), ("crime", "Crime (opt-in, county level)"),
                    ("designation", "Designation (opt-in, designator named)"), ("firearms", "Firearms"),
                    ("health", "Health"), ("violence", "Political violence (opt-in)")],
    "provider_kind": [("government", "Government"), ("ngo", "NGO"), ("research", "Research"),
                      ("commercial", "Commercial"), ("community", "Community"), ("own", "Global Status")],
    "pin_type": [("historical_event", "Historical event"), ("curated_place", "Curated place"),
                 ("organization", "Organization"), ("station", "Station / sensor"), ("other", "Other")],
    "hazard_mode": [("nuclear", "Nuclear"), ("chembio", "Chemical / biological agent"), ("disease", "Disease")],
    "region_type": [("continent", "Continent"), ("country", "Country"), ("state", "State / province"),
                    ("county", "County"), ("city", "City")],
}

# (field_name, type, label, extra) ; extra may hold list key, target, cardinality, required.
# Editor/operator-only fields never served by the anonymous JSON:API (the app
# export strips them too; see AppExporter).
API_INTERNAL_FIELDS = {
    "gs_provider": ["field_notes"],
    "gs_data_source": ["field_secret_ref", "field_notes", "field_health_last_error", "field_request_budget"],
}

NODE_TYPES = {
    "gs_provider": ("Provider / designator", "Who publishes a feed or names a designation. Every designation pin credits one.", [
        ("field_machine_name", "string", "Machine name", {"required": True}),
        ("field_provider_kind", "list_string", "Kind", {"list": "provider_kind"}),
        ("field_url", "link", "Website", {}),
        ("field_terms", "string", "Terms / license key", {}),
        ("field_license", "entity_reference", "License", {"target": ("taxonomy_term", ["gs_license"])}),
        ("field_is_designator", "boolean", "Is a designator", {}),
        ("field_legal_status", "string", "Legal status of its designations", {}),
        ("field_icon", "entity_reference", "Icon / favicon", {"target": ("media", ["gs_icon"])}),
        ("field_notes", "text_long", "Notes", {}),
    ]),
    "gs_data_source": ("Data source", "One upstream feed or file. Edit sources individually; the poller reads this config.", [
        ("field_machine_name", "string", "Machine name", {"required": True}),
        ("field_provider", "entity_reference", "Provider", {"target": ("node", ["gs_provider"])}),
        ("field_endpoint", "string_long", "Endpoint (URL or path)", {}),
        ("field_docs_url", "link", "Documentation", {}),
        ("field_license", "entity_reference", "License", {"target": ("taxonomy_term", ["gs_license"])}),
        ("field_license_note", "string_long", "License / terms note", {}),
        ("field_access_mode", "list_string", "Access mode", {"list": "access_mode", "required": True}),
        ("field_format", "list_string", "Format", {"list": "format"}),
        ("field_auth", "list_string", "Auth", {"list": "auth"}),
        ("field_secret_ref", "string", "Secret reference (env var or key file name, never the value)", {}),
        ("field_cadence_seconds", "integer", "Poll cadence (seconds)", {}),
        ("field_request_budget", "integer", "Request budget per day", {}),
        ("field_storage_path", "string", "Snapshot path", {}),
        ("field_status", "list_string", "Status", {"list": "status"}),
        ("field_health_last_ok", "datetime", "Last good poll", {}),
        ("field_health_last_error", "string_long", "Last error", {}),
        ("field_coverage", "entity_reference", "Coverage", {"target": ("taxonomy_term", ["gs_region"]), "cardinality": -1}),
        ("field_favicon", "entity_reference", "Favicon (cached marker)", {"target": ("media", ["gs_icon"])}),
        ("field_notes", "text_long", "Notes", {}),
    ]),
    "gs_layer": ("Layer", "One toggle on the globe. Belongs to a layer group, reads one or more sources.", [
        ("field_machine_name", "string", "App layer key", {"required": True}),
        ("field_layer_group", "entity_reference", "Layer group", {"target": ("taxonomy_term", ["gs_layer_group"]), "required": True, "widget": "options_select"}),
        ("field_subgroup", "string", "Sub-group label", {}),
        ("field_layer_kind", "list_string", "Kind", {"list": "layer_kind"}),
        ("field_sources", "entity_reference", "Sources", {"target": ("node", ["gs_data_source"]), "cardinality": -1, "handler": "gs_contextual"}),
        ("field_description", "text_long", "Description", {}),
        ("field_credit", "string_long", "Credit line", {}),
        ("field_caveat", "text_long", "Caveat text", {}),
        ("field_opt_in", "boolean", "Opt-in only", {}),
        ("field_sensitivity", "list_string", "Sensitivity", {"list": "sensitivity"}),
        ("field_min_tier", "entity_reference", "Minimum plan to turn on", {"target": ("taxonomy_term", ["gs_plan_tier"]), "widget": "options_select"}),
        ("field_color", "string", "Color (#hex)", {}),
        ("field_icon_key", "string", "Icon key (asset set)", {}),
        ("field_marker_icon", "entity_reference", "Marker icon", {"target": ("media", ["gs_icon"])}),
        ("field_preview_video", "entity_reference", "Preview video", {"target": ("media", ["gs_video"])}),
        ("field_language", "entity_reference", "Language", {"target": ("taxonomy_term", ["gs_language"])}),
        ("field_regions", "entity_reference", "Regions", {"target": ("taxonomy_term", ["gs_region"]), "cardinality": -1}),
        ("field_api_path", "string", "Snapshot API path", {}),
        ("field_refresh_seconds", "integer", "Client refresh (seconds)", {}),
        ("field_render_config", "string_long", "Render config (JSON)", {}),
        ("field_weight", "integer", "Picker order", {}),
        ("field_app_module", "string", "App module that draws it", {}),
        ("field_legacy_key", "string", "In-app key (legacy)", {}),
        ("field_swatch", "string_long", "Swatch (CSS background)", {}),
        ("field_legend", "string_long", "Legend (JSON)", {}),
        ("field_overview_bbox", "string", "Fly-to view (west,south,east,north)", {}),
        ("field_nearby", "boolean", "Include in What's nearby", {}),
        ("field_credit_url", "link", "Credit link", {}),
        ("field_status", "list_string", "Status", {"list": "status"}),
        ("field_tags", "entity_reference", "Topics", {"target": ("taxonomy_term", ["gs_topic"]), "cardinality": -1, "auto_create": True}),
        ("field_related_layers", "entity_reference", "Related layers", {"target": ("node", ["gs_layer"]), "cardinality": -1, "handler": "gs_contextual"}),
        ("field_origin", "string", "Defined in (legacy file)", {}),
    ]),
    "gs_simulator": ("Simulator", "A nuke, chemical, biological or disease simulator. Content files stay in the app; Drupal holds the catalog.", [
        ("field_machine_name", "string", "Machine name", {"required": True}),
        ("field_hazard_mode", "list_string", "Mode", {"list": "hazard_mode", "required": True}),
        ("field_sim_group", "string", "Group", {}),
        ("field_sim_class", "string", "Class", {}),
        ("field_color", "string", "Color (#hex)", {}),
        ("field_data_file", "string", "App data file", {}),
        ("field_parameters", "string_long", "Model parameters (JSON)", {}),
        ("field_weight", "integer", "Picker order", {}),
        ("field_min_tier", "entity_reference", "Minimum plan", {"target": ("taxonomy_term", ["gs_plan_tier"]), "widget": "options_select"}),
        ("field_trial_runs", "integer", "Free trial runs", {"default": 1, "min": 0}),
        ("field_preview_video", "entity_reference", "Preview video", {"target": ("media", ["gs_video"])}),
        ("field_history", "entity_reference", "History boxes", {"target": ("node", ["gs_pin"]), "cardinality": -1, "handler": "gs_contextual"}),
        ("field_sources", "entity_reference", "Sources", {"target": ("node", ["gs_data_source"]), "cardinality": -1, "handler": "gs_contextual"}),
        ("field_disclaimer", "text_long", "Disclaimer", {}),
        ("field_last_reviewed", "datetime", "Last reviewed", {}),
        ("field_tags", "entity_reference", "Topics", {"target": ("taxonomy_term", ["gs_topic"]), "cardinality": -1, "auto_create": True}),
    ]),
    "gs_pin": ("Pin / historical event", "A curated point: a historical event, place or organization. Live feed points never become nodes.", [
        ("field_machine_name", "string", "Machine name", {"required": True}),
        ("field_pin_type", "list_string", "Pin type", {"list": "pin_type"}),
        ("field_geo", "geofield", "Location", {}),
        ("field_place", "string", "Place label", {}),
        ("field_date_label", "string", "Date label (as shown)", {}),
        ("field_year_start", "integer", "Start year (negative = BCE)", {}),
        ("field_year_end", "integer", "End year", {}),
        ("field_summary", "text_long", "Summary", {}),
        ("field_details", "string_long", "Details line", {}),
        ("field_category", "string", "Legend category", {}),
        ("field_sections", "string_long", "History sections (JSON)", {}),
        ("field_weight", "integer", "Order in its layer", {}),
        ("field_layers", "entity_reference", "Layers", {"target": ("node", ["gs_layer"]), "cardinality": -1}),
        ("field_simulators", "entity_reference", "Simulators", {"target": ("node", ["gs_simulator"]), "cardinality": -1}),
        ("field_regions", "entity_reference", "Regions", {"target": ("taxonomy_term", ["gs_region"]), "cardinality": -1}),
        ("field_provider", "entity_reference", "Designator / provider", {"target": ("node", ["gs_provider"]), "handler": "gs_contextual"}),
        ("field_references", "link", "References", {"cardinality": -1}),
        ("field_images", "entity_reference", "Images", {"target": ("media", ["gs_image"]), "cardinality": -1}),
        ("field_tags", "entity_reference", "Topics", {"target": ("taxonomy_term", ["gs_topic"]), "cardinality": -1, "auto_create": True}),
        ("field_origin", "string", "Defined in (legacy file)", {}),
    ]),
}

VOCABS = {
    "gs_layer_group": ("Layer group", "Categories in the LAYERS picker (hierarchical).", [
        ("field_machine_name", "string", "Machine name", {"required": True}),
        ("field_icon_key", "string", "Icon key", {}),
        ("field_picker_id", "string", "Picker row id (legacy)", {}),
        ("field_view_bbox", "string", "Overview (west,south,east,north)", {}),
        ("field_view_bbox_phone", "string", "Phone overview (west,south,east,north)", {}),
        ("field_min_tier", "entity_reference", "Minimum plan", {"target": ("taxonomy_term", ["gs_plan_tier"]), "widget": "options_select"}),
    ]),
    "gs_language": ("Language", "Languages for Live World News layers.", [
        ("field_machine_name", "string", "Language code (BCP 47)", {"required": True}),
        ("field_rtl", "boolean", "Right-to-left", {}),
    ]),
    "gs_region": ("Region", "Continents, countries, states and counties.", [
        ("field_machine_name", "string", "Machine name", {"required": True}),
        ("field_iso_code", "string", "ISO / FIPS code", {}),
        ("field_region_type", "list_string", "Region type", {"list": "region_type"}),
        ("field_geo", "geofield", "Centroid", {}),
    ]),
    "gs_license": ("License", "Licenses and terms of use.", [
        ("field_machine_name", "string", "SPDX id or key", {"required": True}),
        ("field_commercial_use", "boolean", "Commercial use allowed", {}),
        ("field_url", "link", "License URL", {}),
    ]),
    "gs_plan_tier": ("Plan tier", "Freemium tiers. Everyone sees every layer; tiers decide what can be turned on.", [
        ("field_machine_name", "string", "Machine name", {"required": True}),
        ("field_rank", "integer", "Rank (0 = free)", {}),
    ]),
    "gs_topic": ("Topic", "Free topics that tie layers, pins and simulators together for search.", [
        ("field_machine_name", "string", "Machine name", {}),
    ]),
}

TYPE_MODULE = {"string": "core", "string_long": "core", "boolean": "core", "integer": "core",
               "text_long": "text", "list_string": "options", "link": "link", "datetime": "datetime",
               "entity_reference": "core", "geofield": "geofield"}
WIDGET = {"string": "string_textfield", "string_long": "string_textarea", "text_long": "text_textarea",
          "boolean": "boolean_checkbox", "integer": "number", "list_string": "options_select",
          "link": "link_default", "datetime": "datetime_default", "entity_reference": "entity_reference_autocomplete",
          "geofield": "geofield_latlon"}


def dump(path, data):
    path.write_text(yaml.safe_dump(data, sort_keys=False, allow_unicode=True, width=1000), encoding="utf-8")


def storage_settings(ftype, extra):
    if ftype == "string":
        return {"max_length": 255, "case_sensitive": False, "is_ascii": False}
    if ftype == "string_long":
        return {"case_sensitive": False}
    if ftype == "integer":
        return {"unsigned": False, "size": "normal"}
    if ftype == "list_string":
        return {"allowed_values": [{"value": v, "label": l} for v, l in LIST[extra["list"]]],
                "allowed_values_function": ""}
    if ftype == "datetime":
        return {"datetime_type": "datetime"}
    if ftype == "entity_reference":
        return {"target_type": extra["target"][0]}
    if ftype == "geofield":
        return {"backend": "geofield_backend_default"}
    return {}


def field_settings(ftype, extra):
    if ftype == "entity_reference":
        tt, bundles = extra["target"]
        # gs_contextual (gs_core) narrows autocomplete suggestions by context, e.g. no retired sources.
        auto = bool(extra.get("auto_create"))
        return {"handler": extra.get("handler", "default:" + tt), "handler_settings": {
            "target_bundles": {b: b for b in bundles} if bundles is not None else None, "sort": {"field": "_none", "direction": "ASC"},
            "auto_create": auto, "auto_create_bundle": bundles[0] if auto and bundles else ""}}
    if ftype == "boolean":
        return {"on_label": "Yes", "off_label": "No"}
    if ftype == "integer":
        return {"min": extra.get("min"), "max": None, "prefix": "", "suffix": ""}
    if ftype == "link":
        return {"title": 1, "link_type": extra.get("link_type", 16)}  # 16 external only, 17 internal or external
    if ftype == "geofield":
        return {"backend": "geofield_backend_default"}
    if ftype == "text_long":
        return {"allowed_formats": []}
    return {}


def bundle_config_name(entity, bundle):
    prefix = {"node": "node.type.", "taxonomy_term": "taxonomy.vocabulary.", "media": "media.type."}.get(entity)
    return prefix + bundle if prefix else None


def target_dep(extra):
    tt, bundles = extra["target"]
    return [bundle_config_name(tt, b) for b in bundles or []]


def emit_fields(entity, bundle, fields, storages, out):
    form = {"langcode": "en", "status": True,
            "dependencies": {"config": [], "module": []},
            "id": "%s.%s.default" % (entity, bundle), "targetEntityType": entity, "bundle": bundle,
            "mode": "default", "content": {}, "hidden": {}}
    title = {"node": "title", "taxonomy_term": "name", "media": "name", "user": "name"}[entity]
    form["content"][title] = {"type": "string_textfield", "weight": -10, "region": "content",
                              "settings": {"size": 60, "placeholder": ""}, "third_party_settings": {}}
    for weight, (name, ftype, label, extra) in enumerate(fields):
        mod = TYPE_MODULE[ftype]
        skey = "%s.%s" % (entity, name)
        card = extra.get("cardinality", 1)
        if skey not in storages:
            deps = sorted({entity if entity != "taxonomy_term" else "taxonomy"} | ({mod} if mod != "core" else set()))
            storages[skey] = {
                "langcode": "en", "status": True, "dependencies": {"module": deps},
                "id": skey, "field_name": name, "entity_type": entity, "type": ftype,
                "settings": storage_settings(ftype, extra),
                "module": mod if mod != "core" else {"entity_reference": "core"}.get(ftype, "core"),
                "locked": False, "cardinality": card, "translatable": True, "indexes": {},
                "persist_with_no_fields": False, "custom_storage": False}
        else:
            storages[skey]["cardinality"] = max(storages[skey]["cardinality"], card) if card != -1 and storages[skey]["cardinality"] != -1 else -1
        cdeps = ["field.storage." + skey, bundle_config_name(entity, bundle)]
        if ftype == "entity_reference":
            cdeps += target_dep(extra)
        cdeps = [c for c in cdeps if c]
        fmods = [mod] if mod != "core" else []
        if entity == "user":
            fmods.append("user")
        fcfg = {"langcode": "en", "status": True,
                "dependencies": {"config": cdeps, "module": fmods},
                "id": "%s.%s.%s" % (entity, bundle, name), "field_name": name, "entity_type": entity,
                "bundle": bundle, "label": label, "description": "", "required": bool(extra.get("required")),
                "translatable": ftype in ("string", "string_long", "text_long"),
                "default_value": [{"value": extra["default"]}] if "default" in extra else [],
                "default_value_callback": "", "settings": field_settings(ftype, extra), "field_type": ftype}
        if not fcfg["dependencies"]["module"]:
            del fcfg["dependencies"]["module"]
        dump(out / ("field.field.%s.%s.%s.yml" % (entity, bundle, name)), fcfg)
        widget = extra.get("widget", WIDGET[ftype])
        wsettings = {}
        if widget == "entity_reference_autocomplete":
            wsettings = {"match_operator": "CONTAINS", "match_limit": 10, "size": 60, "placeholder": ""}
        form["content"][name] = {"type": widget, "weight": weight, "region": "content", "settings": wsettings,
                                 "third_party_settings": {}}
        form["dependencies"]["config"].append("field.field.%s.%s.%s" % (entity, bundle, name))
        if mod != "core" and mod not in form["dependencies"]["module"]:
            form["dependencies"]["module"].append(mod)
    if bundle_config_name(entity, bundle):
        form["dependencies"]["config"].append(bundle_config_name(entity, bundle))
    form["dependencies"]["config"].sort()
    form["dependencies"]["module"].sort()
    if not form["dependencies"]["module"]:
        del form["dependencies"]["module"]
    dump(out / ("core.entity_form_display.%s.%s.default.yml" % (entity, bundle)), form)


def main():
    for d in (INSTALL, OPTIONAL):
        d.mkdir(parents=True, exist_ok=True)
        for f in d.glob("*.yml"):
            # Hand-kept settings and build_migrations.py output are not ours to delete.
            if f.name != "gs_core.settings.yml" and not f.name.startswith("migrate_plus."):
                f.unlink()
    storages = {}
    for vid, (label, desc, fields) in VOCABS.items():
        dump(INSTALL / ("taxonomy.vocabulary.%s.yml" % vid),
             {"langcode": "en", "status": True, "dependencies": {}, "name": label, "vid": vid,
              "description": desc, "weight": 0, "new_revision": False})
        emit_fields("taxonomy_term", vid, fields, storages, INSTALL)
    for t, (label, desc, fields) in NODE_TYPES.items():
        dump(INSTALL / ("node.type.%s.yml" % t),
             {"langcode": "en", "status": True, "dependencies": {}, "name": label, "type": t,
              "description": desc, "help": "", "new_revision": True, "preview_mode": 0,
              "display_submitted": False})
        emit_fields("node", t, fields, storages, INSTALL)
    # Media types: icons/favicons/markers, preview videos, images.
    media = [("gs_icon", "Icon / marker / favicon", "image", "field_media_image",
              "png gif jpg jpeg webp", "gs/icons"),
             ("gs_image", "Image", "image", "field_media_gs_image", "png gif jpg jpeg webp", "gs/images"),
             ("gs_video", "Preview video", "video_file", "field_media_video_file", "mp4 webm", "gs/video")]
    for mid, label, source, sfield, ext, folder in media:
        dump(INSTALL / ("media.type.%s.yml" % mid),
             {"langcode": "en", "status": True, "dependencies": {}, "id": mid, "label": label,
              "description": "", "source": source, "queue_thumbnail_downloads": False, "new_revision": True,
              "source_configuration": {"source_field": sfield}, "field_map": {"name": "name"}})
        ftype = "image" if source == "image" else "file"
        sset = {"target_type": "file", "display_field": False, "display_default": False, "uri_scheme": "public"}
        if ftype == "image":
            sset["default_image"] = {"uuid": None, "alt": "", "title": "", "width": None, "height": None}
        dump(INSTALL / ("field.storage.media.%s.yml" % sfield),
             {"langcode": "en", "status": True, "dependencies": {"module": ["file", "media"] + (["image"] if ftype == "image" else [])},
              "id": "media." + sfield, "field_name": sfield, "entity_type": "media", "type": ftype,
              "settings": sset, "module": ftype, "locked": False, "cardinality": 1, "translatable": True,
              "indexes": {}, "persist_with_no_fields": False, "custom_storage": False})
        fset = {"handler": "default:file", "handler_settings": {}, "file_directory": folder,
                "file_extensions": ext, "max_filesize": ""}
        if ftype == "image":
            fset.update({"max_resolution": "", "min_resolution": "", "alt_field": True, "alt_field_required": True,
                         "title_field": False, "title_field_required": False,
                         "default_image": {"uuid": None, "alt": "", "title": "", "width": None, "height": None}})
        else:
            fset["description_field"] = False
        dump(INSTALL / ("field.field.media.%s.%s.yml" % (mid, sfield)),
             {"langcode": "en", "status": True,
              "dependencies": {"config": ["field.storage.media." + sfield, "media.type." + mid],
                               "module": [ftype]},
              "id": "media.%s.%s" % (mid, sfield), "field_name": sfield, "entity_type": "media", "bundle": mid,
              "label": label, "description": "", "required": True, "translatable": True, "default_value": [],
              "default_value_callback": "", "settings": fset, "field_type": ftype})
    # User plan tier (freemium gating). Enforced at the edge from a signed token, not by Drupal per request.
    emit_fields("user", "user", [("field_plan_tier", "entity_reference", "Plan tier",
                                  {"target": ("taxonomy_term", ["gs_plan_tier"]), "widget": "options_select"})], storages, OPTIONAL)
    for f in OPTIONAL.glob("core.entity_form_display.user.user.default.yml"):
        f.unlink()  # core owns the user form display; add the widget in the UI or a later update hook.
    for skey, cfg in storages.items():
        out = OPTIONAL if skey.startswith("user.") else INSTALL
        dump(out / ("field.storage.%s.yml" % skey), cfg)
    # JSON:API Extras resource configs (read-only API, only GS bundles exposed). Installed when jsonapi_extras is on.
    resources = [("node", t) for t in NODE_TYPES] + [("taxonomy_term", v) for v in VOCABS] + \
                [("media", m[0]) for m in media]
    for entity, bundle in resources:
        rid = "%s--%s" % (entity, bundle)
        short = bundle.replace("gs_", "").replace("_", "-")
        path = {"node": "", "taxonomy_term": "terms/", "media": "media/"}[entity] + short
        dump(OPTIONAL / ("jsonapi_extras.jsonapi_resource_config.%s.yml" % rid),
             {"langcode": "en", "status": True,
              "dependencies": {"config": [bundle_config_name(entity, bundle)], "module": ["jsonapi_extras"]},
              "id": rid, "disabled": False, "path": path, "resourceType": short,
              "resourceFields": {f: {"fieldName": f, "publicName": f, "enhancer": {"id": ""}, "disabled": True}
                                 for f in API_INTERNAL_FIELDS.get(bundle, [])}})
    print("wrote", len(list(INSTALL.glob("*.yml"))), "install +", len(list(OPTIONAL.glob("*.yml"))), "optional")
    # Field descriptions, bundle descriptions and docs/EDITOR-GUIDE.md from the help catalog.
    import build_help
    build_help.apply()


if __name__ == "__main__":
    main()
