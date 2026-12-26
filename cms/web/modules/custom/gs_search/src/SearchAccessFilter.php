<?php

declare(strict_types=1);

namespace Drupal\gs_search;

use Drupal\Core\Session\AccountProxyInterface;

/**
 * Query-time access enforcement for Meilisearch searches.
 *
 * Anonymous visitors ALWAYS see only published, public-tier documents.
 * Private / subscriber-only / held / unpublished items are never exposed
 * through public search.
 */
final class SearchAccessFilter {

  public function __construct(
    private readonly AccountProxyInterface $currentUser,
  ) {}

  /**
   * Returns allowed access tiers for the current user.
   *
   * @return string[]
   */
  public function allowedTiers(): array {
    if ($this->currentUser->isAnonymous()) {
      return ['public'];
    }
    $roles = $this->currentUser->getRoles();
    if (in_array('administrator', $roles, TRUE) || $this->currentUser->hasPermission('view gs_search status')) {
      return ['public', 'account', 'supporter', 'subscriber', 'private'];
    }
    $tiers = ['public', 'account'];
    if (in_array('supporter', $roles, TRUE)) {
      $tiers[] = 'supporter';
    }
    if (in_array('subscriber', $roles, TRUE) || in_array('pro', $roles, TRUE)) {
      $tiers[] = 'supporter';
      $tiers[] = 'subscriber';
    }
    return $tiers;
  }

  /**
   * Builds a Meilisearch filter array combining access policy and user filters.
   *
   * @param array<string, string|null> $req
   *   Optional domain, type, layer, page_kind, sensitivity, lat/lon/radius_km.
   *
   * @return string[]
   */
  public function buildFilter(array $req = []): array {
    $filters = [];
    $isStaff = in_array('private', $this->allowedTiers(), TRUE);

    if (!$isStaff) {
      $filters[] = 'published = true';
      $filters[] = 'is_public = true';
    }

    $tierExpr = implode(', ', array_map(static fn ($t) => '"' . $t . '"', $this->allowedTiers()));
    $filters[] = 'access_tier IN [' . $tierExpr . ']';

    if (!empty($req['domain'])) {
      $d = $this->sanitize($req['domain']);
      $filters[] = 'domains = "' . $d . '"';
    }
    if (!empty($req['type'])) {
      $t = $this->sanitize($req['type']);
      $filters[] = 'type = "' . $t . '"';
    }
    if (!empty($req['layer'])) {
      $l = $this->sanitize($req['layer']);
      $filters[] = 'layer = "' . $l . '"';
    }
    if (!empty($req['page_kind'])) {
      $pk = $this->sanitize($req['page_kind']);
      $filters[] = 'page_kind = "' . $pk . '"';
    }
    if (isset($req['lat'], $req['lon']) && is_numeric($req['lat']) && is_numeric($req['lon'])) {
      $lat = (float) $req['lat'];
      $lon = (float) $req['lon'];
      $radiusKm = isset($req['radius_km']) && is_numeric($req['radius_km']) ? max(1.0, min(5000.0, (float) $req['radius_km'])) : 250.0;
      $radiusM = (int) round($radiusKm * 1000);
      $filters[] = sprintf('_geoRadius(%F, %F, %d)', $lat, $lon, $radiusM);
    }

    return $filters;
  }

  private function sanitize(string $value): string {
    return preg_replace('/[^a-zA-Z0-9._:-]/', '', $value) ?? '';
  }

}
