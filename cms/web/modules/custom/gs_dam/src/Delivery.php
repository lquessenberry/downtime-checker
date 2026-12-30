<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

/**
 * Cache headers, ETags, and HTTP Range parsing for DAM responses.
 *
 * Fly.io has no general-purpose CDN. These headers let browsers (and any later
 * Tigris public bucket) cache immutable hashed URLs. Restricted media is never
 * publicly cached.
 */
final class Delivery {

  /**
   * @param array<string, mixed> $asset
   * @return array<string, string>
   */
  public static function headers(array $asset, string $etag, int $length, bool $public): array {
    $headers = [
      'ETag' => '"' . $etag . '"',
      'Accept-Ranges' => 'bytes',
      'X-Content-Type-Options' => 'nosniff',
      'Content-Type' => (string) ($asset['mime'] ?? 'application/octet-stream'),
    ];
    if ($public && Policy::isPubliclyCacheable($asset)) {
      $headers['Cache-Control'] = 'public, max-age=31536000, immutable';
    }
    else {
      $headers['Cache-Control'] = 'private, no-store';
      $headers['Pragma'] = 'no-cache';
    }
    if ($length >= 0) {
      $headers['Content-Length'] = (string) $length;
    }
    return $headers;
  }

  public static function etagMatches(?string $inm, string $etag): bool {
    if ($inm === NULL || $inm === '') {
      return FALSE;
    }
    foreach (explode(',', $inm) as $part) {
      $part = trim($part);
      if ($part === '"' . $etag . '"' || $part === $etag || $part === '*') {
        return TRUE;
      }
    }
    return FALSE;
  }

  /**
   * @return array{0:int,1:int}|null inclusive start/end, or NULL for full body
   */
  public static function parseRange(?string $header, int $size): ?array {
    if ($header === NULL || $header === '' || $size <= 0) {
      return NULL;
    }
    if (!preg_match('/^bytes=(\d*)-(\d*)$/', trim($header), $m)) {
      return NULL;
    }
    $startRaw = $m[1];
    $endRaw = $m[2];
    if ($startRaw === '' && $endRaw === '') {
      return NULL;
    }
    if ($startRaw === '') {
      $suffix = (int) $endRaw;
      if ($suffix <= 0) {
        return NULL;
      }
      $start = max(0, $size - $suffix);
      return [$start, $size - 1];
    }
    $start = (int) $startRaw;
    $end = $endRaw === '' ? ($size - 1) : (int) $endRaw;
    if ($start >= $size || $end < $start) {
      return NULL;
    }
    return [$start, min($end, $size - 1)];
  }

}
