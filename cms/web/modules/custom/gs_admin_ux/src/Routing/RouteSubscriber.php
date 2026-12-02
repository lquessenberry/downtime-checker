<?php

declare(strict_types=1);

namespace Drupal\gs_admin_ux\Routing;

use Drupal\Core\Routing\RouteSubscriberBase;
use Symfony\Component\Routing\RouteCollection;

/**
 * Marks the sign-in and account routes to render in the gs_admin theme.
 *
 * Core only uses the admin theme for _admin_route routes and only for users
 * with "view the administration theme", so the login page would otherwise
 * show the front-end theme. The _gs_admin_theme option is read by
 * AuthThemeNegotiator (theme choice) and by gs_admin (the 'auth' value picks
 * the minimal page--gs-auth layout).
 */
final class RouteSubscriber extends RouteSubscriberBase {

  /**
   * Route name => layout ('auth' card, 'app' admin shell, 'landing' public bar).
   *
   * PHP stamps the option so a stale YAML route cache cannot drop it.
   */
  public const ROUTES = [
    'user.login' => 'auth',
    'user.pass' => 'auth',
    'user.register' => 'auth',
    'user.reset' => 'auth',
    'user.reset.form' => 'auth',
    'user.page' => 'app',
    'entity.user.canonical' => 'app',
    'gs_marketing.landing' => 'landing',
    'gs_billing.pricing' => 'landing',
    'gs_billing.subscribe' => 'landing',
  ];

  /**
   * {@inheritdoc}
   */
  protected function alterRoutes(RouteCollection $collection): void {
    foreach (self::ROUTES as $name => $layout) {
      $collection->get($name)?->setOption('_gs_admin_theme', $layout);
    }
  }

}
