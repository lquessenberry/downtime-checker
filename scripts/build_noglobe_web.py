#!/usr/bin/env python3
"""Generate the noglobe.app Website View and 3D routes from the shared 3D document."""
import os
import re
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "noglobe")
VERSION = "ng20261228f-388"
WEB_VERSION = "ng20261228f-388"


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)


def main():
    shared = os.path.join(ROOT, "sites", "shared-presentation")
    for name in ("presentation.css", "presentation.js"):
        shutil.copyfile(os.path.join(shared, name), os.path.join(SITE, "web-view", name))
    # Keep the original 3D document as the source of the globe routes.
    source = os.path.join(SITE, "web-view", "globe-source.html")
    index = os.path.join(SITE, "index.html")
    if not os.path.exists(source):
        write(source, read(index))
    globe = read(source)

    def bump(m):
        return m.group(1) + VERSION + m.group(2)

    globe = re.sub(r'((?:src|href)="/[^"?]+\.(?:js|css)\?v=)[^"]*(")', bump, globe)
    bridge = '<script id="ng-globe-bridge" src="/web-view/globe.js?v=%s"></script>' % VERSION
    globe = globe.replace("</body>", "  " + bridge + "\n</body>")

    files = [
        "flight-paths.js", "flat-earth-seasons.js", "flat-earth-tests.js",
        "flat-earth-tests-b1.js", "flat-earth-tests-b2.js",
        "flat-earth-tests-b3.js", "flat-earth-tests-b4.js",
        "flat-earth-airmap.js", "board.js",
    ]
    scripts = "\n".join('<script src="/%s?v=%s" defer></script>' % (f, WEB_VERSION) for f in files)
    web = read(os.path.join(SITE, "web-view", "index.html"))
    web = web.replace("__SCRIPTS__", scripts).replace("__VERSION__", WEB_VERSION)

    write(index, web)
    write(os.path.join(SITE, "app", "index.html"), web)
    write(os.path.join(SITE, "app", "globe", "index.html"), globe)
    write(os.path.join(SITE, "globe", "index.html"), globe)


if __name__ == "__main__":
    main()
