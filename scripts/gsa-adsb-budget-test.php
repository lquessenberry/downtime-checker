<?php
// Aircraft cadence (3 min) and the adsb.lol daily request guard (<= 480/day).
// Run: php scripts/gsa-adsb-budget-test.php

$root = dirname(__DIR__) . '/globalstatus';
$dataDir = sys_get_temp_dir() . '/gsa-adsb-test-' . getmypid();
@mkdir($dataDir, 0755, true);
putenv('GS_CMS_RUNTIME');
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

// adsb.lol daily request guard (aircraft every 3 min, <= 480 requests a UTC day).
$noon = gmmktime(12, 0, 0, 11, 30, 2026);
check(GSA_ADSB_DAILY_BUDGET === 480, 'adsb.lol daily budget is 480');
check(gsa_adsb_guard(array('requests' => 0), 'origin', $noon) === null, 'first pull of the day goes out');
check(gsa_adsb_guard(array('requests' => 480), 'origin', $noon) !== null, 'civilian pull refused at the budget');
check(gsa_adsb_guard(array('requests' => 480), 'mil', $noon) !== null, 'mil pull refused at the budget');
check(gsa_adsb_guard(array('requests' => 479, 'civLastAt' => $noon - 10), 'mil', $noon) === null, 'mil only needs budget');
check(gsa_adsb_guard(array('requests' => 10, 'civLastAt' => $noon - 120), 'origin', $noon) !== null, 'civilian pulls are 3 min apart');
check(gsa_adsb_guard(array('requests' => 10, 'civLastAt' => $noon - 180), 'origin', $noon) === null, '3 min after the last pull is fine');
// 12 h left, 40 left -> 1080 s gap.
check(gsa_adsb_guard(array('requests' => 440, 'civLastAt' => $noon - 600), 'origin', $noon) !== null, 'pace stretches as the budget runs low');
check(gsa_adsb_guard(array('requests' => 440, 'civLastAt' => $noon - 1080), 'origin', $noon) === null, 'paced gap honoured');
check(gsa_source_floor('aircraft') === 180 && gsa_source_floor('mil') === 900 && gsa_source_floor('jamming') === 900 && gsa_source_floor('ioda') === 300, 'source floors');
check(gsa_source_base_ttl('aircraft') === 180, 'aircraft polls every 3 minutes');
// Simulated day: loop every 180 s, mil every 900 s -> never over budget.
$st = array('requests' => 0, 'civLastAt' => 0, 'milLastAt' => 0);
$day0 = gmmktime(0, 0, 0, 12, 1, 2026);
for ($t = $day0; $t < $day0 + 86400; $t += 180) {
    if (gsa_adsb_guard($st, 'origin', $t) === null) {
        $st['requests']++;
        $st['civLastAt'] = $t;
    }
    if ($t - $st['milLastAt'] >= 900 && gsa_adsb_guard($st, 'mil', $t) === null) {
        $st['requests']++;
        $st['milLastAt'] = $t;
    }
}
check($st['requests'] <= 480, 'simulated day stays within 480 requests (' . $st['requests'] . ')');
check($st['requests'] >= 400, 'simulated day still uses most of the budget');

// End to end: a full budget stops gsa_adsb_fetch before any network call.
gsa_adsb_state_write(array('day' => gmdate('Y-m-d'), 'requests' => 480, 'step' => 0, 'milLastAt' => 0, 'retryAfter' => 0, 'last' => array()));
$r = gsa_adsb_fetch('https://api.adsb.lol/v2/ladd', 'ladd');
check(!empty($r['skipped']) && $r['requests'] === 480 && strpos($r['error'], 'daily budget') !== false, 'fetch refused at budget without a request');
check(gsa_adsb_state_read()['requests'] === 480, 'refusal does not count as a request');
passthru('rm -rf ' . escapeshellarg($dataDir));
echo $fail ? "\n$fail failed\n" : "\nall passed\n";
exit($fail ? 1 : 0);
