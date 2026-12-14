// Independent check of globalstatus/web-push.php with Node's crypto (a second
// implementation): Node plays the browser (P-256 key + auth secret), PHP
// encrypts a payload and signs a VAPID JWT, Node decrypts (RFC 8291/8188) and
// verifies the ES256 signature. No network.
// Run: node scripts/test_web_push_node.mjs
import { createECDH, createDecipheriv, hkdfSync, randomBytes, createPublicKey, verify } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const b64u = (b) => Buffer.from(b).toString("base64url");
let fails = 0;
const ok = (label, cond) => { if (cond) console.log("OK " + label); else { fails++; console.error("FAIL " + label); } };

const ua = createECDH("prime256v1");
ua.generateKeys();
const uaPub = ua.getPublicKey();
const auth = randomBytes(16);
const payload = JSON.stringify({ title: "Tornado Warning · Jonesboro, AR", body: "Take shelter now.", url: "/?localnews=1" });

const php = String.raw`
define('GSA_RUNNER', true);
require $argv[1] . '/globalstatus/router.php';
$k = gsa_wp_generate_vapid();
putenv('GS_VAPID_PUBLIC=' . $k['public']);
putenv('GS_VAPID_PRIVATE=' . $k['private']);
putenv('GS_VAPID_SUBJECT=mailto:test@example.com');
$v = gsa_wp_vapid();
$body = gsa_wp_encrypt($argv[4], gsa_wp_b64u_dec($argv[2]), gsa_wp_b64u_dec($argv[3]));
echo json_encode(array('body' => base64_encode($body), 'auth' => gsa_wp_vapid_header('https://fcm.googleapis.com/fcm/send/x', $v), 'pub' => $k['public']));
`;
const out = JSON.parse(execFileSync("php", ["-r", php, root, b64u(uaPub), b64u(auth), payload], { encoding: "utf8" }));

// Decrypt as a browser would.
const body = Buffer.from(out.body, "base64");
const salt = body.subarray(0, 16);
const rs = body.readUInt32BE(16);
const idlen = body[20];
const asPub = body.subarray(21, 21 + idlen);
const ct = body.subarray(21 + idlen);
ok("record size 4096", rs === 4096);
ok("keyid is a 65-byte P-256 point", idlen === 65 && asPub[0] === 4);
const secret = ua.computeSecret(asPub);
const ikm = Buffer.from(hkdfSync("sha256", secret, auth, Buffer.concat([Buffer.from("WebPush: info\0"), uaPub, asPub]), 32));
const cek = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
const nonce = Buffer.from(hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));
const d = createDecipheriv("aes-128-gcm", cek, nonce);
d.setAuthTag(ct.subarray(ct.length - 16));
const pt = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
ok("last-record delimiter 0x02", pt[pt.length - 1] === 2);
ok("payload decrypts in Node", pt.subarray(0, pt.length - 1).toString("utf8") === payload);

// VAPID JWT verifies with the public key (JWS ES256 = raw r||s, ieee-p1363).
const m = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(out.auth);
ok("vapid header shape", Boolean(m));
const pub = Buffer.from(m[4], "base64url");
ok("k is the public key", m[4] === out.pub && pub.length === 65);
const key = createPublicKey({ key: { kty: "EC", crv: "P-256", x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33)) }, format: "jwk" });
const good = verify("sha256", Buffer.from(m[1] + "." + m[2]), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(m[3], "base64url"));
ok("ES256 signature verifies in Node", good);
const claims = JSON.parse(Buffer.from(m[2], "base64url").toString());
ok("aud and exp", claims.aud === "https://fcm.googleapis.com" && claims.exp > Date.now() / 1000 && claims.exp < Date.now() / 1000 + 86400);

console.log(fails ? fails + " FAILED" : "ALL OK");
process.exit(fails ? 1 : 0);
