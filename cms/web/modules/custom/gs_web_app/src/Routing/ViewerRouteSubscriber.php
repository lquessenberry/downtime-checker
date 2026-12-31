<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Routing;

use Drupal\Core\Routing\RouteSubscriberBase;
use Drupal\gs_web_app\ViewerAccess;
use Symfony\Component\Routing\RouteCollection;

/**
 * Adds the view-only access requirement to the configured blocked routes.
 */
final class ViewerRouteSubscriber extends RouteSubscriberBase {

  public function __construct(private readonly ViewerAccess $viewer) {}

  /**
   * {@inheritdoc}
   */
  protected function alterRoutes(RouteCollection $collection): void {
    foreach ($this->viewer->blockedRoutes() as $name) {
      $collection->get($name)?->setRequirement('_gs_viewer_blocked', 'TRUE');
    }
  }

}
