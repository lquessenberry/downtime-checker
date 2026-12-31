<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Access;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Access\AccessResultInterface;
use Drupal\Core\Routing\Access\AccessInterface;
use Drupal\Core\Routing\RouteMatchInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\gs_web_app\ViewerAccess;

/**
 * Denies routes listed in gs_web_app.viewer blocked_routes to view-only accounts.
 */
final class ViewerRouteAccess implements AccessInterface {

  public function __construct(private readonly ViewerAccess $viewer) {}

  /**
   * Checks the _gs_viewer_blocked route requirement.
   */
  public function access(RouteMatchInterface $route_match, AccountInterface $account): AccessResultInterface {
    $result = AccessResult::allowed()->addCacheContexts(['user.roles'])->addCacheTags(['config:gs_web_app.viewer']);
    $route = (string) $route_match->getRouteName();
    if ($this->viewer->isViewer($account) && in_array($route, $this->viewer->blockedRoutes(), TRUE)) {
      return AccessResult::forbidden('The view-only role cannot open this page.')->addCacheContexts(['user.roles'])->addCacheTags(['config:gs_web_app.viewer']);
    }
    return $result;
  }

}
