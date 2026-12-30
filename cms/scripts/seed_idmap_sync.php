<?php

/**
 * @file
 * Record id-map rows for seed rows whose node already exists but was created by a seed
 * script (seed_aviation.php, seed_census_places.php, ...) instead of the migration.
 *
 * Why: gs_wiring_jobs requires gs_sources to be fully processed, so one script-made
 * source makes "drush migrate:import --group=gs_wiring" stop with "Missing migrations
 * gs_sources". Also, a plain "migrate:import --group=gs_seed" would create a duplicate
 * node for each such row. Mapping the existing node fixes both. Nothing is created,
 * changed or deleted except the id-map rows. Idempotent.
 *
 * Usage: drush php:script scripts/seed_idmap_sync.php
 * Run it after the seed scripts and before migrate:import --group=gs_wiring / gs_seed.
 */

declare(strict_types=1);

use Drupal\migrate\Plugin\MigrateIdMapInterface;
use Drupal\migrate\Row;

$seed = DRUPAL_ROOT . '/modules/custom/gs_core/seed/';
$jobs = [
  // migration => [seed file, id key in the seed row, node bundle]
  'gs_providers' => ['providers.json', 'id', 'gs_provider'],
  'gs_sources' => ['sources.json', 'id', 'gs_data_source'],
  'gs_layers' => ['layers.json', 'key', 'gs_layer'],
];
$mm = \Drupal::service('plugin.manager.migration');
$nodes = \Drupal::entityTypeManager()->getStorage('node');
foreach ($jobs as $migration => [$file, $idName, $bundle]) {
  $rows = json_decode((string) file_get_contents($seed . $file), TRUE)['items'] ?? [];
  $map = $mm->createInstance($migration)->getIdMap();
  $added = 0;
  $missing = 0;
  foreach ($rows as $r) {
    $key = (string) ($r[$idName] ?? '');
    if ($key === '' || $map->lookupDestinationIds([$idName => $key])) {
      continue;
    }
    $found = $nodes->loadByProperties(['type' => $bundle, 'field_machine_name' => $key]);
    if (!$found) {
      $missing++;
      continue;
    }
    $map->saveIdMapping(new Row([$idName => $key], [$idName => ['type' => 'string']]), [(int) reset($found)->id()], MigrateIdMapInterface::STATUS_IMPORTED);
    $added++;
  }
  echo "$migration: mapped $added existing node(s); $missing seed row(s) have no node yet (migrate:import creates them)\n";
}
echo "done\n";
