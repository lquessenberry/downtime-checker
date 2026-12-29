<?php

/**
 * @file
 * State shared by the Website View installer, its background worker and boot.
 * No Drupal dependency.
 *
 * Progress lives in each site's own database (Drupal state), so restoring a
 * backup also restores the matching progress.
 */

declare(strict_types=1);

require_once __DIR__ . '/hosts.php';

// Bump when every site must pass through apply-recipe.php again.
const GS_RECIPE_VERSION = '1';
const GS_RECIPE_DONE = 'gs_env.recipe_done';
const GS_RECIPE_JOURNAL = 'gs_env.recipe_journal';
const GS_RECIPE_MODULES = ['taxonomy', 'media', 'gs_core', 'gs_brand_theme', 'gs_app_data', 'gs_web_app'];

/**
 * Sites this install covers: domain => [site folder, SQLite path].
 */
function gs_recipe_sites(string $web): array {
  $data = gs_env('GS_ENV_DATA', '/data');
  $sites = ['globalstatus.app' => ['default', gs_env('DRUPAL_SQLITE_PATH', "$data/db/gs.sqlite")]];
  foreach (array_keys(gs_env_domains()) as $d) {
    if ($d !== 'globalstatus.app' && is_file("$web/sites/$d/settings.php")) {
      $sites[$d] = [$d, "$data/db/sites/$d.sqlite"];
    }
  }
  return $sites;
}

/**
 * Reads one site's progress without booting Drupal.
 *
 * @return string
 *   'done', 'verify' (looks installed, not yet checked) or 'pending'.
 */
function gs_recipe_status(string $db): string {
  try {
    if (!is_file($db) || filesize($db) === 0) {
      return 'pending';
    }
    $pdo = new PDO('sqlite:' . $db, NULL, NULL, [PDO::ATTR_TIMEOUT => 5, PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $read = static function (string $sql, array $args) use ($pdo): mixed {
      $q = $pdo->prepare($sql);
      $q->execute($args);
      $v = $q->fetchColumn();
      return $v === FALSE ? NULL : @unserialize((string) $v, ['allowed_classes' => FALSE]);
    };
    $state = "SELECT value FROM key_value WHERE collection = 'state' AND name = ?";
    if ($read($state, [GS_RECIPE_JOURNAL]) !== NULL) {
      return 'pending';
    }
    $ext = $read("SELECT data FROM config WHERE collection = '' AND name = ?", ['core.extension']);
    if (array_diff(GS_RECIPE_MODULES, array_keys($ext['module'] ?? []))) {
      return 'pending';
    }
    return $read($state, [GS_RECIPE_DONE]) === GS_RECIPE_VERSION ? 'done' : 'verify';
  }
  catch (Throwable) {
    return 'pending';
  }
}

/**
 * Whether an install on this site was cut short and still needs repair.
 */
function gs_recipe_interrupted(string $db): bool {
  try {
    if (!is_file($db) || filesize($db) === 0) {
      return FALSE;
    }
    $pdo = new PDO('sqlite:' . $db, NULL, NULL, [PDO::ATTR_TIMEOUT => 5, PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $q = $pdo->prepare("SELECT value FROM key_value WHERE collection = 'state' AND name = ?");
    $q->execute([GS_RECIPE_JOURNAL]);
    $v = $q->fetchColumn();
    $journal = $v === FALSE ? NULL : @unserialize((string) $v, ['allowed_classes' => FALSE]);
    return is_array($journal) && !empty($journal['installing']);
  }
  catch (Throwable) {
    return FALSE;
  }
}

function gs_recipe_hold_dir(): string {
  return gs_env('GS_RECIPE_HOLD_DIR', '/tmp/gs-env/pending');
}
