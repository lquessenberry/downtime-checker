<?php

declare(strict_types=1);

namespace Drupal\gs_digest\EventSubscriber;

use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpKernel\Event\ResponseEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Denied wiki responses must not be stored by shared caches.
 *
 * Brand sites without gs_auth still serve /wiki through gs_digest. A 403
 * there otherwise keeps Drupal's anonymous page-cache headers.
 */
final class DeniedWikiCacheSubscriber implements EventSubscriberInterface {

  public static function getSubscribedEvents(): array {
    return [
      KernelEvents::RESPONSE => ['onResponse', -120],
    ];
  }

  public function onResponse(ResponseEvent $event): void {
    if (!$event->isMainRequest() || $event->getResponse()->getStatusCode() !== 403) {
      return;
    }
    $path = '/' . ltrim($event->getRequest()->getPathInfo(), '/');
    if ($path !== '/wiki' && !str_starts_with($path, '/wiki/') && !str_starts_with($path, '/go/wiki/') && !str_starts_with($path, '/gs-wiki-front/')) {
      return;
    }
    $response = $event->getResponse();
    $response->headers->set('Cache-Control', 'private, no-store');
    $response->headers->set('Vary', 'Cookie', FALSE);
    $response->setPrivate();
    $response->setMaxAge(0);
    $response->headers->remove('ETag');
    $response->headers->remove('Last-Modified');
  }

}
