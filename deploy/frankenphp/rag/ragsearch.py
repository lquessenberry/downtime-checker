"""Retrieval-only search over the CMS rag export (no generated answers).

Pure functions + a Corpus that loads the mirrored export. Used by server.py;
unit-tested without the model (dense scoring is optional).
"""
import base64
import json
import math
import os
import re
import time
from collections import defaultdict

STOP = set("a an and are as at be by for from has have how i in is it its of on or that the this to was what when where which who with does do show shows near around within me my us about tell".split())
TOKEN = re.compile(r"[a-z0-9]+")
KIND_WORDS = {
    "hospitals": ("hospital", "hospitals", "trauma", "er", "emergency room"),
    "fire": ("fire station", "fire stations", "fire department", "fire departments", "firehouse"),
    "police": ("police", "police station", "police stations", "police department"),
    "sheriff": ("sheriff", "sheriffs", "sheriff office", "sheriff offices"),
}
PLACE_RE = re.compile(r"\b(?:near|in|around|at|within(?: \d+ ?(?:km|mi|miles|kilometers))? of|close to)\s+([A-Za-z][A-Za-z .'\-]*?)(?:,\s*([A-Za-z .]+?))?\s*[?.!]*$", re.I)
STATES = {}  # filled from us-states.json: name.lower() -> code


def stem(t):
    return t[:-1] if len(t) > 3 and t.endswith("s") and not t.endswith("ss") else t


def jl(path):
    with open(path) as f:
        return json.load(f)


def toks(s):
    return [stem(t) for t in TOKEN.findall(s.lower()) if t not in STOP]


def haversine(lat1, lon1, lat2, lon2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 12742.0 * math.asin(math.sqrt(a))


def point_in_ring(lon, lat, ring):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-12) + xi:
            inside = not inside
        j = i
    return inside


class Gazetteer:
    """Cities (GeoNames), US states (Census). Places only; no addresses."""

    def __init__(self, pub):
        d = jl(os.path.join(pub, "geo/world-cities.json"))
        self.cities = defaultdict(list)
        for lat, lon, name, cc, adm in d["rows"]:
            self.cities[name.lower()].append((lat, lon, name, cc, adm))
        s = jl(os.path.join(pub, "geo/us-states.json"))["states"]
        self.states = {v["name"].lower(): (k, v) for k, v in s.items()}
        self.codes = {k.lower(): k for k in s}
        self.bbox = {}
        for k, v in s.items():
            pts = [p for r in v["rings"] for p in r]
            self.bbox[k] = (min(p[1] for p in pts), min(p[0] for p in pts), max(p[1] for p in pts), max(p[0] for p in pts))
        self.s = s

    def resolve(self, name, region=None):
        """-> dict(kind, name, lat, lon, [state]) or None."""
        n = name.strip().lower()
        if n in self.states and not region:
            code, v = self.states[n]
            return {"kind": "state", "name": v["name"], "code": code, "lat": v["c"][1], "lon": v["c"][0]}
        c = self.cities.get(n)
        if c:
            if region:
                r = region.strip().lower()
                m = [x for x in c if x[4].lower() == r or x[3].lower() == r or (x[4] and self.states.get(r, ("",))[0] == x[4])]
                c = m or c
            pick = c[0]
            return {"kind": "city", "name": pick[2], "lat": pick[0], "lon": pick[1], "cc": pick[3], "admin": pick[4], "ambiguous": len(c) > 1}
        return None

    def in_state(self, code, lat, lon):
        b = self.bbox[code]
        if not (b[0] <= lat <= b[2] and b[1] <= lon <= b[3]):
            return False
        return any(point_in_ring(lon, lat, r) for r in self.s[code]["rings"])


def parse_query(q, gaz):
    """Splits a question into (topic text, place, kind, radius_km)."""
    ql = q.strip()
    place = None
    topic = ql
    radius = None
    m = re.search(r"within (\d+)\s*(km|kilometers|mi|miles)", ql, re.I)
    if m:
        radius = float(m.group(1)) * (1.609 if m.group(2).lower().startswith("mi") else 1.0)
    pm = PLACE_RE.search(ql)
    if pm and gaz:
        cand = pm.group(1).strip(" .")
        reg = pm.group(2)
        place = gaz.resolve(cand, reg)
        if not place and " " in cand:
            # "nuclear test sites in Nevada" -> try the last 1-3 words
            words = cand.split()
            for k in (3, 2, 1):
                place = gaz.resolve(" ".join(words[-k:]), reg)
                if place:
                    break
        if place:
            topic = ql[: pm.start()].strip() or ql
    low = ql.lower()
    kind = None
    for k, ws in KIND_WORDS.items():
        if any(re.search(r"\b" + re.escape(w) + r"\b", low) for w in ws):
            kind = k
            break
    return topic, place, kind, radius


class Corpus:
    def __init__(self, pub):
        self.pub = pub
        self.root = os.path.join(pub, "data/cms/v1")
        self.stamp = None
        self.items = []
        self.layers = {}
        self.vec = None
        self.vec_index = {}
        self.df = {}
        self.post = {}
        self.dl = []
        self.avgdl = 1.0
        self.gaz = Gazetteer(pub)
        self.tier_rank = {"free": 0}
        self.loaded_at = 0
        self._live = {}

    def refresh(self, force=False):
        p = os.path.join(self.root, "app-config.json")
        try:
            st = os.stat(p)
        except OSError:
            return False
        if not force and self.stamp == (st.st_mtime, st.st_size):
            return True
        cfg = jl(p)
        f = cfg.get("files", {})
        if "rag" not in f:
            return False
        rag = jl(os.path.join(self.root, f["rag"]["path"]))
        self.items = rag["items"]
        self.layers = rag["layers"]
        self.rev = cfg.get("revision")
        self.tier_rank = {"free": 0}
        for v in self.layers.values():
            self.tier_rank[v["tier"]] = v["tier_rank"]
        for it in self.items:
            self.tier_rank.setdefault(it["min_tier"], it["tier_rank"])
        self.vec = None
        self.vec_index = {}
        if "rag-vectors" in f:
            try:
                import numpy as np
                v = jl(os.path.join(self.root, f["rag-vectors"]["path"]))
                if v.get("dims") == 384 and v["hashes"]:
                    raw = base64.b64decode(v["data"])
                    arr = np.frombuffer(raw, dtype=np.int8).reshape(len(v["hashes"]), 384)
                    self.vec = arr.astype(np.float32) / 127.0
                    self.vec_index = {h: i for i, h in enumerate(v["hashes"])}
            except Exception:
                self.vec = None
        self._index_text()
        self.stamp = (st.st_mtime, st.st_size)
        self.loaded_at = time.time()
        return True

    def unload(self):
        """Drop everything big; the next query reloads from the mirrored files."""
        self.items, self.layers, self.vec, self.vec_index = [], {}, None, {}
        self.post, self.df, self.dl, self.title_toks = {}, {}, [], []
        self.stamp = None
        self._live = {}

    def _index_text(self):
        """Inverted index term -> [(chunk, tf)]: smaller and faster than per-chunk dicts."""
        post = defaultdict(list)
        self.dl = []
        self.title_toks = []
        for i, it in enumerate(self.items):
            # Title and header words count twice: they name the thing.
            tt = toks(it["title"])
            ts = tt + toks(it["header"]) + toks(it["text"])
            c = defaultdict(int)
            for t in ts:
                c[t] += 1
            for t in tt:
                c[t] += 1
            for t, f in c.items():
                post[t].append((i, f))
            self.dl.append(len(ts))
            self.title_toks.append(frozenset(tt))
        self.post = dict(post)
        self.df = {t: len(v) for t, v in post.items()}
        self.avgdl = (sum(self.dl) / max(1, len(self.dl))) or 1.0

    def bm25(self, qtoks):
        n = len(self.items)
        scores = defaultdict(float)
        for t in set(qtoks):
            d = self.df.get(t)
            if not d:
                continue
            idf = math.log(1 + (n - d + 0.5) / (d + 0.5))
            for i, f in self.post[t]:
                scores[i] += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * self.dl[i] / self.avgdl))
        return scores

    def dense(self, qvec):
        if self.vec is None or qvec is None:
            return {}
        sims = self.vec @ qvec
        out = {}
        for i, it in enumerate(self.items):
            j = self.vec_index.get(it["hash"])
            if j is not None:
                out[i] = float(sims[j])
        return out

    def search(self, q, qvec=None, lat=None, lon=None, radius_km=None, tier="free", limit=10, types=None):
        t0 = time.time()
        topic, place, kind, rad = parse_query(q, self.gaz)
        radius = radius_km or rad
        region = None
        if lat is not None and lon is not None:
            place = {"kind": "point", "name": "your location", "lat": lat, "lon": lon}
        if place:
            if place["kind"] == "state":
                region = place["code"]
            elif radius is None:
                radius = 80.0
        maxrank = self.tier_rank.get(tier, 0)
        qt = toks(topic if place else q)
        qs = frozenset(qt)
        low = q.lower()
        bm = self.bm25(qt)
        de = self.dense(qvec)
        ranks = defaultdict(float)
        for name, sc in (("bm", bm), ("de", de)):
            for r, (i, _) in enumerate(sorted(sc.items(), key=lambda x: -x[1])[:200]):
                ranks[i] += 1.0 / (60 + r + 1)
        # Titles that contain every query word beat loose matches.
        res = []
        for i, s in ranks.items():
            it = self.items[i]
            if it["tier_rank"] > maxrank:
                continue
            if types and it["type"] not in types:
                continue
            dist = None
            if place and it.get("lat") is not None:
                if region:
                    if not self.gaz.in_state(region, it["lat"], it["lon"]):
                        continue
                else:
                    dist = haversine(place["lat"], place["lon"], it["lat"], it["lon"])
                    if dist > radius:
                        continue
            elif place and region and it["type"] in ("pin", "sim_place", "stream"):
                continue
            elif place and not region and it["type"] in ("pin", "sim_place", "stream") and it.get("lat") is None:
                continue
            boost = 0.0
            tt = self.title_toks[i]
            if qt and tt:
                ov = len(tt & qs) / len(tt)
                boost += 0.01 * ov + (0.004 if ov == 1.0 else 0.0)
                if it["type"] == "layer" and ov >= 0.5 and "layer" in low:
                    boost += 0.01
            if dist is not None:
                boost += 0.004 * (1 - dist / radius)
            if place and it.get("lat") is not None:
                boost += 0.003
            res.append((s + boost, i, dist))
        res.sort(key=lambda x: -x[0])
        # One card per entity (several chunks): keep the best.
        seen = set()
        cards = []
        for s, i, dist in res:
            it = self.items[i]
            base = it["id"].split("#")[0]
            if base in seen:
                continue
            seen.add(base)
            cards.append(self.card(it, s, dist))
            if len(cards) >= limit:
                break
        out = {"query": q, "mode": "hybrid" if (self.vec is not None and qvec is not None) else "keyword",
               "parsed": {"topic": topic, "place": place and {k: place[k] for k in ("kind", "name", "lat", "lon") if k in place}, "kind": kind, "radius_km": radius, "tier": tier},
               "results": cards, "index": {"revision": getattr(self, "rev", None), "chunks": len(self.items)}}
        out["took_ms"] = round((time.time() - t0) * 1000, 1)
        return out, place, kind, radius

    def card(self, it, score, dist):
        layer = it.get("layer")
        lc = self.layers.get(layer) if layer else None
        text = it["text"].strip().replace("\n", " ")
        c = {"id": it["id"], "type": it["type"], "title": it["title"], "snippet": text[:260] + ("…" if len(text) > 260 else ""),
             "score": round(score, 5), "tier": it["min_tier"]}
        if it.get("lat") is not None:
            c["lat"], c["lon"] = it["lat"], it["lon"]
        if dist is not None:
            c["distance_km"] = round(dist, 1)
        if it.get("place"):
            c["place"] = it["place"]
        if it.get("url"):
            c["url"] = it["url"]
        if it.get("link_only"):
            c["link_only"] = True
        if lc:
            c["source_layer"] = {"key": layer, "name": lc["name"], "group": lc.get("group"), "credit": lc.get("credit") or None,
                                 "credit_url": lc.get("credit_url"), "licence": lc.get("licence") or None}
            if lc.get("live_path"):
                c["live_available"] = True
        return c

    # ---- tools ---------------------------------------------------------------

    def live(self, layer_key):
        """As-of summary of an existing poller snapshot (never fetches anything)."""
        lc = self.layers.get(layer_key)
        path = lc and lc.get("live_path")
        if not path or ".." in path or not re.match(r"^data/[a-z0-9._-]+\.json$", path):
            return None
        full = os.path.join(self.pub, path)
        try:
            st = os.stat(full)
        except OSError:
            return None
        if st.st_size > 25 * 1024 * 1024:
            return None
        key = (path, st.st_mtime)
        if key not in self._live:
            d = jl(full)
            rows = None
            if isinstance(d, list):
                rows = d
            elif isinstance(d, dict):
                for k in ("features", "items", "outages", "points", "events", "rows", "alerts", "aircraft"):
                    if isinstance(d.get(k), list):
                        rows = d[k]
                        break
            sc = {k: v for k, v in (d.items() if isinstance(d, dict) else []) if isinstance(v, (int, float, bool)) and k not in ("fetchedAt", "ts")}
            ts = d.get("fetchedAt") or d.get("ts") if isinstance(d, dict) else None
            self._live = {key: {"count": len(rows) if rows is not None else None, "sample": [], "ts": ts if isinstance(ts, (int, float)) and ts > 1e9 else None,
                                "summary": dict(list(sc.items())[:8]), "credit": (d.get("credit") if isinstance(d, dict) and isinstance(d.get("credit"), str) else None)}}
            if rows:
                for r in rows[:3]:
                    if isinstance(r, dict):
                        p = r.get("properties", r)
                        self._live[key]["sample"].append({k: v for k, v in list(p.items())[:6] if isinstance(v, (str, int, float))})
        s = self._live[key]
        t = s["ts"] or st.st_mtime
        return {"layer": layer_key, "name": lc["name"], "path": "/" + path, "as_of": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(t)),
                "age_s": int(time.time() - t), "count": s["count"], "summary": s["summary"], "credit": s["credit"], "sample": s["sample"],
                "note": "Snapshot written by the app's own poller; nothing is fetched at query time."}

    def infra_near(self, kind, lat, lon, radius_km=40.0, limit=8):
        """Nearest hospitals / fire / police / sheriff from the static 2-degree tiles."""
        if kind not in KIND_WORDS:
            return []
        r0 = math.floor((lat + 90) / 2)
        c0 = math.floor((lon + 180) / 2)
        rows = []
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                p = os.path.join(self.pub, "infra", kind, f"{r0 + dr}_{c0 + dc}.json")
                try:
                    d = jl(p)
                except (OSError, ValueError):
                    continue
                for r in d.get("rows", []):
                    dist = haversine(lat, lon, r[0], r[1])
                    if dist <= radius_km:
                        rows.append((dist, r))
        rows.sort(key=lambda x: x[0])
        lc = self.layers.get(kind)
        out = []
        for dist, r in rows[:limit]:
            out.append({"id": f"infra:{kind}:{r[0]:.4f},{r[1]:.4f}", "type": "infra", "title": r[3], "snippet": f"{r[3]}, {r[4]}" + (f" {r[6]}" if len(r) > 6 and r[6] else ""),
                        "lat": r[0], "lon": r[1], "distance_km": round(dist, 1), "tier": "free", "score": 1.0,
                        "source_layer": {"key": kind, "name": lc["name"] if lc else kind, "group": lc.get("group") if lc else None,
                                         "credit": (lc or {}).get("credit") or None, "credit_url": (lc or {}).get("credit_url"), "licence": (lc or {}).get("licence") or None}})
        return out
