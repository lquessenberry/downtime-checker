<?php

/**
 * @file
 * Checks that each tier's fly config matches docker/env/tiers/<app>.env.
 *
 * Run: php cms/tests/ops/env-tier-config-test.php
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

/**
 * Reads the app name and the [env] table of a fly config.
 */
$readFly = static function (string $file): array {
  $app = '';
  $env = [];
  $section = '';
  foreach (file($file, FILE_IGNORE_NEW_LINES) ?: [] as $line) {
    $line = trim($line);
    if (preg_match('/^\[+([^\]]+)\]+/', $line, $m)) {
      $section = $m[1];
    }
    elseif (preg_match('/^([A-Za-z0-9_]+)\s*=\s*([\'"])(.*?)\2\s*(#.*)?$/', $line, $m)) {
      if ($section === '' && $m[1] === 'app') {
        $app = $m[3];
      }
      elseif ($section === 'env') {
        $env[$m[1]] = $m[3];
      }
    }
  }
  return [$app, $env];
};

/**
 * Runs boot.php defaults in a clean environment and returns its exports.
 */
$defaults = static function (array $env) use ($cms): array {
  $cmd = array_merge(['env', '-i'], array_map(static fn ($k, $v) => "$k=$v", array_keys($env), $env), [PHP_BINARY, "$cms/docker/env/boot.php", 'defaults']);
  $p = proc_open($cmd, [1 => ['pipe', 'w'], 2 => ['file', '/dev/null', 'w']], $pipes);
  $out = (string) stream_get_contents($pipes[1]);
  fclose($pipes[1]);
  proc_close($p);
  preg_match_all('/^export ([A-Z_]+)=(\S+)$/m', $out, $m);
  $flags = array_combine($m[1], $m[2]);
  ksort($flags);
  return $flags;
};

// Switches hosts.php replaces when another tier's config is used.
$switches = ['GS_ENV_HOSTS', 'GS_ENV_LOGIN_GATE', 'GS_WEB_APP_ENABLE', 'GS_APP_BRIDGE', 'GS_PROD_ENV_OVERRIDES', 'GS_COMMERCE_ENABLED'];
$tiers = [
  'stage' => ['fly.toml', 'globalstatus-cms-stage'],
  'prod' => ['fly.prod.toml', 'globalstatus-cms-prod'],
];
$files = array_map('basename', glob("$cms/docker/env/tiers/*.env") ?: []);
sort($files);
$expected = array_map(static fn ($t) => $t[1] . '.env', array_values($tiers));
sort($expected);
$ok('Every tier file has a fly config', $files === $expected, implode(', ', $files));

$fly = [];
$own = [];
foreach ($tiers as $tier => [$toml, $app]) {
  [$name, $env] = $readFly("$cms/$toml");
  $flags = [];
  $bad = [];
  foreach (file("$cms/docker/env/tiers/$app.env", FILE_IGNORE_NEW_LINES) ?: [] as $line) {
    $line = trim($line);
    if ($line === '' || $line[0] === '#') {
      continue;
    }
    if (preg_match('/^(GS_[A-Z_]+)=([01])$/', $line, $m) && !isset($flags[$m[1]])) {
      $flags[$m[1]] = $m[2];
    }
    else {
      $bad[] = $line;
    }
  }
  ksort($flags);
  $ok("$app.env has only valid, unique flags", $flags && !$bad, implode(', ', $bad));
  $ok("$toml is for $app", $name === $app, $name);
  $ok("$toml sets GS_FLAGS_TIER=$tier", ($env['GS_FLAGS_TIER'] ?? '') === $tier);
  foreach ($flags as $k => $v) {
    $ok("$toml $k matches $app.env", ($env[$k] ?? NULL) === $v, 'fly config has ' . var_export($env[$k] ?? NULL, TRUE) . ", tier file has '$v'");
  }
  $extra = array_diff(array_intersect($switches, array_keys($env)), array_keys($flags));
  $ok("$toml sets no switch missing from $app.env", !$extra, implode(', ', $extra));
  $ok("$app fills in its defaults when unset", $defaults(['FLY_APP_NAME' => $app]) === $flags);
  $ok("$toml needs no changes on $app", $defaults($env + ['FLY_APP_NAME' => $app]) === []);
  $fly[$tier] = $env;
  $own[$tier] = $flags;
}

foreach ([['stage', 'prod'], ['prod', 'stage']] as [$from, $on]) {
  $app = $tiers[$on][1];
  $effective = $defaults($fly[$from] + ['FLY_APP_NAME' => $app]) + $fly[$from];
  $leak = array_filter($switches, static fn ($k) => ($effective[$k] ?? '0') !== ($own[$on][$k] ?? '0'));
  $ok("{$tiers[$from][0]} switches do not leak onto $app", !$leak, implode(', ', $leak));
}
$ok('No defaults off Fly', $defaults([]) === []);
$ok('Commerce is on for staging only', ($fly['stage']['GS_COMMERCE_ENABLED'] ?? '') === '1' && ($fly['prod']['GS_COMMERCE_ENABLED'] ?? '') === '0' && ($own['prod']['GS_COMMERCE_ENABLED'] ?? '') === '0');
$ok('Staging Commerce does not leak onto dev', ($defaults($fly['stage'] + ['FLY_APP_NAME' => 'globalstatus-cms-dev'])['GS_COMMERCE_ENABLED'] ?? '') === '0');

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
