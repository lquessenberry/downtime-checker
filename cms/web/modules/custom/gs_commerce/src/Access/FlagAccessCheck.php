<?php

declare(strict_types=1);

namespace Drupal\gs_commerce\Access;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Routing\Access\AccessInterface;
use Drupal\gs_commerce\Flag;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Visitor Commerce routes exist only when GS_COMMERCE_ENABLED is on.
 */
final class FlagAccessCheck implements AccessInterface {

  public function access(): AccessResult {
    if (!Flag::enabled()) {
      throw new NotFoundHttpException();
    }
    return AccessResult::allowed()->setCacheMaxAge(0);
  }

}
