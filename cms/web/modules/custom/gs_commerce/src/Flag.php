<?php

declare(strict_types=1);

namespace Drupal\gs_commerce;

/**
 * Master switch for Drupal Commerce. Default off.
 */
final class Flag {

  public static function enabled(): bool {
    $v = getenv('GS_COMMERCE_ENABLED');
    return $v !== FALSE && in_array(strtolower(trim((string) $v)), ['1', 'true', 'on', 'yes'], TRUE);
  }

}
