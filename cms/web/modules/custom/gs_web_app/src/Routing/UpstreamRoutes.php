<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Routing;

use Drupal\gs_web_app\Controller\UpstreamController;
use Symfony\Component\Routing\Route;

/**
 * Routes that connect the Website View to the 3D globe and its pictures.
 */
final class UpstreamRoutes {

  public static function routes(): array {
    $make = static fn (string $path, string $method, array $defaults = []): Route => new Route(
      $path,
      ['_controller' => UpstreamController::class . '::' . $method] + $defaults,
      ['_access' => 'TRUE'],
      ['no_cache' => TRUE],
      '',
      [],
      ['GET', 'HEAD'],
    );
    $routes = ['gs_web_app.globe' => $make('/app/globe', 'globe')];
    foreach (array_keys(UpstreamController::PICTURES) as $prefix) {
      // Drupal matches routes by their number of path parts, so each folder
      // depth gets its own route.
      $name = 'gs_web_app.pictures_' . preg_replace('/[^a-z]+/', '_', trim($prefix, '/'));
      $tail = '{file}';
      for ($depth = 1; $depth <= 3; $depth++) {
        $routes[$name . '_' . $depth] = $make($prefix . $tail, 'picture', ['prefix' => $prefix]);
        $tail = '{dir' . $depth . '}/' . $tail;
      }
    }
    return $routes;
  }

}
