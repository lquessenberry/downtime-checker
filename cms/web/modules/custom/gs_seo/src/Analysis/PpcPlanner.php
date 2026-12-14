<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * Groups keywords into ad groups by shared head terms and estimates budget
 * only from real Keyword Planner CPCs. Without them, CPC stays blank.
 * Planning only: nothing here creates campaigns or spends money.
 */
final class PpcPlanner {

  /**
   * @param array<string, array{cpc_low?: ?float, cpc_high?: ?float, competition?: ?string, volume?: ?int}> $keywords
   *
   * @return list<array{ad_group: string, keywords: list<string>, match_types: list<string>, cpc_low: ?float, cpc_high: ?float, competition: ?string, est_daily_budget: ?float, cpc_source: string}>
   */
  public static function groups(array $keywords, float $clicksPerDay = 5.0): array {
    $groups = [];
    foreach ($keywords as $k => $m) {
      if (Guardrails::blockReason($k) !== NULL) {
        continue;
      }
      $terms = array_values(array_filter(preg_split('/\s+/', $k) ?: [], static fn (string $t) => mb_strlen($t) > 3 && !in_array($t, KeywordExpander::QUESTIONS, TRUE)));
      $head = $terms[0] ?? $k;
      $groups[$head][$k] = $m;
    }
    $out = [];
    foreach ($groups as $head => $kws) {
      $lows = array_filter(array_column($kws, 'cpc_low'), 'is_numeric');
      $highs = array_filter(array_column($kws, 'cpc_high'), 'is_numeric');
      $comp = array_filter(array_column($kws, 'competition'));
      $low = $lows ? round(array_sum($lows) / count($lows), 2) : NULL;
      $high = $highs ? round(array_sum($highs) / count($highs), 2) : NULL;
      $out[] = [
        'ad_group' => $head,
        'keywords' => array_keys($kws),
        'match_types' => ['phrase', 'exact'],
        'cpc_low' => $low,
        'cpc_high' => $high,
        'competition' => $comp ? (string) array_values($comp)[0] : NULL,
        'est_daily_budget' => $high !== NULL ? round($high * $clicksPerDay, 2) : NULL,
        'cpc_source' => $lows || $highs ? 'Google Ads Keyword Planner' : 'none: CPC blank until Keyword Planner credentials exist',
      ];
    }
    usort($out, static fn (array $a, array $b) => count($b['keywords']) <=> count($a['keywords']));
    return $out;
  }

}
