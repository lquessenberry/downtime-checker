<?php

declare(strict_types=1);

namespace Drupal\gs_digest\Routing;

use Drupal\Core\Routing\RouteSubscriberBase;
use Symfony\Component\Routing\RouteCollection;

/**
 * Enhances /wiki and /wiki/{slug} with domain-aware digest cross-links.
 *
 * Existing pyrateradio-* and ops-* wiki pages continue to render cleanly.
 */
final class DigestRouteSubscriber extends RouteSubscriberBase {

  protected function alterRoutes(RouteCollection $collection): void {
    if ($route = $collection->get('gs_support.wiki')) {
      $route->setDefault('_controller', '\Drupal\gs_digest\Controller\DigestController::wikiIndex');
      $route->setRequirement('_access', 'TRUE');
    }
    if ($route = $collection->get('gs_support.wiki_page')) {
      $route->setDefault('_controller', '\Drupal\gs_digest\Controller\DigestController::wikiPage');
      $route->setDefault('_title_callback', '\Drupal\gs_digest\Controller\DigestController::wikiPageTitle');
      $route->setRequirement('_access', 'TRUE');
      $route->setRequirement('slug', '[a-z0-9][a-z0-9\-]{0,160}');
    }
  }

}
