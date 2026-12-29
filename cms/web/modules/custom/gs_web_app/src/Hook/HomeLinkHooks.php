<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Hook\Attribute\Hook;

/**
 * Points each brand's main map button at its Website View (/app/).
 *
 * Only the earlier targets (/globe, /index.html and the off-host link to the
 * live domain) are replaced, so any other target chosen in gs_brand_theme
 * still wins. Runs after the theme's preprocess and edits none of its files.
 */
final class HomeLinkHooks {

  #[Hook('theme_registry_alter')]
  public function themeRegistryAlter(array &$registry): void {
    foreach ($registry as $hook => $info) {
      if ($hook === 'page' || $hook === 'html' || (is_array($info['variables'] ?? NULL) && array_key_exists('brand', $info['variables']))) {
        $registry[$hook]['preprocess functions'][] = static::class . '::afterPreprocess';
      }
    }
  }

  public static function afterPreprocess(array &$variables): void {
    $brand = $variables['brand'] ?? NULL;
    if (!is_array($brand) || !isset($brand['map_url'], $brand['domain']) || !\Drupal::hasService('gs_brand_theme.catalog')) {
      return;
    }
    $old = (string) $brand['map_url'];
    if (!in_array($old, ['/globe', '/index.html', 'https://' . $brand['domain'] . '/'], TRUE)) {
      return;
    }
    $catalog = \Drupal::service('gs_brand_theme.catalog');
    $url = $catalog->appendPreview('/app/', $catalog->previewDomainFromRequest(\Drupal::request()));
    $oldCta = (string) ($brand['map_cta'] ?? '');
    // Keep the brand's own button label (globalstatus stays "Launch the globe"); only the link changes.
    $cta = $oldCta;
    $brand['map_url'] = $url;
    $brand['map_cta'] = $cta;
    foreach ($brand['footer_links'] ?? [] as $i => $link) {
      if (($link['url'] ?? NULL) === $old && ($link['title'] ?? NULL) === $oldCta) {
        $brand['footer_links'][$i] = ['title' => $cta, 'url' => $url] + $link;
      }
    }
    $variables['brand'] = $brand;
  }

}
