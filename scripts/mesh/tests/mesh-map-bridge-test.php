<?php
declare(strict_types=1);

define('GSA_MESH_RELAY_LIBRARY', true);
$tmp = sys_get_temp_dir() . '/gsa-mesh-bridge-test-' . bin2hex(random_bytes(4));
mkdir($tmp, 0700, true);
putenv('GSA_MESH_DATA_DIR=' . $tmp);
putenv('GSA_MESH_BACKEND=json');

require_once __DIR__ . '/../../../globalstatus/mesh/relay.php';

$failed = 0;
function check(bool $ok, string $label): void {
    global $failed;
    if ($ok) {
        echo "ok  $label\n";
    } else {
        echo "FAIL $label\n";
        $failed++;
    }
}

$now = time() - 30;

// 1. Presence: Radio A with exact GPS + 1 OTA neighbor + 1 MQTT neighbor (must be excluded)
$resA = gsa_mesh_accept_presence(array(
    'nodeId' => '!a1b2c3d4',
    'shortName' => 'WILL',
    'longName' => 'Will Radio',
    'protocol' => 'meshtastic',
    'lat' => 30.267153,
    'lon' => -97.743057,
    'locSource' => 'radio-gps',
    'neighbors' => array(
        array('nodeId' => '!11223344', 'shortName' => 'OTA1', 'longName' => 'Hilltop Repeater', 'lat' => 30.281234, 'lon' => -97.751111, 'snr' => 6.5, 'rssi' => -92, 'hops' => 1),
        array('nodeId' => '!99887766', 'shortName' => 'MQTT', 'longName' => 'Internet Node', 'lat' => 30.300000, 'lon' => -97.700000, 'viaMqtt' => true),
    ),
), '198.51.100.1', $now, true);
check(!empty($resA['ok']), 'Radio A presence accepted');

// 2. Presence: Radio B without GPS (using site-geo fallback)
$resB = gsa_mesh_accept_presence(array(
    'nodeId' => '!d4c3b2a1',
    'shortName' => 'LEE',
    'longName' => 'Lee No-GPS Radio',
    'protocol' => 'meshcore',
    'lat' => 32.776664,
    'lon' => -96.796988,
    'locSource' => 'site-geo',
    'neighbors' => array(),
), '198.51.100.2', $now + 2, true);
check(!empty($resB['ok']), 'Radio B site-geo presence accepted');

// Reject (0,0) uninitialized GPS
$resZero = gsa_mesh_accept_presence(array(
    'nodeId' => '!00000001',
    'lat' => 0.0,
    'lon' => 0.0,
), '198.51.100.3', $now + 3, true);
check(empty($resZero['ok']) && ($resZero['status'] ?? 0) === 400, 'rejects (0,0) GPS fix');

// 3. Peers: exact coordinates, locSource preserved, MQTT neighbor excluded
$peers = gsa_mesh_list_peers($now + 10);
check(count($peers) === 2, 'peers lists both Radio A and Radio B');
$byId = array();
foreach ($peers as $p) $byId[$p['nodeId']] = $p;
check(isset($byId['!a1b2c3d4']) && abs($byId['!a1b2c3d4']['lat'] - 30.267153) < 0.00001, 'Radio A exact GPS preserved (not blurred)');
check(($byId['!a1b2c3d4']['locSource'] ?? '') === 'radio-gps', 'Radio A locSource is radio-gps');
check(count($byId['!a1b2c3d4']['neighbors'] ?? array()) === 1 && ($byId['!a1b2c3d4']['neighbors'][0]['nodeId'] ?? '') === '!11223344', 'OTA neighbor kept and MQTT neighbor excluded');
check(isset($byId['!d4c3b2a1']) && ($byId['!d4c3b2a1']['locSource'] ?? '') === 'site-geo', 'Radio B locSource is site-geo');
check(($byId['!d4c3b2a1']['protocol'] ?? '') === 'meshcore', 'Radio B protocol is meshcore');

// 4. TTL expiry (3 minutes = 180s)
$peersExpired = gsa_mesh_list_peers($now + 185);
check(count($peersExpired) === 0, 'peers auto-pruned after 3-minute TTL');

// 5. Atomic gateway claim
$c1 = gsa_mesh_claim_message(array('room' => 'global', 'messageId' => 42, 'gatewayId' => 'gw-will'), $now);
$c2 = gsa_mesh_claim_message(array('room' => 'global', 'messageId' => 42, 'gatewayId' => 'gw-lee'), $now + 1);
$c3 = gsa_mesh_claim_message(array('room' => 'global', 'messageId' => 42, 'gatewayId' => 'gw-will'), $now + 1);
check(!empty($c1['ok']) && !empty($c1['claimed']) && $c1['owner'] === 'gw-will', 'first gateway wins claim');
check(!empty($c2['ok']) && empty($c2['claimed']) && $c2['owner'] === 'gw-will', 'second gateway denied claim');
check(!empty($c3['ok']) && empty($c3['claimed']) && !empty($c3['already']), 'same gateway does not double-claim');

// 6. Gateway LoRa -> Site ingestion + server-side dedup across 2 gateways
$g1 = gsa_mesh_accept_gateway(array(
    'room' => 'global',
    'nick' => 'Hilltop1',
    'text' => 'Hello from LoRa hilltop!',
    'nodeId' => '!11223344',
    'packetId' => '987654321',
), '198.51.100.1', $now + 5, true);
$g2 = gsa_mesh_accept_gateway(array(
    'room' => 'global',
    'nick' => 'Hilltop1',
    'text' => 'Hello from LoRa hilltop!',
    'nodeId' => '!11223344',
    'packetId' => '987654321',
), '198.51.100.2', $now + 6, true);
$g3 = gsa_mesh_accept_gateway(array(
    'room' => 'global',
    'nick' => 'Hilltop1',
    'text' => 'Hello from LoRa hilltop!',
    'nodeId' => '!11223344',
    'packetId' => '', // MeshCore-style without packetId: content dedup still catches it
), '198.51.100.3', $now + 10, true);

check(!empty($g1['ok']) && empty($g1['duplicate']) && ($g1['message']['source'] ?? '') === 'mesh', 'gateway stores source=mesh message');
check(($g1['message']['node'] ?? '') === '!11223344', 'gateway stores nodeId');
check(!empty($g2['ok']) && !empty($g2['duplicate']), 'second gateway with same packetId deduped');
check(!empty($g3['ok']) && !empty($g3['duplicate']), 'second gateway with same sender+text deduped');

$polled = gsa_mesh_poll_room('global', 0);
check(count($polled) === 1, 'only one message stored in room after 3 gateway posts');

// Cleanup temp dir
foreach (glob($tmp . '/*') ?: array() as $f) @unlink($f);
@rmdir($tmp);

if ($failed > 0) {
    fwrite(STDERR, "$failed failed\n");
    exit(1);
}
echo "all passed\n";
