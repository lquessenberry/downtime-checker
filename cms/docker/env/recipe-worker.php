<?php

/**
 * @file
 * Background Website View installer. docker/start.sh launches it on every
 * boot, including a wake from Fly autostop, after the web server is released.
 *
 *   php recipe-worker.php plan     mark held sites; print the sites left to do
 *   php recipe-worker.php run      apply the recipe to each site left, in turn
 *   php recipe-worker.php status   print each site's progress
 *   php recipe-worker.php repair   before updatedb: finish interrupted installs;
 *                                  print the sites that could not be repaired
 *
 * One worker at a time: the lock is a kernel flock, released when the process
 * dies. Finished sites are recorded in their database and skipped next time.
 */

declare(strict_types=1);

require_once __DIR__ . '/recipe-lib.php';

$root = gs_env('GS_ENV_ROOT', dirname(__DIR__, 2));
$web = "$root/web";
$data = gs_env('GS_ENV_DATA', '/data');
$hold = gs_recipe_hold_dir();
$sites = gs_recipe_sites($web);
$sqlite = gs_env('DB_DRIVER', 'sqlite') === 'sqlite';
$status = static fn (string $db): string => $sqlite ? gs_recipe_status($db) : 'verify';
$mode = $argv[1] ?? '';
$say = static function (string $m) use ($mode): void {
  // In repair mode stdout carries only the result.
  fwrite($mode === 'repair' ? STDERR : STDOUT, "gs-env: recipe worker: $m\n");
};
$drush = gs_env('GS_RECIPE_DRUSH', 'drush');
$apply = static function (string $d, $lock, bool $repairOnly = FALSE) use ($drush, $sites, $web, $root): int {
  $cmd = [$drush, "--root=$web"];
  if ($sites[$d][0] !== 'default') {
    $cmd[] = "--uri=https://$d";
  }
  array_push($cmd, 'php:script', __DIR__ . '/apply-recipe.php');
  putenv('GS_RECIPE_REPAIR_ONLY=' . ($repairOnly ? '1' : '0'));
  // The child inherits the lock, so it outlives a killed parent.
  $p = proc_open($cmd, [0 => ['file', '/dev/null', 'r'], 1 => $repairOnly ? STDERR : STDOUT, 2 => STDERR, 9 => $lock], $pipes, $root);
  return is_resource($p) ? proc_close($p) : 127;
};

switch ($mode) {
  case 'status':
    foreach ($sites as $d => [, $db]) {
      echo "$d " . $status($db) . "\n";
    }
    exit(0);

  case 'plan':
    if (!is_dir($hold) && !mkdir($hold, 0755, TRUE)) {
      fwrite(STDERR, "gs-env: cannot create $hold\n");
      exit(1);
    }
    foreach (glob("$hold/*") ?: [] as $f) {
      unlink($f);
    }
    $left = [];
    foreach ($sites as $d => [$site, $db]) {
      $s = $status($db);
      if ($s === 'pending') {
        touch("$hold/$site");
      }
      if ($s !== 'done') {
        $left[] = $d;
      }
    }
    echo implode(' ', $left);
    exit(0);

  case 'repair':
    // drush updatedb must not see a half-installed module: with several
    // modules missing a schema version, Drupal records 8000 for them and
    // replays every old update hook.
    $broken = $sqlite ? array_keys(array_filter($sites, static fn ($s) => gs_recipe_interrupted($s[1]))) : [];
    if (!$broken) {
      exit(0);
    }
    break;

  case 'run':
    break;

  default:
    fwrite(STDERR, "usage: recipe-worker.php plan|run|status|repair\n");
    exit(2);
}

$dir = "$data/private/gs-recipe";
if (!is_dir($dir) && !@mkdir($dir, 0700, TRUE) && !is_dir($dir)) {
  $say("cannot create $dir");
  if ($mode === 'repair') {
    echo implode(' ', $broken);
    exit(0);
  }
  exit(1);
}
$lock = fopen("$dir/worker.lock", 'c');
if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
  $say('another worker holds the lock; exiting');
  if ($mode === 'repair') {
    echo implode(' ', $broken);
  }
  exit(0);
}

if ($mode === 'repair') {
  $failed = [];
  foreach ($broken as $d) {
    $say("$d repairing an interrupted install before database updates");
    $rc = $apply($d, $lock, TRUE);
    if ($rc !== 0 || gs_recipe_interrupted($sites[$d][1])) {
      $failed[] = $d;
      $say("$d repair failed (exit $rc)");
    }
  }
  echo implode(' ', $failed);
  exit(0);
}

$delay = (int) gs_env('GS_RECIPE_DELAY', '5');
$tries = max(1, (int) gs_env('GS_RECIPE_TRIES', '3'));
$backoff = (int) gs_env('GS_RECIPE_BACKOFF', '30');
sleep(max(0, $delay));

$left = [];
foreach ($sites as $d => [, $db]) {
  if ($status($db) !== 'done') {
    $left[] = $d;
  }
}
$say(count($left) . ' of ' . count($sites) . ' sites to do');
for ($try = 1; $left && $try <= $tries; $try++) {
  if ($try > 1) {
    sleep($backoff * ($try - 1));
  }
  $failed = [];
  foreach ($left as $d) {
    [$site, $db] = $sites[$d];
    $t = time();
    $say("$d start (try $try)");
    $rc = $apply($d, $lock);
    if ($rc === 0 && (!$sqlite || gs_recipe_status($db) === 'done')) {
      @unlink("$hold/$site");
      $say("$d done in " . (time() - $t) . 's');
    }
    else {
      $failed[] = $d;
      $say("$d failed (exit $rc)");
    }
  }
  $left = $failed;
}
if ($left) {
  $say('giving up until the next boot: ' . implode(' ', $left));
  exit(1);
}
$say('all sites ready');
