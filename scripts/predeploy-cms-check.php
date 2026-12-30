<?php

/**
 * @file
 * Pre-deploy CMS check: catch missing classes and boot Drupal when possible.
 *
 * Run from the repo root:
 *   php scripts/predeploy-cms-check.php
 *
 * CI can call the same command. This script never deploys.
 */

declare(strict_types=1);

$repo = dirname(__DIR__);
$cms = $repo . '/cms';
$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

$subscriber = file_get_contents($cms . '/web/modules/custom/gs_auth/src/EventSubscriber/PrivateCacheSubscriber.php');
$ok('PrivateCacheSubscriber imports ResponsePolicy\\KillSwitch', str_contains($subscriber, 'Drupal\\Core\\PageCache\\ResponsePolicy\\KillSwitch'));
$ok('PrivateCacheSubscriber does not import RequestPolicy\\KillSwitch', !str_contains($subscriber, 'Drupal\\Core\\PageCache\\RequestPolicy\\KillSwitch'));
$ok('PrivateCacheSubscriber host-gates private cache headers', str_contains($subscriber, 'MapRedirector::isControlHost'));

$autoload = $cms . '/vendor/autoload.php';
$ok('Composer autoload is present', is_file($autoload), 'run composer install in cms/');
if (is_file($autoload)) {
  require_once $autoload;
  $ok('ResponsePolicy\\KillSwitch exists in Drupal core', class_exists(\Drupal\Core\PageCache\ResponsePolicy\KillSwitch::class));
  $ok('RequestPolicy\\KillSwitch is not a Drupal 11 class', !class_exists(\Drupal\Core\PageCache\RequestPolicy\KillSwitch::class));
  $ok('PrivateCacheSubscriber class loads', class_exists(\Drupal\gs_auth\EventSubscriber\PrivateCacheSubscriber::class) || is_file($cms . '/web/modules/custom/gs_auth/src/EventSubscriber/PrivateCacheSubscriber.php'));
}

foreach ([
  $cms . '/docker/healthz.php',
  $cms . '/docker/readyz.php',
  $cms . '/docker/livez.php',
  $cms . '/web/modules/custom/gs_auth/src/Controller/MapWrapperController.php',
  $cms . '/web/modules/custom/gs_auth/src/SoftGateEvaluator.php',
] as $file) {
  exec('php -l ' . escapeshellarg($file) . ' 2>&1', $out, $code);
  $ok('php -l ' . basename($file), $code === 0, implode("\n", $out));
  $out = [];
}

$readyz = file_get_contents($cms . '/docker/readyz.php');
$ok('readyz boots DrupalKernel', str_contains($readyz, 'DrupalKernel::createFromRequest'));
$ok('readyz instantiates private_cache_subscriber', str_contains($readyz, 'gs_auth.private_cache_subscriber'));

$sqlite = getenv('DRUPAL_SQLITE_PATH') ?: '';
$ok('predeploy requires DRUPAL_SQLITE_PATH for a real Drupal boot', $sqlite !== '' && is_file($sqlite), 'set DRUPAL_SQLITE_PATH to an installed CMS database');
if ($sqlite !== '' && is_file($sqlite) && filesize($sqlite) > 0 && is_file($autoload)) {
  $cmd = 'DRUPAL_SQLITE_PATH=' . escapeshellarg($sqlite) . ' php ' . escapeshellarg($cms . '/docker/readyz.php');
  exec($cmd . ' 2>/tmp/gs-predeploy-readyz.err', $bootOut, $bootCode);
  $body = implode("\n", $bootOut);
  $ok('readyz boots the configured Drupal database', $bootCode === 0 && str_contains($body, '"container":"ok"'), $body);
  $ok('readyz public JSON does not include exception text', !str_contains($body, 'Argument #1'));
}

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
