<?php

/**
 * @file
 * Funnel cron HMAC helper checks. No Drupal, no network, no mail.
 *
 * Run: php cms/tests/funnel/cron-hmac-test.php
 */

declare(strict_types=1);

require dirname(__DIR__, 2) . '/web/modules/custom/gs_funnel/src/FunnelCronAuth.php';

use Drupal\gs_funnel\FunnelCronAuth;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass) use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name\n";
  if (!$pass) {
    $fails++;
  }
};

$secret = 'unit-test-secret';
$body = '{"ping":true}';
$good = 'sha256=' . hash_hmac('sha256', $body, $secret);
$ok('matching HMAC is accepted', FunnelCronAuth::verifyHmac($body, $good, $secret));
$ok('wrong HMAC is refused', FunnelCronAuth::verifyHmac($body, 'sha256=deadbeef', $secret) === FALSE);
$ok('empty secret is refused', FunnelCronAuth::verifyHmac($body, $good, '') === FALSE);

$now = 1_767_000_000;
$ts = (string) $now;
$timed = FunnelCronAuth::sign($body, $ts, $secret);
$ok('timestamped HMAC is accepted inside the skew window', FunnelCronAuth::verifyTimedHmac($body, $timed, $ts, $secret, $now));
$ok('stale timestamp is refused', FunnelCronAuth::verifyTimedHmac($body, $timed, $ts, $secret, $now + 301) === FALSE);
$ok('body-only signature is refused for timed cron', FunnelCronAuth::verifyTimedHmac($body, $good, $ts, $secret, $now) === FALSE);
$ok('replay key is stable for the same timestamp and signature', FunnelCronAuth::replayKey($ts, $timed) === FunnelCronAuth::replayKey($ts, $timed));
$ok('replay claim uses an insert, not a check-then-set', str_contains(file_get_contents(dirname(__DIR__, 2) . '/web/modules/custom/gs_funnel/src/FunnelCronAuth.php'), 'insert(\'gs_funnel_cron_replay\')'));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
