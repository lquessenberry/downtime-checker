<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

/**
 * Serves referenced files from the CMS image, volume, or repo checkout.
 *
 * Does not copy originals. Remote demo videos stay on their existing URLs.
 */
final class LocalStorageBackend implements StorageBackendInterface {

  public function __construct(
    private readonly string $repoRoot = '',
    private readonly string $cmsRoot = '',
  ) {}

  private function repo(): string {
    return $this->repoRoot !== '' ? $this->repoRoot : \Drupal\gs_dam\StreamWrapper\DamStreamWrapper::repoRoot();
  }

  private function cms(): string {
    return $this->cmsRoot !== '' ? $this->cmsRoot : \Drupal\gs_dam\DamPaths::cmsRoot();
  }

  public function id(): string {
    return 'local';
  }

  public function resolve(array $asset): ?string {
    $path = (string) ($asset['path'] ?? '');
    if ($path === '') {
      return NULL;
    }
    $candidates = [
      $this->repo() . '/' . $path,
      $this->cms() . '/' . preg_replace('#^cms/#', '', $path),
    ];
    foreach ($candidates as $candidate) {
      if (is_file($candidate) && is_readable($candidate)) {
        return $candidate;
      }
    }
    return NULL;
  }

  public function exists(string $key): bool {
    return is_file($key);
  }

  public function open(string $key) {
    return @fopen($key, 'rb') ?: NULL;
  }

  public function size(string $key): int {
    $size = @filesize($key);
    return $size === FALSE ? 0 : $size;
  }

  public function localPath(string $key): ?string {
    return is_file($key) ? $key : NULL;
  }

}
