<?php

/**
 * @file
 * Adds this tier's <prefix>.<domain> hosts to the multisite map.
 * boot.php appends the include to the in-container sites.php only.
 */

declare(strict_types=1);

require_once __DIR__ . '/hosts.php';

$gs_env_prefix = gs_env_prefix();
if ($gs_env_prefix !== '') {
  foreach (array_keys(gs_env_domains()) as $gs_env_d) {
    $sites[$gs_env_prefix . '.' . $gs_env_d] = gs_env_site($gs_env_d);
  }
}
unset($gs_env_prefix, $gs_env_d);
