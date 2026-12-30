<?php

declare(strict_types=1);

namespace Drupal\gs_commerce;

/**
 * Same-site redirects only. Protocol-relative URLs, backslashes, and control
 * characters are rejected so a checkout result cannot send the visitor off-site.
 */
final class SameSitePath {

  public static function allowed(string $url): bool {
    if ($url === '' || $url[0] !== '/' || str_starts_with($url, '//')) {
      return FALSE;
    }
    if (str_contains($url, '\\') || preg_match('/[\x00-\x1f\x7f]/', $url)) {
      return FALSE;
    }
    return TRUE;
  }

}
