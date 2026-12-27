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

// The support-agent role used to depend on the optional tour module. Brand
// databases that never enabled tour then failed every later module install.
$role_storage = \Drupal::entityTypeManager()->getStorage('user_role');
if (!$role_storage->load('gs_support_agent')) {
  $role_storage->create([
    'id' => 'gs_support_agent',
    'label' => 'Support agent',
    'permissions' => [
      'access content overview',
      'view the administration theme',
      'view gs staff pages',
      'view gs private support',
      'edit gs private support',
      'create gs_ticket content',
      'edit any gs_ticket content',
      'create gs_kb_article content',
      'edit any gs_kb_article content',
      'create gs_wiki_page content',
      'edit any gs_wiki_page content',
    ],
  ])->save();
  $log('Created missing user.role.gs_support_agent without requiring tour.');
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
foreach ($modules as $module) {
  if (\Drupal::moduleHandler()->moduleExists($module)) {
    continue;
  }
  try {
    $installer->install([$module], TRUE);
    $log("Enabled {$module}.");
  }
  catch (\Throwable $e) {
    $fail = TRUE;
    $log("Failed to enable {$module}: " . $e->getMessage());
  }
}

if (\Drupal::moduleHandler()->moduleExists('gs_billing')) {
  \Drupal::moduleHandler()->loadInclude('gs_billing', 'install');
  if (function_exists('gs_billing_ensure_subscription_fields')) {
    $log(gs_billing_ensure_subscription_fields());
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
