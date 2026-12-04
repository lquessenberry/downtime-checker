#!/usr/bin/env python3
"""Box-side embedder: makes vectors for rag chunks that have none yet.

Reads the public export (a directory of hashed files, or a base URL), finds
chunks in `rag` whose hash is missing from `rag-vectors`, embeds header+text
with bge-small-en-v1.5 (int8 ONNX, MIT), and writes a delta file for
`drush gs:rag:import-vectors`. No API, no key, no spend. Keyed by chunk hash,
so only changed chunks are ever re-embedded.

  embed.py --export DIR_OR_URL --model model/ --out vectors.json [--threads 2]
"""
import argparse
import base64
import json
import os
import sys
import time
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gs_embed import Embedder, quantize  # noqa: E402

MODEL_ID = "bge-small-en-v1.5-int8"


def load(src, rel):
    if src.startswith("http"):
        with urllib.request.urlopen(src.rstrip("/") + "/" + rel, timeout=120) as r:
            return json.loads(r.read())
    return json.load(open(os.path.join(src, rel)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--export", required=True)
    ap.add_argument("--model", default="model")
    ap.add_argument("--out", default="vectors.json")
    ap.add_argument("--threads", type=int, default=2)
    ap.add_argument("--limit", type=int, default=0)
    a = ap.parse_args()
    cfg = load(a.export, "app-config.json")
    rag = load(a.export, cfg["files"]["rag"]["path"])
    have = set()
    if "rag-vectors" in cfg["files"]:
        have = set(load(a.export, cfg["files"]["rag-vectors"]["path"])["hashes"])
    todo = {}
    for it in rag["items"]:
        if it["hash"] not in have and it["hash"] not in todo:
            todo[it["hash"]] = it["header"] + "\n" + it["text"]
    hashes = list(todo)[: a.limit or None]
    print(f"{len(rag['items'])} chunks, {len(have)} vectors present, {len(hashes)} to embed", flush=True)
    if not hashes:
        json.dump({"model": MODEL_ID, "vectors": {}}, open(a.out, "w"))
        return
    t0 = time.time()
    emb = Embedder(a.model, threads=a.threads)
    q = quantize(emb.embed([todo[h] for h in hashes]))
    out = {h: base64.b64encode(q[i].tobytes()).decode() for i, h in enumerate(hashes)}
    json.dump({"model": MODEL_ID, "vectors": out}, open(a.out, "w"), separators=(",", ":"))
    print(f"embedded {len(hashes)} in {time.time() - t0:.1f}s -> {a.out} ({os.path.getsize(a.out) // 1024} KB)")


if __name__ == "__main__":
    main()
