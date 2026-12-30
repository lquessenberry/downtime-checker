#!/usr/bin/env python3
"""Build the domain sites as copies of the Global Status app (GS-189).
GS-247: rebuilt every site with fresh ?v= strings for mesh hop/signal lines on the globe, LoRa channel switcher + direct messages, node telemetry + Ping / Range Test, delivery ACK badges and offline reconnect queue.
GS-245: rebuilt every site with fresh ?v= strings for Digital TV (ATSC) HackRF 8 MHz filter + RF amp, live signal meter, and independent Pop-Out TV window beside SDR Workbench.
GS-244: rebuilt every site with fresh ?v= strings for SITE MESH RADIOS shared map (with site-geo fallback) and two-way Site <-> LoRa Radio Bridge.
GS-243: rebuilt every site with fresh ?v= strings for mixed analog + trunked Scan Bank and auto-trunked TUNE (the row TRUNK button was removed). Each site is a copy of
globalstatus/ is the staging area and is only READ here.
GS-241: rebuilt every site with fresh ?v= strings for the trunked decoder audio fix (raw NFM muted while TRUNKED runs, header decoder-ready pill). Each site is a copy of
globalstatus/ with:
  * its own name stamped in (title, brand, picker kicker, manifest),
  * the Global Status loading splash removed (like noglobe.app and the base sites),
  * only the layers listed for that site in sites/site-layers.json kept
    (sites/overlay/site-layers.js removes the others at load),
  * its own never-reused ?v= cache string from sites/sites.json.
Output goes to sites/<folder>/ (not committed) and is what the deploy uploads.

  python3 sites/build.py            # build all sites
  python3 sites/build.py quietearth # build one site
"""
import html
import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "globalstatus")
BASE = os.path.join(ROOT, "site-base")
TOKENS = ("{{SITE_TITLE}}", "{{SITE_DOMAIN}}", "{{SITE_TITLE_UPPER}}", "{{SITE_DOMAIN_UPPER}}")
OUT = os.path.join(ROOT, "sites")
OVERLAY = OUT

# Not copied: the loading splash media and its service worker, local dev router, notes.
TICKER_SITES = {"quietearth"}
# globalbigfootsightings: no PARANORMAL category, the BIGFOOT SIGHTINGS row sits directly
# in the LAYERS list, and it is ON when the site opens (Will, Dec 15 2026).
FLAT_SITES = {"globalbigfootsightings"}
DEFAULT_ON = {"globalbigfootsightings": ["BIGFOOT"]}
# globalbigfootsightings only (Will, Dec 16 2026): the noglobe.app MESSAGE BOARD (files in
# sites/bigfoot-board/, data in /home/<user>/bigfoot-board/ outside the web root, never noglobe-board/)
# and BIGFOOT SIGHTINGS pins drawn as the Bigfoot figure instead of round dots.
BOARD_SITES = {"globalbigfootsightings"}
# ZIP FREQS lookup data (globalstatus/layers-data/sdr-freqs/): only on globalstatus.app staging and sdr-mesh.app.
FREQ_SITES = {"sdr-mesh"}
# sdr-mesh only (Will, Dec 22 2026): no right-side POWER OUTAGES / SCANNERS / TRACKER / HUNGER /
# EMERGENCIES / AIRCRAFT drawer and no LIST button (drop_sdr_feed_panel).
SDR_FEED_DROP_SITES = {"sdr-mesh"}
# globalbiblehistory only (Will, Dec 24 2026 9:25 AM CT): no GRID TESTER card and no right-side
# live-feed drawer (POWER OUTAGES / SCANNERS / TRACKER / HUNGER / EMERGENCIES / AIRCRAFT) or its LIST button.
BIBLE_CLEAN_SITES = {"globalbiblehistory"}
# globalbiblehistory only (Will, Dec 24 2026, 9:37 AM CT): BIBLICAL FOOTSTEPS category with the JESUS
# layer (sites/bible-footsteps/). globalstatus/ and every other site are untouched.
BIBLE_FOOTSTEPS_SITES = {"globalbiblehistory"}
BIBLE_FOOTSTEPS_DIR = os.path.join(OUT, "bible-footsteps")
# globalbiblehistory only (Will, Dec 24 2026, 9:59 AM CT): dated Biblical era categories with the
# remaining Old and New Testament map layers (sites/bible-eras/). globalstatus/ and every other site are untouched.
BIBLE_ERAS_SITES = {"globalbiblehistory"}
BIBLE_ERAS_DIR = os.path.join(OUT, "bible-eras")
# globalbiblehistory only (Will, Dec 24 2026, GS-256): Biblical territory polygon overlays.
BIBLE_TERRITORIES_SITES = {"globalbiblehistory"}
BIBLE_TERRITORIES_DIR = os.path.join(OUT, "bible-territories")
# globalbiblehistory only (Will, Dec 24 2026, GS-257): Whole-world ancient kingdoms polygon overlays.
BIBLE_WORLD_KINGDOMS_SITES = {"globalbiblehistory"}
BIBLE_WORLD_KINGDOMS_DIR = os.path.join(OUT, "bible-world-kingdoms")
# globalbiblehistory only (Will, Dec 24 2026, GS-253): Bible Timeline chronological player.
BIBLE_TIMELINE_SITES = {"globalbiblehistory"}
BIBLE_TIMELINE_DIR = os.path.join(OUT, "bible-timeline")
# globalbiblehistory only (Will, Dec 24 2026, GS-260): OpenBible dated gazetteer, Book & Chapter Explorer, Event-Type layers, Journeys, Roads, Waters & Covenant Boundaries.
BIBLE_ATLAS_SITES = {"globalbiblehistory"}
BIBLE_ATLAS_DIR = os.path.join(OUT, "bible-atlas")
# globalbiblehistory only (Will, Dec 24 2026, GS-261): Interactive Bible Study Tools & Timelines (Release 2).
BIBLE_TOOLS_SITES = {"globalbiblehistory"}
BIBLE_TOOLS_DIR = os.path.join(OUT, "bible-tools")
# globalbiblehistory only (Will, Dec 24 2026, GS-262): Archaeology, Languages, Early Church, KJV Reader, Map Builder & Weights/Feasts (Release 3).
BIBLE_RELEASE3_SITES = {"globalbiblehistory"}
BIBLE_RELEASE3_DIR = os.path.join(OUT, "bible-release3")
# globalbiblehistory only (Will, Dec 24 2026, GS-263): Release 4 — 3D Biblical Architecture,
# Scripture Cross-Reference Arcs, Prophecy Fulfillment Fly-Between, Ancient Sky View, Geography Quiz & Climate.
BIBLE_RELEASE4_SITES = {"globalbiblehistory"}
BIBLE_RELEASE4_DIR = os.path.join(OUT, "bible-release4")
# globalbiblehistory only (Will, Dec 25 2026, GS-265): Release 5 — Prophecy category
# (Nebuchadnezzar's Kingdoms -> Medieval Christendom, 7 Churches by Era), Competing Exodus Routes,
# Animated Biblical Battles & Bonus Atlas.
BIBLE_RELEASE5_SITES = {"globalbiblehistory"}
BIBLE_RELEASE5_DIR = os.path.join(OUT, "bible-release5")
# globalbiblehistory only (Will, Dec 25 2026, GS-272): Tribe Migrations & Heraldry layer
# (13 tribal houses with side-by-side Tribal Heraldry & Country Coats of Arms, plus placement in 930-586 BC Exile).
BIBLE_MIGRATIONS_SITES = {"globalbiblehistory"}
BIBLE_MIGRATIONS_DIR = os.path.join(OUT, "bible-migrations")

# Site-specific welcome modal descriptions (Will, Dec 24 2026):
# "Nuke Simulator" ONLY appears on globalstatus.app and globalsims.app.
WELCOME_SUBS = {
    "globalbiblehistory": "Explore 4,000 years of Biblical history on an interactive 3D globe — dated sites, ancient kingdoms, 3D landmarks, archaeology, timelines, and built-in study tools. Pick a Biblical region below or open any category.",
    "globalsims": "Start with a region or pick a simulator below to run nuclear, disease, chemical, weather, or disaster simulations on the 3D globe.",
    "globalhistory": "Explore world history on an interactive 3D globe — ancient empires, historical sites, and timelines. Pick a region below or open any category.",
    "globalwarhistory": "Explore military and war history on an interactive 3D globe — historic battles, conflicts, and timelines. Pick a region below or open any category.",
    "globalbigfootsightings": "Explore reported Bigfoot sightings and the community message board on an interactive 3D globe. Pick a region below or open a layer.",
    "quietearth": "Monitor natural Earth activity on an interactive 3D globe — earthquakes, volcanoes, weather, and geophysical layers. Pick a region below or open any category.",
    "sdr-mesh": "Explore live SDR radio receivers, LoRa mesh nodes, and RF signals on an interactive 3D globe. Pick a region below or open any category.",
}
BOARD_DIR = os.path.join(OUT, "bigfoot-board")
BOARD_FILES = ("board.php", "board-seed.php", "board.js", "board.css", "board-admin.html", "board-admin.js", "bigfoot-pin.png", "board-pin.png", "site-logo.png")
# WORLD CRYPTIDS layers (globalstatus/cryptids.js, GS-212, Will Dec 16 2026): only on these sites.
# Every other site is built without them, byte for byte as before (drop_cryptids).
CRYPTID_SITES = {"globalbigfootsightings"}
# GS-314 (Will, Dec 26 2026): the opening splash videos (bigfoot, sims, sdr-mesh, bible) are removed;
# every site now opens straight into the globe from its landing page.
SKIP_TOP = {"media_splash", "sw.js", "dev-router.php", "README.md", "SNAPSHOT.md"}


def ignore(dirpath, names):
    rel = os.path.relpath(dirpath, SRC)
    skip = set()
    if rel == ".":
        skip |= {n for n in names if n in SKIP_TOP}
    if rel == "media":
        skip |= {n for n in names if n.startswith("globalstatus-")}
    if rel == "data":
        skip |= {n for n in names if n.endswith(".lock") or n == "gdelt"}
    return skip


def cut(page, start, end, what):
    a = page.find(start)
    if a < 0:
        raise SystemExit("missing %s start" % what)
    b = page.find(end, a)
    if b < 0:
        raise SystemExit("missing %s end" % what)
    return page[:a] + page[b:]


def replace_once(page, old, new, what):
    if page.count(old) != 1:
        raise SystemExit("expected one %s, found %d" % (what, page.count(old)))
    return page.replace(old, new)


def build_index(site, groups):
    with open(os.path.join(SRC, "index.html"), encoding="utf-8") as fh:
        page = fh.read()
    title = html.escape(site["title"])
    domain = html.escape(site["domain"])
    v = site["v"]

    # Loading splash: head scripts, then the splash markup before the header.
    a = page.find("  <script>\n    // SPLASH_MODE picks")
    if a >= 0:
        b = page.find("</script>", a) + len("</script>\n")
        page = page[:a] + page[b:]
    a = page.find("  <script>\n    // After the viewport meta")
    if a >= 0:
        b = page.find("</script>", a) + len("</script>\n")
        page = page[:a] + page[b:]
    a = page.find('  <div id="boot-splash"')
    b = page.find('  <header class="hud-top">')
    if b < 0:
        raise SystemExit("header markup not found")
    if a >= 0:
        if a > b:
            raise SystemExit("splash markup after header")
        page = page[:a] + page[b:]
    # Inline splash CSS (GS-314: the loading splash is gone from every site).
    a = page.find("  <style>\n    /* Splash: html[data-splash]")
    if a >= 0:
        b = page.find("  </style>\n", a) + len("  </style>\n")
        page = page[:a] + page[b:]

    page = replace_once(page, "<title>Global Status App</title>", "<title>%s</title>" % title, "title")
    page = replace_once(page, '<meta name="apple-mobile-web-app-title" content="Global Status" />',
                        '<meta name="apple-mobile-web-app-title" content="%s" />' % title, "app title")
    page = replace_once(page, '<span class="brand-line">Global Status</span><span class="brand-app">App</span>',
                        '<span class="brand-line">%s</span>' % title, "brand")
    page = replace_once(page, '<p class="tag">CESIUM GLOBE // POWER OUTAGES · SCANNERS · JAMMED GPS SIGNALS · ADS-B · CONFLICT TRACKER</p>',
                        '<p class="tag">CESIUM // 3D GLOBE</p>', "tag")
    page = replace_once(page, '<p class="welcome-kicker">GLOBAL STATUS · FIRST LAUNCH</p>',
                        '<p class="welcome-kicker">%s · %s</p>' % (title.upper(), domain.upper()), "kicker")
    wsub = WELCOME_SUBS.get(site["folder"])
    if wsub:
        page = replace_once(
            page,
            '<p class="welcome-sub">Start with a region or the Nuke Simulator, or open a category and choose one layer.</p>',
            '<p class="welcome-sub">%s</p>' % html.escape(wsub),
            "welcome sub",
        )
    page = page.replace('  <link rel="manifest" href="/manifest.webmanifest" />\n', '')

    # The Flat Earth category is not on these sites.
    page = page.replace('<details class="layer-group" id="group-flat-earth" data-layer-group="flat-earth" hidden>',
                        '<details class="layer-group" id="group-flat-earth" data-layer-group="flat-earth" hidden data-site-drop="1">')

    # Site cache string on every ?v= except cesium.css (pinned by a test).
    def rev(m):
        return m.group(0) if m.group(1) == 'href="/cesium.css' else '%s?v=%s"' % (m.group(1), v)
    page = re.sub(r'((?:href|src)="/[^"]+\.(?:js|css))\?v=[^"]+"', rev, page)

    cfg = json.dumps({"groups": groups, "ticker": site["folder"] in TICKER_SITES or site["folder"] in BOARD_SITES,
                           "flat": site["folder"] in FLAT_SITES, "defaultOn": DEFAULT_ON.get(site["folder"], [])}, ensure_ascii=False)
    inject = ('  <script>window.SITE_LAYERS = %s;</script>\n'
              '  <script src="/site-layers.js?v=%s"></script>\n'
              '  <link rel="stylesheet" href="/site-domain.css?v=%s" />\n' % (cfg, v, v))
    page = replace_once(page, "</body>", inject + "</body>", "body end")
    if '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />' not in page:
        raise SystemExit("viewport meta missing")
    if "<div id=\"boot-splash\"" in page:
        raise SystemExit("splash still present")
    return page


def build_base(site):
    dest = os.path.join(OUT, site["folder"])
    if os.path.isdir(dest):
        shutil.rmtree(dest)
    shutil.copytree(BASE, dest)
    index = os.path.join(dest, "index.html")
    with open(index, encoding="utf-8") as fh:
        page = fh.read()
    values = {
        "{{SITE_TITLE}}": html.escape(site["title"]),
        "{{SITE_DOMAIN}}": html.escape(site["domain"]),
        "{{SITE_TITLE_UPPER}}": html.escape(site["title"].upper()),
        "{{SITE_DOMAIN_UPPER}}": html.escape(site["domain"].upper()),
    }
    for token, value in values.items():
        page = page.replace(token, value)
    left = [t for t in TOKENS if t in page]
    if left:
        raise SystemExit("unreplaced tokens in %s: %s" % (index, left))
    with open(index, "w", encoding="utf-8") as fh:
        fh.write(page)
    print("built", os.path.relpath(dest, ROOT), "for", site["domain"])



def build_layers(site, layers):
    folder = site["folder"]
    dest = os.path.join(OUT, folder)
    if os.path.isdir(dest):
        shutil.rmtree(dest)
    shutil.copytree(SRC, dest, ignore=ignore)
    # Bigfoot sighting stories (GS-213) ship only with the Bigfoot site.
    if folder not in BOARD_SITES:
        shutil.rmtree(os.path.join(dest, "layers-data", "bigfoot-stories"), ignore_errors=True)
    # ZIP FREQS scanner data (GS-225) ships only with globalstatus.app staging and sdr-mesh.app.
    if folder not in FREQ_SITES:
        shutil.rmtree(os.path.join(dest, "layers-data", "sdr-freqs"), ignore_errors=True)
    # The domain sites keep their welcome.js exactly as before the ALL FLAT EARTH
    # master switch was removed from globalstatus.app (Will, Dec 16 2026).
    patch_file(os.path.join(dest, "welcome.js"), [
        ('      // No ALL FLAT EARTH master switch (Will, Dec 16 2026).\n      if (g.id === "group-flat-earth") continue;\n',
         '', "keep rail category switch"),
        ('      // No ALL FLAT EARTH master switch (Will, Dec 16 2026).\n      items = (p.id === "flat-earth" ? "" : allPickerButton(p)) + items;\n',
         '      items = allPickerButton(p) + items;\n', "keep picker category switch"),
    ])
    groups = {}
    for row in layers[folder]:
        groups.setdefault(row["group"], []).append(row["name"])
    with open(os.path.join(dest, "index.html"), "w", encoding="utf-8") as fh:
        fh.write(build_index(site, groups))
    for name in ("site-layers.js", "site-domain.css"):
        shutil.copyfile(os.path.join(OVERLAY, "site-filter.js" if name == "site-layers.js" else name), os.path.join(dest, name))
    manifest = {
        "name": site["title"], "short_name": site["title"], "start_url": "/", "scope": "/",
        "display": "standalone", "background_color": "#070b10", "theme_color": "#070b10",
        "icons": [
            {"src": "/icon-192.png?v=20261126h", "sizes": "192x192", "type": "image/png", "purpose": "any"},
            {"src": "/icon-512.png?v=20261126h", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        ],
    }
    with open(os.path.join(dest, "manifest.webmanifest"), "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2)
    if folder not in CRYPTID_SITES:
        drop_cryptids(dest)
    if folder in BOARD_SITES:
        add_board(site, dest)
    if folder in BOARD_SITES:
        drop_feed_panel(dest)
    if folder in SDR_FEED_DROP_SITES:
        drop_sdr_feed_panel(dest)
    if folder in BIBLE_CLEAN_SITES:
        drop_bible_grid_and_feed(dest)
    if folder in BIBLE_FOOTSTEPS_SITES:
        add_bible_footsteps(site, dest)
    if folder in BIBLE_ERAS_SITES:
        add_bible_eras(site, dest)
    if folder in BIBLE_TERRITORIES_SITES:
        add_bible_territories(site, dest)
    if folder in BIBLE_WORLD_KINGDOMS_SITES:
        add_bible_world_kingdoms(site, dest)
    if folder in BIBLE_TIMELINE_SITES:
        add_bible_timeline(site, dest)
    if folder in BIBLE_ATLAS_SITES:
        add_bible_atlas(site, dest)
    if folder in BIBLE_TOOLS_SITES:
        add_bible_tools(site, dest)
    if folder in BIBLE_RELEASE3_SITES:
        add_bible_release3(site, dest)
    if folder in BIBLE_RELEASE4_SITES:
        add_bible_release4(site, dest)
    if folder in BIBLE_RELEASE5_SITES:
        add_bible_release5(site, dest)
    if folder in BIBLE_MIGRATIONS_SITES:
        add_bible_migrations(site, dest)
    if folder == "globalbiblehistory":
        add_bible_pictures(site, dest)
        add_bible_fall_jerusalem(site, dest)
        add_bible_egypt_judges(site, dest)
        add_bible_genesis_context(site, dest)
        add_bible_empires_context(site, dest)
        add_bible_greece_rome_context(site, dest)
        add_bible_church_history(site, dest)
        add_bible_revelation_context(site, dest)
        add_bible_american_missions(site, dest)
        add_bible_law_america(site, dest)
        add_bible_women_of_god(site, dest)
        add_bible_ten_plagues(site, dest)
        add_bible_false_gods(site, dest)
        add_bible_rev12_sky(site, dest)
        add_bible_creation_flood(site, dest)
        add_bible_gospels(site, dest)
        add_bible_life_of_david(site, dest)
        add_bible_silent_years(site, dest)
        add_bible_prophets(site, dest)
        add_bible_job(site, dest)
        add_bible_timeline_nav(site, dest)
    # Grid Tester belongs ONLY on globalstatus.app (Will, Dec 24 2026).
    drop_grid_tester(dest)
    if folder == "globalsims":
        customize_sims_welcome(dest)
        import importlib.util
        spec = importlib.util.spec_from_file_location("sims_web_build", os.path.join(OUT, "globalsims-web", "integrate.py"))
        sims_build = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(sims_build)
        sims_build.add_sims_web(site, dest)
    if folder == "globalbiblehistory":
        customize_bible_regions(dest)
        import importlib.util
        spec = importlib.util.spec_from_file_location("gbh_reader_build", os.path.join(OUT, "bible-reader", "integrate.py"))
        reader_build = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(reader_build)
        reader_build.add_bible_reader(site, dest)
    if folder == "quietearth":
        import importlib.util
        spec = importlib.util.spec_from_file_location("qe_web_build", os.path.join(OUT, "quietearth-web", "integrate.py"))
        qe_build = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(qe_build)
        qe_build.add_quietearth_web(site, dest)
    if folder == "globalwarhistory":
        drop_feed_panel(dest)
        import importlib.util
        spec = importlib.util.spec_from_file_location("war_web_build", os.path.join(OUT, "globalwarhistory-web", "integrate.py"))
        war_build = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(war_build)
        war_build.add_war_web(site, dest)
    if folder == "globalhistory":
        drop_bible_grid_and_feed(dest)
        import importlib.util
        spec = importlib.util.spec_from_file_location("gh_web_build", os.path.join(OUT, "globalhistory-web", "integrate.py"))
        gh_build = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(gh_build)
        gh_build.add_globalhistory_web(site, dest)
    if folder == "globalbigfootsightings":
        import importlib.util
        spec = importlib.util.spec_from_file_location("bf_web_build", os.path.join(OUT, "bigfoot-web", "integrate.py"))
        bf_build = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(bf_build)
        bf_build.add_bigfoot_web(site, dest)
    if folder == "sdr-mesh":
        import importlib.util
        spec = importlib.util.spec_from_file_location("sdrmesh_web_build", os.path.join(OUT, "sdrmesh-web", "integrate.py"))
        sm_build = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(sm_build)
        sm_build.add_sdrmesh_web(site, dest)
    # GS-314 (Will, Dec 26 2026): no opening splash screen; every site opens straight into the globe.
    n = sum(len(v) for v in groups.values())
    print("built", os.path.relpath(dest, ROOT), "for", site["domain"], "-", n, "layers in", len(groups), "categories")


def patch_file(path, edits):
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    for old, new, what in edits:
        text = replace_once(text, old, new, what)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)


def drop_cryptids(dest):
    """Remove the WORLD CRYPTIDS layers (cryptids.js) from a site that does not carry them."""
    shutil.rmtree(os.path.join(dest, "cryptid-pins"))
    for name in ("cryptids.js", "cryptids.css", "cryptids-world.json"):
        os.remove(os.path.join(dest, name))
    index = os.path.join(dest, "index.html")
    with open(index, encoding="utf-8") as fh:
        page = fh.read()
    page, n = re.subn(r'        <button type="button" class="layer" data-layer-toggle="cr[a-z]+"[^\n]*\n'
                      r'        <p class="sw-note" data-cryptid-note="cr[a-z]+" hidden></p>\n', "", page)
    if n < 1:
        raise SystemExit("cryptid rows not found")
    page, n1 = re.subn(r'  <script src="/cryptids\.js\?v=[^"]+"></script>\n', "", page)
    page, n2 = re.subn(r'  <link rel="stylesheet" href="/cryptids\.css\?v=[^"]+" />\n', "", page)
    if n1 != 1 or n2 != 1:
        raise SystemExit("cryptid script/css tags not found")
    with open(index, "w", encoding="utf-8") as fh:
        fh.write(page)
    patch_file(os.path.join(dest, "cesium.js"), [
        ("// WORLD CRYPTIDS (cryptids.js): one static pin layer per Bigfoot-like creature, all off at start.\n", "", "cryptid keys comment"),
        ("for (const key of CRYPTID_KEYS) state.layers[key] = false;\n", "", "cryptid state"),
        ("  if (window.GsaCryptids) {\n    window.GsaCryptids.init({ viewer: () => state.viewer, setCount, fly: (rect) => flyOverview(rect) });\n  }\n", "", "cryptid init"),
        ("    const cryptidHit = window.GsaCryptids && window.GsaCryptids.pick(click.position);\n"
         "    if (cryptidHit) {\n      if (viewer.selectedEntity) viewer.selectedEntity = undefined;\n"
         "      closeMapPopups();\n      showLive(cryptidHit);\n      return;\n    }\n", "", "cryptid click"),
        ("  if (CRYPTID_KEYS.includes(layer) && window.GsaCryptids) {\n    window.GsaCryptids.setActive(layer, state.layers[layer]);\n  }\n", "", "cryptid setLayer"),
        ("  else if (item.cryptid && window.GsaCryptids) {\n    extra = window.GsaCryptids.popupHtml(item, opts);\n  }\n", "", "cryptid card"),
        ("// WORLD CRYPTIDS (cryptids.js): names come from their rows in the LAYERS list.\nfunction cryptidLabel(key) {\n"
         "  const el = document.querySelector('[data-layer-toggle=\"' + key + '\"] .layer-name');\n"
         "  return el ? el.textContent.replace(/\\s+/g, \" \").trim() : key;\n}\n", "", "cryptid label"),
        ('"militiainactive", "ufo", "bigfoot", ...CRYPTID_KEYS];', '"militiainactive", "ufo", "bigfoot"];', "cryptid order"),
        (' || (CRYPTID_KEYS.includes(key) ? cryptidLabel(key) : key)).join(', ' || key).join(', "cryptid mobile label"),
    ])
    with open(os.path.join(dest, "cesium.js"), encoding="utf-8") as fh:
        js = fh.read()
    js2 = re.sub(r'const CRYPTID_KEYS = \[[^\]]*\];\n', "", js, count=1)
    if js2 == js or "CRYPTID" in js2 or "Cryptid" in js2:
        raise SystemExit("cryptid code left in cesium.js")
    with open(os.path.join(dest, "cesium.js"), "w", encoding="utf-8") as fh:
        fh.write(js2)
    # The BIGFOOT SIGHTINGS -> BIGFOOT rename (Will, Dec 16 2026, 9:58 PM CT) is only for
    # globalstatus.app and globalbigfootsightings.app; the other sites keep the old label text.
    patch_file(index, [('<span class="swatch bigfoot"></span> BIGFOOT</span>',
                        '<span class="swatch bigfoot"></span> BIGFOOT SIGHTINGS</span>', "keep old bigfoot label")])
    patch_file(os.path.join(dest, "cesium.js"), [('  bigfoot: "BIGFOOT",\n', '  bigfoot: "BIGFOOT SIGHTINGS",\n', "keep old bigfoot label js")])
    patch_file(os.path.join(dest, "paranormal.js"), [('      kind: "BIGFOOT",\n', '      kind: "BIGFOOT SIGHTINGS",\n', "keep old bigfoot card")])

def drop_feed_panel(dest):
    """globalbigfootsightings only (Will, Dec 16 2026, 10:54 PM CT): no live-feed panel (POWER OUTAGES /
    SCANNERS / TRACKER / HUNGER / EMERGENCIES / AIRCRAFT list) and no LIST button that opens it, on desktop
    or phone. The hidden LIVE RETURNS pane stays in an empty, never-opened .feed-col for the grid code.
    The bottom Bigfoot ticker is untouched. globalstatus/ and the other sites are not changed."""
    path = os.path.join(dest, "index.html")
    page = open(path, encoding="utf-8").read()
    a = page.find('  <aside class="feed-col">\n')
    b = page.find("\n  </aside>\n", a)
    if a < 0 or b < 0 or page.count('<aside class="feed-col">') != 1:
        raise SystemExit("feed panel not found")
    block = page[a:b]
    r0 = block.find('    <div id="returns-pane" hidden>\n')
    if r0 < 0:
        raise SystemExit("returns pane not found in feed panel")
    page = page[:a] + '  <aside class="feed-col" hidden>\n' + block[r0:] + page[b:]
    btn = ('      <button type="button" id="open-list" aria-label="List" title="List"><svg viewBox="0 0 24 24" aria-hidden="true">'
           '<path d="M9 7h11M9 12h11M9 17h11"/><path d="M4.5 7h.01M4.5 12h.01M4.5 17h.01"/></svg></button>\n')
    page = replace_once(page, btn, "", "list button")
    open(path, "w", encoding="utf-8").write(page)
    # cesium.js wires the removed panel's controls directly; guard those lines for this site only,
    # and do not load the panel's feeds (outages, hunger, scanners, tracker) at start.
    patch_file(os.path.join(dest, "cesium.js"), [
        ('  feed.classList.toggle("is-open", openList);', '  if (feed) feed.classList.toggle("is-open", openList);', "panel feed guard"),
        ('  document.getElementById("close-list").addEventListener(', '  (document.getElementById("close-list") || document.createElement("button")).addEventListener(', "close-list guard"),
        ('  document.getElementById("open-list").addEventListener("click", () => {\n    const open = document.querySelector(".feed-col").classList.contains("is-open");',
         '  (document.getElementById("open-list") || document.createElement("button")).addEventListener("click", () => {\n    const open = Boolean(document.querySelector(".feed-col")) && document.querySelector(".feed-col").classList.contains("is-open");', "open-list guard"),
        ('  document.getElementById("outage-filter").addEventListener(', '  (document.getElementById("outage-filter") || document.createElement("input")).addEventListener(', "outage filter guard"),
        ('  document.getElementById("hunger-filter").addEventListener(', '  (document.getElementById("hunger-filter") || document.createElement("input")).addEventListener(', "hunger filter guard"),
        ('  document.getElementById("stream-filter").addEventListener(', '  (document.getElementById("stream-filter") || document.createElement("input")).addEventListener(', "stream filter guard"),
        ('  document.getElementById("conflict-filter").addEventListener(', '  (document.getElementById("conflict-filter") || document.createElement("input")).addEventListener(', "conflict filter guard"),
    ])


def drop_sdr_feed_panel(dest):
    """sdr-mesh only (Will, Dec 22 2026, 5:02 PM CT): no right-side live-feed drawer (POWER OUTAGES /
    SCANNERS / TRACKER / HUNGER / EMERGENCIES / AIRCRAFT list) and no LIST button that opens it, on desktop
    or phone. The CLOSE button and the LIVE RETURNS pane stay in .feed-col so GRID TESTER results still
    open there. The drawer-only startup/background fetches (power outages incl. the 10-minute refresh,
    hunger, conflict tracker, and the aircraft feed behind the AIRCRAFT / EMERGENCIES tabs) are not
    loaded. /api/streams is loaded at start: the SCANNERS map layer on sdr-mesh.app is drawn from it. /api/feeds stays: it is the GLOBAL JAMMED GPS SIGNALS layer. globalstatus/ and the other sites
    are not changed."""
    path = os.path.join(dest, "index.html")
    page = open(path, encoding="utf-8").read()
    a = page.find('  <aside class="feed-col">\n')
    b = page.find("\n  </aside>\n", a)
    if a < 0 or b < 0 or page.count('<aside class="feed-col">') != 1:
        raise SystemExit("feed panel not found")
    block = page[a:b]
    r0 = block.find('    <div id="returns-pane" hidden>\n')
    close_btn = '    <button type="button" class="drawer-close" id="close-list">CLOSE</button>\n'
    if r0 < 0 or close_btn not in block or 'id="feed-title"' not in block:
        raise SystemExit("returns pane / close button not found in feed panel")
    # Keep an (invisible) #feed-title: setFeedMode writes to it, e.g. when a SCANNERS pin is clicked.
    keep = ('  <aside class="feed-col">\n' + close_btn
            + '    <span id="feed-title" hidden>LIVE RETURNS</span>\n' + block[r0:])
    page = page[:a] + keep + page[b:]
    btn = ('      <button type="button" id="open-list" aria-label="List" title="List"><svg viewBox="0 0 24 24" aria-hidden="true">'
           '<path d="M9 7h11M9 12h11M9 17h11"/><path d="M4.5 7h.01M4.5 12h.01M4.5 17h.01"/></svg></button>\n')
    page = replace_once(page, btn, "", "list button")
    open(path, "w", encoding="utf-8").write(page)
    patch_file(os.path.join(dest, "cesium.js"), [
        ('  document.getElementById("open-list").addEventListener("click", () => {\n    const open = document.querySelector(".feed-col").classList.contains("is-open");',
         '  (document.getElementById("open-list") || document.createElement("button")).addEventListener("click", () => {\n    const open = Boolean(document.querySelector(".feed-col")) && document.querySelector(".feed-col").classList.contains("is-open");', "open-list guard"),
        ('  document.getElementById("outage-filter").addEventListener(', '  (document.getElementById("outage-filter") || document.createElement("input")).addEventListener(', "outage filter guard"),
        ('  document.getElementById("hunger-filter").addEventListener(', '  (document.getElementById("hunger-filter") || document.createElement("input")).addEventListener(', "hunger filter guard"),
        ('  document.getElementById("stream-filter").addEventListener(', '  (document.getElementById("stream-filter") || document.createElement("input")).addEventListener(', "stream filter guard"),
        ('  document.getElementById("conflict-filter").addEventListener(', '  (document.getElementById("conflict-filter") || document.createElement("input")).addEventListener(', "conflict filter guard"),
        # GS-232 gates the boot loads by SITE_LAYERS group: sdr-mesh keeps power-comms (so outages +
        # the 10-minute outage refresh ran), space (so pollLiveFeeds = jamming + aircraft ran) and
        # transportation (so the 45 s aircraft refresh ran). None of those layers is on sdr-mesh.app.
        ('    if (_hasGrp("power-comms")) bootTasks.push(loadOutages());\n', '', "startup outages load"),
        ('    if (!_sg || _hasGrp("emergency") || _hasGrp("natural-disasters") || _hasGrp("floods-water") || _hasGrp("weather") || _hasGrp("space")) bootTasks.push(pollLiveFeeds());\n',
         '    if (!_sg || _hasGrp("emergency") || _hasGrp("natural-disasters") || _hasGrp("floods-water") || _hasGrp("weather") || _hasGrp("space")) bootTasks.push(pollJamming());\n', "startup aircraft load"),
        ('      setInterval(() => {\n        if (!document.hidden) pollAircraft().catch((error) => statusLive(error.message || String(error)));\n      }, 45000);\n',
         '', "aircraft refresh for drawer tabs"),
        ('        loadOutages().catch((error) => statusLive(error.message || String(error)));\n', '', "outage refresh"),
        # SCANNERS is a kept map layer on sdr-mesh.app and /api/streams is only loaded at boot (GS-232
        # tied that to the livecams group, which sdr-mesh does not have), so load it here.
        ('    if (_hasGrp("livecams")) bootTasks.push(loadStreams());\n',
         '    bootTasks.push(loadStreams()); // sdr-mesh: SCANNERS map layer pins (sites/build.py)\n', "scanners layer load"),
    ])


def drop_bible_grid_and_feed(dest):
    """globalbiblehistory only (Will, Dec 24 2026 9:25 AM CT): remove the GRID TESTER card from the
    Layers menu, and remove the right-side live-feed drawer (POWER OUTAGES / SCANNERS / TRACKER /
    HUNGER / EMERGENCIES / AIRCRAFT) together with its LIST button, on desktop and phone. The drawer
    markup is dropped entirely (nothing on this site opens it once GRID TESTER is gone); cesium.js
    references to the removed controls are guarded. Other sites are not changed."""
    path = os.path.join(dest, "index.html")
    page = open(path, encoding="utf-8").read()
    a = page.find('  <aside class="feed-col">\n')
    b = page.find("\n  </aside>\n", a)
    if a < 0 or b < 0 or page.count('<aside class="feed-col">') != 1:
        raise SystemExit("feed panel not found")
    block = page[a:b]
    r0 = block.find('    <div id="returns-pane" hidden>\n')
    if r0 < 0:
        raise SystemExit("returns pane not found in feed panel")
    # Keep an invisible, never-opened .feed-col holding the hidden LIVE RETURNS pane (the grid code
    # writes into #feed) plus a hidden #feed-title (setFeedMode writes to it), like bigfoot.
    page = page[:a] + ('  <aside class="feed-col" hidden>\n    <span id="feed-title" hidden>LIVE RETURNS</span>\n'
                       + block[r0:]) + page[b:]
    btn = ('      <button type="button" id="open-list" aria-label="List" title="List"><svg viewBox="0 0 24 24" aria-hidden="true">'
           '<path d="M9 7h11M9 12h11M9 17h11"/><path d="M4.5 7h.01M4.5 12h.01M4.5 17h.01"/></svg></button>\n')
    page = replace_once(page, btn, "", "list button")
    open(path, "w", encoding="utf-8").write(page)
    patch_file(os.path.join(dest, "cesium.js"), [
        ('  feed.classList.toggle("is-open", openList);',
         '  if (feed) feed.classList.toggle("is-open", openList);', "panel feed guard"),
        ('  document.getElementById("close-list").addEventListener(',
         '  (document.getElementById("close-list") || document.createElement("button")).addEventListener(', "close-list guard"),
        ('  document.getElementById("open-list").addEventListener("click", () => {\n    const open = document.querySelector(".feed-col").classList.contains("is-open");',
         '  (document.getElementById("open-list") || document.createElement("button")).addEventListener("click", () => {\n    const open = Boolean(document.querySelector(".feed-col")) && document.querySelector(".feed-col").classList.contains("is-open");', "open-list guard"),
        ('  document.getElementById("outage-filter").addEventListener(',
         '  (document.getElementById("outage-filter") || document.createElement("input")).addEventListener(', "outage filter guard"),
        ('  document.getElementById("hunger-filter").addEventListener(',
         '  (document.getElementById("hunger-filter") || document.createElement("input")).addEventListener(', "hunger filter guard"),
        ('  document.getElementById("stream-filter").addEventListener(',
         '  (document.getElementById("stream-filter") || document.createElement("input")).addEventListener(', "stream filter guard"),
        ('  document.getElementById("conflict-filter").addEventListener(',
         '  (document.getElementById("conflict-filter") || document.createElement("input")).addEventListener(', "conflict filter guard"),
        ('  document.querySelector(".feed-col").append(pane);',
         '  (document.querySelector(".feed-col") || document.body).append(pane);', "returns pane guard"),
        ('  document.getElementById("open-grid-results").addEventListener(',
         '  (document.getElementById("open-grid-results") || document.createElement("button")).addEventListener(', "grid results guard"),
        ('  document.getElementById("close-grid-results").addEventListener(',
         '  (document.getElementById("close-grid-results") || document.createElement("button")).addEventListener(', "grid results close guard"),
    ])
    # GRID TESTER row removal is handled globally for all satellite sites by drop_grid_tester(dest).


def add_bible_footsteps(site, dest):
    """BIBLICAL FOOTSTEPS -> JESUS layer, globalbiblehistory only (sites/bible-footsteps/). The script
    adds the category and layer to the extra-layers registry before extra-layers.js builds the
    sidebar; welcome.js gets the category in its Layers menu list. No links anywhere."""
    v = site["v"]
    for name in ("biblical-footsteps.js", "biblical-footsteps.css"):
        shutil.copyfile(os.path.join(BIBLE_FOOTSTEPS_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/biblical-footsteps.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "biblical footsteps script"),
        ("</head>", '  <link rel="stylesheet" href="/biblical-footsteps.css?v=%s" />\n</head>' % v, "biblical footsteps css"),
    ])
    patch_file(os.path.join(dest, "welcome.js"), [
        ('    { id: "history", group: "group-history-archaeology",',
         '    { id: "biblical-footsteps", group: "group-biblical-footsteps", title: "5 BC – AD 33 · Life of Jesus", sub: "Places from the life and ministry of Jesus, with historical dates and Scripture", view: [34.0, 29.8, 36.2, 33.6], icon: I.column },\n'
         '    { id: "history", group: "group-history-archaeology",',
         "biblical footsteps category"),
    ])


def add_bible_eras(site, dest):
    """Dated Biblical era categories and layers, globalbiblehistory only (sites/bible-eras/). The script
    loads after biblical-footsteps.js and before extra-layers.js, moves the Exodus layer into the
    1500-1050 BC category, and puts the six date categories in chronological order in the Layers menu.
    No links anywhere."""
    v = site["v"]
    for name in ("bible-eras.js", "bible-eras.css"):
        shutil.copyfile(os.path.join(BIBLE_ERAS_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-eras.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible eras script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-eras.css?v=%s" />\n</head>' % v, "bible eras css"),
    ])
    col = 'view: [33.0, 29.0, 37.0, 34.0], icon: I.column },\n'
    patch_file(os.path.join(dest, "welcome.js"), [
        ('    { id: "biblical-footsteps", group: "group-biblical-footsteps",',
         '    { id: "bible-era-0", group: "group-bible-era-0", title: "c. 4000\u20132100 BC \u00b7 Creation, Flood & Babel", sub: "Creation, Eden, early rivers, Noah\'s Flood, Babel and the Table of Nations", ' + col +
         '    { id: "bible-era-1", group: "group-bible-era-1", title: "2100\u20131500 BC \u00b7 Patriarchs & Egypt", sub: "Abraham, Isaac, Jacob and Joseph, c. 2100\u20131500 BC", ' + col +
         '    { id: "bible-era-2", group: "group-bible-era-2", title: "1500\u20131050 BC \u00b7 Exodus, Conquest & Judges", sub: "The Exodus, Joshua\'s conquest, the twelve tribes, the Judges, Ruth and Samuel", ' + col +
         '    { id: "bible-era-3", group: "group-bible-era-3", title: "1050\u2013930 BC \u00b7 United Kingdom", sub: "Kings Saul, David and Solomon", ' + col +
         '    { id: "bible-era-4", group: "group-bible-era-4", title: "930\u2013586 BC \u00b7 Divided Kingdom & Exile", sub: "Elijah and Elisha, the divided kingdom, Assyrian and Babylonian invasions", ' + col +
         '    { id: "bible-era-5", group: "group-bible-era-5", title: "586\u20135 BC \u00b7 Return, Empires & Maccabees", sub: "Return from Exile (Ezra, Nehemiah & Esther), Biblical World Empires, Maccabees and Israel under Herod", ' + col +
         '    { id: "biblical-footsteps", group: "group-biblical-footsteps",',
         "bible era categories before Jesus"),
    ])
    # Early Church category right after the Life of Jesus category.
    path = os.path.join(dest, "welcome.js")
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    a = text.find('    { id: "biblical-footsteps", group: "group-biblical-footsteps",')
    b = text.find("\n", a) + 1
    if a < 0 or b <= 0:
        raise SystemExit("missing Life of Jesus category")
    text = text[:b] + '    { id: "bible-era-6", group: "group-bible-era-6", title: "AD 30 \u2013 AD 100 \u00b7 Early Church & Revelation", sub: "Peter and the apostles, Paul\'s missionary journeys, the seven churches of Revelation", ' + col + text[b:]
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)


def add_bible_territories(site, dest):
    """Color-coded 3D globe Biblical territory polygon layers, globalbiblehistory only
    (sites/bible-territories/). Loads after bible-eras.js and before bible-timeline.js and
    extra-layers.js so the timeline can play Pins, Territories, or Both. No links anywhere."""
    v = site["v"]
    for name in ("bible-territories.js", "bible-territories.css"):
        shutil.copyfile(os.path.join(BIBLE_TERRITORIES_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-territories.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible territories script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-territories.css?v=%s" />\n</head>' % v, "bible territories css"),
    ])



def add_bible_world_kingdoms(site, dest):
    """Whole-world ancient kingdom territory polygon layers, globalbiblehistory only
    (sites/bible-world-kingdoms/). Loads after bible-territories.js and before bible-timeline.js
    so the timeline can drape shifting whole-world borders beneath Biblical territories. No links."""
    v = site["v"]
    for name in ("bible-world-kingdoms.js", "bible-world-kingdoms.css"):
        shutil.copyfile(os.path.join(BIBLE_WORLD_KINGDOMS_DIR, name), os.path.join(dest, name))
    data_src = os.path.join(BIBLE_WORLD_KINGDOMS_DIR, "data")
    data_dst = os.path.join(dest, "bible-world-kingdoms", "data")
    if os.path.isdir(data_dst):
        shutil.rmtree(data_dst)
    shutil.copytree(data_src, data_dst)
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-world-kingdoms.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible world kingdoms script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-world-kingdoms.css?v=%s" />\n</head>' % v, "bible world kingdoms css"),
    ])

def add_bible_timeline(site, dest):
    """Bible Timeline chronological player layer, globalbiblehistory only (sites/bible-timeline/).
    Loads after bible-eras.js and before extra-layers.js, adding the Bible Timeline category right
    above the six dated Biblical era categories. No links anywhere."""
    v = site["v"]
    for name in ("bible-timeline.js", "bible-timeline.css"):
        shutil.copyfile(os.path.join(BIBLE_TIMELINE_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-timeline.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible timeline script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-timeline.css?v=%s" />\n</head>' % v, "bible timeline css"),
    ])
    patch_file(os.path.join(dest, "welcome.js"), [
        ('    { id: "bible-era-0", group: "group-bible-era-0",',
         '    { id: "bible-timeline", group: "group-bible-timeline", title: "Bible Timeline", sub: "Play all dated Biblical pins in chronological order from oldest to newest", view: [33.0, 29.0, 37.0, 34.0], icon: I.column },\n'
         '    { id: "bible-era-0", group: "group-bible-era-0",',
         "bible timeline category"),
    ])



def add_bible_atlas(site, dest):
    """OpenBible dated gazetteer, Book & Chapter Explorer, Event-Type layers, Journeys, Roads,
    Waters, and Promised Land Covenant Boundaries — globalbiblehistory only (sites/bible-atlas/).
    Loads after bible-timeline.js and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-atlas.js", "bible-atlas.css"):
        shutil.copyfile(os.path.join(BIBLE_ATLAS_DIR, name), os.path.join(dest, name))
    data_src = os.path.join(BIBLE_ATLAS_DIR, "data")
    data_dst = os.path.join(dest, "bible-atlas", "data")
    if os.path.isdir(data_dst):
        shutil.rmtree(data_dst)
    shutil.copytree(data_src, data_dst)
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-atlas.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible atlas script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-atlas.css?v=%s" />\n</head>' % v, "bible atlas css"),
    ])
    patch_file(os.path.join(dest, "welcome.js"), [
        ('    { id: "bible-era-0", group: "group-bible-era-0",',
         '    { id: "bible-geography", group: "group-bible-geography", title: "Bible Atlas \u00b7 Gazetteer, Roads, Waters & Borders", sub: "1,335 dated Bible places with confidence scores, Book & Chapter Explorer, ancient roads, rivers & covenant boundaries", view: [33.0, 29.0, 37.0, 34.0], icon: I.column },\n'
         '    { id: "bible-events", group: "group-bible-events", title: "Biblical Events by Type", sub: "Dated Parables, Covenants, Prophecies, Visions & Dreams, Divine Judgments, OT Miracles & Expanded Battles", view: [33.0, 29.0, 37.0, 34.0], icon: I.column },\n'
         '    { id: "bible-era-0", group: "group-bible-era-0",',
         "bible atlas categories"),
    ])


def add_bible_tools(site, dest):
    """Interactive Bible Study Tools & Timelines (Release 2) — globalbiblehistory only (sites/bible-tools/).
    Loads after bible-atlas.js and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("family-trees.js", "family-trees.css", "bible-tools.js", "bible-tools.css"):
        shutil.copyfile(os.path.join(BIBLE_TOOLS_DIR, name), os.path.join(dest, name))
    data_src = os.path.join(BIBLE_TOOLS_DIR, "data")
    data_dst = os.path.join(dest, "bible-tools", "data")
    if os.path.isdir(data_dst):
        shutil.rmtree(data_dst)
    shutil.copytree(data_src, data_dst)
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         ('  <script src="/family-trees.js?v=%s"></script>\n  <script src="/bible-tools.js?v=%s"></script>\n  <script src="/extra-layers.js?' % (v, v)),
         "bible tools script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-tools.css?v=%s" />\n  <link rel="stylesheet" href="/family-trees.css?v=%s" />\n</head>' % (v, v), "bible tools css"),
    ])
    patch_file(os.path.join(dest, "welcome.js"), [
        ('    { id: "bible-geography", group: "group-bible-geography",',
         '    { id: "bible-study-tools", group: "group-bible-study-tools", title: "Bible Study Tools & Timelines", sub: "Kings & Prophets synchronism, Parallel Bible & World History timeline, Genealogy & Lifespans, Distance & Elevation, Smart Search & Guided Stories", view: [33.0, 29.0, 37.0, 34.0], icon: I.column },\n'
         '    { id: "bible-geography", group: "group-bible-geography",',
         "bible study tools category"),
    ])


def add_bible_release3(site, dest):
    """Archaeology, Languages, Early Church, KJV Reader, Map Builder & Weights/Feasts (Release 3) — globalbiblehistory only.
    Loads after bible-tools.js and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-release3.js", "bible-release3.css"):
        shutil.copyfile(os.path.join(BIBLE_RELEASE3_DIR, name), os.path.join(dest, name))
    data_src = os.path.join(BIBLE_RELEASE3_DIR, "data")
    data_dst = os.path.join(dest, "bible-release3", "data")
    if os.path.isdir(data_dst):
        shutil.rmtree(data_dst)
    shutil.copytree(data_src, data_dst)
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-release3.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible release3 script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-release3.css?v=%s" />\n</head>' % v, "bible release3 css"),
    ])
    patch_file(os.path.join(dest, "welcome.js"), [
        ('    { id: "bible-geography", group: "group-bible-geography",',
         '    { id: "bible-archaeology", group: "group-bible-archaeology", title: "Archaeology, Languages & Church History", sub: "30 Biblical archaeology finds, Table of Nations (Gen 10), Hebrew/Aramaic/Greek, Natural Events, Early Church Councils & Manuscripts", view: [28.0, 25.0, 46.0, 42.0], icon: I.column },\n'
         '    { id: "bible-geography", group: "group-bible-geography",',
         "bible archaeology category"),
    ])


def drop_grid_tester(dest):
    """Remove GRID TESTER card from welcome modal on ALL satellite sites (Will, Dec 24 2026).
    Grid Tester belongs ONLY on globalstatus.app."""
    wpath = os.path.join(dest, "welcome.js")
    text = open(wpath, encoding="utf-8").read()
    target = '    var gridRow = \'<button type="button" class="welcome-row" data-welcome-grid="1">\' +'
    if target in text:
        patch_file(wpath, [
            (target,
             '    var gridRow = \'\'; // satellite site: GRID TESTER belongs only on globalstatus.app\n    var gridRowUnused = \'<button type="button" class="welcome-row" data-welcome-grid="1">\' +',
             "drop grid tester row"),
        ])
    elif 'data-welcome-grid="1"' in text:
        # Handle sites (like globalbigfootsightings) that already prepend/wrap gridRow
        text2 = text.replace('list.innerHTML = regions + simRow + sdrRow + communityRow + gridRow + filter',
                             'list.innerHTML = regions + simRow + sdrRow + communityRow + filter')
        if text2 == text:
            raise SystemExit("gridRow still present in %s" % wpath)
        open(wpath, "w", encoding="utf-8").write(text2)


def customize_sims_welcome(dest):
    """globalsims.app only (Will, Dec 24 2026): change Search all layers -> Search all simulators."""
    patch_file(os.path.join(dest, "welcome.js"), [
        ('placeholder="Search all layers" aria-label="Search all layers"',
         'placeholder="Search all simulators" aria-label="Search all simulators"',
         "sims search placeholder"),
    ])


def customize_bible_regions(dest):
    """globalbiblehistory.app only (Will, Dec 24 2026): replace modern REGIONS with Biblical Regions."""
    old_regions = (
        '  var REGIONS = [\n'
        '    { id: "global", name: "Global", rect: VIEW_WORLD },\n'
        '    { id: "americas", name: "Americas", rect: [-170, -56, -30, 75] },\n'
        '    { id: "europe", name: "Europe", rect: [-25, 34, 45, 72] },\n'
        '    { id: "mena", name: "MENA", rect: [-18, 12, 63, 43] },\n'
        '    { id: "asia", name: "Asia", rect: [60, -12, 155, 75] },\n'
        '    { id: "africa", name: "Africa", rect: [-20, -36, 52, 38] },\n'
        '    { id: "oceania", name: "Oceania", rect: [110, -48, 180, 5] },\n'
        '    { id: "latin-america", name: "Latin America", rect: [-118, -56, -34, 33] },\n'
        '  ];'
    )
    new_regions = (
        '  var REGIONS = [\n'
        '    { id: "biblical-world", name: "Biblical World", rect: [10.0, 22.0, 50.0, 44.0] },\n'
        '    { id: "holy-land", name: "Holy Land / Israel", rect: [33.8, 29.4, 36.4, 33.6] },\n'
        '    { id: "jerusalem-judea", name: "Jerusalem & Judea", rect: [34.6, 31.3, 35.6, 32.1] },\n'
        '    { id: "galilee", name: "Galilee", rect: [35.0, 32.4, 35.9, 33.3] },\n'
        '    { id: "egypt-sinai", name: "Egypt & Sinai", rect: [29.0, 25.0, 35.5, 31.8] },\n'
        '    { id: "mesopotamia", name: "Mesopotamia & Babylon", rect: [38.0, 29.5, 48.5, 37.8] },\n'
        '    { id: "asia-minor", name: "Asia Minor", rect: [26.0, 36.0, 37.0, 41.8] },\n'
        '    { id: "greece-rome", name: "Greece & Rome", rect: [11.0, 35.5, 26.5, 43.0] },\n'
        '  ];'
    )
    patch_file(os.path.join(dest, "welcome.js"), [
        (old_regions, new_regions, "biblical regions list"),
        ('<p class="welcome-section">REGIONS</p><div class="welcome-regions" role="group" aria-label="Map regions">',
         '<p class="welcome-section">BIBLICAL REGIONS</p><div class="welcome-regions" role="group" aria-label="Biblical regions">',
         "biblical regions heading"),
    ])


def add_bible_release4(site, dest):
    """3D Biblical Architecture, Cross-Reference Arcs, Prophecy Fly-Between, Ancient Sky View,
    Bible Geography Quiz & Climate/Seasons (Release 4) — globalbiblehistory only.
    Loads after bible-release3.js and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-release4.js", "bible-release4.css"):
        shutil.copyfile(os.path.join(BIBLE_RELEASE4_DIR, name), os.path.join(dest, name))
    data_src = os.path.join(BIBLE_RELEASE4_DIR, "data")
    data_dst = os.path.join(dest, "bible-release4", "data")
    if os.path.isdir(data_dst):
        shutil.rmtree(data_dst)
    shutil.copytree(data_src, data_dst)
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-release4.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible release4 script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-release4.css?v=%s" />\n</head>' % v, "bible release4 css"),
    ])
    patch_file(os.path.join(dest, "welcome.js"), [
        ('sub: "30 Biblical archaeology finds, Table of Nations (Gen 10), Hebrew/Aramaic/Greek, Natural Events, Early Church Councils & Manuscripts"',
         'sub: "3D Temples & Tabernacle, 30 Archaeology Finds, Table of Nations, Languages, Natural Events, Climate/Seasons & Early Church"',
         "bible archaeology sub update"),
    ])


def add_bible_release5(site, dest):
    """Prophecy (Nebuchadnezzar's Kingdoms -> Medieval Christendom, 7 Churches by Era), Competing Exodus Routes,
    Animated Biblical Battles & Bonus Atlas (Release 5) — globalbiblehistory only.
    Loads after bible-release4.js and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-release5.js", "bible-release5.css", "church-ages.js", "church-ages.css"):
        shutil.copyfile(os.path.join(BIBLE_RELEASE5_DIR, name), os.path.join(dest, name))
    data_src = os.path.join(BIBLE_RELEASE5_DIR, "data")
    data_dst = os.path.join(dest, "bible-release5", "data")
    if os.path.isdir(data_dst):
        shutil.rmtree(data_dst)
    shutil.copytree(data_src, data_dst)
    img_src = os.path.join(BIBLE_RELEASE5_DIR, "img")
    img_dst = os.path.join(dest, "bible-release5", "img")
    if os.path.isdir(img_dst):
        shutil.rmtree(img_dst)
    if os.path.isdir(img_src):
        shutil.copytree(img_src, img_dst)
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/church-ages.js?v=%(v)s"></script><script src="/bible-release5.js?v=%(v)s"></script>\n  <script src="/extra-layers.js?' % {'v': v},
         "bible release5 script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-release5.css?v=%s" /><link rel="stylesheet" href="/church-ages.css?v=%s" />\n</head>' % (v, v), "bible release5 css"),
    ])
    patch_file(os.path.join(dest, "welcome.js"), [
        ('    { id: "bible-study-tools", group: "group-bible-study-tools",',
         '    { id: "bible-prophecy", group: "group-bible-prophecy", title: "Prophecy", sub: "Kingdoms of Prophecy in Daniel & Revelation with an interactive statue, timeline & two views to compare, plus the 1,260 Prophecy and Seven Churches: Historical Cities & Church Ages", view: [8.0, 26.0, 56.0, 52.0], icon: I.column },\n'
         '    { id: "bible-study-tools", group: "group-bible-study-tools",',
         "bible prophecy welcome category"),
    ])


def add_bible_migrations(site, dest):
    """Tribe Migrations & Heraldry layer (all 13 tribal houses with side-by-side Tribal Heraldry
    & Country Coats of Arms, plus placement in 930-586 BC Divided Kingdom & Exile) — globalbiblehistory only.
    Loads after bible-release5.js and before extra-layers.js. All images hosted locally; zero outbound links."""
    v = site["v"]
    for name in ("bible-migrations.js", "bible-migrations.css", "bible-migrations-timeline.js", "bible-migrations-timeline.css"):
        shutil.copyfile(os.path.join(BIBLE_MIGRATIONS_DIR, name), os.path.join(dest, name))
    img_src = os.path.join(BIBLE_MIGRATIONS_DIR, "img")
    img_dst = os.path.join(dest, "bible-migrations", "img")
    if os.path.isdir(img_dst):
        shutil.rmtree(img_dst)
    shutil.copytree(img_src, img_dst)
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-migrations.js?v=%s"></script>\n  <script src="/bible-migrations-timeline.js?v=%s"></script>\n  <script src="/extra-layers.js?' % (v, v),
         "bible migrations script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-migrations.css?v=%s" />\n  <link rel="stylesheet" href="/bible-migrations-timeline.css?v=%s" />\n</head>' % (v, v), "bible migrations css"),
    ])
    patch_file(os.path.join(dest, "welcome.js"), [
        ('    { id: "bible-prophecy", group: "group-bible-prophecy",',
         '    { id: "bible-migrations", group: "group-bible-migrations", title: "Tribe Migrations & Heraldry", sub: "12 Tribes Assyrian Exile (740\u2013722 BC) & Mediterranean routes with side-by-side Tribal & Country Coats of Arms", view: [-15.0, 28.0, 48.0, 65.0], icon: I.column },\n'
         '    { id: "bible-prophecy", group: "group-bible-prophecy",',
         "bible migrations welcome category"),
    ])


BIBLE_FALL_JERUSALEM_DIR = os.path.join(OUT, "bible-fall-jerusalem")


def add_bible_fall_jerusalem(site, dest):
    """Fall of Jerusalem & First Jewish-Roman War (AD 64-70) map layer + Play Timeline (GS-275),
    globalbiblehistory only. Loads after bible-migrations and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-fall-jerusalem.js", "bible-fall-jerusalem.css", "bible-fall-jerusalem-timeline.js", "bible-fall-jerusalem-timeline.css",
                "sky-sign-chariots-ad66.jpg", "sky-sign-sword-star-ad66.jpg"):
        shutil.copyfile(os.path.join(BIBLE_FALL_JERUSALEM_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-fall-jerusalem.js?v=%s"></script>\n  <script src="/bible-fall-jerusalem-timeline.js?v=%s"></script>\n  <script src="/extra-layers.js?' % (v, v),
         "bible fall jerusalem script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-fall-jerusalem.css?v=%s" />\n  <link rel="stylesheet" href="/bible-fall-jerusalem-timeline.css?v=%s" />\n</head>' % (v, v), "bible fall jerusalem css"),
    ])


BIBLE_EGYPT_JUDGES_DIR = os.path.join(OUT, "bible-egypt-judges")


def add_bible_egypt_judges(site, dest):
    """Step 1 (GS-276), globalbiblehistory only: Joseph & the Hyksos Pharaohs (2100-1500 BC),
    Israel's Slavery & the 18th Dynasty Exodus and Egypt, Hittites & the Judges World (1500-1050 BC).
    Loads after bible-fall-jerusalem and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-egypt-judges.js", "bible-egypt-judges.css"):
        shutil.copyfile(os.path.join(BIBLE_EGYPT_JUDGES_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-egypt-judges.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible egypt judges script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-egypt-judges.css?v=%s" />\n</head>' % v, "bible egypt judges css"),
    ])



BIBLE_GENESIS_CONTEXT_DIR = os.path.join(OUT, "bible-genesis-context")


def add_bible_genesis_context(site, dest):
    """Step 2 (GS-278), globalbiblehistory only: Ancient Near East & Genesis Context (c. 4000-1750 BC)
    in c. 4000-2100 BC Creation, Flood & Babel. Loads after bible-egypt-judges and before extra-layers.js.
    Zero outbound links."""
    v = site["v"]
    for name in ("bible-genesis-context.js", "bible-genesis-context.css"):
        shutil.copyfile(os.path.join(BIBLE_GENESIS_CONTEXT_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-genesis-context.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible genesis context script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-genesis-context.css?v=%s" />\n</head>' % v, "bible genesis context css"),
    ])

BIBLE_EMPIRES_CONTEXT_DIR = os.path.join(OUT, "bible-empires-context")


def add_bible_empires_context(site, dest):
    """Step 3 (GS-279), globalbiblehistory only: Assyrian Empire & Fall of Samaria and Babylonian Exile &
    Fall of Jerusalem (930-586 BC Divided Kingdom & Exile), and Persian Empire, Cyrus & Return from Exile
    (586-5 BC Return, Empires & Maccabees). Loads after bible-genesis-context and before extra-layers.js.
    Zero outbound links."""
    v = site["v"]
    for name in ("bible-empires-context.js", "bible-empires-context.css"):
        shutil.copyfile(os.path.join(BIBLE_EMPIRES_CONTEXT_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-empires-context.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible empires context script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-empires-context.css?v=%s" />\n</head>' % v, "bible empires context css"),
    ])

BIBLE_GREECE_ROME_CONTEXT_DIR = os.path.join(OUT, "bible-greece-rome-context")


def add_bible_greece_rome_context(site, dest):
    """Step 4 (GS-280), globalbiblehistory only: Alexander, Septuagint & Intertestamental Judea
    (586-5 BC Return, Empires & Maccabees), Herod the Great & Roman Judea (5 BC - AD 33 Life of Jesus), and
    Rome, Paul & Nero's Persecution (AD 30 - AD 100 Early Church & Revelation). Loads after
    bible-empires-context and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-greece-rome-context.js", "bible-greece-rome-context.css"):
        shutil.copyfile(os.path.join(BIBLE_GREECE_ROME_CONTEXT_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-greece-rome-context.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible greece rome context script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-greece-rome-context.css?v=%s" />\n</head>' % v, "bible greece rome context css"),
    ])

BIBLE_CHURCH_HISTORY_DIR = os.path.join(OUT, "bible-church-history")


def add_bible_church_history(site, dest):
    """Step 5 (GS-281), globalbiblehistory only: the AD 100 - Present Church History category
    (bible-era-7) right after AD 30 - AD 100 Early Church & Revelation, with Early Church, Fathers & Councils;
    Medieval Church, Monasteries & Pre-Reformers; Reformation, Awakenings & Global Missions; and Modern Church,
    Bible Translation & Israel. Loads after bible-greece-rome-context and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-church-history.js", "bible-church-history.css", "bible-church-history-timeline.js", "bible-church-history-timeline.css"):
        shutil.copyfile(os.path.join(BIBLE_CHURCH_HISTORY_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-church-history.js?v=%s"></script>\n  <script src="/bible-church-history-timeline.js?v=%s"></script>\n  <script src="/extra-layers.js?' % (v, v),
         "bible church history script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-church-history.css?v=%s" />\n  <link rel="stylesheet" href="/bible-church-history-timeline.css?v=%s" />\n</head>' % (v, v), "bible church history css"),
    ])
    # Church History category right after the Early Church & Revelation category.
    path = os.path.join(dest, "welcome.js")
    with open(path, encoding="utf-8") as fh:
        text = fh.read()
    a = text.find('    { id: "bible-era-6", group: "group-bible-era-6",')
    b = text.find("\n", a) + 1
    if a < 0 or b <= 0:
        raise SystemExit("missing Early Church category")
    col = 'view: [33.0, 29.0, 37.0, 34.0], icon: I.column },\n'
    text = text[:b] + '    { id: "bible-era-7", group: "group-bible-era-7", title: "AD 100 – Present · Church History", sub: "Post-apostolic church, councils, medieval pre-reformers, Reformation, awakenings, global missions & modern Bible history (AD 100–Present)", ' + col + text[b:]
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(text)


BIBLE_REVELATION_CONTEXT_DIR = os.path.join(OUT, "bible-revelation-context")


def add_bible_revelation_context(site, dest):
    """Revelation additions (GS-284), globalbiblehistory only: Revelation & First-Century Context
    (AD 65-96) under AD 30 - AD 100 Early Church & Revelation (bible-era-6), with the Patmos Nero vs. Domitian
    date comparison. Loads after bible-church-history and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-revelation-context.js", "bible-revelation-context.css"):
        shutil.copyfile(os.path.join(BIBLE_REVELATION_CONTEXT_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-revelation-context.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible revelation context script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-revelation-context.css?v=%s" />\n</head>' % v, "bible revelation context css"),
    ])


BIBLE_AMERICAN_MISSIONS_DIR = os.path.join(OUT, "bible-american-missions")


def add_bible_american_missions(site, dest):
    """Item 5 (GS-291), globalbiblehistory only: American & Frontier Missions (1607-1900)
    under AD 100 - Present Church History (bible-era-7), 16 dated pins and the Oregon Trail / Whitman &
    Spalding Frontier Mission Route (1836). Loads after bible-revelation-context and before extra-layers.js.
    Zero outbound links."""
    v = site["v"]
    for name in ("bible-american-missions.js", "bible-american-missions.css"):
        shutil.copyfile(os.path.join(BIBLE_AMERICAN_MISSIONS_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-american-missions.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible american missions script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-american-missions.css?v=%s" />\n</head>' % v, "bible american missions css"),
    ])


BIBLE_WOMEN_OF_GOD_DIR = os.path.join(OUT, "bible-women-of-god")


def add_bible_women_of_god(site, dest):
    """List Item 4 (GS-290), globalbiblehistory only: Women of God Who Shaped History (AD 326-1940),
    12 dated pins following a 12-part series, under AD 100 - Present Church History (bible-era-7).
    Loads after bible-revelation-context and before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-women-of-god.js", "bible-women-of-god.css"):
        shutil.copyfile(os.path.join(BIBLE_WOMEN_OF_GOD_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-women-of-god.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible women of god script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-women-of-god.css?v=%s" />\n</head>' % v, "bible women of god css"),
    ])


BIBLE_TEN_PLAGUES_DIR = os.path.join(OUT, "bible-ten-plagues")


def add_bible_ten_plagues(site, dest):
    """GS-327, globalbiblehistory only: Ten Plagues of Egypt (Exodus 7-12), 10 numbered dated (1446 BC) pins
    across Egypt, under 1500-1050 BC Exodus, Conquest & Judges (bible-era-2). Loads before extra-layers.js.
    Zero outbound links."""
    v = site["v"]
    for name in ("bible-ten-plagues.js", "bible-ten-plagues.css"):
        shutil.copyfile(os.path.join(BIBLE_TEN_PLAGUES_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-ten-plagues.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible ten plagues script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-ten-plagues.css?v=%s" />\n</head>' % v, "bible ten plagues css"),
    ])

BIBLE_FALSE_GODS_DIR = os.path.join(OUT, "bible-false-gods")


def add_bible_false_gods(site, dest):
    """GS-328, globalbiblehistory only: False Gods & Idols of the Bible, 14 dated pins
    under Biblical Events by Type (bible-events). Loads before extra-layers.js.
    Zero outbound links."""
    v = site["v"]
    for name in ("bible-false-gods.js", "bible-false-gods.css"):
        shutil.copyfile(os.path.join(BIBLE_FALSE_GODS_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-false-gods.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible false gods script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-false-gods.css?v=%s" />\n</head>' % v, "bible false gods css"),
    ])

BIBLE_LAW_AMERICA_DIR = os.path.join(OUT, "bible-law-america")


def add_bible_law_america(site, dest):
    """"Law and Legal Theory in America" (GS-299), globalbiblehistory only: Law & Legal Theory in America
    (c. 1446 BC-Present), 17 dated pins from Sinai to Washington, D.C. with lineage arcs, under AD 100 - Present
    Church History (bible-era-7). Loads before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-law-america.js", "bible-law-america.css"):
        shutil.copyfile(os.path.join(BIBLE_LAW_AMERICA_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-law-america.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible law america script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-law-america.css?v=%s" />\n</head>' % v, "bible law america css"),
    ])


BIBLE_REV12_SKY_DIR = os.path.join(OUT, "bible-rev12-sky")


def add_bible_rev12_sky(site, dest):
    """Revelation 12:1-5 celestial star chart for Birth of Jesus popups (GS-298), globalbiblehistory only.
    Shared helper window.GsaRev12BirthSkyHtml(). Popup only: nothing is added to the 3D globe.
    Loads before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("rev12-birth-sky.js", "rev12-birth-sky.css", "rev12-birth-of-the-king-3bc.jpg"):
        shutil.copyfile(os.path.join(BIBLE_REV12_SKY_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/rev12-birth-sky.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "rev12 birth sky script"),
        ("</head>", '  <link rel="stylesheet" href="/rev12-birth-sky.css?v=%s" />\n</head>' % v, "rev12 birth sky css"),
    ])


BIBLE_PICTURES_DIR = os.path.join(OUT, "bible-pictures")


def add_bible_pictures(site, dest):
    """Bible Scene Pictures helper (GS-302), globalbiblehistory only: reusable framed 16:9
    illustration cards (window.GsaBibleScenePicHtml / GsaBibleSceneGalleryHtml) with title, Scripture /
    historical reference, caption and an Enlarge lightbox. Loads before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-pictures.js", "bible-pictures.css"):
        shutil.copyfile(os.path.join(BIBLE_PICTURES_DIR, name), os.path.join(dest, name))
    img_dest = os.path.join(dest, "bible-pictures", "img")
    os.makedirs(img_dest, exist_ok=True)
    for name in sorted(os.listdir(os.path.join(BIBLE_PICTURES_DIR, "img"))):
        if name.endswith(".jpg"):
            shutil.copyfile(os.path.join(BIBLE_PICTURES_DIR, "img", name), os.path.join(img_dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-pictures.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible pictures script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-pictures.css?v=%s" />\n</head>' % v, "bible pictures css"),
    ])


BIBLE_CREATION_FLOOD_DIR = os.path.join(OUT, "bible-creation-flood")


def add_bible_creation_flood(site, dest):
    """Creation & Global Flood Evidence (c. 4004-2348 BC) under bible-era-0 and Standalone Interactive
    Adam to Jesus Chronology & Lifespans (4004 BC - Sept 11, 3 BC) under bible-timeline (GS-286),
    globalbiblehistory only. Loads before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-creation-flood.js", "bible-creation-flood.css"):
        shutil.copyfile(os.path.join(BIBLE_CREATION_FLOOD_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-creation-flood.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible creation flood script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-creation-flood.css?v=%s" />\n</head>' % v, "bible creation flood css"),
    ])


BIBLE_GOSPELS_DIR = os.path.join(OUT, "bible-gospels")


def add_bible_gospels(site, dest):
    """Life of Jesus / Gospels Expansion (Miracles & Parables, Passion Week Day by Day)
    and Play Timeline: Life of Jesus (3 BC - AD 31) (GS-296), globalbiblehistory only.
    Loads before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-gospels.js", "bible-gospels.css", "bible-gospels-timeline.js", "bible-gospels-timeline.css"):
        shutil.copyfile(os.path.join(BIBLE_GOSPELS_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-gospels.js?v=%s"></script>\n  <script src="/bible-gospels-timeline.js?v=%s"></script>\n  <script src="/extra-layers.js?' % (v, v),
         "bible gospels script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-gospels.css?v=%s" />\n  <link rel="stylesheet" href="/bible-gospels-timeline.css?v=%s" />\n</head>' % (v, v), "bible gospels css"),
    ])


BIBLE_TIMELINE_NAV_DIR = os.path.join(OUT, "bible-timeline-nav")


def add_bible_timeline_nav(site, dest):
    """Chronological Previous / Next Timeline switcher across every Play Timeline (GS-305),
    globalbiblehistory only. Loads before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-timeline-nav.js", "bible-timeline-nav.css"):
        shutil.copyfile(os.path.join(BIBLE_TIMELINE_NAV_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-timeline-nav.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible timeline nav script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-timeline-nav.css?v=%s" />\n</head>' % v, "bible timeline nav css"),
    ])


BIBLE_LIFE_OF_DAVID_DIR = os.path.join(OUT, "bible-life-of-david")


def add_bible_life_of_david(site, dest):
    """The Life of David & United Kingdom (c. 1040-930 BC) (GS-295), globalbiblehistory only:
    18 dated pins following the Life of David series plus Solomon and the Tel Dan Stele,
    under 1050-930 BC United Kingdom (bible-era-3). Loads before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-life-of-david.js", "bible-life-of-david.css"):
        shutil.copyfile(os.path.join(BIBLE_LIFE_OF_DAVID_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-life-of-david.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible life of david script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-life-of-david.css?v=%s" />\n</head>' % v, "bible life of david css"),
    ])


BIBLE_SILENT_YEARS_DIR = os.path.join(OUT, "bible-silent-years")


def add_bible_silent_years(site, dest):
    """400 Silent Years / Intertestamental Period (c. 430-5 BC) (GS-300), globalbiblehistory only:
    16 dated pins from Malachi (c. 430 BC) to the Pax Romana before the Birth of Jesus (Sept 11, 3 BC),
    under 586-5 BC Return, Empires & Maccabees (bible-era-5). Loads before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-silent-years.js", "bible-silent-years.css"):
        shutil.copyfile(os.path.join(BIBLE_SILENT_YEARS_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-silent-years.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible silent years script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-silent-years.css?v=%s" />\n</head>' % v, "bible silent years css"),
    ])


BIBLE_PROPHETS_DIR = os.path.join(OUT, "bible-prophets")


def add_bible_prophets(site, dest):
    """Divided Kingdom Writing Prophets (930-586 BC) (GS-304), globalbiblehistory only: 14 dated pins in
    chronological order from Obadiah (c. 845 BC) to Jeremiah in Egypt (c. 585 BC), with prophetic mission / oracle
    arcs and Prev / Next study buttons, under 930-586 BC Divided Kingdom & Exile (bible-era-4).
    Loads before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-prophets.js", "bible-prophets.css"):
        shutil.copyfile(os.path.join(BIBLE_PROPHETS_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-prophets.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible prophets script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-prophets.css?v=%s" />\n</head>' % v, "bible prophets css"),
    ])


BIBLE_JOB_DIR = os.path.join(OUT, "bible-job")


def add_bible_job(site, dest):
    """Book of Job & Land of Uz (c. 2100-1900 BC) (GS-307), globalbiblehistory only: 10 dated Patriarchal-era pins
    from Job's homeland in Uz to his restoration, with 4 regional arcs into Uz and Prev / Next study buttons,
    under Patriarchs & Egypt (bible-era-1). Loads before extra-layers.js. Zero outbound links."""
    v = site["v"]
    for name in ("bible-job.js", "bible-job.css"):
        shutil.copyfile(os.path.join(BIBLE_JOB_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "index.html"), [
        ('  <script src="/extra-layers.js?',
         '  <script src="/bible-job.js?v=%s"></script>\n  <script src="/extra-layers.js?' % v,
         "bible job script"),
        ("</head>", '  <link rel="stylesheet" href="/bible-job.css?v=%s" />\n</head>' % v, "bible job css"),
    ])


def add_board(site, dest):
    """MESSAGE BOARD and Bigfoot-figure sighting pins, for BOARD_SITES only (globalstatus/ is untouched)."""
    v = site["v"]
    for name in BOARD_FILES:
        shutil.copyfile(os.path.join(BOARD_DIR, name), os.path.join(dest, name))
    patch_file(os.path.join(dest, "board-admin.html"), [
        ("/board.css?v={{V}}", "/board.css?v=" + v, "admin css"),
        ("/board-admin.js?v={{V}}", "/board-admin.js?v=" + v, "admin js"),
    ])
    patch_file(os.path.join(dest, "board.js"), [("/board-pin.png?v={{V}}", "/board-pin.png?v=" + v, "message pin")])
    # No GRID TESTER card in the layers picker (Will, Dec 16 2026): its row is left out of the picker list.
    patch_file(os.path.join(dest, "welcome.js"), [
        ('    var gridRow = \'<button type="button" class="welcome-row" data-welcome-grid="1">\' +',
         '    var gridRow = \'\'; // globalbigfootsightings: GRID TESTER card removed (sites/build.py)\n    var gridRowUnused = \'<button type="button" class="welcome-row" data-welcome-grid="1">\' +',
         "grid tester row"),
    ])
    row = ('        <button type="button" class="layer" data-layer-toggle="board" aria-pressed="false" '
           'title="Message board pins from everyone; tap the map to start a topic at that spot">'
           '<span class="layer-name"><span class="swatch board"></span> MESSAGE BOARD</span>'
           '<span class="layer-meta"><em data-count="board"></em><span class="switch" aria-hidden="true"></span></span></button>\n')
    note = '        <p class="sw-note" data-paranormal-note="bigfoot" hidden></p>\n'
    ticker = '  <script src="/news-ticker.js?v=%s"></script>\n' % v
    patch_file(os.path.join(dest, "index.html"), [
        ("</head>", '  <link rel="stylesheet" href="/board.css?v=%s" />\n</head>' % v, "head end"),
        (note, note + row, "bigfoot note"),
        # Header: the site logo replaces the UTC clock (Will, Dec 16 2026). The clock element stays, hidden,
        # because cesium.js updates it every second.
        ('    <div class="clock" id="clock">00:00:00Z</div>\n',
         '    <div class="clock" id="clock" hidden>00:00:00Z</div>\n', "clock"),
        # Header (Will, Dec 16 2026, 11:37 AM CT): same layout as noglobe.app. The Bigfoot logo moves to the
        # top-left corner, the round status dot and the CESIUM // 3D GLOBE subtitle are hidden (the dot stays in
        # the page because cesium.js sets its class), and GLOBALBIGFOOTSIGHTINGS.APP replaces the title.
        ('    <div class="brand">\n',
         '    <div class="brand">\n'
         '      <img class="site-logo" src="/site-logo.png?v=%s" alt="Global Bigfoot Sightings" width="199" height="384" />\n' % v, "brand logo"),
        ('<span class="brand-line">Global Bigfoot Sightings</span>', '<span class="brand-line">GLOBALBIGFOOTSIGHTINGS.APP</span><span class="bf-phone-title">BIGFOOT <span class="bf-w2">SIGHTINGS</span></span>', "brand title"),
        ("</head>", "  <style>\n"
         "    .hud-top #clock { display: none !important; }\n"
         "    /* Header (Will, Dec 16 2026, 11:37 AM CT): same layout as noglobe.app. No status dot, no\n"
         "       CESIUM // 3D GLOBE subtitle. The full Bigfoot logo (no circle, gap under the right arm black)\n"
         "       sits in the top-left corner inside the dark header bar, with GLOBALBIGFOOTSIGHTINGS.APP to its\n"
         "       right in the title font, vertically centred with the logo. Desktop: 62 px tall in the 64 px bar. */\n"
         "    .hud-top .brand .pulse-dot, .hud-top .brand .tag { display: none !important; }\n"
         "    .hud-top .brand { gap: 8px; min-width: 0; }\n"
         "    .hud-top .site-logo { position: relative; z-index: 1; flex: 0 0 auto; display: block; width: auto; height: 62px; margin: 0; transform: none; }\n"
         "    .hud-top .brand h1 { white-space: nowrap; }\n"
         "    .bf-phone-title { display: none; }\n"
         "    @media (max-width: 800px) {\n"
         "      /* Phone (Will, Dec 16 2026, 12:22 PM CT): only the text BIGFOOT SIGHTINGS, no logo, no domain,\n"
         "         on the same single row as the buttons. The header keeps its original see-through look and height. */\n"
         "      .hud-top .site-logo { display: none !important; }\n"
         "      .hud-top .brand { flex: 1 1 auto; min-width: 0; gap: 0; }\n"
         "      .hud-top .brand > div { min-width: 0; }\n"
         "      .hud-top .brand-line { display: none; }\n"
         "      .hud-top .bf-phone-title { display: block; }\n"
         "      .hud-top .brand h1 { font-size: 14px; line-height: 1.15; letter-spacing: 0; white-space: nowrap; }\n"
         "      .hud-top .mobile-nav { margin-left: auto; }\n"
         "    }\n"
         "    @media (max-width: 380px) {\n"
         "      /* Narrow phones: stack BIGFOOT / SIGHTINGS so the text stays clear of the buttons. */\n"
         "      .hud-top .bf-phone-title { white-space: normal; }\n"
         "      .hud-top .bf-phone-title .bf-w2::before { content: \"\\A\"; white-space: pre; }\n"
         "      .hud-top .brand h1 { font-size: 14px; }\n"
         "    }\n"
         "  </style>\n</head>", "logo css"),
        ('<span id="status-track">Loading news...</span>', '<span id="status-track"></span>', "status track"),
        (ticker, "", "news ticker"),
        ("  <script>window.SITE_LAYERS", '  <script src="/board.js?v=%s"></script>\n  <script>window.SITE_LAYERS' % v, "board script"),
    ])
    patch_file(os.path.join(dest, "router.php"), [
        ("    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';\n\n",
         "    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';\n\n"
         "    // MESSAGE BOARD (board.php; added by sites/build.py for this site only).\n"
         "    if (strncmp($path, '/api/board/', 11) === 0) {\n"
         "        require_once $root . '/board.php';\n"
         "        ngb_route($path, $method);\n"
         "    }\n", "router board route"),
    ])
    patch_file(os.path.join(dest, ".htaccess"), [
        ("  RewriteRule ^api(?:/|$) router.php [L,QSA]\n",
         "  RewriteRule ^board(-seed)?\\.php$ - [F,L]\n  RewriteRule ^api(?:/|$) router.php [L,QSA]\n", "htaccess api"),
    ])
    patch_file(os.path.join(dest, "cesium.js"), [
        ("    bigfoot: false,\n",
         "    bigfoot: false,\n    // MESSAGE BOARD (board.js): everyone's topic pins, off by default.\n    board: false,\n", "layer state"),
        ('  bigfoot: "BIGFOOT",\n', '  bigfoot: "BIGFOOT",\n  board: "MESSAGE BOARD",\n', "layer label"),
        ("window.GsaMap = {\n", "window.GsaMap = {\n  // MESSAGE BOARD (board.js) draws its pins on this viewer.\n  viewer: () => state.viewer,\n", "map viewer"),
    ])
    # BIGFOOT SIGHTINGS pins: the Bigfoot figure, 18 px tall at its base size, scaled by camera height (figScaleNow):
    # about 16 px from continent height, growing steadily as the camera comes down (about 28 px at 250 km, 36 px at
    # 50 km, 44 px at 10 km) and capped at 48 px closer in, so the icons never shrink as you zoom in (Will, Dec 16 2026).
    # One per report. Translucent pass only, so they sort with the MESSAGE BOARD pins (board.js), which draw on top.
    patch_file(os.path.join(dest, "paranormal.js"), [
        ("    const coll = new Cesium.PointPrimitiveCollection();\n",
         '    const coll = key === "bigfoot" ? new Cesium.BillboardCollection({ blendOption: Cesium.BlendOption.TRANSLUCENT }) : new Cesium.PointPrimitiveCollection();\n', "collection"),
        ("    v.scene.primitives.add(coll);\n",
         '    v.scene.primitives.add(coll);\n    if (key === "bigfoot") v.scene.primitives.lowerToBottom(coll);\n', "lower"),
        ("    const Cesium = root.Cesium;\n    coll.add({\n",
         "    const Cesium = root.Cesium;\n"
         '    if (key === "bigfoot") {\n'
         "      coll.add({\n"
         "        position: Cesium.Cartesian3.fromDegrees(item.lon, item.lat, 0),\n"
         '        image: "/bigfoot-pin.png?v=' + v + '",\n'
         "        width: 10,\n"
         "        height: 18,\n"
         "        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,\n"
         "        disableDepthTestDistance: Number.POSITIVE_INFINITY,\n"
         "        scale: figScaleNow(),\n"
         "        id: item,\n"
         "      });\n"
         "      return;\n"
         "    }\n"
         "    coll.add({\n", "add point"),
        ("  function addPoint(key, item) {\n",
         "  // Sighting figure size by camera height (metres), log-interpolated between these stops.\n"
         "  // Small far out, bigger the closer you zoom, never smaller; capped close in.\n"
         "  const FIG_STOPS = [[1500, 48], [10000, 44], [50000, 36], [250000, 28], [1000000, 24], [6000000, 16.2]];\n"
         "  const FIG_BASE = 18;\n"
         "  let figScaleApplied = -1;\n"
         "  function figHeightPx(h) {\n"
         "    const S = FIG_STOPS;\n"
         "    if (!(h > S[0][0])) return S[0][1];\n"
         "    for (let i = 1; i < S.length; i += 1) {\n"
         "      if (h <= S[i][0]) {\n"
         "        const t = (Math.log(h) - Math.log(S[i - 1][0])) / (Math.log(S[i][0]) - Math.log(S[i - 1][0]));\n"
         "        return S[i - 1][1] + (S[i][1] - S[i - 1][1]) * t;\n"
         "      }\n"
         "    }\n"
         "    return S[S.length - 1][1];\n"
         "  }\n"
         "  function figScaleNow() {\n"
         "    const v = viewer();\n"
         "    const h = v && v.camera && v.camera.positionCartographic ? v.camera.positionCartographic.height : 6e6;\n"
         "    return figHeightPx(h) / FIG_BASE;\n"
         "  }\n"
         "  // Runs every frame: when the zoom changed, rescale every sighting figure (the pick area follows the scale).\n"
         "  function figRescale() {\n"
         "    const coll = collections.bigfoot;\n"
         "    if (!coll || !shown(\"bigfoot\")) return;\n"
         "    const sc = figScaleNow();\n"
         "    if (Math.abs(sc - figScaleApplied) < 0.002) return;\n"
         "    figScaleApplied = sc;\n"
         "    for (let i = 0, n = coll.length; i < n; i += 1) coll.get(i).scale = sc;\n"
         "  }\n"
         "\n"
         "  function addPoint(key, item) {\n",
         "fig helpers"),
        ("    if (v && v.scene && v.scene.preRender) v.scene.preRender.addEventListener(cull);\n",
         "    if (v && v.scene && v.scene.preRender) v.scene.preRender.addEventListener(cull);\n"
         "    if (v && v.scene && v.scene.preRender) v.scene.preRender.addEventListener(figRescale);\n",
         "fig rescale"),
        ("    const hits = v.scene.drillPick(position, 8, 11, 11) || [];\n",
         "    const hits = v.scene.drillPick(position, 8, 11, 11) || [];\n"
         "    // A MESSAGE BOARD pin on top wins the tap (board.js opens its card).\n"
         "    if (hits.some((h) => h && h.id && h.id._ngb) || (root.GsaBoard && root.GsaBoard.hit && root.GsaBoard.hit(position))) return null;\n",
         "board pin wins"),
    ])


def main(argv):
    # Accept both the original positional form and --site <name>.
    normalized = []
    it = iter(argv)
    for arg in it:
        if arg == "--site":
            value = next(it, None)
            if not value:
                raise SystemExit("--site requires a site name")
            normalized.append(value)
        elif arg.startswith("--site="):
            normalized.append(arg.split("=", 1)[1])
        else:
            normalized.append(arg)
    argv = normalized
    with open(os.path.join(OUT, "sites.json"), encoding="utf-8") as fh:
        sites = json.load(fh)
    with open(os.path.join(OUT, "site-layers.json"), encoding="utf-8") as fh:
        layers = json.load(fh)
    if argv:
        sites = [s for s in sites if s["folder"] in argv or s["domain"] in argv]
        if not sites:
            raise SystemExit("unknown site: " + " ".join(argv))
    for site in sites:
        if site["folder"] in layers:
            build_layers(site, layers)
        else:
            build_base(site)


if __name__ == "__main__":
    main(sys.argv[1:])
