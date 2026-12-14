<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * Content gap: phrases competitors cover that we do not.
 *
 * Free inputs: our page titles and Search Console queries; competitor page
 * titles and URL slugs from their sitemaps and Common Crawl. Paid tools also
 * know competitors' ranking keywords; we only know what their pages are about.
 */
final class ContentGap {

  private const STOP = ['the', 'and', 'for', 'with', 'from', 'your', 'you', 'our', 'are', 'how', 'what', 'about', 'this', 'that', 'into', 'html', 'php', 'www', 'com', 'page', 'index', 'home', 'blog', 'news', 'amp'];

  /**
   * Two- and three-word phrases from titles or slugs.
   *
   * @param list<string> $texts
   * @return array<string, int> phrase => count
   */
  public static function phrases(array $texts): array {
    $out = [];
    foreach ($texts as $t) {
      $t = mb_strtolower(urldecode($t));
      $t = preg_replace('#https?://[^/]+#', ' ', $t) ?? $t;
      $w = array_values(array_filter(preg_split('/[^\p{L}\p{N}]+/u', $t, -1, PREG_SPLIT_NO_EMPTY) ?: [], static fn (string $x) => mb_strlen($x) > 2 && !in_array($x, self::STOP, TRUE) && !ctype_digit($x)));
      $seen = [];
      for ($i = 0; $i < count($w); $i++) {
        for ($n = 2; $n <= 3 && $i + $n <= count($w); $n++) {
          $seen[implode(' ', array_slice($w, $i, $n))] = TRUE;
        }
      }
      foreach (array_keys($seen) as $p) {
        $out[$p] = ($out[$p] ?? 0) + 1;
      }
    }
    return $out;
  }

  /**
   * @param list<string> $ours
   * @param array<string, list<string>> $competitors domain => titles/slugs
   *
   * @return list<array{phrase: string, competitors: int, pages: int, domains: list<string>}>
   */
  public static function gap(array $ours, array $competitors, int $limit = 100): array {
    $mine = self::phrases($ours);
    $agg = [];
    foreach ($competitors as $domain => $texts) {
      foreach (self::phrases($texts) as $p => $n) {
        if (isset($mine[$p]) || Guardrails::blockReason($p) !== NULL) {
          continue;
        }
        $agg[$p]['phrase'] = $p;
        $agg[$p]['pages'] = ($agg[$p]['pages'] ?? 0) + $n;
        $agg[$p]['domains'][] = $domain;
      }
    }
    $rows = array_map(static fn (array $r) => ['phrase' => $r['phrase'], 'competitors' => count($r['domains']), 'pages' => $r['pages'], 'domains' => $r['domains']], array_values($agg));
    usort($rows, static fn (array $a, array $b) => [$b['competitors'], $b['pages']] <=> [$a['competitors'], $a['pages']]);
    return array_slice($rows, 0, $limit);
  }

}
