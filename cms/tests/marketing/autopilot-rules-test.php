<?php

/**
 * @file
 * Autopilot brand, safety and frequency rules (plain PHP, no Drupal needed).
 *
 * Run from cms/: php tests/marketing/autopilot-rules-test.php
 */

declare(strict_types=1);

require __DIR__ . '/../../web/modules/custom/gs_marketing/src/Autopilot/BrandRules.php';

use Drupal\gs_marketing\Autopilot\BrandRules as R;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass) use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name\n";
  if (!$pass) {
    $fails++;
  }
};
$codes = static fn (array $issues) => array_column($issues, 'code');

$ok('clean GlobalStatus post passes', R::check('New layer on Global Status: Aurora forecast. Free and open on the live globe.', R::GLOBALSTATUS, 'x') === []);
$ok('banned word blocks', R::blocked(R::check('An osint map', R::GLOBALSTATUS, 'x')));
$ok('nukemap name blocks', R::blocked(R::check('Like NUKEMAP but better', R::QUIETEARTH, 'newsletter')));
$ok('ad wording blocks', in_array('ad', $codes(R::check('Sponsored: try this', R::GLOBALSTATUS, 'newsletter')), TRUE));
$ok('QuietEarth topic on GlobalStatus blocks', in_array('brand', $codes(R::check('Gang territories by county', R::GLOBALSTATUS, 'x')), TRUE));
$ok('QuietEarth topic routes to QuietEarth', R::brandFor('Gang territories by county') === R::QUIETEARTH);
$ok('same topic is fine on QuietEarth', !in_array('brand', $codes(R::check('Gang territories by county', R::QUIETEARTH, 'x')), TRUE));
$ok('crime content needs review', in_array('crime', $codes(R::check('Gang territories by county', R::QUIETEARTH, 'x')), TRUE));
$ok('over 280 blocks on X', in_array('length', $codes(R::check(str_repeat('a', 281), R::GLOBALSTATUS, 'x')), TRUE));
$ok('280 is fine on X', R::check(str_repeat('a', 280), R::GLOBALSTATUS, 'x') === []);
$ok('mesh off-grid claim blocks', in_array('mesh', $codes(R::check('Mesh messaging works off-grid', R::GLOBALSTATUS, 'x')), TRUE));
$ok('honest mesh copy passes', R::check('Mesh messaging is coming soon. Opt-in, location blurred.', R::GLOBALSTATUS, 'x') === []);
$ok('street address blocks', in_array('address', $codes(R::check('Outage at 1200 Main Street', R::GLOBALSTATUS, 'x')), TRUE));
$ok('memorial needs review, not block', ($i = R::check('Hiroshima memorial day', R::GLOBALSTATUS, 'newsletter')) && !R::blocked($i) && in_array('memorial', $codes($i), TRUE));
$ok('persona routing: storm', R::personaFor('Tornado warning radar') === 'storm-spotter');
$ok('persona routing: mesh', R::personaFor('Meshtastic nodes') === 'radio-mesh-operator');
$ok('persona routing: default', R::personaFor('Hello') === 'all');

$from = strtotime('2026-12-15 00:00:00 UTC');
$s1 = R::nextSlot('x', $from, []);
$ok('first X slot is 14:00 UTC (8 a.m. CT)', gmdate('H', $s1) === '14');
$day = [$from + 14 * 3600, $from + 18 * 3600, $from + 22 * 3600];
$s4 = R::nextSlot('x', $from, $day);
$ok('X cap of 3 a day moves to the next day', gmdate('Y-m-d H', $s4) === '2026-12-16 14');
$ok('newsletter cap of 1 a day', gmdate('Y-m-d', R::nextSlot('newsletter', $from, [$from + 14 * 3600])) === '2026-12-16');
$ok('no slot in quiet hours (CT 9 p.m. to 8 a.m.)', !in_array((int) gmdate('H', R::nextSlot('x', $from + 23 * 3600, [])), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], TRUE));

echo $fails ? "# FAILED $fails of $count\n" : "# all $count passed\n";
exit($fails ? 1 : 0);
