<?php

/**
 * @file
 * Seed the two ALPR layers (alpr-cameras, alpr-agencies) and their sources into the running CMS from the
 * checked-in seed files, then tag nothing (persona tags come from drush gs:persona:seed --relink).
 *
 * Why not migrate:import --group=gs_seed: that import creates every seed row that has no migrate map entry, and
 * rows made by seed scripts (aviation, census) have none, so it would duplicate them. This script touches only the
 * ALPR keys and is idempotent: running it again updates the same rows.
 *
 * Usage: drush php:script scripts/seed_alpr.php
 * Then:  drush gs:persona:seed --relink && drush gs:export
 */

declare(strict_types=1);

$LAYER_KEYS = ['alpr-cameras', 'alpr-agencies'];
$seedDir = dirname(__DIR__) . '/web/modules/custom/gs_core/seed/';
$layerRows = array_filter(json_decode(file_get_contents($seedDir . 'layers.json'), TRUE)['items'], fn($r) => in_array($r['key'], $LAYER_KEYS, TRUE));
$wanted = [];
foreach ($layerRows as $r) {
  foreach ($r['sources_ref'] as $ref) {
    $wanted[$ref['id']] = TRUE;
  }
}
$sourceRows = array_filter(json_decode(file_get_contents($seedDir . 'sources.json'), TRUE)['items'], fn($r) => isset($wanted[$r['id']]));
if (count($layerRows) !== 2 || count($sourceRows) !== count($wanted)) {
  echo "seed rows missing (layers " . count($layerRows) . ", sources " . count($sourceRows) . "/" . count($wanted) . ")\n";
  return;
}

$nodes = \Drupal::entityTypeManager()->getStorage('node');
$terms = \Drupal::entityTypeManager()->getStorage('taxonomy_term');
$out = [];

function gs_alpr_load_key(string $type, string $key) {
  $found = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => $type, 'field_machine_name' => $key]);
  return $found ? reset($found) : NULL;
}

function gs_alpr_term(string $vid, string $key) {
  $found = \Drupal::entityTypeManager()->getStorage('taxonomy_term')->loadByProperties(['vid' => $vid, 'field_machine_name' => $key]);
  return $found ? reset($found) : NULL;
}

function gs_alpr_save(string $type, string $key, array $values, array &$out, string $label) {
  $node = gs_alpr_load_key($type, $key);
  if ($node) {
    foreach ($values as $f => $v) {
      if ($f !== 'type') {
        $node->set($f, $v);
      }
    }
    $out[] = "updated $label $key";
  }
  else {
    $node = \Drupal::entityTypeManager()->getStorage('node')->create($values);
    $out[] = "created $label $key";
  }
  $node->save();
  return $node;
}

$sourceNids = [];
foreach ($sourceRows as $r) {
  $values = [
    'type' => 'gs_data_source', 'uid' => 1, 'status' => 1, 'title' => mb_substr($r['label'], 0, 255),
    'field_machine_name' => $r['id'], 'field_endpoint' => $r['endpoint'], 'field_access_mode' => $r['access_mode'],
    'field_cadence_seconds' => $r['cadence_seconds'], 'field_license_note' => $r['license'],
    'field_storage_path' => mb_substr($r['storage'], 0, 255),
    'field_auth' => ['none' => 'none', 'link-only' => 'none', 'free key' => 'key'][$r['auth']] ?? 'none',
    'field_status' => 'active', 'field_docs_url' => ['uri' => $r['docs']],
    'field_notes' => ['value' => $r['notes'], 'format' => 'plain_text'],
  ];
  $sourceNids[$r['id']] = (int) gs_alpr_save('gs_data_source', $r['id'], $values, $out, 'source')->id();
}

$group = gs_alpr_term('gs_layer_group', 'emergency');
if (!$group) {
  echo "emergency group not found\n";
  return;
}
foreach ($layerRows as $r) {
  $tier = gs_alpr_term('gs_plan_tier', $r['min_tier']);
  $values = [
    'type' => 'gs_layer', 'uid' => 1, 'status' => 1, 'title' => $r['name'], 'field_machine_name' => $r['key'],
    'field_layer_group' => (int) $group->id(), 'field_subgroup' => $r['sub'], 'field_layer_kind' => $r['kind'],
    'field_app_module' => $r['app_module'], 'field_description' => ['value' => $r['desc'], 'format' => 'plain_text'],
    'field_credit' => $r['credit'], 'field_credit_url' => ['uri' => $r['credit_url']], 'field_color' => $r['color'],
    'field_swatch' => $r['swatch'], 'field_overview_bbox' => $r['overview_bbox'], 'field_nearby' => (bool) $r['nearby'],
    'field_api_path' => $r['api_path'], 'field_refresh_seconds' => $r['refresh'], 'field_origin' => $r['origin'],
    'field_sensitivity' => $r['sensitivity'], 'field_opt_in' => (bool) $r['opt_in'], 'field_weight' => $r['weight'],
    'field_status' => 'active', 'field_render_config' => $r['render_config'],
    'field_sources' => array_values(array_map(fn($ref) => $sourceNids[$ref['id']], $r['sources_ref'])),
  ];
  if ($tier) {
    $values['field_min_tier'] = (int) $tier->id();
  }
  $node = gs_alpr_save('gs_layer', $r['key'], $values, $out, 'layer');
  if ($node->hasField('field_data_mode')) {
    $node->set('field_data_mode', 'live');
    $node->set('field_count_source', 'none');
    $node->set('field_count_when_off', FALSE);
    $node->set('field_count_label', '');
    $node->set('field_show_tally', FALSE);
    $node->save();
  }
}

\Drupal::service('gs_core.export_scheduler')->markDirty();
foreach ($out as $line) {
  echo $line, PHP_EOL;
}
echo 'done', PHP_EOL;
