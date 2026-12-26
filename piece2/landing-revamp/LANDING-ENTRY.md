# Landing entry: general buttons open the app normally

Lee Quessenberry, Dec 26, 2026: "When you open the page thru you landing it changes it
removes the splash opens on wrong earth layer and hides choose your first view."

## Cause

The revamped `brand-home.html` pages sent every app link, including the main Open /
Launch / "Open live app" buttons and the demo modal links, to
`/app/?splash=0&welcome=0`. Those two parameters were meant for news and wiki deep
links that jump straight to one pin or layer.

- `splash=0` turns the splash off (the per-site `splash.js` on noglobe, sdr-mesh,
  globalsims, globalbiblehistory and globalbigfootsightings returns early; the
  globalstatus splash-skip change treats `splash=0` the same way).
- `welcome=0` makes `welcome.js` skip the "Choose your first view" panel
  (`shouldShowOnLoad`).
- The welcome intro is also what switches the base map to Aerial photo
  (`INTRO.basemap = "satellite"`). With the panel skipped, the globe stayed on the
  startup base map, which was Street map (`startupMap = "streets"`) on eight sites.
  That is the "wrong earth layer".

## Rule

- General landing buttons (header Open, hero CTA, media "Open live globe", bottom
  CTA, footer link, demo modal "Open live app" / "Open view", and the first demo
  slide) link to plain `/app/`. A visitor who enters through the landing then gets
  the same experience as opening the app directly: splash video, default base map,
  and Choose your first view.
- Landing buttons for one specific layer or location (`&on=...` or `&lat=...`) keep
  `?splash=0&welcome=0` so the destination is visible right away. They no longer
  land on Street map because the startup base map is Aerial photo again
  (branch `fix/startup-aerial-basemap`).
- News and wiki deep links are not part of the landing pages and are unchanged.

`add_modal.py` and `inject_media.py` were updated with the same rule so a rebuild
does not put `splash=0&welcome=0` back on the general buttons. (`inject_media.py`
is an untracked working copy that currently has a syntax error unrelated to this
change; only its link strings were updated.)
