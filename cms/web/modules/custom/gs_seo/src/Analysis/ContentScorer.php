<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * On-page content score (0-100) for a page against one target keyword.
 *
 * Checks and points (total 100):
 * title has keyword 15 (partial 8); title 30-65 chars 5; meta description
 * 70-160 chars 5 and has keyword 5; H1 has keyword 10; keyword in the first
 * 100 words 10; density 0.5-2.5% 10 (over 3% scores 0 as stuffing); words
 * 300+ 5 and 800+ 5 more; an H2 or H3 with a keyword term 5; 2+ internal
 * links 5; 1+ outbound source link 5; every image has alt text 5; slug has a
 * keyword term 5; average sentence 25 words or fewer 5.
 *
 * A guardrail-blocked keyword scores 0.
 */
final class ContentScorer {

  /**
   * @param array{title?: string, meta?: string, html?: string, url?: string, site_host?: string} $page
   *
   * @return array{score: int, keyword: string, words: int, density: float, checks: list<array{check: string, points: int, max: int, reason: string}>}
   */
  public static function score(array $page, string $keyword): array {
    $kw = Guardrails::normalize($keyword);
    $block = Guardrails::blockReason($kw);
    if ($block !== NULL) {
      return ['score' => 0, 'keyword' => $kw, 'words' => 0, 'density' => 0.0, 'checks' => [['check' => 'guardrail', 'points' => 0, 'max' => 100, 'reason' => $block]]];
    }
    $title = mb_strtolower($page['title'] ?? '');
    $meta = mb_strtolower($page['meta'] ?? '');
    $html = $page['html'] ?? '';
    $terms = array_values(array_filter(preg_split('/\s+/', $kw) ?: [], static fn (string $t) => mb_strlen($t) > 2));
    $terms = $terms ?: [$kw];
    $dom = Html::load($html);
    $text = mb_strtolower(Html::text($dom));
    $words = preg_split('/[^\p{L}\p{N}\'-]+/u', $text, -1, PREG_SPLIT_NO_EMPTY) ?: [];
    $wc = count($words);
    $occ = $kw === '' ? 0 : substr_count(' ' . implode(' ', $words) . ' ', ' ' . $kw . ' ');
    $kwLen = max(1, count(preg_split('/\s+/', $kw) ?: []));
    $density = $wc ? round(100 * $occ * $kwLen / $wc, 2) : 0.0;
    $h1 = mb_strtolower(implode(' ', Html::tags($dom, 'h1')));
    $sub = mb_strtolower(implode(' ', array_merge(Html::tags($dom, 'h2'), Html::tags($dom, 'h3'))));
    $first100 = implode(' ', array_slice($words, 0, 100));
    $links = Html::links($dom);
    $host = mb_strtolower($page['site_host'] ?? '');
    $internal = 0;
    $outbound = 0;
    foreach ($links as $href) {
      $h = parse_url($href, PHP_URL_HOST);
      if ($h === NULL || $h === FALSE || ($host !== '' && str_ends_with(mb_strtolower((string) $h), $host))) {
        $internal += str_starts_with($href, '#') ? 0 : 1;
      }
      else {
        $outbound++;
      }
    }
    [$imgs, $noAlt] = Html::images($dom);
    $sentences = preg_split('/[.!?]+\s/u', $text, -1, PREG_SPLIT_NO_EMPTY) ?: [];
    $avgSentence = $sentences ? $wc / count($sentences) : 0;
    $slug = mb_strtolower((string) parse_url($page['url'] ?? '', PHP_URL_PATH));
    $has = static fn (string $hay, string $needle) => $needle !== '' && str_contains($hay, $needle);
    $any = static function (string $hay) use ($terms): bool {
      foreach ($terms as $t) {
        if (str_contains($hay, $t)) {
          return TRUE;
        }
      }
      return FALSE;
    };
    $tl = mb_strlen($page['title'] ?? '');
    $ml = mb_strlen($page['meta'] ?? '');
    $c = [];
    $add = static function (string $check, int $points, int $max, string $reason) use (&$c): void {
      $c[] = ['check' => $check, 'points' => $points, 'max' => $max, 'reason' => $reason];
    };
    $add('title_keyword', $has($title, $kw) ? 15 : ($any($title) ? 8 : 0), 15, $has($title, $kw) ? 'Title has the exact keyword.' : ($any($title) ? 'Title has part of the keyword; use the full phrase.' : 'Put the keyword in the title.'));
    $add('title_length', $tl >= 30 && $tl <= 65 ? 5 : 0, 5, "Title is $tl characters (aim for 30 to 65).");
    $add('meta_length', $ml >= 70 && $ml <= 160 ? 5 : 0, 5, $ml ? "Meta description is $ml characters (aim for 70 to 160)." : 'Add a meta description.');
    $add('meta_keyword', $any($meta) ? 5 : 0, 5, $any($meta) ? 'Meta description mentions the keyword.' : 'Mention the keyword in the meta description.');
    $add('h1_keyword', $any($h1) ? 10 : 0, 10, $h1 === '' ? 'Add one H1.' : ($any($h1) ? 'H1 mentions the keyword.' : 'Mention the keyword in the H1.'));
    $add('intro_keyword', $has($first100, $kw) ? 10 : ($any($first100) ? 5 : 0), 10, $has($first100, $kw) ? 'Keyword appears in the first 100 words.' : 'Use the keyword in the first 100 words.');
    $add('density', $density > 3 ? 0 : ($density >= 0.5 && $density <= 2.5 ? 10 : 5), 10, $density > 3 ? "Density $density% reads as stuffing; cut repeats." : "Keyword density is $density% (aim for 0.5 to 2.5%).");
    $add('length_300', $wc >= 300 ? 5 : 0, 5, "$wc words" . ($wc < 300 ? '; thin pages rarely rank, aim for 300+.' : '.'));
    $add('length_800', $wc >= 800 ? 5 : 0, 5, $wc >= 800 ? 'Long enough to cover the topic.' : 'Pages that rank for broad terms usually run 800+ words.');
    $add('subheading', $any($sub) ? 5 : 0, 5, $any($sub) ? 'A subheading uses a keyword term.' : 'Use a keyword term in an H2 or H3.');
    $add('internal_links', $internal >= 2 ? 5 : 0, 5, "$internal internal links (aim for 2+).");
    $add('outbound_source', $outbound >= 1 ? 5 : 0, 5, $outbound ? 'Links to a source.' : 'Link the data source; every page should cite where data comes from.');
    $add('image_alt', $imgs === 0 || $noAlt === 0 ? 5 : 0, 5, $imgs === 0 ? 'No images.' : ($noAlt ? "$noAlt of $imgs images lack alt text." : 'All images have alt text.'));
    $add('slug', $any($slug) ? 5 : 0, 5, $any($slug) ? 'URL slug has a keyword term.' : 'URL slug lacks the keyword (do not change live URLs without a redirect).');
    $add('readability', $avgSentence > 0 && $avgSentence <= 25 ? 5 : 0, 5, 'Average sentence is ' . round($avgSentence) . ' words (aim for 25 or fewer).');
    $score = array_sum(array_column($c, 'points'));
    return ['score' => (int) $score, 'keyword' => $kw, 'words' => $wc, 'density' => $density, 'checks' => $c];
  }

}
