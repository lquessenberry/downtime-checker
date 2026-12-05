<?php

/**
 * @file
 * Seed the US Census places layer (cities, towns, unincorporated communities), its four static sources and
 * persona tags into the running CMS. Idempotent: running it again only updates the same rows.
 *
 * Usage: drush php:script scripts/seed_census_places.php
 * Then:  drush gs:export
 */

declare(strict_types=1);

$nodes = \Drupal::entityTypeManager()->getStorage('node');
$terms = \Drupal::entityTypeManager()->getStorage('taxonomy_term');
$out = [];

function gs_cp_load_key(string $type, string $key) {
  $found = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => $type, 'field_machine_name' => $key]);
  return $found ? reset($found) : NULL;
}

$group = NULL;
// Stage has two POPULATION group terms with the same machine name; the exporter and every other
// population layer use the oldest (lowest tid), so pick that one.
$popGroups = $terms->loadByProperties(['vid' => 'gs_layer_group', 'field_machine_name' => 'population']);
ksort($popGroups);
$group = $popGroups ? reset($popGroups) : NULL;
if (!$group) {
  echo "population group not found\n";
  return;
}

$providers = [
  'prov-us_census_bureau' => ['US Census Bureau', 'https://www.census.gov/', 'Public domain (US Government work)'],
  'prov-usgs' => ['US Geological Survey (USGS)', 'https://www.usgs.gov/', 'Public domain (US Government work)'],
];
$providerNids = [];
foreach ($providers as $key => [$title, $url, $terms_]) {
  $node = gs_cp_load_key('gs_provider', $key);
  if (!$node) {
    $node = $nodes->create([
      'type' => 'gs_provider', 'uid' => 1, 'status' => 1, 'title' => $title,
      'field_machine_name' => $key, 'field_provider_kind' => 'government',
      'field_url' => ['uri' => $url], 'field_terms' => $terms_, 'field_is_designator' => FALSE,
    ]);
    $node->save();
    $out[] = "created provider $key";
  }
  $providerNids[$key] = (int) $node->id();
}

$sources = [
  'static-census-tiger-places' => ['Census TIGER/Line 2026 places and counties', 'prov-us_census_bureau', 'https://www2.census.gov/geo/tiger/TIGER2026/PLACE/'],
  'static-census-pl94171-2020' => ['2020 Census PL 94-171 Redistricting Data, P1 total population', 'prov-us_census_bureau', 'https://www2.census.gov/programs-surveys/decennial/2020/data/01-Redistricting_File--PL_94-171/'],
  'static-census-acs5-b01003' => ['ACS 2020-2024 5-year, table B01003 (total population)', 'prov-us_census_bureau', 'https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/'],
  'static-usgs-gnis-populated' => ['USGS GNIS Domestic Names, populated places', 'prov-usgs', 'https://prd-tnm.s3.amazonaws.com/StagedProducts/GeographicNames/DomesticNames/'],
];
$sourceNids = [];
foreach ($sources as $key => [$title, $prov, $endpoint]) {
  $node = gs_cp_load_key('gs_data_source', $key);
  $values = [
    'type' => 'gs_data_source', 'uid' => 1, 'status' => 1, 'title' => $title, 'field_machine_name' => $key,
    'field_provider' => $providerNids[$prov], 'field_endpoint' => $endpoint, 'field_docs_url' => ['uri' => $endpoint],
    'field_access_mode' => 'static_build', 'field_format' => 'other', 'field_auth' => 'none', 'field_cadence_seconds' => 0,
    'field_storage_path' => 'layers-data/places/', 'field_status' => 'active', 'field_license_note' => 'Public domain (US Government work)',
    'field_notes' => ['value' => 'Bulk download, no API key. Baked into static files; the browser never calls this source.', 'format' => 'plain_text'],
  ];
  if ($node) {
    foreach ($values as $f => $v) {
      if ($f !== 'type') {
        $node->set($f, $v);
      }
    }
    $out[] = "updated source $key";
  }
  else {
    $node = $nodes->create($values);
    $out[] = "created source $key";
  }
  $node->save();
  $sourceNids[$key] = (int) $node->id();
}

$free = $terms->loadByProperties(['vid' => 'gs_plan_tier', 'field_machine_name' => 'free']);
$freeTid = $free ? (int) reset($free)->id() : NULL;
$desc = 'Every US city, town and census designated place (the Census Bureau\'s unincorporated communities) with its official 2020 Census population. Incorporated places and CDPs look different. Filter by type and population range; zoom in for boundaries, labels and named communities from USGS GNIS that have no census count. Complements the state-level United States layer.';
$credit = 'US Census Bureau TIGER/Line 2026 places, 2020 Census P1 total population (PL 94-171) and ACS 2020-2024 5-year estimates; USGS GNIS populated places. US federal public domain.';
$values = [
  'type' => 'gs_layer', 'uid' => 1, 'status' => 1,
  'title' => 'Cities, Towns & Unincorporated Communities (US Census)',
  'field_machine_name' => 'census-places',
  'field_layer_group' => (int) $group->id(),
  'field_subgroup' => 'Places & Census Population (US)',
  'field_layer_kind' => 'census-places',
  'field_app_module' => 'GsaExtraLayers',
  'field_description' => ['value' => $desc, 'format' => 'plain_text'],
  'field_credit' => $credit,
  'field_credit_url' => ['uri' => 'https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html'],
  'field_color' => '#3fb7ff', 'field_swatch' => '', 'field_overview_bbox' => '-127,22,-65,51',
  'field_nearby' => FALSE, 'field_api_path' => '/layers-data/places/index.json', 'field_refresh_seconds' => 0,
  'field_origin' => 'extra-layers-registry.js', 'field_sensitivity' => 'none', 'field_opt_in' => FALSE,
  'field_weight' => 640, 'field_status' => 'active',
  'field_sources' => array_values($sourceNids),
  'field_render_config' => '{}',
];
if ($freeTid) {
  $values['field_min_tier'] = $freeTid;
}
$node = gs_cp_load_key('gs_layer', 'census-places');
if ($node) {
  foreach ($values as $f => $v) {
    if ($f !== 'type') {
      $node->set($f, $v);
    }
  }
  $action = 'updated';
}
else {
  $node = $nodes->create($values);
  $action = 'created';
}
if ($node->hasField('field_data_mode')) {
  $node->set('field_data_mode', 'static');
  $node->set('field_count_source', 'none');
  $node->set('field_count_when_off', FALSE);
  $node->set('field_count_label', '');
  $node->set('field_show_tally', FALSE);
}
$node->save();
$out[] = "$action layer census-places nid=" . $node->id();

\Drupal::service('gs_core.export_scheduler')->markDirty();
foreach ($out as $line) {
  echo $line, PHP_EOL;
}
echo 'done', PHP_EOL;
