# GLOBAL CHAT (mesh web chat) and the dormant radio bridge

Built from the SuperGrok stage 1 and stage 2 drafts. The drafts' own notes are kept here:
FINAL-SUMMARY.txt, CHANGES.txt, README-STAGE2.md, OPTION-C.md and MESHCORE.md (paths in
them point at Will's Desktop output folders; in this repo the code lives where listed below).

## Live on globalstatus.app

| File | What it does |
| --- | --- |
| `globalstatus/mesh/relay.php` | Short-poll PHP relay. `?action=send` (POST JSON), `?action=poll&room=&since=`, `?action=status`. |
| `globalstatus/mesh-chat.js` / `mesh-chat.css` | GLOBAL CHAT tab in the Mesh Workbench (`sdr-popup.js` lists it in `TABS`). |
| `globalstatus/mesh/data/.htaccess` | Fallback store folder, denied to the web. |

Relay rules: text cleaned (HTML, links and control characters stripped), 1-280 characters,
nick 2-24 of `A-Za-z0-9_-`, room 1-32 of the same. IPs are salted SHA-256 hashes only. Optional
location rounded to a 0.25 degree grid (about 25 km) on the client and again on the server. Messages
last 24 h, 500 per room, 5000 total, 200 rooms. 1 send per 3 s and 30 per hour per IP, else 429
with Retry-After. JSON only. One flock-ed JSON file (the host has no pdo_sqlite; SQLite is used
automatically if it ever appears).

Page rules: Share messages, Receive messages and Show my area start OFF (localStorage). With
share and receive off the page makes no request. Polling (every 4 s) pauses when the browser tab
is hidden, the Workbench is closed or another Workbench tab is open. Share Live Feed is unchanged.

## Runtime data (never in git, never uploaded)

The store is `globalstatus/data/mesh-chat/` on the host (`store.json`, `salt.bin`), with
`globalstatus/mesh/data/` as a fallback if PHP cannot create it. `data/` is denied by the root
`.htaccess`; each store folder also gets its own deny file. `.gitignore` covers both folders, and
`scripts/ftp_prod.py` only uploads tracked files, skips `data/` and never deletes, so a deploy
cannot overwrite or remove chat data.

## Dormant: radio bridge (stage 2)

Code: `tools/mesh-bridge/` (bridge = option B, Python + paho-mqtt on an always-on PC or Pi;
browser = option A draft, NOT loaded on the page; config = placeholders only).

The relay's `action=mesh` (bridge posts radio text) and `action=outbox` (bridge collects website
text for the radio) answer 403, and website sends drop `radio: true`, until a secret file exists
OUTSIDE the web root:

- default: `<parent of DOCUMENT_ROOT>/gsa-private/mesh-relay.secret` (one line, 32+ random characters), or
- the path in the Apache/PHP env var `GSA_MESH_SECRET_FILE`.

A file inside the web root or the placeholder line is ignored. The page switch "Send to radio mesh"
is shown disabled ("radio bridge not connected") because `RADIO_ENABLED = false` in
`mesh-chat.js`.

To turn radios on later: (1) private MQTT broker account (e.g. EMQX Cloud), (2) always-on bridge
machine running `tools/mesh-bridge/bridge/mesh_bridge.py` with a real config, (3) a Meshtastic
gateway radio with MQTT uplink/downlink on the chosen channel, (4) the relay secret file above (same
secret in the bridge config), then set `RADIO_ENABLED = true` and bump the asset `?v=`.

## Tests

`scripts/mesh/tests/test_mesh_chat.py` (run by CI "Web, PHP and Python checks") runs the PHP relay
test, the Node chat test, the option A test and the bridge codec test, and lints `relay.php`.
