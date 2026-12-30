<?php

declare(strict_types=1);

namespace Drupal\gs_auth;

/**
 * The persona layer packages (names and prices are TEST placeholders until Lee picks them).
 *
 * "locked" lists the layer keys a package unlocks; a trailing * matches a prefix.
 * Layers not listed in any package stay open to everyone with no sign-in.
 */
final class Packages {

  public const ALL_PLAN = 'member-all-packages';

  public static function all(): array {
    return [
      'home' => [
        'label' => 'Home & Neighborhood Preparedness',
        'plan' => 'pkg-home',
        'personas' => 'Prepared household, storm spotter, neighborhood watch',
        'free_with_signin' => FALSE,
        'locked' => ['alpr-cameras', 'alpr-agencies', 'cctv-cameras', 'emergency-sirens', 'nohrsc-depth', 'nohrsc-swe'],
      ],
      'radio' => [
        'label' => 'Radio, Mesh & SDR',
        'plan' => 'pkg-radio',
        'personas' => 'Ham, SDR and mesh hobbyists, Meshtastic and MeshCore users',
        'free_with_signin' => FALSE,
        'links' => ['PyrateRadio guides' => '/wiki/pyrateradio-home'],
        'locked' => ['stream', 'amfm', 'mesh', 'community-*', 'sdr-*', 'jamming', 'cp-superdarn-radars', 'cp-global-ionosonde-network'],
      ],
      'response' => [
        'label' => 'Emergency Response & Public Safety',
        'plan' => 'pkg-response',
        'personas' => 'County emergency managers, EMS, fire, police and sheriff, volunteer responders',
        'free_with_signin' => FALSE,
        'note' => 'Surveillance and camera layers are county-level aggregates. They never identify individuals and are never targeted by race.',
        'locked' => ['alpr-cameras', 'alpr-agencies', 'atlas-*', 'cctv-cameras', 'speed-cameras', 'jails-prisons', 'epa-tri', 'powerlines', 'wfigs-incidents', 'emergency-sirens'],
      ],
      'roads' => [
        'label' => 'Roads, Fleet & Logistics',
        'plan' => 'pkg-roads',
        'personas' => 'Fleet dispatchers, OTR truckers, local fleet drivers',
        'free_with_signin' => FALSE,
        'locked' => ['speed-cameras', 'alpr-cameras', 'cctv-cameras', 'bts-ports', 'nohrsc-depth', 'nohrsc-swe', 'powerlines'],
      ],
      'sky' => [
        'label' => 'Sky, Space & Newsroom',
        'plan' => 'pkg-sky',
        'personas' => 'Newsroom researchers, aviation and space fans, IT, SRE and NOC staff',
        'free_with_signin' => FALSE,
        'locked' => ['ntsb-aviation-accidents', 'faa-ats', 'faa-navaids', 'faa-uas-nofly', 'cp-global-space-centers-launch-sites', 'launches', 'ukout', 'caout', 'auout', 'inetglobal', 'cp-global-submarine-cable-landings', 'bases', 'alpr-cameras', 'alpr-agencies', 'jamming'],
      ],
      'classroom' => [
        'label' => 'Classroom & Earth History',
        'plan' => '',
        'personas' => 'Teachers and students',
        'free_with_signin' => TRUE,
        'locked' => ['usgs-plates', 'cp-global-plate-tectonics', 'worldpop', 'cp-ancient-*', 'cp-global-ancient-*', 'cp-classic-european-castles', 'cp-ghost-towns-of-the-united-states'],
      ],
    ];
  }

  /**
   * TEST placeholder plans created on install (Stripe test mode only).
   */
  public static function plans(): array {
    $out = [];
    $w = 20;
    foreach (self::all() as $key => $p) {
      if (!$p['plan']) {
        continue;
      }
      $out[$p['plan']] = [
        'label' => $p['label'] . ' (TEST price)',
        'price_cents' => 300,
        'features' => $p['label'] . " package\nUnlocks its layers on the globe\nTEST placeholder price, not final",
        'body' => 'TEST PLACEHOLDER. Persona package for: ' . $p['personas'] . '. Name and price are not final; Stripe test mode only.' . (isset($p['note']) ? ' ' . $p['note'] : ''),
        'weight' => $w++,
        'package' => $key,
      ];
    }
    $out[self::ALL_PLAN] = [
      'label' => 'Member: all packages (TEST price)',
      'price_cents' => 900,
      'features' => "All six layer packages\nNo ads\nTEST placeholder price, not final",
      'body' => 'TEST PLACEHOLDER. Every persona package in one Member plan. Name and price are not final; Stripe test mode only.',
      'weight' => 19,
      'package' => '*',
    ];
    return $out;
  }

  /**
   * App data URLs for locked layers (path prefixes, matched before the CMS proxies them).
   *
   * Caddy sends these paths through /gs-front/authz first. Layers whose data comes
   * straight from a third party in the browser can only be locked in the globe's buttons.
   */
  public static function dataPaths(): array {
    $atlas = [];
    foreach (['body-worn-cameras', 'camera-registries', 'cell-site-simulators', 'drones', 'face-recognition', 'fusion-centers', 'gunshot-detection', 'investigative-platforms', 'predictive-policing', 'real-time-crime-centers'] as $f) {
      $atlas['/layers-data/alpr/' . $f . '.json'] = 'atlas-' . $f;
    }
    return $atlas + [
      '/layers-data/alpr/cameras.json' => 'alpr-cameras',
      '/layers-data/alpr/agencies.json' => 'alpr-agencies',
      '/layers-data/alpr/cctv-cameras.json' => 'cctv-cameras',
      '/layers-data/emergency/emergency-sirens.json' => 'emergency-sirens',
      '/layers-data/emergency/jails-prisons.json' => 'jails-prisons',
      '/api/streams' => 'stream',
      '/api/amfm' => 'amfm',
      '/api/mesh' => 'mesh',
      '/api/jamming' => 'jamming',
      '/api/outages-uk' => 'ukout',
      '/api/outages-ca' => 'caout',
      '/api/outages-au' => 'auout',
      '/api/community/feed' => 'community-*',
    ];
  }

  /**
   * Packages that unlock a data path, or [] when the path is open.
   */
  public static function packagesForPath(string $path): array {
    foreach (self::dataPaths() as $prefix => $layer) {
      if ($path === $prefix || str_starts_with($path, $prefix . '.') || str_starts_with($path, $prefix . '/') || str_starts_with($path, $prefix . '?')) {
        return self::packagesFor($layer === 'community-*' ? 'community-feed' : $layer);
      }
    }
    return [];
  }

  /**
   * Package keys that unlock a layer key.
   */
  public static function packagesFor(string $layer): array {
    $hit = [];
    foreach (self::all() as $key => $p) {
      foreach ($p['locked'] as $pat) {
        if ($pat === $layer || (str_ends_with($pat, '*') && str_starts_with($layer, substr($pat, 0, -1)))) {
          $hit[] = $key;
          break;
        }
      }
    }
    return $hit;
  }

  /**
   * Whether package gating is enforced (fails closed).
   *
   * Gating is on unless GS_GATING_ENFORCED is explicitly 0/false/off/no AND
   * the code runs on the dev sandbox (globalstatus-cms-dev or one of its
   * dev multidev previews) or a local run. A missing, empty or unknown value
   * keeps gating on, and so does an explicit off value anywhere else, such as
   * stage or production. The Fly app name decides the environment when it is
   * set, so a copied DRUPAL_ENV cannot open gating on stage or production.
   */
  public static function gatingEnforced(): bool {
    return self::gatingEnforcedFor(
      self::envValue('GS_GATING_ENFORCED'),
      self::envValue('FLY_APP_NAME'),
      self::envValue('DRUPAL_ENV'),
    );
  }

  /**
   * Pure form of gatingEnforced(), for the front authorization check and tests.
   *
   * @param string|null $value
   *   The GS_GATING_ENFORCED value, or NULL when it is not set.
   * @param string $flyApp
   *   The FLY_APP_NAME value ('' when not running on Fly).
   * @param string $drupalEnv
   *   The DRUPAL_ENV value, used only when $flyApp is ''.
   */
  public static function gatingEnforcedFor(?string $value, string $flyApp, string $drupalEnv): bool {
    $v = strtolower(trim((string) $value));
    if (!in_array($v, ['0', 'false', 'off', 'no'], TRUE)) {
      return TRUE;
    }
    return !self::isDevEnvironment($flyApp, $drupalEnv);
  }

  /**
   * Whether this process runs on the dev sandbox or locally.
   */
  public static function isDevEnvironment(string $flyApp, string $drupalEnv): bool {
    $app = strtolower(trim($flyApp));
    if ($app !== '') {
      return $app === 'globalstatus-cms-dev'
        || (bool) preg_match('/^globalstatus-cms-multidev-[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/', $app);
    }
    return in_array(strtolower(trim($drupalEnv)), ['', 'local', 'dev'], TRUE);
  }

  /**
   * Reads an environment value the same way the front authorization check does.
   */
  private static function envValue(string $key): string {
    $v = getenv($key);
    if ($v === FALSE || $v === '') {
      $v = $_SERVER[$key] ?? $_ENV[$key] ?? '';
    }
    return is_string($v) ? $v : '';
  }

}
