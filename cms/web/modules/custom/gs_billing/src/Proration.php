<?php

declare(strict_types=1);

namespace Drupal\gs_billing;

/**
 * Arithmetic for prorated plan switches. All amounts are integer cents.
 */
final class Proration {

  /** Smallest card charge Stripe collects in USD. */
  public const MIN_CHARGE = 50;

  /**
   * Unused share of what a period was worth, rounded to the nearest cent.
   */
  public static function unused(int $value, int $start, int $end, int $now): int {
    if ($value <= 0 || $end <= $start || $now >= $end) {
      return 0;
    }
    $left = $end - max($now, $start);
    return (int) round($value * $left / ($end - $start));
  }

  /**
   * Credit taken off the first invoice of the new plan.
   *
   * Anything left over is settled as balance afterwards. A remainder below
   * Stripe's minimum charge is left as balance instead of a tiny charge.
   */
  public static function discount(int $credit, int $price): int {
    $discount = max(0, min($credit, $price));
    $due = $price - $discount;
    if ($discount > 0 && $due > 0 && $due < self::MIN_CHARGE) {
      return max(0, $price - self::MIN_CHARGE);
    }
    return $discount;
  }

  /**
   * What the current period of a Stripe subscription was worth.
   *
   * $addedBack is plan-switch credit that discounted this invoice: it was
   * paid for earlier, so it counts. Refunded money does not count.
   *
   * @param array<string, mixed> $invoice
   */
  public static function invoiceValue(array $invoice, int $addedBack = 0, int $localRefunded = 0): int {
    if (($invoice['status'] ?? '') !== 'paid') {
      return 0;
    }
    $refunded = max(0, $localRefunded);
    if (is_array($invoice['charge'] ?? NULL)) {
      $refunded = max($refunded, (int) ($invoice['charge']['amount_refunded'] ?? 0));
    }
    $refunded = max($refunded, (int) ($invoice['post_payment_credit_notes_amount'] ?? 0));
    $total = (int) ($invoice['total'] ?? 0) + max(0, $addedBack);
    return max(0, $total - $refunded);
  }

  /**
   * Start and end of the current period on older and newer API shapes.
   *
   * @param array<string, mixed> $sub
   *
   * @return array{0: int, 1: int}
   */
  public static function period(array $sub): array {
    $item = $sub['items']['data'][0] ?? [];
    return [
      (int) ($sub['current_period_start'] ?? $item['current_period_start'] ?? 0),
      (int) ($sub['current_period_end'] ?? $item['current_period_end'] ?? 0),
    ];
  }

  /**
   * @return string
   *   A Stripe id given either as a string or an expanded object.
   */
  public static function id(mixed $v): string {
    if (is_array($v)) {
      $v = $v['id'] ?? '';
    }
    return is_string($v) ? $v : '';
  }

}
