<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

/**
 * Shared HMAC check for welcome-email cron. Same secret as digest ingest.
 *
 * Funnel and gs_ma state live in each brand database, so this endpoint is
 * intentionally not control-plane only. Replay protection uses a timestamp
 * and a one-time signature window.
 */
final class FunnelCronAuth {

  public const MAX_SKEW = 300;

  public static function secret(): string {
    $env = getenv('FEATURE_DROP_INGEST_SECRET');
    if (is_string($env) && trim($env) !== '') {
      return trim($env);
    }
    $private = getenv('DRUPAL_PRIVATE_PATH') ?: '/data/private';
    $file = rtrim($private, '/') . '/feature-drop-ingest.secret';
    return is_readable($file) ? trim((string) file_get_contents($file)) : '';
  }

  public static function verifyHmac(string $body, string $header, string $secret): bool {
    if ($secret === '' || $header === '') {
      return FALSE;
    }
    return hash_equals('sha256=' . hash_hmac('sha256', $body, $secret), trim($header));
  }

  public static function sign(string $body, string $timestamp, string $secret): string {
    return 'sha256=' . hash_hmac('sha256', $timestamp . "\n" . $body, $secret);
  }

  public static function verifyTimedHmac(string $body, string $header, string $timestamp, string $secret, int $now, int $skew = self::MAX_SKEW): bool {
    if ($secret === '' || $header === '' || !ctype_digit($timestamp)) {
      return FALSE;
    }
    if (abs($now - (int) $timestamp) > $skew) {
      return FALSE;
    }
    return hash_equals(self::sign($body, $timestamp, $secret), trim($header));
  }

  public static function replayKey(string $timestamp, string $header): string {
    return hash('sha256', $timestamp . '|' . trim($header));
  }

  /**
   * Records this signature once. A second insert of the same key fails, so
   * two simultaneous replays cannot both pass.
   */
  public static function claimReplay(string $key, int $now, int $ttl = self::MAX_SKEW): bool {
    $db = \Drupal::database();
    $schema = $db->schema();
    if (!$schema->tableExists('gs_funnel_cron_replay')) {
      return FALSE;
    }
    $db->delete('gs_funnel_cron_replay')
      ->condition('expires', $now, '<')
      ->execute();
    try {
      $db->insert('gs_funnel_cron_replay')
        ->fields([
          'id' => $key,
          'expires' => $now + $ttl,
        ])
        ->execute();
      return TRUE;
    }
    catch (\Throwable) {
      return FALSE;
    }
  }

}
