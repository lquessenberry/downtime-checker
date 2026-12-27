<?php
declare(strict_types=1);
// GS-247: presence stores neighbour hopsAway + telemetry and returns them in the peers list.
define('GSA_MESH_RELAY_LIBRARY', true);
$tmp = sys_get_temp_dir() . '/gsa-mesh-upgrades-test-' . bin2hex(random_bytes(4));
mkdir($tmp, 0700, true);
putenv('GSA_MESH_DATA_DIR=' . $tmp);
putenv('GSA_MESH_BACKEND=json');
require_once __DIR__ . '/../../../globalstatus/mesh/relay.php';
$failed = 0;
function check(bool $ok, string $label): void { global $failed; echo ($ok ? 'ok  ' : 'FAIL ') . $label . "\n"; if (!$ok) $failed++; }

$res = gsa_mesh_accept_presence(array(
    'nodeId' => '!aaaa0001', 'shortName' => 'WILL', 'longName' => 'Will Radio', 'protocol' => 'meshtastic',
    'lat' => 35.8, 'lon' => -90.7, 'locSource' => 'radio-gps',
    'telemetry' => array('battery' => 88, 'voltage' => 4.051, 'chUtil' => 9.5, 'airUtilTx' => 1.2, 'uptime' => 86400),
    'neighbors' => array(
        array('nodeId' => '!bbbb0002', 'shortName' => 'LEE', 'lat' => 35.9, 'lon' => -90.6, 'snr' => 7.5, 'rssi' => -91, 'hopsAway' => 1, 'battery' => 64, 'voltage' => 3.85),
        array('nodeId' => '!cccc0003', 'shortName' => 'BAD', 'lat' => 35.7, 'lon' => -90.5, 'hopsAway' => 99, 'battery' => 900),
    ),
), '203.0.113.5', time(), false);
check(!empty($res['ok']), 'presence accepted');
$peers = gsa_mesh_list_peers(time());
$p = null;
foreach ($peers as $x) if ($x['nodeId'] === '!aaaa0001') $p = $x;
check($p !== null, 'peer listed');
check(isset($p['telemetry']['battery']) && $p['telemetry']['battery'] === 88 && abs($p['telemetry']['voltage'] - 4.05) < 0.001, 'peer telemetry stored');
$lee = $p['neighbors'][0] ?? array();
check(($lee['hopsAway'] ?? null) === 1 && ($lee['hops'] ?? null) === 1, 'neighbour hopsAway stored');
check(($lee['snr'] ?? null) === 7.5 && ($lee['rssi'] ?? null) === -91, 'neighbour snr/rssi stored');
check(($lee['battery'] ?? null) === 64 && abs(($lee['voltage'] ?? 0) - 3.85) < 0.001, 'neighbour telemetry stored');
$bad = $p['neighbors'][1] ?? array();
check(!isset($bad['hopsAway']) && !isset($bad['battery']), 'out-of-range hops/battery dropped');
array_map('unlink', glob($tmp . '/*') ?: array());
@rmdir($tmp);
echo $failed ? "$failed failed\n" : "all passed\n";
exit($failed ? 1 : 0);
