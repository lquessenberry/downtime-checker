<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Ads;

/**
 * The existing AdSense path. Its script and slots stay in AdsHooks and AdsGate
 * (unchanged behaviour); this wrapper only reports the gate for the abstraction.
 */
final class AdsenseProvider implements AdProviderInterface {

  public function id(): string {
    return 'adsense';
  }

  public function enabled(): bool {
    return \Drupal::service('gs_ads.gate')->scriptAllowed();
  }

  public function slotHtml(string $slot, int $width, int $height): string {
    // AdSense slots render through the gs_ads_slot theme hook as before.
    return '';
  }

}
