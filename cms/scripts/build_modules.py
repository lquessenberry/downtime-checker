#!/usr/bin/env python3
"""Generate config, help and seed migrations for the Global Status add-on modules.

One spec per module (gs_wiring, gs_wiki, gs_crm, gs_marketing ...) in MODULES below.
Reuses build_config.emit_fields so the YAML matches gs_core exactly. A field whose
name already exists in gs_core reuses gs_core's storage (same type required; the
module then depends on gs_core); new names get their own storage in the module.

Run from the repo root:  python3 cms/scripts/build_modules.py
Writes, per module: config/install/*.yml, help/editor-help.yml (help for every
field: the build fails without it) and migrate_plus migrations for its seed.
Never hand-edit the generated files; edit this spec.
"""
import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_config as bc  # noqa: E402
import module_specs  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
CUSTOM = ROOT / "cms" / "web" / "modules" / "custom"


def core_storages():
    out = {}
    for f in (CUSTOM / "gs_core" / "config" / "install").glob("field.storage.*.yml"):
        cfg = yaml.safe_load(f.read_text())
        out[cfg["id"]] = cfg
    return out


def migration(module, group, mid, label, file, fields, process, dest, deps, bundle=None):
    src = {"plugin": "url", "data_fetcher_plugin": "file", "data_parser_plugin": "json",
           "urls": ["seed/" + file], "item_selector": "items",
           "fields": [{"name": f, "label": f, "selector": f} for f in fields],
           "ids": {"id": {"type": "string"}}}
    destination = {"plugin": "entity:" + dest}
    if dest == "node":
        destination["default_bundle"] = bundle
    return {"langcode": "en", "status": True, "dependencies": {"enforced": {"module": [module]}},
            "id": mid, "class": None, "field_plugin_method": None, "cck_plugin_method": None,
            "migration_tags": [group], "migration_group": group, "label": label, "source": src,
            "process": process, "destination": destination,
            "migration_dependencies": {"required": [d for d in deps if not d.startswith("gs_") or d in module_specs.ALL_MIGRATIONS or d in module_specs.CORE_MIGRATIONS], "optional": []}}


def build(module, spec, core):
    out = CUSTOM / module / "config" / "install"
    out.mkdir(parents=True, exist_ok=True)
    for f in out.glob("*.yml"):
        f.unlink()
    bc.LIST.update(spec.get("lists", {}))
    storages = {}
    help_bundles = {"node": {}, "taxonomy_term": {}}
    errors = []
    for t, tdef in spec.get("node_types", {}).items():
        bc.dump(out / ("node.type.%s.yml" % t),
                {"langcode": "en", "status": True, "dependencies": {"enforced": {"module": [module]}}, "name": tdef["label"], "type": t,
                 "description": tdef["intro"].split(". ")[0].rstrip(".") + ".", "help": "",
                 "new_revision": True, "preview_mode": 0, "display_submitted": False})
        fields = [(n, ft, lab, ex) for n, ft, lab, ex, _h in tdef["fields"]]
        bc.emit_fields("node", t, fields, storages, out)
        hb = {"label": tdef["label"], "intro": tdef["intro"], "fields": {}}
        if tdef.get("checklist"):
            hb["checklist"] = tdef["checklist"]
        for n, ft, lab, ex, h in tdef["fields"]:
            if h is None and n == "field_machine_name":
                continue  # common.any help applies
            if not h or not h.get("help"):
                errors.append("%s.%s: no help" % (t, n))
            hb["fields"][n] = h
        help_bundles["node"][t] = hb
    for vid, vdef in spec.get("vocabularies", {}).items():
        bc.dump(out / ("taxonomy.vocabulary.%s.yml" % vid),
                {"langcode": "en", "status": True, "dependencies": {"enforced": {"module": [module]}}, "name": vdef["label"], "vid": vid,
                 "description": vdef["description"], "weight": 0, "new_revision": False})
        fields = [(n, ft, lab, ex) for n, ft, lab, ex, _h in vdef["fields"]]
        bc.emit_fields("taxonomy_term", vid, fields, storages, out)
        help_bundles["taxonomy_term"][vid] = {"label": vdef["label"], "description": vdef["description"],
                                              "fields": {n: h for n, _a, _b, _c, h in vdef["fields"] if h is not None}}
    # Storages: reuse gs_core's when the name exists there (same type), else ship our own.
    for skey, cfg in storages.items():
        if skey in core:
            if core[skey]["type"] != cfg["type"]:
                errors.append("%s: type %s clashes with gs_core %s" % (skey, cfg["type"], core[skey]["type"]))
            if core[skey]["cardinality"] != -1 and cfg["cardinality"] == -1:
                errors.append("%s: needs unlimited cardinality but gs_core's storage has %s; use a new field name" % (skey, core[skey]["cardinality"]))
            continue
        bc.dump(out / ("field.storage.%s.yml" % skey), cfg)
    # Seed migrations.
    for mid, m in spec.get("migrations", {}).items():
        cfg = migration(module, spec["group"], mid, m["label"], m["file"], m["fields"], m["process"], m["dest"],
                        m.get("deps", []), m.get("bundle"))
        bc.dump(out / ("migrate_plus.migration.%s.yml" % mid), cfg)
    if spec.get("migrations"):
        bc.dump(out / ("migrate_plus.migration_group.%s.yml" % spec["group"]),
                {"langcode": "en", "status": True, "dependencies": {"enforced": {"module": [module]}},
                 "id": spec["group"], "label": spec["group_label"], "description": spec["group_description"],
                 "source_type": "Repo JSON", "module": None, "shared_configuration": None})
    for name, data in spec.get("extra_config", {}).items():
        bc.dump(out / (name + ".yml"), data)
    hdir = CUSTOM / module / "help"
    hdir.mkdir(exist_ok=True)
    head = ("# GENERATED by cms/scripts/build_modules.py from cms/scripts/module_specs.py. Do not edit.\n"
            "# Merged into gs_core's catalog at runtime (HelpCatalog::paths()) and by build_help.py.\n")
    cat = {"bundles": {k: v for k, v in help_bundles.items() if v}}
    if spec.get("terms"):
        cat["terms"] = spec["terms"]
    (hdir / "editor-help.yml").write_text(head + yaml.safe_dump(cat, sort_keys=False, allow_unicode=True, width=1000))
    return errors, {k: v for k, v in storages.items() if k not in core}


def main():
    core = core_storages()
    errors = []
    for module, spec in module_specs.MODULES.items():
        errs, new = build(module, spec, core)
        errors += errs
        core.update(new)  # later modules reuse these (and must depend on this module)
        print("built", module, "(%d new storages)" % len(new))
    if errors:
        sys.exit("build_modules:\n  " + "\n  ".join(errors))
    import build_help
    build_help.apply()


if __name__ == "__main__":
    main()
