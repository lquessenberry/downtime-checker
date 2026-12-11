#!/usr/bin/env python3
"""Build globalstatus/layer-counts.json from static data in the repo.

The live site reads this small manifest so every layer row can show a count
without turning the layer on or downloading its data. Re-run after camera,
surveillance, or other static data changes (the weekly SURVEILLANCE refresh
does this automatically).

Optional --data-dir (e.g. globalstatus/data) may contain livecams-*.json
PHP cache files. Those are never committed; when present they fill in counts
for the adapter-backed LIVE CAMS layers (US Highways, UK Roads, etc.).
"""
from __future__ import annotations

import argparse
import gzip
import json
import os
import re
import sys
from collections import defaultdict
from datetime import datetime, timezone

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
GS = os.path.join(ROOT, "globalstatus")
OUT = os.path.join(GS, "layer-counts.json")

# Nine more EFF Atlas of Surveillance agency layers: layer key -> file in layers-data/alpr/ (no extension).
ATLAS_EXTRA = {
    "atlas-body-worn-cameras": "body-worn-cameras",
    "atlas-drones": "drones",
    "atlas-investigative-platforms": "investigative-platforms",
    "atlas-camera-registries": "camera-registries",
    "atlas-real-time-crime-centers": "real-time-crime-centers",
    "atlas-gunshot-detection": "gunshot-detection",
    "atlas-predictive-policing": "predictive-policing",
    "atlas-video-analytics": "video-analytics",
    "atlas-fusion-centers": "fusion-centers",
}


def load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def cam_index_counts(index_path):
    """Return (row_count, unique_spot_count, spots_set) for a camera index."""
    data = load_json(index_path)
    n = 0
    spots = set()
    for f in data.get("files") or []:
        rel = f.split("?")[0].lstrip("/")
        path = os.path.join(GS, rel)
        if not os.path.isfile(path):
            print(f"warning: missing camera batch {path}", file=sys.stderr)
            continue
        part = load_json(path)
        fields = part.get("fields") or []
        cams = part.get("cams") or []
        n += len(cams)
        try:
            ilat, ilon = fields.index("lat"), fields.index("lon")
        except ValueError:
            continue
        for row in cams:
            try:
                spots.add(f"{float(row[ilat]):.4f},{float(row[ilon]):.4f}")
            except (TypeError, ValueError, IndexError):
                pass
    return n, len(spots), spots


def registry():
    text = open(os.path.join(GS, "extra-layers-registry.js"), encoding="utf-8").read()
    m = re.search(r"window\.GSX_REGISTRY = (\{.*\});?\s*$", text, re.S)
    if not m:
        raise SystemExit("could not parse extra-layers-registry.js")
    return json.loads(m.group(1))


def alpr_count(path, default_key="count"):
    if path.endswith(".gz"):
        with gzip.open(path, "rt", encoding="utf-8") as f:
            data = json.load(f)
    else:
        data = load_json(path)
    if isinstance(data, dict) and isinstance(data.get(default_key), int):
        return data[default_key]
    if isinstance(data, dict) and isinstance(data.get("atlasRows"), int):
        return data["atlasRows"]
    if isinstance(data, list):
        return len(data)
    return None


def api_points(path, count_key="count", points_key="points"):
    data = load_json(path)
    if isinstance(data.get(count_key), int):
        return data[count_key]
    return len(data.get(points_key) or [])


def les_layer_counts_and_spots():
    path = os.path.join(GS, "live-cams-les.json")
    if not os.path.isfile(path):
        return {}, {}
    data = load_json(path)
    counts = defaultdict(int)
    spots = defaultdict(set)
    for _key, block in data.items():
        if not isinstance(block, dict):
            continue
        layer = block.get("layer")
        cams = block.get("cams") or []
        counts[layer] += len(cams)
        for c in cams:
            try:
                spots[layer].add(f"{float(c[3]):.4f},{float(c[4]):.4f}")
            except (TypeError, ValueError, IndexError):
                pass
    return dict(counts), dict(spots)


def cache_layer_counts_and_spots(data_dir, layer_sources):
    """Count PHP livecams-*.json caches. LES sources in the cache are used
    as-is (they already went through the same fetch path as production)."""
    counts = defaultdict(int)
    spots = defaultdict(set)
    if not data_dir or not os.path.isdir(data_dir):
        return {}, {}
    for layer, keys in layer_sources.items():
        for key in keys:
            path = os.path.join(data_dir, f"livecams-{key}.json")
            if not os.path.isfile(path):
                continue
            try:
                data = load_json(path)
            except (OSError, json.JSONDecodeError):
                continue
            cams = data.get("cams") or []
            counts[layer] += len(cams)
            for c in cams:
                # cached rows: [id, name, road, lat, lon, ...]
                try:
                    spots[layer].add(f"{float(c[3]):.4f},{float(c[4]):.4f}")
                except (TypeError, ValueError, IndexError):
                    pass
    return dict(counts), dict(spots)


def php_layer_sources():
    """Best-effort parse of gsa_lc_layers() in live-cams.php plus LES keys."""
    layers = {
        "ushighways": ["caltrans", "iowadot", "deldot", "illinois", "modot"],
        "uscity": ["nyc", "austin", "batonrouge"],
        "canada": ["drivebc", "calgary", "toronto"],
        "uk": ["tfl"],
        "europe": ["dgt", "digitraffic", "iceland"],
        "asiapac": ["hongkong", "singapore", "nzta"],
        "border": ["border"],
        "volcano": ["usgsvolc", "ndbc", "gml"],
    }
    les_path = os.path.join(GS, "live-cams-les.json")
    if os.path.isfile(les_path):
        les = load_json(les_path)
        for key, block in les.items():
            if isinstance(block, dict):
                layer = block.get("layer")
                if layer in layers and key not in layers[layer]:
                    layers[layer].append(key)
    return layers


def merge_adapter_counts(les_counts, les_spots, cache_counts, cache_spots, layer_sources):
    """Prefer PHP cache counts when a layer has any cache files; otherwise LES.
    When a layer has a mix (some sources cached, some only in LES), add LES
    sources that were not in the cache."""
    out_n, out_spots = {}, {}
    for layer, keys in layer_sources.items():
        n = 0
        spots = set()
        used = set()
        # caches first
        data_dir_has = layer in cache_counts
        if data_dir_has:
            n += cache_counts[layer]
            spots |= cache_spots.get(layer) or set()
            # Which source keys were actually cached is not in cache_counts;
            # we re-scan via presence of livecams-<key>.json in the caller.
            used = set(keys)  # filled in below if we have a used-set
        # We'll return raw cache+les with used-set supplied by caller.
        out_n[layer] = n
        out_spots[layer] = spots
    return out_n, out_spots


def adapter_counts(data_dir):
    """Combine LES (always in the repo) with optional PHP caches.

    For each source key: use the cache file if present, otherwise the LES
    list. This matches how live-cams.php serves a layer.
    """
    sources = php_layer_sources()
    les_path = os.path.join(GS, "live-cams-les.json")
    les = load_json(les_path) if os.path.isfile(les_path) else {}
    counts = defaultdict(int)
    spots = defaultdict(set)

    def add_cams(layer, cams, lat_i=3, lon_i=4):
        counts[layer] += len(cams)
        for c in cams:
            try:
                # Most lists are arrays (lat at 3, lon at 4); static lists such as NOAA GML use objects.
                if isinstance(c, dict):
                    la, lo = c["lat"], c["lon"]
                else:
                    la, lo = c[lat_i], c[lon_i]
                spots[layer].add(f"{float(la):.4f},{float(lo):.4f}")
            except (TypeError, ValueError, IndexError, KeyError):
                pass

    for layer, keys in sources.items():
        for key in keys:
            cache = os.path.join(data_dir, f"livecams-{key}.json") if data_dir else ""
            if cache and os.path.isfile(cache):
                try:
                    payload = load_json(cache)
                    add_cams(layer, payload.get("cams") or [])
                    continue
                except (OSError, json.JSONDecodeError):
                    pass
            block = les.get(key)
            if isinstance(block, dict) and block.get("cams"):
                add_cams(layer, block["cams"])
                continue
            # Static lists shipped in the repo and read by a PHP fetcher
            # (e.g. NOAA GML observatory stills at geo/cams/noaa-gml.json).
            static = {
                "gml": os.path.join(GS, "geo/cams/noaa-gml.json"),
            }.get(key)
            if static and os.path.isfile(static):
                try:
                    payload = load_json(static)
                    add_cams(layer, payload.get("cams") or [])
                except (OSError, json.JSONDecodeError, TypeError):
                    pass
    return dict(counts), dict(spots)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument(
        "--data-dir",
        default=os.path.join(GS, "data"),
        help="Optional directory of livecams-*.json PHP caches (not committed)",
    )
    ap.add_argument("--out", default=OUT)
    args = ap.parse_args()
    data_dir = args.data_dir if os.path.isdir(args.data_dir) else None

    layers = {}
    spots = {}  # key -> set of "lat,lon"
    notes = {}

    # ----- LIVE CAMS: static file layers -----
    file_layers = {
        "statedot": os.path.join(GS, "geo/cams/index.json"),
        "canada511": os.path.join(GS, "geo/cams/canada-511-index.json"),
        "europelists": os.path.join(GS, "geo/cams/europe-lists-index.json"),
        "asiapaclists": os.path.join(GS, "geo/cams/asia-pac-lists-index.json"),
    }
    # Support extra static file layers added later (e.g. NOAA in volcano).
    # live-cams.js lists optional `file:` paths; pick up any other *-index.json.
    for path in sorted(
        f for f in [
            os.path.join(GS, "geo/cams", name)
            for name in os.listdir(os.path.join(GS, "geo/cams"))
            if name.endswith("-index.json")
        ]
        if os.path.isfile(f)
    ):
        key = os.path.basename(path).replace("-index.json", "").replace("-", "")
        # Map known filenames onto live-cams.js keys.
        aliases = {
            "canada511": "canada511",
            "europelists": "europelists",
            "asiapaclists": "asiapaclists",
        }
        # asia-pac-lists-index.json -> asiapaclists already in file_layers
        pass

    for key, path in file_layers.items():
        n, u, s = cam_index_counts(path)
        layers[key] = n
        spots[key] = s
        notes[key] = f"{n} records, {u} unique spots"

    # Optional extra camera index files (NSW may add asia-pac-lists-b, or a
    # new index). Already covered by file_layers if the index is one of the
    # four known names. A new volcano file index would be listed in
    # live-cams.js; try to discover `file:` entries there.
    lc_js = open(os.path.join(GS, "live-cams.js"), encoding="utf-8").read()
    for m in re.finditer(r'key:\s*"([a-z0-9]+)"[^}]*?file:\s*"(/geo/cams/[^"?]+)', lc_js, re.S):
        key, rel = m.group(1), m.group(2)
        if key in layers:
            continue
        path = os.path.join(GS, rel.lstrip("/"))
        if os.path.isfile(path):
            n, u, s = cam_index_counts(path)
            layers[key] = n
            spots[key] = s
            notes[key] = f"{n} records, {u} unique spots (from live-cams.js file:)"

    # A static JSON listed as a camera list without an index (single file).
    for m in re.finditer(r'key:\s*"([a-z0-9]+)"[^}]*?file:\s*"(/geo/cams/[^"?]+\.json)', lc_js, re.S):
        key, rel = m.group(1), m.group(2)
        if key in layers or rel.endswith("-index.json"):
            continue
        path = os.path.join(GS, rel.lstrip("/"))
        if not os.path.isfile(path):
            continue
        part = load_json(path)
        cams = part.get("cams") or part.get("records") or []
        if isinstance(cams, list) and cams:
            layers[key] = len(cams)
            notes[key] = f"{len(cams)} records (single file)"

    # ----- LIVE CAMS: PHP adapter layers (LES + optional caches) -----
    adapt_n, adapt_spots = adapter_counts(data_dir)
    for key, n in adapt_n.items():
        if n:
            layers[key] = n
            spots[key] = adapt_spots.get(key) or set()
            src = "LES + PHP cache" if data_dir else "LES (repo) only"
            notes[key] = f"{n} cameras ({src})"

    # ALL USA CAMS: unique spots across uscity + ushighways + statedot
    usa_spots = set()
    for k in ("statedot", "ushighways", "uscity"):
        usa_spots |= spots.get(k) or set()
    if usa_spots:
        layers["allusa"] = len(usa_spots)
        notes["allusa"] = f"{len(usa_spots)} unique US traffic-camera spots"

    # ----- SURVEILLANCE -----
    alpr_dir = os.path.join(GS, "layers-data/alpr")
    alpr_files = {
        "alpr-cameras": os.path.join(alpr_dir, "cameras.json.gz"),
        "cctv-cameras": os.path.join(alpr_dir, "cctv-cameras.json.gz"),
        "speed-cameras": os.path.join(alpr_dir, "speed-cameras.json.gz"),
        "alpr-agencies": os.path.join(alpr_dir, "agencies.json"),
        "atlas-cell-site-simulators": os.path.join(alpr_dir, "cell-site-simulators.json"),
        "atlas-face-recognition": os.path.join(alpr_dir, "face-recognition.json"),
    }
    for key, name in ATLAS_EXTRA.items():
        alpr_files[key] = os.path.join(alpr_dir, name + ".json")
    for key, path in alpr_files.items():
        if os.path.isfile(path):
            n = alpr_count(path)
            if n is not None:
                layers[key] = n

    # EMERGENCY SERVICES pin files. Counted here, not by the surveillance refresh.
    emergency_dir = os.path.join(GS, "layers-data/emergency")
    emergency_files = {
        "emergency-sirens": os.path.join(emergency_dir, "emergency-sirens.json.gz"),
        "ambulance-stations": os.path.join(emergency_dir, "ambulance-stations.json.gz"),
        "jails-prisons": os.path.join(emergency_dir, "jails-prisons.json.gz"),
    }
    for key, path in emergency_files.items():
        if os.path.isfile(path):
            n = alpr_count(path)
            if n is not None:
                layers[key] = n

    # Eastern Front battles. Counted from the saved Wikidata file, once.
    east_path = os.path.join(GS, "layers-data/history/east-front.json.gz")
    if os.path.isfile(east_path):
        n = alpr_count(east_path)
        if n is not None:
            layers["eastfront"] = n

    # Western Front battles. Counted from the saved Wikidata file, once.
    west_path = os.path.join(GS, "layers-data/history/west-front.json.gz")
    if os.path.isfile(west_path):
        n = alpr_count(west_path)
        if n is not None:
            layers["westfront"] = n

    # Korean War battles. Counted from the saved Wikidata file, once.
    korea_path = os.path.join(GS, "layers-data/history/korean-war.json.gz")
    if os.path.isfile(korea_path):
        n = alpr_count(korea_path)
        if n is not None:
            layers["koreawar"] = n

    # Vietnam War battles. Counted from the saved Wikidata file, once.
    vietnam_path = os.path.join(GS, "layers-data/history/vietnam-war.json.gz")
    if os.path.isfile(vietnam_path):
        n = alpr_count(vietnam_path)
        if n is not None:
            layers["vietnamwar"] = n

    # Napoleonic Wars battles. Counted from the saved Wikidata file, once.
    napoleon_path = os.path.join(GS, "layers-data/history/napoleonic.json.gz")
    if os.path.isfile(napoleon_path):
        n = alpr_count(napoleon_path)
        if n is not None:
            layers["napoleonic"] = n

    # NOAA SPC storm reports. Counted from the saved file, once.
    storm_path = os.path.join(GS, "layers-data/weather/spc-storms.json.gz")
    if os.path.isfile(storm_path):
        n = alpr_count(storm_path)
        if n is not None:
            layers["spc-storms"] = n

    # ----- EXTRA LAYERS (pack counts already in the registry) -----
    reg = registry()
    for L in reg.get("layers") or []:
        key = L.get("key")
        if key and isinstance(L.get("count"), int) and L["count"] > 0:
            layers.setdefault(key, L["count"])

    # ----- Core static layers -----
    overviews = {
        "police": os.path.join(GS, "infra/police/overview.json"),
        "sheriff": os.path.join(GS, "infra/sheriff/overview.json"),
        "fire": os.path.join(GS, "infra/fire/overview.json"),
        "hospitals": os.path.join(GS, "infra/hospitals/overview.json"),
        "celltowers": os.path.join(GS, "infra/cell-towers/overview.json"),
        "powerplants": os.path.join(GS, "infra/power-plants/overview.json"),
    }
    for key, path in overviews.items():
        if os.path.isfile(path):
            data = load_json(path)
            if isinstance(data.get("total"), int):
                layers[key] = data["total"]

    plants = os.path.join(GS, "infra/power-lines/overview.json")
    if os.path.isfile(plants):
        data = load_json(plants)
        lines = data.get("lines")
        if isinstance(lines, list):
            layers["powerlines"] = len(lines)

    major = os.path.join(GS, "infra/airports-major.json")
    if os.path.isfile(major):
        data = load_json(major)
        layers["airports"] = len(data.get("rows") or [])

    bases = os.path.join(GS, "infra/military-bases.json")
    if os.path.isfile(bases):
        data = load_json(bases)
        layers["bases"] = len(data.get("rows") or [])

    for key, path in (
        ("gunsusa", os.path.join(GS, "api/guns-usa.json")),
        ("gunsworld", os.path.join(GS, "api/guns-world.json")),
    ):
        if os.path.isfile(path):
            layers[key] = api_points(path)

    mil = os.path.join(GS, "api/militias.json")
    if os.path.isfile(mil):
        data = load_json(mil)
        for key, block in (data.get("layers") or {}).items():
            if isinstance(block, dict) and isinstance(block.get("count"), int):
                layers[key] = block["count"]

    ccw = os.path.join(GS, "api/ccw-reciprocity.json")
    if os.path.isfile(ccw):
        data = load_json(ccw)
        states = data.get("states")
        if isinstance(states, dict):
            layers["ccw"] = len(states)
        elif isinstance(states, int):
            layers["ccw"] = states

    # ----- Category totals (sum of known child layer counts) -----
    live_cam_keys = [
        "ushighways", "uscity", "canada", "canada511", "europelists", "uk",
        "europe", "asiapac", "asiapaclists", "border", "statedot", "volcano",
    ]
    # Discover all live-cams.js keys so a new layer is included after rebase.
    lc_keys = re.findall(r'\{\s*key:\s*"([a-z0-9]+)"', lc_js)
    for k in lc_keys:
        if k not in live_cam_keys and k != "allusa":
            live_cam_keys.append(k)

    def sum_keys(keys):
        vals = [layers[k] for k in keys if k in layers]
        return sum(vals) if vals else None

    groups = {}
    n = sum_keys(live_cam_keys)
    if n is not None:
        groups["group-livecams"] = n
    n = sum_keys([
        "alpr-cameras", "cctv-cameras", "speed-cameras", "alpr-agencies",
        "atlas-cell-site-simulators", "atlas-face-recognition",
    ] + list(ATLAS_EXTRA))
    if n is not None:
        groups["group-surveillance"] = n
    n = sum_keys(["police", "sheriff", "fire", "hospitals", "emergency-sirens", "ambulance-stations", "jails-prisons"])
    if n is not None:
        groups["group-emergency"] = n
    n = sum_keys(["airports"])
    if n is not None:
        groups["group-transportation"] = n
    n = sum_keys(["celltowers", "powerlines", "powerplants"])
    if n is not None:
        groups["group-power-comms"] = n
    n = sum_keys(["bases"])
    if n is not None:
        groups["group-conflict-military"] = n
    n = sum_keys(["gunsusa", "gunsworld", "ccw"])
    if n is not None:
        groups["group-firearms"] = n
    n = sum_keys([
        "militianational", "militiastate", "militialocal", "militiainactive",
    ])
    if n is not None:
        groups["group-militias"] = n

    # Extra-layer groups: sum pack counts (imagery has no item count)
    by_group = defaultdict(int)
    has = defaultdict(bool)
    for L in reg.get("layers") or []:
        gid = "group-" + L.get("group", "")
        key = L.get("key")
        if key in layers and (L.get("kind") in ("pack", "alpr-cameras", "cctv-cameras", "speed-cameras", "alpr-agencies", "alpr-cellsite", "alpr-face") or str(L.get("kind") or "").startswith("alpr-")):
            by_group[gid] += layers[key]
            has[gid] = True
    # Add pack totals to any core totals already computed. SURVEILLANCE
    # packs are the same ALPR files already summed, so leave that group alone.
    for gid, n in by_group.items():
        if not has[gid] or gid == "group-surveillance":
            continue
        groups[gid] = groups.get(gid, 0) + n
    if layers.get("eastfront"):
        groups["group-history-archaeology"] = groups.get("group-history-archaeology", 0) + int(layers["eastfront"])
    if layers.get("westfront"):
        groups["group-history-archaeology"] = groups.get("group-history-archaeology", 0) + int(layers["westfront"])
    if layers.get("koreawar"):
        groups["group-history-archaeology"] = groups.get("group-history-archaeology", 0) + int(layers["koreawar"])
    if layers.get("vietnamwar"):
        groups["group-history-archaeology"] = groups.get("group-history-archaeology", 0) + int(layers["vietnamwar"])
    if layers.get("napoleonic"):
        groups["group-history-archaeology"] = groups.get("group-history-archaeology", 0) + int(layers["napoleonic"])
    if layers.get("spc-storms"):
        groups["group-weather"] = groups.get("group-weather", 0) + int(layers["spc-storms"])

    # If a file-layer was also added to volcano (NOAA static file), the
    # volcano adapter count and the file count should not be double-summed
    # in group-livecams because they share the same key.

    payload = {
        "generated": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "layers": {k: int(layers[k]) for k in sorted(layers)},
        "groups": {k: int(groups[k]) for k in sorted(groups)},
    }

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, sort_keys=False)
        f.write("\n")

    print(f"wrote {args.out}")
    print(f"  {len(payload['layers'])} layer counts, {len(payload['groups'])} group totals")
    for key in ("allusa", "statedot", "ushighways", "uscity", "canada511",
                "asiapaclists", "volcano", "alpr-cameras", "alpr-agencies",
                "police", "airports"):
        if key in layers:
            print(f"  {key}: {layers[key]:,}" + (f"  ({notes[key]})" if key in notes else ""))
    if "group-livecams" in groups:
        print(f"  group-livecams: {groups['group-livecams']:,}")
    if data_dir:
        print(f"  used PHP caches in {data_dir}")
    else:
        print("  no PHP cache dir; adapter layers counted from LES only")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
