# Plan: Battlefields collection

**Status:** plan only. Nothing is built. Will is still compiling battlefields and theaters. When the list is ready, ship the compiled batch together in **one implementation PR**.

This document is the growing checklist for battlefield pins and layers on [globalstatus.app](https://globalstatus.app). It and the Warsmap gap list live under repo-root `docs/` so they do not sit in the live `globalstatus/` tree. Merging these files does not deploy the site.

## Goal

- Compile battlefield pins by theater (Pacific first, then whatever Will adds below).
- When Will says go, build **all compiled sections together** in one implementation PR off `origin/feat/globalstatus-prod`. Do not ship theaters one PR at a time unless he asks.
- New theater layers belong in the existing **HISTORY & ARCHAEOLOGY** group, sub-group **Battles, Wars & Conquerors**, next to the Western Front layer. Reuse that layer's data format, toggle, and pin cards (see Existing layer).
- Layers turn green `#12b76a` when ON.
- Dark slate palette.
- Use **Global**, not "World", except the existing slogan.

## Existing layer

The live site already has a WWII Western Front battle layer. New battlefield layers should follow it.

| Item | Location |
| --- | --- |
| Layer name | WWII Battles: The Western Front (1939-1945) |
| Registry key | `cp-wwii-western-front-battles` |
| Registry | `globalstatus/extra-layers-registry.js` |
| Group / sub | `history-archaeology` / `Battles, Wars & Conquerors` |
| Kind / pack file | `pack` / `pack-2.json` |
| Color / count | `#d8b27a` / 28 pins |
| Credit | Wikidata / public military history records |
| Pin data | `globalstatus/layers-data/pack-2.json` → `layers["cp-wwii-western-front-battles"]` |
| Row format | `[lat, lon, name, region, era_or_date, summary, details]` (documented in `globalstatus/custom-packs-loader.js`) |
| Builder | `scripts/build_extra_layers.py` (plain text, URL-free) |
| Loader | `globalstatus/custom-packs-loader.js` maps rows and calls `api.drawPins` |
| Card chrome | Shared `#selected` card in `globalstatus/index.html`: scrollable `#selected-body`, × close button `#selected-close`. `extra-layers.js` builds the body as plain text only (region, dates, summary, details, optional facts, layer credit). **No outbound links.** |

The 28 Western Front pins run from the Battle of Sedan (May 1940) through the Ruhr Pocket (April 1945). Each card is a one-line summary plus a Wikidata reference in `details`. They do **not** currently show casualty figures or photos.

Sibling layers in the same sub-group, also in `pack-2.json`: American Revolution Battle Sites, American Civil War Part 1 (1861-1863), American Civil War Part 2 (1863-1865), and Campaigns of Alexander the Great. There is **no** Pacific theater layer yet.

**Fitting the richer Pacific cards onto this format:**

- Outcome and short, own-written summary go in `summary` / `details`.
- Casualties (illustrative published ranges, with a source and a short note) can go in `details`, or in the optional `facts` key-value list that `popupHtml` in `globalstatus/extra-layers.js` already renders. The pack row format does not fill `facts` today, so the implementation PR can either keep casualties in `details` (no loader change) or extend `rowsToItems` slightly.
- Photos: pack cards do not render images today. Nuclear history pins already do, in `globalstatus/sims/nuclear.json`. Recommended approach: stay in the pack format and layer toggle, and add optional public-domain image + credit support to the pack card, same rules as the nuke pins (image hosted under `globalstatus/media/`, credit as plain text, no outbound links).

## 1. Pacific theater (first compiled batch)

About 11 pins covering the Pacific war, **not land battles only**. Naval and air actions sit alongside island and ground campaigns.

Suggested layer name: **WWII Battles: The Pacific Theater (1941-1945)**. Registry key in the same style, e.g. `cp-wwii-pacific-theater-battles`. Same group, sub-group, pack kind, and color as the Western Front layer.

Checklist dates below are a starting list. Verify them against public sources when building.

| # | Pin | Dates (to verify) | Notes |
| --- | --- | --- | --- |
| 1 | Pearl Harbor | Dec 7, 1941 | Naval / air attack on Oahu, Hawaii |
| 2 | Wake Island | Dec 8–23, 1941 | Island defense and fall |
| 3 | Battle of the Coral Sea | May 4–8, 1942 | Naval / air; first carrier-vs-carrier battle |
| 4 | Battle of Midway | June 4–7, 1942 | Naval / air turning point |
| 5 | Guadalcanal | Aug 7, 1942 – Feb 9, 1943 | Island campaign (land, sea, and air) |
| 6 | Saipan | June 15 – July 9, 1944 | Island / ground campaign |
| 7 | Iwo Jima | Feb 19 – Mar 26, 1945 | Island / ground campaign |
| 8 | Okinawa | April 1 – June 22, 1945 | Island / ground campaign |
| 9–10 | Hiroshima and Nagasaki | Aug 6 and Aug 9, 1945 | **Do not duplicate** the existing nuke history pins |
| 11 | Japanese surrender and aftermath | Sept 2, 1945 | USS Missouri, Tokyo Bay, and the formal end of the war |

**Hiroshima and Nagasaki:** The site already has Nuclear history pins in `globalstatus/sims/nuclear.json` (`id`: `hiroshima` and `nagasaki`, category "Atomic bombings (1945)"), with death-breakdown text and public-domain photos. Do not copy those cards into this layer. In the Pacific layer, add only short cross-reference pins at the same coordinates that tell the reader to open the Nuclear history pins layer for the bombing details, death breakdown, and photos. No outbound links.

### Per-pin fields (when building)

- Name
- Dates
- Location (lat/lon; use a documented locality when a battle covered a wide area)
- Outcome
- Casualties on both sides: illustrative published ranges, with a source and a short note that figures vary
- Short, own-written summary (do not paste someone else's text)
- Public-domain photo when one exists (US Navy / Naval History and Heritage Command, National Archives, Library of Congress), with a plain-text credit
- Pin cards: scrollable, **× close button**, **no outbound links**

### Source note

The first-batch checklist was inspired by the Esri StoryMap [The Pacific Theater](https://storymaps.arcgis.com/stories/8a440995eb1e45098825686f5e8983e3) (published 2019). That page has no license information. Its credits point to Britannica, historynet, navytimes, the US Naval History and Heritage Command, John Zimmerman (1949), the US Department of Defense, and Telegraph.co.uk.

**Use only battle names, dates, and locations as a checklist.** Do not copy the StoryMap's text, photos, or casualty map layers. Write our own pin-card text. Verify dates, coordinates, outcomes, and casualty ranges against public sources (for example Wikipedia, the US Naval History and Heritage Command, and the US Army Center of Military History). Host only public-domain photographs we have the right to use, with credit.

### Optional extras (later, or into this batch if Will adds them before we build)

About 15–20 minutes each, once the Pacific layer exists:

- Philippine Sea
- Leyte Gulf
- Tarawa
- Peleliu
- Bataan / Corregidor
- Burma campaign

**Time for the Pacific batch:** about 4–6 hours in the later implementation PR (pins, own-written cards, public-domain photos, tests). Each extra battle after that is about 15–20 minutes.

## Backlog source

A Warsmap-inspired checklist of **48** curated battlefield layers (**119.5 hours** total) is in [`docs/battlefields-warsmap-gap-list.md`](battlefields-warsmap-gap-list.md). Warsmap is used **only as a checklist**. Do not copy their maps, images, text, compiled dataset, design, or code; pull facts from the public sources named in that file and write our own card text.

**Item 29** in that list is this plan's first batch: WWII Battles: The Pacific Theater (1941-1945), already described in section 1 above.

The gap list includes layer names, `cp-...` keys, picker location (all in HISTORY & ARCHAEOLOGY / Battles, Wars & Conquerors), data sources, hour estimates, a per-PR timeline, and a recommended first five. Nothing in it is approved work. Build only when Will names the item numbers to start.

## 2. Backlog

Will is still collecting. Add more battlefields and theaters here as he names them. Rows below the header are **ideas only, not a commitment to build**, until Will adds them as compiled items. The full Warsmap-inspired candidate list is in the [Backlog source](#backlog-source) file above; this table is for items Will explicitly adds to the compiled batch.

When a theater is ready to include in the compiled batch, move it into its own numbered section above this table (same per-pin fields and source rules as the Pacific section) and delete it from the idea list.

| # | Theater or battlefield | Scope / notes | Status |
| --- | --- | --- | --- |
|  |  |  |  |

Example prompts only (do not treat these as in-scope until Will says so): Eastern Front, North Africa, Korean War, Vietnam War, American Civil War additions beyond the two layers already live, and other wars or campaigns Will names. Many of those already have numbered entries in the gap list (for example items 30, 31, 37, and 39).

## Test and ship (when building later)

1. One implementation branch/PR off `origin/feat/globalstatus-prod`, covering every compiled section in this file at that time.
2. Reuse the Western Front pack format, registry pattern, loader, and `#selected` pin cards. Extend the card only as needed for casualties and public-domain photos, as noted above.
3. CI must pass (`pr-ci` and any pack or static checks that apply). Pack text stays URL-free.
4. If front-end assets change (including new photos under `globalstatus/media/`), bump the service worker cache name in `globalstatus/sw.js` the same way the repo already does (current pattern: `gs-splash-…`).
5. Merge deploys to production through the **Deploy production FTP** workflow (path filter: `globalstatus/**` and `scripts/ftp_prod.py`). There is no staging. Do not use manual FTP.
6. Verify live on https://globalstatus.app: new layer(s) in Battles, Wars & Conquerors, green when ON, pins and cards (scroll, ×, no outbound links), Western Front still works, and Hiroshima/Nagasaki cross-references do not duplicate the nuke history cards.
7. Leave Lee (`lquessenberry`) **one** concise PR comment with the live time (America/New_York).

## This PR

Docs only (`docs/battlefields-plan.md` and `docs/battlefields-warsmap-gap-list.md`). No code, no new layers, no photos, no data files. Implement later when Will finishes compiling and says go.
