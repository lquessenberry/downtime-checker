<?php

/**
 * @file
 * Fills EMPTY fields on already-imported seed content, never overwriting edits.
 *
 * `drush migrate:import --update` would rewrite every field from the seed and
 * clobber CMS edits. This script runs each migration's process pipeline on
 * every source row that already has a destination entity, then copies a
 * processed value into the entity only where that field is currently empty.
 * Base fields (title, name, status, owner, weight, type ...) are never touched.
 * New rows are not created here: run `drush migrate:import --group=<group>`
 * (without --update) first, which imports only rows not yet in the map.
 *
 * Seed-owned values that the new seed changed are also refreshed, but only
 * when the current value is provably unedited (it still equals what the old
 * seed or the help catalog wrote):
 *   - layer group weight == the 9d8cf79 seed weight (seed-baseline/);
 *   - term description empty or == the help catalog's default text;
 *   - pin summary == new summary + " " + details (the old seed joined them).
 *
 * Usage: drush php:script scripts/drush/backfill-empty.php [group] [--dry]
 *   group defaults to gs_seed. Prints one line per migration.
 */

declare(strict_types=1);

use Drupal\migrate\MigrateExecutable;
use Drupal\migrate\MigrateMessage;
use Drupal\migrate\Plugin\MigrationInterface;
use Drupal\migrate\Row;

$args = $extra ?? [];
$group = 'gs_seed';
$dry = FALSE;
foreach ($args as $a) {
  if ($a === '--dry') {
    $dry = TRUE;
  }
  elseif ($a !== '') {
    $group = $a;
  }
}

$manager = \Drupal::service('plugin.manager.migration');
$etm = \Drupal::entityTypeManager();
$migrations = array_filter($manager->createInstances([]), static fn (MigrationInterface $m) => ($m->getPluginDefinition()['migration_group'] ?? '') === $group);
// Dependencies first, so lookups resolve.
uasort($migrations, static fn ($a, $b) => count($a->getMigrationDependencies()['required'] ?? []) <=> count($b->getMigrationDependencies()['required'] ?? []));

$baseline = json_decode((string) @file_get_contents(__DIR__ . '/seed-baseline/layer_groups-9d8cf79.json'), TRUE)['weights'] ?? [];
$help = \Drupal::hasService('gs_core.help_catalog') ? \Drupal::service('gs_core.help_catalog') : NULL;

/**
 * Seed-owned values to refresh when provably unedited.
 *
 * @return array<string, mixed>
 */
$reseed = static function (string $id, $entity, Row $row) use ($baseline, $help): array {
  $out = [];
  if ($entity->getEntityTypeId() === 'taxonomy_term') {
    $machine = (string) $row->getSourceProperty('id');
    $desc = (string) $row->getSourceProperty('description');
    $current = trim((string) $entity->getDescription());
    $default = $help ? trim(strip_tags((string) $help->term($entity->bundle(), $machine))) : '';
    if ($desc !== '' && $current !== $desc && ($current === '' || ($default !== '' && trim(strip_tags($current)) === $default))) {
      $out['description'] = $desc;
    }
    if ($entity->bundle() === 'gs_layer_group' && isset($baseline[$machine]) && $row->getSourceProperty('weight') !== NULL
      && (int) $entity->getWeight() === (int) $baseline[$machine] && (int) $row->getSourceProperty('weight') !== (int) $entity->getWeight()) {
      $out['weight'] = (int) $row->getSourceProperty('weight');
    }
  }
  if ($id === 'gs_pins' && $entity->hasField('field_summary')) {
    $summary = trim((string) $row->getSourceProperty('summary'));
    $details = trim((string) $row->getSourceProperty('details'));
    $current = trim((string) $entity->get('field_summary')->value);
    if ($summary !== '' && $details !== '' && $current === trim($summary . ' ' . $details)) {
      $out['field_summary'] = ['value' => $summary, 'format' => $entity->get('field_summary')->format];
    }
  }
  return $out;
};

$total = 0;
foreach ($migrations as $id => $migration) {
  $dest = $migration->getDestinationConfiguration()['plugin'] ?? '';
  if (!str_starts_with($dest, 'entity:')) {
    continue;
  }
  $entity_type = substr($dest, 7);
  $storage = $etm->getStorage($entity_type);
  $keys = $etm->getDefinition($entity_type)->getKeys();
  $skip = array_filter([$keys['id'] ?? NULL, $keys['bundle'] ?? NULL, $keys['label'] ?? NULL, $keys['uuid'] ?? NULL,
    $keys['owner'] ?? NULL, $keys['uid'] ?? NULL, $keys['published'] ?? NULL, $keys['status'] ?? NULL,
    'uid', 'status', 'weight', 'parent', 'created', 'changed', 'langcode', 'description', 'path']);
  $id_map = $migration->getIdMap();
  $exec = new MigrateExecutable($migration, new MigrateMessage());
  $source = $migration->getSourcePlugin();
  // The source's own iterator skips rows that are already imported, so read
  // the raw rows (no map writes: the map is never marked for update).
  $raw = (new \ReflectionMethod($source, 'getIterator'))->invoke($source);
  $rows = $filled_entities = $filled_fields = 0;
  foreach ($raw as $data) {
    $row = new Row($data, $source->getIds());
    $source->prepareRow($row);
    $ids = $id_map->lookupDestinationIds($row->getSourceIdValues());
    $dest_id = $ids[0][0] ?? NULL;
    if ($dest_id === NULL || !($entity = $storage->load($dest_id))) {
      continue;
    }
    $rows++;
    try {
      $exec->processRow($row);
    }
    catch (\Throwable $e) {
      continue;
    }
    $values = [];
    foreach ($row->getDestination() as $prop => $value) {
      [$field, $sub] = array_pad(explode('/', (string) $prop, 2), 2, NULL);
      if (in_array($field, $skip, TRUE) || !$entity->hasField($field)) {
        continue;
      }
      if ($sub !== NULL) {
        $values[$field][0][$sub] = $value;
      }
      else {
        $values[$field] = $value;
      }
    }
    $changed = 0;
    foreach ($values as $field => $value) {
      if ($value === NULL || $value === '' || $value === [] || !$entity->get($field)->isEmpty()) {
        continue;
      }
      $entity->set($field, $value);
      if (!$entity->get($field)->isEmpty()) {
        $changed++;
      }
    }
    foreach ($reseed($id, $entity, $row) as $field => $value) {
      $entity->set($field, $value);
      $changed++;
    }
    if ($changed) {
      $filled_entities++;
      $filled_fields += $changed;
      if (!$dry) {
        if ($entity->getEntityType()->isRevisionable() && method_exists($entity, 'setNewRevision')) {
          $entity->setNewRevision(TRUE);
          if (method_exists($entity, 'setRevisionLogMessage')) {
            $entity->setRevisionLogMessage('Backfilled empty fields from the seed (backfill-empty.php).');
          }
        }
        $entity->save();
      }
    }
  }
  $total += $filled_fields;
  printf("%s: %d existing rows, %d entities %s, %d empty fields filled\n", $id, $rows, $filled_entities, $dry ? 'would change' : 'changed', $filled_fields);
}
printf("total fields filled: %d%s\n", $total, $dry ? ' (dry run)' : '');
