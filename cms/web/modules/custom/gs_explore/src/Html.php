<?php

declare(strict_types=1);

namespace Drupal\gs_explore;

use Drupal\Core\Render\HtmlResponse;

/**
 * Shared HTML helpers for server-rendered campaign pages.
 */
final class Html {

  public static function e(string $text): string {
    return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
  }

  /**
   * @param array<string, mixed> $seo
   */
  public static function document(string $title, string $body, array $seo, string $brand = 'globalstatus', bool $quiet = FALSE): HtmlResponse {
    $desc = (string) ($seo['description'] ?? '');
    $canonical = (string) ($seo['canonical'] ?? '');
    $og = (string) ($seo['image'] ?? '');
    $jsonld = $seo['jsonld'] ?? [];
    $index = Flag::publicIndex();
    $css = $quiet
      ? ['/modules/custom/gs_explore/css/explore.css', '/modules/custom/gs_explore/css/quietearth.css']
      : ['/modules/custom/gs_explore/css/explore.css'];
    $js = $quiet ? '/modules/custom/gs_explore/js/terminal.js' : '/modules/custom/gs_explore/js/explore.js';
    $robots = $index ? 'index,follow' : 'noindex,nofollow';
    $head = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
      . '<title>' . self::e($title) . '</title>'
      . '<meta name="description" content="' . self::e($desc) . '">'
      . '<meta name="robots" content="' . $robots . '">'
      . ($canonical !== '' ? '<link rel="canonical" href="' . self::e($canonical) . '">' : '')
      . '<meta property="og:title" content="' . self::e($title) . '">'
      . '<meta property="og:description" content="' . self::e($desc) . '">'
      . '<meta property="og:type" content="' . self::e((string) ($seo['og_type'] ?? 'website')) . '">'
      . ($canonical !== '' ? '<meta property="og:url" content="' . self::e($canonical) . '">' : '')
      . ($og !== '' ? '<meta property="og:image" content="' . self::e($og) . '">' : '')
      . '<meta name="twitter:card" content="summary_large_image">'
      . '<meta name="twitter:title" content="' . self::e($title) . '">'
      . '<meta name="twitter:description" content="' . self::e($desc) . '">';
    foreach ($css as $href) {
      $head .= '<link rel="stylesheet" href="' . self::e($href) . '">';
    }
    if ($jsonld) {
      $head .= '<script type="application/ld+json">' . json_encode($jsonld, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . '</script>';
    }
    $key = BrandChrome::key($brand);
    $head .= '</head><body class="gsx gsx--' . self::e($key) . ($quiet ? ' gsx--qe' : '') . '" data-gs-brand="' . self::e((string) BrandChrome::brand($key)['domain']) . '" data-gsx-event-url="/explore/event">';
    $html = $head . $body . '<script src="' . self::e($js) . '" defer></script></body></html>';
    $response = new HtmlResponse($html);
    $response->headers->set('Content-Type', 'text/html; charset=UTF-8');
    $response->headers->set('X-Robots-Tag', $robots);
    $response->headers->set('Cache-Control', 'public, max-age=120');
    $response->getCacheableMetadata()->setCacheMaxAge(120)->addCacheContexts(['url.path', 'url.query_args']);
    return $response;
  }

  public static function origin(): string {
    $request = \Drupal::request();
    return $request->getSchemeAndHttpHost();
  }

  public static function abs(string $path): string {
    return rtrim(self::origin(), '/') . $path;
  }

  public static function mapLink(string $wikiSlug = '', string $globe = ''): string {
    if ($wikiSlug !== '') {
      return '/go/wiki/' . rawurlencode($wikiSlug);
    }
    if ($globe !== '') {
      return '/go/map?u=' . rawurlencode($globe);
    }
    return '/app/';
  }

  /**
   * Visitor-facing wiki label. Uses a stored title when the campaign seed has
   * one; otherwise turns the slug into words so results never show a raw slug.
   *
   * @param array<string, mixed> $content
   */
  public static function wikiLabel(string $slug, array $content = []): string {
    $titles = (array) ($content['wiki_titles'] ?? []);
    if (isset($titles[$slug]) && is_string($titles[$slug]) && $titles[$slug] !== '') {
      return $titles[$slug];
    }
    foreach ((array) ($content['tours'] ?? []) as $tour) {
      if (!is_array($tour)) {
        continue;
      }
      foreach ((array) ($tour['stops'] ?? []) as $stop) {
        if (is_array($stop) && ($stop['wiki'] ?? '') === $slug && !empty($stop['title'])) {
          return (string) $stop['title'];
        }
      }
    }
    $words = trim(str_replace(['-', '_'], ' ', $slug));
    return $words === '' ? $slug : ucwords($words);
  }

}
