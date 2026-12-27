<?php
// Unit checks for scan filter + cache-if-same (#34).

$root = dirname(__DIR__) . '/globalstatus';
$dataDir = sys_get_temp_dir() . '/gsa-poll-test-' . getmypid();
@mkdir($dataDir, 0755, true);
require $root . '/poll-lib.php';

$fail = 0;
function check($ok, $msg)
{
    global $fail;
    if ($ok) {
        echo "ok  $msg\n";
        return;
    }
    $fail++;
    echo "FAIL  $msg\n";
}

$tmp = $dataDir . '/sample.json';
$payload = array('points' => array(array('id' => 'a', 'lat' => 1), array('id' => 'b', 'lat' => 2)), 'count' => 2, 'updated' => '2026-01-01T00:00:00Z');
$first = gsa_cache_put($tmp, $payload);
check(!empty($first['changed']), 'first write is a change');
$second = gsa_cache_put($tmp, $payload);
check(empty($second['changed']), 'same points skip rewrite mark');
$payload['points'][0]['lat'] = 9;
$third = gsa_cache_put($tmp, $payload);
check(!empty($third['changed']), 'changed points rewrite');

$served = gsa_cache_serve($tmp, 180);
check(is_array($served) && $served['stale'] === false, 'fresh cache is not stale');
check(($served['count'] ?? 0) === 2, 'served count');

function blank_state()
{
    return array(
        'running' => false,
        'scanId' => 0,
        'heading' => '',
        'searchId' => '',
        'total' => 0,
        'done' => 0,
        'up' => 0,
        'down' => 0,
        'startedAt' => 0,
        'finishedAt' => 0,
        'results' => array(),
    );
}

function catalog_label($id)
{
    return $id === 'us-banks' ? 'US banks' : $id;
}

function target_matches($row, $id, $country)
{
    $isUs = ($row['country'] ?? '') === 'United States';
    if ($id === 'country') {
        return strcasecmp((string) ($row['country'] ?? ''), $country) === 0;
    }
    if ($id === 'us-banks') {
        return $isUs && in_array('banks', $row['kinds'] ?? array(), true);
    }
    return true;
}

$snap = array(
    'scanId' => 9,
    'searchId' => 'everything',
    'startedAt' => 1,
    'finishedAt' => 2,
    'results' => array(
        array('address' => 'a.com', 'country' => 'United States', 'kinds' => array('banks'), 'status' => 'up'),
        array('address' => 'b.com', 'country' => 'United States', 'kinds' => array('tech'), 'status' => 'down'),
        array('address' => 'c.com', 'country' => 'France', 'kinds' => array('banks'), 'status' => 'up'),
    ),
);
$banks = gsa_filter_scan_state($snap, 'us-banks', '');
check($banks['total'] === 1, 'us-banks filters to one host');
check($banks['up'] === 1 && $banks['down'] === 0, 'us-banks counts');
check($banks['replay'] === true, 'replay flag');
$fr = gsa_filter_scan_state($snap, 'country', 'France');
check($fr['total'] === 1 && $fr['results'][0]['address'] === 'c.com', 'country filter');
$all = gsa_filter_scan_state($snap, 'everything', '');
check(count($all['results']) === 3, 'everything keeps all');

$pending = gsa_filter_scan_state(null, 'everything', '');
check(!empty($pending['pending']), 'missing snapshot is pending');

$job0 = gsa_adsb_civilian_job(0);
check(($job0['tag'] ?? '') === 'origin', 'civilian step 0 is origin');
$job3 = gsa_adsb_civilian_job(3);
check(($job3['tag'] ?? '') === 'squawk7700' && strpos((string) ($job3['url'] ?? ''), '/squawk/7700') !== false, 'civilian step 3 is squawk 7700');
$job4 = gsa_adsb_civilian_job(4);
check(($job4['tag'] ?? '') === 'squawk7600' && strpos((string) ($job4['url'] ?? ''), '/squawk/7600') !== false, 'civilian step 4 is squawk 7600');
$job5 = gsa_adsb_civilian_job(5);
check(($job5['tag'] ?? '') === 'squawk7500' && strpos((string) ($job5['url'] ?? ''), '/squawk/7500') !== false, 'civilian step 5 is squawk 7500');
$job6 = gsa_adsb_civilian_job(6);
check(($job6['tag'] ?? '') === 'origin', 'civilian cycle repeats');

$nowMs = (int) round(microtime(true) * 1000);
$pruned = gsa_aircraft_live_prune(array(
    'normal' => array('hex' => 'abc123', 'squawk' => '1200', 'ts' => $nowMs - (20 * 60 * 1000), 'lat' => 1, 'lon' => 2),
    'emerg' => array('hex' => 'def456', 'squawk' => '7600', 'ts' => $nowMs - (30 * 60 * 1000), 'lat' => 3, 'lon' => 4),
    'fresh' => array('hex' => 'aaa111', 'squawk' => '2000', 'ts' => $nowMs - 1000, 'lat' => 5, 'lon' => 6),
));
check(!isset($pruned['normal']), 'normal aircraft older than 15 min is dropped');
check(isset($pruned['emerg']), 'emergency squawk is kept past 15 min');
check(isset($pruned['fresh']), 'fresh aircraft is kept');
$prunedOld = gsa_aircraft_live_prune(array(
    'emerg' => array('hex' => 'def456', 'squawk' => '7700', 'ts' => $nowMs - (50 * 60 * 1000), 'lat' => 1, 'lon' => 1),
));
check(!isset($prunedOld['emerg']), 'emergency squawk older than 45 min is dropped');

$many = array();
for ($i = 0; $i < 2502; $i++) {
    $many['n' . $i] = array('hex' => sprintf('%06x', $i), 'squawk' => '1200', 'ts' => $nowMs - $i, 'lat' => 1, 'lon' => 1);
}
$many['em'] = array('hex' => 'ab9d2c', 'squawk' => '7500', 'ts' => $nowMs - 999999, 'lat' => 10, 'lon' => 10);
list($layer,) = gsa_aircraft_publish($many, array('source' => 'test'));
$keptHex = array();
foreach (($layer['points'] ?? array()) as $point) {
    $keptHex[(string) ($point['hex'] ?? '')] = true;
}
check(isset($keptHex['ab9d2c']), 'publish cap keeps an emergency squawk');
check(count($layer['points'] ?? array()) <= 2500, 'publish cap stays at 2500');

passthru('rm -rf ' . escapeshellarg($dataDir));
echo $fail ? "\n$fail failed\n" : "\nall passed\n";
exit($fail ? 1 : 0);
