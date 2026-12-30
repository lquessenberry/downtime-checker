<?php

declare(strict_types=1);

namespace Drupal\gs_apps\Routing;

use Drupal\Core\Routing\RouteBuildEvent;
use Drupal\Core\Routing\RoutingEvents;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;

/**
 * One /start route. The trial module owns it when that module is on.
 *
 * Legal pages: gs_ads owns /privacy and /terms where it is on (Global Status).
 * Elsewhere gs_apps serves them.
 */
final class HomeRouteSubscriber implements EventSubscriberInterface {

  public static function getSubscribedEvents(): array {
    return [RoutingEvents::ALTER => ['onAlter', -100]];
  }

  public function onAlter(RouteBuildEvent $event): void {
    $routes = $event->getRouteCollection();
    if ($routes->get('gs_start.page') !== NULL) {
      $routes->remove('gs_apps.home');
    }
    if ($routes->get('gs_ads.page_privacy') !== NULL) {
      $routes->remove('gs_apps.privacy');
    }
    if ($routes->get('gs_ads.page_terms') !== NULL) {
      $routes->remove('gs_apps.terms');
    }
  }

}
