<?php

declare(strict_types=1);

namespace Drupal\gs_digest\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_digest\ControlPlaneReader;
use Drupal\gs_digest\DigestStore;
use Drupal\gs_digest\DomainRegistry;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * HMAC-authenticated digest ingest and read-only JSON feeds.
 */
final class DigestApiController extends ControllerBase {

  private const MAX_BODY = 2097152;

  public function __construct(
    private readonly DigestStore $store,
    private readonly ControlPlaneReader $reader,
  ) {}

  public static function create(ContainerInterface $container): static {
    return new static($container->get('gs_digest.store'), $container->get('gs_digest.reader'));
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
    foreach ($items as $item) {
      if (!is_array($item)) {
        $results[] = ['result' => 'rejected', 'error' => 'item must be object'];
        continue;
      }
      $results[] = $this->store->ingestUpdate($item);
    }
    return self::json(['ok' => TRUE, 'count' => count($results), 'results' => $results]);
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

}
