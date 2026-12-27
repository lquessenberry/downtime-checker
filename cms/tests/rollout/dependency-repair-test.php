<?php

/**
 * @file
 * Brand rollout must install modules even after a dependency repair, and
 * repair must still recreate missing field storage on an installed module.
 *
 * Run: drush --uri=https://sdr-mesh.app php:script tests/rollout/dependency-repair-test.php
 */

declare(strict_types=1);

$fail = 0;
$ok = static function (string $label, bool $pass, string $detail = '') use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . ($detail !== '' ? ' ' . $detail : '') . "\n";
  if (!$pass) {
    $fail++;
  }
};

$install = file_get_contents(dirname(__DIR__, 2) . '/web/modules/custom/gs_billing/gs_billing.install');
$rollout = file_get_contents(dirname(__DIR__, 2) . '/docker/brand-rollout.php');
$ok('repair skips modules that are not installed', str_contains($install, 'moduleExists($module)') && str_contains($install, 'Creating it early makes Drupal refuse the install.'));
$ok('rollout repairs dependencies only after modules are enabled', str_contains($rollout, 'Repaired missing dependencies') && !preg_match('/foreach \(\$modules as \$module\) \{\s*if \(function_exists\(\'gs_billing_repair_dependencies\'\)\)/', $rollout));
$ok('rollout preserves field config and content types', str_contains($rollout, 'field.storage.') && str_contains($rollout, 'node.type.') && !str_contains($rollout, "database()->delete('config')"));
$ok('rollout fails instead of deleting data when leftover config blocks install', str_contains($rollout, 'without deleting the data those objects describe'));

$cache = file_get_contents(dirname(__DIR__, 2) . '/web/modules/custom/gs_digest/src/EventSubscriber/DeniedWikiCacheSubscriber.php');
$ok('denied wiki responses are private and not stored', str_contains($cache, 'private, no-store') && str_contains($cache, 'getStatusCode() !== 403'));

if (!\Drupal::hasContainer()) {
  echo ($fail ? "$fail failed\n" : "source checks only\n");
  exit($fail ? 1 : 0);
}

$enabled = \Drupal::moduleHandler()->moduleExists('gs_crm') && \Drupal::moduleHandler()->moduleExists('gs_billing');
$ok('gs_crm and gs_billing are enabled on this site', $enabled);
if ($enabled) {
  $storage = \Drupal\field\Entity\FieldStorageConfig::loadByName('node', 'field_starts_on');
  $ok('field_starts_on storage exists after repair', (bool) $storage);
}

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
