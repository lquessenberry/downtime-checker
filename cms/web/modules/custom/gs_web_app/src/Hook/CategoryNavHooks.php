<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Hook\Attribute\Hook;

/**
 * Removes retired header and footer links without removing their routes.
 *
 * The brand themes render the shared header and footer. This runs after their
 * preprocessing and leaves those theme files unchanged.
 */
final class CategoryNavHooks {

  private const DOMAINS = [
    'globalstatus.app',
    'globalbiblehistory.app',
    'noglobe.app',
    'globalsims.app',
    'quietearth.app',
    'globalhistory.app',
    'globalwarhistory.app',
    'globalbigfootsightings.app',
    'sdr-mesh.app',
  ];

  /**
   * Runs after the active theme has prepared the brand context.
   */
  #[Hook('theme_registry_alter')]
  public function themeRegistryAlter(array &$registry): void {
    foreach ($registry as $hook => $info) {
      if ($hook === 'page' || $hook === 'html' || (is_array($info['variables'] ?? NULL) && array_key_exists('brand', $info['variables']))) {
        $registry[$hook]['preprocess functions'][] = static::class . '::afterPreprocess';
      }
    }
  }

  /**
   * Removes News and the generic all-layers link from navigation and footer.
   */
  public static function afterPreprocess(array &$variables): void {
    $brand = $variables['brand'] ?? NULL;
    if (!is_array($brand) || !in_array((string) ($brand['domain'] ?? ''), self::DOMAINS, TRUE)) {
      return;
    }
    $domain = (string) $brand['domain'];
    $request = \Drupal::request();
    $pathInfo = $request->getPathInfo();
    $isApp = $pathInfo === '/app' || $pathInfo === '/app/';
    $appUrl = '/app/';
    if (\Drupal::hasService('gs_brand_theme.catalog')) {
      $catalog = \Drupal::service('gs_brand_theme.catalog');
      $appUrl = $catalog->appendPreview('/app/', $catalog->previewDomainFromRequest($request));
    }

    foreach (['nav_links', 'footer_links'] as $key) {
      if (!isset($brand[$key]) || !is_array($brand[$key])) {
        continue;
      }
      $result = [];
      foreach ($brand[$key] as $link) {
        if (!is_array($link)) {
          $result[] = $link;
          continue;
        }
        $url = (string) ($link['url'] ?? '');
        $path = (string) parse_url($url, PHP_URL_PATH);
        $fragment = (string) parse_url($url, PHP_URL_FRAGMENT);
        $title = trim((string) ($link['title'] ?? ''));
        $host = parse_url($url, PHP_URL_HOST);
        if ($title === 'News' && preg_match('#^/news(?:/|$)#', $path)) {
          continue;
        }
        if ($fragment === 'layers') {
          // The Bible site's general layer link is retired from both areas.
          if ($domain === 'globalbiblehistory.app') {
            continue;
          }
          // Other sites keep their links on other pages; Website View replaces
          // its top-bar link with the catalog's category dropdowns.
          if ($isApp && $key === 'nav_links') {
            continue;
          }
        }
        if ($isApp && $key === 'nav_links' && $domain === 'globalbiblehistory.app'
          && in_array($fragment, ['timeline', 'study'], TRUE)) {
          continue;
        }
        // Keep remaining section links on this Website View. Some sites strip
        // outbound preview links, which would otherwise leave bare text.
        if ($isApp && $key === 'nav_links' && $fragment !== ''
          && in_array($host, [NULL, FALSE, '', $domain], TRUE)
          && in_array($path, ['', '/', '/app', '/app/'], TRUE)) {
          $link['url'] = explode('#', $appUrl)[0] . '#' . $fragment;
        }
        $result[] = $link;
      }
      $brand[$key] = $result;
    }
    $variables['brand'] = $brand;
    if (isset($variables['#cache']['contexts'])) {
      $variables['#cache']['contexts'][] = 'url.path';
    }
  }

}
