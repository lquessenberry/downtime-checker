<?php

/**
 * @file
 * Idempotently installs and enables Global Status brand themes on a site.
 *
 * Usage:
 *   drush scr scripts/enable-brand-themes.php                     # sites/default (control plane: installs ALL 9 subthemes for staging preview)
 *   drush --uri=https://noglobe.app scr scripts/enable-brand-themes.php  # per-domain site: installs base + own subtheme
 */

declare(strict_types=1);

use Drupal\Core\Site\Settings;

$domain_themes = [
  'globalstatus.app' => 'gs_brand_globalstatus',
  'noglobe.app' => 'gs_brand_noglobe',
  'quietearth.app' => 'gs_brand_quietearth',
  'sdr-mesh.app' => 'gs_brand_sdr_mesh',
  'globalsims.app' => 'gs_brand_globalsims',
  'globalhistory.app' => 'gs_brand_globalhistory',
  'globalbiblehistory.app' => 'gs_brand_globalbiblehistory',
  'globalwarhistory.app' => 'gs_brand_globalwarhistory',
  'globalbigfootsightings.app' => 'gs_brand_globalbigfootsightings',
];

$is_control = (bool) Settings::get('gs_apps_control_plane', TRUE);
$site_domain = strtolower((string) Settings::get('gs_app_domain', 'globalstatus.app'));
$default_theme = $domain_themes[$site_domain] ?? 'gs_brand_globalstatus';

$to_install = ['gs_brand_base'];
if ($is_control) {
  $to_install = array_merge($to_install, array_values($domain_themes));
}
else {
  $to_install[] = $default_theme;
}
$to_install = array_values(array_unique($to_install));

/** @var \Drupal\Core\Extension\ThemeInstallerInterface $theme_installer */
$theme_installer = \Drupal::service('theme_installer');
/** @var \Drupal\Core\Extension\ModuleInstallerInterface $module_installer */
$module_installer = \Drupal::service('module_installer');
$installed_themes = array_keys(\Drupal::config('core.extension')->get('theme') ?: []);

$missing_themes = array_values(array_diff($to_install, $installed_themes));
if ($missing_themes) {
  $theme_installer->install($missing_themes, TRUE);
  echo "Installed themes on {$site_domain}: " . implode(', ', $missing_themes) . "\n";
}

if (!\Drupal::moduleHandler()->moduleExists('gs_brand_theme')) {
  $module_installer->install(['gs_brand_theme']);
  echo "Installed module gs_brand_theme on {$site_domain}\n";
}

if (\Drupal::moduleHandler()->moduleExists('gs_app_data') && !\Drupal::moduleHandler()->moduleExists('gs_web_app')) {
  $module_installer->install(['gs_web_app']);
  echo "Installed module gs_web_app on {$site_domain}\n";
}

$theme_cfg = \Drupal::configFactory()->getEditable('system.theme');
$theme_cfg->set('default', $default_theme);
if (in_array('gs_admin', array_keys(\Drupal::config('core.extension')->get('theme') ?: []), TRUE)) {
  $theme_cfg->set('admin', 'gs_admin');
}
$theme_cfg->save();

echo "Configured {$site_domain}: default={$default_theme}, admin=" . $theme_cfg->get('admin') . "\n";
