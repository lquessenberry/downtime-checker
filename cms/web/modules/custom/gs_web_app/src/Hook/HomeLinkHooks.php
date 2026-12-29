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
 *
 * Also applies the approved Website View home copy: map card small label
 * "Web Map View" on all 9 sites, globalstatus.app button "Open the map",
 * card title "Briefing, then the map", hero line "Live across one map.",
 * and QuietEarth "Open the map" so that label stays consistent.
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
    if (!is_array($brand) || !isset($brand['domain'])) {
      return;
    }
    $domain = (string) $brand['domain'];
    $oldCta = (string) ($brand['map_cta'] ?? '');

    // Map card small label on every brand home.
    $brand['map_mode_label'] = 'Web Map View';

    // globalstatus.app home button, including the gs_brand_base fallback.
    if ($oldCta === 'Launch the globe') {
      $brand['map_cta'] = 'Open the map';
    }
    // QuietEarth keeps "Open the map" consistent with the other map buttons.
    if ($domain === 'quietearth.app' && $oldCta === 'Enter the aftermath') {
      $brand['map_cta'] = 'Open the map';
    }
    if ($domain === 'globalstatus.app') {
      if (($brand['hero_accent'] ?? '') === 'Live on one globe.') {
        $brand['hero_accent'] = 'Live across one map.';
      }
      if (($brand['card_title'] ?? '') === 'Email, then the globe') {
        $brand['card_title'] = 'Briefing, then the map';
      }
      if (($variables['card_title'] ?? NULL) === 'Email, then the globe') {
        $variables['card_title'] = 'Briefing, then the map';
      }
    }

    $cta = (string) ($brand['map_cta'] ?? $oldCta);

    if (isset($brand['map_url']) && \Drupal::hasService('gs_brand_theme.catalog')) {
      $old = (string) $brand['map_url'];
      if (in_array($old, ['/globe', '/index.html', 'https://' . $domain . '/'], TRUE)) {
        $catalog = \Drupal::service('gs_brand_theme.catalog');
        $url = $catalog->appendPreview('/app/', $catalog->previewDomainFromRequest(\Drupal::request()));
        $brand['map_url'] = $url;
        foreach ($brand['footer_links'] ?? [] as $i => $link) {
          if (($link['url'] ?? NULL) === $old && ($link['title'] ?? NULL) === $oldCta) {
            $brand['footer_links'][$i] = ['title' => $cta, 'url' => $url] + $link;
          }
        }
      }
    }

    if ($cta !== $oldCta) {
      foreach ($brand['footer_links'] ?? [] as $i => $link) {
        if (($link['title'] ?? NULL) === $oldCta) {
          $brand['footer_links'][$i]['title'] = $cta;
        }
      }
    }

    $variables['brand'] = $brand;
  }

}
