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
    self::runBatches(40);
  }

  /**
   * Shared batch runner for Drupal cron, HMAC funnel cron, and digest cron.
   *
   * @return array<string, int|string>
   */
  public static function runBatches(int $limit = 40): array {
    if (!Flag::enabled()) {
      return ['skipped' => 'flag_off'];
    }
    try {
      $engine = \Drupal::service('gs_ma.engine');
      $now = \Drupal::time()->getRequestTime();
      $engine->rebuildSegments($now);
      $engine->enrollFromTriggers($now);
      $counts = $engine->runDue($now, $limit);
      \Drupal::logger('gs_ma')->info('Automation cron: @c', ['@c' => json_encode($counts)]);
      return $counts;
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_ma')->error('Automation cron failed: @m', ['@m' => $e->getMessage()]);
      return ['error' => 'ma_cron_failed'];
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
      $engine = \Drupal::service('gs_ma.engine');
      $now = \Drupal::time()->getRequestTime();
      $payload = [
        'email' => $lead['email'] ?? '',
        'consent' => 1,
        'domain' => $host,
        'list' => $lead['list'] ?? '',
        'persona' => $lead['persona_slug'] ?? $lead['persona'] ?? '',
        'path' => $lead['source_path'] ?? '/',
        'utm_source' => $lead['utm_source'] ?? '',
        'utm_medium' => $lead['utm_medium'] ?? '',
        'utm_campaign' => $lead['utm_campaign'] ?? '',
        'timezone' => $lead['timezone'] ?? '',
      ];
      $engine->signup($payload, $now);
      $also = strtolower(trim((string) ($lead['also_list'] ?? '')));
      if (!empty($lead['also_consent']) && in_array($also, ['globalstatus', 'quietearth'], TRUE) && $also !== ($payload['list'] ?: '')) {
        $payload['list'] = $also;
        $engine->signup($payload, $now);
      }
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_ma')->error('Funnel bridge failed: @m', ['@m' => $e->getMessage()]);
    }
  }

}
