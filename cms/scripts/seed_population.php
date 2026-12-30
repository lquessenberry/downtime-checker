<?php

/**
 * @file
 * Seed UNITED STATES (uspop) and GLOBAL (worldpop) into the running CMS.
 *
 * Usage: ddev drush php:script scripts/seed_population.php
 */

declare(strict_types=1);

$nodes = \Drupal::entityTypeManager()->getStorage('node');
$terms = \Drupal::entityTypeManager()->getStorage('taxonomy_term');
$out = [];

function gs_pop_load_key(string $type, string $key) {
  $found = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties([
    'type' => $type,
    'field_machine_name' => $key,
  ]);
  return $found ? reset($found) : NULL;
}

$group = NULL;
foreach ($terms->loadByProperties(['vid' => 'gs_layer_group', 'field_machine_name' => 'population']) as $term) {
  $group = $term;
  break;
}
if (!$group) {
  $group = $terms->create([
    'vid' => 'gs_layer_group',
    'name' => 'POPULATION',
    'weight' => 19,
    'status' => 1,
    'field_machine_name' => 'population',
    'description' => [
      'value' => 'US census population density by state, and world population density.',
      'format' => 'plain_text',
    ],
  ]);
  $out[] = 'created group POPULATION';
}
$group->setName('POPULATION');
$group->setPublished();
$group->set('field_picker_id', 'population');
$group->set('field_icon_key', 'pop');
$group->set('field_view_bbox', '-127,22,-65,51');
$group->set('description', [
  'value' => 'US census population density by state, and world population density.',
  'format' => 'plain_text',
]);
if ($group->hasField('field_card_fields') && $group->get('field_card_fields')->isEmpty()) {
  $group->set('field_card_fields', ['title', 'place', 'summary', 'source']);
}
$group->save();
$out[] = 'published group POPULATION tid=' . $group->id();

$providers = [
  'prov-esri' => [
    'title' => 'Esri',
    'kind' => 'commercial',
    'url' => 'https://www.esri.com/',
    'terms' => 'Esri terms (attribution)',
  ],
  'prov-ciesin_nasa_sedac' => [
    'title' => 'CIESIN / NASA SEDAC',
    'kind' => 'research',
    'url' => 'https://sedac.ciesin.columbia.edu/data/collection/gpw-v4',
    'terms' => 'CC BY 4.0 (CIESIN GPWv4)',
  ],
];
$providerNids = [];
foreach ($providers as $key => $row) {
  $node = gs_pop_load_key('gs_provider', $key);
  if (!$node) {
    $node = $nodes->create([
      'type' => 'gs_provider',
      'uid' => 1,
      'status' => 1,
      'title' => $row['title'],
      'field_machine_name' => $key,
      'field_provider_kind' => $row['kind'],
      'field_url' => ['uri' => $row['url']],
      'field_terms' => $row['terms'],
      'field_is_designator' => FALSE,
    ]);
    $node->save();
    $out[] = "created provider $key";
  }
  $providerNids[$key] = (int) $node->id();
}

$sources = [
  'client-esri-usa-states' => [
    'title' => 'USA state population and density (Esri Living Atlas)',
    'provider' => 'prov-esri',
    'endpoint' => 'https://services.arcgis.com/P3ePLMYs2RVChkJx/arcgis/rest/services/USA_States_Generalized_Boundaries/FeatureServer/0/query?where=1%3D1&outFields=STATE_NAME,STATE_ABBR,POPULATION,POP_SQMI&f=geojson',
    'docs' => 'https://www.arcgis.com/home/item.html?id=8c2d6d7df8fa47828f44e4dbb1f204fe',
    'format' => 'geojson',
    'notes' => 'Browser GeoJSON. Fifty states. District of Columbia is left out in us-population.js.',
  ],
  'client-ciesin-gpwv4-density' => [
    'title' => 'GPWv4 2015 population density 1 km tiles',
    'provider' => 'prov-ciesin_nasa_sedac',
    'endpoint' => 'https://tiles.arcgis.com/tiles/nzS0F0zdNLvs7nc8/arcgis/rest/services/GPW_PopulationDensity2015_1km/MapServer',
    'docs' => 'https://sedac.ciesin.columbia.edu/data/set/gpw-v4-population-density-rev11',
    'format' => 'tiles',
    'notes' => 'ArcGIS MapServer tiles. Loaded in the browser only after GLOBAL is turned on.',
  ],
  'client-nasa-gpw-identify' => [
    'title' => 'GPWv4 2015 density identify (click)',
    'provider' => 'prov-ciesin_nasa_sedac',
    'endpoint' => 'https://gis.earthdata.nasa.gov/portal/rest/services/gpw-v4/gpw_v4_population_density_adjusted_to_2015_unwpp_country_totals_rev11/ImageServer/identify',
    'docs' => 'https://gis.earthdata.nasa.gov/portal/home/item.html?id=e5d909e012b44789b9b0a93e214cf3d0',
    'format' => 'json',
    'notes' => 'Click lookup for people in an about 1 km square. Browser fetch, no Drupal proxy.',
  ],
];
$sourceNids = [];
foreach ($sources as $key => $row) {
  $node = gs_pop_load_key('gs_data_source', $key);
  $values = [
    'type' => 'gs_data_source',
    'uid' => 1,
    'status' => 1,
    'title' => $row['title'],
    'field_machine_name' => $key,
    'field_provider' => $providerNids[$row['provider']],
    'field_endpoint' => $row['endpoint'],
    'field_docs_url' => ['uri' => $row['docs']],
    'field_access_mode' => 'client_direct',
    'field_format' => $row['format'],
    'field_auth' => 'none',
    'field_cadence_seconds' => 0,
    'field_storage_path' => 'browser only',
    'field_status' => 'active',
    'field_license_note' => $row['provider'] === 'prov-esri' ? 'Esri terms (attribution)' : 'CC BY 4.0 (CIESIN GPWv4)',
    'field_notes' => ['value' => $row['notes'], 'format' => 'plain_text'],
  ];
  if ($node) {
    foreach ($values as $field => $value) {
      if ($field !== 'type') {
        $node->set($field, $value);
      }
    }
    $node->save();
    $out[] = "updated source $key";
  }
  else {
    $node = $nodes->create($values);
    $node->save();
    $out[] = "created source $key";
  }
  $sourceNids[$key] = (int) $node->id();
}

$free = $terms->loadByProperties(['vid' => 'gs_plan_tier', 'field_machine_name' => 'free']);
$freeTid = $free ? (int) reset($free)->id() : NULL;

$layers = [
  'uspop' => [
    'title' => 'UNITED STATES',
    'kind' => 'shapes',
    'module' => 'GsaUsPop',
    'desc' => 'United States population, census, density, people per square mile',
    'credit' => 'State population and density from Esri Living Atlas (USA States Generalized Boundaries). Fifty states. The District of Columbia is left out.',
    'credit_url' => 'https://www.arcgis.com/home/item.html?id=8c2d6d7df8fa47828f44e4dbb1f204fe',
    'swatch' => 'linear-gradient(90deg, #fff3c4 0 25%, #f2b233 0 50%, #e25b12 0 75%, #8b1e12 0)',
    'color' => '#e25b12',
    'bbox' => '-127,22,-65,51',
    'sources' => ['client-esri-usa-states'],
    'weight' => 0,
    'count_source' => 'features',
    'count_when_off' => TRUE,
    'count_label' => 'states',
    'data_mode' => 'static',
    'render' => [
      'swatch_class' => 'uspop',
      'url' => $sources['client-esri-usa-states']['endpoint'],
      'outFields' => ['STATE_NAME', 'STATE_ABBR', 'POPULATION', 'POP_SQMI'],
      'exclude' => ['DC'],
      'styleBy' => 'POP_SQMI',
    ],
  ],
  'worldpop' => [
    'title' => 'GLOBAL',
    'kind' => 'arcgis-image',
    'module' => 'GsaWorldPop',
    'desc' => 'Global population density, 2015, people per square kilometer',
    'credit' => '2015 population density, about 1 km. CIESIN Gridded Population of the World version 4, NASA SEDAC.',
    'credit_url' => 'https://sedac.ciesin.columbia.edu/data/set/gpw-v4-population-density-rev11',
    'swatch' => 'linear-gradient(90deg, #153c9b 0 25%, #00a85a 0 50%, #ffe14a 0 75%, #e00000 0)',
    'color' => '#00a85a',
    'bbox' => '-168,-48,150,72',
    'sources' => ['client-ciesin-gpwv4-density', 'client-nasa-gpw-identify'],
    'weight' => 1,
    'count_source' => 'none',
    'count_when_off' => FALSE,
    'count_label' => '',
    'data_mode' => 'static',
    'render' => [
      'swatch_class' => 'worldpop',
      'url' => $sources['client-ciesin-gpwv4-density']['endpoint'],
      'identify' => $sources['client-nasa-gpw-identify']['endpoint'],
      'alpha' => 0.65,
      'year' => 2015,
      'resolution_km' => 1,
    ],
  ],
];

foreach ($layers as $key => $row) {
  $values = [
    'type' => 'gs_layer',
    'uid' => 1,
    'status' => 1,
    'title' => $row['title'],
    'field_machine_name' => $key,
    'field_layer_group' => (int) $group->id(),
    'field_layer_kind' => $row['kind'],
    'field_app_module' => $row['module'],
    'field_description' => ['value' => $row['desc'], 'format' => 'plain_text'],
    'field_credit' => $row['credit'],
    'field_credit_url' => ['uri' => $row['credit_url']],
    'field_swatch' => $row['swatch'],
    'field_color' => $row['color'],
    'field_overview_bbox' => $row['bbox'],
    'field_nearby' => FALSE,
    'field_api_path' => '',
    'field_refresh_seconds' => 0,
    'field_origin' => 'index.html',
    'field_sensitivity' => 'none',
    'field_opt_in' => FALSE,
    'field_weight' => $row['weight'],
    'field_status' => 'active',
    'field_sources' => array_map(static fn ($id) => $sourceNids[$id], $row['sources']),
    'field_render_config' => json_encode($row['render'], JSON_UNESCAPED_SLASHES),
  ];
  if ($freeTid) {
    $values['field_min_tier'] = $freeTid;
  }
  $node = gs_pop_load_key('gs_layer', $key);
  if ($node) {
    foreach ($values as $field => $value) {
      if ($field !== 'type') {
        $node->set($field, $value);
      }
    }
    $action = 'updated';
  }
  else {
    $node = $nodes->create($values);
    $action = 'created';
  }
  if ($node->hasField('field_data_mode')) {
    $node->set('field_data_mode', $row['data_mode']);
    $node->set('field_count_source', $row['count_source']);
    $node->set('field_count_when_off', $row['count_when_off']);
    $node->set('field_count_label', $row['count_label']);
    $node->set('field_show_tally', FALSE);
  }
  $node->save();
  $out[] = "$action layer $key nid=" . $node->id();
}

if (function_exists('gs_app_data_sync')) {
  foreach (gs_app_data_sync() as $line) {
    $out[] = $line;
  }
}

\Drupal::service('gs_core.export_scheduler')->markDirty();

foreach ($out as $line) {
  echo $line, PHP_EOL;
}
echo 'done', PHP_EOL;
