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
     /index.html before and after.

Hardening (Dec 25, 2026): before the update the script snapshots
/usr/share/nginx/html/index.html to
/workspace/piece2-landing/deploy/index-snapshots/<app>-index-<ts>.html and records a
manifest of the other root-FS files. After the relaunch it compares /index.html with
the snapshot and, if the relaunch reverted it, restores the snapshot over Fly SSH and
re-verifies HTTP 200 and the md5. It then runs the health checks (routes, md5 of / and
/methodology/, crond and volume mounts on the cron apps, sdr-mesh guardrails).
--dry-run --health runs those health checks read-only.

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


MEDIA_GUEST_PREFIX = "/usr/share/nginx/html/landing-media/"
MEDIA_VIDEO_BASE = "https://globalstatus.app/data/landing-media"


def local_media_files(source_dir, domain):
    """Return list of (guest_path, local_path) for any .webp files under landings/<domain>/landing-media/."""
    mdir = os.path.join(source_dir, domain, "landing-media")
    if not os.path.isdir(mdir):
        return []
    out = []
    for fn in sorted(os.listdir(mdir)):
        if fn.endswith(".webp"):
            out.append((MEDIA_GUEST_PREFIX + fn, os.path.join(mdir, fn)))
    return out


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
    for gpath, lpath in local_media_files(source_dir, domain):
        want[gpath] = md5_file(lpath)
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
        media_keys = [g for g in want if g.startswith(MEDIA_GUEST_PREFIX)]
        if media_keys:
            matched_m = sum(1 for g in media_keys if r["status"].get(g) == "match")
            print("   embedded %-24s %d/%d match" % ("landing-media/*.webp", matched_m, len(media_keys)))
        others = [p for p in r["embedded"] if p not in want]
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



# --- Hardening added Dec 25, 2026 (Lee: "make sure they're all working and our
# processes are tightened") -------------------------------------------------
# A machine update relaunches the machine, which resets the ephemeral root
# filesystem to the image. index.html is not an embedded machine file, so a
# relaunch can silently revert it to an older image copy (this happened on
# gsapp-sdrmesh at 22:09 CT). The script now snapshots index.html (and a
# manifest of the other root-FS files) before the relaunch and restores
# index.html over Fly SSH if the relaunch changed it, then runs health checks.

GUEST_INDEX = "/usr/share/nginx/html/index.html"
GUEST_ROOT = "/usr/share/nginx/html"
SNAPSHOT_DIR = "/workspace/piece2-landing/deploy/index-snapshots"
BACKUP_DIR_TOP = "/workspace/piece2-landing/deploy"
CRON_APPS = {"gsapp-globalstatus", "gsapp-noglobe", "gsapp-bigfoot"}
ROUTES = ("/", "/methodology/", "/methodology/index.html", "/index.html", "/user/login", "/start")


def fetch_full(url):
    """Return (status, md5, body bytes)."""
    req = urllib.request.Request(url, headers={"User-Agent": "gs-landing-persist-check", "Cache-Control": "no-cache"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            b = resp.read()
            return resp.status, md5_bytes(b), b
    except urllib.error.HTTPError as e:
        b = e.read() or b""
        return e.code, md5_bytes(b), b
    except Exception as e:
        return "ERR:%s" % e.__class__.__name__, "-", b""


def ssh_console(fly_cmd, app, mid, cmd, timeout=120):
    try:
        r = subprocess.run(fly_cmd + ["ssh", "console", "-a", app, "--machine", mid, "-C", cmd],
                           capture_output=True, text=True, timeout=timeout)
        out = "\n".join(l for l in (r.stdout + "\n" + r.stderr).splitlines() if not l.startswith("Connecting to "))
        return r.returncode, out
    except subprocess.TimeoutExpired:
        return 124, "timeout"


def sftp_get(fly_cmd, app, mid, remote, local):
    if os.path.exists(local):
        local = local + ".%d" % int(time.time() * 1000)
    r = subprocess.run(fly_cmd + ["ssh", "sftp", "get", "-a", app, "--machine", mid, remote, local],
                       capture_output=True, text=True, timeout=180)
    return r.returncode == 0 and os.path.isfile(local), local, (r.stderr or r.stdout).strip()[-300:]


def snapshot_index(fly_cmd, app, domain, mid, ts):
    """Save the current index.html. Prefer the on-disk file over Fly SSH; fall back to the live URL."""
    os.makedirs(SNAPSHOT_DIR, exist_ok=True)
    local = os.path.join(SNAPSHOT_DIR, "%s-index-%s.html" % (app, ts))
    ok, got, err = sftp_get(fly_cmd, app, mid, GUEST_INDEX, local)
    source = "ssh-sftp"
    if ok and got != local:
        os.replace(got, local)
    if not ok:
        st, h, body = fetch_full("https://%s/index.html" % domain)
        if st != 200:
            raise RuntimeError("%s: could not snapshot index.html (sftp: %s; http %s)" % (app, err, st))
        with open(local, "wb") as f:
            f.write(body)
        source = "live-http (sftp failed: %s)" % err
    return local, md5_file(local), source


MANIFEST_CMD = ("sh -c 'cd %s && find . -type f ! -path \"./data/*\" ! -name \"*.gz\" ! -name \"*.br\" ! -name \"*.zst\" "
                "-exec md5sum {} + 2>/dev/null | sort -k2'" % GUEST_ROOT)


def rootfs_manifest(fly_cmd, app, mid, ts, phase):
    rc, out = ssh_console(fly_cmd, app, mid, MANIFEST_CMD, timeout=240)
    man = {}
    for line in out.splitlines():
        parts = line.strip().split(None, 1)
        if len(parts) == 2 and len(parts[0]) == 32 and all(c in "0123456789abcdef" for c in parts[0]):
            man[parts[1].strip()] = parts[0]
    if man:
        os.makedirs(SNAPSHOT_DIR, exist_ok=True)
        with open(os.path.join(SNAPSHOT_DIR, "%s-rootfs-%s-%s.txt" % (app, phase, ts)), "w") as f:
            for k in sorted(man):
                f.write("%s  %s\n" % (man[k], k))
    return man


def diff_manifests(before, after):
    changed = sorted(k for k in before if k in after and before[k] != after[k])
    removed = sorted(k for k in before if k not in after)
    added = sorted(k for k in after if k not in before)
    return changed, removed, added


def restore_index(fly_cmd, app, mid, snap, want_md5):
    remote_tmp = "/tmp/landing-persist-index-restore-%s.html" % datetime.datetime.now().strftime("%Y%m%d%H%M%S")
    r = subprocess.run(fly_cmd + ["ssh", "sftp", "put", "-a", app, "--machine", mid, snap, remote_tmp],
                       capture_output=True, text=True, timeout=180)
    if r.returncode != 0:
        return False, "sftp put failed: %s" % (r.stderr or r.stdout).strip()[-300:]
    cmd = ("sh -c 'R=%s; cp %s $R/.index.restore && chmod 644 $R/.index.restore && mv -f $R/.index.restore $R/index.html "
           "&& md5sum $R/index.html'" % (GUEST_ROOT, remote_tmp))
    rc, out = ssh_console(fly_cmd, app, mid, cmd)
    return want_md5 in out, out.strip()[-300:]



ROOTFS_SNAPSHOT_DIR = "/workspace/piece2-landing/deploy/rootfs-snapshots"
LANDING_PATHS = {"./brand-home.html", "./methodology/index.html"}


def snapshot_rootfs_tar(fly_cmd, app, mid, ts):
    """Save a tar.gz of the web root (excluding the data volume) before the relaunch."""
    os.makedirs(ROOTFS_SNAPSHOT_DIR, exist_ok=True)
    remote = "/tmp/landing-persist-rootfs-pre-%s.tgz" % ts
    rc, out = ssh_console(fly_cmd, app, mid,
                          "sh -c 'cd %s && tar czf %s --exclude=./data . && ls -l %s'" % (GUEST_ROOT, remote, remote), timeout=300)
    local = os.path.join(ROOTFS_SNAPSHOT_DIR, "%s-rootfs-pre-%s.tgz" % (app, ts))
    ok, got, err = sftp_get(fly_cmd, app, mid, remote, local)
    if ok and got != local:
        os.replace(got, local)
    if not ok:
        return None
    try:
        os.chmod(local, 0o600)
    except PermissionError:
        subprocess.run(["sudo", "-n", "chown", "box:box", local], capture_output=True)
        subprocess.run(["sudo", "-n", "chmod", "600", local], capture_output=True)
    return local


def restore_rootfs_files(fly_cmd, app, mid, tar_path, paths, man_before, ts):
    """Put back pre-relaunch copies of root-FS files the relaunch changed or removed."""
    import io
    import tarfile
    buf = io.BytesIO()
    picked = []
    with tarfile.open(tar_path, "r:gz") as src, tarfile.open(fileobj=buf, mode="w:gz") as dst:
        members = {}
        for m in src.getmembers():
            name = m.name
            if name.startswith("./"):
                key = name
            else:
                key = "./" + name
            members[key] = m
        for p in paths:
            m = members.get(p)
            if m is None or not m.isfile():
                continue
            data = src.extractfile(m).read()
            if md5_bytes(data) != man_before.get(p):
                continue
            dst.addfile(m, io.BytesIO(data))
            picked.append(p)
    if not picked:
        return [], "no matching files in snapshot"
    local = os.path.join(ROOTFS_SNAPSHOT_DIR, "%s-rootfs-restore-%s.tgz" % (app, ts))
    with open(local, "wb") as f:
        f.write(buf.getvalue())
    os.chmod(local, 0o600)
    remote = "/tmp/landing-persist-rootfs-restore-%s.tgz" % ts
    r = subprocess.run(fly_cmd + ["ssh", "sftp", "put", "-a", app, "--machine", mid, local, remote],
                       capture_output=True, text=True, timeout=300)
    if r.returncode != 0:
        return [], "sftp put failed: %s" % (r.stderr or r.stdout).strip()[-300:]
    rc, out = ssh_console(fly_cmd, app, mid, "sh -c 'cd %s && tar xzf %s && echo EXTRACT_OK'" % (GUEST_ROOT, remote), timeout=300)
    if "EXTRACT_OK" not in out:
        return [], "extract failed: %s" % out.strip()[-300:]
    return picked, "ok"

def runtime_checks(fly_cmd, app, mid):
    """crond process and volume mounts (read-only)."""
    cmd = ("sh -c 'echo CROND=$(ps 2>/dev/null | grep -c \"[c]rond\" || true); "
           "echo PS:; ps 2>/dev/null | grep \"[c]ron\" || true; echo MOUNTS:; "
           "grep -E \" /usr/share/nginx/html| /data| /var/www|sqlite|board\" /proc/mounts 2>/dev/null || true; echo ALLMOUNTS:; "
           "grep -E \"^(ext|/dev/)\" /proc/mounts 2>/dev/null | cut -d\" \" -f1-3 || true'")
    rc, out = ssh_console(fly_cmd, app, mid, cmd)
    crond = None
    for line in out.splitlines():
        if line.startswith("CROND="):
            try:
                crond = int(line.split("=", 1)[1].strip())
            except ValueError:
                crond = 0
    mounts = []
    sect = None
    for line in out.splitlines():
        s = line.strip()
        if s in ("PS:", "MOUNTS:", "ALLMOUNTS:"):
            sect = s
            continue
        if sect == "ALLMOUNTS:" and s:
            mounts.append(s)
    return crond, mounts, out


def health_checks(fly_cmd, app, domain, want, mid, machine, idx_expected=None, verbose=True):
    """Post-update / audit health checks. Returns (problems, info dict)."""
    problems, info = [], {"routes": {}}
    bodies = {}
    for path in ROUTES:
        st, h, b = fetch_full("https://%s%s" % (domain, path))
        info["routes"][path] = (st, h)
        bodies[path] = b
        if st != 200:
            problems.append("live %s HTTP %s" % (path, st))
    if info["routes"]["/"][1] != want[GUEST_BRAND]:
        problems.append("live / md5 does not match local brand-home.html")
    for path in ("/methodology/", "/methodology/index.html"):
        if info["routes"][path][1] != want[GUEST_METH]:
            problems.append("live %s md5 does not match local methodology/index.html" % path)
    if idx_expected and info["routes"]["/index.html"][1] != idx_expected:
        problems.append("/index.html md5 %s != expected %s" % (info["routes"]["/index.html"][1], idx_expected))
    for gpath, wmd5 in sorted(want.items()):
        if not gpath.startswith(MEDIA_GUEST_PREFIX):
            continue
        rel = "/" + gpath.replace("/usr/share/nginx/html/", "")
        st, h, _ = fetch_full("https://%s%s" % (domain, rel))
        info["routes"][rel] = (st, h)
        if st != 200 or h != wmd5:
            problems.append("live %s HTTP %s md5=%s want=%s" % (rel, st, h[:12], wmd5[:12]))
    if any(g.startswith(MEDIA_GUEST_PREFIX) for g in want):
        vurl = "%s/%s/demo.mp4" % (MEDIA_VIDEO_BASE, domain)
        try:
            vreq = urllib.request.Request(vurl, headers={"Range": "bytes=0-1023", "User-Agent": "gs-landing-sync/1.0"})
            with urllib.request.urlopen(vreq, timeout=20) as vr:
                vst = vr.status
                vrng = vr.headers.get("Content-Range", "")
            info["video_range"] = (vst, vrng)
            if vst != 206 or not vrng.startswith("bytes 0-1023/"):
                problems.append("video %s range status=%s Content-Range=%s" % (vurl, vst, vrng))
        except Exception as e:
            problems.append("video %s range check error: %s" % (vurl, e))
    if app == "gsapp-sdrmesh":
        pages = [bodies["/"], bodies["/methodology/"], bodies["/methodology/index.html"]]
        osint = sum(b.count(b"OSINT") for b in pages)
        nukemap = sum(b.count(b"NUKEMAP") for b in pages)
        pyrate = bodies["/"].count(b"PyrateRadio")
        info["guardrail"] = (osint, nukemap, pyrate)
        if osint:
            problems.append("guardrail: OSINT appears %d times on sdr-mesh landing/methodology" % osint)
        if nukemap:
            problems.append("guardrail: NUKEMAP appears %d times on sdr-mesh landing/methodology" % nukemap)
        if not pyrate:
            problems.append("guardrail: PyrateRadio missing from sdr-mesh landing")
    if fly_cmd and mid:
        mounts_cfg = machine["config"].get("mounts") if machine else None
        crond, mounts, raw = runtime_checks(fly_cmd, app, mid)
        info["crond"] = crond
        info["mounts_cfg"] = mounts_cfg
        info["mounts_live"] = mounts
        if app in CRON_APPS:
            if not crond:
                problems.append("crond is not running on %s" % app)
            if not mounts_cfg:
                problems.append("no volume mount in %s machine config" % app)
            else:
                for mt in mounts_cfg:
                    dest = mt.get("path")
                    if dest and not any((" %s " % dest) in (" %s " % m) for m in mounts):
                        problems.append("volume mount %s not present in /proc/mounts" % dest)
    if verbose:
        for path, (st, h) in info["routes"].items():
            print("   live %-24s %s %s" % (path, st, h[:12]))
        if "guardrail" in info:
            print("   guardrail sdr-mesh: OSINT=%d NUKEMAP=%d PyrateRadio on /=%d" % info["guardrail"])
        if "crond" in info:
            cfg = ", ".join("%s->%s" % (m.get("volume"), m.get("path")) for m in (info.get("mounts_cfg") or [])) or "none"
            print("   runtime: crond procs=%s; config mounts: %s; live mounts: %s" % (
                info["crond"], cfg, "; ".join(info["mounts_live"]) or "none"))
    return problems, info


def save_backup_top(app, machine, ts):
    os.makedirs(BACKUP_DIR_TOP, exist_ok=True)
    p = os.path.join(BACKUP_DIR_TOP, "%s-machine-backup-%s.json" % (app, ts))
    with open(p, "w") as f:
        json.dump(machine, f, indent=2)
    os.chmod(p, 0o600)
    return p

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
        ts = datetime.datetime.now().strftime("%Y%m%dT%H%M%S")
        backup = save_backup_top(app, before, ts)
        # Pre-relaunch snapshots.
        snap, idx_before_md5, snap_src = snapshot_index(fly_cmd, app, domain, mid, ts)
        man_before = rootfs_manifest(fly_cmd, app, mid, ts, "pre")
        tar_before = snapshot_rootfs_tar(fly_cmd, app, mid, ts)
        print("%s: pre-relaunch rootfs tar snapshot %s" % (app, tar_before or "UNAVAILABLE"))
        print("%s: pre-relaunch index.html snapshot %s md5 %s (%s); rootfs manifest %d files" % (
            app, snap, idx_before_md5, snap_src, len(man_before)))
        append_rollback(
            "\n## %s: %s landing machine-file persistence (sync_landing_machine_files.py)\n"
            "- Pre-update: machine %s, version %s, image %s.\n"
            "- Embedded before: brand-home.html %s (%s), methodology/index.html %s (%s).\n"
            "- Full pre-update machine JSON backup (chmod 600, keep out of git): %s\n"
            "- Pre-relaunch /index.html snapshot: %s (md5 %s, via %s).\n"
            "- Rollback: restore the embedded files from that backup with flyctl machine update %s -a %s --machine-config <backup .config> --yes.\n"
            % (now_ct(), app, mid, before.get("instance_id"), before["config"].get("image"),
               before_md5(rows[0], GUEST_BRAND), rows[0]["status"][GUEST_BRAND],
               before_md5(rows[0], GUEST_METH), rows[0]["status"][GUEST_METH],
               backup, snap, idx_before_md5, snap_src, mid, app))
        media_pairs = local_media_files(source_dir, domain)
        args = ["machine", "update", mid, "-a", app,
                "--file-local", "%s=%s" % (GUEST_BRAND, bh),
                "--file-local", "%s=%s" % (GUEST_METH, me)]
        for gpath, lpath in media_pairs:
            args += ["--file-local", "%s=%s" % (gpath, lpath)]
        args.append("--yes")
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
            if p not in want and ea.get(p) != v:
                problems.append("embedded file %s changed or removed" % p)
        for p in ea:
            if p not in eb and p not in want:
                problems.append("unexpected embedded file %s added" % p)
        for gpath, wmd5 in want.items():
            if ea.get(gpath) != wmd5:
                problems.append("embedded %s md5 mismatch" % gpath)
        time.sleep(5)
        # index.html: compare with the pre-relaunch snapshot and restore if reverted.
        idx_post = fetch("https://%s/index.html" % domain)
        idx_note = "unchanged (%s)" % idx_before_md5
        if idx_post[1] != idx_before_md5:
            print("%s: /index.html changed across relaunch %s -> %s; restoring pre-relaunch snapshot" % (app, idx_before_md5, idx_post[1]))
            ok, detail = restore_index(fly_cmd, app, mid, snap, idx_before_md5)
            time.sleep(2)
            idx_chk = fetch("https://%s/index.html" % domain)
            if ok and idx_chk[0] == 200 and idx_chk[1] == idx_before_md5:
                idx_note = "REVERTED by relaunch (%s -> %s) and RESTORED from snapshot (live HTTP %s, md5 %s)" % (
                    idx_before_md5, idx_post[1], idx_chk[0], idx_chk[1])
            else:
                idx_note = "REVERTED by relaunch (%s -> %s); restore FAILED (%s; live %s %s)" % (
                    idx_before_md5, idx_post[1], detail, idx_chk[0], idx_chk[1])
                problems.append("index.html restore failed")
        man_after = rootfs_manifest(fly_cmd, app, mid, ts, "post")
        changed, removed, added = diff_manifests(man_before, man_after) if man_before and man_after else ([], [], [])
        other_changed = [c for c in changed if c not in ("./index.html", "./brand-home.html", "./methodology/index.html") and not c.startswith("./landing-media/")]
        other_removed = [c for c in removed if c not in ("./brand-home.html", "./methodology/index.html") and not c.startswith("./landing-media/")]
        rootfs_note = "no other rootfs changes"
        to_restore = [c for c in other_changed + other_removed if c not in LANDING_PATHS]
        if to_restore:
            if not tar_before:
                problems.append("rootfs files changed but no pre-relaunch tar snapshot: %s" % ", ".join(to_restore))
                rootfs_note = "changed but NOT restored (no tar snapshot): %s" % ", ".join(to_restore)
            else:
                picked, detail = restore_rootfs_files(fly_cmd, app, mid, tar_before, to_restore, man_before, ts)
                man_check = rootfs_manifest(fly_cmd, app, mid, ts, "restored")
                still_bad = [c for c in to_restore if man_check.get(c) != man_before.get(c)]
                if still_bad:
                    problems.append("rootfs restore incomplete (%s): %s" % (detail, ", ".join(still_bad)))
                    rootfs_note = "restore incomplete: %s" % ", ".join(still_bad)
                else:
                    rootfs_note = "RESTORED from pre-relaunch snapshot: %s" % ", ".join(picked)
                print("%s: other rootfs files %s" % (app, rootfs_note))
        print("%s: machine %s version %s -> %s, state %s" % (app, mid, before.get("instance_id"), after.get("instance_id"), after.get("state")))
        print("   /index.html %s" % idx_note)
        if man_before and man_after:
            print("   rootfs other files changed: %s; removed: %s; added: %s" % (
                ", ".join(other_changed) or "none", ", ".join(other_removed) or "none", ", ".join(added) or "none"))
        else:
            print("   rootfs manifest unavailable (pre %d, post %d files)" % (len(man_before), len(man_after)))
        hprobs, info = health_checks(fly_cmd, app, domain, want, mid, after, idx_expected=idx_before_md5)
        problems += hprobs
        for p in problems:
            print("   PROBLEM: %s" % p)
        append_rollback(
            "- Result %s: machine %s version %s -> %s, state %s. Live / %s %s, /methodology/ %s %s. /index.html %s. "
            "Other rootfs files changed: %s; removed: %s; %s. Runtime: crond=%s. %s\n" % (
                now_ct(), mid, before.get("instance_id"), after.get("instance_id"), after.get("state"),
                info["routes"]["/"][0], info["routes"]["/"][1][:12], info["routes"]["/methodology/"][0], info["routes"]["/methodology/"][1][:12],
                idx_note, ", ".join(other_changed) or "none", ", ".join(other_removed) or "none", rootfs_note, info.get("crond"),
                "Problems: " + "; ".join(problems) if problems else "Config and other embedded files preserved; health checks OK."))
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
    ap.add_argument("--health", action="store_true", help="with --dry-run: also run the read-only post-deploy health checks (routes, md5, crond/volume on cron apps, sdr-mesh guardrails)")
    ap.add_argument("--flyctl", default=" ".join(DEFAULT_FLY), help="flyctl command prefix")
    a = ap.parse_args()
    fly_cmd = a.flyctl.split()
    health_bad = False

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
            if a.health:
                for r in rows:
                    hp, info = health_checks(fly_cmd, app, domain, want, r["machine"]["id"], r["machine"])
                    for p in hp:
                        print("   PROBLEM: %s" % p)
                    health_bad = health_bad or bool(hp)
        print("dry-run: %s" % ("some embedded landing/methodology files are stale or missing" if stale else "all embedded landing/methodology files match"))
        if a.health and health_bad:
            print("dry-run: health check problems found")
            return 1
        return 2 if stale else 0

    return update_app(fly_cmd, apps[0], a.source_dir, a.machine)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:
        print("ERROR: %s" % e, file=sys.stderr)
        sys.exit(1)
