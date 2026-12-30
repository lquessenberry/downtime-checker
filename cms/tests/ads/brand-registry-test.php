<?php

/**
 * @file
 * 9-domain brand registry (gs_ads.domains seed). No Drupal needed.
 *
 * Run from cms/: php tests/ads/brand-registry-test.php
 */

declare(strict_types=1);

require __DIR__ . '/../../vendor/autoload.php';
require __DIR__ . '/../../web/modules/custom/gs_ads/src/AdRules.php';

use Drupal\gs_ads\AdRules as R;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  $fails += $pass ? 0 : 1;
};

$seed = Symfony\Component\Yaml\Yaml::parseFile(__DIR__ . '/../../web/modules/custom/gs_ads/config/install/gs_ads.domains.yml');
$d = (array) $seed['domains'];

$expect = [
  'globalstatus.app' => 'globalstatus',
  'sdr-mesh.app' => 'globalstatus',
  'globalsims.app' => 'globalstatus',
  'globalhistory.app' => 'globalstatus',
  'globalbiblehistory.app' => 'globalstatus',
  'globalwarhistory.app' => 'globalstatus',
  'globalbigfootsightings.app' => 'globalstatus',
  'quietearth.app' => 'quietearth',
  'noglobe.app' => 'quietearth',
];
foreach ($expect as $host => $brand) {
  $e = R::resolve($d, $host);
  $ok("$host resolves to brand $brand", $e !== NULL && ($e['brand'] ?? '') === $brand, json_encode($e['brand'] ?? NULL));
  $www = R::resolve($d, 'www.' . $host);
  $ok("www.$host resolves to the same entry", $www !== NULL && $e !== NULL && $www['id'] === $e['id']);
  $ok("$host ads are off", $e !== NULL && empty($e['enabled']));
  if ($brand === 'quietearth') {
    $ok("$host: AdSense refused by brand rule", $e !== NULL && !R::networkAllowed(['enabled' => TRUE, 'network' => 'adsense'] + $e, 'adsense') && !R::networkAllowed(['enabled' => TRUE] + $e, 'adsterra') === FALSE);
    $ok("$host: no AdSense publisher id", $e !== NULL && (string) ($e['publisher_id'] ?? '') === '');
    $ok("$host: ads.txt never lists google.com", $e !== NULL && !str_contains(R::adsTxt(['publisher_id' => 'pub-7810847213099722'] + $e), 'google.com'));
  }
  else {
    $ok("$host: Adsterra refused by brand rule", $e !== NULL && !R::networkAllowed(['enabled' => TRUE, 'network' => 'adsterra'] + $e, 'adsterra') && R::networkAllowed(['enabled' => TRUE] + $e, 'adsense'));
  }
}
$ok('staging host maps to globalstatus', (R::resolve($d, 'globalstatus-cms-stage.fly.dev')['brand'] ?? '') === 'globalstatus');
$ok('unknown host gets no entry (no ads)', R::resolve($d, 'unknown.example') === NULL);
foreach ($d as $id => $e) {
  $ok("entry $id validates", R::validateDomain($e, (string) $id) === [], implode(' ', R::validateDomain($e, (string) $id)));
}
$ok('noglobe.app is flagged as the proposed QuietEarth brand', str_contains((string) ($d['noglobe']['note'] ?? ''), 'PROPOSED'));
$ok('AdSense on quietearth brand fails validation', R::validateDomain(['brand' => 'quietearth', 'network' => 'adsense', 'enabled' => FALSE, 'hosts' => ['quietearth.app']], 'quietearth') !== []);

echo "1..$count\n";
echo $fails ? "# $fails failed\n" : "# all passed\n";
exit($fails ? 1 : 0);
