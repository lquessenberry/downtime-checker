<?php

/**
 * @file
 * Per-boot setup for the tier switches. Run by docker/start.sh as root, after
 * the volume's multisite restore and before FrankenPHP.
 *
 *   php boot.php defaults  print "export NAME=value" for this Fly app's flags
 *   php boot.php prepare   guard the environment, append includes to sites
 *   php boot.php stamp     print a short stamp of the active switches, or ''
 *   php boot.php serve     render the Caddyfile; print "caddyfile= upstream="
 *
 * Only files inside the container change. /data/multisite and the tracked
 * docker/settings.php lines that restore.sh patches stay as they are.
 */

declare(strict_types=1);

require_once __DIR__ . '/recipe-lib.php';

function gs_boot_fail(string $m): never {
  fwrite(STDERR, "gs-env: $m\n");
  exit(1);
}

$root = gs_env('GS_ENV_ROOT', dirname(__DIR__, 2));
$web = "$root/web";
$tier = gs_env_tier();
$prefix = gs_env_prefix();
$bridge = gs_env_bridge();
$webApp = gs_env_flag('GS_WEB_APP_ENABLE');
$prod = $tier === 'prod' && gs_env_flag('GS_PROD_ENV_OVERRIDES');
$active = array_keys(array_filter([
  'hosts' => $prefix !== '',
  'gate' => gs_env_login_gate(),
  'webapp' => $webApp,
  'bridge' => $bridge,
  'prod' => $prod,
]));

/**
 * Appends one include line to a PHP file, keeping its mode. Idempotent.
 */
function gs_boot_append(string $file, string $include): void {
  if (is_link($file) || str_starts_with((string) realpath($file), rtrim(gs_env('GS_ENV_DATA', '/data'), '/') . '/')) {
    gs_boot_fail("$file is not an in-container file");
  }
  $src = (string) file_get_contents($file);
  if (str_contains($src, $include)) {
    return;
  }
  if (str_ends_with(rtrim($src), '?>')) {
    gs_boot_fail("$file ends with a closing PHP tag");
  }
  $mode = fileperms($file) & 0777;
  @chmod($file, 0644);
  if (file_put_contents($file, rtrim($src) . "\n\n// Added at boot by docker/env/boot.php (in-container copy only).\nrequire '$include';\n") === FALSE) {
    gs_boot_fail("cannot write $file");
  }
  @chmod($file, $mode);
}

switch ($argv[1] ?? '') {
  case 'defaults':
    $from = (string) getenv('GS_FLAGS_TIER');
    if ($from !== '' && gs_env('FLY_APP_NAME') !== '' && $from !== $tier) {
      fwrite(STDERR, "gs-env: ignoring feature switches from another tier's fly config\n");
    }
    // Names and values are validated in gs_env_tier_defaults().
    foreach (gs_env_tier_defaults() as $k => $v) {
      echo "export $k=$v\n";
    }
    exit(0);

  case 'stamp':
    echo $active ? "$tier-" . implode('-', $active) : '';
    exit(0);

  case 'prepare':
    // The live-key guard holds on non-production tiers even with GS_ENV_HOSTS off.
    if (in_array($tier, ['dev', 'stage'], TRUE) && gs_env_flag('GS_COMMERCE_ENABLED')) {
      foreach (getenv() as $name => $value) {
        if (preg_match('/^(sk|pk|rk)_live_/', trim((string) $value))) {
          gs_boot_fail("$name holds a live Stripe key, which is not allowed on $tier");
        }
      }
    }
    if ($prefix !== '') {
      if (strlen(gs_env('DRUPAL_HASH_SALT')) < 32) {
        gs_boot_fail('DRUPAL_HASH_SALT is missing or too short');
      }
      foreach (['GS_RESEND_DRY_RUN', 'GS_PUSH_DRY_RUN'] as $flag) {
        if (gs_env($flag) !== '1') {
          gs_boot_fail("$flag must be 1 on $tier when GS_ENV_HOSTS=1");
        }
      }
      foreach (getenv() as $name => $value) {
        if (preg_match('/^(sk|pk|rk)_live_/', trim((string) $value))) {
          gs_boot_fail("$name holds a live Stripe key, which is not allowed on $tier");
        }
      }
      if (is_file("$web/sites/sites.php")) {
        gs_boot_append("$web/sites/sites.php", __DIR__ . '/sites.env.php');
      }
      elseif (is_file(gs_env('GS_ENV_DATA', '/data') . '/multisite/sites/sites.php')) {
        gs_boot_fail('the multisite on the volume was not restored');
      }
    }
    if ($active) {
      foreach (glob("$web/sites/*/settings.php") ?: [] as $file) {
        gs_boot_append($file, __DIR__ . '/settings.env.php');
      }
      echo "gs-env: $tier active: " . implode(', ', $active) . "\n";
    }
    exit(0);

  case 'serve':
    $base = gs_env('GS_ENV_CADDY_BASE', '/etc/frankenphp/Caddyfile');
    $out = gs_env('GS_ENV_CADDY_OUT', '/tmp/gs-env/Caddyfile');
    $render = require __DIR__ . '/render-caddy.php';
    $result = $render((string) file_get_contents($base));
    $dir = dirname($out);
    if (!is_dir($dir) && !mkdir($dir, 0755, TRUE)) {
      gs_boot_fail("cannot create $dir");
    }
    chmod($dir, 0755);
    if (file_put_contents($out, $result['caddyfile']) === FALSE || !chmod($out, 0644)) {
      gs_boot_fail("cannot write $out");
    }
    // Shell-safe values only; start.sh evals them.
    echo "GS_ENV_CADDYFILE=$out\nGS_ENV_UPSTREAM={$result['upstream']}\n";
    exit(0);

  default:
    gs_boot_fail('usage: boot.php defaults|prepare|stamp|serve');
}
