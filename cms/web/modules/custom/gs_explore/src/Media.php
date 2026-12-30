<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

/**
 * Beauty-shot and Will Casey artwork URLs already shipped with the DAM module.
 */
final class Media {

  public const BEAUTY = '/modules/custom/gs_dam/assets/beauty/';
  public const WILL = '/modules/custom/gs_dam/assets/will/';

  public static function beauty(string $file): string {
    return self::BEAUTY . ltrim($file, '/');
  }

  public static function will(string $file): string {
    return self::WILL . ltrim($file, '/');
  }

  public static function capture(string $name): string {
    return self::beauty('captures/' . $name);
  }

  public static function composed(string $name): string {
    return self::beauty('composed/' . $name);
  }

}
