<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Site\Settings;

/**
 * Limits a brand's starting content to the databases that serve that brand.
 *
 * On a true multisite each brand has its own database, and sites/default is
 * only globalstatus.app (even though it is also the control plane). On a
 * single-database install, like the dev sandbox, one database serves all
 * nine brands, so every importer runs there.
 */
final class ImportScope {

  public const BIBLE_HISTORY = 'globalbiblehistory.app';

  /**
   * Whether content that belongs to $domain should be imported here.
   */
  public static function wanted(string $domain): bool {
    $site = class_exists(Settings::class) && \Drupal::hasContainer() ? basename((string) \Drupal::getContainer()->getParameter('site.path')) : 'default';
    $configured = strtolower((string) Settings::get('gs_app_domain', ''));
    $control = Settings::get('gs_apps_control_plane');
    $multisite = Settings::get('gs_multisite');
    if ($multisite === NULL) {
      $multisite = self::detectMultisite(defined('DRUPAL_ROOT') ? DRUPAL_ROOT : '', $site, $control, $domain);
    }
    return self::decide($domain, $site, $configured, (bool) $multisite);
  }

  /**
   * Pure decision, kept separate so it can be tested without Drupal.
   */
  public static function decide(string $domain, string $site, string $configured, bool $multisite): bool {
    if (!$multisite) {
      return TRUE;
    }
    $domain = strtolower($domain);
    if ($site !== 'default' && $site !== '') {
      return strtolower($site) === $domain || strtolower($configured) === $domain;
    }
    return strtolower($configured !== '' ? $configured : 'globalstatus.app') === $domain;
  }

  /**
   * A true multisite has its own site folder for the owning brand.
   */
  public static function detectMultisite(string $root, string $site, mixed $control, string $domain): bool {
    if (($site !== 'default' && $site !== '') || $control === FALSE) {
      return TRUE;
    }
    return $root !== '' && is_file($root . '/sites/sites.php') && is_file($root . '/sites/' . $domain . '/settings.php');
  }

}
