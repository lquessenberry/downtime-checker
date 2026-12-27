"""Pure helpers for the Global Status Meshtastic bridge.

No network. No bundled Meshtastic protobufs. The Meshtastic protobuf
schema is GPL-3.0 and is not copied here. JSON shapes follow the field
names published in the Meshtastic MQTT integration docs.
"""

import hashlib
import hmac
import re

MAX_MESH_BYTES = 200
REGION_RE = re.compile(r"^[A-Za-z0-9_]{2,16}$")
CHANNEL_RE = re.compile(r"^[A-Za-z0-9_]{1,32}$")
NODE_RE = re.compile(r"^![0-9a-fA-F]{8}$")
NICK_RE = re.compile(r"^[A-Za-z0-9_-]{2,24}$")
DROP_TYPES = {
    "position",
    "telemetry",
    "waypoint",
    "mapreport",
    "neighborinfo",
    "traceroute",
    "detection",
    "paxcounter",
    "sendposition",
}


def hop_limit(_config=None):
    """MQTT-originated mesh text stays at zero hops.

    The public broker already zero-hops, and current firmware forces
    downlink packets to zero hops as well. This draft never asks for more.
    """
    return 0


def node_to_decimal(node):
    if not isinstance(node, str) or NODE_RE.fullmatch(node) is None:
        raise ValueError("node")
    return int(node[1:], 16)


def decimal_to_node(number):
    number = int(number)
    if number < 0 or number > 0xFFFFFFFF:
        raise ValueError("node")
    return "!" + format(number, "08x")


def sanitize_nick(name, node):
    cleaned = re.sub(r"[^A-Za-z0-9_-]", "", name or "")
    if NICK_RE.fullmatch(cleaned):
        return cleaned
    tail = re.sub(r"[^A-Za-z0-9]", "", node or "")[-4:]
    if len(tail) < 4:
        tail = (tail + "node")[:4]
    return "n" + tail


def topic_base(root, region):
    root = str(root or "msh").strip("/")
    if not REGION_RE.fullmatch(str(region or "")):
        raise ValueError("region")
    if root == "msh":
        return "msh/" + region
    if not re.fullmatch(r"msh(?:/[A-Za-z0-9_]{1,24})+", root):
        raise ValueError("root")
    return root


def json_uplink_topic(root, region, channel):
    if not CHANNEL_RE.fullmatch(str(channel or "")):
        raise ValueError("channel")
    return topic_base(root, region) + "/2/json/" + channel + "/#"


def json_downlink_topic(root, region):
    return topic_base(root, region) + "/2/json/mqtt/"


def protobuf_uplink_topic(root, region, channel):
    if not CHANNEL_RE.fullmatch(str(channel or "")):
        raise ValueError("channel")
    return topic_base(root, region) + "/2/e/" + channel + "/#"


def protobuf_downlink_topic(root, region, channel, gateway_node):
    if NODE_RE.fullmatch(str(gateway_node or "")) is None:
        raise ValueError("node")
    if not CHANNEL_RE.fullmatch(str(channel or "")):
        raise ValueError("channel")
    return topic_base(root, region) + "/2/e/" + channel + "/" + gateway_node.lower()


def classify_payload(raw):
    if isinstance(raw, str):
        raw = raw.encode("utf-8")
    if not isinstance(raw, (bytes, bytearray)) or not raw:
        return "empty"
    if raw[:1] in (b"{", b"["):
        return "json"
    return "protobuf"


def parse_uplink(payload, names=None):
    """Turn one JSON uplink object into a chat item, a name, or a drop.

    Position and other non-text types are dropped. Nothing here builds a
    position packet.
    """
    if not isinstance(payload, dict):
        return {"kind": "drop", "reason": "shape"}
    kind = str(payload.get("type") or "").strip().lower()
    if kind in DROP_TYPES or "position" in kind:
        return {"kind": "drop", "reason": kind or "position"}
    if kind == "nodeinfo":
        inner = payload.get("payload") if isinstance(payload.get("payload"), dict) else {}
        node = str(inner.get("id") or "")
        if NODE_RE.fullmatch(node) is None and payload.get("from") is not None:
            node = decimal_to_node(payload.get("from"))
        if NODE_RE.fullmatch(node) is None:
            return {"kind": "drop", "reason": "node"}
        node = node.lower()
        return {
            "kind": "name",
            "node": node,
            "nick": sanitize_nick(str(inner.get("shortname") or ""), node),
        }
    if kind not in ("text",):
        return {"kind": "drop", "reason": kind or "unknown"}
    inner = payload.get("payload")
    if isinstance(inner, dict):
        text = str(inner.get("text") or "")
    elif isinstance(inner, str):
        text = inner
    else:
        text = ""
    text = " ".join(text.split())
    if not text or len(text.encode("utf-8")) > MAX_MESH_BYTES:
        return {"kind": "drop", "reason": "text"}
    if payload.get("from") is None:
        return {"kind": "drop", "reason": "from"}
    node = decimal_to_node(payload.get("from"))
    names = names or {}
    nick = names.get(node) or sanitize_nick("", node)
    return {
        "kind": "text",
        "node": node,
        "nick": nick,
        "text": text,
        "packet": payload.get("id"),
    }


def build_downlink(text, gateway_decimal, channel_index):
    """JSON downlink envelope. sendtext only. No coordinates."""
    if not isinstance(text, str):
        raise ValueError("text")
    raw = text.encode("utf-8")
    if len(raw) < 1 or len(raw) > MAX_MESH_BYTES:
        raise ValueError("meshsize")
    gateway_decimal = int(gateway_decimal)
    channel_index = int(channel_index)
    if gateway_decimal <= 0 or gateway_decimal > 0xFFFFFFFF:
        raise ValueError("gateway")
    if channel_index < 0 or channel_index > 7:
        raise ValueError("channel")
    return {
        "from": gateway_decimal,
        "channel": channel_index,
        "type": "sendtext",
        "payload": text,
    }


def relay_mesh_body(item, room):
    if item.get("kind") != "text":
        raise ValueError("text")
    return {
        "room": room,
        "nick": item["nick"],
        "text": item["text"],
        "node": item["node"],
    }


def outbox_item_ok(item):
    """A website row may go to the radio only when it is marked and short."""
    if not isinstance(item, dict):
        return False
    if "lat" in item or "lon" in item or "latitude" in item or "longitude" in item:
        return False
    text = item.get("text")
    if not isinstance(text, str):
        return False
    raw = text.encode("utf-8")
    if len(raw) < 1 or len(raw) > MAX_MESH_BYTES:
        return False
    return True


def hmac_hex(secret, ts, signed):
    return hmac.new(
        str(secret).encode("utf-8"),
        (str(ts) + "." + str(signed)).encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def is_echo(text, node, gateway_node, memory, now, window=120):
    if str(node or "").lower() != str(gateway_node or "").lower():
        return False
    for old, ts in memory:
        if old == text and 0 <= now - ts < window:
            return True
    return False


def remember_outbound(text, now, memory, window=120):
    kept = [(old, ts) for old, ts in memory if now - ts < window]
    kept.append((text, now))
    return kept


class Gate:
    def __init__(self, gap, per_hour):
        self.gap = int(gap)
        self.per_hour = int(per_hour)
        self.stamps = []

    def allow(self, key, now):
        self.stamps = [(k, ts) for k, ts in self.stamps if now - ts < 3600 and now - ts >= 0]
        recent = [ts for k, ts in self.stamps if k == key]
        if recent and now - max(recent) < self.gap:
            return False
        if len(recent) >= self.per_hour:
            return False
        self.stamps.append((key, now))
        return True


def config_problems(cfg):
    """Refuse to run while the example placeholders are still in the file."""
    problems = []
    if not isinstance(cfg, dict):
        return ["config"]
    host = str(cfg.get("broker_host") or "")
    if host == "" or host.startswith("YOUR_") or "example" in host.lower():
        problems.append("broker_host")
    user = str(cfg.get("broker_username") or "")
    password = str(cfg.get("broker_password") or "")
    if user == "" or user.startswith("YOUR_") or user.startswith("REPLACE"):
        problems.append("broker_username")
    if password == "" or password.startswith("YOUR_") or password.startswith("REPLACE"):
        problems.append("broker_password")
    node = str(cfg.get("gateway_node_id") or "")
    if NODE_RE.fullmatch(node) is None or node.lower() == "!00000000":
        problems.append("gateway_node_id")
    decimal = int(cfg.get("gateway_node_decimal") or 0)
    if decimal <= 0:
        problems.append("gateway_node_decimal")
    elif NODE_RE.fullmatch(node):
        if decimal != node_to_decimal(node):
            problems.append("gateway_node_decimal")
    if cfg.get("mode") not in ("json", "protobuf"):
        problems.append("mode")
    if int(cfg.get("max_mesh_bytes") or MAX_MESH_BYTES) > MAX_MESH_BYTES:
        problems.append("max_mesh_bytes")
    if int(cfg.get("hop_limit") or 0) != 0:
        problems.append("hop_limit")
    room = str(cfg.get("room") or "")
    if re.fullmatch(r"[A-Za-z0-9_-]{1,32}", room) is None:
        problems.append("room")
    secret = str(cfg.get("secret_file") or "")
    if secret == "" or "REPLACE" in secret or secret.endswith("relay-secret.example"):
        problems.append("secret_file")
    url = str(cfg.get("relay_url") or "")
    if not url.startswith("https://") or "relay.php" not in url:
        problems.append("relay_url")
    return problems
