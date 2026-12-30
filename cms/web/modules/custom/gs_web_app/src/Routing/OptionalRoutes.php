<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Routing;

/**
 * Collects routes from optional parts of the module when they are present.
 */
final class OptionalRoutes {

  private const PARTS = [SiteCatalogsRoutes::class, UpstreamRoutes::class];

  public static function routes(): array {
    $routes = [];
    foreach (self::PARTS as $part) {
      if (class_exists($part)) {
        $routes += $part::routes();
      }
    }
    return $routes;
  }

}
