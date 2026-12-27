<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\gs_ma\Engine\Flag;

/**
 * Cron runner and first-party tracker attachment.
 */
final class MaHooks {

  #[Hook('cron')]
  public function cron(): void {
    if (!Flag::enabled()) {
      return;
    }
    try {
      $engine = \Drupal::service('gs_ma.engine');
      $now = \Drupal::time()->getRequestTime();
      $engine->rebuildSegments($now);
      $engine->enrollFromTriggers($now);
      $counts = $engine->runDue($now, 40);
      \Drupal::logger('gs_ma')->info('Automation cron: @c', ['@c' => json_encode($counts)]);
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_ma')->error('Automation cron failed: @m', ['@m' => $e->getMessage()]);
    }
  }

  #[Hook('page_attachments')]
  public function attachments(array &$attachments): void {
    if (!Flag::enabled()) {
      return;
    }
    $attachments['#attached']['library'][] = 'gs_ma/track';
  }

  /**
   * Funnel signups also enter the automation lists when the flag is on.
   *
   * @param array<string, mixed> $lead
   */
  public static function onFunnelLead(array $lead): void {
    if (!Flag::enabled()) {
      return;
    }
    try {
      $host = \Drupal::request()->getHost();
      \Drupal::service('gs_ma.engine')->signup([
        'email' => $lead['email'] ?? '',
        'consent' => 1,
        'domain' => $host,
        'persona' => $lead['persona_slug'] ?? '',
        'path' => $lead['source_path'] ?? '/',
        'utm_source' => $lead['utm_source'] ?? '',
        'utm_medium' => $lead['utm_medium'] ?? '',
        'utm_campaign' => $lead['utm_campaign'] ?? '',
      ], \Drupal::time()->getRequestTime());
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_ma')->error('Funnel bridge failed: @m', ['@m' => $e->getMessage()]);
    }
  }

}
