<?php

declare(strict_types=1);

namespace Drupal\gs_explore\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_explore\EventLog;
use Drupal\gs_funnel\Lead\OriginGuard;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * POST /explore/event: first-party campaign events.
 */
final class EventController extends ControllerBase {

  public function __construct(private readonly EventLog $events) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_explore.events'));
  }

  public function record(Request $request): JsonResponse {
    if (!OriginGuard::allows($request->getHost(), $request->headers->get('Origin'), $request->headers->get('Referer'), $request->headers->get('Sec-Fetch-Site'))) {
      return new JsonResponse(['ok' => FALSE], 403);
    }
    $in = json_decode((string) $request->getContent(), TRUE);
    if (!is_array($in)) {
      $in = $request->request->all();
    }
    $type = (string) ($in['type'] ?? '');
    $path = (string) ($in['path'] ?? $request->headers->get('Referer') ?? '');
    $seed = (string) ($in['sid'] ?? $request->getClientIp() ?? 'anon');
    $this->events->record($type, $path, $seed, [
      'utm_source' => (string) ($in['utm_source'] ?? ''),
      'utm_medium' => (string) ($in['utm_medium'] ?? ''),
      'utm_campaign' => (string) ($in['utm_campaign'] ?? ''),
    ], (string) ($in['detail'] ?? ''));
    $r = new JsonResponse(['ok' => TRUE]);
    $r->headers->set('Cache-Control', 'no-store');
    return $r;
  }

}
