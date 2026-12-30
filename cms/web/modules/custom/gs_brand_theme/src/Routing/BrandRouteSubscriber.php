<?php

declare(strict_types=1);

namespace Drupal\gs_brand_theme\Routing;

use Drupal\Core\Routing\RouteSubscriberBase;
use Symfony\Component\Routing\RouteCollection;

/**
 * Routes GET /start, /privacy, /terms (brand sites), and /quietearth through
 * Twig render-array controllers so they use the active domain's Drupal theme.
 *
 * POST /start remains on gs_start/gs_apps untouched for trial submission safety.
 */
final class BrandRouteSubscriber extends RouteSubscriberBase {

  protected function alterRoutes(RouteCollection $collection): void {
    foreach (['gs_start.page', 'gs_apps.home'] as $name) {
      if ($route = $collection->get($name)) {
        $route->setMethods(['POST']);
      }
    }
    if ($route = $collection->get('gs_apps.privacy')) {
      $route->setDefault('_controller', '\Drupal\gs_brand_theme\Controller\LegalPageController::privacy');
      $route->setDefault('_title', 'Privacy Policy');
    }
    if ($route = $collection->get('gs_apps.terms')) {
      $route->setDefault('_controller', '\Drupal\gs_brand_theme\Controller\LegalPageController::terms');
      $route->setDefault('_title', 'Terms of Service');
    }
    if ($route = $collection->get('gs_quietearth.home')) {
      $route->setDefault('_controller', '\Drupal\gs_brand_theme\Controller\QuietEarthPageController::home');
      $route->setDefault('_title', 'QuietEarth');
    }
  }

}
