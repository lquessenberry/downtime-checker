<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

/**
 * Loads and validates the Ishmael & Isaac study dataset for globalbiblehistory.
 */
final class IshmaelIsaacStudy {

  public const STUDY_ID = 'bp-ishmael-isaac';
  public const STUDY_IDS = [
    'bp-isaac-son-of-promise',
    'bp-ishmael-twelve-princes',
    'bp-god-bible-vs-allah',
  ];
  public const DATA_REL = '/assets/globalbiblehistory/data/ishmael-isaac.json';
  public const IMG_PREFIX = '/modules/custom/gs_web_app/assets/globalbiblehistory/img/ishmael-isaac/';

  /**
   * Loads the study JSON dataset from the gs_web_app module directory.
   *
   * @param string $moduleRoot
   *   Absolute path to the gs_web_app module directory.
   *
   * @return array<string, mixed>
   *   Decoded study data array.
   */
  public static function load(string $moduleRoot): array {
    $file = rtrim($moduleRoot, '/') . self::DATA_REL;
    if (!is_file($file)) {
      return [];
    }
    $decoded = json_decode((string) file_get_contents($file), TRUE);
    return is_array($decoded) ? $decoded : [];
  }

  /**
   * Returns all unique image paths referenced in the study dataset.
   *
   * @param array<string, mixed> $data
   *   Decoded study data array.
   *
   * @return string[]
   *   List of unique relative image paths.
   */
  public static function imagePaths(array $data): array {
    $paths = [];
    $add = static function (mixed $val) use (&$paths): void {
      if (is_string($val) && str_starts_with($val, self::IMG_PREFIX)) {
        $paths[$val] = TRUE;
      }
    };
    $add($data['picture'] ?? NULL);
    foreach (($data['twoLines'] ?? []) as $item) {
      $add($item['image'] ?? NULL);
    }
    foreach (($data['biblicalAccount'] ?? []) as $item) {
      $add($item['image'] ?? NULL);
    }
    foreach (($data['sons'] ?? []) as $item) {
      $add($item['image'] ?? NULL);
    }
    $add($data['islamicView']['image'] ?? NULL);
    foreach (($data['gallery'] ?? []) as $item) {
      $add($item['src'] ?? NULL);
    }
    return array_keys($paths);
  }

  /**
   * Returns the legacy combined-study bookmark's destination.
   *
   * @return string
   *   Study ID of the Isaac page.
   */
  public static function legacyDestination(): string {
    return self::STUDY_IDS[0];
  }

}
