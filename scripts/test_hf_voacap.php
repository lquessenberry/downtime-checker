<?php
// Deck columns and the VOACAP page parser.
// The fixture is a real voacapl 0.7.7 run: New York to London, June,
// 12 UTC, SSN 100, 100 W, 0 dBi, Method 30.
// Run: php scripts/test_hf_voacap.php
// A local binary at /tmp/voacap-local is used when it is present.

require dirname(__DIR__) . '/globalstatus/hf-voacap.php';

$failed = 0;
function ok($name)
{
    echo "ok - $name\n";
}
function expect($cond, $name)
{
    global $failed;
    if ($cond) {
        ok($name);
        return;
    }
    $failed++;
    fwrite(STDERR, "not ok - $name\n");
}

$job = gsa_hf_job_from_query(array(
    'txlat' => '40.7128',
    'txlon' => '-74.006',
    'rxlat' => '51.5074',
    'rxlon' => '-0.1278',
    'hour' => '12',
    'month' => '6',
    'ssn' => '100',
    'powerW' => '100',
));
expect(isset($job['job']), 'a normal circuit is accepted');
$deck = gsa_hf_deck($job['job']);
$lines = array();
foreach (explode("\n", rtrim($deck, "\n")) as $line) {
    $lines[substr($line, 0, strcspn($line, ' '))] = $line;
}
expect(($lines['TIME'] ?? '') === 'TIME         12   12    1    1', 'TIME is one UTC hour in columns');
expect(strpos($lines['MONTH'] ?? '', ' 6.00') !== false && strpos($lines['MONTH'], '6.12') === false, 'month is mm.00 so CCIR stays CCIR');
expect(($lines['CIRCUIT'] ?? '') === 'CIRCUIT   40.71N    74.01W    51.51N     0.13W  S     0', 'CIRCUIT matches the Fortran widths');
expect(($lines['SYSTEM'] ?? '') === 'SYSTEM       1. 145. 3.00  90. 10.0 3.00 0.10', 'SYSTEM is the amateur card');
expect(strlen($lines['ANTENNA'] ?? '') === 78 && strpos($lines['ANTENNA'], '[default/ccir.000     ]') !== false, 'antenna name is the 21-character isotropic file');
expect(strlen($lines['FREQUENCY'] ?? '') === 65, 'FREQUENCY packs eleven F5.2 fields');
expect(($lines['METHOD'] ?? '') === 'METHOD       30    0', 'METHOD 30');

$midnight = gsa_hf_job_from_query(array(
    'txlat' => '40.71', 'txlon' => '-74.01', 'rxlat' => '51.51', 'rxlon' => '-0.13',
    'hour' => '0', 'month' => '6', 'ssn' => '67', 'powerW' => '100',
));
expect(strpos(gsa_hf_deck($midnight['job']), 'TIME         24   24    1    1') !== false, 'UTC hour 0 is VOACAP hour 24');
expect(strpos(gsa_hf_deck($midnight['job']), 'SUNSPOT   67.00') !== false, 'an SSN under 100 fits the five-column field');

$bands = gsa_hf_bands(14.074);
expect(count($bands) === 10 && $bands[4]['name'] === 'set' && $bands[4]['mhz'] === 14.07, 'the typed frequency is inserted in order');
expect(count(gsa_hf_bands(14.20)) === 9, 'a center that is already listed is not repeated');

$same = gsa_hf_job_from_query(array('txlat' => '1', 'txlon' => '2', 'rxlat' => '1', 'rxlon' => '2'));
expect(($same['status'] ?? 0) === 400, 'identical ends are rejected');
$bad = gsa_hf_job_from_query(array('txlat' => 'nope', 'txlon' => '2', 'rxlat' => '3', 'rxlon' => '4'));
expect(($bad['status'] ?? 0) === 400, 'a non-numeric coordinate is rejected');
$hot = gsa_hf_job_from_query(array(
    'txlat' => '1', 'txlon' => '2', 'rxlat' => '3', 'rxlon' => '4', 'powerW' => '5000',
));
expect(($hot['status'] ?? 0) === 400, 'power above 1500 W is rejected');

$ssn = gsa_hf_ssn_from_json('[{"time-tag":"2026-10","ssn":45.7},{"time-tag":"2026-11","ssn":67}]');
expect($ssn && $ssn['ssn'] === 67.0 && $ssn['month'] === '2026-11', 'the latest NOAA sunspot number is used');
expect(gsa_hf_ssn_from_json('[{"ssn":-1}]') === null, 'a missing sunspot number is not invented');

$text = file_get_contents(dirname(__DIR__) . '/scripts/fixtures/voacap-ny-london.out');
$parsed = gsa_hf_parse($text, gsa_hf_bands(null), 12);
expect(is_array($parsed) && count($parsed['bands']) === 9, 'the fixture yields nine bands');
expect(abs(($parsed['distanceKm'] ?? 0) - 5569.6) < 0.05, 'the fixture distance is 5569.6 km');
$by = array();
foreach ($parsed['bands'] as $band) {
    $by[$band['name']] = $band;
}
expect($by['160 m']['mode'] === '4E' && $by['160 m']['hops'] === 4 && $by['160 m']['virtualHeightKm'] === 80.0, '160 m glues 4 E into four hops');
expect($by['20 m']['mode'] === '2F2' && $by['20 m']['hops'] === 2 && $by['20 m']['rel'] === 0.55 && $by['20 m']['snr'] === 13.0, '20 m matches the fixture reliability');
expect($by['20 m']['angle'] === 12.0 && $by['20 m']['virtualHeightKm'] === 478.0 && $by['20 m']['muf'] === 17.2, '20 m takeoff, height, and MUF match the fixture');

$long = "  12.0 18.0 14.2 FREQ\n       1F2 F2F2 MODE\n        200  320 V HITE\n       0.20 0.40 REL\n          5   11 SNR\n        8.0  6.0 TANGLE\n       0.90 0.50 MUFday\n";
$longParsed = gsa_hf_parse($long, array(array('mhz' => 14.2, 'name' => '20 m')), 12);
expect($longParsed['bands'][0]['mode'] === 'F2F2' && $longParsed['bands'][0]['hops'] === null && $longParsed['bands'][0]['virtualHeightKm'] === 320.0, 'a long-path mode keeps its height and no hop count');

if (!getenv('GS_VOACAP_BIN') && is_executable('/tmp/voacap-local/bin/voacapl')) {
    putenv('GS_VOACAP_BIN=/tmp/voacap-local/bin/voacapl');
    putenv('GS_ITSHFBC=/tmp/voacap-home/itshfbc');
}
if (gsa_hf_installed()) {
    $live = gsa_hf_execute($job['job']);
    $live20 = null;
    foreach ($live['bands'] ?? array() as $band) {
        if ($band['name'] === '20 m') {
            $live20 = $band;
        }
    }
    expect(!empty($live['available']) && $live20 && $live20['rel'] === 0.55 && $live20['mode'] === '2F2', 'a live voacapl run matches the fixture');
} else {
    ok('live voacapl skipped (binary not installed)');
}

putenv('GS_VOACAP_BIN=/no/such/voacapl');
expect(gsa_hf_execute($job['job'])['available'] === false, 'a missing binary keeps the forecast unavailable');

if ($failed > 0) {
    fwrite(STDERR, $failed . " failed\n");
    exit(1);
}
echo "all passed\n";
