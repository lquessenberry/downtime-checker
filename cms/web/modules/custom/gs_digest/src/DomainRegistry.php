<?php

declare(strict_types=1);

namespace Drupal\gs_digest;

use Drupal\Core\Site\Settings;

/**
 * Canonical 9-domain registry, host resolution, and verified map-link.js URL builder.
 *
 * Verified deep-link parameters (identical in globalstatus/map-link.js and noglobe/map-link.js):
 *   lat, lon  camera position in degrees
 *   z         camera height in meters
 *   hd, pt    heading / pitch in degrees (optional)
 *   on        comma-separated layer keys (bare = builtin, x: = extra, c: = cams, f: = feed)
 * Additional deep-link parameters:
 *   flat=1|0  show or hide flat-earth projection button (noglobe.app)
 *   sim=<id>  passive simulator auto-open (globalsims.app / globalstatus.app)
 *   sdr=<id>  passive RF map layer auto-open (hfspots, repeaters, rfcov — never hardware radio)
 *   pin=<str> pin card auto-open inside an enabled extra layer
 */
final class DomainRegistry {

  public const DOMAINS = [
    'globalstatus.app' => [
      'slug' => 'globalstatus',
      'label' => 'Global Status',
      'short' => 'Global Status',
      'brand' => 'globalstatus',
      'map_mode' => 'globe',
      'fly_host' => 'gsapp-globalstatus.fly.dev',
      'staging_globe' => '/globe',
      'tagline' => 'Live global situational globe, weather, aviation, outages, and infrastructure layers.',
    ],
    'noglobe.app' => [
      'slug' => 'noglobe',
      'label' => 'No Globe',
      'short' => 'No Globe',
      'brand' => 'globalstatus',
      'map_mode' => 'flat_map',
      'fly_host' => 'gsapp-noglobe.fly.dev',
      'staging_globe' => NULL,
      'tagline' => 'Flat-earth azimuthal map view, sky dome, flight paths, and observation board.',
    ],
    'quietearth.app' => [
      'slug' => 'quietearth',
      'label' => 'Quiet Earth',
      'short' => 'Quiet Earth',
      'brand' => 'quietearth',
      'map_mode' => 'globe',
      'fly_host' => 'gsapp-quietearth.fly.dev',
      'staging_globe' => NULL,
      'tagline' => 'Hard-edged monitoring, threat layers, resilient radio notes, and simulation tools.',
    ],
    'sdr-mesh.app' => [
      'slug' => 'sdr-mesh',
      'label' => 'SDR Mesh',
      'short' => 'SDR Mesh',
      'brand' => 'globalstatus',
      'map_mode' => 'globe',
      'fly_host' => 'gsapp-sdrmesh.fly.dev',
      'staging_globe' => NULL,
      'tagline' => 'Software-defined radio receivers, spectrum monitoring, and internet-relayed mesh maps.',
    ],
    'globalsims.app' => [
      'slug' => 'globalsims',
      'label' => 'Global Sims',
      'short' => 'Global Sims',
      'brand' => 'quietearth',
      'map_mode' => 'globe',
      'fly_host' => 'gsapp-sims.fly.dev',
      'staging_globe' => NULL,
      'tagline' => 'Interactive schematic hazard, weather, seismic, and scenario simulations.',
    ],
    'globalhistory.app' => [
      'slug' => 'globalhistory',
      'label' => 'Global History',
      'short' => 'Global History',
      'brand' => 'globalstatus',
      'map_mode' => 'globe',
      'fly_host' => 'gsapp-history.fly.dev',
      'staging_globe' => NULL,
      'tagline' => 'Historical empires, trade routes, archaeological sites, and timeline layers.',
    ],
    'globalbiblehistory.app' => [
      'slug' => 'globalbiblehistory',
      'label' => 'Global Bible History',
      'short' => 'Bible History',
      'brand' => 'globalstatus',
      'map_mode' => 'globe',
      'fly_host' => 'gsapp-bible.fly.dev',
      'staging_globe' => NULL,
      'tagline' => 'Biblical geography, ancient kingdoms, tribe migrations, church history, and timeline layers.',
    ],
    'globalwarhistory.app' => [
      'slug' => 'globalwarhistory',
      'label' => 'Global War History',
      'short' => 'War History',
      'brand' => 'globalstatus',
      'map_mode' => 'globe',
      'fly_host' => 'gsapp-war.fly.dev',
      'staging_globe' => NULL,
      'tagline' => 'Military campaigns, historic battlefields, naval engagements, and treaty boundaries.',
    ],
    'globalbigfootsightings.app' => [
      'slug' => 'globalbigfootsightings',
      'label' => 'Global Bigfoot Sightings',
      'short' => 'Bigfoot Sightings',
      'brand' => 'globalstatus',
      'map_mode' => 'globe',
      'fly_host' => 'gsapp-bigfoot.fly.dev',
      'staging_globe' => NULL,
      'tagline' => 'Field reports, habitat regions, sightings map, and community observation board.',
    ],
  ];

  public const ENTRY_TYPES = [
    'person' => 'Person',
    'organization' => 'Organization',
    'object' => 'Object / Artifact',
    'concept' => 'Concept',
    'action' => 'Action',
    'event' => 'Event',
    'place' => 'Place',
    'layer' => 'Layer',
    'feature' => 'Feature',
    'reference' => 'Reference',
  ];

  public static function isValidDomain(string $domain): bool {
    return isset(self::DOMAINS[strtolower(trim($domain))]);
  }

  public static function info(string $domain): ?array {
    $d = strtolower(trim($domain));
    return self::DOMAINS[$d] ?? NULL;
  }

  public static function isControlPlane(): bool {
    try {
      $fallback = \Drupal::getContainer()->getParameter('site.path') === 'sites/default';
    }
    catch (\Throwable) {
      $fallback = TRUE;
    }
    return (bool) Settings::get('gs_apps_control_plane', $fallback);
  }

  /**
   * Resolves a domain from a Host header (supports Fly hostnames and the www,
   * stage and dev prefixes).
   * Returns NULL for the staging control-plane host unless a brand is matched.
   */
  public static function domainFromHost(string $host): ?string {
    $h = strtolower(preg_replace('/:\d+$/', '', trim($host)) ?? '');
    if (preg_match('/^(?:stage|dev)\.(.+)$/', $h, $m)) {
      return isset(self::DOMAINS[$m[1]]) ? $m[1] : NULL;
    }
    if (str_starts_with($h, 'www.')) {
      $h = substr($h, 4);
    }
    if (isset(self::DOMAINS[$h])) {
      return $h;
    }
    foreach (self::DOMAINS as $domain => $meta) {
      if (($meta['fly_host'] ?? '') === $h) {
        return $domain;
      }
    }
    return NULL;
  }

  public static function isStagingControlHost(string $host): bool {
    $h = strtolower(preg_replace('/:\d+$/', '', trim($host)) ?? '');
    return in_array($h, ['globalstatus-cms-stage.fly.dev', 'localhost', '127.0.0.1'], TRUE);
  }

  /**
   * Builds a verified map-link.js deep link for any of the 9 domains.
   *
   * @return array{url: string, staging_url: ?string, precision: string, label: string}
   */
  public static function buildGlobeLink(
    string $domain,
    ?float $lat = NULL,
    ?float $lon = NULL,
    ?int $z = NULL,
    array $layersOn = [],
    ?string $label = NULL,
  ): array {
    $meta = self::DOMAINS[$domain] ?? self::DOMAINS['globalstatus.app'];
    $params = [];
    $hasCoords = $lat !== NULL && $lon !== NULL && $lat >= -90 && $lat <= 90 && $lon >= -180 && $lon <= 180;
    $hasLayers = !empty($layersOn);
    if ($meta['map_mode'] === 'flat_map') {
      $params['flat'] = '1';
    }
    if ($hasCoords) {
      $params['lat'] = number_format(round($lat, 4), 4, '.', '');
      $params['lon'] = number_format(round($lon, 4), 4, '.', '');
      $params['z'] = (string) max(100, min(80000000, $z ?? 1800000));
    }
    if ($hasLayers) {
      $clean = [];
      foreach ($layersOn as $tok) {
        $tok = trim((string) $tok);
        if (preg_match('/^(?:[xcf]:)?[a-z0-9][a-z0-9_\-]{0,80}$/i', $tok)) {
          $clean[] = $tok;
        }
      }
      if ($clean) {
        sort($clean);
        $params['on'] = implode(',', array_unique($clean));
      }
    }
    $params['splash'] = '0';
    $params['welcome'] = '0';
    $qs = [];
    foreach ($params as $k => $v) {
      $qs[] = $k . '=' . $v;
    }
    $query = $qs ? ('?' . implode('&', $qs)) : '';
    $url = 'https://' . $domain . '/globe' . $query;
    $stagingUrl = ($domain === 'globalstatus.app') ? ('/globe' . $query) : NULL;
    if ($hasCoords && $hasLayers) {
      $precision = 'camera_and_layer';
    }
    elseif ($hasLayers) {
      $precision = 'layer_only';
    }
    elseif ($hasCoords) {
      $precision = 'camera_only';
    }
    else {
      $precision = 'app_root_fallback';
    }
    return [
      'url' => $url,
      'staging_url' => $stagingUrl,
      'precision' => $precision,
      'label' => $label ?: ('Open on ' . $meta['label'] . ($meta['map_mode'] === 'flat_map' ? ' (flat map)' : ' globe')),
    ];
  }

  /**
   * Ensure a globe/map URL carries splash=0&welcome=0 without duplicating params.
   *
   * Rewrites relative /globe links and known 9-domain root or /globe links;
   * leaves unrelated URLs untouched and keeps raw values like on=x:a,x:b intact.
   */
  public static function withDirectMapParams(string $uri): string {
    $uri = trim($uri);
    if ($uri === '') {
      return '';
    }
    $fragment = '';
    $hashPos = strpos($uri, '#');
    if ($hashPos !== FALSE) {
      $fragment = substr($uri, $hashPos);
      $uri = substr($uri, 0, $hashPos);
    }
    $query = '';
    $qPos = strpos($uri, '?');
    if ($qPos !== FALSE) {
      $query = substr($uri, $qPos + 1);
      $uri = substr($uri, 0, $qPos);
    }

    $isGlobe = FALSE;
    if (preg_match('#^/globe/?$#i', $uri)) {
      $isGlobe = TRUE;
    }
    elseif (preg_match('#^https://([a-z0-9-]+\.app)(?:/(?:globe/?)?)?$#i', $uri, $m)) {
      $dom = strtolower($m[1]);
      if (self::isValidDomain($dom)) {
        $uri = 'https://' . $dom . '/globe';
        $isGlobe = TRUE;
      }
    }
    if (!$isGlobe) {
      return $uri . ($query !== '' ? ('?' . $query) : '') . $fragment;
    }

    $parts = [];
    $hasSplash = FALSE;
    $hasWelcome = FALSE;
    if ($query !== '') {
      foreach (explode('&', $query) as $pair) {
        if ($pair === '') {
          continue;
        }
        $eq = strpos($pair, '=');
        $key = strtolower($eq === FALSE ? $pair : substr($pair, 0, $eq));
        $val = $eq === FALSE ? '' : substr($pair, $eq + 1);
        if ($key === 'splash') {
          if ($hasSplash) {
            continue;
          }
          $hasSplash = TRUE;
          $parts[] = ($val === '') ? 'splash=0' : $pair;
          continue;
        }
        if ($key === 'welcome') {
          if ($hasWelcome) {
            continue;
          }
          $hasWelcome = TRUE;
          $parts[] = ($val === '') ? 'welcome=0' : $pair;
          continue;
        }
        $parts[] = $pair;
      }
    }
    if (!$hasSplash) {
      $parts[] = 'splash=0';
    }
    if (!$hasWelcome) {
      $parts[] = 'welcome=0';
    }
    return $uri . '?' . implode('&', $parts) . $fragment;
  }

  public static function precisionLabel(string $precision): string {
    return match ($precision) {
      'pin_direct' => 'Direct pin link (centers and opens pin card)',
      'camera_and_layer' => 'Camera + layer link (opens with layer enabled at coordinates)',
      'layer_only' => 'Layer toggle link (opens with layer enabled)',
      'tool_direct' => 'Direct tool/simulator link (opens requested simulator or RF layer)',
      'camera_only' => 'Camera view link (centers on coordinates)',
      default => 'App link (no exact pin/layer link available)',
    };
  }

  /**
   * Ensure a link title ending in " on <Site Name>" matches the URI's actual domain.
   */
  public static function fixLinkTitleDomain(string $uri, string $title): string {
    $host = strtolower((string) parse_url($uri, PHP_URL_HOST));
    if (!isset(self::DOMAINS[$host])) {
      return $title;
    }
    $expected = self::DOMAINS[$host]['label'];
    if (preg_match('/^(.+?\bon\s+)([A-Za-z][A-Za-z ]+)$/u', $title, $m)) {
      $existing = trim($m[2]);
      foreach (self::DOMAINS as $meta) {
        if (strcasecmp($existing, $meta['label']) === 0 || strcasecmp($existing, $meta['short']) === 0) {
          return $m[1] . $expected;
        }
      }
    }
    return $title;
  }

  public static function domainSlug(string $domain): string {
    return self::DOMAINS[$domain]['slug'] ?? preg_replace('/[^a-z0-9]+/', '-', strtolower($domain));
  }

  public static function slugify(string $text): string {
    $s = strtolower(trim($text));
    $s = preg_replace('/[^a-z0-9]+/', '-', $s) ?? '';
    $s = trim($s, '-');
    return substr($s !== '' ? $s : 'entry', 0, 96);
  }

  /**
   * Wraps a validated globe URL through Drupal's /go/wiki/{slug} or /go/map route.
   *
   * Keeps the original URL intact in storage while routing clicks through Drupal
   * access checks and the dismissible soft-gate modal.
   */
  public static function wrapWikiUrl(string $slug, string $kind = '', int $refIdx = 0, string $rawUrl = '', string $preview = ''): string {
    $slug = trim($slug);
    $q = [];
    if ($kind === 'link' || $kind === 'ref') {
      $q[] = 'kind=' . $kind;
    }
    if ($refIdx > 0) {
      $q[] = 'ref=' . $refIdx;
    }
    if ($slug === '' && $rawUrl !== '') {
      return self::wrapMapUrl($rawUrl, '', '', $preview);
    }
    if ($preview !== '' && self::isValidDomain($preview)) {
      $q[] = 'brand_preview=' . rawurlencode($preview);
    }
    return '/go/wiki/' . rawurlencode($slug) . ($q ? '?' . implode('&', $q) : '');
  }

  public static function wrapMapUrl(string $rawUrl, string $slug = '', string $domain = '', string $preview = ''): string {
    $normalized = self::withDirectMapParams($rawUrl);
    if ($normalized === '') {
      return '';
    }
    $q = ['u=' . rawurlencode($normalized)];
    if ($slug !== '') {
      $q[] = 'slug=' . rawurlencode($slug);
    }
    if ($domain !== '' && self::isValidDomain($domain)) {
      $q[] = 'domain=' . rawurlencode($domain);
    }
    if ($preview !== '' && self::isValidDomain($preview)) {
      $q[] = 'brand_preview=' . rawurlencode($preview);
    }
    return '/go/map?' . implode('&', $q);
  }

  public static function formatDateLabel(string $ymd): string {
    $dt = \DateTimeImmutable::createFromFormat('Y-m-d', $ymd, new \DateTimeZone('America/Chicago'));
    return $dt ? $dt->format('M j, Y') : $ymd;
  }

}
