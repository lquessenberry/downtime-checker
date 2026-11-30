<?php

declare(strict_types=1);

namespace Drupal\gs_core\EventSubscriber;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\gs_core\Export\ExportScheduler;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\ResponseEvent;
use Symfony\Component\HttpKernel\Event\TerminateEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * CORS for the public read paths, and the post-response export trigger.
 *
 * CORS: only GET/HEAD/OPTIONS, only on /jsonapi and /api/v1, only for the
 * origins in gs_core.settings:cors.allowed_origins (the globalstatus hosts).
 * No credentials: the API is public and read-only.
 */
final class AppExportSubscriber implements EventSubscriberInterface {

  public function __construct(
    private readonly ConfigFactoryInterface $configFactory,
    private readonly ExportScheduler $scheduler,
  ) {}

  public static function getSubscribedEvents(): array {
    return [
      KernelEvents::REQUEST => ['onRequest', 250],
      KernelEvents::RESPONSE => ['onResponse', -10],
      KernelEvents::TERMINATE => ['onTerminate', 0],
    ];
  }

  private static function isApiPath(string $path): bool {
    return str_starts_with($path, '/jsonapi') || str_starts_with($path, '/api/v1/');
  }

  private function allowedOrigin(?string $origin): ?string {
    if (!$origin) {
      return NULL;
    }
    $allowed = (array) ($this->configFactory->get('gs_core.settings')->get('cors.allowed_origins') ?? []);
    return in_array($origin, $allowed, TRUE) ? $origin : NULL;
  }

  /**
   * Answers CORS preflight before routing (JSON:API has no OPTIONS routes).
   */
  public function onRequest(RequestEvent $event): void {
    $request = $event->getRequest();
    if ($request->getMethod() !== 'OPTIONS' || !self::isApiPath($request->getPathInfo())) {
      return;
    }
    $origin = $this->allowedOrigin($request->headers->get('Origin'));
    $response = new Response('', $origin ? 204 : 403);
    if ($origin) {
      $this->corsHeaders($response, $origin);
      $response->headers->set('Access-Control-Max-Age', '86400');
    }
    $event->setResponse($response);
  }

  public function onResponse(ResponseEvent $event): void {
    $request = $event->getRequest();
    if (!self::isApiPath($request->getPathInfo())) {
      return;
    }
    $response = $event->getResponse();
    $response->setVary(array_unique(array_merge($response->getVary(), ['Origin'])));
    if ($origin = $this->allowedOrigin($request->headers->get('Origin'))) {
      $this->corsHeaders($response, $origin);
    }
  }

  private function corsHeaders(Response $response, string $origin): void {
    $response->headers->set('Access-Control-Allow-Origin', $origin);
    $response->headers->set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    $response->headers->set('Access-Control-Allow-Headers', 'Accept, If-None-Match, Content-Type');
    $response->headers->set('Access-Control-Expose-Headers', 'ETag, Content-Length');
  }

  /**
   * After the response is on its way: run a due, debounced export.
   */
  public function onTerminate(TerminateEvent $event): void {
    if ($this->scheduler->dueIn() === 0) {
      $this->scheduler->processQueue();
    }
  }

}
