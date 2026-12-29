<?php

/**
 * @file
 * Drush script: applies recipes/gs_web_app to the current site.
 *
 * Idempotent and resumable. Before a module is installed, it and its missing
 * dependencies are written to a journal in this site's state. Drupal marks a
 * module enabled before its tables, config and install hook exist, so a
 * journal entry for an enabled module means that install was cut short. The
 * next run finishes it with the repeatable sync routines. Installs cut short
 * before the journal existed are recognised from what is missing.
 *
 * Content imports go only through the modules' own routines, so ImportScope
 * still keeps Bible content in globalbiblehistory.app on a multisite.
 *
 * GS_RECIPE_FORCE_SYNC=1 reruns the gs_app_data and gs_web_app syncs anyway.
 * GS_RECIPE_REPAIR_ONLY=1 only repairs journaled installs and stops there.
 * docker/start.sh uses that before drush updatedb.
 */

declare(strict_types=1);

use Drupal\Core\Config\FileStorage;
use Drupal\Core\Entity\FieldableEntityInterface;
use Drupal\Core\Recipe\Recipe;
use Drupal\Core\Recipe\RecipeRunner;
use Drupal\Core\Update\UpdateHookRegistry;
use Drupal\gs_web_app\GenealogyPeople;
use Drupal\gs_web_app\ImportScope;
use Drupal\gs_web_app\ScriptureConnections;
use Drupal\gs_web_app\WebsiteViewCatalog;
use Drupal\gs_web_app\WebsiteViewSeeder;

require_once __DIR__ . '/recipe-lib.php';

$site = (string) \Drupal::getContainer()->getParameter('site.path');
$log = static function (string $m) use ($site): void {
  echo "gs-env: $site $m\n";
};
$enabled = static fn (string $m): bool => \Drupal::moduleHandler()->moduleExists($m);
$state = static fn () => \Drupal::state();
$source = static fn (string $m, string $sub = 'install'): FileStorage => new FileStorage(DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath($m) . "/config/$sub");
$missingConfig = static function (string $m) use ($source): array {
  $names = $source($m)->listAll();
  return $names ? array_values(array_diff($names, \Drupal::service('config.storage')->listAll())) : [];
};

/**
 * Creates config a module ships that the site lacks. Never overwrites.
 */
$importMissing = static function (string $m) use ($source, $missingConfig): int {
  $todo = $missingConfig($m);
  $count = count($todo);
  $src = $source($m);
  while ($todo) {
    $failed = [];
    $error = NULL;
    foreach ($todo as $name) {
      try {
        $data = $src->read($name);
        $type = \Drupal::service('config.manager')->getEntityTypeIdByName($name);
        if ($type) {
          \Drupal::entityTypeManager()->getStorage($type)->createFromStorageRecord($data)->save();
        }
        else {
          \Drupal::configFactory()->getEditable($name)->setData($data)->save();
        }
      }
      catch (\Throwable $e) {
        // A dependency may come later in the list.
        $failed[] = $name;
        $error = $e;
      }
    }
    if (count($failed) === count($todo)) {
      throw new \RuntimeException("cannot create $m config {$failed[0]}: " . $error->getMessage(), 0, $error);
    }
    $todo = $failed;
  }
  return $count;
};

/**
 * Drops definitions cached before an interrupted install finished.
 */
$clearCaches = static function (): void {
  \Drupal::entityTypeManager()->clearCachedDefinitions();
  \Drupal::service('entity_field.manager')->clearCachedFieldDefinitions();
  \Drupal::service('plugin.cache_clearer')->clearCachedDefinitions();
  \Drupal::service('config.typed')->clearCachedDefinitions();
  \Drupal::service('theme.registry')->reset();
  \Drupal::service('library.discovery')->clear();
};

/**
 * Creates the tables and entity schema of an interrupted install.
 */
$repairSchema = static function (string $m): void {
  $mh = \Drupal::moduleHandler();
  $mh->loadInclude($m, 'install');
  $schema = \Drupal::database()->schema();
  foreach ((function_exists("{$m}_schema") ? "{$m}_schema"() : []) as $table => $spec) {
    if (!$schema->tableExists($table)) {
      $schema->createTable($table, $spec);
    }
  }
  $updates = \Drupal::entityDefinitionUpdateManager();
  $installed = \Drupal::service('entity.last_installed_schema.repository');
  $fields = \Drupal::service('entity_field.manager');
  foreach (\Drupal::entityTypeManager()->getDefinitions() as $id => $type) {
    $fieldable = $type->entityClassImplements(FieldableEntityInterface::class);
    if ($type->getProvider() === $m) {
      if (!$installed->getLastInstalledDefinition($id)) {
        $fieldable ? $updates->installFieldableEntityType($type, $fields->getFieldStorageDefinitions($id)) : $updates->installEntityType($type);
      }
    }
    elseif ($fieldable && $installed->getLastInstalledDefinition($id)) {
      $have = $installed->getLastInstalledFieldStorageDefinitions($id);
      foreach ($fields->getBaseFieldDefinitions($id) as $name => $def) {
        if ($def->getProvider() === $m && !isset($have[$name])) {
          $updates->installFieldStorageDefinition($name, $id, $m, $def);
        }
      }
    }
  }
};

/**
 * Creates missing simple config and records the schema version.
 */
$repairSimple = static function (string $m) use ($source, $missingConfig): void {
  foreach ($missingConfig($m) as $name) {
    if (\Drupal::service('config.manager')->getEntityTypeIdByName($name)) {
      continue;
    }
    $data = $source($m)->read($name);
    if ($name === 'jsonapi_extras.settings') {
      // Its save subscriber rebuilds the container mid-save, which fails in
      // this context. Write it directly and rebuild afterwards.
      \Drupal::service('config.storage')->write($name, $data);
      \Drupal::service('kernel')->rebuildContainer();
    }
    \Drupal::configFactory()->getEditable($name)->setData($data)->save();
  }
  $registry = \Drupal::service('update.update_hook_registry');
  if ($registry->getInstalledVersion($m) === UpdateHookRegistry::SCHEMA_UNINSTALLED) {
    // The registry caches the updates of every module on its first lookup,
    // so each .install file must be loaded before that.
    $mh = \Drupal::moduleHandler();
    foreach (array_keys($mh->getModuleList()) as $other) {
      $mh->loadInclude($other, 'install');
    }
    $version = max([\Drupal::CORE_MINIMUM_SCHEMA_VERSION, ...$registry->getAvailableUpdates($m)]);
    if (function_exists("{$m}_update_last_removed")) {
      $version = max($version, (int) "{$m}_update_last_removed"());
    }
    $registry->setInstalledVersion($m, $version);
  }
};

$syncWebApp = static function () use ($log): void {
  \Drupal::moduleHandler()->loadInclude('gs_web_app', 'install');
  $log(gs_web_app_sync() . ' ' . ScriptureConnections::install());
};
$syncAppData = static function () use ($log): void {
  \Drupal::moduleHandler()->loadInclude('gs_app_data', 'install');
  $log('gs_app_data_sync: ' . count(gs_app_data_sync()) . ' changes');
};

/**
 * Reruns the install hook of one interrupted module.
 */
$repair = static function (string $m) use ($syncAppData, $syncWebApp, $log): void {
  \Drupal::moduleHandler()->loadInclude($m, 'install');
  switch ($m) {
    case 'gs_app_data':
      $syncAppData();
      break;

    case 'gs_web_app':
      $syncWebApp();
      break;

    default:
      // Only hooks known to be safe to repeat.
      if (in_array($m, ['gs_core', 'media', 'image', 'views'], TRUE) && function_exists("{$m}_install")) {
        "{$m}_install"(FALSE);
      }
      elseif (function_exists("{$m}_install")) {
        $log("{$m}_install was not rerun; check it by hand");
      }
  }
};

/**
 * Signs of an install cut short without a journal entry.
 */
$detect = static function (string $m) use ($missingConfig, $state): string {
  if (\Drupal::service('update.update_hook_registry')->getInstalledVersion($m) === UpdateHookRegistry::SCHEMA_UNINSTALLED) {
    return 'no schema version';
  }
  $cf = \Drupal::configFactory();
  if ($m === 'gs_core' && \Drupal::moduleHandler()->moduleExists('jsonapi_extras') && $cf->get('jsonapi_extras.settings')->get('default_disabled') !== TRUE) {
    return 'jsonapi_extras is not locked down';
  }
  if ($m === 'gs_app_data') {
    if ($missingConfig($m)) {
      return 'config missing';
    }
    // gs_idea is the last bundle gs_app_data_sync() seeds.
    $seed = DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath($m) . '/seed/ideas.json';
    if (!empty(json_decode((string) @file_get_contents($seed), TRUE)['items'])
      && !\Drupal::entityTypeManager()->getStorage('node')->getQuery()->accessCheck(FALSE)->condition('type', 'gs_idea')->range(0, 1)->execute()) {
      return 'seed rows missing';
    }
  }
  if ($m === 'gs_web_app') {
    if ($missingConfig($m)) {
      return 'config missing';
    }
    $weights = $cf->get('core.extension')->get('module');
    if ((int) $weights['gs_web_app'] < max(10, (int) ($weights['gs_app_data'] ?? 0) + 1)) {
      return 'sync did not finish';
    }
    if (WebsiteViewSeeder::wanted() && !$state()->get(WebsiteViewCatalog::STATE_SEEDED)) {
      return 'catalog import unfinished';
    }
    if (ImportScope::wanted(ImportScope::BIBLE_HISTORY)) {
      if (!$state()->get(ScriptureConnections::STATE)) {
        return 'scripture import unfinished';
      }
      $file = GenealogyPeople::seedFile(DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath($m));
      $people = json_decode((string) @file_get_contents($file), TRUE)['people'] ?? [];
      $have = \Drupal::keyValue('gs_web_app.genealogy_seeded')->getAll();
      foreach ($people as $p) {
        if (!isset($have[(string) $p['id']])) {
          return 'genealogy import unfinished';
        }
      }
    }
  }
  return '';
};

$recipe = Recipe::createFromDirectory(dirname(DRUPAL_ROOT) . '/recipes/gs_web_app');
// Install one at a time, in list order, with each module's own config and
// install hooks (Recipe::install->modules keeps recipe.yml order after deps).
$order = GS_RECIPE_MODULES;
$declared = $recipe->install->modules;
$modules = array_merge(array_intersect($order, $declared), array_diff($declared, $order));
$added = [];
$repaired = [];

$journal = $state()->get(GS_RECIPE_JOURNAL);
$repairOnly = gs_env_flag('GS_RECIPE_REPAIR_ONLY');
$first = $state()->get(GS_RECIPE_DONE) === NULL;
$todo = is_array($journal) ? array_values($journal['installing'] ?? []) : [];
if ($first && $journal === NULL) {
  foreach (['gs_core', 'gs_app_data', 'gs_web_app'] as $m) {
    if ($enabled($m) && ($why = $detect($m)) !== '') {
      $log("$m looks incomplete: $why");
      $todo[] = $m;
    }
  }
  if ($todo) {
    $state()->set(GS_RECIPE_JOURNAL, ['installing' => $todo]);
  }
}
// Same phases as Drupal's installer: schema and config for the whole group,
// then install hooks, then optional config. The journal keeps the group until
// every phase is finished.
$repaired = array_values(array_filter($todo, $enabled));
if ($repaired) {
  $clearCaches();
  foreach ($repaired as $m) {
    $log("repairing interrupted $m install");
    $repairSchema($m);
  }
  $clearCaches();
  foreach ($repaired as $m) {
    $repairSimple($m);
  }
  \Drupal::service('stream_wrapper_manager')->register();
  \Drupal::service('theme_handler')->refreshInfo();
  $clearCaches();
  \Drupal::service('router.builder')->rebuild();
  foreach ($repaired as $m) {
    $importMissing($m);
    \Drupal::service('entity_field.manager')->clearCachedFieldDefinitions();
    $repair($m);
  }
  foreach ($repaired as $m) {
    \Drupal::service('config.installer')->installOptionalConfig($source($m, 'optional'));
  }
  foreach ($repaired as $m) {
    \Drupal::service('config.installer')->installOptionalConfig(NULL, ['module' => $m]);
  }
  if (in_array('gs_core', $repaired, TRUE)) {
    gs_core_apply_editor_config();
  }
  if (function_exists('gs_tours_grant_access')) {
    gs_tours_grant_access();
  }
}
if ($todo) {
  $state()->set(GS_RECIPE_JOURNAL, ['installing' => []]);
}
if ($repairOnly) {
  if ($repaired) {
    drupal_flush_all_caches();
    $log('repaired ' . implode(', ', $repaired) . ' before database updates');
  }
  return;
}

foreach ($modules as $module) {
  if ($enabled($module)) {
    continue;
  }
  $list = \Drupal::service('extension.list.module')->getList();
  $group = array_filter([$module, ...array_keys($list[$module]->requires ?? [])], static fn ($m) => !$enabled($m));
  usort($group, static fn ($a, $b) => $list[$b]->sort <=> $list[$a]->sort);
  $state()->set(GS_RECIPE_JOURNAL, ['installing' => $group]);
  \Drupal::service('module_installer')->install([$module]);
  $state()->set(GS_RECIPE_JOURNAL, ['installing' => []]);
  $added[] = $module;
}

if (gs_env_flag('GS_RECIPE_FORCE_SYNC')) {
  if (!in_array('gs_app_data', [...$added, ...$repaired], TRUE)) {
    $syncAppData();
  }
  if (!in_array('gs_web_app', [...$added, ...$repaired], TRUE)) {
    $syncWebApp();
  }
}

RecipeRunner::processRecipe($recipe);
foreach (['taxonomy', 'media', 'gs_core', 'gs_app_data', 'gs_web_app'] as $module) {
  if (!$enabled($module)) {
    throw new \RuntimeException("$module is not enabled on $site");
  }
}
if (($why = $detect('gs_web_app')) !== '') {
  // Let the next try repair it instead of failing the same way.
  $state()->set(GS_RECIPE_JOURNAL, ['installing' => ['gs_web_app']]);
  throw new \RuntimeException("gs_web_app is incomplete on $site: $why");
}
if ($added || $repaired || $journal !== NULL) {
  // Drop 404s and stale definitions cached while the install ran.
  drupal_flush_all_caches();
}
$state()->set(GS_RECIPE_DONE, GS_RECIPE_VERSION);
$state()->delete(GS_RECIPE_JOURNAL);
$notes = array_filter([$added ? 'enabled ' . implode(', ', $added) : '', $repaired ? 'repaired ' . implode(', ', $repaired) : '']);
$log('Website View ready (' . ($notes ? implode('; ', $notes) : 'already enabled') . ')');
