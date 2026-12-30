<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Config\FileStorage;

/**
 * Settings for showing the words of Christ in red on globalbiblehistory.app.
 */
final class WordsOfChrist {

  public const CONFIG = 'gs_web_app.globalbiblehistory';
  public const KEY = 'words_of_christ_color';
  public const FALLBACK = '#f54040';
  public const LIBRARY = 'gs_web_app/words_of_christ';
  public const DATA = '/assets/globalbiblehistory/data/words-of-christ.json';

  /**
   * A six-digit hex color in lowercase, or '' when the value is not one.
   */
  public static function clean(mixed $value): string {
    $value = is_string($value) ? trim($value) : '';
    return preg_match('/^#[0-9a-f]{6}$/iD', $value) ? strtolower($value) : '';
  }

  /**
   * The configured color, or the fallback when it is missing or invalid.
   */
  public static function color(mixed $value): string {
    return self::clean($value) ?: self::FALLBACK;
  }

  /**
   * Creates the config on sites installed before it existed. Never overwrites.
   */
  public static function install(): string {
    $config = \Drupal::configFactory()->getEditable(self::CONFIG);
    if (!$config->isNew()) {
      return 'Words of Christ settings already present.';
    }
    $source = new FileStorage(dirname(__DIR__) . '/config/install');
    $config->setData($source->read(self::CONFIG))->save();
    return 'Added the words of Christ settings.';
  }

}
