<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Routing;

use Drupal\gs_web_app\Controller\SiteCatalogsController;
use Drupal\gs_web_app\SiteCatalogs;
use Symfony\Component\Routing\Route;

/**
 * Route for the per-site Website View settings.
 */
final class SiteCatalogsRoutes {

  public static function routes(): array {
    return [
      'gs_web_app.site_catalogs' => new Route(SiteCatalogs::ENDPOINT, ['_controller' => SiteCatalogsController::class . '::json'], ['_access' => 'TRUE'], [], '', [], ['GET', 'HEAD']),
    ];
  }

}
