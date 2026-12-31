<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Cache\CacheableJsonResponse;
use Drupal\Core\Cache\CacheableMetadata;
use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_web_app\BattleOfBibles;

/**
 * Serves The Battle of the Bibles dataset for globalbiblehistory.app.
 */
final class BattleOfBiblesController extends ControllerBase {

  /**
   * Returns The Battle of the Bibles data.
   */
  public function data(): CacheableJsonResponse {
    $response = new CacheableJsonResponse(BattleOfBibles::build());
    $meta = (new CacheableMetadata())
      ->setCacheTags(BattleOfBibles::tags())
      ->setCacheContexts(['url.site', 'user.permissions']);
    $response->addCacheableDependency($meta);
    return $response;
  }

}
