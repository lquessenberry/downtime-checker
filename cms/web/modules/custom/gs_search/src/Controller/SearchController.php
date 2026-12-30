<?php

declare(strict_types=1);

namespace Drupal\gs_search\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Flood\FloodInterface;
use Drupal\Core\Site\Settings;
use Drupal\gs_search\MeiliClient;
use Drupal\gs_search\SearchAccessFilter;
use Drupal\gs_search\SearchHitPresenter;
use Drupal\gs_search\SearchIndexer;
use Drupal\gs_search\SearchLimits;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Search API and staff status dashboard for Meilisearch.
 *
 * All queries are routed server-side through Drupal so Meilisearch stays
 * private on Fly 6PN and access/sensitivity filters are always enforced.
 * No Meilisearch keys are ever returned to the browser.
 */
final class SearchController extends ControllerBase {

  public function __construct(
    private readonly MeiliClient $client,
    private readonly SearchAccessFilter $accessFilter,
    private readonly SearchIndexer $indexer,
    private readonly FloodInterface $flood,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self(
      $container->get('gs_search.meili_client'),
      $container->get('gs_search.access_filter'),
      $container->get('gs_search.indexer'),
      $container->get('flood'),
    );
  }

  public function search(Request $request): JsonResponse {
    if (!$this->client->isConfigured()) {
      return new JsonResponse(['error' => 'Search service is not configured.'], 503);
    }
    $floodId = 'h:' . substr(hash('sha256', Settings::getHashSalt() . gmdate('Y-m-d') . '|' . (string) $request->getClientIp()), 0, 32);
    if (!$this->flood->isAllowed(SearchLimits::FLOOD_NAME, SearchLimits::FLOOD_LIMIT, SearchLimits::FLOOD_WINDOW, $floodId)) {
      $limited = new JsonResponse(['error' => 'Too many search requests. Please try again shortly.'], 429);
      $limited->headers->set('Cache-Control', 'private, no-store');
      $limited->headers->set('Retry-After', (string) SearchLimits::FLOOD_WINDOW);
      return $limited;
    }
    $this->flood->register(SearchLimits::FLOOD_NAME, SearchLimits::FLOOD_WINDOW, $floodId);
    $q = SearchLimits::normalizeQuery((string) $request->query->get('q', ''));
    if (SearchLimits::queryTooLong($q)) {
      $tooLong = new JsonResponse(['error' => 'Search query is too long.'], 400);
      $tooLong->headers->set('Cache-Control', 'private, no-store');
      return $tooLong;
    }
    $limit = max(1, min(100, (int) $request->query->get('limit', 20)));
    $offset = max(0, (int) $request->query->get('offset', 0));
    $index = $request->query->get('index') === 'site_pages'
      ? SearchIndexer::INDEX_SITE_PAGES
      : SearchIndexer::INDEX_CONTENT;

    $domain = SearchAccessFilter::domainFromRequest(
      $request->query->get('domain') !== NULL ? (string) $request->query->get('domain') : NULL,
      $request->getHost(),
    );
    $reqParams = [
      'domain' => $domain !== '' ? $domain : NULL,
      'type' => $request->query->get('type'),
      'layer' => $request->query->get('layer'),
      'page_kind' => $request->query->get('page_kind'),
      'lat' => $request->query->get('lat'),
      'lon' => $request->query->get('lon'),
      'radius_km' => $request->query->get('radius_km'),
      'bbox' => $request->query->get('bbox'),
      'north' => $request->query->get('north'),
      'south' => $request->query->get('south'),
      'east' => $request->query->get('east'),
      'west' => $request->query->get('west'),
    ];

    $filters = $this->accessFilter->buildFilter($reqParams);

    $payload = [
      'q' => $q,
      'limit' => $limit,
      'offset' => $offset,
      'filter' => $filters,
      'attributesToCrop' => ['summary:160', 'body:220'],
      'attributesToHighlight' => ['title', 'summary', 'scripture_ref'],
      'facets' => ['domains', 'type', 'layer'],
    ];

    // Optional geo sort when radius center is provided (keeps default relevance
    // ranking otherwise).
    if (isset($reqParams['lat'], $reqParams['lon']) && is_numeric($reqParams['lat']) && is_numeric($reqParams['lon']) && $request->query->get('sort') === 'distance') {
      $payload['sort'] = [sprintf('_geoPoint(%F, %F):asc', (float) $reqParams['lat'], (float) $reqParams['lon'])];
    }

    $res = $this->client->search($index, $payload);

    if (!$res['ok']) {
      return new JsonResponse(['error' => 'Search query failed.'], 502);
    }

    $hits = $this->accessFilter->filterHits($res['data']['hits'] ?? [], $domain);
    $hits = SearchHitPresenter::decorate($hits);

    $response = new JsonResponse([
      'query' => $q,
      'index' => $index,
      'hits' => $hits,
      'estimatedTotalHits' => $res['data']['estimatedTotalHits'] ?? 0,
      'processingTimeMs' => $res['data']['processingTimeMs'] ?? 0,
      'facets' => $res['data']['facetDistribution'] ?? [],
      'tiers_applied' => $this->accessFilter->allowedTiers(),
      'bbox_applied' => $this->accessFilter->buildBoundingBoxFilter($reqParams) !== NULL,
      'domain_applied' => $domain,
      'contract' => 'gs-search-v1',
    ]);
    $response->headers->set('Cache-Control', 'private, no-store');
    $response->headers->set('Vary', 'Cookie');
    return $response;
  }

  public function stats(): JsonResponse {
    return new JsonResponse($this->indexer->verify());
  }

  public function statusPage(): array {
    $v = $this->indexer->verify();
    $rows = [];
    foreach ($v['drupal_by_type'] as $type => $cnt) {
      $m = $v['meili_facets']['type'][$type] ?? 0;
      $rows[] = [$type, (string) $cnt, (string) $m];
    }
    $domainRows = [];
    foreach (($v['meili_facets']['domains'] ?? []) as $d => $cnt) {
      $domainRows[] = [$d, (string) $cnt];
    }
    return [
      '#type' => 'container',
      'summary' => [
        '#markup' => '<p><strong>Meilisearch health:</strong> ' . Html::escape((string) ($v['health']['status'] ?? 'unreachable'))
          . ' &middot; <strong>Drupal total:</strong> ' . (int) $v['drupal_total']
          . ' &middot; <strong>Meilisearch gs_content:</strong> ' . (int) ($v['meili_total'] ?? 0)
          . ' &middot; <strong>Meilisearch gs_site_pages:</strong> ' . (int) ($v['meili_site_pages'] ?? 0)
          . ' &middot; <strong>Queue pending:</strong> ' . (int) $v['queue_pending'] . '</p>',
      ],
      'types' => [
        '#type' => 'table',
        '#header' => ['Entity Bundle', 'Drupal Count', 'Meilisearch Count'],
        '#rows' => $rows,
        '#empty' => 'No entities indexed yet.',
      ],
      'domains' => [
        '#type' => 'table',
        '#header' => ['Domain', 'Meilisearch Docs'],
        '#rows' => $domainRows,
        '#empty' => 'No domains indexed yet.',
      ],
    ];
  }

}
