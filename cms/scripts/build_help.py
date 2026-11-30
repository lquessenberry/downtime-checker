#!/usr/bin/env python3
"""Apply the editor help catalog to gs_core config and write docs/EDITOR-GUIDE.md.

Source of truth: cms/web/modules/custom/gs_core/help/editor-help.yml
Run from the repo root:  python3 cms/scripts/build_help.py
(build_config.py calls apply() at the end, so regenerating config keeps the help.)

Writes:
  - field.field.*.yml `description`: the short help, then the details and example in
    <span class="gs-more">, which the admin theme turns into a "More" toggle (it reads
    inline without JavaScript). Only tags FieldFilteredMarkup allows are used.
  - node.type / taxonomy.vocabulary / media.type `description`.
  - cms/docs/EDITOR-GUIDE.md.
Base fields (title, status, author ...) get their help at runtime from the same
catalog (gs_core HelpCatalog), so no base_field_override config is needed.
Fails if any field lacks help or the catalog names a field that does not exist.
"""
import html
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[2]
MOD = ROOT / "cms" / "web" / "modules" / "custom" / "gs_core"
CATALOG = MOD / "help" / "editor-help.yml"
CUSTOM = ROOT / "cms" / "web" / "modules" / "custom"
# Every gs_* module's config gets help from the merged catalog (gs_core first,
# then each module's own help/editor-help.yml).
DIRS = [d for m in sorted(CUSTOM.glob("gs_*")) for d in (m / "config" / "install", m / "config" / "optional") if d.is_dir()]
GUIDE = ROOT / "cms" / "docs" / "EDITOR-GUIDE.md"

# Base fields shown on each entity form (core widgets), with their form labels.
BASE = {
    "node": [("title", "Title"), ("uid", "Authored by"), ("created", "Authored on"), ("status", "Published"),
             ("revision_log", "Revision log message"), ("langcode", "Language")],
    "taxonomy_term": [("name", "Name"), ("description", "Description"), ("status", "Published"),
                      ("revision_log_message", "Revision log message"), ("langcode", "Language")],
    "media": [("name", "Name"), ("uid", "Authored by"), ("created", "Authored on"), ("status", "Published"),
              ("revision_log_message", "Revision log message"), ("langcode", "Language")],
    "user": [],
}
ENTITY_LABEL = {"node": "Content", "taxonomy_term": "Vocabularies", "media": "Media", "user": "People"}


def merge(base, more):
    for key in ("bundles", "terms"):
        for k, v in (more.get(key) or {}).items():
            base.setdefault(key, {}).setdefault(k, {})
            for kk, vv in v.items():
                # A module may add fields to another module's bundle (gs_app_data on gs_simulator).
                prev = base[key][k].get(kk)
                if key == "bundles" and isinstance(prev, dict) and isinstance(vv, dict):
                    for bk, bv in vv.items():
                        if bk == "fields" and isinstance(bv, dict) and isinstance(prev.get("fields"), dict):
                            for fk, fv in bv.items():
                                prev["fields"].setdefault(fk, fv)
                        else:
                            prev.setdefault(bk, bv)
                else:
                    base[key][k].setdefault(kk, vv)
    for k, v in (more.get("readonly") or {}).items():
        base.setdefault("readonly", {})[k] = v
    for ent, fields in (more.get("common") or {}).items():
        base.setdefault("common", {}).setdefault(ent, {})
        for kk, vv in fields.items():
            base["common"][ent].setdefault(kk, vv)
    return base


def load():
    cat = yaml.safe_load(CATALOG.read_text())
    for extra in sorted(CUSTOM.glob("*/help/editor-help.yml")):
        if extra.resolve() != CATALOG.resolve():
            cat = merge(cat, yaml.safe_load(extra.read_text()) or {})
    return cat


def entry(cat, entity, bundle, field):
    """The catalog entry for a field, following bundle -> entity common -> any."""
    for src in (cat["bundles"].get(entity, {}).get(bundle, {}).get("fields", {}),
                cat["common"].get(entity, {}), cat["common"].get("any", {})):
        if field in src:
            e = src[field]
            e = {"help": e} if isinstance(e, str) else dict(e)
            # Bundle entries without their own "more" inherit the common one (e.g. machine name).
            if "more" not in e:
                for fb in (cat["common"].get(entity, {}), cat["common"].get("any", {})):
                    if isinstance(fb.get(field), dict) and fb[field].get("more"):
                        e["more"] = fb[field]["more"]
                        break
            return e
    return None


def esc(s):
    # Same output as Drupal's Html::escape() (htmlspecialchars, ENT_QUOTES).
    return html.escape(str(s).strip(), quote=True).replace("&#x27;", "&#039;")


def render(e):
    """Field description HTML. Keep in sync with HelpCatalog::render() in gs_core."""
    out = esc(e["help"])
    extra = []
    if e.get("more"):
        extra.append(esc(e["more"]))
    if e.get("example") not in (None, ""):
        extra.append("%s: <code>%s</code>" % ("Example (illustrative)" if e.get("illustrative") else "Example",
                                              esc(e["example"])))
    if extra:
        out += ' <span class="gs-more">' + " ".join(extra) + "</span>"
    return out


def dump(path, data):
    path.write_text(yaml.safe_dump(data, sort_keys=False, allow_unicode=True, width=1000), encoding="utf-8")


def field_configs():
    for d in DIRS:
        for f in sorted(d.glob("field.field.*.yml")):
            yield f, yaml.safe_load(f.read_text())


def apply(write_guide=True):
    cat = load()
    errors, seen = [], set()
    fields_by_bundle = {}
    for path, cfg in field_configs():
        et, b, name = cfg["entity_type"], cfg["bundle"], cfg["field_name"]
        e = entry(cat, et, b, name)
        if not e or not str(e.get("help", "")).strip():
            errors.append("no help for %s.%s.%s (add it to %s)" % (et, b, name, CATALOG.name))
            continue
        seen.add((et, b, name))
        fields_by_bundle.setdefault((et, b), []).append((name, cfg["label"], cfg["field_type"]))
        desc = render(e)
        if cfg.get("description") != desc:
            cfg["description"] = desc
            dump(path, cfg)
    # Every bundle in the catalog must exist; every field it names must exist (no stale help).
    for et, bundles in cat["bundles"].items():
        for b, spec in bundles.items():
            base = {n for n, _ in BASE.get(et, [])}
            for name in spec.get("fields", {}):
                if name not in base and (et, b, name) not in seen:
                    errors.append("stale help: %s.%s.%s is not a field" % (et, b, name))
            for name in base:
                if not entry(cat, et, b, name):
                    errors.append("no help for base field %s.%s.%s" % (et, b, name))
    # Bundle descriptions.
    for d in DIRS:
        for f in d.glob("node.type.*.yml"):
            cfg = yaml.safe_load(f.read_text())
            spec = cat["bundles"]["node"].get(cfg["type"])
            if not spec:
                errors.append("no catalog entry for node type " + cfg["type"])
                continue
            cfg["description"] = spec["intro"].split(". ")[0].rstrip(".") + "."
            dump(f, cfg)
        for f in d.glob("taxonomy.vocabulary.*.yml"):
            cfg = yaml.safe_load(f.read_text())
            spec = cat["bundles"]["taxonomy_term"].get(cfg["vid"])
            if not spec:
                errors.append("no catalog entry for vocabulary " + cfg["vid"])
                continue
            cfg["description"] = spec["description"]
            dump(f, cfg)
        for f in d.glob("media.type.*.yml"):
            cfg = yaml.safe_load(f.read_text())
            spec = cat["bundles"]["media"].get(cfg["id"])
            if not spec:
                errors.append("no catalog entry for media type " + cfg["id"])
                continue
            cfg["description"] = spec["intro"]
            dump(f, cfg)
    if errors:
        sys.exit("build_help: " + "\n  ".join([""] + errors))
    n = sum(len(v) for v in fields_by_bundle.values())
    nb = sum(len(BASE[et]) for et, _ in fields_by_bundle if et != "user")
    if write_guide:
        GUIDE.write_text(guide(cat, fields_by_bundle))
    print("build_help: %d bundle fields + %d base fields have help; wrote %s" % (n, nb, GUIDE.relative_to(ROOT)))


def md(s):
    return str(s).replace("|", "\\|").replace("\n", " ").strip()


def guide(cat, fields_by_bundle):
    L = ["# Global Status CMS: editor guide", "",
         "_Generated by `cms/scripts/build_help.py` from "
         "`cms/web/modules/custom/gs_core/help/editor-help.yml`. Edit the catalog, not this file._", "",
         "Every field on every edit screen shows the short help below it; tap **More** for details and an example. "
         "Values in examples come from the seeded data unless marked _illustrative_.", "",
         "## Quick links that fill fields in for you", "",
         "- On a **layer**, use **Add pin to this layer**: the new pin starts attached to that layer, with its topics.",
         "- On a **data source**, use **Add layer from this source**: the new layer starts with that source and its credit.",
         "- On a **provider**, use **Add data source from this provider**: license and terms are copied from the provider.",
         "- On a **simulator**, use **Add history pin**: the pin starts as a historical event and is linked to the simulator.",
         "- On a **layer group** term, use **Add layer to this group**: group, icon set and minimum plan are set.",
         "- Picking a **provider** on a data source, a **source** or **group** on a layer fills empty license, credit, "
         "icon and plan fields. A pin's **region** is filled from its location, and a news layer's **language** "
         "from its key, when you leave them empty.",
         "- With nothing to start from, a new item of a type you've added before starts with the group, kind, "
         "plan and status you last used.", "",
         "## Contents", ""]
    order = [("node", b) for b in cat["bundles"]["node"]] + \
            [("taxonomy_term", b) for b in cat["bundles"]["taxonomy_term"]] + \
            [("media", b) for b in cat["bundles"]["media"]] + [("user", "user")]
    for et, b in order:
        spec = cat["bundles"][et][b]
        L.append("- [%s](#%s)" % (spec["label"], anchor(spec["label"])))
    L.append("- [%s](#%s)" % (cat["readonly"]["gs_analytics_event"]["label"],
                              anchor(cat["readonly"]["gs_analytics_event"]["label"])))
    L.append("")
    for et, b in order:
        spec = cat["bundles"][et][b]
        L += ["## " + spec["label"], "", "_%s, `%s`_" % (ENTITY_LABEL[et], b), ""]
        if spec.get("intro"):
            L += [spec["intro"], ""]
        if spec.get("checklist"):
            L += ["**Checklist**", ""] + ["- [ ] " + c for c in spec["checklist"]] + [""]
        if spec.get("sections"):
            L += ["**Sections**", ""] + ["- **%s**: %s" % (k.capitalize(), v) for k, v in spec["sections"].items()] + [""]
        L += ["| Field | What it is and how to fill it in | Example |", "|---|---|---|"]
        rows = [(n, lab) for n, lab in BASE.get(et, [])[:1]] + \
               [(n, lab) for n, lab, _ in fields_by_bundle.get((et, b), [])] + \
               [(n, lab) for n, lab in BASE.get(et, [])[1:]]
        for name, label in rows:
            e = entry(cat, et, b, name)
            text = md(e["help"]) + ((" " + md(e["more"])) if e.get("more") else "")
            ex = "" if e.get("example") in (None, "") else "`%s`%s" % (md(e["example"]), " _(illustrative)_" if e.get("illustrative") else "")
            L.append("| **%s** `%s` | %s | %s |" % (md(label), name, text, ex))
        L.append("")
        if et == "taxonomy_term" and b in cat.get("terms", {}):
            L += ["**Terms**", ""] + ["- `%s`: %s" % (k, v) for k, v in cat["terms"][b].items()] + [""]
    ro = cat["readonly"]["gs_analytics_event"]
    L += ["## " + ro["label"], "", ro["intro"], "", "| Field | Meaning |", "|---|---|"]
    L += ["| `%s` | %s |" % (k, md(v)) for k, v in ro["fields"].items()] + [""]
    return "\n".join(L)


def anchor(s):
    return "".join(c for c in s.lower().replace(" ", "-") if c.isalnum() or c == "-")


if __name__ == "__main__":
    apply()
