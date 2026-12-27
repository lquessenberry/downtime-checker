"""Optional ServiceEnvelope codec.

Imports the operator-installed meshtastic package when it is present.
That package is GPL-3.0 and is not copied into this folder. Encrypted
MeshPacket payloads are skipped. This file does not embed the default
channel key and does not implement AES.
"""


def library_available():
    try:
        from meshtastic.protobuf import mqtt_pb2  # noqa: F401
    except ImportError:
        return False
    return True


def decode_envelope(raw):
    """Return a small dict, or None when the library is not installed."""
    try:
        from meshtastic.protobuf import mesh_pb2, mqtt_pb2, portnums_pb2
    except ImportError:
        return None
    if not isinstance(raw, (bytes, bytearray)):
        return {"type": "unknown"}
    env = mqtt_pb2.ServiceEnvelope()
    try:
        env.ParseFromString(bytes(raw))
    except Exception:
        return {"type": "unknown"}
    packet = env.packet
    which = packet.WhichOneof("payload_variant")
    sender = int(getattr(packet, "from") or 0)
    packet_id = int(packet.id or 0)
    if which == "encrypted":
        return {"type": "encrypted", "from": sender, "id": packet_id}
    if which != "decoded":
        return {"type": "unknown"}
    port = int(packet.decoded.portnum)
    if port == int(portnums_pb2.PortNum.POSITION_APP):
        return {"type": "position", "from": sender, "id": packet_id, "payload": {}}
    if port == int(portnums_pb2.PortNum.TEXT_MESSAGE_APP):
        try:
            text = packet.decoded.payload.decode("utf-8")
        except UnicodeDecodeError:
            return {"type": "unknown"}
        return {"type": "text", "from": sender, "id": packet_id, "payload": {"text": text}}
    if port == int(portnums_pb2.PortNum.NODEINFO_APP):
        user = mesh_pb2.User()
        try:
            user.ParseFromString(packet.decoded.payload)
        except Exception:
            return {"type": "unknown"}
        return {
            "type": "nodeinfo",
            "from": sender,
            "id": packet_id,
            "payload": {
                "id": user.id,
                "shortname": user.short_name,
                "longname": user.long_name,
            },
        }
    return {"type": "other", "from": sender, "id": packet_id}


def encode_text(text, gateway_decimal, gateway_node, channel_name, channel_index, packet_id):
    """Build a zero-hop ServiceEnvelope. Returns None if the library is absent."""
    try:
        from meshtastic.protobuf import mqtt_pb2, portnums_pb2
    except ImportError:
        return None
    if not isinstance(text, str):
        raise ValueError("text")
    raw = text.encode("utf-8")
    if len(raw) < 1 or len(raw) > 200:
        raise ValueError("meshsize")
    env = mqtt_pb2.ServiceEnvelope()
    env.channel_id = str(channel_name)
    env.gateway_id = str(gateway_node)
    packet = env.packet
    setattr(packet, "from", int(gateway_decimal))
    packet.to = 0xFFFFFFFF
    packet.id = int(packet_id) & 0xFFFFFFFF
    packet.channel = int(channel_index)
    packet.hop_limit = 0
    packet.want_ack = False
    packet.via_mqtt = True
    packet.decoded.portnum = portnums_pb2.PortNum.TEXT_MESSAGE_APP
    packet.decoded.payload = raw
    return env.SerializeToString()
