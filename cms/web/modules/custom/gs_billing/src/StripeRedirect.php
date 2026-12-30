<?php

declare(strict_types=1);

namespace Drupal\gs_billing;

use Drupal\Core\Routing\TrustedRedirectResponse;
use Drupal\Core\Url;
use Symfony\Component\HttpFoundation\Request;

/**
 * Stripe Checkout and the customer portal leave this site.
 *
 * Drupal rejects those redirects unless they are trusted, and only after the
 * destination is an HTTPS URL on checkout.stripe.com or billing.stripe.com.
 * Return URLs use the request Host header, including a local port, and ignore
 * forwarded host headers.
 */
final class StripeRedirect {

  private const HOSTS = ['checkout.stripe.com', 'billing.stripe.com'];

  private const BRANDS = [
    'globalstatus.app',
    'noglobe.app',
    'quietearth.app',
    'sdr-mesh.app',
    'globalsims.app',
    'globalhistory.app',
    'globalbiblehistory.app',
    'globalwarhistory.app',
    'globalbigfootsightings.app',
  ];

  public static function allowed(string $url): bool {
    $parts = parse_url($url);
    if (!is_array($parts)) {
      return FALSE;
    }
    $scheme = strtolower((string) ($parts['scheme'] ?? ''));
    $host = strtolower((string) ($parts['host'] ?? ''));
    if ($scheme !== 'https' || !in_array($host, self::HOSTS, TRUE)) {
      return FALSE;
    }
    if (isset($parts['user']) || isset($parts['pass'])) {
      return FALSE;
    }
    $port = $parts['port'] ?? NULL;
    return $port === NULL || (int) $port === 443;
  }

  public static function response(string $url): TrustedRedirectResponse {
    if (!self::allowed($url)) {
      throw new \InvalidArgumentException('Stripe redirect URL is not allowed.');
    }
    return new TrustedRedirectResponse($url);
  }

  /**
   * Absolute URL on the originating site, including a local port.
   */
  public static function absolute(string $path, ?Request $request = NULL): string {
    $request ??= \Drupal::request();
    $hostHeader = strtolower(trim((string) $request->headers->get('Host', '')));
    $host = $hostHeader;
    $port = NULL;
    if (preg_match('/^(.+):(\d+)$/', $hostHeader, $m) && !str_contains($m[1], ']')) {
      $host = $m[1];
      $port = (int) $m[2];
    }
    $host = trim($host, '[]');
    if (!self::allowedReturnHost($host)) {
      $host = 'globalstatus.app';
      $port = NULL;
    }
    $local = $host === 'localhost' || $host === '127.0.0.1';
    $scheme = $local && !$request->isSecure() ? 'http' : 'https';
    if ($local && $port === NULL) {
      $serverPort = (int) $request->server->get('SERVER_PORT', 0);
      if ($serverPort > 0 && !in_array($serverPort, [80, 443], TRUE)) {
        $port = $serverPort;
      }
    }
    $default = ($scheme === 'https' && ($port === NULL || $port === 443)) || ($scheme === 'http' && ($port === NULL || $port === 80));
    $authority = $host . ($default || $port === NULL ? '' : ':' . $port);
    if ($path === '' || $path[0] !== '/') {
      $path = '/' . ltrim($path, '/');
    }
    return $scheme . '://' . $authority . $path;
  }

  public static function route(string $route, array $parameters = [], array $options = []): string {
    $path = Url::fromRoute($route, $parameters, $options)->toString();
    return self::absolute($path);
  }

  private static function allowedReturnHost(string $host): bool {
    if ($host === 'localhost' || $host === '127.0.0.1') {
      return TRUE;
    }
    if (in_array($host, self::BRANDS, TRUE) || $host === 'globalstatus-cms-stage.fly.dev') {
      return TRUE;
    }
    return str_starts_with($host, 'www.') && in_array(substr($host, 4), self::BRANDS, TRUE);
  }

}
