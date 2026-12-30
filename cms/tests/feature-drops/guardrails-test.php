<?php

/**
 * @file
 * Feature-drop server-side guardrails (plain PHP, no Drupal needed).
 *
 * Run from cms/: php tests/feature-drops/guardrails-test.php
 */

declare(strict_types=1);

// CLI PHP on the box has no mbstring; Drupal's runtime does.
if (!function_exists('mb_strlen')) {
  function mb_strlen(string $s, ?string $enc = NULL): int {
    return preg_match_all('/./us', $s);
  }
}

require __DIR__ . '/../../web/modules/custom/gs_marketing/src/Autopilot/BrandRules.php';
require __DIR__ . '/../../web/modules/custom/gs_feature_drops/src/Guardrails.php';
require __DIR__ . '/../../web/modules/custom/gs_feature_drops/src/SignalStore.php';

use Drupal\gs_feature_drops\Guardrails as G;
use Drupal\gs_feature_drops\SignalStore;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass) use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name\n";
  if (!$pass) {
    $fails++;
  }
};
$sig = static fn (array $over = []) => $over + [
  'signal_id' => 'gh:test',
  'subject' => 'globalbiblehistory: Fall of Jerusalem layer',
  'title' => 'Fall of Jerusalem layer',
  'brand' => 'globalstatus',
  'changelog_entry' => '- New layer on Global Bible History: Fall of Jerusalem layer',
  'catalog_diff_note' => ['note' => 'New layer', 'entries' => [['name' => 'Fall of Jerusalem']]],
  'drafts' => ['status' => 'draft', 'social_x' => 'New layer on Global Bible History: Fall of Jerusalem.', 'email_bullet' => 'Subject: New layer', 'press_bullet' => '- Global Bible History: new layer.'],
];

$ok('clean signal passes', !G::blocked(G::checkSignal($sig())));
$ok('OSINT in title blocks', G::blocked(G::checkSignal($sig(['title' => 'OSINT layer']))));
$ok('NUKEMAP in X draft blocks', G::blocked(G::checkSignal($sig(['drafts' => ['status' => 'draft', 'social_x' => 'NUKEMAP style blast zones']]))));
$ok('invented user count blocks', G::blocked(G::checkSignal($sig(['title' => 'Trusted by 50,000 users']))));
$ok('unverified free claim blocks', G::blocked(G::checkSignal($sig(['title' => 'Free new layer']))));
$ok('QuietEarth topic on GlobalStatus blocks', G::blocked(G::checkSignal($sig(['title' => 'Gang territories layer']))));
$ok('QuietEarth topic on QuietEarth allowed', !G::blocked(G::checkSignal($sig(['title' => 'Gang territories layer', 'brand' => 'quietearth']))));
$ok('non-draft status blocks', G::blocked(G::checkSignal($sig(['drafts' => ['status' => 'sent', 'social_x' => 'x']]))));
$ok('dropped PyrateRadio blocks', G::blocked(G::checkSignal($sig(['subject' => 'Add PyrateRadio streams', 'title' => 'Add streams']))));
$ok('kept PyrateRadio passes', !G::blocked(G::checkSignal($sig(['subject' => 'Add PyrateRadio streams', 'title' => 'Add PyrateRadio streams']))));

$secret = 'unit-test-secret';
$body = '{"signal_id":"gh:abc"}';
$good = 'sha256=' . hash_hmac('sha256', $body, $secret);
$ok('valid HMAC accepted', SignalStore::verifyHmac($body, $good, $secret));
$ok('tampered body rejected', !SignalStore::verifyHmac($body . ' ', $good, $secret));
$ok('wrong secret rejected', !SignalStore::verifyHmac($body, 'sha256=' . hash_hmac('sha256', $body, 'other'), $secret));
$ok('empty secret rejects', !SignalStore::verifyHmac($body, $good, ''));
$ok('missing header rejects', !SignalStore::verifyHmac($body, '', $secret));

echo ($fails ? "FAILED $fails of $count" : "PASSED $count of $count") . "\n";
exit($fails ? 1 : 0);
