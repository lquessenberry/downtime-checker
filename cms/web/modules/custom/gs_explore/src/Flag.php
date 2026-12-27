<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

/**
 * Campaign pages stay off unless GS_EXPLORE_ENABLED is on.
 *
 * Staging can turn the flag on without changing live brand hosts. Live
 * domains keep 404 until Lee enables the flag there.
 */
final class Flag {

  public const ENV = 'GS_EXPLORE_ENABLED';

  /**
   * @param array<string, string>|null $env
   */
  public static function enabled(?array $env = NULL, bool $override = FALSE): bool {
    if ($override) {
      return TRUE;
    }
    $raw = $env !== NULL ? (string) ($env[self::ENV] ?? '') : (string) (getenv(self::ENV) ?: '');
    return in_array(strtolower(trim($raw)), ['1', 'true', 'yes', 'on'], TRUE);
  }

  public static function publicIndex(?array $env = NULL): bool {
    $raw = $env !== NULL ? (string) ($env['GS_PUBLIC_INDEX'] ?? '') : (string) (getenv('GS_PUBLIC_INDEX') ?: '');
    return in_array(strtolower(trim($raw)), ['1', 'true', 'yes', 'on'], TRUE);
  }

}
