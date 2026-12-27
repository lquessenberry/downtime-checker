<?php

declare(strict_types=1);

/**
 * Catches a fatal KillSwitch import before deploy.
 *
 * Drupal's page-cache kill switch lives in ResponsePolicy. Importing
 * RequestPolicy\KillSwitch fatals as soon as the subscriber is constructed.
 */

$fail = 0;
$ok = static function (string $label, bool $cond) use (&$fail): void {
  echo ($cond ? 'PASS' : 'FAIL') . "  $label\n";
  if (!$cond) {
    $fail++;
  }
};

$root = dirname(__DIR__, 2);
$subscriber = $root . '/web/modules/custom/gs_auth/src/EventSubscriber/PrivateCacheSubscriber.php';
$src = (string) file_get_contents($subscriber);
$ok('PrivateCacheSubscriber source is readable', $src !== '');
$ok('subscriber imports ResponsePolicy KillSwitch', str_contains($src, 'use Drupal\\Core\\PageCache\\ResponsePolicy\\KillSwitch;'));
$ok('subscriber does not import RequestPolicy KillSwitch', !str_contains($src, 'use Drupal\\Core\\PageCache\\RequestPolicy\\KillSwitch;'));

$core = $root . '/web/core/lib/Drupal/Core/PageCache/ResponsePolicy/KillSwitch.php';
$ok('Drupal core ships ResponsePolicy KillSwitch', is_file($core));
$ok('Drupal core does not ship RequestPolicy KillSwitch', !is_file($root . '/web/core/lib/Drupal/Core/PageCache/RequestPolicy/KillSwitch.php'));

$wrong = [];
$rii = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root . '/web/modules/custom'));
foreach ($rii as $file) {
  if (!$file->isFile() || $file->getExtension() !== 'php') {
    continue;
  }
  $text = (string) file_get_contents($file->getPathname());
  if (str_contains($text, 'Drupal\\Core\\PageCache\\RequestPolicy\\KillSwitch')) {
    $wrong[] = $file->getPathname();
  }
}
$ok('no custom module imports the missing RequestPolicy KillSwitch', $wrong === []);

if (is_file($root . '/vendor/autoload.php')) {
  require_once $root . '/vendor/autoload.php';
  $ok('ResponsePolicy KillSwitch class loads', class_exists(\Drupal\Core\PageCache\ResponsePolicy\KillSwitch::class));
  $ok('RequestPolicy KillSwitch class does not exist', !class_exists('Drupal\\Core\\PageCache\\RequestPolicy\\KillSwitch', TRUE));
}

exit($fail === 0 ? 0 : 1);
