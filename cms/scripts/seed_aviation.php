<?php

/**
 * @file
 * Seed the NTSB aviation accidents layer, its providers and sources into the running CMS.
 *
 * Idempotent. Usage: drush php:script scripts/seed_aviation.php
 * Then: drush gs:persona:seed --relink ; drush gs:export
 */

declare(strict_types=1);

$nodes = \Drupal::entityTypeManager()->getStorage('node');
$terms = \Drupal::entityTypeManager()->getStorage('taxonomy_term');
$out = [];

function gs_av_load_key(string $type, string $key) {
  $found = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => $type, 'field_machine_name' => $key]);
  return $found ? reset($found) : NULL;
}

$group = NULL;
foreach ($terms->loadByProperties(['vid' => 'gs_layer_group', 'field_machine_name' => 'transportation']) as $term) {
  $group = $term;
  break;
}
if (!$group) {
  echo "transportation group not found\n";
  return;
}

$providers = [
  'prov-ntsb' => ['title' => 'National Transportation Safety Board (NTSB)', 'url' => 'https://www.ntsb.gov/', 'terms' => 'Public domain (US Government work)'],
  'prov-faa' => ['title' => 'Federal Aviation Administration (FAA)', 'url' => 'https://www.faa.gov/', 'terms' => 'Public domain (US Government work)'],
];
$providerNids = [];
foreach ($providers as $key => $row) {
  $node = gs_av_load_key('gs_provider', $key);
  if (!$node) {
    $node = $nodes->create([
      'type' => 'gs_provider', 'uid' => 1, 'status' => 1, 'title' => $row['title'],
      'field_machine_name' => $key, 'field_provider_kind' => 'government',
      'field_url' => ['uri' => $row['url']], 'field_terms' => $row['terms'], 'field_is_designator' => FALSE,
    ]);
    $node->save();
    $out[] = "created provider $key";
  }
  $providerNids[$key] = (int) $node->id();
}

$sources = [
  'static-ntsb-avdata' => ['NTSB aviation accident database (avall, Pre2008, PRE1982), baked per year', 'prov-ntsb', 'https://data.ntsb.gov/avdata', 'static_build', 0, 'layers-data/aviation/', 'active', 'json', '79,320 mapped events 1982-2026; 1962-1981 counts only (no coordinates). Rebuilt by hand with scripts/aviation/build_ntsb_history.py.'],
  'poll-ntsb-weekly' => ['NTSB weekly update files (upDDMON.zip)', 'prov-ntsb', 'https://data.ntsb.gov/avdata', 'server_poll', 86400, 'data/aviation-recent.json', 'active', 'other', 'Poller checks at most once a day (6 h retry after a failure). Browsers never call NTSB.'],
  'candidate-faa-prelim' => ['FAA preliminary accident and incident notices (pending)', 'prov-faa', 'https://www.faa.gov/data_research/accident_incident/preliminary_data', 'candidate', 0, 'not ingested', 'candidate', 'csv', 'Pending. The CSV on explore.dot.gov refused this server (HTTP 403) on 5 Dec 2026.'],
  'candidate-faa-aids' => ['FAA Accident/Incident Data System, AIDS (pending)', 'prov-faa', 'https://asip.faa.gov/explore/aids/search', 'candidate', 0, 'not ingested', 'candidate', 'other', 'Pending. Incidents only, no coordinates, no documented bulk download.'],
];
$sourceNids = [];
foreach ($sources as $key => [$title, $prov, $endpoint, $mode, $cad, $store, $status, $format, $notes]) {
  $node = gs_av_load_key('gs_data_source', $key);
  $values = [
    'type' => 'gs_data_source', 'uid' => 1, 'status' => 1, 'title' => $title, 'field_machine_name' => $key,
    'field_provider' => $providerNids[$prov], 'field_endpoint' => $endpoint, 'field_docs_url' => ['uri' => $endpoint],
    'field_access_mode' => $mode, 'field_format' => $format, 'field_auth' => 'none', 'field_cadence_seconds' => $cad,
    'field_storage_path' => $store, 'field_status' => $status, 'field_license_note' => 'Public domain (US Government work)',
    'field_notes' => ['value' => $notes, 'format' => 'plain_text'],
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
$values = [
  'type' => 'gs_layer', 'uid' => 1, 'status' => 1,
  'title' => 'Aviation Accidents & Incidents Over Time (NTSB)',
  'field_machine_name' => 'ntsb-aviation-accidents',
  'field_layer_group' => (int) $group->id(),
  'field_subgroup' => 'Aviation Safety (NTSB / FAA)',
  'field_layer_kind' => 'aviation-history',
  'field_app_module' => 'GsaExtraLayers',
  'field_description' => ['value' => 'US civil aviation accidents and incidents investigated by the NTSB, plus events abroad that it recorded, from 1982 to the latest weekly update. Colour and size show the worst injury. Use the time panel to pick years or play crashes building up month by month; the chart adds yearly counts back to 1962.', 'format' => 'plain_text'],
  'field_credit' => 'National Transportation Safety Board aviation accident database (public domain): avall, Pre2008 and PRE1982 downloads, weekly updates checked once a day. Pre-1982 years are counts only. FAA Accident/Incident Data System and FAA preliminary notices are credited as related sources (pending).',
  'field_credit_url' => ['uri' => 'https://data.ntsb.gov/avdata'],
  'field_color' => '#ff6b4a', 'field_swatch' => '', 'field_overview_bbox' => '-127,22,-65,51',
  'field_nearby' => FALSE, 'field_api_path' => '/layers-data/aviation/index.json', 'field_refresh_seconds' => 0,
  'field_origin' => 'extra-layers-registry.js', 'field_sensitivity' => 'none', 'field_opt_in' => FALSE,
  'field_weight' => 430, 'field_status' => 'active',
  'field_sources' => array_values($sourceNids),
  'field_render_config' => json_encode(['default_years' => 10, 'phase' => 5], JSON_UNESCAPED_SLASHES),
];
if ($freeTid) {
  $values['field_min_tier'] = $freeTid;
}
$node = gs_av_load_key('gs_layer', 'ntsb-aviation-accidents');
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
$out[] = "$action layer ntsb-aviation-accidents nid=" . $node->id();


// Skies landing and skies demo: add the aviation lines. Only when the node still has the
// original seeded text, so an editor's own wording is never overwritten.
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
$landingOld = "Who is moving, and where the signals break. Aircraft, ships, GPS interference and conflict theaters, with the sources named.\n\n## On this globe\n- Aircraft broadcasting ADS-B\n- Ships reporting AIS\n- GPS interference seen by aircraft\n- Conflict theaters and mapped military bases\n\n## Credits\nadsb.lol (ODbL), Open Waters AIS, GPSInterference.com, CFR Global Conflict Tracker, OpenStreetMap.";
$landingNew = str_replace(
  ["- Conflict theaters and mapped military bases\n\n## Credits\n", "OpenStreetMap."],
  ["- Conflict theaters and mapped military bases\n- Aircraft accidents and incidents since 1962, with a time slider (NTSB)\n\n## Credits\n", "OpenStreetMap, NTSB aviation accident database (public domain)."],
  $landingOld
);
$refresh('gs_landing_page', 'skies', 'field_body_md', $landingOld, $landingNew);
$demoStepsOld = "aircraft | Aircraft | kind=0 | 0, 30, 1 | A sample of {count} aircraft from the cached feed; {down} squawking an emergency.\nmil | Military aircraft | kind=1 | -40, 40, 1.4 | {count} military aircraft broadcasting a position.\njamming | GPS interference | kind=2 | 35, 42, 4 | {count} areas where aircraft report degraded GPS, {down} at 50% or more.\ndelays | Airport delays | kind=3 | -97, 38, 3.2 | {count} US airports with delays or programs in effect.";
$demoStepsNew = $demoStepsOld . "\naccidents | NTSB accidents | kind=4 | -97, 38, 3.2 | {count} fatal or serious-injury accidents from the latest year of the NTSB database, {down} fatal.";
$refresh('gs_demo', 'skies', 'field_demo_steps', $demoStepsOld, $demoStepsNew);
$demoBodyOld = 'Aircraft, military traffic, GPS interference and airport delays from the cached feeds, swept across the map.';
$demoBodyNew = 'Aircraft, military traffic, GPS interference, airport delays and NTSB aircraft accidents from the cached feeds and the baked accident history, swept across the map.';
$refresh('gs_demo', 'skies', 'field_body_md', $demoBodyOld, $demoBodyNew);

// Record the rows this script created in the seed migrations' id maps, so gs_providers,
// gs_sources and gs_layers read as fully processed. Without it, "migrate:import
// --group=gs_wiring" stops with "Missing migrations gs_sources" (gs_wiring_jobs requires
// gs_sources to be complete). A plain migrate:import of those groups would otherwise
// also create duplicate nodes for rows that already exist.
$mm = \Drupal::service('plugin.manager.migration');
$idmapNote = function (string $migration, string $idName, array $keys, array $nidByKey) use ($mm, &$out): void {
  try {
    $m = $mm->createInstance($migration);
  }
  catch (\Throwable $e) {
    $out[] = "idmap: $migration not available";
    return;
  }
  if (!$m) {
    return;
  }
  $map = $m->getIdMap();
  foreach ($keys as $k) {
    if (!isset($nidByKey[$k]) || $map->lookupDestinationIds([$idName => $k])) {
      continue;
    }
    $row = new \Drupal\migrate\Row([$idName => $k], [$idName => ['type' => 'string']]);
    $map->saveIdMapping($row, [$nidByKey[$k]], \Drupal\migrate\Plugin\MigrateIdMapInterface::STATUS_IMPORTED);
    $out[] = "idmap: $migration $k";
  }
};
$idmapNote('gs_providers', 'id', ['prov-ntsb'], $providerNids);
$idmapNote('gs_sources', 'id', array_keys($sourceNids), $sourceNids);
$idmapNote('gs_layers', 'key', ['ntsb-aviation-accidents'], ['ntsb-aviation-accidents' => (int) $node->id()]);

\Drupal::service('gs_core.export_scheduler')->markDirty();
foreach ($out as $line) {
  echo $line, PHP_EOL;
}
echo 'done', PHP_EOL;
