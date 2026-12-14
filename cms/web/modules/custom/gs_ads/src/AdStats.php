<?php

declare(strict_types=1);

namespace Drupal\gs_ads;

use Drupal\Core\Database\Connection;

/**
 * Cached ad earnings per day, network, domain and placement (table gs_ads_stats).
 *
 * Rows only ever come from the networks: the Adsterra stats API on cron, or
 * an AdSense report CSV an admin uploads. Nothing here estimates or invents.
 */
final class AdStats {

  public const TABLE = 'gs_ads_stats';

  public function __construct(private readonly Connection $db) {}

  public function ready(): bool {
    return $this->db->schema()->tableExists(self::TABLE);
  }

  /**
   * @param array{day: string, impressions: int, clicks: int, revenue: float} $row
   */
  public function upsert(string $network, string $domainKey, string $vertical, string $placement, array $row, string $source): void {
    $this->db->merge(self::TABLE)
      ->keys(['network' => $network, 'day' => $row['day'], 'domain_key' => $domainKey, 'placement' => $placement])
      ->fields([
        'vertical' => $vertical,
        'impressions' => (int) $row['impressions'],
        'clicks' => (int) $row['clicks'],
        'revenue' => (float) $row['revenue'],
        'source' => $source,
        'updated' => \Drupal::time()->getRequestTime(),
      ])
      ->execute();
  }

  /**
   * Totals grouped by one dimension over the last $days days.
   *
   * @return list<array{key: string, impressions: int, clicks: int, revenue: float, ecpm: ?float}>
   */
  public function summary(string $by, int $days = 30): array {
    if (!$this->ready() || !in_array($by, ['domain_key', 'vertical', 'network', 'day'], TRUE)) {
      return [];
    }
    $since = gmdate('Y-m-d', \Drupal::time()->getRequestTime() - $days * 86400);
    $q = $this->db->select(self::TABLE, 's');
    $q->addField('s', $by, 'k');
    $q->addExpression('SUM(impressions)', 'imp');
    $q->addExpression('SUM(clicks)', 'clk');
    $q->addExpression('SUM(revenue)', 'rev');
    $q->condition('day', $since, '>=')->groupBy($by)->orderBy($by === 'day' ? 'k' : 'rev', 'DESC');
    $out = [];
    foreach ($q->execute() as $r) {
      $imp = (int) $r->imp;
      $rev = (float) $r->rev;
      $out[] = ['key' => (string) $r->k, 'impressions' => $imp, 'clicks' => (int) $r->clk, 'revenue' => $rev, 'ecpm' => AdRules::ecpm($rev, $imp)];
    }
    return $out;
  }

  public function count(): int {
    return $this->ready() ? (int) $this->db->select(self::TABLE)->countQuery()->execute()->fetchField() : 0;
  }

}
