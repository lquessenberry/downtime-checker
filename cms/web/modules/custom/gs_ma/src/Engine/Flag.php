<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Engine;

/**
 * Feature flags and dry-run defaults. Live domains stay unchanged until Lee
 * turns GS_MA_ENABLED on. Mail and push stay in dry run unless explicitly off.
 */
final class Flag {

  /**
   * @param array<string, string>|null $env
   */
  public static function enabled(?array $env = NULL): bool {
    return self::truthy(self::get('GS_MA_ENABLED', $env));
  }

  /**
   * Dry run is on unless GS_RESEND_DRY_RUN is exactly 0, false, no or off.
   *
   * @param array<string, string>|null $env
   */
  public static function resendDryRun(?array $env = NULL): bool {
    $flag = strtolower(self::get('GS_RESEND_DRY_RUN', $env));
    return !in_array($flag, ['0', 'false', 'no', 'off'], TRUE);
  }

  /**
   * @param array<string, string>|null $env
   */
  public static function pushDryRun(?array $env = NULL): bool {
    $flag = strtolower(self::get('GS_PUSH_DRY_RUN', $env));
    return !in_array($flag, ['0', 'false', 'no', 'off'], TRUE);
  }

  /**
   * @param array<string, string>|null $env
   */
  private static function get(string $key, ?array $env): string {
    if ($env !== NULL) {
      return trim((string) ($env[$key] ?? ''));
    }
    $v = getenv($key);
    return $v === FALSE ? '' : trim($v);
  }

  private static function truthy(string $v): bool {
    return in_array(strtolower($v), ['1', 'true', 'yes', 'on'], TRUE);
  }

}
