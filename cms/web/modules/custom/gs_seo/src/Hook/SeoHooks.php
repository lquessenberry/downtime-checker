<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Hook;

use Drupal\Core\Hook\Attribute\Hook;

/**
 * Cron: daily rank sync and metrics snapshot, off unless enabled in settings.
 */
final class SeoHooks {

  #[Hook('cron')]
  public function cron(): void {
    if (!\Drupal::config('gs_seo.settings')->get('cron_enabled')) {
      return;
    }
    $state = \Drupal::state();
    $now = \Drupal::time()->getRequestTime();
    if ($now - (int) $state->get('gs_seo.cron_last', 0) < 86400) {
      return;
    }
    $state->set('gs_seo.cron_last', $now);
    $kit = \Drupal::service('gs_seo.toolkit');
    $r = $kit->rankSync(5);
    $m = $kit->metricsSnapshot();
    \Drupal::logger('gs_seo')->info('SEO cron: @rows rank rows, metrics: @done.', ['@rows' => $r['rows'], '@done' => implode(', ', $m['done'])]);
  }

}
