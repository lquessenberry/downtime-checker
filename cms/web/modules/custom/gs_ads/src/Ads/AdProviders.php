<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Ads;

/**
 * Picks the ad provider per path: QuietEarth paths use altnet and never AdSense.
 */
final class AdProviders {

  public const QUIETEARTH_PREFIX = '/quietearth';

  public static function isQuietEarthPath(string $path): bool {
    return $path === self::QUIETEARTH_PREFIX || str_starts_with($path, self::QUIETEARTH_PREFIX . '/');
  }

  public static function forPath(string $path): AdProviderInterface {
    return self::isQuietEarthPath($path) ? new AltnetProvider() : new AdsenseProvider();
  }

  public static function placeholderCss(): string {
    return '.gs-altnet-slot{display:flex;align-items:center;justify-content:center;margin:14px auto;border:1px dashed #5b6b60;background:repeating-linear-gradient(45deg,#0d100e,#0d100e 8px,#111512 8px,#111512 16px);color:#8a968c;font:12px ui-monospace,monospace;letter-spacing:.06em}';
  }

}
