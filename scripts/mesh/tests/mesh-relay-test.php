<?php
declare(strict_types=1);

define('GSA_MESH_RELAY_LIBRARY', true);
require dirname(__DIR__, 3) . '/globalstatus/mesh/relay.php';

$failed = 0;

function check(bool $ok, string $label): void
{
    global $failed;
    if ($ok) {
        echo "ok  $label\n";
        return;
    }
    $failed += 1;
    echo "FAIL $label\n";
}

check(gsa_mesh_clean_text('<b>hi</b>') === 'hi', 'strip tags');
check(gsa_mesh_clean_text("&lt;b&gt;yo&lt;/b&gt;") === 'yo', 'decode then strip');
check(gsa_mesh_clean_text("hello\nthere") === 'hello there', 'control characters become a space');
check(gsa_mesh_clean_text('see https://example.com/x now') === 'see now', 'url removed');
check(gsa_mesh_clean_text('www.example.com') === '', 'www removed');
check(gsa_mesh_clean_text("a\x01b") === 'ab', 'control byte removed');

check(gsa_mesh_valid_nick('ab') === true, 'nick ab');
check(gsa_mesh_valid_nick('a') === false, 'nick too short');
check(gsa_mesh_valid_nick('has space') === false, 'nick space');
check(gsa_mesh_valid_nick('name_1-ok') === true, 'nick symbols');
check(gsa_mesh_valid_nick(str_repeat('a', 25)) === false, 'nick too long');
check(gsa_mesh_valid_room('global') === true, 'room global');
check(gsa_mesh_valid_room('') === false, 'room empty');

$blur = gsa_mesh_blur(40.7128, -74.006);
check($blur === array('lat' => 40.75, 'lon' => -74.0), 'blur New York');
$south = gsa_mesh_blur(-33.9249, 18.4241);
check($south === array('lat' => -34.0, 'lon' => 18.5), 'blur Cape Town');
check(gsa_mesh_blur(91, 0) === null, 'blur rejects off-globe');
check(gsa_mesh_blur(null, 10) === null, 'blur needs both');

$gap = gsa_mesh_rate_decision(array(1000), 1002);
check($gap['ok'] === false && $gap['retrySec'] === 1, '3 second gap');
check(gsa_mesh_rate_decision(array(1000), 1003)['ok'] === true, 'gap clear');
$hour = array();
for ($i = 0; $i < 30; $i += 1) {
    $hour[] = 1000 + $i;
}
$blocked = gsa_mesh_rate_decision($hour, 2000);
check($blocked['ok'] === false && $blocked['retrySec'] === 2600, '30 per hour');

function wipe(string $dir): void
{
    if (!is_dir($dir)) {
        return;
    }
    $items = scandir($dir);
    if (!is_array($items)) {
        return;
    }
    foreach ($items as $item) {
        if ($item === '.' || $item === '..') {
            continue;
        }
        $path = $dir . '/' . $item;
        if (is_dir($path)) {
            wipe($path);
        } else {
            unlink($path);
        }
    }
    rmdir($dir);
}

function roundtrip(string $backend, string $dir): void
{
    wipe($dir);
    mkdir($dir, 0700, true);
    putenv('GSA_MESH_BACKEND=' . $backend);
    putenv('GSA_MESH_DATA_DIR=' . $dir);
    $now = time();
    $first = gsa_mesh_accept(array(
        'room' => 'global',
        'nick' => 'ada',
        'text' => '<b>hello</b> https://example.com',
        'lat' => 40.7128,
        'lon' => -74.006,
    ), '203.0.113.10', $now);
    check(!empty($first['ok']), "$backend accept");
    check($first['message']['text'] === 'hello', "$backend cleaned text");
    check($first['message']['lat'] === 40.75 && $first['message']['lon'] === -74.0, "$backend stored blur");
    $raw = json_encode($first);
    check(is_string($raw) && strpos($raw, '203.0.113.10') === false, "$backend response hides the raw IP");
    $again = gsa_mesh_accept(array(
        'room' => 'global',
        'nick' => 'ada',
        'text' => 'second',
    ), '203.0.113.10', $now + 1);
    check(empty($again['ok']) && ($again['error'] ?? '') === 'rate', "$backend rate limit");
    $other = gsa_mesh_store_message('global', 'bea', 'from the bridge', null, $now + 1);
    check($other > (int) $first['message']['id'], "$backend bridge store skips the visitor cap");
    $page = gsa_mesh_poll_room('global', 0);
    check(count($page) === 2, "$backend poll window");
    check($page[0]['text'] === 'hello' && $page[1]['nick'] === 'bea', "$backend poll order");
    $newer = gsa_mesh_poll_room('global', (int) $first['message']['id']);
    check(count($newer) === 1 && $newer[0]['nick'] === 'bea', "$backend since");
    $dump = '';
    foreach (scandir($dir) ?: array() as $item) {
        if ($item === '.' || $item === '..' || $item === 'salt.bin') {
            continue;
        }
        $dump .= (string) file_get_contents($dir . '/' . $item);
    }
    check(strpos($dump, '203.0.113.10') === false, "$backend disk hides the raw IP");
    check(strpos($dump, '40.7128') === false, "$backend disk hides the precise fix");
    wipe($dir);
}

if (gsa_mesh_sqlite_usable()) {
    roundtrip('sqlite', sys_get_temp_dir() . '/gsa-mesh-test-sqlite-' . getmypid());
} else {
    echo "ok  sqlite driver absent, JSON fallback is the live path\n";
}
roundtrip('json', sys_get_temp_dir() . '/gsa-mesh-test-json-' . getmypid());

function stage2(string $dir): void
{
    wipe($dir);
    mkdir($dir, 0700, true);
    $secret = 'test-secret-not-real-01';
    file_put_contents($dir . '/secret.txt', $secret . "\n");
    putenv('GSA_MESH_BACKEND=json');
    putenv('GSA_MESH_DATA_DIR=' . $dir);
    putenv('GSA_MESH_SECRET_FILE=' . $dir . '/secret.txt');
    $now = time();
    $anchor = gsa_mesh_store_message('global', 'bea', 'already here', null, $now);

    $web = gsa_mesh_accept(array(
        'room' => 'global',
        'nick' => 'ada',
        'text' => 'hello mesh',
        'source' => 'mesh',
        'node' => '!04388e30',
        'radio' => true,
        'lat' => 40.7128,
        'lon' => -74.006,
    ), '203.0.113.20', $now);
    check(!empty($web['ok']), 'web accept with radio');
    check($web['message']['source'] === 'web', 'browser cannot set source mesh');
    check($web['message']['node'] === null, 'browser cannot set a node id');
    check($web['message']['radio'] === true, 'radio flag stored');
    check($web['message']['lat'] === 40.75, 'website blur still stored');

    $fat = gsa_mesh_accept(array(
        'room' => 'global',
        'nick' => 'ada',
        'text' => str_repeat('a', 201),
        'radio' => true,
    ), '203.0.113.20', $now + 3);
    check(empty($fat['ok']) && ($fat['error'] ?? '') === 'meshsize', 'radio text over 200 bytes');

    $plain = gsa_mesh_accept(array(
        'room' => 'global',
        'nick' => 'ada',
        'text' => str_repeat('b', 201),
    ), '203.0.113.21', $now + 3);
    check(!empty($plain['ok']) && $plain['message']['radio'] === false, 'long website text stays off the radio');

    $mesh = gsa_mesh_accept_mesh(array(
        'room' => 'global',
        'nick' => '8e30',
        'text' => 'from the radio',
        'node' => '!04388e30',
        'lat' => 35.8026,
        'lon' => -90.6685,
        'radio' => true,
    ), $now + 10);
    check(!empty($mesh['ok']), 'mesh accept');
    check($mesh['message']['source'] === 'mesh', 'mesh source');
    check($mesh['message']['nick'] === '8e30', 'short node name');
    check($mesh['message']['node'] === '!04388e30', 'node id stored');
    check($mesh['message']['lat'] === null && $mesh['message']['lon'] === null, 'mesh row has no position');
    check($mesh['message']['radio'] === false, 'mesh row is not queued back to the radio');

    $badNode = gsa_mesh_accept_mesh(array(
        'room' => 'global',
        'nick' => '8e30',
        'text' => 'nope',
        'node' => '04388e30',
    ), $now + 12);
    check(empty($badNode['ok']) && ($badNode['error'] ?? '') === 'node', 'node id shape');

    $cold = gsa_mesh_outbox('global', 0);
    check($cold['messages'] === array() && $cold['next'] >= (int) $mesh['message']['id'], 'outbox since 0 sends nothing');
    $box = gsa_mesh_outbox('global', $anchor);
    check(count($box['messages']) === 1, 'outbox has the radio message');
    check($box['messages'][0]['text'] === 'hello mesh', 'outbox text');
    check(!array_key_exists('lat', $box['messages'][0]) && !array_key_exists('lon', $box['messages'][0]), 'outbox has no position fields');
    $encoded = json_encode($box);
    check(is_string($encoded) && strpos($encoded, '40.75') === false && strpos($encoded, '35.8026') === false, 'outbox hides coordinates');

    $ts = (string) $now;
    $body = '{"room":"global","nick":"8e30","text":"signed","node":"!04388e30"}';
    $mac = gsa_mesh_hmac_hex($secret, $ts, $body);
    $_SERVER['HTTP_X_GSA_MESH_TS'] = $ts;
    $_SERVER['HTTP_X_GSA_MESH_HMAC'] = $mac;
    check(gsa_mesh_hmac_ok($body, $now) === true, 'hmac accepts the body');
    $_SERVER['HTTP_X_GSA_MESH_HMAC'] = str_repeat('ab', 32);
    check(gsa_mesh_hmac_ok($body, $now) === false, 'hmac rejects a bad tag');
    $_SERVER['HTTP_X_GSA_MESH_HMAC'] = $mac;
    check(gsa_mesh_hmac_ok($body, $now + 500) === false, 'hmac rejects a stale timestamp');
    check(gsa_mesh_hmac_ok('outbox.global.1', $now) === false, 'hmac is bound to the signed text');

    file_put_contents($dir . '/secret.txt', "REPLACE_WITH_LONG_RANDOM_SECRET\n");
    check(gsa_mesh_secret() === '', 'placeholder secret is rejected');
    check(gsa_mesh_hmac_ok($body, $now) === false, 'placeholder secret cannot sign');

    wipe($dir);
    putenv('GSA_MESH_SECRET_FILE');
}

stage2(sys_get_temp_dir() . '/gsa-mesh-test-stage2-' . getmypid());

function dormant(string $dir): void
{
    wipe($dir);
    mkdir($dir, 0700, true);
    putenv('GSA_MESH_BACKEND=json');
    putenv('GSA_MESH_DATA_DIR=' . $dir);
    putenv('GSA_MESH_SECRET_FILE=' . $dir . '/missing.secret');
    check(gsa_mesh_bridge_enabled() === false, 'dormant: no secret file, bridge off');
    $sent = gsa_mesh_accept(array('room' => 'global', 'nick' => 'ada', 'text' => 'hi radio', 'radio' => true), '198.51.100.7', time());
    check(!empty($sent['ok']) && $sent['message']['radio'] === false, 'dormant: radio flag dropped');
    $_SERVER['HTTP_X_GSA_MESH_TS'] = (string) time();
    $_SERVER['HTTP_X_GSA_MESH_HMAC'] = str_repeat('ab', 32);
    check(gsa_mesh_hmac_ok('x') === false, 'dormant: hmac always refused');
    unset($_SERVER['HTTP_X_GSA_MESH_TS'], $_SERVER['HTTP_X_GSA_MESH_HMAC']);
    // A real-looking secret inside the web root is ignored.
    $inside = dirname(__DIR__, 3) . '/globalstatus/mesh/test-secret-' . getmypid() . '.txt';
    file_put_contents($inside, "this-is-a-long-test-secret-value\n");
    putenv('GSA_MESH_SECRET_FILE=' . $inside);
    check(gsa_mesh_bridge_enabled() === false, 'secret inside web root is rejected');
    unlink($inside);
    putenv('GSA_MESH_SECRET_FILE');
    // Cap: 500 per room is kept.
    $data = array('nextId' => 1, 'messages' => array(), 'rates' => array());
    $now = time();
    for ($i = 1; $i <= 520; $i++) {
        $data['messages'][] = array('id' => $i, 'room' => 'global', 'nick' => 'n' . $i, 'body' => 'x', 'created' => $now);
    }
    $data['messages'][] = array('id' => 521, 'room' => 'global', 'nick' => 'old', 'body' => 'x', 'created' => $now - 90000);
    gsa_mesh_prune_data($data, $now);
    check(count($data['messages']) === 500 && $data['messages'][0]['id'] === 21, 'prune keeps the newest 500 per room and drops >24 h');
    wipe($dir);
}
dormant(sys_get_temp_dir() . '/gsa-mesh-test-dormant-' . getmypid());

putenv('GSA_MESH_BACKEND');
putenv('GSA_MESH_DATA_DIR');

if ($failed > 0) {
    fwrite(STDERR, "$failed failed\n");
    exit(1);
}
echo "all passed\n";
