#!/usr/bin/env python3
"""Runs the ALPR refreshes that are due, one at a time, outside the poll loop.
    alpr_run.py DATA_DIR [--force] [--force-atlas]

  cameras  OpenStreetMap, at most once a day (a failed try waits 6 hours)
  agencies EFF Atlas of Surveillance, at most once a week (a failed try waits 12 hours)

State lives in DATA_DIR/alpr-status.json. A lock file keeps two runs apart. Each part runs in
its own child process with a memory cap, so a bad day cannot take the poller down with it.
"""
import fcntl
import json
import os
import resource
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
DAY = 86400
CAMERAS_EVERY, CAMERAS_RETRY = DAY, 6 * 3600
AGENCIES_EVERY, AGENCIES_RETRY = 7 * DAY, 12 * 3600
MEM_CAP = 300 * 1024 * 1024


def due(part, now, every, retry, force=False):
    if force or not part or not part.get("at"):
        return True
    gap = every if part.get("ok") else retry
    return now >= int(part["at"]) + gap


def _cap():
    try:
        resource.setrlimit(resource.RLIMIT_AS, (MEM_CAP, MEM_CAP))
    except (ValueError, OSError):
        pass


def run_child(args, timeout):
    p = subprocess.run([sys.executable] + args, capture_output=True, text=True, timeout=timeout, preexec_fn=_cap)
    last = [ln for ln in (p.stdout or "").strip().splitlines() if ln.strip()]
    try:
        res = json.loads(last[-1])
    except (IndexError, ValueError):
        res = {"ok": False, "error": ((p.stderr or "").strip().splitlines() or ["no summary"])[-1][:200]}
    return res


def main(argv):
    if len(argv) < 2:
        print(json.dumps({"ok": False, "error": "usage: alpr_run.py DATA_DIR"}))
        return 2
    data = argv[1]
    force = "--force" in argv
    force_atlas = "--force-atlas" in argv or force
    os.makedirs(data, exist_ok=True)
    lock = open(os.path.join(data, "alpr.lock"), "w")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        print(json.dumps({"ok": True, "busy": True}))
        return 0
    status_path = os.path.join(data, "alpr-status.json")
    try:
        status = json.load(open(status_path, encoding="utf-8"))
    except (OSError, ValueError):
        status = {}
    states = os.environ.get("GS_US_STATES") or "/app/public/geo/us-states.json"
    out = {"ok": True}
    now = int(time.time())
    if due(status.get("cameras"), now, CAMERAS_EVERY, CAMERAS_RETRY, force):
        res = run_child([os.path.join(HERE, "alpr_fetch.py"), os.path.join(data, "alpr-cameras.json"), states], 1500)
        status["cameras"] = {"at": int(time.time()), "ok": bool(res.get("ok")), "count": res.get("count"),
                             "asOf": res.get("asOf"), "error": res.get("error"), "requests": res.get("requests")}
        out["cameras"] = res
        out["ok"] = out["ok"] and bool(res.get("ok"))
    if due(status.get("agencies"), now, AGENCIES_EVERY, AGENCIES_RETRY, force_atlas):
        env = dict(os.environ, GS_US_STATES=states)
        os.environ.update(env)
        res = run_child([os.path.join(HERE, "alpr_atlas.py"), os.path.join(data, "alpr-agencies.json"), os.path.join(HERE, "gaz.json.gz")], 400)
        status["agencies"] = {"at": int(time.time()), "ok": bool(res.get("ok")), "count": res.get("count"), "error": res.get("error")}
        out["agencies"] = res
        out["ok"] = out["ok"] and bool(res.get("ok"))
    tmp = status_path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(status, f)
    os.replace(tmp, status_path)
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
