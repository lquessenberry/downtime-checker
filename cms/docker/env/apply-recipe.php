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
 * Finishes the parts of Drupal's module install that come before hook_install.
 */
$repairCore = static function (string $m) use ($importMissing): void {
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
        $fieldable ? $updates->installFieldableEntityType($type, $fields->getFieldStorageDefinitions($id)) : $updates->installEntityType($id);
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
  $registry = \Drupal::service('update.update_hook_registry');
  if ($registry->getInstalledVersion($m) === UpdateHookRegistry::SCHEMA_UNINSTALLED) {
    $version = max([\Drupal::CORE_MINIMUM_SCHEMA_VERSION, ...$registry->getAvailableUpdates($m)]);
    if (function_exists("{$m}_update_last_removed")) {
      $version = max($version, (int) "{$m}_update_last_removed"());
    }
    $registry->setInstalledVersion($m, $version);
  }
  \Drupal::service('stream_wrapper_manager')->register();
  $importMissing($m);
  \Drupal::service('entity_field.manager')->clearCachedFieldDefinitions();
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
 * Completes one interrupted module install.
 */
$repair = static function (string $m) use ($repairCore, $syncAppData, $syncWebApp, $source, $log): void {
  $log("repairing interrupted $m install");
  $repairCore($m);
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
  $installer = \Drupal::service('config.installer');
  $installer->installOptionalConfig($source($m, 'optional'));
  $installer->installOptionalConfig(NULL, ['module' => $m]);
  if ($m === 'gs_core') {
    gs_core_apply_editor_config();
  }
  if (function_exists('gs_tours_grant_access')) {
    gs_tours_grant_access();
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
foreach ($todo as $m) {
  if ($enabled($m)) {
    $repair($m);
    $repaired[] = $m;
  }
  $todo = array_values(array_diff($todo, [$m]));
  $state()->set(GS_RECIPE_JOURNAL, ['installing' => $todo]);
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
