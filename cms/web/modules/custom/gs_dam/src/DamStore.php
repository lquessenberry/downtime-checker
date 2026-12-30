<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

use Drupal\Core\Database\Connection;

/**
 * Persistent DAM index. Checksums are unique; extra source paths attach as aliases.
 */
final class DamStore {

  public function __construct(
    private readonly Connection $db,
  ) {}

  /**
   * @param array<string, mixed> $asset
   * @return array{result:string,id:int}
   */
  public function upsert(array $asset): array {
    $sha = (string) $asset['sha256'];
    $existing = $this->loadByHash($sha);
    $now = time();
    $fields = [
      'sha256' => $sha,
      'checksum_kind' => (string) $asset['checksum_kind'],
      'path' => (string) $asset['path'],
      'remote_url' => (string) $asset['remote_url'],
      'kind' => (string) $asset['kind'],
      'mime' => (string) $asset['mime'],
      'bytes' => (int) $asset['bytes'],
      'width' => $asset['width'],
      'height' => $asset['height'],
      'domains' => json_encode($asset['domains'], JSON_UNESCAPED_SLASHES),
      'section' => (string) $asset['section'],
      'feature' => (string) $asset['feature'],
      'tags' => json_encode($asset['tags'], JSON_UNESCAPED_SLASHES),
      'alt' => (string) $asset['alt'],
      'credit' => (string) $asset['credit'],
      'source' => (string) $asset['source'],
      'license' => (string) $asset['license'],
      'visibility' => (string) $asset['visibility'],
      'usage_json' => json_encode($asset['usage'], JSON_UNESCAPED_SLASHES),
      'memorial' => !empty($asset['memorial']) ? 1 : 0,
      'county_only' => !empty($asset['county_only']) ? 1 : 0,
      'focal_x' => (int) $asset['focal_x'],
      'focal_y' => (int) $asset['focal_y'],
      'storage' => (string) $asset['storage'],
      'changed' => $now,
    ];
    if ($existing) {
      // A rescan rebuilds the catalog from files and fills defaults. Keep any
      // editorial value already stored, even when the scan also has a value.
      foreach (['feature', 'credit', 'alt', 'license', 'source', 'section'] as $keep) {
        if (trim((string) ($existing[$keep] ?? '')) !== '') {
          $fields[$keep] = $existing[$keep];
        }
      }
      // Duplicate files share a checksum. Keep the stored canonical path and
      // record the other path as an alias.
      if (trim((string) ($existing['path'] ?? '')) !== '') {
        $fields['path'] = $existing['path'];
      }
      $this->db->update('gs_dam_asset')->fields($fields)->condition('id', $existing['id'])->execute();
      $this->addAlias((int) $existing['id'], (string) $asset['path'], (string) $asset['remote_url']);
      $this->mergeUsage((int) $existing['id'], $asset['usage']);
      return ['result' => 'updated', 'id' => (int) $existing['id']];
    }
    $fields['created'] = $now;
    $fields['media_id'] = 0;
    $fields['file_id'] = 0;
    $id = (int) $this->db->insert('gs_dam_asset')->fields($fields)->execute();
    $this->addAlias($id, (string) $asset['path'], (string) $asset['remote_url']);
    return ['result' => 'created', 'id' => $id];
  }

  public function addAlias(int $id, string $path, string $remote): void {
    $key = $path !== '' ? $path : $remote;
    if ($key === '') {
      return;
    }
    $this->db->merge('gs_dam_alias')
      ->keys(['asset_id' => $id, 'source_key' => $key])
      ->fields(['path' => $path, 'remote_url' => $remote])
      ->execute();
  }

  /**
   * @param list<array{where:string,role:string}> $usage
   */
  public function mergeUsage(int $id, array $usage): void {
    $row = $this->load($id);
    if (!$row) {
      return;
    }
    $current = json_decode((string) $row['usage_json'], TRUE) ?: [];
    $seen = [];
    $merged = [];
    foreach (array_merge($current, $usage) as $item) {
      $k = ($item['where'] ?? '') . '|' . ($item['role'] ?? '');
      if ($k === '|' || isset($seen[$k])) {
        continue;
      }
      $seen[$k] = TRUE;
      $merged[] = ['where' => (string) ($item['where'] ?? ''), 'role' => (string) ($item['role'] ?? '')];
    }
    $this->db->update('gs_dam_asset')->fields(['usage_json' => json_encode($merged, JSON_UNESCAPED_SLASHES)])->condition('id', $id)->execute();
  }

  public function setMedia(int $id, int $mediaId, int $fileId): void {
    $this->db->update('gs_dam_asset')->fields([
      'media_id' => $mediaId,
      'file_id' => $fileId,
    ])->condition('id', $id)->execute();
  }

  /**
   * @return array<string, mixed>|null
   */
  public function load(int $id): ?array {
    $row = $this->db->select('gs_dam_asset', 'a')->fields('a')->condition('id', $id)->execute()->fetchAssoc();
    return $row ? $this->decode($row) : NULL;
  }

  /**
   * @return array<string, mixed>|null
   */
  public function loadByHash(string $sha256): ?array {
    $row = $this->db->select('gs_dam_asset', 'a')->fields('a')->condition('sha256', strtolower($sha256))->execute()->fetchAssoc();
    return $row ? $this->decode($row) : NULL;
  }

  /**
   * @return array<string, mixed>|null
   */
  public function loadByPrefix(string $prefix): ?array {
    $prefix = strtolower($prefix);
    if (!preg_match('/^[0-9a-f]{16}$/', $prefix)) {
      return NULL;
    }
    $row = $this->db->select('gs_dam_asset', 'a')
      ->fields('a')
      ->condition('sha256', $prefix . '%', 'LIKE')
      ->range(0, 1)
      ->execute()
      ->fetchAssoc();
    return $row ? $this->decode($row) : NULL;
  }

  /**
   * @param array<string, mixed> $filters
   * @return list<array<string, mixed>>
   */
  public function query(array $filters = [], int $limit = 60, int $offset = 0): array {
    $q = $this->db->select('gs_dam_asset', 'a')->fields('a');
    if (!empty($filters['kind'])) {
      $q->condition('kind', (string) $filters['kind']);
    }
    if (!empty($filters['section'])) {
      $q->condition('section', (string) $filters['section']);
    }
    if (!empty($filters['visibility'])) {
      $q->condition('visibility', (string) $filters['visibility']);
    }
    if (!empty($filters['domain'])) {
      $q->condition('domains', '%"' . $this->db->escapeLike((string) $filters['domain']) . '"%', 'LIKE');
    }
    if (!empty($filters['q'])) {
      $like = '%' . $this->db->escapeLike((string) $filters['q']) . '%';
      $or = $q->orConditionGroup()
        ->condition('alt', $like, 'LIKE')
        ->condition('credit', $like, 'LIKE')
        ->condition('path', $like, 'LIKE')
        ->condition('tags', $like, 'LIKE')
        ->condition('feature', $like, 'LIKE');
      $q->condition($or);
    }
    if (!empty($filters['public_only'])) {
      $q->condition('visibility', 'public');
    }
    $q->orderBy('changed', 'DESC')->range($offset, $limit);
    $out = [];
    foreach ($q->execute() as $row) {
      $out[] = $this->decode((array) $row);
    }
    return $out;
  }

  /**
   * @param array<string, mixed> $filters
   */
  public function count(array $filters = []): int {
    $q = $this->db->select('gs_dam_asset', 'a');
    $q->addExpression('COUNT(*)');
    if (!empty($filters['public_only'])) {
      $q->condition('visibility', 'public');
    }
    if (!empty($filters['visibility'])) {
      $q->condition('visibility', (string) $filters['visibility']);
    }
    return (int) $q->execute()->fetchField();
  }

  /**
   * @return array<string, int>
   */
  public function stats(): array {
    $out = ['total' => $this->count()];
    foreach (['public', 'staff', 'restricted', 'subscriber'] as $vis) {
      $out[$vis] = $this->count(['visibility' => $vis]);
    }
    return $out;
  }

  /**
   * Pick a public hero for a domain + section, with landing fallbacks.
   *
   * @return array<string, mixed>|null
   */
  public function pickHero(string $domain, string $section): ?array {
    $rows = $this->query([
      'public_only' => TRUE,
      'domain' => $domain,
      'section' => $section,
    ], 12);
    foreach ($rows as $row) {
      if (in_array($row['kind'], ['image', 'icon'], TRUE)) {
        return $row;
      }
    }
    $fallback = $this->query(['public_only' => TRUE, 'domain' => $domain, 'section' => 'landing'], 8);
    foreach ($fallback as $row) {
      if ($row['kind'] === 'image') {
        return $row;
      }
    }
    return NULL;
  }

  /**
   * @return list<array<string, mixed>>
   */
  public function aliases(int $id): array {
    $out = [];
    foreach ($this->db->select('gs_dam_alias', 'a')->fields('a')->condition('asset_id', $id)->execute() as $row) {
      $out[] = (array) $row;
    }
    return $out;
  }

  /**
   * @param array<string, mixed> $row
   * @return array<string, mixed>
   */
  private function decode(array $row): array {
    $row['domains'] = json_decode((string) ($row['domains'] ?? '[]'), TRUE) ?: [];
    $row['tags'] = json_decode((string) ($row['tags'] ?? '[]'), TRUE) ?: [];
    $row['usage'] = json_decode((string) ($row['usage_json'] ?? '[]'), TRUE) ?: [];
    $row['memorial'] = !empty($row['memorial']);
    $row['county_only'] = !empty($row['county_only']);
    return $row;
  }

}
