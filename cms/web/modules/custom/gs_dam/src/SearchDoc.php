<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

/**
 * Builds Meilisearch documents for DAM assets.
 *
 * Restricted and staff media never become public search hits.
 */
final class SearchDoc {

  /**
   * @param array<string, mixed> $asset
   * @return array<string, mixed>|null
   */
  public static function build(array $asset, bool $staffIndex = FALSE): ?array {
    if (!Policy::isSearchIndexable($asset, $staffIndex)) {
      return NULL;
    }
    $public = Policy::isPubliclyCacheable($asset);
    $title = Policy::cleanText((string) ($asset['alt'] ?: $asset['feature'] ?: $asset['sha256']));
    $domains = $asset['domains'] ?? [];
    if (!is_array($domains) || $domains === []) {
      $domains = ['globalstatus.app'];
    }
    $sha = (string) $asset['sha256'];
    return [
      'id' => 'gs_media__' . Policy::hashPrefix($sha),
      'type' => 'gs_media',
      'title' => $title,
      'summary' => Policy::cleanText((string) ($asset['credit'] ?? '')),
      'body' => implode(' ', $asset['tags'] ?? []),
      'domains' => array_values($domains),
      'primary_domain' => (string) $domains[0],
      'layer' => (string) ($asset['feature'] ?? ''),
      'page_kind' => (string) ($asset['section'] ?? ''),
      'image_path' => $public ? Policy::publicUrl($sha, 'w1280', 'webp') : '',
      'access_tier' => $public ? 'public' : 'private',
      'is_public' => $public,
      'published' => TRUE,
      'sensitivity' => !empty($asset['memorial']) ? 'memorial' : (!empty($asset['county_only']) ? 'county_only' : 'normal'),
      'kind' => (string) ($asset['kind'] ?? ''),
      'visibility' => (string) ($asset['visibility'] ?? ''),
    ];
  }

}
