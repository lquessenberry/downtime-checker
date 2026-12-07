#!/usr/bin/env python3
"""Rebuild the SURVEILLANCE files the live site reads (cameras.json.gz,
cctv-cameras.json.gz, speed-cameras.json.gz and the twelve EFF Atlas agency JSON files). Used by the weekly GitHub Actions job and
safe to run by hand from the repo root.

A fetch error, or a count more than 20% below the file already in the tree,
exits 2 and writes nothing. Unchanged data (ignoring fetch timestamps) exits 0
and leaves the tree alone, unless --force is set.
"""
from __future__ import annotations

import argparse
import gzip
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
FETCH = os.path.join(ROOT, "deploy", "frankenphp", "alpr")
DEST = os.path.join(ROOT, "globalstatus", "layers-data", "alpr")
STATES = os.path.join(ROOT, "globalstatus", "geo", "us-states.json")
CSV_URL = "https://www.atlasofsurveillance.org/download.csv"
USER_AGENT = (
    "GlobalStatus-ALPR/1.0 (+https://globalstatus.app; contact lquessenberry@gmail.com) "
    "weekly Atlas of Surveillance refresh"
)
DROP_MAX = 0.20

# Live files, in the formats the page fetches.
LAYERS = (
    {
        "id": "cameras",
        "name": "ALPR cameras (OpenStreetMap)",
        "dest": "cameras.json.gz",
        "gz": True,
    },
    {
        "id": "cctv",
        "name": "CCTV cameras (OpenStreetMap)",
        "dest": "cctv-cameras.json.gz",
        "gz": True,
    },
    {
        "id": "speed",
        "name": "Speed and red-light cameras (OpenStreetMap)",
        "dest": "speed-cameras.json.gz",
        "gz": True,
    },
    {
        "id": "agencies",
        "name": "ALPR agencies (EFF Atlas)",
        "dest": "agencies.json",
        "gz": False,
        "tech": None,
        "kind": "alpr-agencies",
    },
    {
        "id": "cellsite",
        "name": "Cell-site simulator agencies (EFF Atlas)",
        "dest": "cell-site-simulators.json",
        "gz": False,
        "tech": "Cell-site Simulator",
        "kind": "cellsite-agencies",
    },
    {
        "id": "face",
        "name": "Face recognition agencies (EFF Atlas)",
        "dest": "face-recognition.json",
        "gz": False,
        "tech": "Face Recognition",
        "kind": "face-agencies",
    },
    # Nine more EFF Atlas technologies. "tech" is the Atlas "Technology" column value.
    {
        "id": "bodycam",
        "name": "Body-worn camera agencies (EFF Atlas)",
        "dest": "body-worn-cameras.json",
        "gz": False,
        "tech": "Body-worn Cameras",
        "kind": "bodycam-agencies",
    },
    {
        "id": "drone",
        "name": "Police drone agencies (EFF Atlas)",
        "dest": "drones.json",
        "gz": False,
        "tech": "Drones",
        "kind": "drone-agencies",
    },
    {
        "id": "platform",
        "name": "Investigative platform agencies (EFF Atlas)",
        "dest": "investigative-platforms.json",
        "gz": False,
        "tech": "Third-party Investigative Platforms",
        "kind": "platform-agencies",
    },
    {
        "id": "registry",
        "name": "Camera registry agencies (EFF Atlas)",
        "dest": "camera-registries.json",
        "gz": False,
        "tech": "Camera Registry",
        "kind": "registry-agencies",
    },
    {
        "id": "rtcc",
        "name": "Real-time crime center agencies (EFF Atlas)",
        "dest": "real-time-crime-centers.json",
        "gz": False,
        "tech": "Real-Time Crime Center",
        "kind": "rtcc-agencies",
    },
    {
        "id": "gunshot",
        "name": "Gunshot detection agencies (EFF Atlas)",
        "dest": "gunshot-detection.json",
        "gz": False,
        "tech": "Gunshot Detection",
        "kind": "gunshot-agencies",
    },
    {
        "id": "policing",
        "name": "Predictive policing agencies (EFF Atlas)",
        "dest": "predictive-policing.json",
        "gz": False,
        "tech": "Software-Directed Policing",
        "kind": "policing-agencies",
    },
    {
        "id": "analytics",
        "name": "Video analytics agencies (EFF Atlas)",
        "dest": "video-analytics.json",
        "gz": False,
        "tech": "Video Analytics",
        "kind": "analytics-agencies",
    },
    {
        "id": "fusion",
        "name": "Fusion center agencies (EFF Atlas)",
        "dest": "fusion-centers.json",
        "gz": False,
        "tech": "Fusion Center",
        "kind": "fusion-agencies",
    },
)


def load(path, gz=False):
    opener = gzip.open if gz or path.endswith(".gz") else open
    with opener(path, "rt", encoding="utf-8") as f:
        return json.load(f)


def payload(doc):
    """Compare two snapshots without the fields that change on every run."""
    if not isinstance(doc, dict):
        return doc
    out = {k: v for k, v in doc.items() if k != "fetchedAt"}
    if isinstance(out.get("stats"), dict):
        stats = dict(out["stats"])
        for k in ("seconds", "requests"):
            stats.pop(k, None)
        out["stats"] = stats
    return out


def dropped(old, new):
    """True when new is more than DROP_MAX below old (both must be positive)."""
    if not old or old <= 0 or new is None:
        return False
    return new < old * (1 - DROP_MAX)


def write_gz(src_json, dest_gz):
    tmp = dest_gz + ".tmp"
    # gzip.open has no mtime argument (that belongs to GzipFile). The fetcher also
    # writes a .gz twin next to the JSON; use it when present.
    twin = src_json + ".gz"
    if os.path.isfile(twin):
        shutil.copyfile(twin, tmp)
    else:
        with open(src_json, "rb") as inp, gzip.open(tmp, "wb", compresslevel=9) as out:
            shutil.copyfileobj(inp, out)
    os.replace(tmp, dest_gz)


def github_output(pairs):
    path = os.environ.get("GITHUB_OUTPUT")
    if not path:
        return
    with open(path, "a", encoding="utf-8") as f:
        for k, v in pairs.items():
            f.write("%s=%s\n" % (k, v))


def run(cmd, timeout, env=None):
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, env=env, cwd=ROOT)
    text = ((p.stdout or "") + "\n" + (p.stderr or "")).strip()
    last = [ln for ln in (p.stdout or "").splitlines() if ln.strip()]
    summary = {}
    if last:
        try:
            summary = json.loads(last[-1])
        except ValueError:
            summary = {}
    if p.returncode != 0 or summary.get("ok") is False:
        err = summary.get("error") or text[-500:] or "command failed"
        raise RuntimeError("%s: %s" % (os.path.basename(cmd[1] if len(cmd) > 1 else cmd[0]), err))
    return summary


def fetch_cameras(work, prev_json):
    out = os.path.join(work, "cameras.json")
    env = os.environ.copy()
    env["GS_US_STATES"] = STATES
    run(
        [sys.executable, os.path.join(FETCH, "alpr_fetch.py"), out, STATES, prev_json],
        timeout=2400,
        env=env,
    )
    return load(out), out


def fetch_cctv(work, prev_json):
    """OpenStreetMap man_made=surveillance, leaving out ALPR (cctv_fetch.py, same polite Overpass client)."""
    out = os.path.join(work, "cctv-cameras.json")
    env = os.environ.copy()
    env["GS_US_STATES"] = STATES
    run(
        [sys.executable, os.path.join(FETCH, "cctv_fetch.py"), out, STATES, prev_json],
        timeout=2400,
        env=env,
    )
    twin = out + ".gz"
    if os.path.isfile(twin):
        os.remove(twin)
    return load(out), out


def fetch_speed(work, prev_json):
    """OpenStreetMap speed and red-light cameras (speed_fetch.py, same polite Overpass client)."""
    out = os.path.join(work, "speed-cameras.json")
    env = os.environ.copy()
    env["GS_US_STATES"] = STATES
    run(
        [sys.executable, os.path.join(FETCH, "speed_fetch.py"), out, STATES, prev_json],
        timeout=2400,
        env=env,
    )
    twin = out + ".gz"
    if os.path.isfile(twin):
        os.remove(twin)
    return load(out), out


def fetch_atlas(work, csv_path):
    docs = {}
    paths = {}
    gaz = os.path.join(FETCH, "gaz.json.gz")
    env = os.environ.copy()
    env["GS_US_STATES"] = STATES
    for layer in LAYERS:
        if layer["id"] in ("cameras", "cctv", "speed"):
            continue
        out = os.path.join(work, layer["dest"])
        cmd = [sys.executable, os.path.join(FETCH, "alpr_atlas.py"), out, gaz, csv_path]
        if layer.get("tech"):
            cmd += ["--tech", layer["tech"], "--kind", layer["kind"]]
        run(cmd, timeout=400, env=env)
        # The fetcher also writes a .gz twin; the live site does not use those.
        twin = out + ".gz"
        if os.path.isfile(twin):
            os.remove(twin)
        docs[layer["id"]] = load(out)
        paths[layer["id"]] = out
    return docs, paths


def download_csv(path):
    req = urllib.request.Request(CSV_URL, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    if len(data) < 10000:
        raise RuntimeError("Atlas CSV was only %d bytes" % len(data))
    with open(path, "wb") as f:
        f.write(data)
    return path


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--force",
        action="store_true",
        help="write the files even if only fetch timestamps changed",
    )
    parser.add_argument("--root", default=ROOT, help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    dest = os.path.join(args.root, "globalstatus", "layers-data", "alpr")
    # Allow tests to point ROOT via --root; fetchers still live in the real repo.
    old = {}
    for layer in LAYERS:
        path = os.path.join(dest, layer["dest"])
        if not os.path.isfile(path):
            raise SystemExit("missing current file %s" % path)
        old[layer["id"]] = load(path, gz=layer["gz"])

    work = tempfile.mkdtemp(prefix="alpr-refresh-")
    try:
        prev_cam = os.path.join(work, "previous-cameras.json")
        with open(prev_cam, "w", encoding="utf-8") as f:
            json.dump(old["cameras"], f, separators=(",", ":"), ensure_ascii=False)
        cam_doc, cam_path = fetch_cameras(work, prev_cam)
        prev_cctv = os.path.join(work, "previous-cctv.json")
        with open(prev_cctv, "w", encoding="utf-8") as f:
            json.dump(old["cctv"], f, separators=(",", ":"), ensure_ascii=False)
        cctv_doc, cctv_path = fetch_cctv(work, prev_cctv)
        prev_speed = os.path.join(work, "previous-speed.json")
        with open(prev_speed, "w", encoding="utf-8") as f:
            json.dump(old["speed"], f, separators=(",", ":"), ensure_ascii=False)
        speed_doc, speed_path = fetch_speed(work, prev_speed)
        csv_path = os.path.join(work, "atlas.csv")
        download_csv(csv_path)
        atlas_docs, atlas_paths = fetch_atlas(work, csv_path)
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"ok": False, "error": str(e)[:400]}))
        github_output({"changed": "false", "ok": "false"})
        shutil.rmtree(work, ignore_errors=True)
        return 2

    new = {"cameras": cam_doc, "cctv": cctv_doc, "speed": speed_doc, **atlas_docs}
    drops = []
    for layer in LAYERS:
        o = int(old[layer["id"]].get("count") or 0)
        n = int(new[layer["id"]].get("count") or 0)
        if dropped(o, n):
            drops.append("%s: %s -> %s" % (layer["id"], o, n))
    if drops:
        msg = "count dropped more than 20%% (%s); left the current files in place" % "; ".join(drops)
        print(json.dumps({"ok": False, "error": msg, "old": {k: old[k].get("count") for k in old},
                          "new": {k: new[k].get("count") for k in new}}))
        github_output({"changed": "false", "ok": "false"})
        shutil.rmtree(work, ignore_errors=True)
        return 2

    changed = any(payload(old[k]) != payload(new[k]) for k in new)
    counts = {k: int(new[k].get("count") or 0) for k in new}
    summary = {
        "ok": True,
        "changed": changed,
        "forced": bool(args.force and not changed),
        "counts": counts,
        "asOf": new["cameras"].get("asOf"),
        "oldCounts": {k: int(old[k].get("count") or 0) for k in old},
    }
    if not changed and not args.force:
        summary["wrote"] = False
        print(json.dumps(summary))
        github_output({
            "changed": "false",
            "ok": "true",
            "counts": json.dumps(counts, separators=(",", ":")),
            "asOf": str(summary["asOf"] or ""),
        })
        shutil.rmtree(work, ignore_errors=True)
        return 0

    # Install only after every part succeeded and passed the drop check.
    write_gz(cam_path, os.path.join(dest, "cameras.json.gz"))
    write_gz(cctv_path, os.path.join(dest, "cctv-cameras.json.gz"))
    write_gz(speed_path, os.path.join(dest, "speed-cameras.json.gz"))
    for layer in LAYERS:
        if layer["id"] in ("cameras", "cctv", "speed"):
            continue
        shutil.copyfile(atlas_paths[layer["id"]], os.path.join(dest, layer["dest"]))
        twin = os.path.join(dest, layer["dest"] + ".gz")
        if os.path.isfile(twin):
            os.remove(twin)
    shutil.rmtree(work, ignore_errors=True)
    summary["wrote"] = True
    print(json.dumps(summary))
    github_output({
        "changed": "true",
        "ok": "true",
        "counts": json.dumps(counts, separators=(",", ":")),
        "asOf": str(summary["asOf"] or ""),
    })
    return 0


if __name__ == "__main__":
    sys.exit(main())
