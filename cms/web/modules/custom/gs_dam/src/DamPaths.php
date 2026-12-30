<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

use Drupal\gs_dam\StreamWrapper\DamStreamWrapper;

/**
 * Resolves repo, CMS, catalog, and variant cache directories.
 */
final class DamPaths {

  public static function cmsRoot(): string {
    return defined('DRUPAL_ROOT') ? dirname(DRUPAL_ROOT) : (DamStreamWrapper::repoRoot() . '/cms');
  }

  public static function catalogDir(): string {
    $env = getenv('GS_DAM_CATALOG');
    if (is_string($env) && $env !== '') {
      return rtrim($env, '/');
    }
    return self::cmsRoot() . '/data/dam-catalog';
  }

  public static function variantDir(): string {
    $candidates = [];
    $private = getenv('DRUPAL_PRIVATE_PATH') ?: '';
    if (is_string($private) && $private !== '') {
      $candidates[] = rtrim($private, '/') . '/gs-dam-variants';
    }
    $candidates[] = sys_get_temp_dir() . '/gs-dam-variants';
    foreach ($candidates as $dir) {
      if (is_dir($dir) || @mkdir($dir, 0775, TRUE) || is_dir($dir)) {
        return $dir;
      }
    }
    return sys_get_temp_dir();
  }

}
