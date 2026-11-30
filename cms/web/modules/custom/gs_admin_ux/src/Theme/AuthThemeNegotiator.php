<?php

declare(strict_types=1);

namespace Drupal\gs_admin_ux\Theme;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Routing\RouteMatchInterface;
use Drupal\Core\Theme\ThemeNegotiatorInterface;

/**
 * Uses gs_admin for routes marked by RouteSubscriber, for every visitor.
 *
 * Only while gs_admin is the configured admin theme, so switching the admin
 * theme back (or uninstalling gs_admin) restores core behaviour.
 */
final class AuthThemeNegotiator implements ThemeNegotiatorInterface {

  public function __construct(
    private readonly ConfigFactoryInterface $configFactory,
  ) {}

  /**
   * {@inheritdoc}
   */
  public function applies(RouteMatchInterface $route_match): bool {
    $route = $route_match->getRouteObject();
    return $route !== NULL
      && $route->getOption('_gs_admin_theme') !== NULL
      && $this->configFactory->get('system.theme')->get('admin') === 'gs_admin';
  }

  /**
   * {@inheritdoc}
   */
  public function determineActiveTheme(RouteMatchInterface $route_match): ?string {
    return 'gs_admin';
  }

}
