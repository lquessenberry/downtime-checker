<?php

/**
 * @file
 * Per-tier overrides, included at the end of every site's settings.php.
 * boot.php adds that include to the in-container copies only.
 */

require_once __DIR__ . '/hosts.php';

$gs_env_tier = gs_env_tier();
$gs_env_domain = (string) ($settings['gs_app_domain'] ?? 'globalstatus.app');
$gs_env_prefix = gs_env_prefix();
$settings['gs_env'] = $gs_env_tier;
if (isset($app_root) && is_file($app_root . '/sites/sites.php') && is_file($app_root . '/sites/globalbiblehistory.app/settings.php')) {
  $settings['gs_multisite'] = TRUE;
}

if ($gs_env_prefix !== '') {
  $gs_env_single = empty($settings['gs_multisite']);
  foreach (array_keys(gs_env_domains()) as $gs_env_d) {
    if ($gs_env_single || $gs_env_d === $gs_env_domain) {
      $settings['trusted_host_patterns'][] = '^' . preg_quote("$gs_env_prefix.$gs_env_d", '/') . '$';
    }
  }
  if ($gs_env_single && PHP_SAPI !== 'cli') {
    $gs_env_pick = gs_env_domain_from_host((string) ($_SERVER['HTTP_HOST'] ?? ''));
    if ($gs_env_pick !== NULL) {
      $settings['gs_app_domain'] = $gs_env_pick;
    }
  }
  // Second lock behind the Caddy gate, in case a request reaches Drupal another way.
  if (gs_env_login_gate()) {
    $settings['container_yamls'][] = __DIR__ . '/login/services.env.yml';
  }
}
// Drush bootstraps without $class_loader. Register whenever the Symfony and
// Drupal classes it extends exist; the container cache is shared with the web.
spl_autoload_register(static function (string $class): void {
  if ($class === 'Drupal\\gs_env_login\\LoginGate') {
    require_once __DIR__ . '/login/LoginGate.php';
  }
});

if ($gs_env_tier === 'prod' && gs_env_flag('GS_PROD_ENV_OVERRIDES')) {
  $settings['trusted_host_patterns'][] = '^globalstatus-cms-prod\\.fly\\.dev$';
  $config['gs_preview.settings']['app_url'] = 'https://' . $gs_env_domain . '/globe/';
  $config['gs_core.settings']['cors']['allowed_origins'] = ['https://' . $gs_env_domain, 'https://www.' . $gs_env_domain];
}

// Stripe secrets for the native Commerce gateway come from the environment
// at runtime only. Overrides are never written to config storage.
$gs_env_sk = (string) getenv('STRIPE_SECRET_KEY');
$gs_env_pk = (string) getenv('STRIPE_PUBLISHABLE_KEY');
$gs_env_wh = (string) getenv('STRIPE_WEBHOOK_SECRET');
$gs_env_live = FALSE;
foreach ([$gs_env_sk, $gs_env_pk, $gs_env_wh] as $gs_env_v) {
  $gs_env_live = $gs_env_live || (bool) preg_match('/^(sk|pk|rk)_live_/', trim($gs_env_v));
}
if (!$gs_env_live && str_starts_with($gs_env_sk, 'sk_test_') && strlen($gs_env_sk) >= 20) {
  $gs_env_gw = 'commerce_payment.commerce_payment_gateway.gs_stripe_test';
  $config[$gs_env_gw]['configuration']['mode'] = 'test';
  $config[$gs_env_gw]['configuration']['secret_key'] = $gs_env_sk;
  if ($gs_env_wh !== '') {
    $config[$gs_env_gw]['configuration']['webhook_signing_secret'] = $gs_env_wh;
  }
  $settings['gs_commerce_gateway_override'] = TRUE;
}
unset($gs_env_sk, $gs_env_pk, $gs_env_wh, $gs_env_live, $gs_env_v, $gs_env_gw);

unset($gs_env_tier, $gs_env_domain, $gs_env_prefix, $gs_env_single, $gs_env_d, $gs_env_pick);
