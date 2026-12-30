<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Hook\Attribute\Hook;

/**
 * Renders /app edge to edge inside the brand theme's page template.
 *
 * The theme decides is_flush_route in its own preprocess, so this runs after
 * it and leaves the theme's files untouched.
 */
final class FlushPageHooks {

  #[Hook('theme_registry_alter')]
  public function themeRegistryAlter(array &$registry): void {
    if (isset($registry['page'])) {
      $registry['page']['preprocess functions'][] = static::class . '::afterPreprocess';
    }
  }

  public static function afterPreprocess(array &$variables): void {
    if (array_key_exists('is_flush_route', $variables) && \Drupal::routeMatch()->getRouteName() === 'gs_web_app.app') {
      $variables['is_flush_route'] = TRUE;
    }
  }

}
