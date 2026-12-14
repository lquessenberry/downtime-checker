<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Ads;

/**
 * Stub for the alternative network (QuietEarth). No third-party script: fixed-size
 * placeholder boxes labeled "Ad (test placeholder)", shown only when GS_ALTNET_ADS=1.
 */
final class AltnetProvider implements AdProviderInterface {

  public function id(): string {
    return 'altnet';
  }

  public function enabled(): bool {
    $v = getenv('GS_ALTNET_ADS');
    return $v !== FALSE && in_array(strtolower(trim((string) $v)), ['1', 'true', 'on', 'yes'], TRUE);
  }

  public function slotHtml(string $slot, int $width, int $height): string {
    if (!$this->enabled()) {
      return '';
    }
    $slot = preg_replace('/[^a-z0-9_-]/', '', strtolower($slot));
    return '<div class="gs-altnet-slot" data-ad-provider="altnet" data-ad-slot="' . $slot . '" style="width:' . $width . 'px;height:' . $height . 'px;max-width:100%">Ad (test placeholder) · ' . $width . '×' . $height . '</div>';
  }

}
