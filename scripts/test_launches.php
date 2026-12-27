<?php
// Parser, paging, cache and rate-limit checks for GLOBAL UPCOMING LAUNCHES.
// No network: the fetch is replaced by a stub that serves a saved page from
// The Space Devs Launch Library 2.3.0 (mode=normal). The fixture's last launch
// had its pad latitude and longitude set to null by hand to cover a pad with
// no coordinates.
// Run: php scripts/test_launches.php

define('GSA_RUNNER', true);
require dirname(__DIR__) . '/globalstatus/router.php';

$failures = 0;
function ul_eq($label, $got, $want)
{
    global $failures;
    if ($got !== $want) {
        $failures++;
        fwrite(STDERR, "FAIL $label\n got " . var_export($got, true) . "\n want " . var_export($want, true) . "\n");
        return;
    }
    echo "OK $label\n";
}

$body = (string) file_get_contents(dirname(__DIR__) . '/scripts/fixtures/launches_upcoming_2_3_0.json');
$now = strtotime('2026-12-11T14:30:00Z');

// URL: version 2.3.0, mode=normal, 100 per page, net order, 30 day window.
$url = gsa_ll_url($now);
ul_eq('url is 2.3.0 upcoming', strpos($url, 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?') === 0, true);
ul_eq('url has mode=normal', strpos($url, 'mode=normal') !== false, true);
ul_eq('url has 30 day cutoff', strpos($url, 'net__lte=2027-01-10T14%3A30%3A00Z') !== false, true);

// Parser.
$p = gsa_ll_parse($body, $now);
ul_eq('parsed ok', $p['ok'], true);
ul_eq('finished launch dropped, rest kept', count($p['launches']), 6);
ul_eq('pad without coordinates counted, not drawn', $p['noCoords'], 1);
$names = array_map(function ($l) { return $l['name']; }, $p['launches']);
ul_eq('no invented launch for the no-coordinate pad', in_array('Fixture Rocket | No Pad Coordinates', $names, true), false);
ul_eq('Success status is dropped', in_array('Long March 4B | Gaofen 7-02', $names, true), false);
$ariane = null;
foreach ($p['launches'] as $l) {
    if (strpos($l['name'], 'Ariane 62') === 0) {
        $ariane = $l;
    }
}
ul_eq('Ariane found', is_array($ariane), true);
ul_eq('Ariane fields', array_keys($ariane), array('id', 'name', 'rocket', 'provider', 'pad', 'lat', 'lon', 'net', 'status'));
ul_eq('Ariane rocket', $ariane['rocket'], 'Ariane 62');
ul_eq('Ariane net is UTC', $ariane['net'], '2026-12-18T00:36:00Z');
ul_eq('Ariane pad lat', $ariane['lat'], 5.256319);
ul_eq('Ariane pad lon is a number', is_float($ariane['lon']), true);
ul_eq('Ariane pad name present', $ariane['pad'] !== '', true);
ul_eq('Ariane provider present', $ariane['provider'] !== '', true);
ul_eq('next is null on the last page', $p['next'], null);

// Bad bodies.
ul_eq('garbage body', gsa_ll_parse('<html>', $now)['ok'], false);
ul_eq('no results key', gsa_ll_parse('{"detail":"Request was throttled."}', $now)['ok'], false);

// A next link is followed only on the 2.3.0 launches endpoint.
$page = json_decode($body, true);
$page['next'] = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=100&offset=100';
ul_eq('next kept when on 2.3.0', gsa_ll_parse(json_encode($page), $now)['next'], $page['next']);
$page['next'] = 'https://ll.thespacedevs.com/2.2.0/launches/upcoming/?limit=100&offset=100';
ul_eq('next on 2.2.0 ignored', gsa_ll_parse(json_encode($page), $now)['next'], null);
$page['next'] = 'https://evil.example/2.3.0/launches/upcoming/?x=1';
ul_eq('next on another host ignored', gsa_ll_parse(json_encode($page), $now)['next'], null);

// Old and far-away launches.
$page = json_decode($body, true);
$page['results'][1]['net'] = '2026-12-09T06:00:00Z';
$page['results'][2]['net'] = '2027-02-01T00:00:00Z';
$q = gsa_ll_parse(json_encode($page), $now);
ul_eq('older than a day and past 30 days are dropped', count($q['launches']), 4);

// Paging: two pages, the second one comes from the next link.
$calls = array();
$page1 = json_decode($body, true);
$page1['results'] = array_slice($page1['results'], 0, 4);
$page1['next'] = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=100&offset=4';
$page2 = json_decode($body, true);
$page2['results'] = array_slice($page2['results'], 4);
$stub = function ($u) use (&$calls, $page1, $page2) {
    $calls[] = $u;
    return array('ok' => true, 'code' => 200, 'body' => json_encode(count($calls) === 1 ? $page1 : $page2));
};
$built = gsa_ll_build($now, $stub);
ul_eq('paging made two calls', $built['calls'], 2);
ul_eq('paging second call used next link', $calls[1], $page1['next']);
ul_eq('paging merged launches', $built['payload']['count'], 6);
ul_eq('paging summed no-coordinate pads', $built['payload']['noCoords'], 1);
$nets = array_map(function ($l) { return $l['net']; }, $built['payload']['launches']);
$sorted = $nets;
sort($sorted);
ul_eq('launches sorted by time', $nets, $sorted);

// Cache, rate limit, and failures, in a throwaway data folder.
$dataDir = sys_get_temp_dir() . '/gs-launches-test-' . getmypid();
@mkdir($dataDir, 0755, true);
$count = 0;
$ok = function ($u) use (&$count, $body) {
    $count++;
    return array('ok' => true, 'code' => 200, 'body' => $body);
};
$s1 = gsa_launches_snapshot($ok, $now);
ul_eq('first call fetches once', $count, 1);
ul_eq('first call count', $s1['count'], 6);
ul_eq('first call not stale', $s1['stale'], false);
$s2 = gsa_launches_snapshot($ok, $now + 20 * 60);
ul_eq('20 minutes later serves cache, no call', $count, 1);
ul_eq('cache payload', $s2['count'], 6);
$fail = function ($u) use (&$count) {
    $count++;
    return array('ok' => false, 'code' => 429, 'body' => null);
};
$s3 = gsa_launches_snapshot($fail, $now + 31 * 60);
ul_eq('after 31 minutes a refresh is tried', $count, 2);
ul_eq('429 serves stale cache', $s3['stale'], true);
ul_eq('stale cache keeps launches', $s3['count'], 6);
$s4 = gsa_launches_snapshot($ok, $now + 40 * 60);
ul_eq('no retry during the 429 back-off', $count, 2);
ul_eq('still stale during back-off', $s4['stale'], true);
$s5 = gsa_launches_snapshot($ok, $now + 62 * 60);
ul_eq('retry after the back-off', $count, 3);
ul_eq('recovered, not stale', $s5['stale'], false);

// No cache and a failing upstream: a clean empty list with a note.
$dataDir = sys_get_temp_dir() . '/gs-launches-test2-' . getmypid();
@mkdir($dataDir, 0755, true);
$e = gsa_launches_snapshot($fail, $now);
ul_eq('empty result when nothing cached', array($e['ok'], $e['count'], $e['launches']), array(false, 0, array()));
ul_eq('empty result has a note', isset($e['note']) && $e['note'] !== '', true);

// Never more than 12 requests in an hour, even when every refresh succeeds
// but the cache is removed each time.
$dataDir = sys_get_temp_dir() . '/gs-launches-test3-' . getmypid();
@mkdir($dataDir, 0755, true);
$count = 0;
for ($i = 0; $i < 40; $i++) {
    @unlink($dataDir . '/launches-cache.json');
    gsa_launches_snapshot($ok, $now + $i * 60);
}
ul_eq('request budget held under 15 an hour', $count <= 12, true);

foreach (array(sys_get_temp_dir() . '/gs-launches-test-' . getmypid(), sys_get_temp_dir() . '/gs-launches-test2-' . getmypid(), $dataDir) as $d) {
    foreach ((array) glob($d . '/*') as $f) {
        @unlink($f);
    }
    @rmdir($d);
}

if ($failures) {
    fwrite(STDERR, "$failures failure(s)\n");
    exit(1);
}
echo "all passed\n";
