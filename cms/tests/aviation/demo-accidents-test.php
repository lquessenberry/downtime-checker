<?php

/**
 * Pure check (no Drupal bootstrap): the skies demo draws NTSB accidents as kind 4.
 * Usage: php cms/tests/aviation/demo-accidents-test.php
 */

declare(strict_types=1);

require __DIR__ . '/../../web/modules/custom/gs_demo/src/DemoData.php';

use Drupal\gs_demo\DemoData;

$fail = 0;
$ok = static function (string $m, bool $c) use (&$fail): void {
  echo ($c ? 'ok   ' : 'FAIL ') . $m . PHP_EOL;
  $fail += $c ? 0 : 1;
};

// Row layout of globalstatus/layers-data/aviation/yYYYY.json (see aviation-incidents.js decodeYear).
$year = [
  'y' => 2026, 'as_of' => '2026-12-01T06:55:28', 'mk' => ['CESSNA', 'PIPER'], 'ph' => ['Cruise', 'Landing'],
  'r' => [
    ['AAA26FA001', 105, 35.1, -90.2, 'F', 'A', 0, '172', 'PRIVATE OPERATOR NAME', 0, 2, 0, 0, 1, '91'],
    ['AAA26LA002', 210, 40.0, -100.0, 'S', 'A', 1, 'PA-28', '', 1, 0, 1, 0, 1, '91'],
    ['AAA26LA003', 301, 41.0, -101.0, 'N', 'A', 1, 'PA-28', '', 1, 0, 0, 0, 1, '91'],
    ['AAA26FA004', 302, NULL, NULL, 'F', 'A', 0, '172', '', 0, 1, 0, 0, 1, '91'],
  ],
];
$d = DemoData::normalise('skies', ['aircraft' => ['points' => [], 'count' => 0], 'accidents' => $year]);
$acc = array_values(array_filter($d['items'], static fn ($i) => $i[2] === 4));
$ok('only fatal and serious events with coordinates become items (2)', count($acc) === 2);
$ok('newest first, fatal is status 2, serious is status 1', $acc[0][0] === 'AAA26LA002' && $acc[0][3] === 1 && $acc[1][0] === 'AAA26FA001' && $acc[1][3] === 2);
$ok('detail has date, make and model, phase and deaths', str_contains($acc[1][6], '2026-01-05') && str_contains($acc[1][6], 'CESSNA 172') && str_contains($acc[1][6], 'Cruise') && str_contains($acc[1][6], '2 killed'));
$ok('operator names are never copied', !str_contains(json_encode($d), 'PRIVATE OPERATOR NAME'));
$ok('kinds list has the NTSB accidents kind at index 4', ($d['kinds'][4] ?? '') === 'NTSB accidents');
$ok('NTSB is credited as a source', (bool) array_filter($d['sources'], static fn ($s) => str_contains($s['credit'], 'National Transportation Safety Board')));
$d0 = DemoData::normalise('skies', ['aircraft' => ['points' => [], 'count' => 0]]);
$ok('without the accident file the demo still builds (no kind 4 items)', !array_filter($d0['items'], static fn ($i) => $i[2] === 4));
exit($fail ? 1 : 0);
