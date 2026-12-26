#!/usr/bin/env python3
"""Persist a Global Status brand landing page and its methodology page in a Fly
machine's config.files, so they survive machine restarts and relaunches.

CI/CD rule (Lee, Dec 25, 2026): whenever brand-home.html or methodology/index.html
is updated on any of the 9 Global Status Fly apps, update the Fly machine config's
embedded files (or the image/volume). Copying the files over SSH only writes to the
ephemeral root filesystem, and the next machine relaunch resets it from the image
plus the embedded machine files. See README.md next to this script.

What it does for one app:
  1. Reads the machine JSON (flyctl machine list --json) and saves a chmod 600 backup.
  2. Compares the embedded brand-home.html and methodology/index.html with the
     local landing files. If both already match, it does nothing.
  3. Unless --dry-run: takes /workspace/DEPLOY.lock, appends a rollback note to
     ROLLBACK.md, and runs
       flyctl machine update <id> -a <app> --file-local <guest>=<local> ... --yes
     --file-local replaces only the entries with the same guest path and keeps
     every other embedded file and config field.
  4. Checks that every other config field and embedded file is unchanged, that the
     machine is started with its checks passing, and that the live pages return
     HTTP 200 with an md5 matching the local files. It also reports the md5 of
     /index.html before and after (read-only; this script never writes index.html).

Usage:
  sync_landing_machine_files.py --app gsapp-sdrmesh [--dry-run]
  sync_landing_machine_files.py --all --dry-run        # audit all 9 apps, read-only
  sync_landing_machine_files.py --app gsapp-noglobe --source-dir /path/to/landings

Exit status: 0 ok / nothing to do, 1 error or verification failure,
2 dry-run found embedded files that are stale or missing.
"""
import argparse
import base64
import datetime
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request

APPS = {
    "gsapp-globalstatus": "globalstatus.app",
    "gsapp-noglobe": "noglobe.app",
    "gsapp-quietearth": "quietearth.app",
    "gsapp-sdrmesh": "sdr-mesh.app",
    "gsapp-sims": "globalsims.app",
    "gsapp-history": "globalhistory.app",
    "gsapp-bible": "globalbiblehistory.app",
    "gsapp-war": "globalwarhistory.app",
    "gsapp-bigfoot": "globalbigfootsightings.app",
}
DOMAIN_TO_APP = {d: a for a, d in APPS.items()}

GUEST_BRAND = "/usr/share/nginx/html/brand-home.html"
GUEST_METH = "/usr/share/nginx/html/methodology/index.html"

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_SOURCE = os.path.normpath(os.path.join(HERE, "..", "landings"))
DEFAULT_FLY = ["sudo", "-n", "-E", "env", "HOME=/home/box", "/home/box/.fly/bin/flyctl"]
LOCK = "/workspace/DEPLOY.lock"
ROLLBACK = "/workspace/franken-notes/ROLLBACK.md"
BACKUP_DIR = "/workspace/piece2-landing/deploy/machine-backups"


def md5_bytes(b):
    return hashlib.md5(b).hexdigest()


def md5_file(p):
    with open(p, "rb") as f:
        return md5_bytes(f.read())


def now_ct():
    return datetime.datetime.now().astimezone().isoformat(timespec="seconds")


def fly(fly_cmd, args, check=True):
    r = subprocess.run(fly_cmd + args, capture_output=True, text=True)
    if check and r.returncode != 0:
        raise RuntimeError("flyctl %s failed: %s" % (" ".join(args), (r.stderr or r.stdout).strip()[-800:]))
    return r


def list_machines(fly_cmd, app):
    r = fly(fly_cmd, ["machine", "list", "-a", app, "--json"])
    return json.loads(r.stdout)


def embedded(machine):
    out = {}
    for f in machine["config"].get("files") or []:
        if f.get("raw_value") is not None:
            out[f["guest_path"]] = md5_bytes(base64.b64decode(f["raw_value"]))
        else:
            out[f["guest_path"]] = "<secret:%s>" % f.get("secret_name")
    return out


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "gs-landing-persist-check", "Cache-Control": "no-cache"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.status, md5_bytes(resp.read())
    except urllib.error.HTTPError as e:
        return e.code, md5_bytes(e.read() or b"")
    except Exception as e:  # network error
        return "ERR:%s" % e.__class__.__name__, "-"


def local_files(source_dir, domain):
    bh = os.path.join(source_dir, domain, "brand-home.html")
    me = os.path.join(source_dir, domain, "methodology", "index.html")
    for p in (bh, me):
        if not os.path.isfile(p):
            raise RuntimeError("missing local file %s" % p)
    return bh, me


def inspect(fly_cmd, app, source_dir, machine_id=None):
    domain = APPS[app]
    machines = list_machines(fly_cmd, app)
    if machine_id:
        machines = [m for m in machines if m["id"] == machine_id]
    if not machines:
        raise RuntimeError("%s: no matching machine" % app)
    bh, me = local_files(source_dir, domain)
    want = {GUEST_BRAND: md5_file(bh), GUEST_METH: md5_file(me)}
    rows = []
    for m in machines:
        emb = embedded(m)
        status = {}
        for g, w in want.items():
            if g not in emb:
                status[g] = "missing"
            elif emb[g] == w:
                status[g] = "match"
            else:
                status[g] = "stale"
        rows.append({"machine": m, "embedded": emb, "status": status})
    return domain, bh, me, want, rows


def print_audit(app, domain, want, rows):
    live_b = fetch("https://%s/" % domain)
    live_m = fetch("https://%s/methodology/" % domain)
    for r in rows:
        m = r["machine"]
        print("%s (%s) machine %s version %s state %s" % (app, domain, m["id"], m.get("instance_id"), m.get("state")))
        for g, label in ((GUEST_BRAND, "brand-home.html"), (GUEST_METH, "methodology/index.html")):
            print("   embedded %-24s %-8s embedded=%s local=%s" % (label, r["status"][g], r["embedded"].get(g, "-")[:12], want[g][:12]))
        others = [p for p in r["embedded"] if p not in (GUEST_BRAND, GUEST_METH)]
        print("   other embedded files: %s" % (", ".join(others) if others else "none"))
        print("   live / %s %s (%s)   live /methodology/ %s %s (%s)" % (
            live_b[0], live_b[1][:12], "matches local" if live_b[1] == want[GUEST_BRAND] else "differs from local",
            live_m[0], live_m[1][:12], "matches local" if live_m[1] == want[GUEST_METH] else "differs from local"))


def needs_update(rows):
    return any(s != "match" for r in rows for s in r["status"].values())


def acquire_lock(timeout_s=3600):
    start = time.time()
    while True:
        try:
            fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o644)
            with os.fdopen(fd, "w") as f:
                f.write("sync_landing_machine_files.py pid %d %s\n" % (os.getpid(), now_ct()))
            return
        except FileExistsError:
            age = time.time() - os.path.getmtime(LOCK)
            if time.time() - start > timeout_s or age > timeout_s:
                raise RuntimeError("%s is held (age %.0f min); not taking it over" % (LOCK, age / 60))
            print("waiting for %s (held %.0f min)..." % (LOCK, age / 60), flush=True)
            time.sleep(30)


def release_lock():
    # Never delete: move our lock aside with a timestamp.
    if os.path.exists(LOCK):
        try:
            with open(LOCK) as f:
                ours = "sync_landing_machine_files.py pid %d " % os.getpid() in f.read()
        except OSError:
            ours = False
        if ours:
            os.makedirs(os.path.dirname(ROLLBACK), exist_ok=True)
            shutil.move(LOCK, os.path.join(os.path.dirname(ROLLBACK), "DEPLOY.lock.released-landing-persist-%s" % datetime.datetime.now().strftime("%Y%m%d%H%M%S")))


def append_rollback(text):
    os.makedirs(os.path.dirname(ROLLBACK), exist_ok=True)
    with open(ROLLBACK, "a") as f:
        f.write(text)


def save_backup(app, machine):
    os.makedirs(BACKUP_DIR, exist_ok=True)
    p = os.path.join(BACKUP_DIR, "%s-%s-%s.json" % (app, machine["id"], datetime.datetime.now().strftime("%Y%m%dT%H%M%S")))
    with open(p, "w") as f:
        json.dump(machine, f, indent=2)
    os.chmod(p, 0o600)
    return p


def wait_started(fly_cmd, app, mid, timeout_s=300):
    end = time.time() + timeout_s
    while time.time() < end:
        for m in list_machines(fly_cmd, app):
            if m["id"] == mid:
                checks = m.get("checks") or []
                if m.get("state") == "started" and all(c.get("status") == "passing" for c in checks):
                    return m
        time.sleep(5)
    raise RuntimeError("%s/%s did not reach started with passing checks" % (app, mid))


def update_app(fly_cmd, app, source_dir, machine_id=None):
    domain, bh, me, want, rows = inspect(fly_cmd, app, source_dir, machine_id)
    print_audit(app, domain, want, rows)
    if len(rows) > 1 and not machine_id:
        raise RuntimeError("%s has %d machines; pass --machine <id>" % (app, len(rows)))
    if not needs_update(rows):
        print("%s: embedded files already match; nothing to do" % app)
        return 0
    acquire_lock()
    try:
        # Re-read under the lock.
        domain, bh, me, want, rows = inspect(fly_cmd, app, source_dir, machine_id)
        before = rows[0]["machine"]
        mid = before["id"]
        if not needs_update(rows):
            print("%s: embedded files already match; nothing to do" % app)
            return 0
        backup = save_backup(app, before)
        idx_before = fetch("https://%s/index.html" % domain)
        append_rollback(
            "\n## %s: %s landing machine-file persistence (sync_landing_machine_files.py)\n"
            "- Pre-update: machine %s, version %s, image %s.\n"
            "- Embedded before: brand-home.html %s (%s), methodology/index.html %s (%s).\n"
            "- Full pre-update machine JSON backup (chmod 600, keep out of git): %s\n"
            "- Rollback: restore the embedded files from that backup with flyctl machine update %s -a %s --machine-config <backup .config> --yes.\n"
            % (now_ct(), app, mid, before.get("instance_id"), before["config"].get("image"),
               before_md5(rows[0], GUEST_BRAND), rows[0]["status"][GUEST_BRAND],
               before_md5(rows[0], GUEST_METH), rows[0]["status"][GUEST_METH],
               backup, mid, app))
        args = ["machine", "update", mid, "-a", app,
                "--file-local", "%s=%s" % (GUEST_BRAND, bh),
                "--file-local", "%s=%s" % (GUEST_METH, me), "--yes"]
        r = fly(fly_cmd, args, check=False)
        print((r.stdout + r.stderr).strip()[-1500:])
        if r.returncode != 0:
            append_rollback("- Result %s: flyctl machine update FAILED (exit %d). Check machine state; backup %s.\n" % (now_ct(), r.returncode, backup))
            return 1
        after = wait_started(fly_cmd, app, mid)
        problems = []
        cb, ca = before["config"], after["config"]
        for k in sorted((set(cb) | set(ca)) - {"files"}):
            if cb.get(k) != ca.get(k):
                problems.append("config.%s changed" % k)
        eb, ea = embedded(before), embedded(after)
        for p, v in eb.items():
            if p not in (GUEST_BRAND, GUEST_METH) and ea.get(p) != v:
                problems.append("embedded file %s changed or removed" % p)
        for p in ea:
            if p not in eb and p not in (GUEST_BRAND, GUEST_METH):
                problems.append("unexpected embedded file %s added" % p)
        if ea.get(GUEST_BRAND) != want[GUEST_BRAND]:
            problems.append("embedded brand-home.html md5 mismatch")
        if ea.get(GUEST_METH) != want[GUEST_METH]:
            problems.append("embedded methodology/index.html md5 mismatch")
        time.sleep(3)
        live = {}
        for path in ("/", "/methodology/", "/methodology/index.html", "/index.html", "/user/login", "/start"):
            live[path] = fetch("https://%s%s" % (domain, path))
        for path in ("/", "/methodology/", "/methodology/index.html", "/index.html", "/user/login", "/start"):
            if live[path][0] != 200:
                problems.append("live %s HTTP %s" % (path, live[path][0]))
        if live["/"][1] != want[GUEST_BRAND]:
            problems.append("live / md5 does not match local brand-home.html")
        for path in ("/methodology/", "/methodology/index.html"):
            if live[path][1] != want[GUEST_METH]:
                problems.append("live %s md5 does not match local methodology/index.html" % path)
        idx_note = "unchanged" if live["/index.html"][1] == idx_before[1] else "CHANGED by relaunch (%s -> %s)" % (idx_before[1], live["/index.html"][1])
        print("%s: machine %s version %s -> %s, state %s" % (app, mid, before.get("instance_id"), after.get("instance_id"), after.get("state")))
        for path, (code, h) in live.items():
            print("   live %-24s %s %s" % (path, code, h[:12]))
        print("   /index.html %s" % idx_note)
        for p in problems:
            print("   PROBLEM: %s" % p)
        append_rollback("- Result %s: machine %s version %s -> %s, state %s. Live / %s %s, /methodology/ %s %s. /index.html %s. %s\n" % (
            now_ct(), mid, before.get("instance_id"), after.get("instance_id"), after.get("state"),
            live["/"][0], live["/"][1][:12], live["/methodology/"][0], live["/methodology/"][1][:12], idx_note,
            "Problems: " + "; ".join(problems) if problems else "Config and other embedded files preserved; verification OK."))
        return 1 if problems else 0
    finally:
        release_lock()


def before_md5(row, g):
    return row["embedded"].get(g, "-")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--app", help="Fly app name (gsapp-...) or domain (sdr-mesh.app)")
    g.add_argument("--all", action="store_true", help="all 9 Global Status Fly apps")
    ap.add_argument("--machine", help="machine id, if the app has more than one machine")
    ap.add_argument("--source-dir", default=DEFAULT_SOURCE, help="landings dir with <domain>/brand-home.html and <domain>/methodology/index.html (default: %(default)s)")
    ap.add_argument("--dry-run", action="store_true", help="read-only audit; exit 2 if any embedded file is stale or missing")
    ap.add_argument("--flyctl", default=" ".join(DEFAULT_FLY), help="flyctl command prefix")
    a = ap.parse_args()
    fly_cmd = a.flyctl.split()

    if a.all:
        apps = list(APPS)
    else:
        app = DOMAIN_TO_APP.get(a.app, a.app)
        if app not in APPS:
            ap.error("unknown app %s" % a.app)
        apps = [app]

    if a.dry_run or a.all:
        if a.all and not a.dry_run:
            print("--all is audit-only; add --dry-run. Refusing to update 9 apps in one go.")
            return 1
        stale = False
        for app in apps:
            domain, bh, me, want, rows = inspect(fly_cmd, app, a.source_dir, a.machine)
            print_audit(app, domain, want, rows)
            stale = stale or needs_update(rows)
        print("dry-run: %s" % ("some embedded landing/methodology files are stale or missing" if stale else "all embedded landing/methodology files match"))
        return 2 if stale else 0

    return update_app(fly_cmd, apps[0], a.source_dir, a.machine)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:
        print("ERROR: %s" % e, file=sys.stderr)
        sys.exit(1)
