#!/usr/bin/env python3
"""Generate config and editor help for gs_app_data from app_data_spec.py.

Run from the repo root:  python3 cms/scripts/build_app_data.py
Only gs_app_data/config/install and gs_app_data/help are rewritten; every other
module is left alone (their generated files carry later hand edits). Fields in
APP_DATA["extend"] attach to existing gs_core bundles: we ship the field config
and storage only, and gs_app_data.install adds them to the bundle's form.
"""
import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_config as bc  # noqa: E402
import build_modules as bm  # noqa: E402
import app_data_spec  # noqa: E402

MODULE = "gs_app_data"
CUSTOM = bm.CUSTOM

# Decimal yields and thresholds: a float field type the gs_core builder lacks.
bc.TYPE_MODULE.setdefault("float", "core")
bc.WIDGET.setdefault("float", "number")
_fs = bc.field_settings


def field_settings(ftype, extra):
    if ftype == "float":
        return {"min": extra.get("min"), "max": extra.get("max"), "prefix": "", "suffix": ""}
    s = _fs(ftype, extra)
    if ftype == "integer" and extra.get("max") is not None:
        s["max"] = extra["max"]
    return s


bc.field_settings = field_settings


def all_storages():
    """Every field storage shipped by any gs_* module (so names are reused, never duplicated)."""
    out = {}
    for f in CUSTOM.glob("gs_*/config/install/field.storage.*.yml"):
        if f.parent.parent.parent.name == MODULE:
            continue
        cfg = yaml.safe_load(f.read_text())
        out[cfg["id"]] = cfg
    return out


def main():
    spec = app_data_spec.APP_DATA
    existing = all_storages()
    errors, new = bm.build(MODULE, spec, existing)
    out = CUSTOM / MODULE / "config" / "install"
    # Extension fields on gs_core bundles: field config (+ storage when new), no form display.
    storages = {}
    help_path = CUSTOM / MODULE / "help" / "editor-help.yml"
    head, _, body = help_path.read_text().partition("\nbundles:")
    cat = yaml.safe_load("bundles:" + body) if body else {"bundles": {}}
    cat.setdefault("bundles", {}).setdefault("node", {})
    targets = [("node", b, f) for b, f in spec.get("extend", {}).items()]
    targets += [("taxonomy_term", b, f) for b, f in spec.get("extend_terms", {}).items()]
    for etype, bundle, fields in targets:
        tmp = out / ".tmp"
        tmp.mkdir(exist_ok=True)
        bc.emit_fields(etype, bundle, [(n, t, l, e) for n, t, l, e, _h in fields], storages, tmp)
        for f in tmp.glob("field.field.*.yml"):
            f.rename(out / f.name)
        for f in tmp.glob("*.yml"):
            f.unlink()
        tmp.rmdir()
        hb = cat["bundles"].setdefault(etype, {}).setdefault(bundle, {})
        hb.setdefault("fields", {})
        for n, _t, _l, _e, h in fields:
            if not h or not h.get("help"):
                errors.append("%s.%s: no help" % (bundle, n))
            hb["fields"][n] = h
    for skey, cfg in storages.items():
        if skey in existing:
            if existing[skey]["type"] != cfg["type"]:
                errors.append("%s: type clash" % skey)
            continue
        if not (out / ("field.storage.%s.yml" % skey)).exists():
            bc.dump(out / ("field.storage.%s.yml" % skey), cfg)
    help_path.write_text(head + "\n" + yaml.safe_dump(cat, sort_keys=False, allow_unicode=True, width=1000))
    if errors:
        sys.exit("build_app_data:\n  " + "\n  ".join(errors))
    print("built", MODULE, "(%d new storages)" % (len(new) + len([s for s in storages if s not in existing])))
    import build_help
    build_help.apply()


if __name__ == "__main__":
    main()
