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
   * Supports:
   * - domain, type, layer, page_kind
   * - radius search: lat, lon, radius_km -> _geoRadius(lat, lon, meters)
   * - viewport search: (north, south, east, west) or bbox="west,south,east,north"
   *   -> _geoBoundingBox([north, east], [south, west]), splitting cleanly into
   *   two ORed boxes when crossing the International Date Line (west > east).
   *
   * Note: Meilisearch treats array entries as top-level AND clauses, so the
   * date-line OR is wrapped in parentheses to ensure access/published filters
   * apply equally to both hemispheres.
   *
   * @param array<string, mixed> $req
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
      $d = $this->sanitize((string) $req['domain']);
      if ($d !== '') {
        $filters[] = 'domains = "' . $d . '"';
      }
    }
    if (!empty($req['type'])) {
      $t = $this->sanitize((string) $req['type']);
      $filters[] = 'type = "' . $t . '"';
    }
    if (!empty($req['layer'])) {
      $l = $this->sanitize((string) $req['layer']);
      $filters[] = 'layer = "' . $l . '"';
    }
    if (!empty($req['page_kind'])) {
      $pk = $this->sanitize((string) $req['page_kind']);
      $filters[] = 'page_kind = "' . $pk . '"';
    }

    // Viewport bounding box search (takes priority when supplied; can coexist
    // with radius search if both are passed).
    $bboxFilter = $this->buildBoundingBoxFilter($req);
    if ($bboxFilter !== NULL) {
      $filters[] = $bboxFilter;
    }

    // Radius search (preserved).
    if (isset($req['lat'], $req['lon']) && is_numeric($req['lat']) && is_numeric($req['lon'])) {
      $lat = (float) $req['lat'];
      $lon = (float) $req['lon'];
      if (is_finite($lat) && is_finite($lon) && abs($lat) <= 90.0 && abs($lon) <= 180.0) {
        $radiusKm = isset($req['radius_km']) && is_numeric($req['radius_km'])
          ? max(1.0, min(5000.0, (float) $req['radius_km']))
          : 250.0;
        $radiusM = (int) round($radiusKm * 1000);
        $filters[] = sprintf('_geoRadius(%F, %F, %d)', $lat, $lon, $radiusM);
      }
    }

    return $filters;
  }

  /**
   * Builds a Meilisearch _geoBoundingBox filter from bbox or north/south/east/west.
   *
   * Accepts:
   * - $req['bbox'] = "west,south,east,north" (standard GeoJSON / Cesium order)
   * - OR explicit $req['north'], $req['south'], $req['east'], $req['west']
   *
   * Handles antimeridian (date line) crossings where west > east by returning
   * an explicitly grouped OR across [-180, east] and [west, 180].
   *
   * @param array<string, mixed> $req
   */
  public function buildBoundingBoxFilter(array $req): ?string {
    $north = NULL;
    $south = NULL;
    $east = NULL;
    $west = NULL;

    if (!empty($req['bbox']) && is_string($req['bbox'])) {
      $parts = array_map('trim', explode(',', $req['bbox']));
      if (count($parts) === 4 && count(array_filter($parts, 'is_numeric')) === 4) {
        $west = (float) $parts[0];
        $south = (float) $parts[1];
        $east = (float) $parts[2];
        $north = (float) $parts[3];
      }
    }
    elseif (
      isset($req['north'], $req['south'], $req['east'], $req['west'])
      && is_numeric($req['north']) && is_numeric($req['south'])
      && is_numeric($req['east']) && is_numeric($req['west'])
    ) {
      $north = (float) $req['north'];
      $south = (float) $req['south'];
      $east = (float) $req['east'];
      $west = (float) $req['west'];
    }

    if ($north === NULL || $south === NULL || $east === NULL || $west === NULL) {
      return NULL;
    }
    if (!is_finite($north) || !is_finite($south) || !is_finite($east) || !is_finite($west)) {
      return NULL;
    }

    // Clamp latitudes to valid range and normalize inverted north/south.
    $north = max(-90.0, min(90.0, $north));
    $south = max(-90.0, min(90.0, $south));
    if ($south > $north) {
      [$south, $north] = [$north, $south];
    }

    // Full-world longitude span: cover [-180, 180] within the latitude band.
    if (($east - $west) >= 360.0) {
      return sprintf('_geoBoundingBox([%F, %F], [%F, %F])', $north, 180.0, $south, -180.0);
    }

    // Normalize longitudes into [-180, 180].
    $west = $this->normalizeLon($west);
    $east = $this->normalizeLon($east);

    // Date-line crossing: e.g. west=170, east=-170 -> [170, 180] OR [-180, -170].
    if ($west > $east) {
      return sprintf(
        '(_geoBoundingBox([%F, %F], [%F, %F]) OR _geoBoundingBox([%F, %F], [%F, %F]))',
        $north, 180.0, $south, $west,
        $north, $east, $south, -180.0
      );
    }

    // Standard Meilisearch order: [[topRightLat, topRightLng], [bottomLeftLat, bottomLeftLng]]
    return sprintf('_geoBoundingBox([%F, %F], [%F, %F])', $north, $east, $south, $west);
  }

  private function normalizeLon(float $lon): float {
    // Preserve exact +180 and -180 endpoints cleanly.
    if ($lon === 180.0 || $lon === -180.0) {
      return $lon;
    }
    $n = fmod($lon + 180.0, 360.0);
    if ($n < 0.0) {
      $n += 360.0;
    }
    return $n - 180.0;
  }

  /**
   * Defense-in-depth: drop hits that fail visibility or domain rules even if
   * Meilisearch returned them. Domain filtering is marketing segmentation, not
   * a brand block: when no domain is requested, every allowed domain stays.
   *
   * @param array<int, array<string, mixed>> $hits
   *
   * @return array<int, array<string, mixed>>
   */
  public function filterHits(array $hits, string $domain = ''): array {
    $staff = in_array('private', $this->allowedTiers(), TRUE);
    $allowed = $this->allowedTiers();
    $domain = strtolower(trim($domain));
    $out = [];
    foreach ($hits as $hit) {
      if (!is_array($hit)) {
        continue;
      }
      if (!$staff) {
        if (empty($hit['published']) || empty($hit['is_public'])) {
          continue;
        }
        $tier = (string) ($hit['access_tier'] ?? '');
        if ($tier === '' || !in_array($tier, $allowed, TRUE)) {
          continue;
        }
      }
      if ($domain !== '') {
        $domains = $hit['domains'] ?? [];
        if (!is_array($domains) || !in_array($domain, $domains, TRUE)) {
          continue;
        }
      }
      $out[] = $hit;
    }
    return $out;
  }

  /**
   * Live and tier (stage./dev.) hosts default to their own domain when the
   * client omitted domain=.
   * Staging control hosts keep the unscoped search unless the client asks.
   */
  public static function domainFromRequest(?string $requested, string $host): string {
    $requested = strtolower(trim((string) $requested));
    if ($requested !== '' && in_array($requested, SearchDocumentBuilder::ALL_DOMAINS, TRUE)) {
      return $requested;
    }
    $h = strtolower(preg_replace('/:\d+$/', '', trim($host)) ?? '');
    // stage.<domain> and dev.<domain> are scoped like the live brand host.
    $h = preg_replace('/^(?:www|stage|dev)\./', '', $h) ?? $h;
    if (in_array($h, SearchDocumentBuilder::ALL_DOMAINS, TRUE)) {
      return $h;
    }
    return '';
  }

  private function sanitize(string $value): string {
    return preg_replace('/[^a-zA-Z0-9._:-]/', '', $value) ?? '';
  }

}
