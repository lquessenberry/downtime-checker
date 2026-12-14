<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * "GS Authority": our own 0-100 domain score from free, open data.
 *
 * score = 100 * weighted mean of the inputs we have, with weights
 *   referring domains 0.35, Open PageRank 0.25, Tranco rank 0.20,
 *   Common Crawl host-graph harmonic centrality rank 0.10, age 0.10.
 * Missing inputs are dropped and the weights renormalized; coverage reports
 * how much of the weight was backed by data.
 *
 * Normalizations (each 0-1):
 * - rd = log10(1 + referring domains) / log10(1 + 10000)
 * - opr = Open PageRank (0-10) / 10
 * - tranco = 1 - log10(rank) / 6 (rank 1 => 1, rank 1,000,000 => 0)
 * - hc = 1 - log10(rank) / 8 (Common Crawl host graph has ~10^8 hosts)
 * - age = years since the first Wayback Machine capture / 15
 *
 * It is not Domain Rating or Domain Authority: those come from proprietary
 * link indexes. Ours is transparent and repeatable, and good for comparing
 * domains we measure the same way.
 */
final class AuthorityScore {

  private const WEIGHTS = ['rd' => 0.35, 'opr' => 0.25, 'tranco' => 0.20, 'hc' => 0.10, 'age' => 0.10];

  /**
   * @param array{referring_domains?: ?int, open_pagerank?: ?float, tranco_rank?: ?int, cc_harmonic_rank?: ?int, first_seen_year?: ?int} $in
   *
   * @return array{score: int, coverage: float, parts: array<string, float>}
   */
  public static function score(array $in, ?int $thisYear = NULL): array {
    $thisYear ??= (int) gmdate('Y');
    $parts = [];
    if (isset($in['referring_domains'])) {
      $parts['rd'] = min(1.0, log10(1 + max(0, $in['referring_domains'])) / log10(10001));
    }
    if (isset($in['open_pagerank'])) {
      $parts['opr'] = max(0.0, min(1.0, $in['open_pagerank'] / 10));
    }
    if (!empty($in['tranco_rank'])) {
      $parts['tranco'] = max(0.0, min(1.0, 1 - log10($in['tranco_rank']) / 6));
    }
    if (!empty($in['cc_harmonic_rank'])) {
      $parts['hc'] = max(0.0, min(1.0, 1 - log10($in['cc_harmonic_rank']) / 8));
    }
    if (!empty($in['first_seen_year'])) {
      $parts['age'] = max(0.0, min(1.0, ($thisYear - $in['first_seen_year']) / 15));
    }
    $w = 0.0;
    $sum = 0.0;
    foreach ($parts as $k => $v) {
      $w += self::WEIGHTS[$k];
      $sum += self::WEIGHTS[$k] * $v;
    }
    return [
      'score' => $w > 0 ? (int) round(100 * $sum / $w) : 0,
      'coverage' => round($w, 2),
      'parts' => array_map(static fn (float $v) => round($v, 3), $parts),
    ];
  }

}
