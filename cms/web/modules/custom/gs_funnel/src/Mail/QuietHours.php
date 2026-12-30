<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Mail;

/**
 * Marketing email waits through the subscriber's night.
 *
 * Default zone is America/Chicago. Quiet hours are 9 PM up to 8 AM local time.
 * Transactional account and payment mail does not use this check.
 */
final class QuietHours {

  public const DEFAULT_TZ = 'America/Chicago';

  public const START_HOUR = 21;

  public const END_HOUR = 8;

  public static function timezone(string $raw): string {
    $raw = trim($raw);
    if ($raw !== '' && in_array($raw, timezone_identifiers_list(), TRUE)) {
      return $raw;
    }
    return self::DEFAULT_TZ;
  }

  public static function isQuiet(int $now, string $timezone): bool {
    $hour = (int) (new \DateTimeImmutable('@' . $now))
      ->setTimezone(new \DateTimeZone(self::timezone($timezone)))
      ->format('G');
    return $hour >= self::START_HOUR || $hour < self::END_HOUR;
  }

  /**
   * The next 8 AM in the subscriber's zone, or $now when it is already daytime.
   */
  public static function nextOpen(int $now, string $timezone): int {
    if (!self::isQuiet($now, $timezone)) {
      return $now;
    }
    $zone = new \DateTimeZone(self::timezone($timezone));
    $local = (new \DateTimeImmutable('@' . $now))->setTimezone($zone);
    $open = $local->setTime(self::END_HOUR, 0);
    if ($open <= $local) {
      $open = $open->modify('+1 day');
    }
    return $open->getTimestamp();
  }

}
