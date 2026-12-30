<?php

declare(strict_types=1);

namespace Drupal\gs_auth;

/**
 * The GS_GATING_ENFORCED switch, shared by Drupal and the front auth check.
 *
 * Fails closed: gating is on unless GS_GATING_ENFORCED is explicitly off and
 * the code runs on the dev sandbox or a local run.
 */
final class GatingSwitch {

  /**
   * Values of GS_GATING_ENFORCED that ask for gating to be off.
   */
  private const OFF_VALUES = ['0', 'false', 'off', 'no'];

  /**
   * Whether package gating is enforced in this process.
   */
  public static function enforced(): bool {
    return self::enforcedFor(
      self::envValue('GS_GATING_ENFORCED'),
      self::envValue('FLY_APP_NAME'),
      self::envValue('DRUPAL_ENV'),
    );
  }

  /**
   * Pure form of enforced(), for the front authorization check and tests.
   *
   * Gating is on unless $value is explicitly 0/false/off/no AND the app is the
   * dev sandbox (globalstatus-cms-dev or a globalstatus-cms-multidev-* preview)
   * or a local run. A missing, empty or unknown value keeps gating on, and so
   * does an explicit off value anywhere else, such as stage or production. The
   * Fly app name decides the environment when it is set, so a copied
   * DRUPAL_ENV cannot open gating on stage or production.
   *
   * @param string|null $value
   *   The GS_GATING_ENFORCED value, or NULL when it is not set.
   * @param string $flyApp
   *   The FLY_APP_NAME value ('' when not running on Fly).
   * @param string $drupalEnv
   *   The DRUPAL_ENV value, used only when $flyApp is ''.
   */
  public static function enforcedFor(?string $value, string $flyApp, string $drupalEnv): bool {
    $v = strtolower(trim((string) $value));
    if (!in_array($v, self::OFF_VALUES, TRUE)) {
      return TRUE;
    }
    return !self::isDevEnvironment($flyApp, $drupalEnv);
  }

  /**
   * Whether this process runs on the dev sandbox or locally.
   */
  public static function isDevEnvironment(string $flyApp, string $drupalEnv): bool {
    $app = strtolower(trim($flyApp));
    if ($app !== '') {
      return $app === 'globalstatus-cms-dev'
        || (bool) preg_match('/^globalstatus-cms-multidev-[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/', $app);
    }
    return in_array(strtolower(trim($drupalEnv)), ['', 'local', 'dev'], TRUE);
  }

  /**
   * Reads an environment value the same way the front authorization check does.
   */
  private static function envValue(string $key): string {
    $v = getenv($key);
    if ($v === FALSE || $v === '') {
      $v = $_SERVER[$key] ?? $_ENV[$key] ?? '';
    }
    return is_string($v) ? $v : '';
  }

}
