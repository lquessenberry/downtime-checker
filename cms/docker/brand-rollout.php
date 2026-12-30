<?php

/**
 * @file
 * Controlled brand-site rollout. Run only when GS_BRAND_BOOTSTRAP=1:
 *   drush --uri=https://noglobe.app php:script /app/docker/brand-rollout.php
 *
 * Enables the modules needed for consented signup, pricing, donations,
 * sitemap.xml, robots.txt and llms.txt. Creates missing dependency config.
 * Seeds plans and landings only when those nodes are absent. Never overwrites
 * existing content or admin settings. Does not enable gs_search. Commerce
 * stays behind GS_COMMERCE_ENABLED.
 */

declare(strict_types=1);

$log = static function (string $message): void {
  echo $message . "\n";
};

$fail = FALSE;

// A previous rollout created user.role.gs_support_agent before gs_support was
// installed. Drupal then refused to install gs_support because that config
// already existed. Remove only that orphan role, and only while gs_support is
// still off and none of its content types were installed. Displays, views,
// migrations, and the role stay when support config or content is already there.
if (!\Drupal::moduleHandler()->moduleExists('gs_support')) {
  $types = \Drupal::entityTypeManager()->getStorage('node_type');
  $supportInstalled = (bool) ($types->load('gs_wiki_page') || $types->load('gs_kb_article') || $types->load('gs_ticket'));
  if (!$supportInstalled) {
    $role = \Drupal::configFactory()->getEditable('user.role.gs_support_agent');
    if (!$role->isNew()) {
      $role->delete();
      $log('Removed the orphan gs_support_agent role so gs_support can install.');
    }
  }
}

$modules = [
  'tour',
  'gs_support',
  'gs_crm',
  'gs_billing',
  'gs_auth',
  'gs_marketing',
  'gs_persona',
  'gs_demo',
  'gs_funnel',
  'gs_tools',
  'gs_digest',
  'gs_explore',
  'gs_ma',
];

$installer = \Drupal::service('module_installer');
$clearOrphanConfig = static function (string $module) use ($log): void {
  if (\Drupal::moduleHandler()->moduleExists($module)) {
    return;
  }
  // gs_support config can remain while the module is off. Deleting displays,
  // views, migrations, or the support role loses admin screens and is not
  // recreated when the module is enabled in place.
  if ($module === 'gs_support') {
    return;
  }
  $base = \Drupal::service('extension.list.module')->getPath($module);
  $removed = 0;
  foreach (['/config/install', '/config/optional'] as $suffix) {
    foreach (glob($base . $suffix . '/*.yml') ?: [] as $file) {
      $name = basename($file, '.yml');
      // Field storage, field config, content types, and vocabularies can still
      // describe stored content. Leave them in place. If Drupal then refuses
      // the install because that config already exists, the rollout fails
      // without deleting the data those objects describe.
      if (str_starts_with($name, 'field.storage.') || str_starts_with($name, 'field.field.') || str_starts_with($name, 'node.type.') || str_starts_with($name, 'taxonomy.vocabulary.')) {
        continue;
      }
      $config = \Drupal::configFactory()->getEditable($name);
      if (!$config->isNew()) {
        $config->delete();
        $removed++;
      }
    }
  }
  if ($removed) {
    $log("Removed {$removed} leftover {$module} config objects so the module can install.");
  }
};

$billingInstall = \Drupal::service('extension.list.module')->getPath('gs_billing') . '/gs_billing.install';
if (is_file($billingInstall)) {
  require_once $billingInstall;
}

foreach ($modules as $module) {
  if (\Drupal::moduleHandler()->moduleExists('gs_billing')) {
    \Drupal::moduleHandler()->loadInclude('gs_billing', 'install');
    if (function_exists('gs_billing_ensure_subscription_fields')) {
      try {
        $log(gs_billing_ensure_subscription_fields());
      }
      catch (\Throwable $e) {
        $fail = TRUE;
        $log('Failed to repair billing dependencies: ' . $e->getMessage());
      }
    }
  }
  if (\Drupal::moduleHandler()->moduleExists($module)) {
    continue;
  }
  try {
    $clearOrphanConfig($module);
    $installer->install([$module], TRUE);
    $log("Enabled {$module}.");
  }
  catch (\Throwable $e) {
    // gs_support can be off while its field config and wiki content remain.
    // Enable it in place. Do not delete those fields or content types.
    if ($module === 'gs_support' && \Drupal::entityTypeManager()->getStorage('node_type')->load('gs_wiki_page')) {
      $depsReady = TRUE;
      foreach (['gs_core', 'gs_wiring', 'gs_privacy'] as $dep) {
        if (!\Drupal::moduleHandler()->moduleExists($dep)) {
          $depsReady = FALSE;
        }
      }
      if ($depsReady) {
        $extension = \Drupal::configFactory()->getEditable('core.extension');
        $enabled = $extension->get('module') ?: [];
        $enabled['gs_support'] = 0;
        $extension->set('module', module_config_sort($enabled))->save();
        drupal_flush_all_caches();
        if (\Drupal::moduleHandler()->moduleExists('gs_support')) {
          $log('Enabled gs_support and kept its existing field config and content.');
          continue;
        }
      }
    }
    $fail = TRUE;
    $log("Failed to enable {$module}: " . $e->getMessage());
  }
}

// A earlier rollout may have deleted support config and then enabled the
// module in place. Put back any missing gs_support object. Leave existing
// config and content unchanged.
if (\Drupal::moduleHandler()->moduleExists('gs_support')) {
  $supportRoot = \Drupal::service('extension.list.module')->getPath('gs_support');
  $restored = 0;
  foreach (['/config/install', '/config/optional'] as $suffix) {
    foreach (glob($supportRoot . $suffix . '/*.yml') ?: [] as $file) {
      $name = basename($file, '.yml');
      $config = \Drupal::configFactory()->getEditable($name);
      if (!$config->isNew()) {
        continue;
      }
      $data = \Drupal\Component\Serialization\Yaml::decode((string) file_get_contents($file));
      if (!is_array($data)) {
        continue;
      }
      unset($data['uuid'], $data['_core']);
      $config->setData($data)->save(TRUE);
      $restored++;
    }
  }
  if ($restored) {
    $log("Restored {$restored} missing gs_support config objects.");
  }
}

if (\Drupal::moduleHandler()->moduleExists('gs_billing')) {
  \Drupal::moduleHandler()->loadInclude('gs_billing', 'install');
  if (function_exists('gs_billing_repair_dependencies')) {
    try {
      $repaired = gs_billing_repair_dependencies();
      $log($repaired ? 'Repaired missing dependencies: ' . implode(', ', $repaired) . '.' : 'CRM, billing, and persona dependencies already present.');
    }
    catch (\Throwable $e) {
      $fail = TRUE;
      $log('Failed to repair dependencies: ' . $e->getMessage());
    }
  }
  if (function_exists('gs_billing_ensure_subscription_fields')) {
    try {
      $log(gs_billing_ensure_subscription_fields());
    }
    catch (\Throwable $e) {
      $fail = TRUE;
      $log('Failed to repair billing fields: ' . $e->getMessage());
    }
  }
  if (function_exists('gs_billing_seed_plans_if_empty')) {
    $log(gs_billing_seed_plans_if_empty());
  }
}

if (\Drupal::moduleHandler()->moduleExists('gs_marketing')) {
  \Drupal::moduleHandler()->loadInclude('gs_marketing', 'install');
  if (function_exists('gs_marketing_seed_missing_landings')) {
    $log(gs_marketing_seed_missing_landings());
  }
}

// Import wiki pages only when this brand database has none. Existing pages,
// including PyrateRadio, stay unchanged.
if (\Drupal::moduleHandler()->moduleExists('gs_support') && \Drupal::moduleHandler()->moduleExists('migrate')) {
  $wikiCount = (int) \Drupal::entityTypeManager()->getStorage('node')->getQuery()
    ->accessCheck(FALSE)
    ->condition('type', 'gs_wiki_page')
    ->range(0, 1)
    ->execute() ? 1 : 0;
  if ($wikiCount === 0) {
    try {
      // gs_support_wiki requires gs_wiring_topics to have imported its terms.
      // Creating the wiki migration alone reports that dependency as missing.
      if (\Drupal::moduleHandler()->moduleExists('gs_wiring')) {
        $topics = \Drupal::service('plugin.manager.migration')->createInstance('gs_wiring_topics');
        if ($topics && !$topics->allRowsProcessed()) {
          $topicImport = new \Drupal\migrate_tools\MigrateExecutable($topics, new \Drupal\migrate\MigrateMessage());
          $topicImport->import();
          $log('Imported wiki topic terms.');
        }
      }
      $migration = \Drupal::service('plugin.manager.migration')->createInstance('gs_support_wiki');
      if ($migration) {
        $executable = new \Drupal\migrate_tools\MigrateExecutable($migration, new \Drupal\migrate\MigrateMessage());
        $executable->import();
        $after = (int) \Drupal::entityTypeManager()->getStorage('node')->getQuery()
          ->accessCheck(FALSE)
          ->condition('type', 'gs_wiki_page')
          ->count()
          ->execute();
        $log($after > 0 ? 'Imported missing wiki pages.' : 'Wiki import created no pages.');
      }
    }
    catch (\Throwable $e) {
      $log('Wiki import skipped: ' . $e->getMessage());
    }
  }
}

if (\Drupal::moduleHandler()->moduleExists('gs_auth')) {
  $cfg = \Drupal::configFactory()->getEditable('gs_auth.soft_gate');
  if ($cfg->isNew()) {
    $cfg->setData(\Drupal\gs_auth\SoftGateEvaluator::DEFAULTS)->save();
    $log('Created default gs_auth.soft_gate configuration.');
    $cfg = \Drupal::configFactory()->getEditable('gs_auth.soft_gate');
  }
  if (trim((string) $cfg->get('donate_url')) === '') {
    $cfg->set('donate_url', '/donate')->save();
    $log('Set empty Donate link to /donate.');
  }
  else {
    $log('Donate link already set; left unchanged.');
  }
}

$commerce = strtolower(trim((string) (getenv('GS_COMMERCE_ENABLED') ?: '0')));
if (in_array($commerce, ['1', 'true', 'yes', 'on'], TRUE)) {
  try {
    if (!\Drupal::moduleHandler()->moduleExists('gs_commerce')) {
      $installer->install(['gs_commerce'], TRUE);
      $log('Enabled gs_commerce because GS_COMMERCE_ENABLED is on.');
    }
  }
  catch (\Throwable $e) {
    $fail = TRUE;
    $log('Failed to enable gs_commerce: ' . $e->getMessage());
  }
}
else {
  $log('Commerce stays off.');
}

if ($fail) {
  throw new \RuntimeException('Brand rollout finished with module enable failures.');
}

$log('Brand rollout complete.');
