# Global Status mesh bridge, stage 2 draft

This folder is research and draft code. It does not connect to a broker, a radio, git, or the live site. Nothing in the chat is on by default. Labels say Global.

Recommended path: option B, the small Python bridge on a machine that stays on (a Raspberry Pi or a home PC). The shared Apache host cannot hold an MQTT subscription. Option A is drafted second, for a private broker that speaks secure WebSockets, and it is off. Option C is explained in OPTION-C.md and is not a receiver. MeshCore is explained in MESHCORE.md and is not drafted. SDR stays receive-only.

## What the bridge does

Website text reaches a Meshtastic radio only when the visitor turns on Share messages and Send to radio mesh. The relay stores that row with `radio: true`. The bridge polls `action=outbox` and publishes one text. Mesh text arrives on MQTT, and the bridge POSTs it to `action=mesh` with an HMAC the browser does not have. The page tags each line `via web` or `via mesh`.

Positions are not published. The outbox JSON has no latitude or longitude. Packet hop limit in the protobuf encoder is 0. A brand-new bridge asks for `since=0`, receives no history, and only forwards text that arrives after that.

## Option comparison

| Path | Draft | Why |
| --- | --- | --- |
| B. Python bridge on an always-on machine | `bridge/` | Secrets stay off the website and off Apache. One subscription. Works with the JSON store this host already uses. |
| A. mqtt.js in the browser over WSS | `browser/` | No server process, but the broker password would be visible to every visitor, and those visitors could publish. The public Meshtastic broker is not a WSS endpoint. |
| C. PHP connect on each poll | OPTION-C.md | A request cannot stay subscribed. Fine for a single publish, unreliable for receive. |

## Radio owner setup

Do this on the gateway radio (Wi-Fi, Ethernet, or the phone MQTT client proxy). The app screens are documented at https://meshtastic.org/docs/configuration/module/mqtt/ and https://meshtastic.org/docs/software/android/user/mqtt/.

1. Set the LoRa region. A US radio uses region US, so the default root is `msh/US`.
2. Turn MQTT on. Leave it off until you mean to bridge.
3. Broker address: a private broker you control. Leave the public server for experiments only. The module page lists `mqtt.meshtastic.org` and publishes a default username and password. Do not copy those into the website.
4. Encryption enabled: on keeps the MeshPacket encrypted with the channel key. JSON mode (firmware 2.7 and older) is already decrypted by the radio before it is published, so the JSON topic is readable by anyone on that broker. Protobuf mode in this draft reads only packets that arrive already decoded. It skips encrypted frames. It does not contain the default key.
5. JSON enabled: firmware 2.7 and older can turn this on. Firmware 2.8 removed JSON and ignores the field (https://meshtastic.org/docs/software/android/user/mqtt/). Use `mode: json` only while the gateway still emits JSON. Use `mode: protobuf` after installing the Meshtastic Python package on the bridge machine.
6. TLS: on for a broker that offers it. The phone proxy forces TLS to the public broker on port 8883. A radio using its own Wi-Fi uses the TLS switch as stored.
7. On the channel that should be bridged, turn uplink on to publish mesh text, and downlink on to transmit website text. Both default off (https://meshtastic.org/docs/configuration/radio/channels/).
8. For JSON downlink, add a channel whose name is exactly `mqtt`, with downlink enabled. Its PSK can be anything. Reboot after creating it. Publish to `msh/<region>/2/json/mqtt/` (https://meshtastic.org/docs/software/integrations/mqtt/). The envelope is `from` (decimal node id of the gateway), `type` `sendtext`, and `payload` as a string. Optional `channel` is the 0–7 index of the channel that should go out over LoRa. This draft never sends `sendposition`.
9. For protobuf downlink, the gateway must subscribe to `msh/<region>/2/e/<channel>/#` with downlink enabled. This draft publishes a ServiceEnvelope whose hop limit is 0 to `msh/<region>/2/e/<channel>/<gateway id>`.
10. On firmware 2.5 and newer, the node that originated a packet also needs OK to MQTT or a gateway will not uplink that packet (https://github.com/meshtastic/firmware/issues/5000).

Public-broker rules, from https://meshtastic.org/docs/software/integrations/mqtt/ :

- Zero-hop. Traffic from the public server is delivered to directly connected nodes and does not spread further through the local mesh.
- On the default PSK, the server prioritizes Nodeinfo, compressed text, text, position, telemetry, map report, and routing.
- On the default PSK, only imprecise positions (10–16 bits) are shared. This draft sends no positions at all.
- The same page does not publish a numeric message-per-minute cap. The bridge still limits itself: 1 mesh message per node per second and 60 per hour toward the website, and 1 website message per nick per 10 seconds and 20 per hour toward the radio. The website relay still limits visitors to 1 per 3 seconds and 30 per hour.
- Private brokers do not apply the public zero-hop policy. Do not put the default channel key on a private broker (same page). Firmware also forces MQTT-originated packets to zero hops (https://github.com/meshtastic/firmware/pull/8636). This draft still sets hop limit to 0 and rejects a config that asks for more.

The documented default channel PSK string is `AQ==` (https://meshtastic.org/docs/configuration/radio/channels/). That is a public marker, not a private secret. The expanded AES key lives in the GPL firmware. It is not copied into this folder. The example config says `REPLACE_WITH_CHANNEL_PSK` and the bridge does not decrypt.

A browser cannot use a bare `mqtt.meshtastic.org` address. The Android docs say the browser reaches MQTT only over WebSocket and stops until the address is a `wss://` URL. No public `wss://` URL for mqtt.meshtastic.org is documented there.

## Broker setup

Create a private broker. Put the gateway radio and the bridge on it. Do not point the public website at the public Meshtastic broker.

Candidates that speak secure WebSockets, if you later try option A:

- EMQX public sandbox `broker.emqx.io` has WSS on port 8084, path `/mqtt` (https://www.emqx.com/en/mqtt/public-mqtt5-broker). It is a shared sandbox. Do not put mesh text there.
- EMQX Cloud Serverless offers TLS and secure WebSockets (https://www.emqx.com/en/blog/hivemq-cloud-serverless-is-shutting-down).
- HiveMQ Cloud lists WebSocket support on the serverless free plan (https://www.hivemq.com/cloud/). That same EMQX article reports the HiveMQ serverless free plan retiring on 2026-12-31. Prefer a broker you can keep.

The bridge uses MQTT over TLS (port 8883 in the example), not WebSockets. paho-mqtt is the client (https://github.com/eclipse/paho.mqtt.python, EPL-2.0 OR BSD-3-Clause).

## What Will or Lee must create

- A broker account: host, username, password, and TLS. Not the public Meshtastic defaults, and not stored in the website.
- A long random relay secret. Copy `config/relay-secret.example` to a path outside the web root, such as `/etc/gsa-mesh/relay.secret`. Replace the placeholder. The relay reads it from the environment variable `GSA_MESH_SECRET_FILE`.
- The gateway node id (`!` plus 8 hex digits) and the same id in decimal. Both must match. `!00000000` is refused.
- A decision to turn channel uplink and downlink on. Leave them off until the bridge has been watched.
- Someone to run the bridge under systemd as user `gsa-mesh`, not as root.
- Global Status Bot, later, to deploy `mesh/relay.php`, `mesh-chat.js`, and `mesh-chat.css`. This draft does not deploy them.

## Run the bridge

On the always-on machine:

```sh
sudo useradd --system --create-home --home-dir /opt/gsa-mesh-bridge gsa-mesh
sudo install -d -o gsa-mesh -g gsa-mesh /opt/gsa-mesh-bridge /etc/gsa-mesh
sudo install -o gsa-mesh -g gsa-mesh bridge/mesh_bridge.py bridge/gsa_codec.py bridge/gsa_protobuf.py /opt/gsa-mesh-bridge/
sudo python3 -m venv /opt/gsa-mesh-bridge/venv
sudo /opt/gsa-mesh-bridge/venv/bin/pip install -r bridge/requirements.txt
```

Protobuf mode also needs the Meshtastic Python package, which is GPL-3.0 (https://github.com/meshtastic/python). Install it yourself if you choose that mode. It is not pinned in requirements.txt and it is not copied here. JSON mode does not need it.

```sh
sudo cp config/bridge.example.json /etc/gsa-mesh/bridge.json
sudo cp config/relay-secret.example /etc/gsa-mesh/relay.secret
# edit both files, then:
sudo chmod 640 /etc/gsa-mesh/bridge.json /etc/gsa-mesh/relay.secret
sudo chown root:gsa-mesh /etc/gsa-mesh/bridge.json /etc/gsa-mesh/relay.secret
sudo cp bridge/gsa-mesh-bridge.service /etc/systemd/system/gsa-mesh-bridge.service
sudo systemctl daemon-reload
sudo systemctl enable --now gsa-mesh-bridge
```

The example config is refused until the placeholders are replaced. Check with:

```sh
python3 bridge/mesh_bridge.py --config config/bridge.example.json
```

That exits 2 and does not connect.

JSON downlink topic: `msh/<region>/2/json/mqtt/`. JSON uplink subscription: `msh/<region>/2/json/<channel>/#`. Protobuf topic shape: `msh/<region>/2/e/<channel>/<nodeid>`. Firmware before 2.3.0 used `/c/` instead of `/e/`.

The bridge drops position, telemetry, and other non-text types. It remembers its own downlink for two minutes so the gateway's echo is not posted back into the chat. Duplicate packet ids are ignored. The outbox cursor is kept in memory: a restart skips anything posted while it was down, and it does not replay old chat onto the radio.

## Website pieces

`mesh/relay.php` is the stage 1 relay plus the source field, the node id, the radio flag, and the bridge HMAC. `mesh-chat.js` adds the tag and the radio switch. `mesh-chat.css` styles the tag. `mesh/data/.htaccess` is unchanged from stage 1 and denies web access to the JSON store.

Ordinary visitors still POST `action=send` and GET `action=poll`. They cannot set `source` to mesh. The bridge POSTs `action=mesh` and GETs `action=outbox`.

Apache needs `GSA_MESH_SECRET_FILE` pointed at the secret outside the document root. Until that file exists, mesh ingest and the outbox fail closed with `secret`. Website chat still works.

Option A, if anyone tries it later, is `browser/mesh-mqtt.js` plus `browser/mqtt-config.example.js`. `enabled` is false. `start()` refuses a placeholder URL, a non-`wss` URL, and `sendPosition`. It does not call the relay, so other visitors will not see those lines. Do not ship the script on the public page.

## Tests run on this machine

```sh
php tests/mesh-relay-test.php
node tests/mesh-chat-test.js
node tests/mesh-mqtt-test.js
python3 tests/mesh-codec-test.py
```

PHP here is 8.4 and has no pdo_sqlite, so the tests use the JSON store. The codec test also passes under the Meshtastic virtualenv that is already installed for the radio tools; that run checks a ServiceEnvelope round trip and checks that an encrypted payload is not decrypted. No test opened a broker or a radio.

## Safety

- Share, receive, area, and send-to-radio all start off.
- Website text is not forwarded unless the radio switch is on.
- 200 bytes maximum toward the mesh. Longer website text can still be stored for the page if the radio switch is off.
- No positions toward the mesh. No `sendposition`.
- Hop limit forced to 0.
- Rate limits in both directions.
- Bridge HMAC, not a browser header.
- Placeholder secrets are rejected.
- Public-broker zero-hop is respected by not asking the mesh to rebroadcast.
