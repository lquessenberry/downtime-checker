<?php

declare(strict_types=1);

namespace Drupal\gs_explore\Access;

use Drupal\Core\Access\AccessResult;
use Drupal\gs_explore\Flag;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Public campaign routes 404 when the flag is off.
 */
final class ExploreAccess {

  public static function publicPage(): AccessResult {
    $override = FALSE;
    try {
      $override = (bool) \Drupal::config('gs_explore.settings')->get('enabled_override');
    }
    catch (\Throwable) {
      $override = FALSE;
    }
    if (!Flag::enabled(NULL, $override)) {
      throw new NotFoundHttpException();
    }
    return AccessResult::allowed()->setCacheMaxAge(0);
  }

}
