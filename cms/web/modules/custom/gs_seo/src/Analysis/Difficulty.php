<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * Keyword difficulty estimate (0-100) from free signals only.
 *
 * KD = round(100 * (0.40 A + 0.20 L + 0.15 I + 0.15 D + 0.10 G))
 *
 * - A, authority of who ranks: mean of top-10 domain authority (0-1) from the
 *   latest stored SERP snapshot, scored by GS Authority. No snapshot: 0.5 and
 *   confidence "low".
 * - L, head-term factor: 1 word 1.0, 2 words 0.7, 3 words 0.45, 4+ words 0.25.
 * - I, intent: transactional 1.0, commercial 0.8, navigational 0.6,
 *   informational 0.4, question 0.3.
 * - D, demand: log10(1 + monthly demand) / 6, capped at 1. Demand is Search
 *   Console impressions when we have them, else Bing keyword impressions, else
 *   Wikipedia pageviews of the topic article.
 * - G, our gap: (position - 1) / 50 capped at 1 when we already rank in
 *   Search Console; 1 when we do not rank.
 *
 * This is an estimate, not clickstream data: Ahrefs, Mangools and Moz model
 * difficulty from their own backlink indexes and SERP crawls, which free data
 * cannot match. Treat it as a ranking order within our own lists.
 */
final class Difficulty {

  private const INTENT = ['transactional' => 1.0, 'commercial' => 0.8, 'navigational' => 0.6, 'informational' => 0.4, 'question' => 0.3];

  /**
   * @param list<float> $serpAuthority
   *   0-1 authority of the top results (empty when no snapshot).
   *
   * @return array{score: int, confidence: string, factors: array<string, float>}
   */
  public static function estimate(string $keyword, array $serpAuthority = [], ?float $demand = NULL, ?float $ourPosition = NULL): array {
    $words = count(preg_split('/\s+/', trim($keyword)) ?: []);
    $a = $serpAuthority ? array_sum(array_slice($serpAuthority, 0, 10)) / min(10, count($serpAuthority)) : 0.5;
    $l = match (TRUE) {
      $words <= 1 => 1.0,
      $words === 2 => 0.7,
      $words === 3 => 0.45,
      default => 0.25,
    };
    $i = self::INTENT[KeywordExpander::intent($keyword)];
    $d = $demand === NULL ? 0.3 : min(1.0, log10(1 + max(0.0, $demand)) / 6);
    $g = $ourPosition === NULL ? 1.0 : min(1.0, max(0.0, ($ourPosition - 1) / 50));
    $score = (int) round(100 * (0.40 * $a + 0.20 * $l + 0.15 * $i + 0.15 * $d + 0.10 * $g));
    $known = ($serpAuthority ? 1 : 0) + ($demand !== NULL ? 1 : 0) + ($ourPosition !== NULL ? 1 : 0);
    return [
      'score' => max(0, min(100, $score)),
      'confidence' => $known >= 2 ? 'medium' : ($known === 1 ? 'low' : 'very low'),
      'factors' => ['authority' => round($a, 3), 'head_term' => $l, 'intent' => $i, 'demand' => round($d, 3), 'gap' => round($g, 3)],
    ];
  }

}
