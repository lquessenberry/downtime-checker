<?php

declare(strict_types=1);

namespace Drupal\gs_dev_login;

use Drupal\Core\Session\AccountProxyInterface;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Dev sandbox only: anonymous visitors must sign in with a Drupal account.
 *
 * Loaded only by settings.local.php in the dev image (dev/settings.dev.php).
 * Stage and production never load it.
 */
final class DevLoginSubscriber implements EventSubscriberInterface {

  public function __construct(private readonly AccountProxyInterface $currentUser) {}

  public static function getSubscribedEvents(): array {
    // Before the router (32) and authentication, after maintenance mode.
    return [KernelEvents::REQUEST => ['onRequest', 31]];
  }

  public function onRequest(RequestEvent $event): void {
    if (!$event->isMainRequest() || $this->currentUser->isAuthenticated()) {
      return;
    }
    $request = $event->getRequest();
    $path = '/' . ltrim(rawurldecode($request->getPathInfo()), '/');
    if (self::isOpen($path)) {
      return;
    }
    $dest = $request->getRequestUri();
    $login = $request->getBaseUrl() . '/user/login';
    if (in_array($request->getMethod(), ['GET', 'HEAD'], TRUE) && $dest !== '/' && !str_starts_with($dest, '/user/login')) {
      $login .= '?destination=' . rawurlencode($dest);
    }
    $response = new RedirectResponse($login, 302);
    $response->headers->set('Cache-Control', 'private, no-store');
    $event->setResponse($response);
  }

  /**
   * Paths anonymous visitors may still reach: sign-in, password reset and
   * one-time login links, and the CSS/JS/fonts those pages need.
   */
  public static function isOpen(string $path): bool {
    if (preg_match('#^/user/(login|password|reset)(/|$)#', $path)) {
      return TRUE;
    }
    if ($path === '/healthz.php') {
      return TRUE;
    }
    // The App preview frame reads the token-checked preview API without cookies.
    if (in_array($path, ['/gs/preview/v1/snapshot', '/gs/preview/v1/rev'], TRUE)) {
      return TRUE;
    }
    // Module/theme pictures and data (e.g. gs_web_app assets) stay behind login.
    if (preg_match('#^/(modules|themes)/.*\.(json|geojson|webp|png|jpe?g|gif|avif|svg|mp4|webm|mp3)$#i', $path)) {
      return FALSE;
    }
    if (preg_match('#^/(core|modules|themes|libraries)/#', $path)
      && preg_match('#\.(css|js|mjs|map|woff2?|ttf|otf|eot|svg|png|gif|ico)$#i', $path)) {
      return TRUE;
    }
    return (bool) preg_match('#^/sites/[^/]+/files/(css|js)/#', $path);
  }

}
