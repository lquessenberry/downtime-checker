# MeshCore

Not drafted. It is a different radio protocol, not a second topic on the Meshtastic broker.

ipnet-mesh/meshcore-mqtt (GPL-3.0, https://github.com/ipnet-mesh/meshcore-mqtt) talks to a MeshCore device over TCP or serial and publishes its own topics, such as `meshcore/message/channel/<index>` and `meshcore/message/direct/<pubkey>`. That is a device bridge, not a Meshtastic ServiceEnvelope. jackcoble/meshcore-mqtt is also GPL-3.0 (https://github.com/jackcoble/meshcore-mqtt). m9wav/MeshConsole and Slofi/overmesh are MIT (https://github.com/m9wav/MeshConsole, https://github.com/Slofi/overmesh) and are separate apps.

No MeshCore code was copied. Adding it would mean a second device protocol, a second topic layout, and a second sender id. SDR stays receive-only; this stage does not transmit on SDR.
