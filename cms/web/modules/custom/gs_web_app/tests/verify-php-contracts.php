<?php

declare(strict_types=1);

/**
 * Automated PHP & asset contract regression test for gs_web_app + gs_app_data.
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-php-contracts.php
 */

$root = dirname(__DIR__, 5);
$webAppDir = $root . '/web/modules/custom/gs_web_app';
$appDataDir = $root . '/web/modules/custom/gs_app_data';
$failures = [];

$assert = static function (bool $cond, string $msg) use (&$failures): void {
  if (!$cond) {
    $failures[] = $msg;
  }
};

$seedPath = $appDataDir . '/seed/site_catalogs.json';
$seed = json_decode((string) file_get_contents($seedPath), TRUE);
$assert(is_array($seed) && isset($seed['sites']), 'site_catalogs.json must decode with sites map');

$expectedKeys = [
  'globalstatus', 'noglobe', 'quietearth', 'sdr_mesh', 'globalsims',
  'globalhistory', 'globalbiblehistory', 'globalwarhistory', 'globalbigfootsightings',
];
foreach ($expectedKeys as $k) {
  $entry = $seed['sites'][$k] ?? NULL;
  $assert(is_array($entry), "site_catalogs.json missing site: {$k}");
  $assert(!empty($entry['label']), "site_catalogs.json missing label for {$k}");
  $assert(!empty($entry['focus']), "site_catalogs.json missing focus for {$k}");
  $assert(isset($entry['presentation_mode']), "site_catalogs.json missing presentation_mode for {$k}");
  $assert(is_array($entry['basemaps'] ?? NULL) && count($entry['basemaps']) === 4, "site_catalogs.json basemaps invalid for {$k}");
  $mount = $webAppDir . "/templates/mounts/mount-{$k}.html.twig";
  $assert(is_file($mount), "Missing mount template for {$k}");
  if (is_file($mount)) {
    $tpl = (string) file_get_contents($mount);
    $assert(!preg_match('/__[A-Z_]+__/', $tpl), "Unreplaced __PLACEHOLDER__ found in mount-{$k}.html.twig");
  }
}

$assert(!empty($seed['sites']['globalstatus']['featured_cards']), 'globalstatus must define CMS featured_cards in seed');
$gsWebJs = (string) file_get_contents($webAppDir . '/assets/globalstatus/web.js');
$assert(!str_contains($gsWebJs, 'var CORE_FEEDS'), 'globalstatus/web.js must not hardcode CORE_FEEDS');

$schemaYml = (string) file_get_contents($appDataDir . '/config/schema/gs_app_data.schema.yml');
$assert(str_contains($schemaYml, "gs_app_data.site_catalogs:"), 'gs_app_data.schema.yml missing gs_app_data.site_catalogs');
$assert(str_contains($schemaYml, "featured_cards:"), 'gs_app_data.schema.yml missing featured_cards mapping');
$assert(str_contains($schemaYml, "hidden_layers:"), 'gs_app_data.schema.yml missing hidden_layers mapping');

$libYml = (string) file_get_contents($webAppDir . '/gs_web_app.libraries.yml');
preg_match_all('/^\s{4,8}((?:assets|js|css)\/[^:]+\.(?:js|css)):/m', $libYml, $matches);
$assert(count($matches[1]) >= 80, 'Expected >= 80 library asset entries, got ' . count($matches[1]));
foreach ($matches[1] as $relAsset) {
  $assert(is_file($webAppDir . '/' . $relAsset), "Library asset missing on disk: {$relAsset}");
}

$criticalAssets = [
  'assets/globalbiblehistory/data/catalog.json',
  'assets/globalbiblehistory/data/tools.json',
  'assets/globalbiblehistory/data/study-pictures.json',
  'assets/globalbiblehistory/bible-atlas/data/gazetteer.json',
  'assets/globalbiblehistory/bible-release3/data/kjv.json',
  'assets/globalbiblehistory/bible-release5/data/prophecy-jesus-fulfilled.json',
  'assets/globalhistory/data/existing-layers.json',
  'assets/shared/geo/world-cities.json',
  'assets/sdr_mesh/catalog.js',
  'assets/sdr_mesh/feeds.js',
  'assets/sdr_mesh/fallback/mesh.json',
  'assets/sdr_mesh/engine/sdr-driver.js',
  'assets/sdr_mesh/engine/sdr-popup.js',
  'assets/sdr_mesh/engine/mesh-chat.js',
  'assets/globalsims/engine/controls.css',
  'assets/globalsims/engine/hazard-sim.js',
  'assets/globalsims/engine/earthquake-sim.js',
  'assets/globalsims/engine/effects-radius.js',
];
foreach ($criticalAssets as $a) {
  $assert(is_file($webAppDir . '/' . $a), "Critical packaged asset missing: {$a}");
}

$caddy = (string) file_get_contents($root . '/docker/Caddyfile');
foreach (['/globalhistory-web/img/*', '/globalwarhistory-web/img/*', '/bible-pictures/*'] as $p) {
  $assert(str_contains($caddy, $p), "Caddyfile missing image proxy route: {$p}");
}

$bridge = (string) file_get_contents($webAppDir . '/js/gs-app-data-bridge.js');
$assert(str_contains($bridge, 'app-config.json'), 'gs-app-data-bridge.js must resolve via app-config.json');
$assert(!str_contains($bridge, '/api/v1/site-catalogs.json'), 'gs-app-data-bridge.js must not hardcode unhashed /api/v1/site-catalogs.json');
$assert(!str_contains($bridge, '/api/v1/layer-status.json'), 'gs-app-data-bridge.js must not hardcode unhashed /api/v1/layer-status.json');

$bridgeCss = (string) file_get_contents($webAppDir . '/css/gs-brand-bridge.css');
$assert(str_contains($bridgeCss, 'var(--gs-canvas, #05070d)'), 'gs-brand-bridge.css must wire --gs-canvas with #05070d default');
$assert(str_contains($bridgeCss, 'var(--gs-bg, #0B1120)'), 'gs-brand-bridge.css must wire --gs-bg with #0B1120 default');
$assert(str_contains($bridgeCss, 'var(--gs-card-bg, #131b29)'), 'gs-brand-bridge.css must wire --gs-card-bg with #131b29 default');
$assert(!str_contains($bridgeCss, '!important'), 'gs-brand-bridge.css must not use !important overrides on Drupal theme tokens');
$assert(is_file($webAppDir . '/assets/quietearth/catalog.json'), 'Missing quietearth/catalog.json');
$assert(is_file($webAppDir . '/assets/globalsims/sims/nuke-weapons.json'), 'Missing globalsims/sims/nuke-weapons.json');
$assert(is_file($webAppDir . '/assets/shared/geo/countries.geojson'), 'Missing shared/geo/countries.geojson');

if ($failures) {
  fwrite(STDERR, "PHP contract test FAILED (" . count($failures) . " failures):\n - " . implode("\n - ", $failures) . "\n");
  exit(1);
}

echo "PHP contract test PASSED: all 9 domains, " . count($matches[1]) . " library assets, schema, seed, critical bundles, Drupal token bridge, and Caddy proxy routes verified.\n";
