<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\Core\Render\Markup;

/**
 * Points the store pages' map link at the Website View (/app/).
 *
 * gs_commerce builds the signed-in Classroom card's map link from the brand
 * catalog's map_url, which on the brand hosts is the older target (/index.html,
 * /globe, or the live domain's home page). Those targets can 404 or leave the
 * Website View. HomeLinkHooks already sends the brand pages' own map buttons to
 * /app/, but it only sees the theme's brand variables, not the store markup.
 *
 * This runs after the theme's page preprocess and rewrites only that link,
 * only inside the store markup (.gs-store), and only when it still points at
 * one of the older targets, so any other target chosen for it still wins.
 * No gs_brand_* or gs_commerce file is edited.
 */
final class StoreMapLinkHooks {

  private const STORE_ROUTES = ['gs_commerce.store', 'gs_commerce.classroom'];

  #[Hook('theme_registry_alter')]
  public function themeRegistryAlter(array &$registry): void {
    if (isset($registry['page'])) {
      $registry['page']['preprocess functions'][] = static::class . '::afterPreprocess';
    }
  }

  public static function afterPreprocess(array &$variables): void {
    $route = (string) \Drupal::routeMatch()->getRouteName();
    if (!in_array($route, self::STORE_ROUTES, TRUE) || !isset($variables['page']) || !is_array($variables['page'])) {
      return;
    }
    if (!\Drupal::hasService('gs_brand_theme.catalog')) {
      return;
    }
    $catalog = \Drupal::service('gs_brand_theme.catalog');
    $request = \Drupal::request();
    $domain = (string) $catalog->resolveDomain($request);
    $target = $catalog->appendPreview('/app/', $catalog->previewDomainFromRequest($request));
    $old = ['/index.html', '/globe', 'https://' . $domain . '/', 'https://' . $domain, 'https://www.' . $domain . '/'];
    self::walk($variables['page'], $old, $target);
  }

  /**
   * Rewrites old map targets in #markup strings inside the store markup.
   */
  private static function walk(array &$build, array $old, string $target): void {
    if (isset($build['#markup'])) {
      $html = (string) $build['#markup'];
      $fixed = self::rewrite($html, $old, $target);
      if ($fixed !== $html) {
        $build['#markup'] = $build['#markup'] instanceof Markup ? Markup::create($fixed) : $fixed;
      }
    }
    foreach ($build as $key => &$child) {
      if (is_string($key) && $key !== '' && $key[0] === '#') {
        continue;
      }
      if (is_array($child)) {
        self::walk($child, $old, $target);
      }
    }
  }

  /**
   * Replaces href values of the older targets on anchors inside .gs-store blocks.
   */
  public static function rewrite(string $html, array $old, string $target): string {
    if (!str_contains($html, 'gs-store')) {
      return $html;
    }
    $escapedTarget = htmlspecialchars($target, ENT_QUOTES);
    // Only anchors after the store wrapper opens belong to the store page.
    $start = strpos($html, 'gs-store');
    $head = substr($html, 0, $start);
    $tail = substr($html, $start);
    $tail = (string) preg_replace_callback('/<a\b[^>]*\bhref="([^"]*)"[^>]*>/i', static function (array $m) use ($old, $escapedTarget): string {
      $href = html_entity_decode($m[1], ENT_QUOTES);
      if (!in_array($href, $old, TRUE)) {
        return $m[0];
      }
      return str_replace('href="' . $m[1] . '"', 'href="' . $escapedTarget . '"', $m[0]);
    }, $tail);
    return $head . $tail;
  }

}
