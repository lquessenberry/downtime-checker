<?php

declare(strict_types=1);

namespace Drupal\gs_tools;

/**
 * Schema.org JSON-LD for tool pages and the /tools index.
 *
 * Only facts that are on the page go in: the FAQ answers are the visible FAQ
 * text, the feature list is the visible feature list, and the app is free to
 * open. No ratings, reviews or prices that are not shown.
 */
final class Schema {

  public const ORG = 'Global Status';

  /**
   * @param array<string, mixed> $d
   *   One tool from Tools::data().
   * @return array<string, mixed>
   */
  public static function tool(array $d, string $homeUrl, string $indexUrl): array {
    $url = (string) $d['url'];
    $graph = [];
    $app = [
      '@type' => 'WebApplication',
      '@id' => $url . '#app',
      'name' => (string) $d['headline'],
      'url' => $url,
      'description' => (string) $d['description'],
      'applicationCategory' => 'UtilitiesApplication',
      'operatingSystem' => 'Any (modern web browser)',
      'browserRequirements' => 'Requires JavaScript and WebGL',
      'inLanguage' => 'en',
      'isAccessibleForFree' => TRUE,
      'offers' => ['@type' => 'Offer', 'price' => '0', 'priceCurrency' => 'USD'],
      'publisher' => ['@type' => 'Organization', 'name' => self::ORG, 'url' => $homeUrl],
      'mainEntityOfPage' => $url,
    ];
    if ($d['features']) {
      $app['featureList'] = array_values($d['features']);
    }
    if ($d['changed']) {
      $app['dateModified'] = gmdate('Y-m-d', (int) $d['changed']);
    }
    if ($d['cta'] ?? NULL) {
      $app['installUrl'] = (string) preg_replace('/\?.*$/', '', (string) $d['cta']['url']);
    }
    $graph[] = $app;
    if ($d['faq']) {
      $graph[] = self::faq($d['faq'], $url);
    }
    $graph[] = self::crumbs([[self::ORG, $homeUrl], ['Tools', $indexUrl], [(string) $d['headline'], $url]]);
    return ['@context' => 'https://schema.org', '@graph' => $graph];
  }

  /**
   * @param list<array<string, mixed>> $tools
   * @return array<string, mixed>
   */
  public static function index(array $tools, string $name, string $description, string $indexUrl, string $homeUrl): array {
    $items = [];
    foreach ($tools as $i => $d) {
      $items[] = ['@type' => 'ListItem', 'position' => $i + 1, 'url' => (string) $d['url'], 'name' => (string) $d['headline']];
    }
    return [
      '@context' => 'https://schema.org',
      '@graph' => [
        [
          '@type' => 'CollectionPage',
          '@id' => $indexUrl . '#page',
          'name' => $name,
          'url' => $indexUrl,
          'description' => $description,
          'inLanguage' => 'en',
          'isPartOf' => ['@type' => 'WebSite', 'name' => self::ORG, 'url' => $homeUrl],
          'mainEntity' => ['@type' => 'ItemList', 'numberOfItems' => count($items), 'itemListElement' => $items],
        ],
        self::crumbs([[self::ORG, $homeUrl], ['Tools', $indexUrl]]),
      ],
    ];
  }

  /**
   * @param list<array<string, mixed>> $faq
   * @return array<string, mixed>
   */
  public static function faq(array $faq, string $url): array {
    $main = [];
    foreach ($faq as $row) {
      $main[] = [
        '@type' => 'Question',
        'name' => (string) $row['q'],
        'acceptedAnswer' => ['@type' => 'Answer', 'text' => (string) $row['a_text']],
      ];
    }
    return ['@type' => 'FAQPage', '@id' => $url . '#faq', 'url' => $url, 'mainEntity' => $main];
  }

  /**
   * @param list<array{0: string, 1: string}> $trail
   * @return array<string, mixed>
   */
  public static function crumbs(array $trail): array {
    $items = [];
    foreach ($trail as $i => [$name, $url]) {
      $items[] = ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $name, 'item' => $url];
    }
    return ['@type' => 'BreadcrumbList', 'itemListElement' => $items];
  }

  /**
   * JSON safe to place inside a script element.
   *
   * @param array<string, mixed> $data
   */
  public static function encode(array $data): string {
    return (string) json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_PRETTY_PRINT);
  }

}
