<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Lead;

/**
 * CSRF defence for a public, cookie-less POST endpoint: the request must come
 * from our own origin. Unlike a session token this works with the page cache,
 * because the landing pages are cached for anonymous visitors.
 */
final class OriginGuard {

  /**
   * @param string $host
   *   The host the request was sent to.
   */
  public static function allows(string $host, ?string $origin, ?string $referer, ?string $fetchSite): bool {
    $site = strtolower(trim((string) $fetchSite));
    if ($site === 'cross-site') {
      return FALSE;
    }
    foreach ([$origin, $referer] as $url) {
      $url = trim((string) $url);
      if ($url === '' || $url === 'null') {
        continue;
      }
      $h = parse_url($url, PHP_URL_HOST);
      return is_string($h) && strcasecmp($h, $host) === 0;
    }
    // Neither header: a browser form post always sends one of them.
    return $site === 'same-origin';
  }

}
