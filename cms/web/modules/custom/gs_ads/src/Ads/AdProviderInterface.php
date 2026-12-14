<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Ads;

/**
 * An ad provider for one brand: "adsense" (Global Status) or "altnet" (QuietEarth stub).
 */
interface AdProviderInterface {

  public function id(): string;

  /**
   * TRUE when this provider may show anything on the current request.
   */
  public function enabled(): bool;

  /**
   * HTML for one fixed-size slot, or '' when disabled.
   */
  public function slotHtml(string $slot, int $width, int $height): string;

}
