<?php

declare(strict_types=1);

namespace Drupal\gs_auth;

/**
 * Builds same-origin and cross-domain map destinations for /go/wiki and /go/map.
 *
 * Live domains serve the Cesium app at /globe (also /app and /index.html).
 * Cross-domain hops go through the destination host's /go/map so the signed
 * soft-gate cookie is set on the host that will open the map.
 */
final class MapRedirector {

  public const CONTROL_HOSTS = [
    'globalstatus-cms-stage.fly.dev',
    'localhost',
    '127.0.0.1',
  ];

  public static function normalizeHost(string $host): string {
    $h = strtolower(preg_replace('/:\d+$/', '', trim($host)) ?? '');
    if (str_starts_with($h, 'www.')) {
      $h = substr($h, 4);
    }
    return $h;
  }

  /**
   * Tier prefix ("stage." or "dev.") when $host is a tier host of a brand.
   */
  public static function tierPrefix(string $host): string {
    $h = self::normalizeHost($host);
    return preg_match('/^((?:stage|dev)\.)(.+)$/', $h, $m) && in_array($m[2], SoftGateEvaluator::ALL_DOMAINS, TRUE) ? $m[1] : '';
  }

  /**
   * The brand domain behind a live or tier host; other hosts pass through.
   */
  public static function brandFromHost(string $host): string {
    $prefix = self::tierPrefix($host);
    return (string) substr(self::normalizeHost($host), strlen($prefix));
  }

  public static function isControlHost(string $host): bool {
    return in_array(self::normalizeHost($host), self::CONTROL_HOSTS, TRUE);
  }

  /**
   * @param array{url: string, domain: string, query: string, is_relative: bool} $target
   *
   * @return array{url: string, same_origin: bool, external: bool, map_path: string}
   */
  public static function destination(
    string $requestHost,
    array $target,
    string $domain,
    string $query,
    string $slug = '',
    string $preview = '',
    bool $stagingProxyAllDomains = TRUE,
  ): array {
    $tierPrefix = self::tierPrefix($requestHost);
    $host = self::brandFromHost($requestHost);
    $domain = strtolower(trim($domain));
    if (!in_array($domain, SoftGateEvaluator::ALL_DOMAINS, TRUE)) {
      $domain = (string) ($target['domain'] ?? 'globalstatus.app');
    }
    if (!in_array($domain, SoftGateEvaluator::ALL_DOMAINS, TRUE)) {
      $domain = 'globalstatus.app';
    }

    $isControl = self::isControlHost($host);
    $sameOrigin = !empty($target['is_relative'])
      || $domain === $host
      || ($isControl && $stagingProxyAllDomains);

    $mapPath = '/globe' . ($query !== '' ? '?' . $query : '');

    if ($sameOrigin) {
      $url = $mapPath;
      if ($isControl && $domain !== 'globalstatus.app' && $preview === '' && !preg_match('/(?:^|&)brand_preview=/i', $query)) {
        $url .= (str_contains($url, '?') ? '&' : '?') . 'brand_preview=' . rawurlencode($domain);
      }
      return [
        'url' => $url,
        'same_origin' => TRUE,
        'external' => FALSE,
        'map_path' => $mapPath,
      ];
    }

    // Cross-domain: land on the destination wrapper so gs_sg is host-scoped
    // to the map that actually opens, then that host redirects to /globe.
    // Stay in the same tier: stage.a.app hops to stage.b.app, not live.
    $destHost = $tierPrefix . $domain;
    $mapUrl = 'https://' . $domain . $mapPath;
    $q = ['u=' . rawurlencode($mapUrl)];
    if ($slug !== '' && preg_match('/^[a-z0-9][a-z0-9\-]{0,160}$/', $slug)) {
      $q[] = 'slug=' . rawurlencode($slug);
    }
    $q[] = 'domain=' . rawurlencode($domain);
    if ($preview !== '' && in_array($preview, SoftGateEvaluator::ALL_DOMAINS, TRUE)) {
      $q[] = 'brand_preview=' . rawurlencode($preview);
    }
    return [
      'url' => 'https://' . $destHost . '/go/map?' . implode('&', $q),
      'same_origin' => FALSE,
      'external' => TRUE,
      'map_path' => $mapPath,
    ];
  }

  public static function isAllowedExternalUrl(string $url): bool {
    if (!preg_match('#^https://([a-z0-9.-]+)(/.*)?$#i', $url, $m)) {
      return FALSE;
    }
    $host = self::brandFromHost($m[1]);
    return in_array($host, SoftGateEvaluator::ALL_DOMAINS, TRUE);
  }

}
