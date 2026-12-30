<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

/**
 * Per-site Website View settings for all 9 domains.
 *
 * Values saved in the Drupal config object gs_web_app.site_catalogs override
 * the starting values in seed/site_catalogs.json.
 */
final class SiteCatalogs {

  public const CONFIG = 'gs_web_app.site_catalogs';
  public const ENDPOINT = '/app/site-catalogs.json';

  /**
   * @return array<string, mixed>
   */
  public static function build(): array {
    $seedPath = dirname(__DIR__) . '/seed/site_catalogs.json';
    $seed = is_file($seedPath) ? json_decode((string) file_get_contents($seedPath), TRUE) : [];
    $sites = is_array($seed['sites'] ?? NULL) ? $seed['sites'] : [];
    $override = \Drupal::config(self::CONFIG)->get('sites');
    if (is_array($override)) {
      foreach ($override as $k => $v) {
        if (is_array($v)) {
          $sites[$k] = array_merge($sites[$k] ?? [], $v);
        }
      }
    }
    /** @var \Drupal\gs_web_app\WebsiteViewCatalog $catalog */
    $catalog = \Drupal::service('gs_web_app.catalog');
    if (isset($sites['globalstatus']) && $catalog->isSeeded()) {
      $sites['globalstatus'] = $catalog->siteCatalog($sites['globalstatus']);
    }
    return [
      'schema_version' => 1,
      'note' => 'Canonical 9-domain 2D /app/ Website View catalog registry managed by Drupal gs_web_app.',
      'sites' => $sites,
    ];
  }

}
