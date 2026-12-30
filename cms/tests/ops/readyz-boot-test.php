<?php

/**
 * @file
 * Boot Drupal through readyz.php and prove the old KillSwitch import fails.
 *
 * Requires an installed SQLite DB:
 *   DRUPAL_SQLITE_PATH=/tmp/gs-cms-boot/db/gs.sqlite php cms/tests/ops/readyz-boot-test.php
 */

declare(strict_types=1);

$repo = dirname(__DIR__, 3);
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

$sqlite = getenv('DRUPAL_SQLITE_PATH') ?: '';
$ok('DRUPAL_SQLITE_PATH is set for the boot test', $sqlite !== '' && is_file($sqlite), $sqlite);
if ($sqlite === '' || !is_file($sqlite)) {
  echo "FAILED $fails of $count\n";
  exit(1);
}

$readyz = $cms . '/docker/readyz.php';
$run = static function () use ($readyz, $sqlite): array {
  $cmd = 'DRUPAL_SQLITE_PATH=' . escapeshellarg($sqlite)
    . ' DRUPAL_PRIVATE_PATH=' . escapeshellarg(getenv('DRUPAL_PRIVATE_PATH') ?: '/tmp/gs-cms-boot/private')
    . ' DRUPAL_HASH_SALT=' . escapeshellarg(getenv('DRUPAL_HASH_SALT') ?: str_repeat('a', 64))
    . ' DRUPAL_ENV=local php ' . escapeshellarg($readyz);
  exec($cmd . ' 2>/tmp/gs-readyz-stderr.txt', $out, $code);
  return [$code, implode("\n", $out), (string) @file_get_contents('/tmp/gs-readyz-stderr.txt')];
};

[$code, $body] = $run();
$ok('readyz boots the installed Drupal database', $code === 0 && str_contains($body, '"container":"ok"'), $body);
$ok('readyz does not echo exception details on success', !str_contains($body, 'KillSwitch'));

$subscriber = $cms . '/web/modules/custom/gs_auth/src/EventSubscriber/PrivateCacheSubscriber.php';
$original = file_get_contents($subscriber);
$broken = str_replace(
  'Drupal\\Core\\PageCache\\ResponsePolicy\\KillSwitch',
  'Drupal\\Core\\PageCache\\RequestPolicy\\KillSwitch',
  $original
);
file_put_contents($subscriber, $broken);
[$badCode, $badBody, $badErr] = $run();
file_put_contents($subscriber, $original);
$ok('readyz fails when the old RequestPolicy KillSwitch import is restored', $badCode !== 0 && str_contains($badBody, '"container":"error"'), $badBody);
$ok('readyz public body hides the exception text', !str_contains($badBody, 'RequestPolicy') && !str_contains($badBody, 'Argument #1'));
$ok('readyz logs the exception privately', str_contains($badErr, 'KillSwitch') || str_contains($badErr, 'gs-cms readyz'));

[$restoredCode, $restoredBody] = $run();
$ok('readyz recovers after the KillSwitch import is restored', $restoredCode === 0 && str_contains($restoredBody, '"container":"ok"'), $restoredBody);

$missing = 'DRUPAL_SQLITE_PATH=/tmp/gs-missing-readyz.sqlite php ' . escapeshellarg($readyz);
exec($missing . ' 2>/dev/null', $missOut, $missCode);
$ok('readyz fails when the expected database is missing', $missCode !== 0 && str_contains(implode("\n", $missOut), 'database missing'));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
