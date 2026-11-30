<?php
// HealthMap is fetched only by the poller. HTTP visitors only read the cache.

define('GSA_RUNNER', true);
$root = dirname(__DIR__) . '/globalstatus';
require $root . '/router.php';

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

$tmp = sys_get_temp_dir() . '/gsa-disease-test-' . getmypid();
@mkdir($tmp, 0755, true);
$dataDir = $tmp;
$fetches = 0;
$GLOBALS['gsa_disease_fetch_hook'] = static function () use (&$fetches) {
    $fetches++;
    return array(
        'markers' => array(
            array(
                'lat' => 40.7,
                'lon' => -74.0,
                'place_name' => 'Test City',
                'place_id' => 'hook-1',
                'alertids' => array(1),
                'label' => 'Test outbreak',
            ),
        ),
    );
};

$empty = disease_snapshot();
check(($empty['error'] ?? '') === 'Awaiting poller' && ($empty['count'] ?? -1) === 0, 'snapshot with no cache does not fetch (awaiting poller)');
check($fetches === 0, 'snapshot without a cache file does not call HealthMap');
check(str_contains((string) ($empty['attribution'] ?? ''), 'healthmap.org'), 'snapshot includes HealthMap attribution');

file_put_contents($tmp . '/disease-cache.json', json_encode(array(
    'fetchedAt' => time(),
    'source' => 'healthmap.org',
    'sourceUrl' => 'https://www.healthmap.org/en/',
    'updated' => gmdate('Y-m-d\TH:i:s\Z'),
    'stale' => false,
    'count' => 1,
    'points' => array(array('id' => 'cached', 'name' => 'Cached alert', 'lat' => 1, 'lon' => 2)),
)));
$served = disease_snapshot();
check(($served['count'] ?? 0) === 1 && ($served['points'][0]['id'] ?? '') === 'cached', 'snapshot serves the poller cache');
check($fetches === 0, 'snapshot with a cache file still does not fetch');
check($served['stale'] === false, 'fresh cache is not stale');
check(str_contains((string) $served['attribution'], 'never reach HealthMap'), 'cached copy keeps the attribution');

// Expire the hand-written cache so the poller is allowed to fetch again.
$stale = json_decode((string) file_get_contents($tmp . '/disease-cache.json'), true);
$stale['fetchedAt'] = time() - 400;
file_put_contents($tmp . '/disease-cache.json', json_encode($stale));
$refreshed = disease_refresh();
check($fetches === 1, 'poller refresh fetches once when the cache is stale (fetches=' . $fetches . ')');
check(($refreshed['count'] ?? 0) === 1 && ($refreshed['points'][0]['id'] ?? '') === 'hook-1', 'refresh writes points from the hook');
check(str_contains((string) ($refreshed['attribution'] ?? ''), 'healthmap.org'), 'refresh includes attribution');

$after = disease_snapshot();
check($fetches === 1, 'a later snapshot does not fetch again');
check(($after['count'] ?? 0) === ($refreshed['count'] ?? -1), 'snapshot after refresh serves the new cache');

// HTTP-style: clear runner mode by wrapping refresh when gsa_runner_mode is true
// (already true here). Simulate a non-runner call by temporarily using snapshot only.
$fetches_before = $fetches;
disease_snapshot();
check($fetches === $fetches_before, 'snapshot never increments the HealthMap hook');

foreach (glob($tmp . '/*') as $f) {
    @unlink($f);
}
@rmdir($tmp);

echo ($fail ? "$fail failed\n" : "0 failed\n");
exit($fail ? 1 : 0);
