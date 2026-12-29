<?php

/**
 * @file
 * Dev environment settings. Copied to web/sites/default/settings.local.php only
 * in the dev image (see dev/Dockerfile.append); stage and prod images never load it.
 *
 * Uses the existing gs_app_domain hook in gs_brand_theme, so Lee's brand
 * negotiation and themes stay unchanged.
 */

$gs_dev_domains = require dirname($app_root) . '/dev/domains.php';
$gs_dev_host = strtolower((string) preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? '')));

// One database serves all nine brands, like the control plane on staging.
$settings['gs_apps_control_plane'] = TRUE;

if (PHP_SAPI !== 'cli') {
  if (str_starts_with($gs_dev_host, 'dev.') && isset($gs_dev_domains[substr($gs_dev_host, 4)])) {
    $settings['gs_app_domain'] = substr($gs_dev_host, 4);
  }
  elseif ($gs_dev_host === strtolower((string) getenv('GS_DEV_FLY_HOST'))) {
    // Before DNS exists, /_dev/ on the fly.dev host picks a brand by cookie.
    $gs_dev_pick = (string) ($_COOKIE['gsdev_site'] ?? '');
    $settings['gs_app_domain'] = isset($gs_dev_domains[$gs_dev_pick]) ? $gs_dev_pick : 'globalstatus.app';
    // Nine brands share one host here, so nothing keyed on host may be cached.
    foreach (['page', 'dynamic_page_cache', 'render'] as $gs_dev_bin) {
      $settings['cache']['bins'][$gs_dev_bin] = 'cache.backend.memory';
    }
    $config['system.performance']['cache']['page']['max_age'] = 0;
  }
}

// Lee's App preview pane frames gs_preview's app_url (the staging globe app),
// which refuses to be framed by dev hosts. Point it at this dev host's own
// preview route instead (dev/preview/app-preview.php). Dev only; the stored
// gs_preview settings are not changed.
if (PHP_SAPI !== 'cli' && $gs_dev_host !== '' && preg_match('/^[a-z0-9.-]+$/', $gs_dev_host)) {
  $config['gs_preview.settings']['app_url'] = 'https://' . $gs_dev_host . '/_dev/app-preview/';
}

// Each brand opens on its gs_brand_theme home page.
$config['system.site']['page']['front'] = '/start';
// The sandbox never sends Drupal core mail.
$config['system.mail']['interface']['default'] = 'test_mail_collector';
$config['system.mail']['mailer_dsn'] = ['scheme' => 'null', 'host' => 'null', 'user' => NULL, 'password' => NULL, 'port' => NULL, 'options' => []];

// Dev access uses Drupal accounts only (no separate password). Anonymous
// visitors are sent to Drupal's login page by a dev-only request subscriber.
if (isset($class_loader) && (getenv('DRUPAL_ENV') ?: '') === 'dev') {
  $class_loader->addPsr4('Drupal\\gs_dev_login\\', dirname($app_root) . '/dev/login');
  $settings['container_yamls'][] = dirname($app_root) . '/dev/login/services.dev.yml';
}

unset($gs_dev_domains, $gs_dev_host, $gs_dev_pick, $gs_dev_bin);
