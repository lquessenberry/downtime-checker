#!/usr/bin/env python3
"""Daily server-side refresh of recent NTSB aviation accidents and incidents.

Run by the FrankenPHP poller (aviation-lib.php, at most once a day). Never called by
browsers. Reads the public file list at https://data.ntsb.gov/avdata, downloads the
NTSB weekly update files (upDDMON.zip, a few hundred KB each) published after the
baked history's as_of date, converts them with ntsb_mdb.py and merges them into the
cache, keyed by NTSB number (a later update replaces the earlier row).

Usage: ntsb_recent.py CACHE.json AS_OF_ISO [--max-files N]
Writes CACHE.json atomically and prints a one-line JSON summary.
"""
import datetime, json, os, re, sys, tempfile, urllib.request, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ntsb_mdb  # noqa: E402

LIST_URL = "https://data.ntsb.gov/avdata"
FILE_URL = "https://data.ntsb.gov/avdata/FileDirectory/DownloadFile?fileID="
UA = "GlobalStatus-poller/1.0 (+https://globalstatus.app; daily NTSB update check)"
MAX_ZIP = 25 * 1024 * 1024
KEEP = 6000
FIELDS = ["ntsb_no", "date", "lat", "lon", "sev", "type", "make", "model", "operator", "phase",
          "fatal", "serious", "minor", "aircraft", "far_part"]


def get(url, limit):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        body = r.read(limit + 1)
    if len(body) > limit:
        raise ValueError("response too large")
    return body


def list_updates(html):
    out = []
    for m in re.finditer(r'<td id="fileName">\s*(up\d{2}[A-Z]{3}\.zip)\s*</td>\s*<td id="fileDate">\s*([^<]+?)\s*</td>', html):
        try:
            when = datetime.datetime.strptime(m.group(2), "%m/%d/%Y %I:%M:%S %p")
        except ValueError:
            continue
        out.append((when, m.group(1)))
    return sorted(out)


def rows_from_zip(blob):
    with tempfile.TemporaryDirectory() as tmp:
        zp = os.path.join(tmp, "u.zip")
        with open(zp, "wb") as fh:
            fh.write(blob)
        with zipfile.ZipFile(zp) as z:
            names = [n for n in z.namelist() if n.lower().endswith(".mdb") and "/" not in n.strip("/")]
            if not names:
                return []
            info = z.getinfo(names[0])
            if info.file_size > 200 * 1024 * 1024:
                raise ValueError("mdb too large")
            z.extract(names[0], tmp)
        rows, _, _ = ntsb_mdb.convert(os.path.join(tmp, names[0]), ntsb_mdb.load_phases())
    return rows


def main(cache_path, as_of, max_files=8):
    try:
        with open(cache_path) as fh:
            cache = json.load(fh)
    except (OSError, ValueError):
        cache = {}
    done = dict(cache.get("files") or {})
    since = datetime.datetime.fromisoformat(as_of) if as_of else datetime.datetime(1970, 1, 1)
    html = get(LIST_URL, 2 * 1024 * 1024).decode("utf-8", "replace")
    todo = [(w, n) for w, n in list_updates(html) if w > since and done.get(n) != w.isoformat()]
    rows = {r[0]: r for r in cache.get("r") or [] if r and r[0]}
    applied = []
    for when, name in todo[-max_files:]:
        for row in rows_from_zip(get(FILE_URL + name, MAX_ZIP)):
            r = row["r"]
            if not row["ok"] or not r[0]:
                continue
            ntsb, _eid, mmdd, lat, lon, sev, typ, make, model, oper, ph, f, s, m, n, part = r
            date = "%04d-%02d-%02d" % (row["y"], mmdd // 100, mmdd % 100) if row["y"] else ""
            rows[ntsb] = [ntsb, date, lat, lon, sev, typ, make, model, oper, ph, f, s, m, n, part]
        done[name] = when.isoformat()
        applied.append(name)
    keep = sorted(rows.values(), key=lambda r: r[1], reverse=True)[:KEEP]
    out = {
        "v": 1,
        "fetchedAt": int(datetime.datetime.now(datetime.timezone.utc).timestamp()),
        "asOf": as_of,
        "files": done,
        "applied": applied,
        "fields": FIELDS,
        "count": len(keep),
        "source": "NTSB aviation accident database weekly updates (public domain), data.ntsb.gov/avdata",
        "r": keep,
    }
    tmp = cache_path + ".tmp"
    with open(tmp, "w") as fh:
        json.dump(out, fh, separators=(",", ":"))
    os.replace(tmp, cache_path)
    print(json.dumps({"ok": True, "applied": applied, "count": len(keep), "pending": max(0, len(todo) - max_files)}))


if __name__ == "__main__":
    args = sys.argv[1:]
    mx = 8
    if "--max-files" in args:
        i = args.index("--max-files")
        mx = int(args[i + 1])
        del args[i:i + 2]
    try:
        main(args[0], args[1] if len(args) > 1 else "", mx)
    except Exception as e:  # the poller logs this line; the old cache stays in place
        print(json.dumps({"ok": False, "error": str(e)[:200]}))
        sys.exit(1)
