<?php

/**
 * @file
 * Shared tier and host rules for the CMS multisite. No Drupal dependency, so
 * sites.php, settings.php, the session check and the boot scripts agree.
 */

declare(strict_types=1);

if (!function_exists('gs_env_domains')) {

  function gs_env(string $name, string $default = ''): string {
    $tier = gs_env_tier_defaults();
    if (isset($tier[$name])) {
      return $tier[$name];
    }
    $v = getenv($name);
    return ($v === FALSE || $v === '') ? $default : (string) $v;
  }

  /**
   * Flags this boot must set, chosen only by the exact Fly app name.
   *
   * Fills in flags a deploy left unset. If the environment came from another
   * tier's fly config (GS_FLAGS_TIER differs), that config's feature switches
   * are replaced by this tier's own.
   */
  function gs_env_tier_defaults(): array {
    static $cache = [];
    $app = (string) getenv('FLY_APP_NAME');
    $from = (string) getenv('GS_FLAGS_TIER');
    $key = "$app|$from";
    if (isset($cache[$key])) {
      return $cache[$key];
    }
    $tiers = ['globalstatus-cms-prod' => 'prod', 'globalstatus-cms-stage' => 'stage', 'globalstatus-cms-dev' => 'dev'];
    $multidev = gs_env_is_multidev($app);
    $out = [];
    if ($app !== '') {
      $own = [];
      $file = __DIR__ . "/tiers/$app.env";
      if (isset($tiers[$app]) && is_file($file)) {
        foreach (file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
          if (preg_match('/^(GS_[A-Z_]+)=([01])$/', trim($line), $m)) {
            $own[$m[1]] = $m[2];
          }
        }
      }
      foreach ($own as $k => $v) {
        if ((string) getenv($k) === '') {
          $out[$k] = $v;
        }
      }
      if ($from !== '' && $from !== ($multidev ? 'dev' : ($tiers[$app] ?? ''))) {
        foreach (['GS_ENV_HOSTS', 'GS_ENV_LOGIN_GATE', 'GS_WEB_APP_ENABLE', 'GS_APP_BRIDGE', 'GS_PROD_ENV_OVERRIDES', 'GS_COMMERCE_ENABLED'] as $k) {
          $out[$k] = $own[$k] ?? '0';
        }
      }
      if ($multidev) {
        // A preview multidev always serves its gated, noindex hosts, whatever
        // tier config it was deployed with. Commerce stays off.
        $out['GS_ENV_HOSTS'] = '1';
        $out['GS_COMMERCE_ENABLED'] = '0';
        // Dry run is the default, but boot requires an explicit 1 with GS_ENV_HOSTS.
        foreach (['GS_RESEND_DRY_RUN', 'GS_PUSH_DRY_RUN'] as $k) {
          if ((string) getenv($k) === '') {
            $out[$k] = '1';
          }
        }
      }
    }
    return $cache[$key] = $out;
  }

  /**
   * Preview multidev Fly apps: globalstatus-cms-multidev-<name>.
   */
  function gs_env_is_multidev(?string $app = NULL): bool {
    $app = $app ?? (string) getenv('FLY_APP_NAME');
    return (bool) preg_match('/^globalstatus-cms-multidev-[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/', $app);
  }

  /**
   * Brand domain => its gsapp Fly app.
   */
  function gs_env_domains(): array {
    return [
      'globalstatus.app' => 'gsapp-globalstatus',
      'noglobe.app' => 'gsapp-noglobe',
      'quietearth.app' => 'gsapp-quietearth',
      'sdr-mesh.app' => 'gsapp-sdrmesh',
      'globalsims.app' => 'gsapp-sims',
      'globalhistory.app' => 'gsapp-history',
      'globalbiblehistory.app' => 'gsapp-bible',
      'globalwarhistory.app' => 'gsapp-war',
      'globalbigfootsightings.app' => 'gsapp-bigfoot',
    ];
  }

  /**
   * The Fly app name wins, so a stray variable cannot make prod act as stage.
   */
  function gs_env_tier(): string {
    $fly = gs_env('FLY_APP_NAME');
    if ($fly !== '') {
      if (gs_env_is_multidev($fly)) {
        // Multidevs behave as dev: whole-app login gate and noindex.
        return 'dev';
      }
      return ['globalstatus-cms-prod' => 'prod', 'globalstatus-cms-stage' => 'stage', 'globalstatus-cms-dev' => 'dev'][$fly] ?? '';
    }
    $t = strtolower(gs_env('GS_ENV', gs_env('DRUPAL_ENV')));
    $t = ['production' => 'prod', 'staging' => 'stage'][$t] ?? $t;
    return in_array($t, ['dev', 'stage', 'prod'], TRUE) ? $t : '';
  }

  function gs_env_flag(string $name): bool {
    return in_array(strtolower(gs_env($name)), ['1', 'true', 'yes', 'on'], TRUE);
  }

  /**
   * Host prefix this tier serves with noindex (and, on dev, a login gate), or ''.
   *
   * A multidev (globalstatus-cms-multidev-*) serves preview.<domain>.
   *
   * The older single-database dev image (dev/start-dev.sh) has its own gate.
   */
  function gs_env_prefix(): string {
    $tier = gs_env_tier();
    if (gs_env('GS_DEV_FRANKENPHP') !== '') {
      return '';
    }
    if (gs_env_is_multidev()) {
      return 'preview';
    }
    if (!gs_env_flag('GS_ENV_HOSTS')) {
      return '';
    }
    return in_array($tier, ['dev', 'stage'], TRUE) ? $tier : '';
  }

  /**
   * Whether <prefix>.<domain> visitors must sign in with a Drupal account.
   *
   * Always on for dev. The release-gate standard keeps stage at noindex only,
   * so anonymous checks (staff wiki 403) still work there; GS_ENV_LOGIN_GATE=1
   * turns the same login gate on for stage too.
   */
  function gs_env_login_gate(): bool {
    $p = gs_env_prefix();
    return $p === 'dev' || $p === 'preview' || ($p === 'stage' && gs_env_flag('GS_ENV_LOGIN_GATE'));
  }

  /**
   * Whether the prepared per-brand upstream bridge is on for this boot.
   */
  function gs_env_bridge(): bool {
    return gs_env_flag('GS_APP_BRIDGE') && gs_env_tier() !== '' && gs_env('GS_DEV_FRANKENPHP') === '';
  }

  function gs_env_clean_host(string $host): string {
    return strtolower(rtrim((string) preg_replace('/:\d+$/', '', trim($host)), '.'));
  }

  /**
   * Brand domain for this tier's <prefix>.<domain> host, or NULL.
   */
  function gs_env_domain_from_host(string $host): ?string {
    $p = gs_env_prefix();
    $h = gs_env_clean_host($host);
    if ($p === '' || !str_starts_with($h, $p . '.')) {
      return NULL;
    }
    $d = substr($h, strlen($p) + 1);
    return isset(gs_env_domains()[$d]) ? $d : NULL;
  }

  /**
   * Brand domain for any known host of a brand.
   */
  function gs_env_any_domain(string $host): string {
    $h = (string) preg_replace('/^(www|dev|stage|preview)\./', '', gs_env_clean_host($host));
    if (isset(gs_env_domains()[$h])) {
      return $h;
    }
    foreach (gs_env_domains() as $d => $app) {
      if ($h === $app . '.fly.dev') {
        return $d;
      }
    }
    return 'globalstatus.app';
  }

  function gs_env_site(string $domain): string {
    return $domain === 'globalstatus.app' ? 'default' : $domain;
  }

  /**
   * SQLite file Drupal would open for <prefix>.<domain>.
   */
  function gs_env_db(string $domain, string $appRoot): string {
    $site = gs_env_site($domain);
    $data = gs_env('GS_ENV_DATA', '/data');
    if ($site !== 'default' && is_file("$appRoot/sites/sites.php") && is_file("$appRoot/sites/$site/settings.php")) {
      return "$data/db/sites/$site.sqlite";
    }
    if ($site !== 'default' && is_file("$data/multisite/sites/sites.php")) {
      // The multisite failed to restore: never fall back to another brand's accounts.
      return '';
    }
    return gs_env('DRUPAL_SQLITE_PATH', "$data/db/gs.sqlite");
  }

}
