<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Site\Settings;

/**
 * First-party campaign events. Session hashes are daily-salted; no IP is stored.
 */
final class EventLog {

  public const TYPES = [
    'hub_view', 'tour_start', 'tour_complete', 'quiz_start', 'quiz_complete',
    'result_share', 'map_open', 'form_view', 'lead_submit', 'terminal_session',
    'terminal_command', 'puzzle_solved', 'poster_code',
  ];

  public function __construct(
    private readonly Connection $db,
    private readonly TimeInterface $time,
  ) {}

  /**
   * @param array<string, string> $utm
   */
  public function record(string $type, string $path, string $sessionSeed, array $utm = [], string $detail = ''): void {
    if (!in_array($type, self::TYPES, TRUE)) {
      return;
    }
    $hash = substr(hash('sha256', Settings::getHashSalt() . gmdate('Y-m-d') . '|' . $sessionSeed), 0, 32);
    $this->db->insert('gs_explore_event')->fields([
      'created' => $this->time->getRequestTime(),
      'event_type' => $type,
      'path' => substr($path, 0, 255),
      'session_hash' => $hash,
      'utm_source' => substr((string) ($utm['utm_source'] ?? ''), 0, 64),
      'utm_medium' => substr((string) ($utm['utm_medium'] ?? ''), 0, 64),
      'utm_campaign' => substr((string) ($utm['utm_campaign'] ?? ''), 0, 64),
      'detail' => substr($detail, 0, 128),
    ])->execute();

    try {
      $storage = \Drupal::entityTypeManager()->getStorage('gs_analytics_event');
      $storage->create([
        'event_type' => substr($type, 0, 32),
        'path' => substr($path, 0, 255),
        'session_hash' => $hash,
        'utm_source' => substr((string) ($utm['utm_source'] ?? ''), 0, 64),
        'utm_medium' => substr((string) ($utm['utm_medium'] ?? ''), 0, 64),
        'utm_campaign' => substr((string) ($utm['utm_campaign'] ?? ''), 0, 64),
        'app_surface' => 'web',
      ])->save();
    }
    catch (\Throwable) {
      // Analytics entity may be unavailable on a partial install.
    }
  }

}
