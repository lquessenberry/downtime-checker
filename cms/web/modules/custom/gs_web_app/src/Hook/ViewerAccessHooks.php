<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Access\AccessResultInterface;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Hook\Attribute\Hook;
use Drupal\Core\Session\AccountInterface;
use Drupal\gs_web_app\ViewerAccess;

/**
 * Stops view-only accounts from editing user accounts, including their own.
 */
final class ViewerAccessHooks {

  public function __construct(private readonly ViewerAccess $viewer) {}

  #[Hook('user_access')]
  public function userAccess(EntityInterface $entity, string $operation, AccountInterface $account): AccessResultInterface {
    $neutral = AccessResult::neutral()->addCacheContexts(['user.roles'])->addCacheTags(['config:gs_web_app.viewer']);
    if ($operation === 'update' && $this->viewer->blocksAccountEdit() && $this->viewer->isViewer($account)) {
      return AccessResult::forbidden('The view-only role cannot edit user accounts.')->addCacheContexts(['user.roles'])->addCacheTags(['config:gs_web_app.viewer']);
    }
    return $neutral;
  }

}
