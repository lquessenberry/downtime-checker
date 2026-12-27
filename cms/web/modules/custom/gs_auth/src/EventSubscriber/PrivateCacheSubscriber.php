<?php

declare(strict_types=1);

namespace Drupal\gs_auth\EventSubscriber;

use Drupal\Core\PageCache\ResponsePolicy\KillSwitch;
use Drupal\gs_auth\MapRedirector;
use Drupal\gs_auth\PrivateResponseHeaders;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Event\ResponseEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Keeps login, /start, map wrappers, and search off shared caches.
 */
final class PrivateCacheSubscriber implements EventSubscriberInterface {

  public function __construct(
    private readonly KillSwitch $pageCacheKillSwitch,
  ) {}

  public static function getSubscribedEvents(): array {
    return [
      KernelEvents::REQUEST => ['onRequest', 300],
      KernelEvents::RESPONSE => ['onResponse', -100],
    ];
  }

  public function onRequest(RequestEvent $event): void {
    if (!$event->isMainRequest()) {
      return;
    }
    $path = $event->getRequest()->getPathInfo();
    $wiki = $path === '/wiki' || str_starts_with($path, '/wiki/') || str_starts_with($path, '/go/wiki/');
    if (($wiki || MapRedirector::isControlHost($event->getRequest()->getHost())) && PrivateResponseHeaders::matches($path)) {
      $this->pageCacheKillSwitch->trigger();
    }
  }

  public function onResponse(ResponseEvent $event): void {
    if (!$event->isMainRequest()) {
      return;
    }
    $path = $event->getRequest()->getPathInfo();
    $wiki = $path === '/wiki' || str_starts_with($path, '/wiki/') || str_starts_with($path, '/go/wiki/');
    if ((!$wiki && !MapRedirector::isControlHost($event->getRequest()->getHost())) || !PrivateResponseHeaders::matches($path)) {
      return;
    }
    $response = $event->getResponse();
    $response->headers->set('Cache-Control', PrivateResponseHeaders::CACHE_CONTROL);
    $response->headers->set('Vary', 'Cookie', FALSE);
    $response->setPrivate();
    $response->setMaxAge(0);
    $response->headers->remove('ETag');
    $response->headers->remove('Last-Modified');
  }

}
