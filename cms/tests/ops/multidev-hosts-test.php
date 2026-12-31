<?php
// Host classification checks for multidev / preview hosts. Needs no Drupal. Run: php cms/tests/ops/multidev-hosts-test.php. Run each case in its own process.
declare(strict_types=1);
$hosts = dirname(__DIR__, 2) . "/docker/env/hosts.php";
$case = $argv[2] ?? '';
if ($case === '') {
  $cases = ['multidev', 'multidev-stagecfg', 'multidev-prodcfg', 'dev', 'stage', 'prod', 'other'];
  $fail = 0;
  foreach ($cases as $c) {
    passthru(escapeshellarg(PHP_BINARY) . ' ' . escapeshellarg(__FILE__) . ' ' . escapeshellarg($hosts) . ' ' . $c, $rc);
    $fail += $rc ? 1 : 0;
  }
  exit($fail ? 1 : 0);
}
require $hosts;
$fails = 0;
function ck(string $n, bool $ok): void { global $fails; echo ($ok ? 'ok' : 'NOT OK') . " - $n\n"; if (!$ok) $fails++; }
$env = [
  'multidev' => ['FLY_APP_NAME' => 'globalstatus-cms-multidev-1229'],
  'multidev-stagecfg' => ['FLY_APP_NAME' => 'globalstatus-cms-multidev-1229', 'GS_FLAGS_TIER' => 'stage', 'GS_ENV_HOSTS' => '1', 'GS_COMMERCE_ENABLED' => '1'],
  'multidev-prodcfg' => ['FLY_APP_NAME' => 'globalstatus-cms-multidev-1229', 'GS_FLAGS_TIER' => 'prod', 'GS_ENV_HOSTS' => '0'],
  'dev' => ['FLY_APP_NAME' => 'globalstatus-cms-dev', 'GS_ENV_HOSTS' => '1'],
  'stage' => ['FLY_APP_NAME' => 'globalstatus-cms-stage', 'GS_ENV_HOSTS' => '1'],
  'prod' => ['FLY_APP_NAME' => 'globalstatus-cms-prod', 'GS_ENV_HOSTS' => '0'],
  'other' => ['FLY_APP_NAME' => 'globalstatus-cms-multidev-', 'GS_ENV_HOSTS' => '1'],
][$case];
foreach ($env as $k => $v) putenv("$k=$v");
echo "# case $case\n";
if (str_starts_with($case, 'multidev')) {
  ck('tier is dev', gs_env_tier() === 'dev');
  ck('prefix is preview', gs_env_prefix() === 'preview');
  ck('login gate on', gs_env_login_gate() === true);
  ck('preview.noglobe.app maps to noglobe.app', gs_env_domain_from_host('preview.noglobe.app') === 'noglobe.app');
  ck('preview.globalstatus.app maps', gs_env_domain_from_host('Preview.globalstatus.app:443') === 'globalstatus.app');
  ck('fly.dev host is not a brand preview host', gs_env_domain_from_host('globalstatus-cms-multidev-1229.fly.dev') === null);
  ck('any_domain strips preview', gs_env_any_domain('preview.sdr-mesh.app') === 'sdr-mesh.app');
  ck('commerce forced off', gs_env('GS_COMMERCE_ENABLED') === '0');
  ck('hosts switch on', gs_env_flag('GS_ENV_HOSTS'));
} elseif ($case === 'dev') {
  ck('dev tier', gs_env_tier() === 'dev');
  ck('dev prefix', gs_env_prefix() === 'dev');
  ck('dev gate', gs_env_login_gate() === true);
  ck('dev.noglobe.app', gs_env_domain_from_host('dev.noglobe.app') === 'noglobe.app');
} elseif ($case === 'stage') {
  ck('stage tier', gs_env_tier() === 'stage');
  ck('stage prefix', gs_env_prefix() === 'stage');
  ck('stage gate off by default', gs_env_login_gate() === false);
} elseif ($case === 'prod') {
  ck('prod tier', gs_env_tier() === 'prod');
  ck('prod prefix empty', gs_env_prefix() === '');
  ck('prod gate off', gs_env_login_gate() === false);
} else {
  ck('bare multidev prefix is not multidev', gs_env_is_multidev() === false);
  ck('unknown app tier empty', gs_env_tier() === '');
  ck('unknown app prefix empty', gs_env_prefix() === '');
}
exit($fails ? 1 : 0);
