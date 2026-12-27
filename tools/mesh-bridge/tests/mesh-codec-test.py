"""Conversion tests for the stage 2 bridge. No network and no radio."""

import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "bridge"))

import gsa_codec as codec
import gsa_protobuf
import mesh_bridge

failed = 0


def check(ok, label):
    global failed
    if ok:
        print("ok  " + label)
        return
    failed += 1
    print("FAIL " + label)


node = codec.decimal_to_node(2130636288)
check(node == "!7efeee00", "docs node id !7efeee00")
check(codec.node_to_decimal("!7efeee00") == 2130636288, "docs decimal 2130636288")
check(codec.node_to_decimal("!04388e30") == 70815280, "hex node to decimal")

check(
    codec.json_uplink_topic("msh", "US", "LongFast") == "msh/US/2/json/LongFast/#",
    "json uplink topic",
)
check(
    codec.json_downlink_topic("msh", "US") == "msh/US/2/json/mqtt/",
    "json downlink topic",
)
check(
    codec.protobuf_downlink_topic("msh", "US", "LongFast", "!7efeee00")
    == "msh/US/2/e/LongFast/!7efeee00",
    "protobuf topic",
)
check(codec.hop_limit({"public_broker": True, "hop_limit": 3}) == 0, "hop limit stays 0")

names = {}
info = codec.parse_uplink(
    {
        "type": "nodeinfo",
        "from": 2130636288,
        "payload": {"id": "!7efeee00", "shortname": "BA0", "longname": "base0"},
    },
    names,
)
check(info["kind"] == "name" and info["nick"] == "BA0" and info["node"] == "!7efeee00", "nodeinfo name")
names[info["node"]] = info["nick"]

text = codec.parse_uplink(
    {
        "type": "text",
        "from": 2130636288,
        "id": 452664778,
        "payload": {"text": "hello mesh"},
    },
    names,
)
check(
    text["kind"] == "text" and text["nick"] == "BA0" and text["text"] == "hello mesh",
    "text uses the short name",
)
check(text["node"] == "!7efeee00", "text keeps the node id")

position = codec.parse_uplink(
    {"type": "position", "from": 2130636288, "payload": {"latitude_i": 1, "longitude_i": 2}},
    names,
)
check(position["kind"] == "drop", "position is dropped")

long_text = codec.parse_uplink(
    {"type": "text", "from": 2130636288, "payload": "a" * 201},
    names,
)
check(long_text["kind"] == "drop" and long_text["reason"] == "text", "over 200 bytes dropped")

down = codec.build_downlink("hello mesh", 2130636288, 0)
check(down["type"] == "sendtext" and down["payload"] == "hello mesh", "sendtext envelope")
check("lat" not in down and "latitude_i" not in down and down.get("type") != "sendposition", "no position in downlink")
try:
    codec.build_downlink("a" * 201, 2130636288, 0)
    check(False, "downlink rejects 201 bytes")
except ValueError as error:
    check(str(error) == "meshsize", "downlink rejects 201 bytes")

body = codec.relay_mesh_body(text, "global")
check(body == {"room": "global", "nick": "BA0", "text": "hello mesh", "node": "!7efeee00"}, "relay body")
check("lat" not in body and "lon" not in body, "relay body has no position")

check(codec.outbox_item_ok({"id": 1, "nick": "ada", "text": "hi", "ts": 1}) is True, "outbox text ok")
check(codec.outbox_item_ok({"id": 1, "nick": "ada", "text": "hi", "lat": 1.0}) is False, "outbox rejects lat")
check(codec.outbox_item_ok({"text": "a" * 201}) is False, "outbox rejects 201 bytes")

memory = []
check(codec.is_echo("hi", "!7efeee00", "!7efeee00", [("hi", 1000)], 1010) is True, "gateway echo")
check(codec.is_echo("hi", "!04388e30", "!7efeee00", [("hi", 1000)], 1010) is False, "other node is not an echo")

gate = codec.Gate(10, 2)
check(gate.allow("ada", 1000) is True, "first send")
check(gate.allow("ada", 1005) is False, "gap blocks the second")
check(gate.allow("bea", 1005) is True, "other nick is separate")

example_path = os.path.join(os.path.dirname(__file__), "..", "config", "bridge.example.json")
with open(example_path, "r", encoding="utf-8") as handle:
    example = json.load(handle)
problems = codec.config_problems(example)
check("broker_host" in problems and "gateway_node_id" in problems, "example config is not ready")
check("hop_limit" not in problems, "example hop is already 0")

raw = b"\n\x02hi"
bridge = mesh_bridge.Bridge(example, "test-secret-not-real-01")
check(bridge.handle_payload(raw, 1000) is None, "short binary frame is not a chat message")
if gsa_protobuf.library_available():
    check(bridge.protobuf_skipped == 0, "installed library inspected the frame")
else:
    check(bridge.protobuf_skipped == 1, "missing library counts the frame and skips it")
check(codec.classify_payload(b'{"type":"text"}') == "json", "json payload classified")

mac = codec.hmac_hex("test-secret-not-real-01", "1700000000", "outbox.global.1")
check(len(mac) == 64 and mac == codec.hmac_hex("test-secret-not-real-01", "1700000000", "outbox.global.1"), "hmac stable")
check(mac != codec.hmac_hex("test-secret-not-real-01", "1700000000", "outbox.global.2"), "hmac changes with the text")

if gsa_protobuf.library_available():
    encoded = gsa_protobuf.encode_text("hello mesh", 2130636288, "!7efeee00", "LongFast", 0, 99)
    check(isinstance(encoded, bytes) and len(encoded) > 0, "service envelope encoded")
    back = gsa_protobuf.decode_envelope(encoded)
    check(back["type"] == "text" and back["payload"]["text"] == "hello mesh", "service envelope text roundtrip")
    check(back["from"] == 2130636288, "service envelope sender")
    from meshtastic.protobuf import mqtt_pb2
    env = mqtt_pb2.ServiceEnvelope()
    env.ParseFromString(encoded)
    check(env.packet.hop_limit == 0, "service envelope hop limit is 0")
    check(env.packet.WhichOneof("payload_variant") == "decoded", "service envelope is not a position packet")
    secret_pkt = mqtt_pb2.ServiceEnvelope()
    secret_pkt.packet.encrypted = b"\x00" * 16
    hidden = gsa_protobuf.decode_envelope(secret_pkt.SerializeToString())
    check(hidden["type"] == "encrypted", "encrypted payload is not decrypted")
else:
    print("ok  meshtastic package absent, protobuf roundtrip skipped")

if failed:
    print(str(failed) + " failed", file=sys.stderr)
    sys.exit(1)
print("all passed")
