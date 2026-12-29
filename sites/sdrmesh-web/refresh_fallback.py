"""Refresh the saved public radio data shipped only with sdr-mesh.app."""
import gzip
import json
import os
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "fallback")


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 SDRMesh/1.0"})
    with urllib.request.urlopen(req, timeout=45) as r:
        return json.loads(r.read().decode("utf-8"))


def save(name, data, out):
    os.makedirs(out, exist_ok=True)
    raw = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with open(os.path.join(out, name), "wb") as f:
        f.write(gzip.compress(raw, 9, mtime=0))
    print(name, len(raw))


def degrees(v, limit):
    if not isinstance(v, (int, float)):
        return None
    if abs(v) > limit:
        v = v / 10000000.0
    return round(float(v), 5) if abs(v) <= limit else None


def refresh(out=OUT, local=None):
    def load(key, url):
        if local:
            with open(os.path.join(local, "snap-" + key + ".json"), encoding="utf-8") as f:
                return json.load(f)
        return get(url)

    now = int(time.time())
    jobs = {}

    def mesh():
        raw = load("meshraw", "https://meshmap.net/nodes.json")
        points, nodes = [], []
        for key, n in raw.items():
            if not isinstance(n, dict):
                continue
            lat, lon = degrees(n.get("latitude"), 90), degrees(n.get("longitude"), 180)
            if lat is None or lon is None or (lat == 0 and lon == 0):
                continue
            short = str(n.get("shortName") or "")
            name = str(n.get("longName") or "") or short or str(key)
            points.append({"id": str(key), "name": name, "short": short,
                           "hw": str(n.get("hwModel") or ""), "role": str(n.get("role") or ""),
                           "lat": lat, "lon": lon})
            if abs(lat) > 85 or abs(lon) > 180:
                continue
            try:
                nid = "!" + format(int(key), "08x")[-8:]
            except ValueError:
                continue
            seen = n.get("seenBy") or {}
            times = [v for v in seen.values() if isinstance(v, (int, float))] if isinstance(seen, dict) else []
            last = max(times) if times else (n.get("lastDeviceMetrics") or 0)
            item = {"id": nid, "lat": lat, "lon": lon, "longName": name[:40], "shortName": short[:8],
                    "hw": str(n.get("hwModel") or "")[:32], "role": str(n.get("role") or "")[:24],
                    "lastHeard": int(last) if isinstance(last, (int, float)) else 0}
            for src, dst in (("altitude", "alt"), ("batteryLevel", "battery"), ("voltage", "voltage"),
                             ("chUtil", "chUtil"), ("airUtilTx", "airUtilTx")):
                if isinstance(n.get(src), (int, float)):
                    item[dst] = n[src]
            nodes.append(item)
        if not points:
            raise ValueError("empty mesh data")
        nodes.sort(key=lambda x: x["lastHeard"], reverse=True)
        nodes = nodes[:3000]
        stamp = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now))
        save("mesh.json.gz", {"source": "meshmap.net", "updated": stamp, "stale": True,
                              "count": len(points), "points": points}, out)
        save("mqtt.json.gz", {"ok": True, "source": "meshmap.net (Public Meshtastic MQTT)",
                              "fetchedAt": now, "cached": True, "stale": True,
                              "totalAvailable": len(nodes), "nodes": nodes}, out)

    def repeaters():
        raw = load("repeaters", "https://hearham.com/api/repeaters/v1")
        fields = ["id", "callsign", "latitude", "longitude", "city", "group", "mode",
                  "encode", "decode", "frequency", "offset", "description", "operational"]
        rows = []
        for r in raw:
            try:
                f = int(r.get("frequency") or 0)
            except (TypeError, ValueError):
                continue
            if 28000000 <= f <= 1300000000:
                rows.append({k: r[k] for k in fields if k in r and r[k] not in (None, "")})
        if not rows:
            raise ValueError("empty repeater data")
        save("repeaters.json.gz", rows, out)

    def hf():
        d = load("hf", "https://globalstatus.app/api/rf-feeds.php?action=hf_spots")
        if not d.get("spots"):
            raise ValueError("empty HF data")
        d["stale"] = True
        save("hf.json.gz", d, out)

    def faa():
        from urllib.parse import urlencode
        features, offset = [], 0
        base = "https://services6.arcgis.com/ssFJjBXIUyZDrSYZ/arcgis/rest/services/NAVAIDSystem/FeatureServer/0/query?"
        for _ in range(10):
            q = urlencode({"where": "1=1", "outFields": "IDENT,NAME_TXT,CLASS_TXT,CITY,STATE,STATUS",
                           "returnGeometry": "true", "outSR": "4326", "f": "geojson",
                           "resultOffset": offset, "resultRecordCount": 2000})
            d = get(base + q)
            if "error" in d:
                raise ValueError(str(d["error"]))
            fs = d.get("features") or []
            for f in fs:
                g = f.get("geometry") or {}
                if g.get("type") == "Point":
                    features.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(c, 5) for c in g["coordinates"][:2]]},
                                     "properties": f.get("properties") or {}})
            if not fs or not (d.get("exceededTransferLimit") or (d.get("properties") or {}).get("exceededTransferLimit")):
                break
            offset += len(fs)
        if not features:
            raise ValueError("empty navigation data")
        os.makedirs(out, exist_ok=True)
        with open(os.path.join(out, "faa-navaids.json"), "w", encoding="utf-8") as f:
            json.dump({"type": "FeatureCollection", "features": features}, f, separators=(",", ":"))
        print("faa-navaids.json", len(features))

    failed = 0
    for name, fn in (("mesh", mesh), ("repeaters", repeaters), ("hf", hf), ("faa", faa)):
        try:
            fn()
        except Exception as e:
            failed += 1
            print("Could not refresh", name, ":", e, file=sys.stderr)
    with gzip.open(os.path.join(out, "mesh.json.gz"), "rb") as f:
        mesh_json = f.read()
    with open(os.path.join(out, "mesh.json"), "wb") as f:
        f.write(mesh_json)
    return failed


if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else OUT
    local = sys.argv[2] if len(sys.argv) > 2 else None
    refresh(target, local)
