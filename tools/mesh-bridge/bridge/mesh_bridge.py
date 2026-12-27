"""Global Status Meshtastic bridge. Draft. Does not run unless configured.

Subscribes to a broker and posts mesh text to relay.php. Polls the relay
outbox and publishes website text only when that row was marked for the
radio. Positions are never published.

JSON mode matches the documented envelope used by firmware that still
emits JSON (2.7 and older). Firmware 2.8 removed JSON on the radio.
Protobuf mode uses bridge/gsa_protobuf.py, which imports the Meshtastic
Python package only when the operator has installed it. That package is
GPL-3.0 and is not copied here. Encrypted frames are skipped.
"""

import json
import os
import sys
import time
import urllib.error
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import gsa_codec as codec
import gsa_protobuf


def load_config(path):
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def load_secret(path):
    with open(path, "r", encoding="utf-8") as handle:
        line = handle.readline().strip()
    if len(line) < 16 or line == "REPLACE_WITH_LONG_RANDOM_SECRET":
        raise ValueError("secret")
    return line


def signed_request(url, secret, signed, data=None, method="GET"):
    ts = str(int(time.time()))
    mac = codec.hmac_hex(secret, ts, signed)
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("X-Gsa-Mesh-Ts", ts)
    req.add_header("X-Gsa-Mesh-Hmac", mac)
    req.add_header("Accept", "application/json")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req, timeout=20) as resp:
        body = resp.read()
    return json.loads(body.decode("utf-8"))


class Bridge:
    def __init__(self, cfg, secret):
        self.cfg = cfg
        self.secret = secret
        self.names = {}
        self.seen = {}
        self.outbound = []
        self.since = 0
        self.mesh_gate = codec.Gate(
            cfg.get("mesh_to_web_gap_seconds", 1),
            cfg.get("mesh_to_web_per_hour", 60),
        )
        self.web_gate = codec.Gate(
            cfg.get("web_to_mesh_gap_seconds", 10),
            cfg.get("web_to_mesh_per_hour", 20),
        )
        self.protobuf_skipped = 0

    def handle_uplink_json(self, payload, now):
        item = codec.parse_uplink(payload, self.names)
        if item["kind"] == "name":
            self.names[item["node"]] = item["nick"]
            return None
        if item["kind"] != "text":
            return None
        packet = item.get("packet")
        if packet is not None:
            if packet in self.seen:
                return None
            self.seen[packet] = now
        if codec.is_echo(item["text"], item["node"], self.cfg["gateway_node_id"], self.outbound, now):
            return None
        if not self.mesh_gate.allow(item["node"], now):
            return None
        body = codec.relay_mesh_body(item, self.cfg["room"])
        raw = json.dumps(body, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
        url = self.cfg["relay_url"] + "?action=mesh"
        return signed_request(url, self.secret, raw.decode("utf-8"), raw, "POST")

    def handle_payload(self, raw, now):
        kind = codec.classify_payload(raw)
        if kind != "json":
            decoded = gsa_protobuf.decode_envelope(raw)
            if not decoded:
                self.protobuf_skipped += 1
                return None
            return self.handle_uplink_json(decoded, now)
        if isinstance(raw, bytes):
            raw = raw.decode("utf-8")
        return self.handle_uplink_json(json.loads(raw), now)

    def take_outbox(self, now):
        room = self.cfg["room"]
        signed = "outbox." + room + "." + str(self.since)
        url = self.cfg["relay_url"] + "?action=outbox&room=" + room + "&since=" + str(self.since)
        box = signed_request(url, self.secret, signed)
        if self.since <= 0:
            self.since = int(box.get("next") or 0)
            return []
        ready = []
        for item in box.get("messages") or []:
            if not codec.outbox_item_ok(item):
                if item.get("id"):
                    self.since = max(self.since, int(item["id"]))
                continue
            if not self.web_gate.allow(item["nick"], now):
                break
            ready.append(item)
            self.since = max(self.since, int(item["id"]))
            self.outbound = codec.remember_outbound(item["text"], now, self.outbound)
        return ready

    def downlink_for(self, item):
        return codec.build_downlink(
            item["text"],
            int(self.cfg["gateway_node_decimal"]),
            int(self.cfg.get("channel_index") or 0),
        )

    def downlink_bytes(self, item, packet_id):
        if self.cfg.get("mode") == "protobuf":
            return gsa_protobuf.encode_text(
                item["text"],
                int(self.cfg["gateway_node_decimal"]),
                self.cfg["gateway_node_id"],
                self.cfg["channel"],
                int(self.cfg.get("channel_index") or 0),
                packet_id,
            )
        return json.dumps(self.downlink_for(item), separators=(",", ":")).encode("utf-8")


def run(cfg, secret):
    import paho.mqtt.client as mqtt

    bridge = Bridge(cfg, secret)
    mode = cfg["mode"]
    if mode == "json":
        subscribe = codec.json_uplink_topic(cfg["root"], cfg["region"], cfg["channel"])
        publish = codec.json_downlink_topic(cfg["root"], cfg["region"])
    else:
        subscribe = codec.protobuf_uplink_topic(cfg["root"], cfg["region"], cfg["channel"])
        publish = codec.protobuf_downlink_topic(
            cfg["root"], cfg["region"], cfg["channel"], cfg["gateway_node_id"]
        )
        if not gsa_protobuf.library_available():
            print("protobuf mode needs the operator-installed meshtastic package; frames will be skipped", file=sys.stderr)

    def on_message(_client, _userdata, message):
        try:
            bridge.handle_payload(message.payload, int(time.time()))
        except (ValueError, json.JSONDecodeError, urllib.error.URLError):
            return

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=str(cfg.get("client_id") or "gsa-mesh-bridge"))
    client.username_pw_set(cfg["broker_username"], cfg["broker_password"])
    if cfg.get("broker_tls", True):
        client.tls_set()
    client.on_message = on_message
    client.connect(cfg["broker_host"], int(cfg.get("broker_port") or 8883), keepalive=60)
    client.subscribe(subscribe, qos=0)
    client.loop_start()
    try:
        while True:
            now = int(time.time())
            for item in bridge.take_outbox(now):
                body = bridge.downlink_bytes(item, now & 0xFFFFFFFF)
                if not body:
                    continue
                client.publish(publish, body, qos=0, retain=False)
            time.sleep(int(cfg.get("poll_seconds") or 5))
    finally:
        client.loop_stop()
        client.disconnect()


def main(argv):
    config_path = ""
    args = argv[1:]
    if len(args) == 2 and args[0] == "--config":
        config_path = args[1]
    if not config_path:
        print("usage: mesh_bridge.py --config /etc/gsa-mesh/bridge.json", file=sys.stderr)
        return 2
    cfg = load_config(config_path)
    problems = codec.config_problems(cfg)
    if problems:
        print("config not ready: " + ", ".join(problems), file=sys.stderr)
        return 2
    if codec.hop_limit(cfg) != 0:
        print("hop limit must stay 0", file=sys.stderr)
        return 2
    secret = load_secret(cfg["secret_file"])
    run(cfg, secret)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
