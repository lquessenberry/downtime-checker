<?php

/**
 * @file
 * Drush script: applies recipes/gs_web_app to the current site.
 *
 * Idempotent. Modules already enabled are left alone.
 */

declare(strict_types=1);

use Drupal\Core\Recipe\Recipe;
use Drupal\Core\Recipe\RecipeRunner;

$recipe = Recipe::createFromDirectory(dirname(DRUPAL_ROOT) . '/recipes/gs_web_app');
// Install one at a time, in list order, with each module's own config and
// install hooks (Recipe::install->modules keeps recipe.yml order after deps).
$order = ['taxonomy', 'media', 'gs_core', 'gs_brand_theme', 'gs_app_data', 'gs_web_app'];
$declared = $recipe->install->modules;
$modules = array_merge(array_intersect($order, $declared), array_diff($declared, $order));
$site = (string) \Drupal::getContainer()->getParameter('site.path');
$added = [];
foreach ($modules as $module) {
  if (!\Drupal::moduleHandler()->moduleExists($module)) {
    \Drupal::service('module_installer')->install([$module]);
    $added[] = $module;
  }
}
RecipeRunner::processRecipe($recipe);
foreach (['taxonomy', 'media', 'gs_core', 'gs_app_data', 'gs_web_app'] as $module) {
  if (!\Drupal::moduleHandler()->moduleExists($module)) {
    throw new \RuntimeException("$module is not enabled on $site");
  }
}
echo "gs-env: {$site} Website View ready" . ($added ? ' (enabled ' . implode(', ', $added) . ')' : ' (already enabled)') . "\n";
