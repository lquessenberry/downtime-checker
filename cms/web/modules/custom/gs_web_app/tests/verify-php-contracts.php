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

$seedPath = $webAppDir . '/seed/site_catalogs.json';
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

// globalstatus 2D Website View: seed content imported into Drupal.
$gsDir = $webAppDir . '/assets/globalstatus';
$gsSeedDir = $webAppDir . '/seed/globalstatus';
$gsSeed = $seed['sites']['globalstatus'] ?? [];
$gsCat = json_decode((string) @file_get_contents($gsSeedDir . '/catalog.json'), TRUE);
$assert(is_array($gsCat) && !empty($gsCat['layers']) && !empty($gsCat['categories']), 'globalstatus/catalog.json must define categories and layers');
$gsCat = is_array($gsCat) ? $gsCat + ['layers' => [], 'categories' => []] : ['layers' => [], 'categories' => []];
$assert(($gsSeed['layer_count'] ?? 0) === count($gsCat['layers']), 'globalstatus seed layer_count must match catalog.json');
$assert(($gsSeed['category_count'] ?? 0) === count($gsCat['categories']), 'globalstatus seed category_count must match catalog.json');
$assert(($gsSeed['categories'] ?? []) === array_column($gsCat['categories'], 'title'), 'globalstatus seed categories must match catalog.json');
$gsIsWebp = static function (string $f): bool {
  $h = is_file($f) ? (string) file_get_contents($f, FALSE, NULL, 0, 12) : '';
  return strlen($h) === 12 && substr($h, 0, 4) === 'RIFF' && substr($h, 8, 4) === 'WEBP';
};
$assert($gsIsWebp($gsSeedDir . '/img/overview.webp'), 'globalstatus overview picture missing');
$gsGroups = [];
foreach ($gsCat['categories'] as $c) {
  $gsGroups[$c['id']] = TRUE;
  $assert(!in_array($c['id'], ['simulators', 'sdr', 'flat-earth', 'history-archaeology', 'paranormal'], TRUE), "globalstatus category belongs on another site: {$c['id']}");
  $assert($gsIsWebp($gsSeedDir . '/img/' . $c['id'] . '.webp'), "globalstatus category picture missing: {$c['id']}");
}
$gsIds = [];
foreach ($gsCat['layers'] as $l) {
  $id = (string) ($l['id'] ?? '');
  $assert($id !== '' && !isset($gsIds[$id]), "globalstatus layer id missing or duplicated: {$id}");
  $gsIds[$id] = TRUE;
  $assert(isset($gsGroups[$l['group'] ?? '']), "globalstatus layer {$id} has unknown group");
  $assert(!empty($l['name']) && !empty($l['desc']), "globalstatus layer {$id} missing name or desc");
  $assert(!preg_match('/simulat|\bnuke\b|\bsims?\b/i', ($l['name'] ?? '') . ' ' . ($l['desc'] ?? '') . ' ' . ($l['sub'] ?? '')), "globalstatus layer {$id} mentions simulators");
  $assert(!in_array($id, ['mesh', 'cf-mesh', 'stream', 'amfm'], TRUE), "globalstatus layer {$id} belongs on another site");
  $img = (string) ($l['img'] ?? '');
  $assert(preg_match('/^[A-Za-z0-9_.-]+$/', $img) === 1 && $gsIsWebp($gsSeedDir . '/img/layers/' . $img . '.webp'), "globalstatus layer {$id} missing local picture");
}
foreach ($gsSeed['featured_cards'] ?? [] as $card) {
  $assert(isset($gsIds[$card['layer'] ?? '']), 'globalstatus featured card points at unknown layer: ' . ($card['layer'] ?? ''));
}
// The catalog is Drupal content and config, not a bundled asset.
$assert(!is_file($gsDir . '/catalog.json') && !is_dir($gsDir . '/img'), 'globalstatus catalog must not ship as a browser asset');
$assert(!str_contains($gsWebJs, 'D.assets + "catalog.json"') && !str_contains($gsWebJs, 'D.assets+"catalog.json"') && str_contains($gsWebJs, '/app/catalog.json'), 'globalstatus/web.js must read the Drupal catalog');
$gsDs = array_column($gsSeed['datasets'] ?? [], 'endpoint', 'key');
$assert(($gsDs['globalstatus-catalog'] ?? '') === '/app/catalog.json', 'globalstatus dataset must point at /app/catalog.json');
foreach (['config/install/node.type.gs_wv_layer.yml', 'config/install/taxonomy.vocabulary.gs_wv_category.yml', 'config/install/core.entity_form_display.node.gs_wv_layer.default.yml', 'config/install/core.entity_form_display.taxonomy_term.gs_wv_category.default.yml', 'config/install/gs_web_app.globalstatus.yml', 'config/schema/gs_web_app.schema.yml', 'src/WebsiteViewCatalog.php', 'src/WebsiteViewSeeder.php', 'src/Form/WebsiteViewSettingsForm.php', 'gs_web_app.install', 'gs_web_app.links.menu.yml', 'help/editor-help.yml'] as $f) {
  $assert(is_file($webAppDir . '/' . $f), "globalstatus CMS content model missing {$f}");
}
$gsSettings = (string) @file_get_contents($webAppDir . '/config/install/gs_web_app.globalstatus.yml');
$gsSchema = (string) @file_get_contents($webAppDir . '/config/schema/gs_web_app.schema.yml');
$gsKinds = (string) @file_get_contents($webAppDir . '/config/install/field.storage.node.field_wv_kind.yml');
foreach (array_unique(array_column($gsCat['layers'], 'attr')) as $k) {
  $assert(str_contains($gsKinds, 'value: ' . $k), "layer type {$k} is not an allowed value");
}
preg_match_all('/app_config\.catalog\.labels\.([a-z0-9_]+)/', (string) file_get_contents($webAppDir . '/templates/mounts/mount-globalstatus.html.twig'), $gsKeys);
preg_match_all('/\btxt\((?:"([a-z0-9_]+)"|[^)?]+\?"([a-z0-9_]+)":"([a-z0-9_]+)")\)/', $gsWebJs, $gsJsKeys);
$gsUsed = array_unique(array_filter(array_merge($gsKeys[1], $gsJsKeys[1], $gsJsKeys[2], $gsJsKeys[3])));
$assert(count($gsUsed) > 30, 'globalstatus text must be editable in Drupal');
foreach ($gsUsed as $k) {
  $assert(str_contains($gsSettings, "  {$k}:") && str_contains($gsSchema, "      {$k}:"), "globalstatus label {$k} missing from config or schema");
}
$assert(str_contains($gsSettings, 'ticker-nuke-sim'), 'globalstatus must hide the simulator ticker message by default');
$gsReg = (string) file_get_contents($webAppDir . '/src/SiteAppRegistry.php');
$assert((bool) preg_match("/'key' => 'globalstatus',.*?'image_base' => '',/s", substr($gsReg, 0, (int) strpos($gsReg, "'noglobe.app'"))), 'globalstatus images must come from the module');
$assert(!str_contains((string) file_get_contents($webAppDir . '/assets/shared/map-touch.css'), 'globalstatus'), 'map-touch.css must apply to globalstatus');
$gsLib = (string) file_get_contents($webAppDir . '/gs_web_app.libraries.yml');
$gsLibPos = (int) strpos($gsLib, 'app_globalstatus:');
$gsLibBlock = substr($gsLib, $gsLibPos, 500);
$assert((bool) preg_match('~globalstatus/data\.js.*globalstatus/web\.js.*globalstatus/pres\.js.*gs_web_app/map_touch~s', $gsLibBlock), 'app_globalstatus library order/dependencies invalid');
$gsCss = (string) file_get_contents($gsDir . '/web.css');
$assert(!str_contains($gsCss, '!important'), 'globalstatus/web.css must not use !important');
$assert(!preg_match('/\.(nav|brand)(?![\w-])/', $gsCss) && !preg_match('/^\s*(a|button|main|select|section)[,{]/m', $gsCss), 'globalstatus/web.css must not touch the brand theme header');
foreach (['lib/satellite.min.js', 'lib/astronomy.browser.min.js', 'data/us-states.json'] as $f) {
  $assert(is_file($gsDir . '/' . $f), "globalstatus missing {$f}");
}

$schemaYml = (string) file_get_contents($webAppDir . '/config/schema/gs_web_app.site_catalogs.schema.yml');
$assert(str_contains($schemaYml, "gs_web_app.site_catalogs:"), 'gs_web_app.site_catalogs.schema.yml missing gs_web_app.site_catalogs');
$assert(str_contains($schemaYml, "featured_cards:"), 'gs_web_app.site_catalogs.schema.yml missing featured_cards mapping');
$assert(str_contains($schemaYml, "hidden_layers:"), 'gs_web_app.site_catalogs.schema.yml missing hidden_layers mapping');

$libYml = (string) file_get_contents($webAppDir . '/gs_web_app.libraries.yml');
preg_match_all('/^\s{4,8}((?:assets|js|css|components)\/[^:]+\.(?:js|css)):/m', $libYml, $matches);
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

$routesYml = (string) file_get_contents($webAppDir . '/gs_web_app.routing.yml');
$upstream = (string) @file_get_contents($webAppDir . '/src/Controller/UpstreamController.php') . (string) @file_get_contents($webAppDir . '/src/Routing/UpstreamRoutes.php');
$assert(str_contains($routesYml, 'OptionalRoutes::routes') && is_file($webAppDir . '/src/Routing/SiteCatalogsRoutes.php'), 'gs_web_app.routing.yml missing route callbacks');
foreach (['/globalhistory-web/img/', '/globalwarhistory-web/img/', '/bible-pictures/', '/app/globe'] as $p) {
  $assert(str_contains($upstream, "'" . $p . "'"), "gs_web_app missing route: {$p}");
}
// No forced CSS overrides anywhere in the module, and every gzipped data file opens.
$forced = '!' . 'important';
foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($webAppDir, FilesystemIterator::SKIP_DOTS)) as $file) {
  $rel = substr($file->getPathname(), strlen($webAppDir) + 1);
  if (preg_match('~^(css|js|assets|templates)/.*\.(css|js|twig)$~', $rel)) {
    $src = (string) file_get_contents($file->getPathname());
    $assert(!preg_match('/' . $forced . '\b/i', $src) && !preg_match('/setProperty\([^;]*,\s*[\'"]important[\'"]\s*\)/', $src), "{$rel} must not use forced CSS overrides");
  }
  elseif (str_ends_with($rel, '.json') && file_get_contents($file->getPathname(), FALSE, NULL, 0, 2) === "\x1f\x8b") {
    $raw = @gzdecode((string) file_get_contents($file->getPathname()));
    $assert($raw !== FALSE && json_decode($raw) !== NULL, "{$rel} is not valid gzipped JSON");
  }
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

// Genealogy person panels (globalbiblehistory.app): content type, seed and panel assets.
$gpSeed = json_decode((string) @file_get_contents($webAppDir . '/seed/genealogy/people.json'), TRUE);
$assert(is_array($gpSeed) && count($gpSeed['people'] ?? []) === 136, 'genealogy seed must hold all 136 person blocks');
$gpIds = array_column($gpSeed['people'] ?? [], 'id');
$assert(count($gpIds) === count(array_unique($gpIds)), 'genealogy person IDs must be unique');
$assert(count($gpSeed['tree']['matthew'] ?? []) === 41 && count($gpSeed['tree']['luke'] ?? []) === 77, 'genealogy tree map must cover Matthew 41 and Luke 77 entries');
foreach (array_merge($gpSeed['tree']['matthew'] ?? [], $gpSeed['tree']['luke'] ?? [], [$gpSeed['tree']['mary'] ?? '']) as $gpId) {
  $assert(in_array($gpId, $gpIds, TRUE), "genealogy tree maps to unknown person {$gpId}");
}
foreach ($gpSeed['people'] ?? [] as $gpP) {
  $assert(empty($gpP['see']) || in_array($gpP['see'], $gpIds, TRUE), 'genealogy alias points nowhere: ' . $gpP['id']);
  $assert(!preg_match('~https?://|www\\.~i', json_encode($gpP)), 'genealogy person has an outside link: ' . $gpP['id']);
}
$assert(is_file($webAppDir . '/config/install/node.type.gs_wv_person.yml'), 'Genealogy person content type config missing');
foreach (['id', 'see', 'other_names', 'meaning', 'line', 'position', 'father', 'mother', 'spouses', 'children', 'era', 'role', 'summary', 'events', 'references', 'lessons', 'prophecy', 'disputed', 'confidence', 'slots', 'weight'] as $gpF) {
  $assert(is_file($webAppDir . "/config/install/field.field.node.gs_wv_person.field_wvp_{$gpF}.yml"), "genealogy field field_wvp_{$gpF} missing");
}
$assert(str_contains((string) file_get_contents($webAppDir . '/gs_web_app.install'), 'gs_web_app_update_11002'), 'genealogy update hook missing');
$assert(str_contains((string) file_get_contents($webAppDir . '/gs_web_app.routing.yml'), '/app/genealogy-people.json'), 'genealogy people route missing');
$gpLib = (string) file_get_contents($webAppDir . '/gs_web_app.libraries.yml');
$assert(str_contains($gpLib, 'globalbiblehistory/genealogy-people.js') && str_contains($gpLib, 'globalbiblehistory/genealogy-people.css'), 'genealogy panel assets not attached to globalbiblehistory');
$gpJs = (string) file_get_contents($webAppDir . '/assets/globalbiblehistory/genealogy-people.js');
foreach (['Side by side', 'data-gfp-act="full"', 'data-gfp-act="min"', 'data-gfp-act="close"', "ev.key === \"Escape\""] as $gpNeed) {
  $assert(str_contains($gpJs, $gpNeed), "genealogy panel missing {$gpNeed}");
}
$gpCss = (string) file_get_contents($webAppDir . '/assets/globalbiblehistory/genealogy-people.css');
$assert(!str_contains($gpCss, '!important'), 'genealogy-people.css must not use !important');
$assert(str_contains($gpCss, 'resize:both') || str_contains($gpCss, 'resize: both'), 'genealogy panel must be resizable');
$assert(str_contains((string) file_get_contents($webAppDir . '/assets/globalbiblehistory/family-trees.js'), 'GsGenealogyPeople.open'), 'family tree must open person panels');

// Approved Website View home copy lives in HomeLinkHooks, not the brand themes.
$homeLinkHooks = (string) file_get_contents($webAppDir . '/src/Hook/HomeLinkHooks.php');
$assert(str_contains($homeLinkHooks, "'Web Map View'"), 'HomeLinkHooks must set the map card small label to Web Map View');
$assert(str_contains($homeLinkHooks, "'Open the map'"), 'HomeLinkHooks must set the globalstatus home button to Open the map');
$assert(str_contains($homeLinkHooks, "'Briefing, then the map'"), 'HomeLinkHooks must set the globalstatus card title to Briefing, then the map');
$assert(str_contains($homeLinkHooks, "'Live across one map.'"), 'HomeLinkHooks must set the globalstatus hero line to Live across one map.');
$assert(str_contains($homeLinkHooks, "Launch the globe"), 'HomeLinkHooks must rewrite the previous globalstatus button label');
$assert(!str_contains($homeLinkHooks, 'globalstatus stays "Launch the globe"'), 'HomeLinkHooks must not keep Launch the globe');
$assert(str_contains($homeLinkHooks, "quietearth.app") && str_contains($homeLinkHooks, 'Enter the aftermath'), 'HomeLinkHooks must keep QuietEarth Open the map consistent');
$assert(str_contains($homeLinkHooks, 'isHomePage($route, $path)'), 'HomeLinkHooks must apply the new wording only on home pages');
$assert(is_file($webAppDir . '/tests/verify-home-copy.php'), 'home vs non-home copy test missing');
$homeCopyTest = (string) file_get_contents($webAppDir . '/tests/verify-home-copy.php');
$assert(str_contains($homeCopyTest, 'HomeLinkHooks::afterPreprocess'), 'home copy test must call the production afterPreprocess callback');


// View-only Viewer role (#960): config, update hook and access checks.
$vrDir = $webAppDir;
$vrRole = (string) @file_get_contents($vrDir . '/config/install/user.role.viewer.yml');
$assert($vrRole !== '' && preg_match('/^id: viewer$/m', $vrRole) && str_contains($vrRole, 'permissions: {  }'), 'viewer role config must exist with id viewer and no permissions');
$vrCfg = (string) @file_get_contents($vrDir . '/config/install/gs_web_app.viewer.yml');
$assert(str_contains($vrCfg, 'role: viewer') && str_contains($vrCfg, 'gs_support.request'), 'gs_web_app.viewer config must name the viewer role and block gs_support.request');
$assert(str_contains((string) file_get_contents($vrDir . '/config/schema/gs_web_app.schema.yml'), 'gs_web_app.viewer:'), 'gs_web_app.viewer schema missing');
$assert(str_contains((string) file_get_contents($vrDir . '/gs_web_app.install'), 'gs_web_app_update_11004'), 'viewer role update hook 11003 missing');
$assert(!preg_match('/role:add|addRole/', (string) file_get_contents($vrDir . '/gs_web_app.install')), 'update hooks must not assign the viewer role to any account');
$vrServices = (string) file_get_contents($vrDir . '/gs_web_app.services.yml');
$assert(str_contains($vrServices, 'applies_to: _gs_viewer_blocked'), 'viewer route access check not registered');
$assert(str_contains((string) @file_get_contents($vrDir . '/src/Hook/ViewerAccessHooks.php'), "#[Hook('user_access')]"), 'viewer user_access hook missing');

if ($failures) {
  fwrite(STDERR, "PHP contract test FAILED (" . count($failures) . " failures):\n - " . implode("\n - ", $failures) . "\n");
  exit(1);
}

echo "PHP contract test PASSED: all 9 domains, " . count($matches[1]) . " library assets, schema, seed, critical bundles, Drupal token bridge, and globe/picture routes verified.\n";
