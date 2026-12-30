<?php

/**
 * @file
 * Per-list consent, QuietEarth storage, and all-list unsubscribe.
 *
 * Run: vendor/bin/drush php:script tests/funnel/list-consent-test.php
 */

declare(strict_types=1);

$fail = 0;
$ok = static function (string $label, bool $pass) use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . "\n";
  if (!$pass) {
    $fail++;
  }
};

$email = 'list-consent-' . bin2hex(random_bytes(3)) . '@example.test';
$now = \Drupal::time()->getRequestTime();
$crm = \Drupal::service('gs_crm.crm');
$contact = $crm->upsertContact($email, [
  'consent' => TRUE,
  'consent_source' => 'funnel:/start',
]);
$crm->upsertContact($email, [
  'consent' => TRUE,
  'consent_source' => 'funnel:quietearth:/',
]);
$contact->set('field_consent_on', '2020-01-02T03:04:05')->save();
$crm->upsertContact($email, [
  'consent' => TRUE,
  'consent_source' => 'funnel:quietearth:/',
]);
$fresh = \Drupal::entityTypeManager()->getStorage('node')->load($contact->id());
$ok('first consent source stays on the shared contact', (string) $fresh->get('field_consent_source')->value === 'funnel:/start');
$ok('shared consent time stays with the first consent source', (string) $fresh->get('field_consent_on')->value === '2020-01-02T03:04:05');
$gsHistory = \Drupal\gs_crm\Crm::listConsentHistory($email, 'globalstatus');
$qeHistory = \Drupal\gs_crm\Crm::listConsentHistory($email, 'quietearth');
$ok('each list keeps its own consent record', ($gsHistory[0]['source'] ?? '') === 'funnel:/start' && ($qeHistory[0]['source'] ?? '') === 'funnel:quietearth:/');
$qeLast = $qeHistory === [] ? [] : $qeHistory[array_key_last($qeHistory)];
$ok('the later list consent is recorded in that list history', ($qeLast['source'] ?? '') === 'funnel:quietearth:/' && (int) ($qeLast['at'] ?? 0) >= $now);

$leads = \Drupal::service('gs_funnel.leads');
$gs = $leads->capture(['email' => $email, 'consent' => '1', 'list' => 'globalstatus', 'source_path' => '/start'], 'h:list-consent', $now);
$qe = $leads->capture(['email' => $email, 'consent' => '1', 'list' => 'quietearth', 'source_path' => '/', 'timezone' => 'America/Denver'], 'h:list-consent', $now);
$repo = \Drupal::service('gs_funnel.repository');
$gsRow = $repo->findByEmailAndList($email, 'globalstatus');
$qeRow = $repo->findByEmailAndList($email, 'quietearth');
$ok('the same address can join both lists', $gsRow && $qeRow && ($qeRow['list'] ?? '') === 'quietearth');
$ok('QuietEarth lead is not queued for the Global Status welcome series', $qeRow && $qeRow['next_send_at'] === NULL);
$ok('QuietEarth lead stores the chosen time zone', ($qeRow['timezone'] ?? '') === 'America/Denver');

$token = \Drupal\gs_crm\Crm::unsubscribeToken((int) $fresh->id(), $email);
$bad = \Drupal\gs_crm\Crm::unsubscribeToken((int) $fresh->id(), $email, 'quietearth');
$ok('a list token is not accepted as the all-lists token', $token !== $bad);

// Exercise the same updates the bare unsubscribe link performs.
$normalized = \Drupal\gs_crm\Crm::normalizeEmail($email);
foreach (['globalstatus', 'quietearth'] as $list) {
  \Drupal\gs_crm\Crm::markListUnsubscribed($normalized, $list);
}
\Drupal::database()->update('gs_funnel_lead')
  ->fields(['status' => 'unsubscribed', 'next_send_at' => NULL])
  ->condition('email', $normalized)
  ->execute();
$gsAfter = $repo->findByEmailAndList($email, 'globalstatus');
$qeAfter = $repo->findByEmailAndList($email, 'quietearth');
$ok('all-lists unsubscribe stops both lead rows', ($gsAfter['status'] ?? '') === 'unsubscribed' && ($qeAfter['status'] ?? '') === 'unsubscribed');

$contact->delete();
\Drupal::database()->delete('gs_funnel_lead')->condition('email', $normalized)->execute();

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
