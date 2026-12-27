
// GS-247 unit tests: hop-line link payload & colour mapping, telemetry in presence payload,
// ACK badge state transitions, offline queue cap/expiry/flush, DM isolation from Global Chat,
// traceroute encode/decode.
const assert = require("assert");
const path = require("path");
const ROOT = path.resolve(__dirname, "..", "..", "..");
const C = require(path.join(ROOT, "globalstatus", "mesh-chat.js"));
const M = require(path.join(ROOT, "globalstatus", "mesh-device.js"));
let n = 0;
function t(name, fn) { fn(); n += 1; console.log("ok  " + name); }

t("link colour mapping by SNR / RSSI", () => {
  assert.strictEqual(C.linkQuality(5).color, "#12b76a");
  assert.strictEqual(C.linkQuality(9.75).level, "strong");
  assert.strictEqual(C.linkQuality(0).color, "#f59e0b");
  assert.strictEqual(C.linkQuality(-5).level, "medium");
  assert.strictEqual(C.linkQuality(-5.5).color, "#f87171");
  assert.strictEqual(C.linkQuality(undefined, -95).level, "strong");
  assert.strictEqual(C.linkQuality(undefined, -100).level, "medium");
  assert.strictEqual(C.linkQuality(undefined, -120).level, "weak");
  const u = C.linkQuality(undefined, undefined);
  assert.strictEqual(u.color, "#38bdf8"); assert.strictEqual(u.dashed, true);
  // SNR wins over RSSI when both are known
  assert.strictEqual(C.linkQuality(-9, -80).level, "weak");
});

t("presence payload carries neighbour coords, snr, rssi, hopsAway + telemetry", () => {
  const p = C.presencePayload(
    { nodeId: "!aaaa0001", shortName: "WILL", longName: "Will Radio", lat: 35.8, lon: -90.7, locSource: "radio-gps", battery: 88, voltage: 4.05 },
    [
      { nodeId: "!bbbb0002", shortName: "LEE", lat: 35.9, lon: -90.6, snr: 7.5, rssi: -91, hops: 1, battery: 64 },
      { nodeId: "!cccc0003", shortName: "NOGPS", snr: -8, hopsAway: 2 },
      { nodeId: "!dddd0004", viaMqtt: true, lat: 1, lon: 1 },
      { nodeId: "!aaaa0001", lat: 35.8, lon: -90.7 },
    ]);
  assert.strictEqual(p.neighbors.length, 2);
  const lee = p.neighbors[0];
  assert.deepStrictEqual([lee.lat, lee.lon, lee.snr, lee.rssi, lee.hops, lee.hopsAway, lee.battery], [35.9, -90.6, 7.5, -91, 1, 1, 64]);
  const nogps = p.neighbors[1];
  assert.strictEqual(nogps.lat, undefined); assert.strictEqual(nogps.hopsAway, 2);
  assert.deepStrictEqual(p.telemetry, { battery: 88, voltage: 4.05 });
});

t("hop lines: radio -> neighbour, and one line between site radios that hear each other", () => {
  const peers = [
    { nodeId: "!a", shortName: "WILL", lat: 35.8, lon: -90.7, neighbors: [
      { nodeId: "!n1", shortName: "RIDGE", lat: 35.85, lon: -90.6, snr: 6.25, hops: 1 },
      { nodeId: "!b", shortName: "LEE", lat: 35.7, lon: -90.9 },
      { nodeId: "!nogps", shortName: "NOGP" },
    ] },
    { nodeId: "!b", shortName: "LEE", lat: 35.7, lon: -90.9, neighbors: [
      { nodeId: "!a", rssi: -90 },
      { nodeId: "!n2", shortName: "BAY", lat: 35.6, lon: -90.8, snr: -7 },
    ] },
  ];
  const links = C.hopLinksFromPeers(peers);
  assert.strictEqual(links.length, 3, JSON.stringify(links));
  const pp = links.find((l) => l.peerToPeer);
  assert.ok(pp); assert.strictEqual(pp.snr, undefined); assert.strictEqual(pp.rssi, -90);
  assert.deepStrictEqual([pp.aName, pp.bName].sort(), ["LEE", "WILL"]);
  const ridge = links.find((l) => l.bName === "RIDGE");
  assert.strictEqual(ridge.snr, 6.25); assert.strictEqual(ridge.hops, 1);
  assert.ok(!links.some((l) => l.bName === "NOGP"));
  assert.strictEqual(C.linkQuality(pp.snr, pp.rssi).level, "strong");
});

t("ACK badge state transitions", () => {
  assert.strictEqual(C.ackBadge({ status: "queued" }).text, "Queued");
  assert.strictEqual(C.ackBadge({ status: "sending" }).key, "sending");
  assert.strictEqual(C.ackBadge({ status: "sent", awaitAck: true }).text, "Sent \u00b7 waiting for ACK");
  assert.strictEqual(C.ackBadge({ status: "sent" }).text, "Sent");
  const ack = C.ackBadge({ status: "delivered" });
  assert.strictEqual(ack.text, "\u2713 ACK"); assert.strictEqual(ack.cls, "is-ack");
  assert.strictEqual(C.ackBadge({ status: "noack" }).text, "\u26a0 No ACK");
  assert.strictEqual(C.ackBadge({ status: "failed", statusText: "No ACK \u00b7 No route" }).text, "\u26a0 No ACK \u00b7 No route");
});

t("offline queue: cap 20, 5-minute expiry, FIFO drain", () => {
  let now = 1000000;
  const q = C.createOfflineQueue({ cap: 20, ttlMs: 5 * 60e3, now: () => now });
  let dropped = 0;
  for (let i = 0; i < 23; i += 1) { const r = q.push({ i }); if (r.dropped) dropped += 1; }
  assert.strictEqual(q.size(), 20); assert.strictEqual(dropped, 3);
  let out = q.drain();
  assert.strictEqual(out[0].i, 3); assert.strictEqual(out[19].i, 22);
  assert.strictEqual(q.size(), 0);
  q.push({ i: "old" });
  now += 4 * 60e3; q.push({ i: "new" });
  now += 2 * 60e3; // old is 6 min, new is 2 min
  out = q.drain();
  assert.deepStrictEqual(out.map((x) => x.i), ["new"]);
});

t("DM isolation from public GLOBAL CHAT", () => {
  assert.strictEqual(C.isPublicBridgeable({ text: "hi", broadcast: true, to: 0xffffffff }), true);
  assert.strictEqual(C.isPublicBridgeable({ text: "secret", dm: true, broadcast: false }), false);
  assert.strictEqual(C.isPublicBridgeable({ text: "secret", broadcast: false, to: 0x1234 }), false);
  assert.strictEqual(C.isPublicBridgeable({ text: "secret", to: 0x1234 }), false);
});

t("traceroute request encodes port 70 with want_response and decodes reply", () => {
  const req = M.decodeToRadio(M.mtTracePacket({ to: 0xdeadbeef, id: 77, hopLimit: 3 }));
  assert.strictEqual(req.port, 70); assert.strictEqual(req.to, 0xdeadbeef); assert.strictEqual(req.wantAck, true);
  const rep = M.decodeFromRadio(M.mtFromTrace(77, 0xdeadbeef, 0x433a1b2c, [], [30], [], 7.5, -91));
  assert.strictEqual(rep.port, 70); assert.strictEqual(rep.requestId, 77);
  assert.deepStrictEqual(rep.trace.snrBack, [7.5]); assert.strictEqual(rep.snr, 7.5); assert.strictEqual(rep.rssi, -91);
  const rep2 = M.decodeFromRadio(M.mtFromTrace(78, 0x0badf00d, 0x433a1b2c, [0x1a2b3c4d], [-40, 28], [26], 5, -95));
  assert.deepStrictEqual(rep2.trace.routeBack, ["!1a2b3c4d"]); assert.deepStrictEqual(rep2.trace.snrBack, [-10, 7]);
});

t("MeshCore status response decode (battery / RSSI)", () => {
  const b = Uint8Array.from([0x87, 0, 0xa1, 0xb2, 0xc3, 0xd4, 0, 0, 0xb8, 0x0f, 0, 0, 0x9c, 0xff, 0xa6, 0xff].concat(new Array(40).fill(0)));
  const ev = M.decodeMeshCore(b);
  assert.strictEqual(ev.type, "mcStatus"); assert.strictEqual(ev.fromId, "!a1b2c3d4");
  assert.strictEqual(ev.voltage, 4.02); assert.strictEqual(ev.rssi, -90);
});

console.log("\n" + n + " GS-247 unit tests passed");
