<?php

declare(strict_types=1);

namespace Drupal\gs_env_login;

use Drupal\Core\PageCache\ResponsePolicy\KillSwitch;
use Drupal\Core\Session\AccountProxyInterface;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\KernelEvents;

require_once dirname(__DIR__) . '/hosts.php';

/**
 * Second lock on gated <tier>.<domain> hosts: anonymous visitors sign in.
 *
 * The Caddy front door (render-caddy.php + session-check.php) runs first and
 * also covers static files and the anonymous page cache. Other hosts, such as
 * the bare domains and the fly.dev host, are not affected on stage.
 */
final class LoginGate implements EventSubscriberInterface {

  public function __construct(
    private readonly AccountProxyInterface $currentUser,
    private readonly KillSwitch $killSwitch,
  ) {}

  public static function getSubscribedEvents(): array {
    // After authentication (300) and maintenance mode (30), before listeners
    // that answer requests themselves. The router (32) only 404s.
    return [KernelEvents::REQUEST => ['onRequest', 28]];
  }

  public function onRequest(RequestEvent $event): void {
    if (!$event->isMainRequest() || !gs_env_login_gate()) {
      return;
    }
    $request = $event->getRequest();
    $raw = (string) $request->server->get('HTTP_HOST', '');
    if (gs_env_tier() !== 'dev' && gs_env_domain_from_host($request->getHost()) === NULL && gs_env_domain_from_host($raw) === NULL) {
      return;
    }
    $this->killSwitch->trigger();
    if ($this->currentUser->isAuthenticated()) {
      return;
    }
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
   * Sign-in, password reset, one-time login links and their aggregated CSS/JS.
   * Keep in step with render-caddy.php.
   */
  public static function isOpen(string $path): bool {
    if (str_contains($path, '..')) {
      return FALSE;
    }
    if (preg_match('#^/user/(login|password|reset)(/|$)#', $path) || $path === '/favicon.ico') {
      return TRUE;
    }
    return (bool) preg_match('#^/sites/[^/]+/files/(css|js)/[^/]+$#', $path);
  }

}
