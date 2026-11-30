<?php

declare(strict_types=1);

namespace Drupal\gs_preview\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Flood\FloodInterface;
use Drupal\gs_core\Export\AppExporter;
use Drupal\gs_preview\PreviewContext;
use Drupal\gs_preview\PreviewToken;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * App preview page, token refresh, and the read-only preview API.
 *
 * The preview API (snapshot, rev) is separate from the public export and
 * JSON:API: it answers only POST from the configured app origin with a valid
 * token, builds the catalog in memory (drafts included), and is never cached
 * (Cache-Control: no-store, no ETag). It returns the same public shapes as
 * the export, so private bundles and operator fields never appear.
 */
final class PreviewController extends ControllerBase {

  /** Export files the app frame reads in preview (what gs-cms-loader uses). */
  public const FILES = ['registry', 'layers', 'groups', 'runtime', 'i18n.en', 'acknowledgement'];

  /** Layer fields the app reads from layers.json. */
  public const LAYER_FIELDS = ['key', 'legacy_key', 'name', 'group', 'color', 'swatch', 'desc', 'credit', 'credit_url', 'refresh', 'locked', 'min_tier', 'in_picker', 'weight'];

  private const FLOOD_EVENT = 'gs_preview.bad_token';
  private const FLOOD_LIMIT = 60;
  private const FLOOD_WINDOW = 300;

  public function __construct(
    private readonly PreviewToken $tokens,
    private readonly PreviewContext $context,
    private readonly AppExporter $exporter,
    private readonly FloodInterface $flood,
  ) {}

  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('gs_preview.token'),
      $container->get('gs_preview.context'),
      $container->get('gs_core.app_exporter'),
      $container->get('flood'),
    );
  }

  /**
   * The standalone App preview page.
   */
  public function page(Request $request): array {
    return [
      '#theme' => 'gs_preview_pane',
      '#mode' => 'page',
      '#app_url' => $this->context->appUrl(),
      '#attached' => [
        'library' => ['gs_preview/pane'],
        'drupalSettings' => ['gsPreview' => $this->settings(NULL)],
      ],
      '#cache' => ['max-age' => 0],
    ];
  }

  /**
   * Pane settings for drupalSettings (a fresh token for the current user).
   *
   * @param array|null $entity
   *   Edited entity: type, bundle, id, key (machine name), label.
   */
  public function settings(?array $entity): array {
    $t = $this->tokens->issue($this->currentUser());
    return [
      'appUrl' => $this->context->appUrl(),
      'appOrigin' => $this->context->appOrigin(),
      'token' => $t['token'],
      'expires' => $t['expires'],
      'ttl' => $t['ttl'],
      'pollMs' => $this->context->pollMs(),
      'tokenUrl' => \Drupal\Core\Url::fromRoute('gs_preview.token')->toString(),
      'entity' => $entity,
    ];
  }

  /**
   * POST /admin/gs/preview/token: a fresh token (session + CSRF header).
   */
  public function token(): JsonResponse {
    $t = $this->tokens->issue($this->currentUser());
    return self::noStore(new JsonResponse($t));
  }

  /**
   * POST /gs/preview/v1/snapshot: the draft catalog for the app frame.
   */
  public function snapshot(Request $request): JsonResponse {
    [$fail, $auth, $body] = $this->authorize($request);
    if ($fail) {
      return $fail;
    }
    $drafts = !is_array($body) || ($body['drafts'] ?? TRUE) !== FALSE;
    $built = $this->exporter->buildPreview($drafts);
    $files = [];
    foreach (self::FILES as $name) {
      if (isset($built['files'][$name])) {
        $files[$name] = $built['files'][$name];
      }
    }
    // The app keeps only these layer fields (gs-cms-loader.js); the rest of
    // layers.json would be ~400 KB per refresh for nothing.
    if (isset($files['layers']['items']) && is_array($files['layers']['items'])) {
      $keep = array_flip(self::LAYER_FIELDS);
      $files['layers']['items'] = array_map(static fn (array $l): array => array_intersect_key($l, $keep), $files['layers']['items']);
    }
    $json = json_encode($files, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION | JSON_THROW_ON_ERROR);
    $out = [
      'v' => 1,
      'preview' => TRUE,
      'drafts' => $drafts,
      'rev' => $this->context->rev(),
      'revision' => 'p' . substr(hash('xxh128', $json), 0, 15),
      'generated' => gmdate('Y-m-d\TH:i:s\Z'),
      'expires' => $auth['expires'],
      'files' => $files,
    ];
    return $this->cors($request, self::noStore(new JsonResponse($out)));
  }

  /**
   * POST /gs/preview/v1/rev: save counter, polled by the app frame.
   */
  public function rev(Request $request): JsonResponse {
    [$fail, $auth] = $this->authorize($request);
    if ($fail) {
      return $fail;
    }
    return $this->cors($request, self::noStore(new JsonResponse(['rev' => $this->context->rev(), 'expires' => $auth['expires']])));
  }

  /**
   * Origin + flood + token checks shared by the preview API.
   *
   * @return array{0: ?JsonResponse, 1: array, 2: mixed}
   */
  private function authorize(Request $request): array {
    $origin = (string) $request->headers->get('Origin', '');
    if ($origin === '' || strtolower($origin) !== $this->context->appOrigin()) {
      // No CORS headers: the browser hides the answer from other origins.
      return [self::noStore(new JsonResponse(['error' => 'origin'], 403)), [], NULL];
    }
    $ip = (string) $request->getClientIp();
    if (!$this->flood->isAllowed(self::FLOOD_EVENT, self::FLOOD_LIMIT, self::FLOOD_WINDOW, $ip)) {
      return [$this->cors($request, self::noStore(new JsonResponse(['error' => 'rate'], 429))), [], NULL];
    }
    $raw = trim((string) $request->getContent());
    $body = NULL;
    $token = $raw;
    if (str_starts_with($raw, '{')) {
      $body = json_decode($raw, TRUE);
      $token = is_array($body) && is_string($body['token'] ?? NULL) ? $body['token'] : '';
    }
    $check = $this->tokens->verify($token);
    if (!$check['ok']) {
      $this->flood->register(self::FLOOD_EVENT, self::FLOOD_WINDOW, $ip);
      return [$this->cors($request, self::noStore(new JsonResponse(['error' => $check['error']], 401))), [], NULL];
    }
    return [NULL, $check, $body];
  }

  private function cors(Request $request, JsonResponse $response): JsonResponse {
    $response->headers->set('Access-Control-Allow-Origin', $this->context->appOrigin());
    $response->headers->set('Vary', 'Origin');
    return $response;
  }

  public static function noStore(JsonResponse $response): JsonResponse {
    $response->headers->set('Cache-Control', 'no-store, private, max-age=0');
    $response->headers->set('Pragma', 'no-cache');
    $response->headers->set('X-Robots-Tag', 'noindex, nofollow');
    $response->headers->set('X-Content-Type-Options', 'nosniff');
    $response->headers->remove('ETag');
    return $response;
  }

}
