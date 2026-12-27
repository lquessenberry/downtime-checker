"""ALPR camera layer: shared helpers (stdlib only, runs inside the 512 MB Fly machine).

Data: OpenStreetMap nodes/ways tagged man_made=surveillance + surveillance:type=ALPR,
fetched with the same tag logic as DeFlock (github.com/FoggedLens/deflock-data,
MIT; data/cameras/lib.mjs and tiled-fetch.mjs). OSM data is ODbL, (c) OpenStreetMap
contributors. We keep only the camera's fixed public position and its equipment tags.
OSM editor names, user ids and changesets are never read into the output.
"""
import collections
import json
import math
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

# DeFlock runs its own Overpass for this exact query; the public ones are fallbacks.
OVERPASS_ENDPOINTS = [
    "https://overpass.deflock.org/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
]
USER_AGENT = "GlobalStatus-ALPR/1.0 (+https://globalstatus.app; contact lquessenberry@gmail.com) at most one national refresh a day"
TIMEOUT_S = 55            # DeFlock's proxy answers 504 at about 60 s
SPLIT_THRESHOLD = 5000    # split a tile that holds more cameras than this
MIN_TILE_SPAN = 0.05      # degrees
PAUSE_S = 1.0             # polite gap between Overpass requests (one at a time)
RAW_MIN_TOTAL = 50000     # refuse to publish less: a short answer is a failed answer
TILE_TOLERANCE = 0.10

CARDINALS = {
    "N": 0, "NNE": 22.5, "NE": 45, "ENE": 67.5, "E": 90, "ESE": 112.5, "SE": 135, "SSE": 157.5,
    "S": 180, "SSW": 202.5, "SW": 225, "WSW": 247.5, "W": 270, "WNW": 292.5, "NW": 315, "NNW": 337.5,
}
SPELLED = {"NORTH": 0, "NORTHEAST": 45, "EAST": 90, "SOUTHEAST": 135, "SOUTH": 180, "SOUTHWEST": 225, "WEST": 270, "NORTHWEST": 315}
BOUND = {"NB": 0, "EB": 90, "SB": 180, "WB": 270}


# ------------------------------------------------------------------ direction (port of DeFlock lib.mjs)
def _norm(deg):
    return ((deg % 360) + 360) % 360


def _simple(token):
    up = token.strip().upper()
    if not up:
        return None
    for table in (CARDINALS, SPELLED, BOUND):
        if up in table:
            return table[up]
    try:
        v = float(up)
    except ValueError:
        return None
    return None if math.isnan(v) or math.isinf(v) else v


def _range_mid(a, b):
    raw = b - a
    arc = ((raw % 360) + 360) % 360
    if arc == 0 and raw != 0:
        return _norm(a + 180)
    if arc == 0:
        return _norm(a)
    return _norm(a + arc / 2)


def _single(token):
    t = token.strip()
    if not t:
        return None
    s = _simple(t)
    if s is not None:
        return _norm(s)
    i = t.find("-", 1)
    if i > 0:
        l, r = _simple(t[:i]), _simple(t[i + 1:])
        if l is not None and r is not None:
            return _range_mid(l, r)
    return None


def parse_directions(value):
    """Every bearing in a direction tag (semicolon or comma separated), as degrees 0-360."""
    if not value:
        return []
    out = []
    for tok in re.split(r"[;,]", value):
        tok = tok.strip()
        if not tok:
            continue
        d = _single(tok)
        if d is not None:
            out.append(d)
    return out


# ------------------------------------------------------------------ Overpass
def tile_selector(t):
    b = "%s,%s,%s,%s" % (t["s"], t["w"], t["n"], t["e"])
    return ('node["man_made"="surveillance"]["surveillance:type"="ALPR"](%s);'
            'way["man_made"="surveillance"]["surveillance:type"="ALPR"](%s);' % (b, b))


def seed_tiles():
    """Continental US plus AK, HI and PR/USVI (same grid as DeFlock)."""
    tiles = []
    s = 24.0
    while s < 50:
        w = -125.0
        while w < -66:
            tiles.append({"s": s, "w": w, "n": min(s + 6.5, 50), "e": min(w + 9.84, -66)})
            w += 9.84
        s += 6.5
    tiles.append({"s": 51, "w": -180, "n": 72, "e": -129})
    tiles.append({"s": 18, "w": -161, "n": 23, "e": -154})
    tiles.append({"s": 17.5, "w": -67.5, "n": 18.7, "e": -64.5})
    return tiles


class Overpass:
    def __init__(self, endpoints=None, opener=None, sleep=time.sleep):
        self.endpoints = list(endpoints or OVERPASS_ENDPOINTS)
        self.opener = opener or self._open
        self.sleep = sleep
        self.requests = 0
        self.base_time = ""
        self.last = 0.0

    def _open(self, url, body):
        req = urllib.request.Request(url, data=body, headers={
            "User-Agent": USER_AGENT, "Accept": "application/json",
            "Content-Type": "application/x-www-form-urlencoded"})
        with urllib.request.urlopen(req, timeout=TIMEOUT_S) as r:
            return r.read().decode("utf-8", "replace")

    def query(self, q, allow_empty=True, retries=2):
        body = urllib.parse.urlencode({"data": q}).encode()
        errors = []
        for attempt in range(retries + 1):
            for ep in self.endpoints:
                gap = PAUSE_S - (time.time() - self.last)
                if gap > 0:
                    self.sleep(gap)
                self.last = time.time()
                self.requests += 1
                try:
                    text = self.opener(ep, body)
                    data = json.loads(text)
                    if data.get("remark") and "error" in str(data["remark"]).lower():
                        raise RuntimeError("overpass remark: " + str(data["remark"])[:120])
                    if not allow_empty and not data.get("elements"):
                        raise RuntimeError("empty answer")
                    ts = (data.get("osm3s") or {}).get("timestamp_osm_base")
                    if ts and ts > self.base_time:
                        self.base_time = ts
                    return data
                except Exception as e:  # noqa: BLE001 - try the next endpoint
                    errors.append("%s: %s" % (ep.split("/")[2], str(e)[:100]))
            self.sleep(2 * (attempt + 1))
        raise RuntimeError("all Overpass endpoints failed: " + "; ".join(errors[-3:]))

    def count(self, t):
        d = self.query("[out:json][timeout:50];(%s);out count;" % tile_selector(t))
        for el in d.get("elements", []):
            if el.get("type") == "count":
                return int((el.get("tags") or {}).get("total") or 0)
        return 0

    def plan(self, seed):
        leaves, queue = [], list(seed)
        while queue:
            t = queue.pop(0)
            n = self.count(t)
            if n == 0:
                continue
            span = min(t["n"] - t["s"], t["e"] - t["w"])
            if n <= SPLIT_THRESHOLD or span <= MIN_TILE_SPAN:
                t = dict(t)
                t["probed"] = n
                leaves.append(t)
                continue
            my, mx = (t["s"] + t["n"]) / 2, (t["w"] + t["e"]) / 2
            queue += [
                {"s": t["s"], "w": t["w"], "n": my, "e": mx}, {"s": t["s"], "w": mx, "n": my, "e": t["e"]},
                {"s": my, "w": t["w"], "n": t["n"], "e": mx}, {"s": my, "w": mx, "n": t["n"], "e": t["e"]},
            ]
        return leaves

    def fetch_country(self, iso):
        """Every ALPR element of a neighbouring country, so its cameras can be taken out of the US tiles."""
        q = ('[out:json][timeout:90];area["ISO3166-1"="%s"]["admin_level"="2"]->.a;'
             '(node["man_made"="surveillance"]["surveillance:type"="ALPR"](area.a);'
             'way["man_made"="surveillance"]["surveillance:type"="ALPR"](area.a););out meta;>;out skel qt;' % iso)
        return self.query(q).get("elements", [])

    def fetch_tile(self, t):
        d = self.query("[out:json][timeout:60];(%s);out meta;>;out skel qt;" % tile_selector(t))
        return d.get("elements", [])


# ------------------------------------------------------------------ elements -> camera records
Cam = collections.namedtuple("Cam", "t id lat lon dirs brand op zone mount edited ver")


def _clip(v, n):
    v = re.sub(r"\s+", " ", str(v)).strip()
    return sys.intern(v[:n])  # the same maker and operator names repeat tens of thousands of times


def element_to_camera(el, nodes):
    """One Cam or None. Only fixed position + equipment tags; never an editor name.
    A plain tuple keeps all ~120,000 cameras under about 40 MB on the 512 MB machine."""
    tags = el.get("tags") or {}
    if tags.get("man_made") != "surveillance" or tags.get("surveillance:type") != "ALPR":
        return None
    lat, lon = el.get("lat"), el.get("lon")
    if el.get("type") == "way" and el.get("nodes"):
        pts = [nodes[i] for i in el["nodes"] if i in nodes]
        if pts:
            lat = sum(p[0] for p in pts) / len(pts)
            lon = sum(p[1] for p in pts) / len(pts)
    if lat is None or lon is None:
        return None
    dtag = tags.get("direction") or tags.get("camera:direction")
    dirs = tuple(round(x, 1) for x in parse_directions(dtag))
    ts = el.get("timestamp") or ""
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", ts)
    return Cam(1 if el.get("type") == "way" else 0, el["id"], round(lat, 5), round(lon, 5), dirs,
               _clip(tags.get("brand") or tags.get("manufacturer") or "", 60), _clip(tags.get("operator") or "", 80),
               _clip(tags.get("surveillance:zone") or "", 24), _clip(tags.get("camera:mount") or "", 24),
               int(m.group(1) + m.group(2) + m.group(3)) if m else 0, int(el.get("version") or 0))


def elements_to_cameras(elements):
    nodes = {e["id"]: (e["lat"], e["lon"]) for e in elements if e.get("type") == "node" and "lat" in e and "lon" in e}
    out = {}
    for el in elements:
        c = element_to_camera(el, nodes)
        if c:
            out[(c.t, c.id)] = c
    return out


# ------------------------------------------------------------------ states (point in polygon)
class States:
    """US state outlines from geo/us-states.json (Census cartographic boundary, public domain)."""

    def __init__(self, path):
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
        self.codes, self.polys = [], []
        for code in sorted(d["states"]):
            rings = d["states"][code]["rings"]
            boxes = []
            for r in rings:
                xs = [p[0] for p in r]
                ys = [p[1] for p in r]
                boxes.append((min(xs), min(ys), max(xs), max(ys)))
            self.codes.append(code)
            self.polys.append((rings, boxes))
        self.names = {c: d["states"][c].get("name", c) for c in self.codes}

    @staticmethod
    def _in_ring(x, y, ring):
        inside = False
        j = len(ring) - 1
        for i in range(len(ring)):
            xi, yi = ring[i]
            xj, yj = ring[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-12) + xi:
                inside = not inside
            j = i
        return inside

    def find(self, lat, lon, slack=0.35):
        """State code, or '' when the point is not in the US (Canada and Mexico bleed in at borders)."""
        for code, (rings, boxes) in zip(self.codes, self.polys):
            for r, b in zip(rings, boxes):
                if b[0] <= lon <= b[2] and b[1] <= lat <= b[3] and self._in_ring(lon, lat, r):
                    return code
        # The 20 m outlines are coarse at the coast: take the nearest state within about 30 km.
        best, bd = "", slack * slack
        for code, (rings, boxes) in zip(self.codes, self.polys):
            for r, b in zip(rings, boxes):
                if lon < b[0] - slack or lon > b[2] + slack or lat < b[1] - slack or lat > b[3] + slack:
                    continue
                for x, y in r:
                    d = (x - lon) ** 2 + (y - lat) ** 2
                    if d < bd:
                        best, bd = code, d
        return best
