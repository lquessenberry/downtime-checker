# Option C — PHP peek on each poll

Not recommended. No PHP MQTT client is included.

php-mqtt/client (https://github.com/php-mqtt/client) is MIT-licensed and is pure PHP, so it can be uploaded by FTP without an extension. A request can open a socket, publish one downlink, and disconnect. That is a possible way to send. It is a poor way to receive.

A PHP page on this host cannot stay subscribed. The request ends, and so does the MQTT session. Packets published between polls are gone unless the broker keeps a persistent session for a fixed client id at QoS 1. The public Meshtastic broker is not documented as offering that, and a shared Apache account often blocks outbound 1883 and 8883. Doing the connect on every visitor poll would also open a new session per browser.

Firmware 2.8 removed JSON on the radio (https://meshtastic.org/docs/software/android/user/mqtt/). A PHP peek would then have to decode a ServiceEnvelope. The schema is GPL-3.0 (https://github.com/meshtastic/protobufs). This draft does not copy it into PHP.

Use option B for both directions. Option A is the other drafted path, and only for a private broker that speaks secure WebSockets.
