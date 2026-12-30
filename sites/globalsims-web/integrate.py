"""Build the globalsims.app-only 2D Website View and preserve its 3D globe."""
import glob
import os
import re
import shutil


def add_sims_web(site, dest):
    if site["folder"] != "globalsims":
        return
    here = os.path.dirname(os.path.abspath(__file__))
    version = site["v"]

    def read(path):
        with open(path, encoding="utf-8") as f:
            return f.read()

    def write(path, text):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)

    globe = read(os.path.join(dest, "index.html"))

    def element(source, marker):
        """Return one complete div element identified by a unique opening marker."""
        pos = source.find(marker)
        if pos < 0:
            raise SystemExit("globalsims: missing " + marker)
        start = source.rfind("<div", 0, pos + 1)
        depth = 0
        for m in re.finditer(r"<div\b[^>]*>|</div\s*>", source[start:]):
            if m.group(0).startswith("</"):
                depth -= 1
            else:
                depth += 1
            if depth == 0:
                return source[start:start + m.end()]
        raise SystemExit("globalsims: unclosed " + marker)

    out = os.path.join(dest, "sims-web")
    os.makedirs(out, exist_ok=True)
    for name in ("boot.js", "map2d.js", "web.js", "web.css", "globe.js", "pres.js"):
        shutil.copyfile(os.path.join(here, name), os.path.join(out, name))
    for name in ("presentation.css", "presentation.js"):
        shutil.copyfile(os.path.join(os.path.dirname(here), "shared-presentation", name), os.path.join(out, name))
    shutil.copytree(os.path.join(here, "vendor"), os.path.join(out, "vendor"), dirs_exist_ok=True)
    shutil.copytree(os.path.join(here, "img"), os.path.join(out, "img"), dirs_exist_ok=True)

    # Nested routes must resolve relative simulator assets from the site root.
    names = set(os.path.basename(p) for p in glob.glob(os.path.join(dest, "*-history.js")))
    names.update(["effects-radius.js", "cesium.js"])
    for name in sorted(names):
        path = os.path.join(dest, name)
        if os.path.isfile(path):
            source = read(path)
            updated = re.sub(r"""(["'])(assets/history/|icons/|images/|sounds/)""", r"\1/\2", source)
            if updated != source:
                write(path, updated)

    # Reuse the original simulator rules from the main stylesheet without loading
    # the 3D stylesheet or changing it.
    base = read(os.path.join(dest, "cesium.css"))
    extracted = extract_css(base)
    write(os.path.join(out, "controls.css"), extracted)

    css = ["sims-web/controls.css", "hazard-sim.css", "sim-ui.css", "tornado-sim.css",
           "sim-common.css", "asteroid-sim.css", "volcano-sim.css", "wildfire-sim.css",
           "hurricane-sim.css", "flood-sim.css", "dambreak-sim.css", "nuke-picker.css"]
    scripts = [
        "mushroom-cloud.js", "nuke-damage.js", "blast-infra.js", "sim-ui.js",
        "nuke-blast-fx.js", "effects-radius.js", "nuke-picker.js", "land-mask.js",
        "tornado-history.js", "tornado-sim.js", "sim-common.js", "nuke-history.js",
        "asteroid-history.js", "asteroid-sim.js", "volcano-history.js", "volcano-sim.js",
        "wildfire-history.js", "wildfire-sim.js", "flood-grid.js", "hurricane-history.js",
        "hurricane-sim.js", "flood-history.js", "flood-sim.js", "dam-break-history.js",
        "dambreak-sim.js", "earthquake-history.js", "earthquake-sim.js",
        "disease-history.js", "chem-bio-history.js", "chembio-cloud-fx.js",
        "hazard-sim.js", "us-population.js", "world-population.js",
    ]
    # us-population is only needed if present in this build.
    scripts = [s for s in scripts if os.path.isfile(os.path.join(dest, s))]

    # The Website View places controls beside or below the map, so running a
    # simulation on a phone should leave those controls available.
    mobile_changes = {
        "sim-common.js": ("if (isPhone()) collapse();", "if (false) collapse();"),
        "tornado-sim.js": ("if (isPhone() && st.run) { st.hudClosed = true; renderHud(); }", "if (false && st.run) { st.hudClosed = true; renderHud(); }"),
        "hazard-sim.js": ("if (ran && isPhone()) { st.hudClosed = true; st.runFold = true; renderHud(); }", "if (false) { st.hudClosed = true; st.runFold = true; renderHud(); }"),
    }
    script_paths = {}
    for name, change in mobile_changes.items():
        source = read(os.path.join(dest, name))
        if change[0] not in source:
            raise SystemExit("globalsims: mobile behavior changed in " + name)
        write(os.path.join(out, name), source.replace(change[0], change[1]))
        script_paths[name] = "sims-web/" + name

    overlays = "\n".join(element(globe, 'id="%s"' % i) for i in ("effects-aim", "effects-gz-label"))
    panels = "\n".join(element(globe, 'id="%s"' % i) for i in ("effects-hud", "effects-results", "effects-ring-card"))
    panels = re.sub(
        r"<p>Original calculator from public civil-defense reports\..*?</p>",
        "<p>Estimates are based on published civil-defense reports and nuclear weapons effects data.</p>",
        panels, flags=re.S)
    reopen_all = element(globe, 'id="effects-reopen"')
    reopen = reopen_all[reopen_all.find(">") + 1:reopen_all.rfind("</div>")]

    web = read(os.path.join(here, "index.html"))
    replacements = {
        "__STYLES__": "\n".join('<link rel="stylesheet" href="/%s?v=%s">' % (c, version) for c in css),
        "__OVERLAYS__": overlays,
        "__PANELS__": panels,
        "__REOPEN__": reopen,
        "__SCRIPTS__": "\n".join('<script src="/%s?v=%s"></script>' % (script_paths.get(s, s), version) for s in scripts),
        "__VERSION__": version,
    }
    for key, value in replacements.items():
        web = web.replace(key, value)

    # A simulator chosen on the Website View opens directly, without the left
    # layers sidebar. The Layers button can still open that sidebar manually.
    welcome_path = os.path.join(dest, "welcome.js")
    welcome = read(welcome_path)
    welcome_marker = 'if (params.get("welcome") === "0") return false;'
    early_marker = 'var skipWelcome = location.search.indexOf("welcome=0") !== -1;'
    if welcome_marker not in welcome or early_marker not in globe:
        raise SystemExit("globalsims: welcome startup changed")
    welcome = welcome.replace(
        welcome_marker,
        welcome_marker + '\n      if (params.get("sim") || params.get("on") || params.get("layer")) return false;',
        1)
    write(welcome_path, welcome)
    globe = globe.replace(
        early_marker,
        'var launchParams = new URLSearchParams(location.search);\n'
        '      var skipWelcome = launchParams.get("welcome") === "0" || '
        '!!(launchParams.get("sim") || launchParams.get("on") || launchParams.get("layer"));',
        1)

    bridge = '<script id="sims-globe-bridge" src="/sims-web/globe.js?v=%s"></script>' % version
    globe = globe.replace("</body>", "  " + bridge + "\n</body>", 1)
    write(os.path.join(dest, "app", "globe", "index.html"), globe)
    write(os.path.join(dest, "globe", "index.html"), globe)
    write(os.path.join(dest, "index.html"), web)
    write(os.path.join(dest, "app", "index.html"), web)


KEEP = re.compile(
    r"\.effects|\.hz-|\.hz\b|\.sim-|\.tn-|\.nuke|\.nk-|\.presets|\.chip|"
    r"\.pin-card-close|\.layer-mark|\.gz-|\.nuke-picker|\.as-|\.vo-|\.wf-|\.hu-|\.fl-|\.db-|\.eq-"
)


def extract_css(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)

    def parse(text):
        result, i = [], 0
        while i < len(text):
            start = text.find("{", i)
            if start < 0:
                break
            selector = text[i:start].strip()
            depth, j = 1, start + 1
            while j < len(text) and depth:
                if text[j] == "{":
                    depth += 1
                elif text[j] == "}":
                    depth -= 1
                j += 1
            body = text[start + 1:j - 1]
            i = j
            if selector.startswith("@media") or selector.startswith("@supports"):
                inner = parse(body)
                if inner:
                    result.append(selector + "{" + inner + "}")
            elif selector.startswith("@keyframes"):
                result.append(selector + "{" + body + "}")
            elif not selector.startswith("@"):
                chosen = [s.strip() for s in selector.split(",") if KEEP.search(s)]
                if chosen:
                    result.append(",".join(chosen) + "{" + body + "}")
        return "\n".join(result)

    return parse(css) + "\n"
