<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

/**
 * Optional Tigris (S3-compatible) backend.
 *
 * Disabled unless GS_DAM_TIGRIS=1 and bucket credentials are present.
 * Creating a bucket is a paid Fly resource and needs Lee's approval.
 * Public Tigris objects replicate globally; that is still not a Cloudflare CDN.
 */
final class TigrisStorageBackend implements StorageBackendInterface {

  public function __construct(
    private readonly string $bucket,
    private readonly string $endpoint,
    private readonly string $cacheDir,
  ) {}

  public static function enabled(): bool {
    return getenv('GS_DAM_TIGRIS') === '1'
      && (string) getenv('GS_DAM_TIGRIS_BUCKET') !== ''
      && (string) getenv('AWS_ACCESS_KEY_ID') !== '';
  }

  public function id(): string {
    return 'tigris';
  }

  public function exists(string $key): bool {
    return $this->localPath($key) !== NULL;
  }

  public function open(string $key) {
    $path = $this->localPath($key);
    return $path ? (@fopen($path, 'rb') ?: NULL) : NULL;
  }

  public function size(string $key): int {
    $path = $this->localPath($key);
    if (!$path) {
      return 0;
    }
    $size = @filesize($path);
    return $size === FALSE ? 0 : $size;
  }

  public function localPath(string $key): ?string {
    $safe = preg_replace('/[^a-zA-Z0-9._\/-]/', '', $key) ?? '';
    if ($safe === '' || str_contains($safe, '..')) {
      return NULL;
    }
    $dest = rtrim($this->cacheDir, '/') . '/' . $safe;
    if (is_file($dest)) {
      return $dest;
    }
    // Fetch is intentionally unimplemented until Lee approves a bucket.
    // Returning NULL keeps the local backend in charge.
    return NULL;
  }

  public function bucket(): string {
    return $this->bucket;
  }

  public function endpoint(): string {
    return $this->endpoint;
  }

}
