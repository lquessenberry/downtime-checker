<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

/**
 * Parses and validates gs-dam-catalog-v1 manifests and batches.
 */
final class Catalog {

  public const FORMAT = 'gs-dam-catalog-v1';

  /**
   * @return array<string, mixed>
   */
  public static function readJson(string $path): array {
    $raw = @file_get_contents($path);
    if ($raw === FALSE) {
      throw new \RuntimeException('Cannot read catalog file: ' . $path);
    }
    $data = json_decode($raw, TRUE, 512, JSON_THROW_ON_ERROR);
    if (!is_array($data)) {
      throw new \RuntimeException('Catalog JSON must be an object: ' . $path);
    }
    return $data;
  }

  /**
   * @param array<string, mixed> $manifest
   * @return list<string>
   */
  public static function batchFiles(array $manifest, string $dir): array {
    if (($manifest['format'] ?? '') !== self::FORMAT) {
      throw new \RuntimeException('Unsupported catalog format.');
    }
    $files = [];
    foreach ($manifest['batches'] ?? [] as $name) {
      $name = basename((string) $name);
      if ($name === '' || !preg_match('/^batch-[0-9]{3}\.json$/', $name)) {
        throw new \RuntimeException('Invalid batch name in manifest.');
      }
      $files[] = rtrim($dir, '/') . '/' . $name;
    }
    return $files;
  }

  /**
   * @param array<string, mixed> $batch
   * @return list<array<string, mixed>>
   */
  public static function assets(array $batch): array {
    if (($batch['format'] ?? '') !== self::FORMAT) {
      throw new \RuntimeException('Unsupported batch format.');
    }
    $out = [];
    foreach ($batch['assets'] ?? [] as $asset) {
      if (!is_array($asset)) {
        continue;
      }
      $normalized = self::normalize($asset);
      if ($normalized !== NULL) {
        $out[] = $normalized;
      }
    }
    return $out;
  }

  /**
   * @param array<string, mixed> $asset
   * @return array<string, mixed>|null
   */
  public static function normalize(array $asset): ?array {
    $sha = strtolower(trim((string) ($asset['sha256'] ?? '')));
    if (!preg_match('/^[0-9a-f]{64}$/', $sha)) {
      return NULL;
    }
    $kind = strtolower(trim((string) ($asset['kind'] ?? 'file')));
    if (!in_array($kind, ['image', 'video', 'audio', 'icon', 'font', 'document', 'file'], TRUE)) {
      $kind = 'file';
    }
    $visibility = strtolower(trim((string) ($asset['visibility'] ?? 'staff')));
    if (!in_array($visibility, ['public', 'staff', 'restricted', 'subscriber'], TRUE)) {
      $visibility = 'staff';
    }
    $path = str_replace('\\', '/', trim((string) ($asset['path'] ?? '')));
    if ($path !== '' && (str_contains($path, '..') || str_starts_with($path, '/'))) {
      return NULL;
    }
    $remote = trim((string) ($asset['remote_url'] ?? ''));
    if ($remote !== '' && !preg_match('#^https://[a-z0-9.-]+/#i', $remote)) {
      return NULL;
    }
    if ($path === '' && $remote === '') {
      return NULL;
    }
    $domains = [];
    foreach ($asset['domains'] ?? [] as $domain) {
      $d = strtolower(trim((string) $domain));
      if ($d !== '') {
        $domains[] = $d;
      }
    }
    $tags = [];
    foreach ($asset['tags'] ?? [] as $tag) {
      $t = strtolower(trim((string) $tag));
      if ($t !== '' && $t !== 'osint') {
        $tags[] = $t;
      }
    }
    $usage = [];
    foreach ($asset['usage'] ?? [] as $row) {
      if (is_array($row)) {
        $usage[] = [
          'where' => (string) ($row['where'] ?? ''),
          'role' => (string) ($row['role'] ?? ''),
        ];
      }
    }
    $focal = is_array($asset['focal'] ?? NULL) ? $asset['focal'] : [];
    return [
      'sha256' => $sha,
      'checksum_kind' => (string) ($asset['checksum_kind'] ?? 'sha256'),
      'path' => $path,
      'remote_url' => $remote,
      'kind' => $kind,
      'mime' => (string) ($asset['mime'] ?? 'application/octet-stream'),
      'bytes' => (int) ($asset['bytes'] ?? 0),
      'width' => isset($asset['width']) ? (int) $asset['width'] : NULL,
      'height' => isset($asset['height']) ? (int) $asset['height'] : NULL,
      'domains' => array_values(array_unique($domains)),
      'section' => (string) ($asset['section'] ?? 'other'),
      'feature' => (string) ($asset['feature'] ?? ''),
      'tags' => array_values(array_unique($tags)),
      'alt' => Policy::cleanText((string) ($asset['alt'] ?? '')),
      'credit' => Policy::cleanText((string) ($asset['credit'] ?? '')),
      'source' => (string) ($asset['source'] ?? ''),
      'license' => (string) ($asset['license'] ?? ''),
      'visibility' => $visibility,
      'usage' => $usage,
      'memorial' => !empty($asset['memorial']),
      'county_only' => !empty($asset['county_only']),
      'focal_x' => max(0, min(100, (int) ($focal['x'] ?? 50))),
      'focal_y' => max(0, min(100, (int) ($focal['y'] ?? 50))),
      'storage' => (string) ($asset['storage'] ?? 'reference'),
      'duplicate_of' => (string) ($asset['duplicate_of'] ?? ''),
    ];
  }

}
