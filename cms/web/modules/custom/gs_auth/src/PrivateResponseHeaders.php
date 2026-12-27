<?php

declare(strict_types=1);

namespace Drupal\gs_auth;

/**
 * Paths whose responses must not be stored by shared caches.
 *
 * Login, the /start homepage, permission-checked map wrappers, and search
 * vary by session or permission and previously leaked Drupal's anonymous
 * page-cache headers (Cache-Control: max-age=300, public).
 */
final class PrivateResponseHeaders {

  public const CACHE_CONTROL = 'private, no-store';

  public static function matches(string $path): bool {
    $path = '/' . ltrim($path, '/');
    if ($path !== '/' && str_ends_with($path, '/')) {
      $path = rtrim($path, '/') ?: '/';
    }
    if ($path === '/user/login' || str_starts_with($path, '/user/login/')) {
      return TRUE;
    }
    if ($path === '/start') {
      return TRUE;
    }
    if ($path === '/go/map' || str_starts_with($path, '/go/wiki/')) {
      return TRUE;
    }
    if ($path === '/wiki' || str_starts_with($path, '/wiki/')) {
      return TRUE;
    }
    if ($path === '/api/gs-search' || str_starts_with($path, '/api/gs-search/')) {
      return TRUE;
    }
    return FALSE;
  }

  /**
   * @param array<string, string> $headers
   *
   * @return array<string, string>
   */
  public static function apply(array $headers): array {
    $headers['Cache-Control'] = self::CACHE_CONTROL;
    $vary = $headers['Vary'] ?? '';
    if ($vary === '') {
      $headers['Vary'] = 'Cookie';
    }
    elseif (!preg_match('/(?:^|,)\s*Cookie\s*(?:,|$)/i', $vary)) {
      $headers['Vary'] = $vary . ', Cookie';
    }
    return $headers;
  }

}
