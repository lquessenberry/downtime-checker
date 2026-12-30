<?php

declare(strict_types=1);

namespace Drupal\gs_auth\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Routing\TrustedRedirectResponse;
use Drupal\gs_auth\MapRedirector;
use Drupal\gs_auth\PrivateResponseHeaders;
use Drupal\gs_auth\SoftGateEvaluator;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Drupal wrapper routes for wiki map links (/go/wiki/{slug}, /go/map)
 * and the server-evaluated soft-gate decision endpoint (/gs-auth/soft-gate).
 */
final class MapWrapperController extends ControllerBase {

  public function __construct(
    private readonly SoftGateEvaluator $evaluator,
    private readonly EntityTypeManagerInterface $etm,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self(
      $container->get('gs_auth.soft_gate'),
      $container->get('entity_type.manager'),
    );
  }

  /**
   * GET /go/wiki/{slug}
   *
   * Resolves a wiki page's globe link (by ?ref= index, ?kind=link|ref, or
   * validated ?u=), checks Drupal permissions/layer rules via a signed
   * short-lived HttpOnly cookie (gs_sg), and redirects immediately to the
   * same Cesium view with splash=0&welcome=0.
   */
  public function wiki(string $slug, Request $request): Response {
    $node = $this->loadWikiNode($slug);
    $control = $this->controlPlaneWiki($slug);
    if (!$node && !$control) {
      return new Response('Wiki page not found.', 404, ['Cache-Control' => PrivateResponseHeaders::CACHE_CONTROL, 'Vary' => 'Cookie']);
    }
    $nid = $node ? (int) $node->id() : (int) ($control['nid'] ?? 0);
    $audience = $node && $node->hasField('field_audience') ? (string) $node->get('field_audience')->value : (string) ($control['audience'] ?? '');
    if (!\Drupal\gs_digest\WikiAccess::canView(['nid' => $nid, 'audience' => $audience, 'slug' => $slug])) {
      return new Response('Access denied.', 403, ['Cache-Control' => PrivateResponseHeaders::CACHE_CONTROL, 'Vary' => 'Cookie']);
    }

    $chosenRaw = '';
    $chosenDomain = '';
    $explicitUrl = trim((string) $request->query->get('u', ''));
    $kind = (string) $request->query->get('kind', '');
    $refIdx = max(0, (int) $request->query->get('ref', 0));

    $mapRefs = $node ? $this->loadWikiMapRefs((int) $node->id(), $slug) : [];
    $globeLinks = [];
    if ($node && $node->hasField('field_globe_links')) {
      foreach ($node->get('field_globe_links')->getValue() as $item) {
        if (!empty($item['uri'])) {
          $globeLinks[] = (string) $item['uri'];
        }
      }
    }
    // Brand databases often lack the canonical wiki page and its map links.
    // The brand wiki itself is rendered from the control-plane database.
    if ($control && (!$mapRefs || !array_filter(array_column($mapRefs, 'url'))) && empty($globeLinks)) {
      $mapRefs = $control['refs'];
      $globeLinks = $control['links'];
    }

    if ($explicitUrl !== '') {
      $validated = SoftGateEvaluator::validateTargetUrl($explicitUrl, TRUE);
      if (!$validated) {
        return new Response('Invalid map target URL.', 400, ['Cache-Control' => PrivateResponseHeaders::CACHE_CONTROL, 'Vary' => 'Cookie']);
      }
      $chosenRaw = $validated['url'];
      $chosenDomain = $validated['domain'];
    }
    elseif ($kind === 'link' && isset($globeLinks[$refIdx])) {
      $chosenRaw = $globeLinks[$refIdx];
    }
    elseif ($kind === 'ref' && isset($mapRefs[$refIdx])) {
      $chosenRaw = $mapRefs[$refIdx]['url'];
      $chosenDomain = $mapRefs[$refIdx]['domain'];
    }
    elseif (isset($mapRefs[$refIdx])) {
      $chosenRaw = $mapRefs[$refIdx]['url'];
      $chosenDomain = $mapRefs[$refIdx]['domain'];
    }
    elseif (isset($globeLinks[$refIdx])) {
      $chosenRaw = $globeLinks[$refIdx];
    }
    elseif (!empty($mapRefs)) {
      $chosenRaw = $mapRefs[0]['url'];
      $chosenDomain = $mapRefs[0]['domain'];
    }
    elseif (!empty($globeLinks)) {
      $chosenRaw = $globeLinks[0];
    }

    if ($chosenRaw === '') {
      return new Response('No map link configured for this wiki page.', 404, ['Cache-Control' => PrivateResponseHeaders::CACHE_CONTROL, 'Vary' => 'Cookie']);
    }

    $target = SoftGateEvaluator::validateTargetUrl($chosenRaw, TRUE);
    if (!$target) {
      return new Response('Invalid map target URL.', 400, ['Cache-Control' => PrivateResponseHeaders::CACHE_CONTROL, 'Vary' => 'Cookie']);
    }
    if ($chosenDomain === '') {
      $chosenDomain = $target['domain'];
    }

    // Collect layer keys from BOTH the URL query and referenced gs_layer nodes.
    $layers = SoftGateEvaluator::extractLayersFromQuery($target['query']);
    if ($node && $node->hasField('field_layers')) {
      foreach ($node->get('field_layers')->referencedEntities() as $layerNode) {
        if ($layerNode->hasField('field_machine_name')) {
          $mn = trim((string) $layerNode->get('field_machine_name')->value);
          if ($mn !== '') {
            $layers[] = $mn;
          }
        }
        if ($layerNode->hasField('field_legacy_key')) {
          $lk = trim((string) $layerNode->get('field_legacy_key')->value);
          if ($lk !== '') {
            $layers[] = $lk;
          }
        }
      }
    }
    $layers = array_values(array_unique(array_filter($layers)));

    $preview = strtolower(trim((string) $request->query->get('brand_preview', '')));
    if (!in_array($preview, SoftGateEvaluator::ALL_DOMAINS, TRUE)) {
      $preview = '';
    }

    return $this->redirectWithSoftGate($request, $target, $chosenDomain, $slug, $layers, $preview);
  }

  /**
   * GET /go/map?u=<globe_url>
   *
   * Generic validated wrapper for news/wiki map links (strict 9-domain allowlist).
   */
  public function map(Request $request): Response {
    $raw = trim((string) $request->query->get('u', ''));
    $target = SoftGateEvaluator::validateTargetUrl($raw, TRUE);
    if (!$target) {
      return new Response('Invalid map target URL.', 400, ['Cache-Control' => PrivateResponseHeaders::CACHE_CONTROL, 'Vary' => 'Cookie']);
    }
    $slug = trim((string) $request->query->get('slug', ''));
    if ($slug !== '' && !preg_match('/^[a-z0-9][a-z0-9\-]{0,160}$/', $slug)) {
      $slug = '';
    }
    $domain = strtolower(trim((string) $request->query->get('domain', '')));
    if (!in_array($domain, SoftGateEvaluator::ALL_DOMAINS, TRUE)) {
      $domain = $target['domain'];
    }
    $preview = strtolower(trim((string) $request->query->get('brand_preview', '')));
    if (!in_array($preview, SoftGateEvaluator::ALL_DOMAINS, TRUE)) {
      $preview = '';
    }
    $layers = SoftGateEvaluator::extractLayersFromQuery($target['query']);
    return $this->redirectWithSoftGate($request, $target, $domain, $slug, $layers, $preview);
  }

  /**
   * GET /gs-auth/soft-gate
   *
   * Server-side decision endpoint called by globe-nav.js on /globe.
   * Re-evaluates the visitor's live Drupal session + signed gs_sg cookie.
   */
  public function softGate(Request $request): JsonResponse {
    $rawCookie = (string) $request->cookies->get(SoftGateEvaluator::COOKIE, '');
    $ctx = $rawCookie !== '' ? $this->evaluator->verifyCookie($rawCookie) : NULL;
    if (!$ctx) {
      $ctx = [
        'src' => 'direct',
        'slug' => '',
        'domain' => $this->requestDomain($request),
        'layers' => [],
        'dest' => '/globe',
      ];
    }
    $decision = $this->evaluator->evaluate($this->currentUser(), $ctx);
    return new JsonResponse($decision, 200, [
      'Cache-Control' => PrivateResponseHeaders::CACHE_CONTROL,
      'Vary' => 'Cookie',
      'X-Robots-Tag' => 'noindex',
    ]);
  }

  /**
   * Builds the safe redirect + signed HttpOnly gs_sg cookie.
   */
  private function redirectWithSoftGate(
    Request $request,
    array $target,
    string $domain,
    string $slug,
    array $layers,
    string $preview,
  ): Response {
    $cfg = $this->evaluator->configData();
    $query = SoftGateEvaluator::withDirectQueryParams($target['query']);
    if ($preview !== '' && !preg_match('/(?:^|&)brand_preview=/i', $query)) {
      $query .= '&brand_preview=' . rawurlencode($preview);
    }

    $built = MapRedirector::destination(
      $request->getHost(),
      $target,
      $domain,
      $query,
      $slug,
      $preview,
      !empty($cfg['staging_proxy_all_domains']),
    );
    $dest = $built['url'];
    if (!empty($built['external']) && !MapRedirector::isAllowedExternalUrl($dest)) {
      return new Response('Invalid map target URL.', 400, [
        'Cache-Control' => PrivateResponseHeaders::CACHE_CONTROL,
        'Vary' => 'Cookie',
      ]);
    }

    $cookieVal = $this->evaluator->signCookie([
      'src' => 'wiki',
      'slug' => $slug,
      'domain' => $domain,
      'layers' => $layers,
      'dest' => $built['map_path'],
    ]);

    $headers = [
      'Cache-Control' => PrivateResponseHeaders::CACHE_CONTROL,
      'X-Robots-Tag' => 'noindex',
      'Referrer-Policy' => 'strict-origin-when-cross-origin',
      'Vary' => 'Cookie',
    ];
    // Drupal rejects absolute RedirectResponse unless it is trusted.
    // Cross-brand hops stay on the nine-domain allowlist checked above.
    $response = !empty($built['external'])
      ? new TrustedRedirectResponse($dest, 302, $headers)
      : new RedirectResponse($dest, 302, $headers);
    $secure = $request->isSecure() || $request->headers->get('X-Forwarded-Proto') === 'https';
    $response->headers->setCookie(Cookie::create(
      SoftGateEvaluator::COOKIE,
      $cookieVal,
      time() + SoftGateEvaluator::COOKIE_TTL,
      '/',
      NULL,
      $secure,
      TRUE,
      FALSE,
      Cookie::SAMESITE_LAX
    ));
    return $response;
  }

  private function loadWikiNode(string $slug) {
    $storage = $this->etm->getStorage('node');
    $fields = [];
    try {
      $fields = \Drupal::service('entity_field.manager')->getFieldStorageDefinitions('node');
    }
    catch (\Throwable) {
    }
    if (isset($fields['field_machine_name']) && $this->etm->getStorage('node_type')->load('gs_wiki_page')) {
      try {
        $ids = $storage->getQuery()
          ->accessCheck(FALSE)
          ->condition('type', 'gs_wiki_page')
          ->condition('status', 1)
          ->condition('field_machine_name', $slug)
          ->range(0, 1)
          ->execute();
        if ($ids) {
          return $storage->load((int) reset($ids));
        }
      }
      catch (\Throwable) {
      }
    }
    // Brand wiki pages are often addressed by path alias, including aliases
    // that are not exactly /wiki/{slug}.
    try {
      $aliasStorage = $this->etm->getStorage('path_alias');
      $aliasIds = $aliasStorage->getQuery()
        ->accessCheck(FALSE)
        ->condition('alias', ['/wiki/' . $slug, '/' . $slug, '/wiki/' . $slug . '/'], 'IN')
        ->range(0, 5)
        ->execute();
      foreach ($aliasStorage->loadMultiple($aliasIds) as $alias) {
        if ($alias && preg_match('#/node/(\d+)$#', (string) $alias->getPath(), $m)) {
          $node = $storage->load((int) $m[1]);
          if ($node && $node->bundle() === 'gs_wiki_page' && $node->isPublished()) {
            return $node;
          }
        }
      }
    }
    catch (\Throwable) {
    }
    return NULL;
  }

  /**
   * Canonical wiki page and map links from the control-plane database.
   *
   * @return array{nid: int, refs: array<int, array{url: string, domain: string}>, links: string[]}|null
   */
  private function controlPlaneWiki(string $slug): ?array {
    if (!\Drupal::hasService('gs_digest.reader')) {
      return NULL;
    }
    try {
      $reader = \Drupal::service('gs_digest.reader');
      $page = $reader->loadWikiPage($slug);
      if (!$page) {
        return NULL;
      }
      $refs = [];
      foreach ($reader->fetchWikiReferences((int) $page['nid'], $slug) as $row) {
        $refs[] = [
          'url' => trim((string) ($row['globe_url'] ?? '')),
          'domain' => trim((string) ($row['app_domain'] ?? '')),
        ];
      }
      $links = [];
      foreach ($page['globe_links'] ?? [] as $link) {
        if (!empty($link['uri'])) {
          $links[] = (string) $link['uri'];
        }
      }
      return [
        'nid' => (int) $page['nid'],
        'audience' => (string) ($page['audience'] ?? ''),
        'refs' => $refs,
        'links' => $links,
      ];
    }
    catch (\Throwable) {
      return NULL;
    }
  }

  /**
   * @return array<int, array{url: string, domain: string}>
   */
  private function loadWikiMapRefs(int $nid, string $slug): array {
    $out = [];
    try {
      $storage = $this->etm->getStorage('node');
      $q = $storage->getQuery()
        ->accessCheck(FALSE)
        ->condition('type', 'gs_wiki_reference')
        ->condition('status', 1)
        ->sort('nid', 'ASC');
      $or = $q->orConditionGroup()
        ->condition('field_wiki_page', $nid)
        ->condition('field_wiki_slug', $slug);
      $ids = $q->condition($or)->execute();
      if (!$ids) {
        return [];
      }
      // Match the wiki page order (ControlPlaneReader::fetchWikiReferences):
      // field_sort_delta (missing = 0), then node id.
      $refs = [];
      foreach ($storage->loadMultiple($ids) as $ref) {
        $delta = 0;
        if ($ref->hasField('field_sort_delta') && !$ref->get('field_sort_delta')->isEmpty()) {
          $delta = (int) $ref->get('field_sort_delta')->value;
        }
        $refs[] = [$delta, (int) $ref->id(), $ref];
      }
      usort($refs, static fn(array $a, array $b): int => [$a[0], $a[1]] <=> [$b[0], $b[1]]);
      foreach ($refs as [, , $ref]) {
        $url = $ref->hasField('field_globe_url') ? trim((string) ($ref->get('field_globe_url')->uri ?? '')) : '';
        if ($url === '') {
          // The wiki page skips empty links but still counts them in ?ref=,
          // so keep the slot to keep indexes aligned.
          $out[] = ['url' => '', 'domain' => ''];
          continue;
        }
        $domain = '';
        if ($ref->hasField('field_app_domain') && ($term = $ref->get('field_app_domain')->entity)) {
          $domain = strtolower(trim((string) ($term->hasField('field_domain_host') ? $term->get('field_domain_host')->value : '')));
        }
        $out[] = ['url' => $url, 'domain' => $domain];
      }
    }
    catch (\Throwable) {
      return [];
    }
    return $out;
  }

  private function requestDomain(Request $request): string {
    $host = strtolower($request->getHost());
    if (MapRedirector::tierPrefix($host) !== '') {
      $host = MapRedirector::brandFromHost($host);
    }
    if (in_array($host, SoftGateEvaluator::ALL_DOMAINS, TRUE)) {
      return $host;
    }
    return 'globalstatus.app';
  }

}
