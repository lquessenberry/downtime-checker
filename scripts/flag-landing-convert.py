#!/usr/bin/env python3
"""Add a flagged conversion block to the nine persisted brand landings.

The block stays hidden unless GET /gs/landing-convert returns enabled=true
(GS_LANDING_CONVERT=1). Live pages keep their current look until that flag
and a later persist of these files. Does not touch /index.html.
"""
from __future__ import annotations

from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
LANDINGS = REPO / "deploy" / "gsapp-landings"
MARKER = "data-gs-landing-convert"
DOMAINS = [
    "globalstatus.app",
    "noglobe.app",
    "quietearth.app",
    "sdr-mesh.app",
    "globalsims.app",
    "globalhistory.app",
    "globalbiblehistory.app",
    "globalwarhistory.app",
    "globalbigfootsightings.app",
]


def block(domain: str) -> str:
    quiet = domain == "quietearth.app"
    list_field = (
        '<input type="hidden" name="list" value="quietearth">\n'
        '        <label><input type="checkbox" name="also_consent" value="1"> Also email me Global Status updates. I can unsubscribe any time.</label>\n'
        '        <input type="hidden" name="also_list" value="globalstatus">'
        if quiet
        else '<input type="hidden" name="list" value="globalstatus">\n'
        '        <label><input type="checkbox" name="also_consent" value="1"> Also email me QuietEarth dispatches. I can unsubscribe any time.</label>\n'
        '        <input type="hidden" name="also_list" value="quietearth">'
    )
    consent = (
        "Yes, email me QuietEarth dispatches. I can unsubscribe any time."
        if quiet
        else "Yes, email me the welcome series and Global Status news. I can unsubscribe any time."
    )
    heading = "Request QuietEarth dispatches" if quiet else "Get your quick-start"
    helper = (
        "QuietEarth uses a separate email list."
        if quiet
        else "Three short emails for the welcome series. No spam. Unsubscribe in one click."
    )
    button = "Request QuietEarth Dispatches" if quiet else "Send my quick-start"
    return f"""
  <section class="gs-landing-convert" id="gs-landing-convert" {MARKER} hidden>
    <div class="wrap">
      <nav aria-label="Site">
        <a href="/wiki">Wiki</a>
        <a href="/news">News</a>
        <a href="/explore">Explore</a>
        <a href="/pricing">Pricing</a>
        <a href="/donate">Donate</a>
      </nav>
      <h2>{heading}</h2>
      <p>{helper}</p>
      <form method="post" action="/gs/funnel/subscribe">
        <label>Email <input type="email" name="email" required maxlength="254" autocomplete="email"></label>
        <label><input type="checkbox" name="consent" value="1" required> {consent}</label>
        <input type="hidden" name="persona_slug" value="prepared-household">
        <input type="hidden" name="source_path" value="/">
        <input type="hidden" name="utm_source" value="landing">
        <input type="hidden" name="utm_medium" value="inline">
        <input type="hidden" name="utm_campaign" value="home">
        {list_field}
        <div aria-hidden="true" style="position:absolute;left:-9999px"><input type="text" name="website" tabindex="-1" autocomplete="off"></div>
        <button type="submit">{button}</button>
      </form>
    </div>
  </section>
  <style>
    .gs-landing-convert {{ background: #0b1120; color: #f8fafc; padding: 1.5rem 0; border-top: 1px solid rgba(255,255,255,.14); }}
    .gs-landing-convert a {{ color: #7dd3fc; margin-right: 1rem; }}
    .gs-landing-convert form {{ display: grid; gap: .6rem; max-width: 28rem; }}
    .gs-landing-convert input[type=email] {{ width: 100%; padding: .5rem; background: #05070d; color: #f8fafc; border: 1px solid rgba(255,255,255,.2); }}
    .gs-landing-convert button {{ background: #d97706; color: #05070d; border: 0; padding: .55rem .9rem; font-weight: 700; }}
  </style>
  <script>
    fetch('/gs/landing-convert', {{ credentials: 'same-origin', headers: {{ Accept: 'application/json' }} }})
      .then(function (r) {{ return r.ok ? r.json() : {{ enabled: false }}; }})
      .then(function (j) {{
        var el = document.querySelector('[data-gs-landing-convert]');
        if (el && j && j.enabled) {{ el.hidden = false; }}
      }})
      .catch(function () {{}});
  </script>
"""


def main() -> int:
    for domain in DOMAINS:
        path = LANDINGS / domain / "brand-home.html"
        text = path.read_text()
        if MARKER in text:
            print(f"already present {domain}")
            continue
        if "</body>" not in text:
            raise SystemExit(f"no </body> in {path}")
        path.write_text(text.replace("</body>", block(domain) + "</body>", 1))
        print(f"updated {domain}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
