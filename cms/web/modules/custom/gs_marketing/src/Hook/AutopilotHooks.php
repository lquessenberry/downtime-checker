<?php

declare(strict_types=1);

namespace Drupal\gs_marketing\Hook;

use Drupal\Core\Hook\Attribute\Hook;

/**
 * Daily autopilot drafting on cron, off unless state gs_marketing.autopilot_cron is set.
 */
final class AutopilotHooks {

  #[Hook('cron')]
  public function cron(): void {
    $r = \Drupal::service('gs_marketing.autopilot')->cron();
    if ($r !== NULL) {
      \Drupal::logger('gs_marketing')->info('Autopilot drafted @q for approval, @b blocked by rules. Nothing was sent.', ['@q' => $r['queued'], '@b' => $r['blocked']]);
    }
  }

}
