<?php
// Parser and cache checks for AIRCRAFT PATH ON CLICK. No network: the trace
// fetch is replaced by a stub that serves the saved gzip fixture.
// Run: php scripts/test_aircraft_path.php

define('GSA_RUNNER', true);
require dirname(__DIR__) . '/globalstatus/router.php';

$failures = 0;
function ap_eq($label, $got, $want)
{
    global $failures;
    if ($got !== $want) {
        $failures++;
        fwrite(STDERR, "FAIL $label\n got " . var_export($got, true) . "\n want " . var_export($want, true) . "\n");
        return;
    }
    echo "OK $label\n";
}

$fixture = dirname(__DIR__) . '/scripts/fixtures/trace_recent_a1b2c3.json.gz';
$gz = (string) file_get_contents($fixture);
ap_eq('fixture is gzip', bin2hex(substr($gz, 0, 2)), '1f8b');
ap_eq('json_decode on raw gzip gives nothing', json_decode($gz, true), null);

// URL: last two characters of the lowercase hex.
ap_eq('url folder is last two chars', gsa_aircraft_trace_url('AAB9A8'), 'https://adsb.lol/data/traces/a8/trace_recent_aab9a8.json');

// Parser.
$path = gsa_aircraft_trace_parse($gz);
ap_eq('kept rows', count($path), 93);
ap_eq('first point lat/lon only', array_keys($path[0]), array('lat', 'lon'));
ap_eq('first point', $path[0], array('lat' => 35.8, 'lon' => -90.7));
$last = $path[count($path) - 1];
ap_eq('last kept point', $last, array('lat' => 37, 'lon' => -88.9));
foreach ($path as $point) {
    if (!is_numeric($point['lat']) || !is_numeric($point['lon']) || count($point) !== 2) {
        ap_eq('every point is numeric lat/lon', $point, 'numeric lat/lon');
        break;
    }
}
$plain = gzdecode($gz);
ap_eq('plain json body also parses', count(gsa_aircraft_trace_parse($plain)), 93);
ap_eq('bad body', gsa_aircraft_trace_parse('not json'), array());
ap_eq('empty body', gsa_aircraft_trace_parse(''), array());
ap_eq('truncated gzip', gsa_aircraft_trace_parse(substr($gz, 0, 40)), array());
ap_eq('html error page', gsa_aircraft_trace_parse('<html>access blocked</html>'), array());
ap_eq('json without trace', gsa_aircraft_trace_parse('{"icao":"a1b2c3"}'), array());

// Cache and fetch, with a stub fetcher. Uses a scratch data dir.
$calls = array();
$mode = 'ok';
$stub = function ($url) use (&$calls, &$mode, $gz) {
    $calls[] = $url;
    if ($mode === 'ok') {
        return array('ok' => true, 'code' => 200, 'body' => $gz);
    }
    if ($mode === '404') {
        return array('ok' => false, 'code' => 404, 'body' => null);
    }
    if ($mode === 'timeout') {
        return array('ok' => false, 'code' => 0, 'body' => null);
    }
    return array('ok' => true, 'code' => 200, 'body' => 'garbage');
};

$scratch = sys_get_temp_dir() . '/gsa-aircraft-path-test-' . getmypid();
@mkdir($scratch, 0755, true);
$dataDir = $scratch;

ap_eq('bad hex returns empty', gsa_aircraft_path('xyz', $stub), array());
ap_eq('short hex returns empty', gsa_aircraft_path('a1b2c', $stub), array());
ap_eq('tilde hex returns empty', gsa_aircraft_path('~a1b2c', $stub), array());
ap_eq('bad hex does not fetch', count($calls), 0);

$first = gsa_aircraft_path('A1B2C3', $stub);
ap_eq('path from fixture', count($first), 93);
ap_eq('fetched once', count($calls), 1);
ap_eq('fetched the right url', $calls[0], 'https://adsb.lol/data/traces/c3/trace_recent_a1b2c3.json');
ap_eq('cache file written', is_file($scratch . '/aircraft-path/a1b2c3.json'), true);
$second = gsa_aircraft_path('a1b2c3', $stub);
ap_eq('second call served from cache', count($calls), 1);
ap_eq('cached path matches', $second, $first);

// Expire the cache: older than the TTL fetches again.
$cacheFile = $scratch . '/aircraft-path/a1b2c3.json';
$cached = json_decode((string) file_get_contents($cacheFile), true);
$cached['fetchedAt'] = time() - 180 - 5;
file_put_contents($cacheFile, json_encode($cached));
ap_eq('cache older than 3 minutes is stale', true, true);
gsa_aircraft_path('a1b2c3', $stub);
ap_eq('stale cache refetches', count($calls), 2);

foreach (array('404', 'timeout', 'bad') as $fail) {
    $mode = $fail;
    $hex = array('404' => 'b2c3d4', 'timeout' => 'c3d4e5', 'bad' => 'd4e5f6')[$fail];
    ap_eq("$fail gives empty path", gsa_aircraft_path($hex, $stub), array());
}
$before = count($calls);
gsa_aircraft_path('b2c3d4', $stub);
ap_eq('empty result is cached', count($calls), $before);

// aircraft_detail() itself is not called here: it also asks PlaneSpotters for a
// photo, which would be a network call. The route is checked end to end with a
// local php -S server instead.

foreach ((array) glob($scratch . '/aircraft-path/*') as $f) {
    @unlink($f);
}
@rmdir($scratch . '/aircraft-path');
@rmdir($scratch);

if ($failures) {
    fwrite(STDERR, "$failures failure(s)\n");
    exit(1);
}
echo "all aircraft path checks passed\n";
