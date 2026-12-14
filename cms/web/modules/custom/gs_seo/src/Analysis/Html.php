<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Analysis;

/**
 * Small DOM helpers for the scorer and the audit (plain PHP, ext-dom).
 */
final class Html {

  public static function load(string $html): \DOMDocument {
    $dom = new \DOMDocument();
    if (trim($html) !== '') {
      $prev = libxml_use_internal_errors(TRUE);
      $dom->loadHTML('<?xml encoding="utf-8"?>' . $html, LIBXML_NONET | LIBXML_NOWARNING | LIBXML_NOERROR);
      libxml_clear_errors();
      libxml_use_internal_errors($prev);
    }
    return $dom;
  }

  public static function text(\DOMDocument $dom): string {
    $x = new \DOMXPath($dom);
    foreach (iterator_to_array($x->query('//script|//style|//noscript') ?: []) as $n) {
      $n->parentNode?->removeChild($n);
    }
    return trim(preg_replace('/\s+/u', ' ', $dom->textContent) ?? '');
  }

  /**
   * @return list<string>
   */
  public static function tags(\DOMDocument $dom, string $tag): array {
    $out = [];
    foreach ($dom->getElementsByTagName($tag) as $n) {
      $out[] = trim(preg_replace('/\s+/u', ' ', $n->textContent) ?? '');
    }
    return $out;
  }

  /**
   * @return list<string>
   */
  public static function links(\DOMDocument $dom): array {
    $out = [];
    foreach ($dom->getElementsByTagName('a') as $a) {
      $h = trim($a->getAttribute('href'));
      if ($h !== '' && !preg_match('/^(mailto|tel|javascript):/i', $h)) {
        $out[] = $h;
      }
    }
    return $out;
  }

  /**
   * @return array{0: int, 1: int} [images, images without alt]
   */
  public static function images(\DOMDocument $dom): array {
    $n = 0;
    $missing = 0;
    foreach ($dom->getElementsByTagName('img') as $img) {
      $n++;
      if (!$img->hasAttribute('alt')) {
        $missing++;
      }
    }
    return [$n, $missing];
  }

  /**
   * @return array<string, string> name/property => content
   */
  public static function metas(\DOMDocument $dom): array {
    $out = [];
    foreach ($dom->getElementsByTagName('meta') as $m) {
      $k = mb_strtolower($m->getAttribute('name') ?: $m->getAttribute('property'));
      if ($k !== '') {
        $out[$k] = $m->getAttribute('content');
      }
    }
    return $out;
  }

  /**
   * @return list<array{rel: string, href: string, hreflang: string}>
   */
  public static function linkTags(\DOMDocument $dom): array {
    $out = [];
    foreach ($dom->getElementsByTagName('link') as $l) {
      $out[] = ['rel' => mb_strtolower($l->getAttribute('rel')), 'href' => $l->getAttribute('href'), 'hreflang' => $l->getAttribute('hreflang')];
    }
    return $out;
  }

  /**
   * @return list<string> raw JSON-LD blocks
   */
  public static function jsonLd(\DOMDocument $dom): array {
    $out = [];
    foreach ($dom->getElementsByTagName('script') as $s) {
      if (mb_strtolower($s->getAttribute('type')) === 'application/ld+json') {
        $out[] = $s->textContent;
      }
    }
    return $out;
  }

  /**
   * Resolves a link against a base URL. Returns '' for non-http links.
   */
  public static function absolute(string $href, string $base): string {
    $href = trim(preg_replace('/#.*$/', '', $href) ?? '');
    if ($href === '') {
      return '';
    }
    if (preg_match('#^https?://#i', $href)) {
      return $href;
    }
    if (str_starts_with($href, '//')) {
      return (parse_url($base, PHP_URL_SCHEME) ?: 'https') . ':' . $href;
    }
    if (preg_match('/^[a-z][a-z0-9+.-]*:/i', $href)) {
      return '';
    }
    $p = parse_url($base);
    $root = ($p['scheme'] ?? 'https') . '://' . ($p['host'] ?? '') . (isset($p['port']) ? ':' . $p['port'] : '');
    if (str_starts_with($href, '/')) {
      return $root . $href;
    }
    $dir = preg_replace('#/[^/]*$#', '/', $p['path'] ?? '/') ?: '/';
    return $root . self::dots($dir . $href);
  }

  /**
   * Removes . and .. path segments (RFC 3986 5.2.4), keeping the query.
   */
  public static function dots(string $path): string {
    [$p, $q] = array_pad(explode('?', $path, 2), 2, NULL);
    $out = [];
    foreach (explode('/', $p) as $seg) {
      if ($seg === '..') {
        if (count($out) > 1) {
          array_pop($out);
        }
      }
      elseif ($seg !== '.') {
        $out[] = $seg;
      }
    }
    $p = implode('/', $out);
    if (preg_match('#/\.\.?$#', $path === NULL ? '' : (string) explode('?', $path)[0])) {
      $p .= '/';
    }
    return ($p === '' ? '/' : $p) . ($q !== NULL ? '?' . $q : '');
  }

}
