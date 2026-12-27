<?php

declare(strict_types=1);

namespace Drupal\gs_search;

use Drupal\gs_auth\SoftGateEvaluator;
use Drupal\gs_digest\DomainRegistry;

/**
 * Adds Drupal wrapper URLs so Astro and Cesium open the same map state as
 * /go/wiki and /go/map. Stored Meilisearch map_link values stay unchanged.
 */
final class SearchHitPresenter {

  /**
   * @param array<int, array<string, mixed>> $hits
   *
   * @return array<int, array<string, mixed>>
   */
  public static function decorate(array $hits): array {
    foreach ($hits as &$hit) {
      if (!is_array($hit)) {
        continue;
      }
      $hit['go_url'] = self::goUrl($hit);
      $hit['wiki_url'] = self::wikiUrl($hit);
    }
    unset($hit);
    return $hits;
  }

  /**
   * @param array<string, mixed> $hit
   */
  public static function goUrl(array $hit): string {
    $type = (string) ($hit['type'] ?? '');
    $slug = strtolower(trim((string) ($hit['machine_name'] ?? '')));
    if ($type === 'gs_wiki_page' && preg_match('/^[a-z0-9][a-z0-9\-]{0,160}$/', $slug)) {
      return DomainRegistry::wrapWikiUrl($slug, 'ref');
    }
    $map = trim((string) ($hit['map_link'] ?? ''));
    if ($map === '') {
      return '';
    }
    $validated = SoftGateEvaluator::validateTargetUrl($map, TRUE);
    if (!$validated) {
      return '';
    }
    $domain = strtolower(trim((string) ($hit['primary_domain'] ?? $validated['domain'])));
    if (!in_array($domain, SoftGateEvaluator::ALL_DOMAINS, TRUE)) {
      $domain = $validated['domain'];
    }
    return DomainRegistry::wrapMapUrl($validated['url'], $slug, $domain);
  }

  /**
   * @param array<string, mixed> $hit
   */
  public static function wikiUrl(array $hit): string {
    $type = (string) ($hit['type'] ?? '');
    $slug = strtolower(trim((string) ($hit['machine_name'] ?? '')));
    if ($type === 'gs_wiki_page' && preg_match('/^[a-z0-9][a-z0-9\-]{0,160}$/', $slug)) {
      return '/wiki/' . rawurlencode($slug);
    }
    return '';
  }

}
