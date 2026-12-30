<?php

declare(strict_types=1);

/**
 * Checks header and footer navigation changes for CategoryNavHooks.
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-category-nav.php
 */

namespace Drupal\Core\Hook\Attribute {
  #[\Attribute(\Attribute::TARGET_CLASS | \Attribute::TARGET_METHOD)]
  final class Hook {
    public function __construct(public string $hook = '') {}
  }
}

namespace {
  final class CategoryNavTestRequest {
    public function getPathInfo(): string {
      return \Drupal::$path;
    }
  }

  final class CategoryNavTestCatalog {
    public function previewDomainFromRequest(object $request): ?string {
      return \Drupal::$preview;
    }

    public function appendPreview(string $url, ?string $preview): string {
      return $preview ? $url . '?brand_preview=' . rawurlencode($preview) : $url;
    }
  }

  final class Drupal {
    public static string $path = '/app/';
    public static ?string $preview = NULL;

    public static function request(): CategoryNavTestRequest {
      return new CategoryNavTestRequest();
    }

    public static function hasService(string $id): bool {
      return $id === 'gs_brand_theme.catalog';
    }

    public static function service(string $id): CategoryNavTestCatalog {
      return new CategoryNavTestCatalog();
    }
  }

  require dirname(__DIR__) . '/src/Hook/CategoryNavHooks.php';
  use Drupal\gs_web_app\Hook\CategoryNavHooks;

  function check(bool $condition, string $message): void {
    if (!$condition) {
      fwrite(STDERR, 'FAILED: ' . $message . "\n");
      exit(1);
    }
  }

  $registry = ['page' => [], 'html' => [], 'node' => []];
  (new CategoryNavHooks())->themeRegistryAlter($registry);
  check(count($registry['page']['preprocess functions'] ?? []) === 1, 'page hook registered');
  check(count($registry['html']['preprocess functions'] ?? []) === 1, 'html hook registered');
  check(!isset($registry['node']['preprocess functions']), 'unrelated templates unchanged');

  $domains = ['globalstatus.app', 'globalbiblehistory.app', 'noglobe.app', 'globalsims.app', 'quietearth.app', 'globalhistory.app', 'globalwarhistory.app', 'globalbigfootsightings.app', 'sdr-mesh.app'];
  foreach ($domains as $domain) {
    foreach (['/app/', '/app', '/', '/news', '/wiki'] as $path) {
      foreach ([FALSE, TRUE] as $preview) {
        \Drupal::$path = $path;
        \Drupal::$preview = $preview ? $domain : NULL;
        $news = $preview ? '/news/' . $domain . '?brand_preview=' . $domain : '/news';
        $links = [
          ['title' => 'The 106 layers', 'url' => 'https://' . $domain . '/#layers'],
          ['title' => 'Timeline', 'url' => 'https://' . $domain . '/#timeline'],
          ['title' => 'Study tools', 'url' => 'https://' . $domain . '/#study'],
          ['title' => 'Questions', 'url' => 'https://' . $domain . '/#faq'],
          ['title' => 'News', 'url' => $news],
          ['title' => 'Wiki', 'url' => '/wiki'],
        ];
        $v = ['brand' => ['domain' => $domain, 'nav_links' => $links, 'footer_links' => $links]];
        CategoryNavHooks::afterPreprocess($v);
        $nav = array_column($v['brand']['nav_links'], 'url', 'title');
        $footer = array_column($v['brand']['footer_links'], 'url', 'title');
        $case = "$domain $path " . ($preview ? 'preview' : 'direct');
        check(!isset($nav['News']) && !isset($footer['News']), "$case removes News");
        check(($nav['Wiki'] ?? '') === '/wiki' && ($footer['Wiki'] ?? '') === '/wiki', "$case keeps Wiki");
        $app = in_array($path, ['/app', '/app/'], TRUE);
        $bible = $domain === 'globalbiblehistory.app';
        check(isset($nav['The 106 layers']) === (!$app && !$bible), "$case top-bar layer link");
        check(isset($footer['The 106 layers']) === !$bible, "$case footer layer link");
        check(isset($nav['Timeline']) === !($app && $bible), "$case timeline link");
        check(isset($nav['Study tools']) === !($app && $bible), "$case study tools link");
        $expected = $app ? '/app/' . ($preview ? '?brand_preview=' . $domain : '') . '#faq' : 'https://' . $domain . '/#faq';
        check(($nav['Questions'] ?? '') === $expected, "$case remaining section link");
      }
    }
  }

  $other = ['brand' => ['domain' => 'example.org', 'nav_links' => [['title' => 'News', 'url' => '/news']]]];
  $saved = $other;
  CategoryNavHooks::afterPreprocess($other);
  check($other === $saved, 'other domains unchanged');

  // Retiring navigation links must not remove the News routes.
  $routes = [];
  foreach (glob(dirname(__DIR__, 2) . '/*/*.routing.yml') as $file) {
    if (preg_match('/^\s+path:\s*[\'"]?\/news(?:[\/\'"]|\s*$)/m', file_get_contents($file))) {
      $routes[] = $file;
    }
  }
  check(count($routes) > 0, 'News route still exists');
  echo "Category navigation PHP test PASSED for all 9 domains, preview and direct requests.\n";
}
