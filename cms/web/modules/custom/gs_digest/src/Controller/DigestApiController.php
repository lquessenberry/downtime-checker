<?php

declare(strict_types=1);

namespace Drupal\gs_digest\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_digest\ControlPlaneReader;
use Drupal\gs_digest\DigestCronService;
use Drupal\gs_digest\DigestStore;
use Drupal\gs_digest\DomainRegistry;
use Drupal\gs_digest\WikiReferenceStore;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * HMAC-authenticated digest ingest, cron trigger, status, and read-only JSON feeds.
 */
final class DigestApiController extends ControllerBase {

  private const MAX_BODY = 6291456;

  public function __construct(
    private readonly DigestStore $store,
    private readonly ControlPlaneReader $reader,
    private readonly DigestCronService $cron,
    private readonly WikiReferenceStore $refStore,
  ) {}

  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('gs_digest.store'),
      $container->get('gs_digest.reader'),
      $container->get('gs_digest.cron'),
      $container->get('gs_digest.wiki_ref_store'),
    );
  }

  private static function json(array $data, int $status = 200): JsonResponse {
    $r = new JsonResponse($data, $status);
    $r->headers->set('Cache-Control', 'no-store');
    $r->headers->set('X-Robots-Tag', 'noindex');
    return $r;
  }

  private static function secret(): string {
    $env = getenv('FEATURE_DROP_INGEST_SECRET');
    if (is_string($env) && trim($env) !== '') {
      return trim($env);
    }
    $private = getenv('DRUPAL_PRIVATE_PATH') ?: '/data/private';
    $file = rtrim($private, '/') . '/feature-drop-ingest.secret';
    return is_readable($file) ? trim((string) file_get_contents($file)) : '';
  }

  private static function verifyHmac(string $body, string $header, string $secret): bool {
    if ($secret === '' || $header === '') {
      return FALSE;
    }
    return hash_equals('sha256=' . hash_hmac('sha256', $body, $secret), trim($header));
  }

  public function ingest(Request $request): JsonResponse {
    if (!DomainRegistry::isControlPlane()) {
      return self::json(['error' => 'ingest is control-plane only'], 403);
    }
    $secret = self::secret();
    if ($secret === '') {
      return self::json(['error' => 'ingest secret not configured'], 503);
    }
    $body = (string) $request->getContent();
    if (strlen($body) > self::MAX_BODY) {
      return self::json(['error' => 'payload too large'], 413);
    }
    if (!self::verifyHmac($body, (string) $request->headers->get('X-GS-Signature', ''), $secret)) {
      return self::json(['error' => 'bad signature'], 401);
    }
    $payload = json_decode($body, TRUE);
    if (!is_array($payload)) {
      return self::json(['error' => 'invalid JSON'], 400);
    }
    $items = isset($payload['items']) && is_array($payload['items']) ? $payload['items'] : [$payload];
    $results = [];
    $queued = 0;
    foreach ($items as $item) {
      if (!is_array($item)) {
        $results[] = ['result' => 'rejected', 'error' => 'item must be object'];
        continue;
      }
      try {
        $results[] = $this->store->ingestUpdate($item);
      }
      catch (\Throwable $e) {
        $this->cron->enqueueRetry($item, $e->getMessage());
        $queued++;
        $results[] = ['result' => 'queued_retry', 'signal_id' => $item['signal_id'] ?? NULL, 'error' => $e->getMessage()];
      }
    }
    return self::json(['ok' => TRUE, 'count' => count($results), 'queued_retry' => $queued, 'results' => $results]);
  }

  /**
   * POST /api/digest/cron (HMAC-signed): wakes auto-stopped CMS staging, drains
   * retry queues, reconciles stored feature drops, and finalizes past CT days.
   */
  public function runCron(Request $request): JsonResponse {
    if (!DomainRegistry::isControlPlane()) {
      return self::json(['error' => 'cron is control-plane only'], 403);
    }
    $secret = self::secret();
    if ($secret === '') {
      return self::json(['error' => 'ingest secret not configured'], 503);
    }
    $body = (string) $request->getContent();
    if (!self::verifyHmac($body, (string) $request->headers->get('X-GS-Signature', ''), $secret)) {
      return self::json(['error' => 'bad signature'], 401);
    }
    $report = $this->cron->runAll(TRUE);
    $funnel = NULL;
    if (\Drupal::hasService('gs_funnel.processor')) {
      try {
        $funnel = \Drupal::service('gs_funnel.processor')->processDue(\Drupal::time()->getRequestTime(), 50);
      }
      catch (\Throwable $e) {
        \Drupal::logger('gs_funnel')->error('Welcome email run from digest cron failed: @m', ['@m' => $e->getMessage()]);
        $funnel = ['error' => 'funnel_cron_failed'];
      }
    }
    $ma = NULL;
    if (\Drupal::moduleHandler()->moduleExists('gs_ma')) {
      $ma = \Drupal\gs_ma\Hook\MaHooks::runBatches(40);
    }
    return self::json(['ok' => TRUE, 'report' => $report, 'funnel' => $funnel, 'ma' => $ma, 'sent' => FALSE]);
  }

  public function status(): JsonResponse {
    return self::json([
      'ok' => TRUE,
      'cron' => DomainRegistry::isControlPlane() ? $this->cron->status() : NULL,
      'counts' => $this->reader->digestCountsByDomain(),
    ]);
  }

  public function newsFeed(Request $request): JsonResponse {
    $hostDomain = DomainRegistry::domainFromHost($request->getHost());
    $qDomain = strtolower(trim((string) $request->query->get('domain', '')));
    $domain = $hostDomain ?? (DomainRegistry::isValidDomain($qDomain) ? $qDomain : NULL);
    return self::json([
      'domain' => $domain,
      'counts' => $this->reader->digestCountsByDomain(),
      'digests' => $this->reader->listDigests($domain, 200),
    ]);
  }

  public function wikiFeed(Request $request): JsonResponse {
    $hostDomain = DomainRegistry::domainFromHost($request->getHost());
    $qDomain = strtolower(trim((string) $request->query->get('domain', '')));
    $domain = $hostDomain ?? (DomainRegistry::isValidDomain($qDomain) ? $qDomain : NULL);
    return self::json([
      'domain' => $domain,
      'counts' => $this->reader->wikiCountsByDomain(),
      'entries' => $this->reader->listWikiPages($domain, 'app_reference', NULL, NULL, 500),
    ]);
  }


  /**
   * POST /api/digest/references/list (HMAC-signed): returns published wiki pages
   * with globe_links and existing gs_wiki_reference capture status.
   */
  public function referencesList(Request $request): JsonResponse {
    if (!DomainRegistry::isControlPlane()) {
      return self::json(['error' => 'references API is control-plane only'], 403);
    }
    $secret = self::secret();
    if ($secret === '') {
      return self::json(['error' => 'ingest secret not configured'], 503);
    }
    $body = (string) $request->getContent();
    if (!self::verifyHmac($body, (string) $request->headers->get('X-GS-Signature', ''), $secret)) {
      return self::json(['error' => 'bad signature'], 401);
    }
    $payload = json_decode($body, TRUE);
    $includePyrateradio = is_array($payload) ? (bool) ($payload['include_pyrateradio'] ?? TRUE) : TRUE;
    $limit = is_array($payload) ? (int) ($payload['limit'] ?? 1000) : 1000;
    return self::json([
      'ok' => TRUE,
      'pages' => $this->reader->listWikiPagesForReferences($includePyrateradio, $limit),
    ]);
  }

  /**
   * POST /api/digest/references/sync (HMAC-signed): syncs gs_wiki_reference rows
   * and applies optional globe URL fixes (respects field_editorial_locked).
   */
  public function referencesSync(Request $request): JsonResponse {
    if (!DomainRegistry::isControlPlane()) {
      return self::json(['error' => 'references API is control-plane only'], 403);
    }
    $secret = self::secret();
    if ($secret === '') {
      return self::json(['error' => 'ingest secret not configured'], 503);
    }
    $body = (string) $request->getContent();
    if (strlen($body) > self::MAX_BODY) {
      return self::json(['error' => 'payload too large'], 413);
    }
    if (!self::verifyHmac($body, (string) $request->headers->get('X-GS-Signature', ''), $secret)) {
      return self::json(['error' => 'bad signature'], 401);
    }
    $payload = json_decode($body, TRUE);
    if (!is_array($payload)) {
      return self::json(['error' => 'invalid JSON'], 400);
    }
    $fixResults = [];
    foreach (($payload['url_fixes'] ?? []) as $fix) {
      if (!is_array($fix)) {
        continue;
      }
      $fixResults[] = $this->refStore->applyWikiGlobeUrlFix(
        (string) ($fix['slug'] ?? ''),
        (string) ($fix['old_url'] ?? ''),
        (string) ($fix['new_url'] ?? ''),
        (string) ($fix['title'] ?? ''),
      );
    }
    $refResults = [];
    foreach (($payload['references'] ?? []) as $ref) {
      if (!is_array($ref)) {
        continue;
      }
      $refResults[] = $this->refStore->upsertWikiReference(
        $ref,
        NULL,
        (string) ($ref['alt'] ?? ''),
        (string) ($ref['status'] ?? ''),
        (string) ($ref['error'] ?? ''),
        (string) ($ref['sha256'] ?? ''),
        (string) ($ref['capture_key'] ?? ''),
        (string) ($ref['capture_url'] ?? ''),
      );
    }
    return self::json([
      'ok' => TRUE,
      'url_fixes' => count($fixResults),
      'references' => count($refResults),
      'fix_results' => $fixResults,
      'ref_results' => $refResults,
    ]);
  }

  /**
   * POST /api/digest/references/upload (HMAC-signed): saves one deduplicated
   * WebP/PNG screenshot under public://wiki-refs/ and attaches it to every
   * referenced gs_wiki_reference entity (respects field_editorial_locked).
   */
  public function referencesUpload(Request $request): JsonResponse {
    if (!DomainRegistry::isControlPlane()) {
      return self::json(['error' => 'references API is control-plane only'], 403);
    }
    $secret = self::secret();
    if ($secret === '') {
      return self::json(['error' => 'ingest secret not configured'], 503);
    }
    $body = (string) $request->getContent();
    if (strlen($body) > self::MAX_BODY) {
      return self::json(['error' => 'payload too large'], 413);
    }
    if (!self::verifyHmac($body, (string) $request->headers->get('X-GS-Signature', ''), $secret)) {
      return self::json(['error' => 'bad signature'], 401);
    }
    $payload = json_decode($body, TRUE);
    if (!is_array($payload)) {
      return self::json(['error' => 'invalid JSON'], 400);
    }
    try {
      $res = $this->refStore->uploadReferenceCapture($payload);
      return self::json($res);
    }
    catch (\InvalidArgumentException $e) {
      return self::json(['error' => $e->getMessage()], 400);
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_digest')->error('Reference upload failed: @msg', ['@msg' => $e->getMessage()]);
      return self::json(['error' => $e->getMessage()], 500);
    }
  }

}
