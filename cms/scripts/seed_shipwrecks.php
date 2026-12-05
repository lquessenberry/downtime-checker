<?php

/**
 * @file
 * Seed the shipwrecks layer and its three sources into the running CMS from the
 * checked-in seed files, and add a short mention on the skies landing (only if that
 * body is still the seeded text). Persona tags come from drush gs:persona:seed --relink.
 *
 * Why not migrate:import --group=gs_seed: that import creates every seed row that has no migrate map entry, and
 * rows made by seed scripts (aviation, census, ALPR) have none, so it would duplicate them. This script touches only the
 * shipwrecks key and is idempotent: running it again updates the same rows.
 *
 * Usage: drush php:script scripts/seed_shipwrecks.php
 * Then:  drush gs:persona:seed --relink && drush gs:export && drush cr
 */

declare(strict_types=1);

$LAYER_KEYS = ['shipwrecks'];
$seedDir = dirname(__DIR__) . '/web/modules/custom/gs_core/seed/';
$layerRows = array_filter(json_decode(file_get_contents($seedDir . 'layers.json'), TRUE)['items'], fn($r) => in_array($r['key'], $LAYER_KEYS, TRUE));
$wanted = [];
foreach ($layerRows as $r) {
  foreach ($r['sources_ref'] as $ref) {
    $wanted[$ref['id']] = TRUE;
  }
}
$sourceRows = array_filter(json_decode(file_get_contents($seedDir . 'sources.json'), TRUE)['items'], fn($r) => isset($wanted[$r['id']]));
if (count($layerRows) !== 1 || count($sourceRows) !== count($wanted)) {
  echo "seed rows missing (layers " . count($layerRows) . ", sources " . count($sourceRows) . "/" . count($wanted) . ")\n";
  return;
}

$nodes = \Drupal::entityTypeManager()->getStorage('node');
$terms = \Drupal::entityTypeManager()->getStorage('taxonomy_term');
$out = [];

function gs_sw_load_key(string $type, string $key) {
  $found = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => $type, 'field_machine_name' => $key]);
  return $found ? reset($found) : NULL;
}

function gs_sw_term(string $vid, string $key) {
  $found = \Drupal::entityTypeManager()->getStorage('taxonomy_term')->loadByProperties(['vid' => $vid, 'field_machine_name' => $key]);
  return $found ? reset($found) : NULL;
}

function gs_sw_save(string $type, string $key, array $values, array &$out, string $label) {
  $node = gs_sw_load_key($type, $key);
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
  $sourceNids[$r['id']] = (int) gs_sw_save('gs_data_source', $r['id'], $values, $out, 'source')->id();
}

$group = gs_sw_term('gs_layer_group', 'earth-oceans');
if (!$group) {
  echo "earth-oceans group not found\n";
  return;
}
foreach ($layerRows as $r) {
  $tier = gs_sw_term('gs_plan_tier', $r['min_tier']);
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
  $node = gs_sw_save('gs_layer', $r['key'], $values, $out, 'layer');
  if ($node->hasField('field_data_mode')) {
    $node->set('field_data_mode', 'static');
    $node->set('field_count_source', 'none');
    $node->set('field_count_when_off', FALSE);
    $node->set('field_count_label', '');
    $node->set('field_show_tally', FALSE);
    $node->save();
  }
}

// Skies landing: add a short shipwrecks mention. Only when the node still has the
// seeded text (including the NTSB line), so an editor's own wording is never overwritten.
$refresh = function (string $type, string $key, string $field, string $old, string $new) use ($nodes, &$out): void {
  $found = $nodes->loadByProperties(['type' => $type, 'field_machine_name' => $key]);
  $n = $found ? reset($found) : NULL;
  if (!$n) {
    return;
  }
  $cur = (string) $n->get($field)->value;
  if ($cur === $new) {
    return;
  }
  if ($cur !== $old) {
    $out[] = "left $type $key $field alone (edited)";
    return;
  }
  $n->set($field, $new);
  $n->save();
  $out[] = "updated $type $key $field";
};
$landingOld = "Who is moving, and where the signals break. Aircraft, ships, GPS interference and conflict theaters, with the sources named.\n\n## On this globe\n- Aircraft broadcasting ADS-B\n- Ships reporting AIS\n- GPS interference seen by aircraft\n- Conflict theaters and mapped military bases\n- Aircraft accidents and incidents since 1962, with a time slider (NTSB)\n\n## Credits\nadsb.lol (ODbL), Open Waters AIS, GPSInterference.com, CFR Global Conflict Tracker, OpenStreetMap, NTSB aviation accident database (public domain).";
$landingNew = str_replace(
  ["- Aircraft accidents and incidents since 1962, with a time slider (NTSB)\n\n## Credits\n", "NTSB aviation accident database (public domain)."],
  ["- Aircraft accidents and incidents since 1962, with a time slider (NTSB)\n- Charted shipwrecks in US waters and worldwide; year sunk is shown only where a source records it\n\n## Credits\n", "NTSB aviation accident database (public domain), NOAA ENC Direct (public domain), NOAA AWOIS via MarineCadastre.gov (CC0), Wikidata (CC0)."],
  $landingOld
);
$refresh('gs_landing_page', 'skies', 'field_body_md', $landingOld, $landingNew);

\Drupal::service('gs_core.export_scheduler')->markDirty();
foreach ($out as $line) {
  echo $line, PHP_EOL;
}
echo 'done', PHP_EOL;
