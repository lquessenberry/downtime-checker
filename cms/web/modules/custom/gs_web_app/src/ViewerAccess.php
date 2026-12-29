<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Session\AccountInterface;

/**
 * View-only role rules (#960), read from gs_web_app.viewer config.
 *
 * Drupal lets every signed-in user edit their own account, and the support
 * request form only needs "access content", so a view-only test account could
 * still write there. Accounts holding the configured view-only role are denied
 * both. The defaults below are fallbacks only, used while the config is absent.
 */
final class ViewerAccess {

  public function __construct(private readonly ConfigFactoryInterface $configFactory) {}

  /**
   * TRUE when the account holds the view-only role and the rules are enabled.
   */
  public function isViewer(AccountInterface $account): bool {
    if ((int) $account->id() === 1 || $account->isAnonymous()) {
      return FALSE;
    }
    $config = $this->configFactory->get('gs_web_app.viewer');
    if ($config->get('enabled') === FALSE) {
      return FALSE;
    }
    $role = (string) ($config->get('role') ?: 'viewer');
    return in_array($role, $account->getRoles(), TRUE);
  }

  /**
   * TRUE when view-only accounts may not edit user accounts.
   */
  public function blocksAccountEdit(): bool {
    return $this->configFactory->get('gs_web_app.viewer')->get('block_account_edit') !== FALSE;
  }

  /**
   * Route names view-only accounts may not open.
   *
   * @return string[]
   */
  public function blockedRoutes(): array {
    $routes = $this->configFactory->get('gs_web_app.viewer')->get('blocked_routes');
    return is_array($routes) ? array_values(array_map('strval', $routes)) : ['gs_support.request'];
  }

}
