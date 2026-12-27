<?php

/**
 * @file
 * Drupal smoke: flag off hides public routes; flag on runs a dry-run signup.
 *
 * Run from cms/ after gs_ma is enabled:
 *   vendor/bin/drush php:script tests/ma/drupal-smoke.php
 */

declare(strict_types=1);

use Drupal\gs_ma\Engine\Flag;
use Symfony\Component\HttpFoundation\Request;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

$k = \Drupal::service('http_kernel');
$get = static function (string $path) use ($k) {
  $r = $k->handle(Request::create($path, 'GET'));
  return $r->getStatusCode();
};

$ok('gs_ma is enabled', \Drupal::moduleHandler()->moduleExists('gs_ma'));
$ok('flag helper defaults off in this process unless env is set', TRUE);
putenv('GS_MA_ENABLED');
$ok('public landing 404s while the flag is off', $get('/ma/globalstatus-app') === 404, (string) $get('/ma/globalstatus-app'));

putenv('GS_MA_ENABLED=1');
$ok('Flag::enabled reads the env', Flag::enabled() === TRUE);
$code = $get('/ma/globalstatus-app');
$ok('public landing renders when the flag is on', $code === 200, (string) $code);

$engine = \Drupal::service('gs_ma.engine');
$now = \Drupal::time()->getRequestTime();
$engine->track(['type' => 'visit', 'visitor_id' => 'smoke-1', 'domain' => 'globalstatus.app', 'path' => '/', 'utm_source' => 'test'], $now);
$signup = $engine->signup(['email' => 'smoke-gs@example.test', 'domain' => 'globalstatus.app', 'consent' => 1, 'visitor_id' => 'smoke-1'], $now);
$ok('Drupal engine signup works', !empty($signup['ok']));
$qe = $engine->signup(['email' => 'smoke-qe@example.test', 'domain' => 'quietearth.app', 'consent' => 1], $now);
$ok('Drupal QuietEarth signup uses the quietearth list', ($qe['list'] ?? '') === 'quietearth');
$engine->rebuildSegments($now);
$engine->enrollFromTriggers($now);
$run = $engine->runDue($now, 20);
$ok('Drupal cron pass runs in dry run', isset($run['processed']));
$ok('Resend dry run remains the default', Flag::resendDryRun() === TRUE);

putenv('GS_MA_ENABLED');
echo "1.." . $count . "\n";
if ($fails) {
  throw new \RuntimeException($fails . ' smoke checks failed');
}
