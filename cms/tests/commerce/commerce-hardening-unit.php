<?php

/**
 * @file
 * Checks the runtime gateway overrides, the live-key boot guard and the
 * staging fly.dev noindex header. Needs no Drupal.
 *
 * Run: php cms/tests/commerce/commerce-hardening-unit.php
 */

declare(strict_types=1);

$cms = dirname(__DIR__, 2);
$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};
$run = static function (array $env, array $args) use ($cms): array {
  $cmd = array_merge(['env', '-i', 'GS_ENV_ROOT=' . sys_get_temp_dir() . '/gs-hardening-none'], array_map(static fn ($k, $v) => "$k=$v", array_keys($env), $env), [PHP_BINARY], $args);
  $p = proc_open($cmd, [1 => ['pipe', 'w'], 2 => ['file', '/dev/null', 'w']], $pipes);
  $out = (string) stream_get_contents($pipes[1]);
  fclose($pipes[1]);
  return [proc_close($p), $out];
};
$settings = static function (array $env) use ($run, $cms): array {
  $code = '$config = []; $settings = []; require ' . var_export("$cms/docker/env/settings.env.php", TRUE) . '; echo json_encode([$config["commerce_payment.commerce_payment_gateway.gs_stripe_test"]["configuration"] ?? [], !empty($settings["gs_commerce_gateway_override"])]);';
  return json_decode($run($env, ['-r', $code])[1], TRUE) ?? [NULL, NULL];
};
$sk = 'sk_test_' . str_repeat('a', 24);
$wh = 'whsec_' . str_repeat('a', 24);
[$c, $on] = $settings(['STRIPE_SECRET_KEY' => $sk, 'STRIPE_WEBHOOK_SECRET' => $wh]);
$ok('test secrets become runtime overrides', $on === TRUE && $c === ['mode' => 'test', 'secret_key' => $sk, 'webhook_signing_secret' => $wh]);
$ok('no overrides without a key', $settings([]) === [[], FALSE]);
$ok('no overrides for a live key', $settings(['STRIPE_SECRET_KEY' => 'sk_live_' . str_repeat('a', 24)]) === [[], FALSE]);
$ok('no overrides beside a live publishable key', $settings(['STRIPE_SECRET_KEY' => $sk, 'STRIPE_PUBLISHABLE_KEY' => 'pk_live_' . str_repeat('a', 24)]) === [[], FALSE]);

$stage = ['FLY_APP_NAME' => 'globalstatus-cms-stage', 'GS_FLAGS_TIER' => 'stage', 'DRUPAL_HASH_SALT' => str_repeat('s', 40), 'GS_ENV_DATA' => sys_get_temp_dir() . '/gs-hardening-none'];
$prepare = ["$cms/docker/env/boot.php", 'prepare'];
$ok('staging boots with a test key', $run($stage + ['STRIPE_SECRET_KEY' => $sk], $prepare)[0] === 0);
foreach (['sk_live_', 'pk_live_', 'rk_live_'] as $p) {
  $ok("staging refuses $p", $run($stage + ['STRIPE_SECRET_KEY' => $p . 'fake'], $prepare)[0] === 1);
  $ok("staging refuses $p with GS_ENV_HOSTS off", $run($stage + ['GS_ENV_HOSTS' => '0', 'STRIPE_SECRET_KEY' => $p . 'fake'], $prepare)[0] === 1);
}

$render = static function (array $env) use ($run, $cms): string {
  $code = '$r = require ' . var_export("$cms/docker/env/render-caddy.php", TRUE) . '; echo $r(file_get_contents(' . var_export("$cms/docker/Caddyfile", TRUE) . '))["caddyfile"];';
  return $run($env, ['-r', $code])[1];
};
$caddy = $render($stage);
$ok('the staging fly.dev host gets noindex', str_contains($caddy, 'host globalstatus-cms-stage.fly.dev') && str_contains($caddy, 'header @gsEnvFly >X-Robots-Tag "noindex, nofollow"'));
$ok('staging error responses get noindex', str_contains($caddy, 'header @gsEnvErrFly X-Robots-Tag'));
$prod = $render(['FLY_APP_NAME' => 'globalstatus-cms-prod', 'GS_ENV_HOSTS' => '1', 'GS_APP_BRIDGE' => '1']);
$ok('prod gets no added noindex', $prod !== '' && !str_contains($prod, 'gsEnvFly') && !str_contains($prod, 'gsEnvErrFly') && !str_contains($prod, 'gsEnvHost'));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
