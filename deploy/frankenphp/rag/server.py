#!/usr/bin/env python3
"""Retrieval-only search sidecar: GET /api/rag/search?q=... on 127.0.0.1:8791.

Caddy proxies /api/rag/* here. Embeds the query with bge-small-en-v1.5 (int8
ONNX, MIT) and ranks the CMS rag export (dense + BM25 + geo + tier filters).
The model loads on first use and is dropped after IDLE_S without queries. If
free memory is low it answers keyword-only instead of loading. No answers are
generated; every card carries its source layer and credit. No keys, no
outbound calls, and no request data is stored (the rate limiter keeps a salted
hash of the client IP in memory only).
"""
import ctypes
import gc
import hashlib
import json
import os
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ragsearch import Corpus  # noqa: E402

PUB = os.environ.get("GS_PUBLIC", "/app/public")
MODEL_DIR = os.environ.get("GS_RAG_MODEL", "/app/share/rag-model")
PORT = int(os.environ.get("GS_RAG_PORT", "8791"))
IDLE_S = int(os.environ.get("GS_RAG_IDLE_S", "600"))
MIN_AVAIL_MB = int(os.environ.get("GS_RAG_MIN_AVAIL_MB", "110"))
RATE_PER_MIN = int(os.environ.get("GS_RAG_RATE", "30"))

corpus = Corpus(PUB)
_emb = None
_emb_lock = threading.Lock()
_last_q = 0.0
_cache = {}
_rate = {}
_stats = {"queries": 0, "keyword_fallbacks": 0, "model_loads": 0}


def meminfo_mb(key):
    try:
        for line in open("/proc/meminfo"):
            if line.startswith(key + ":"):
                return int(line.split()[1]) // 1024
    except OSError:
        pass
    return 10 ** 6


def rss_mb():
    try:
        for line in open("/proc/self/status"):
            if line.startswith("VmRSS:"):
                return int(line.split()[1]) // 1024
    except OSError:
        pass
    return 0


def get_embedder():
    """Lazy model load; returns None (keyword mode) if memory is short."""
    global _emb
    with _emb_lock:
        if _emb is not None:
            return _emb
        if corpus.vec is None or meminfo_mb("MemAvailable") < MIN_AVAIL_MB:
            _stats["keyword_fallbacks"] += 1
            return None
        from gs_embed import Embedder
        _emb = Embedder(MODEL_DIR, threads=1)
        _stats["model_loads"] += 1
        return _emb


def idle_watch():
    global _emb
    while True:
        time.sleep(30)
        if (_emb is not None or corpus.items) and time.time() - _last_q > IDLE_S:
            with _emb_lock:
                _emb = None
                corpus.unload()
                _cache.clear()
            gc.collect()
            try:
                ctypes.CDLL("libc.musl-x86_64.so.1").malloc_trim(0)
            except OSError:
                pass


def client_key(h):
    ip = h.headers.get("Fly-Client-IP") or h.client_address[0]
    day = time.strftime("%Y-%m-%d", time.gmtime())
    return hashlib.sha256((day + ":" + ip).encode()).hexdigest()[:16]


def allowed(key):
    now = int(time.time() // 60)
    for k in [k for k, (m, _) in _rate.items() if m != now]:
        del _rate[k]
    m, n = _rate.get(key, (now, 0))
    _rate[key] = (now, n + 1)
    return n + 1 <= RATE_PER_MIN


def answer(params):
    global _last_q
    q = (params.get("q", [""])[0] or "").strip()[:300]
    if len(q) < 2:
        return 400, {"error": "q is required (2-300 characters)"}
    f = lambda k: float(params[k][0]) if k in params and params[k][0] != "" else None  # noqa: E731
    try:
        lat, lon, rad = f("lat"), f("lon"), f("radius_km")
    except ValueError:
        return 400, {"error": "lat, lon and radius_km must be numbers"}
    if (lat is None) != (lon is None) or (lat is not None and not (-90 <= lat <= 90 and -180 <= lon <= 180)):
        return 400, {"error": "lat and lon go together and must be valid"}
    tier = (params.get("tier", ["free"])[0] or "free")[:24]
    limit = max(1, min(25, int(params.get("limit", ["10"])[0] or 10)))
    ck = (q.lower(), lat, lon, rad, tier, limit, corpus.stamp)
    hit = _cache.get(ck)
    if hit and time.time() - hit[0] < 60:
        return 200, dict(hit[1], cached=True)
    if not corpus.refresh():
        return 503, {"error": "Search index is not available yet (CMS export not mirrored)."}
    _last_q = time.time()
    t0 = time.time()
    qvec = None
    emb = get_embedder() if corpus.vec is not None else None
    t_load = time.time()
    if emb is not None:
        qvec = emb.embed_query(q)
    t_emb = time.time()
    out, place, kind, radius = corpus.search(q, qvec, lat, lon, rad, tier, limit)
    tools = []
    if place and kind and place["kind"] in ("city", "point"):
        near = corpus.infra_near(kind, place["lat"], place["lon"], min(radius or 40.0, 60.0))
        if near:
            out["results"] = (near[:6] + [r for r in out["results"] if r["type"] != "infra"])[:limit]
            tools.append({"tool": "infra_near", "kind": kind, "found": len(near), "note": "Static facility tiles shipped with the app (not live)."})
    # Live as-of summary for the top layer card, when the poller already has a snapshot.
    for r in out["results"][:3]:
        if r["type"] == "layer" and r.get("live_available"):
            lv = corpus.live(r["source_layer"]["key"])
            if lv:
                tools.append({"tool": "layer_live", **lv})
                break
    out["tools"] = tools
    out["timing_ms"] = {"embed": round((t_emb - t_load) * 1000, 1), "total": round((time.time() - t0) * 1000, 1), "embedder_ready_ms": round((t_load - t0) * 1000, 1)}
    out["retrieval_only"] = True
    if len(_cache) > 200:
        _cache.clear()
    _cache[ck] = (time.time(), out)
    _stats["queries"] += 1
    return 200, out


class H(BaseHTTPRequestHandler):
    server_version = "gs-rag"

    def log_message(self, *a):
        pass

    def send(self, code, body, extra=None):
        b = json.dumps(body, separators=(",", ":")).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "public, max-age=60" if code == 200 else "no-store")
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/api/rag/health":
            return self.send(200, {"ok": True, "loaded": bool(corpus.items), "rss_mb": rss_mb(), "model_loaded": _emb is not None, "chunks": len(corpus.items),
                                   "vectors": 0 if corpus.vec is None else int(corpus.vec.shape[0]), "revision": getattr(corpus, "rev", None),
                                   "mem_available_mb": meminfo_mb("MemAvailable"), **_stats})
        if u.path == "/api/rag/search":
            if not allowed(client_key(self)):
                return self.send(429, {"error": "Too many searches. Try again in a minute."})
            try:
                code, body = answer(parse_qs(u.query))
            except Exception as e:  # never leak internals
                sys.stderr.write("rag error: %r\n" % (e,))
                code, body = 500, {"error": "Search failed."}
            return self.send(code, body)
        self.send(404, {"error": "Not found"})


if __name__ == "__main__":
    threading.Thread(target=idle_watch, daemon=True).start()
    # Nothing is loaded until the first query (idle cost is the bare interpreter).
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
