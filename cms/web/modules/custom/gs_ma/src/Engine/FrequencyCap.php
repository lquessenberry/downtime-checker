<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Engine;

/**
 * One marketing-email cap per address per UTC day, shared by gs_funnel,
 * gs_digest mail (when it exists) and gs_ma. Dual-list contacts still share
 * the same mailbox budget.
 */
final class FrequencyCap {

  public const PER_DAY = 2;

  public static function day(int $now): string {
    return gmdate('Y-m-d', $now);
  }

  public static function count(Sql $sql, string $email, int $now): int {
    $row = $sql->one('SELECT n FROM gs_ma_freq WHERE email = ? AND day = ?', [Automation::normalizeEmail($email), self::day($now)]);
    return (int) ($row['n'] ?? 0);
  }

  public static function allow(Sql $sql, string $email, int $now): bool {
    return self::count($sql, $email, $now) < self::PER_DAY;
  }

  public static function record(Sql $sql, string $email, int $now): void {
    $email = Automation::normalizeEmail($email);
    $day = self::day($now);
    $sql->exec(
      'INSERT INTO gs_ma_freq (email, day, n) VALUES (?, ?, 1)
       ON CONFLICT(email, day) DO UPDATE SET n = n + 1',
      [$email, $day]
    );
  }

}
