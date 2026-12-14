<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * Per-page technical checks for the site audit, plus cross-page checks.
 */
final class AuditRules {

  /**
   * @param array<string, string> $headers lower-case header names
   *
   * @return array{issues: list<array{level: string, code: string, message: string}>, data: array<string, mixed>, links: list<string>}
   */
  public static function page(string $url, int $status, array $headers, string $html): array {
    $issues = [];
    $add = static function (string $level, string $code, string $message) use (&$issues): void {
      $issues[] = ['level' => $level, 'code' => $code, 'message' => $message];
    };
    $data = ['status' => $status];
    if ($status >= 400) {
      $add('error', 'http_status', "Returns HTTP $status.");
      return ['issues' => $issues, 'data' => $data, 'links' => []];
    }
    if ($status >= 300) {
      $add('notice', 'redirect', "Redirects (HTTP $status) to " . ($headers['location'] ?? '?') . '.');
      return ['issues' => $issues, 'data' => $data, 'links' => []];
    }
    $dom = Html::load($html);
    $jsonLd = Html::jsonLd($dom);
    $metas = Html::metas($dom);
    $linkTags = Html::linkTags($dom);
    $titles = Html::tags($dom, 'title');
    $title = $titles[0] ?? '';
    $h1 = Html::tags($dom, 'h1');
    $data += ['title' => $title, 'meta_description' => $metas['description'] ?? '', 'h1' => $h1, 'bytes' => strlen($html)];
    $tl = mb_strlen($title);
    if ($title === '') {
      $add('error', 'title_missing', 'No <title>.');
    }
    elseif ($tl > 65) {
      $add('warning', 'title_long', "Title is $tl characters; Google usually cuts near 60.");
    }
    elseif ($tl < 15) {
      $add('warning', 'title_short', "Title is only $tl characters.");
    }
    if (($why = Guardrails::blockReason($title . ' ' . ($metas['description'] ?? '') . ' ' . ($metas['keywords'] ?? ''))) !== NULL) {
      $add('error', 'blocked_term', 'Title or meta: ' . $why);
    }
    $md = $metas['description'] ?? '';
    if ($md === '') {
      $add('warning', 'meta_missing', 'No meta description.');
    }
    elseif (mb_strlen($md) > 160) {
      $add('notice', 'meta_long', 'Meta description is over 160 characters.');
    }
    if (count($h1) === 0) {
      $add('warning', 'h1_missing', 'No H1.');
    }
    elseif (count($h1) > 1) {
      $add('notice', 'h1_multiple', count($h1) . ' H1 tags.');
    }
    $canon = '';
    $hreflang = [];
    foreach ($linkTags as $l) {
      if ($l['rel'] === 'canonical') {
        $canon = Html::absolute($l['href'], $url);
      }
      if ($l['rel'] === 'alternate' && $l['hreflang'] !== '') {
        $hreflang[$l['hreflang']] = Html::absolute($l['href'], $url);
      }
    }
    $data['canonical'] = $canon;
    $data['hreflang'] = $hreflang;
    if ($canon === '') {
      $add('warning', 'canonical_missing', 'No canonical link.');
    }
    elseif (rtrim($canon, '/') !== rtrim(preg_replace('/[?#].*$/', '', $url) ?? $url, '/')) {
      $add('notice', 'canonical_other', "Canonical points elsewhere: $canon");
    }
    $robots = mb_strtolower(($metas['robots'] ?? '') . ' ' . ($headers['x-robots-tag'] ?? ''));
    if (str_contains($robots, 'noindex')) {
      $add('notice', 'noindex', 'Page is noindex.');
      $data['noindex'] = TRUE;
    }
    if ($hreflang) {
      foreach (array_keys($hreflang) as $code) {
        if ($code !== 'x-default' && !preg_match('/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/', $code)) {
          $add('warning', 'hreflang_code', "Bad hreflang code: $code");
        }
      }
      if (!isset($hreflang['x-default'])) {
        $add('notice', 'hreflang_default', 'hreflang set without x-default.');
      }
    }
    $schema = SchemaValidator::validate($jsonLd);
    $data['schema_types'] = $schema['types'];
    foreach ($schema['errors'] as $e) {
      $add('warning', 'schema', $e);
    }
    if (!$jsonLd) {
      $add('notice', 'schema_none', 'No JSON-LD structured data.');
    }
    [$imgs, $noAlt] = Html::images($dom);
    if ($noAlt) {
      $add('notice', 'img_alt', "$noAlt of $imgs images lack alt text.");
    }
    $links = [];
    foreach (Html::links($dom) as $href) {
      $abs = Html::absolute($href, $url);
      if ($abs !== '') {
        $links[] = $abs;
        if (str_starts_with($url, 'https://') && str_starts_with($abs, 'http://') && parse_url($abs, PHP_URL_HOST) === parse_url($url, PHP_URL_HOST)) {
          $add('notice', 'mixed_link', "Internal http:// link: $abs");
        }
      }
    }
    if (strlen($html) > 2_000_000) {
      $add('notice', 'page_size', 'HTML is over 2 MB.');
    }
    return ['issues' => $issues, 'data' => $data, 'links' => array_values(array_unique($links))];
  }

  /**
   * Cross-page checks: duplicate titles and descriptions, broken internal
   * links, hreflang return links.
   *
   * @param array<string, array{data: array<string, mixed>, links: list<string>}> $pages url => page result
   * @param array<string, int> $statuses url => HTTP status for every fetched or checked link
   *
   * @return list<array{level: string, code: string, message: string, url: string}>
   */
  public static function site(array $pages, array $statuses): array {
    $out = [];
    $byTitle = [];
    $byMeta = [];
    foreach ($pages as $url => $p) {
      if (!empty($p['data']['title'])) {
        $byTitle[$p['data']['title']][] = $url;
      }
      if (!empty($p['data']['meta_description'])) {
        $byMeta[$p['data']['meta_description']][] = $url;
      }
      foreach ($p['links'] as $l) {
        if (isset($statuses[$l]) && $statuses[$l] >= 400) {
          $out[] = ['level' => 'error', 'code' => 'broken_link', 'message' => "Links to $l (HTTP {$statuses[$l]}).", 'url' => $url];
        }
      }
      foreach (($p['data']['hreflang'] ?? []) as $code => $alt) {
        if ($alt !== $url && isset($pages[$alt]) && !in_array($url, $pages[$alt]['data']['hreflang'] ?? [], TRUE)) {
          $out[] = ['level' => 'warning', 'code' => 'hreflang_return', 'message' => "hreflang $code to $alt has no return link.", 'url' => $url];
        }
      }
    }
    foreach ($byTitle as $t => $urls) {
      if (count($urls) > 1) {
        $out[] = ['level' => 'warning', 'code' => 'title_duplicate', 'message' => count($urls) . ' pages share the title "' . mb_substr($t, 0, 80) . '".', 'url' => $urls[0]];
      }
    }
    foreach ($byMeta as $urls) {
      if (count($urls) > 1) {
        $out[] = ['level' => 'notice', 'code' => 'meta_duplicate', 'message' => count($urls) . ' pages share one meta description.', 'url' => $urls[0]];
      }
    }
    return $out;
  }

}
