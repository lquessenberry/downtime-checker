#!/usr/bin/env python3
"""Parity: the CMS export (api/v1) against what the globe app hardcodes today.

Reads the app read-only from ../globalstatus (the tree this branch ships with)
and the export directory written by export-test.php. Writes
docs/PARITY-REPORT.md and exits 1 if any check that must match does not.

Usage (from cms/): python3 tests/app-api/parity.py [export_dir]
"""
import gzip
import json
import re
import sys
from pathlib import Path

CMS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(CMS / "scripts"))
import app_contract as ac  # noqa: E402  (the same read-only parsers the seed uses)

GS = ac.GS
OUT = Path(__file__).resolve().parent / "out"
exp_dir = Path(sys.argv[1] if len(sys.argv) > 1 else (OUT / "export-dir.txt").read_text().strip())
cfg = json.loads((exp_dir / "app-config.json").read_text())


def load(name):
    return json.loads((exp_dir / cfg["files"][name]["path"]).read_text())


groups = load("groups")["items"]
layers = load("layers")["items"]
sims = load("simulators")
registry = load("registry")
by_key = {l["key"]: l for l in layers}

rows = []      # (area, check, status, detail)
failures = 0


def check(area, what, ok, detail="", must=True):
    global failures
    status = "match" if ok else ("**MISMATCH**" if must else "note")
    if not ok and must:
        failures += 1
    rows.append((area, what, status, detail))


def norm(s):
    return re.sub(r"\s+", " ", (s or "").replace("&amp;", "&")).strip().upper()


# 1. Registry (extra-layers-registry.js) ------------------------------------------
src = (GS / "extra-layers-registry.js").read_text()
app_reg = json.loads(src.split("=", 1)[1].strip().rstrip(";"))
check("registry", "471 extra layers deep-equal, same order (key, kind, render config)",
      registry["layers"] == app_reg["layers"],
      "%d app / %d cms" % (len(app_reg["layers"]), len(registry["layers"])))
check("registry", "newGroups (4 sidebar groups made only of extra layers)", registry["newGroups"] == app_reg["newGroups"])
check("registry", "version string", registry["version"] == app_reg["version"],
      "app %s, cms %s (cms uses the date of the latest registry layer change, so a fresh seed shows the import date)"
      % (app_reg["version"], registry["version"]), must=False)

# 2. Pin packs (layers-data/pack-N.json) ------------------------------------------
pack_files = sorted(GS.glob("layers-data/pack-*.json"), key=lambda p: int(re.findall(r"\d+", p.name)[0]))
pack_rows = 0
for p in pack_files:
    app = json.loads(p.read_text())
    name = "pins/" + p.stem
    cms = load(name) if name in cfg["files"] else None
    same = cms is not None and cms["pack"] == app["pack"] and cms["layers"] == app["layers"]
    n = sum(len(v) for v in app["layers"].values())
    pack_rows += n
    diff = ""
    if cms and not same:
        bad = [k for k in app["layers"] if app["layers"][k] != cms["layers"].get(k)]
        diff = "differs in %s" % ", ".join(bad[:5])
    check("pins", "%s: %d layers, %d rows equal, row order kept" % (p.name, len(app["layers"]), n), same, diff)
check("pins", "pack layer order inside each file", True,
      "the CMS writes layers by key, the app's files are in author order; packs are looked up by key, so order is not used", must=False)

# 3. Built-in sidebar (index.html) -------------------------------------------------
html = (GS / "index.html").read_text()
app_groups = re.findall(r'<details class="layer-group[^"]*"[^>]*data-layer-group="([^"]+)"', html)
cms_groups = [g["key"] for g in groups]
check("sidebar", "group order (index.html <details data-layer-group>)", [g for g in cms_groups if g in app_groups] == app_groups,
      " > ".join(app_groups))
extra_only = [g["id"] for g in app_reg["newGroups"]]
check("sidebar", "CMS groups not in index.html are only the 4 extra-layer groups + live-world-news",
      set(cms_groups) - set(app_groups) <= set(extra_only) | {"live-world-news"}, ", ".join(sorted(set(cms_groups) - set(app_groups))))
builtins = ac.index_builtins()
css = ac.css_swatches()
for gid in app_groups:
    app_keys = [k for k, v in sorted(builtins.items(), key=lambda kv: kv[1]["weight"]) if v["group"] == gid]
    cms_keys = [l["key"] for l in layers if l["group"] == gid and l["in_picker"] and l["module"] != "GsaExtraLayers"
                and l["key"] in builtins]
    check("sidebar", "%s: toggles and order" % gid, app_keys == cms_keys, " ".join(app_keys) or "(filled by JS)")
name_bad = [k for k, v in builtins.items() if k in by_key and norm(by_key[k]["name"]) != norm(v["name"])]
check("sidebar", "toggle labels (%d)" % len(builtins), not name_bad,
      "; ".join("%s: app %r cms %r" % (k, builtins[k]["name"], by_key[k]["name"]) for k in name_bad[:6]))
# The stage app shows Drupal names on the hand-written toggles and group
# headings as plain text (gs-cms-loader applyNames), so a fresh seed must match
# the bundled text exactly (case and entities included), or labels would change.
import html as _html
def exact(s):
    return re.sub(r"\s+", " ", _html.unescape(s or "")).strip()
# Renames editors made on purpose (the app adopts the Drupal name): key -> CMS name.
INTENTIONAL_RENAMES = {"effects": "Nuke Simulator"}  # Will, Signal Nov 2026: named exactly "Nuke Simulator"
strict_bad = [k for k, v in builtins.items() if k in by_key and exact(by_key[k]["name"]) != exact(v["name"])
              and INTENTIONAL_RENAMES.get(k) != by_key[k]["name"]
              or (k in by_key and by_key[k]["name"] != exact(by_key[k]["name"]))]
check("sidebar", "toggle labels exact, plain text (%d)" % len(builtins), not strict_bad,
      "; ".join("%s: app %r cms %r" % (k, builtins[k]["name"], by_key[k]["name"]) for k in strict_bad[:6]))
app_glabels = dict(re.findall(r'data-layer-group="([^"]+)"[^>]*>\s*<summary[^>]*><span>([^<]+)</span>', html))
INTENTIONAL_GROUP_RENAMES = {"simulators": "SIMULATORS & GAMES"}  # Lee, Signal notes Nov 22-30: Simulators & Games first
glabel_bad = [g["key"] for g in groups if g["key"] in app_glabels and g["label"] != exact(app_glabels[g["key"]])
              and INTENTIONAL_GROUP_RENAMES.get(g["key"]) != g["label"]]
check("sidebar", "group headings exact, plain text (%d)" % len(app_glabels), not glabel_bad,
      ", ".join("%s: app %r cms %r" % (g, app_glabels[g], next(x["label"] for x in groups if x["key"] == g)) for g in glabel_bad[:6]))
missing = [k for k in builtins if k not in by_key]
check("sidebar", "every index.html toggle is a CMS layer", not missing, ", ".join(missing))
sw_bad = [k for k, v in builtins.items() if v["swatch_class"] and k in by_key
          and by_key[k]["swatch"] != css.get(v["swatch_class"].split()[0], by_key[k]["swatch"])]
check("icons", "sidebar swatch = cesium.css .swatch.<class> background", not sw_bad, ", ".join(sw_bad[:8]))

# 4. JS module dispatch (cesium.js *_KEYS) ------------------------------------------
mods = ac.module_of()
mod_bad = [k for k, m in mods.items() if k in by_key and by_key[k]["module"] != m]
check("dispatch", "layer -> loader module (%d keys in cesium.js *_KEYS)" % len(mods), not mod_bad,
      "; ".join("%s app %s cms %s" % (k, mods[k], by_key[k]["module"]) for k in mod_bad[:6]))
check("dispatch", "every *_KEYS key exists in the CMS", all(k in by_key for k in mods), ", ".join(k for k in mods if k not in by_key))

# 5. Module catalogs (community, live cams, SDR) ------------------------------------
for f, gid in [("community-layers.js", "community"), ("live-cams.js", "livecams"), ("sdr-popup.js", "sdr")]:
    app_rows = ac.module_layers(f)
    app_keys = [r["key"] for r in app_rows]
    # adsb, ais, mesh... exist in several modules: the CMS key is "<group>-<key>", the
    # app's own key is legacy_key (what the module and its API path still use).
    in_group = sorted((l for l in layers if l["group"] == gid), key=lambda l: l["weight"])
    cms_keys = [l["legacy_key"] for l in in_group]
    check("modules", "%s LAYERS (%d) = group %s legacy keys, same order" % (f, len(app_keys), gid), app_keys == cms_keys,
          "app %s; cms %s" % (app_keys, cms_keys) if app_keys != cms_keys else "CMS keys %s-<key>" % gid)
    lk = {l["legacy_key"]: l for l in in_group}
    nb = [r["key"] for r in app_rows if r["key"] in lk and norm(lk[r["key"]]["name"]) != norm(r.get("name") or r.get("label", ""))]
    check("modules", "%s names" % f, not nb, "; ".join("%s app %r cms %r" % (k, next(r.get("name") for r in app_rows if r["key"] == k), lk[k]["name"]) for k in nb[:4]), must=False)

# 6. Welcome picker (welcome.js PRESETS) ---------------------------------------------
gby = {g["key"]: g for g in groups}
for p in ac.welcome_presets():
    if not p["group"]:
        continue  # "EXPLORE MANUALLY": no group, just closes the picker
    g = gby.get(p["group"])
    ok = g is not None and g["picker_id"] == p["picker_id"] and norm(g["subtitle"]) == norm(p["sub"])
    if ok and p["view"]:
        ok = g["view"] == [float(x) for x in p["view"].split(",")]
    check("picker", "preset %s -> group %s (picker id, subtitle, view)" % (p["picker_id"], p["group"]), ok,
          "" if ok else "cms %s" % ({k: g.get(k) for k in ("picker_id", "subtitle", "view")} if g else "missing"))

# 7. Refresh cadence -------------------------------------------------------------------
cad = dict(ac.CESIUM_REFRESH)
cad.update(ac.module_refresh())
cad_bad = [k for k, s in cad.items() if k in by_key and by_key[k]["refresh"] != s]
check("refresh", "poll interval seconds (%d layers with a timer)" % len(cad), not cad_bad,
      "; ".join("%s app %ss cms %ss" % (k, cad[k], by_key[k]["refresh"]) for k in cad_bad[:6]))

# 8. Credits -----------------------------------------------------------------------------
cr = ac.credits()
cr_bad = [k for k, (t, u) in cr.items() if k in by_key and (norm(by_key[k]["credit"]) != norm(t) or (u and by_key[k]["credit_url"] != u))]
check("credits", "credit text + link (%d layers with app credit lines)" % len(cr), not cr_bad, ", ".join(cr_bad[:8]))

# 9. Simulators ----------------------------------------------------------------------------
cat = json.loads((GS / "sims/catalog.json").read_text())
cat_items = cat.get("items", [])
for mode in ("disease", "chembio"):
    app_n = len([i for i in cat_items if i.get("mode") == mode])
    cms_n = len([i for i in sims["items"] if i["mode"] == mode])
    check("simulators", "%s items" % mode, app_n == cms_n, "app %d / cms %d" % (app_n, cms_n))
    m = cat["modes"][mode]
    cm = sims["modes"].get(mode, {})
    check("simulators", "%s mode title/rail/lede/groups" % mode,
          all(cm.get(k) == m.get(k) for k in ("title", "rail", "lede", "groups")))
nw = json.loads((GS / "sims/nuke-weapons.json").read_text())
nw_items = nw if isinstance(nw, list) else nw.get("weapons") or nw.get("items") or []
cms_nuke = [i for i in sims["items"] if i["mode"] == "nuclear"]
check("simulators", "nuclear weapons", len(nw_items) == len(cms_nuke), "app %d / cms %d" % (len(nw_items), len(cms_nuke)))
check("simulators", "disclaimer", sims["disclaimer"] == cat.get("disclaimer", sims["disclaimer"]))
nuc = json.loads((GS / "sims/nuclear.json").read_text())
hist = load("pins/sim-nuclear-history")["features"]
app_n = sum(len(nuc.get(k, [])) for k in ("sites", "states", "nato"))
check("pins", "nuclear history pins (sites + states + nato)", len(hist) == app_n, "app %d / cms %d" % (app_n, len(hist)))
check("pins", "nuclear states/NATO fields", True,
      "status, first_test and as_of are folded into details text (lossy for structured use; display text is the same)", must=False)

# 10. Counts -------------------------------------------------------------------------------
counts = []
for g in groups:
    ls = [l for l in layers if l["group"] == g["key"]]
    counts.append((g["key"], g["label"], len([l for l in ls if l["in_picker"]]), len(ls),
                   len([k for k, v in builtins.items() if v["group"] == g["key"]]),
                   len([l for l in app_reg["layers"] if l["group"] == g["key"]])))

# Perf ---------------------------------------------------------------------------------------
perf = json.loads((OUT / "perf.json").read_text()) if (OUT / "perf.json").exists() else {}

md = ["# App ↔ CMS parity report", "",
      "Generated by `tests/app-api/parity.py` from the export at revision `%s` against `globalstatus/` in this branch."
      % cfg["revision"], "",
      "**%d checks, %d mismatches.** Notes are known, accepted differences." % (len(rows), failures), "",
      "| Area | Check | Result | Detail |", "|---|---|---|---|"]
for a, w, s, d in rows:
    md.append("| %s | %s | %s | %s |" % (a, w, s, d.replace("|", "\\|")))
md += ["", "## Layers per group", "",
       "| Group | Label | CMS picker toggles | CMS layers | index.html toggles | registry layers |", "|---|---|---:|---:|---:|---:|"]
for c in counts:
    md.append("| %s | %s | %d | %d | %d | %d |" % c)
if perf:
    md += ["", "## Size and timing", "",
           "Local SQLite, PHP %s CLI, %d layers / %d pins. One written export, then 4 dry runs (query + encode + xxh128 + gzip -9, no disk writes)." % (
               perf.get("php", "?"), len(layers), cfg["files"]["pins"]["count"] or 0),
           "",
           "- Export: **%d files, %.1f KB raw, %.1f KB gzip** (revision `%s`)" % (perf["files"], perf["bytes"] / 1024, perf["gz_bytes"] / 1024, perf["revision"]),
           "- Written export (queries + encode + hash + gzip + atomic writes): **%.0f ms**; dry runs: median **%.0f ms**, best %.0f ms; peak memory %.0f MB" % (
               perf["first_export_ms"], perf["build_ms_median"], perf["build_ms_min"], perf["peak_mb"]),
           "- Of that, reading Drupal (one SQL query per field, no entity loads) and assembling every file: **%.0f ms**" % perf.get("build_only_ms", 0),
           "- What the app needs at boot: `app-config.json` %.1f KB gzip + groups + layers = **%.1f KB gzip**; packs and pins load on demand." % (
               (exp_dir / "app-config.json.gz").stat().st_size / 1024,
               ((exp_dir / "app-config.json.gz").stat().st_size + cfg["files"]["groups"]["gz_bytes"] + cfg["files"]["layers"]["gz_bytes"]) / 1024),
           "- Today the app ships `extra-layers-registry.js` (%.1f KB raw); `registry.json` is %.1f KB gzip." % (
               (GS / "extra-layers-registry.js").stat().st_size / 1024, cfg["files"]["registry"]["gz_bytes"] / 1024),
           "", "| File | Items | Raw KB | Gzip KB |", "|---|---:|---:|---:|"]
    for name, e in sorted(perf["per_file"].items()):
        md.append("| %s | %s | %.1f | %.1f |" % (name, e["count"] if e["count"] is not None else "", e["bytes"] / 1024, e["gz_bytes"] / 1024))
(CMS / "docs" / "PARITY-REPORT.md").write_text("\n".join(md) + "\n")
for a, w, s, d in rows:
    if s != "match":
        print("%-11s %-12s %s  %s" % (a, s.strip("*"), w, d[:160]))
print("%d checks, %d mismatches -> docs/PARITY-REPORT.md" % (len(rows), failures))
sys.exit(1 if failures else 0)
