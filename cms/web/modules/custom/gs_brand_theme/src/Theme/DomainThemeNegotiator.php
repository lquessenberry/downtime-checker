<?php

declare(strict_types=1);

namespace Drupal\gs_brand_theme\Theme;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Extension\ThemeExtensionList;
use Drupal\Core\Routing\RouteMatchInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\Theme\ThemeNegotiatorInterface;
use Drupal\gs_brand_theme\BrandCatalog;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Selects the domain's brand subtheme for all public and anonymous auth pages.
 *
 * Priority 50 overrides gs_admin_ux's AuthThemeNegotiator (priority 10) for
 * public/landing/auth routes while leaving ALL admin routes and authenticated
 * user-profile screens on gs_admin.
 */
final class DomainThemeNegotiator implements ThemeNegotiatorInterface {

  private const AUTH_ROUTES = [
    'user.login',
    'user.pass',
    'user.register',
    'user.reset',
    'user.reset.form',
    'user.reset.login',
  ];

  public function __construct(
    private readonly BrandCatalog $catalog,
    private readonly ThemeExtensionList $themes,
    private readonly AccountInterface $currentUser,
    private readonly RequestStack $requests,
    private readonly ConfigFactoryInterface $configFactory,
  ) {}

  public function applies(RouteMatchInterface $route_match): bool {
    $request = $this->requests->getCurrentRequest();
    if ($request === NULL) {
      return FALSE;
    }
    $route = $route_match->getRouteObject();
    if ($route === NULL) {
      return FALSE;
    }
    // Keep gs_admin intact for every admin route.
    if ((bool) $route->getOption('_admin_route') === TRUE) {
      return FALSE;
    }
    $path = $request->getPathInfo();
    if (str_starts_with($path, '/admin') || str_starts_with($path, '/batch')) {
      return FALSE;
    }
    // Keep gs_admin for authenticated account management / user shell routes.
    $gsAdminOpt = $route->getOption('_gs_admin_theme');
    $routeName = (string) $route_match->getRouteName();
    if ($gsAdminOpt === 'app') {
      return FALSE;
    }
    if (in_array($routeName, ['user.page', 'entity.user.canonical', 'entity.user.edit_form', 'entity.node.edit_form', 'entity.node.delete_form', 'node.add', 'node.add_page'], TRUE)) {
      return FALSE;
    }
    if (in_array($routeName, self::AUTH_ROUTES, TRUE) && $this->currentUser->isAuthenticated()) {
      return FALSE;
    }
    $theme = $this->targetTheme();
    return $theme !== NULL;
  }

  public function determineActiveTheme(RouteMatchInterface $route_match): ?string {
    return $this->targetTheme();
  }

  private function targetTheme(): ?string {
    $request = $this->requests->getCurrentRequest();
    if ($request === NULL) {
      return NULL;
    }
    $domain = $this->catalog->resolveDomain($request);
    $candidate = $this->catalog->themeForDomain($domain);
    $installed = $this->configFactory->get('core.extension')->get('theme') ?: [];
    if (isset($installed[$candidate]) && $this->themes->exists($candidate)) {
      return $candidate;
    }
    // Fallback to configured default theme if a subtheme is not installed yet.
    return NULL;
  }

}
