#!/usr/bin/env python3
import pathlib, re
from html.parser import HTMLParser
OUT = pathlib.Path("/workspace/piece2-landing/out")
DOMS = "globalstatus.app noglobe.app quietearth.app sdr-mesh.app globalsims.app globalhistory.app globalbiblehistory.app globalwarhistory.app globalbigfootsightings.app".split()
TRIAL = {"globalstatus.app", "noglobe.app", "quietearth.app", "globalhistory.app"}
VOID = {"area","base","br","col","embed","hr","img","input","link","meta","source","track","wbr"}
class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.stack=[]; s.err=[]
    def handle_starttag(s, t, a):
        if t not in VOID: s.stack.append(t)
    def handle_startendtag(s, t, a): pass
    def handle_endtag(s, t):
        if t in VOID: return
        if s.stack and s.stack[-1] == t: s.stack.pop()
        elif t in s.stack:
            while s.stack and s.stack[-1] != t: s.err.append("unclosed <"+s.stack.pop()+"> before </"+t+">")
            s.stack.pop()
        else: s.err.append("stray </"+t+">")
bad = 0
for d in DOMS:
    for f in ["brand-home.html", "methodology/index.html"]:
        s = (OUT/d/f).read_text()
        p = P(); p.feed(s); p.close()
        left = [t for t in p.stack if t not in ("html","body")]
        probs = []
        if p.err or left: probs.append(f"html:{p.err[:3]} open={left}")
        if not s.lstrip().lower().startswith("<!doctype html"): probs.append("no doctype")
        lo = s.lower()
        if "osint" in lo: probs.append("OSINT")
        if f.startswith("meth") and "nukemap" in lo: probs.append("NUKEMAP")
        if f == "brand-home.html":
            if "nukemap" in lo: probs.append("NUKEMAP")
            c = lambda w: len(re.findall(w, lo))
            if d == "globalsims.app" and (c("forecast") != 1 or c("warning") > 2): probs.append(f"sims forecast={c('forecast')} warning={c('warning')}")
            if d == "quietearth.app" and c("memorial") != 1: probs.append(f"qe memorial={c('memorial')}")
            if d == "globalwarhistory.app" and (c("memorial") != 1 or "members-only conflict layer" in lo): probs.append(f"war memorial={c('memorial')} membersonly={'members-only conflict layer' in lo}")
            if d in ("globalstatus.app", "sdr-mesh.app") and "pyrateradio" not in lo: probs.append("no PyrateRadio")
            if d in TRIAL and "/start/token" not in s: probs.append("no csrf token fetch")
            if d not in TRIAL and "Request a preview" not in s: probs.append("no preview")
            if d not in TRIAL and "/start/token" in s: probs.append("unexpected trial token")
        else:
            for need in ['href="/"', 'href="/index.html"', "Methodology &amp; Data Sources"]:
                if need not in s: probs.append("missing "+need)
            h1 = re.search(r"<h1>(.*?)</h1>", s, re.S).group(1)
            ti = re.search(r"<title>(.*?)</title>", s).group(1)
            if "nukemap" in (h1+ti).lower(): probs.append("NUKEMAP in title/h1")
        extra = ""
        if d == "globalsims.app": extra = f" forecast={lo.count('forecast')} warning={lo.count('warning')}"
        if d in ("quietearth.app","globalwarhistory.app"): extra = f" memorial={lo.count('memorial')}"
        print(f"{'FAIL' if probs else 'ok  '} {d:28s} {f:24s}{extra} {probs}")
        bad += bool(probs)
print("failures:", bad)
