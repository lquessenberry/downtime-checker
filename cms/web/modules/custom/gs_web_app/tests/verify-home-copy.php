<?php

declare(strict_types=1);

/**
 * Home vs non-home Website View copy checks for HomeLinkHooks.
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-home-copy.php
 */

namespace Drupal\Core\Hook\Attribute {
  #[\Attribute(\Attribute::TARGET_CLASS | \Attribute::TARGET_METHOD)]
  final class Hook {
    public function __construct(public string $hook = '') {}
  }
}

namespace {
  require dirname(__DIR__) . '/src/Hook/HomeLinkHooks.php';

  /**
   * Minimal Drupal stubs so afterPreprocess() can run without a full CMS boot.
   */
  final class HomeCopyTestCatalog {
    public function previewDomainFromRequest(object $request): ?string {
      return NULL;
    }

    public function appendPreview(string $url, ?string $previewDomain): string {
      return $url;
    }
  }

  final class HomeCopyTestRouteMatch {
    public function __construct(private string $route) {}

    public function getRouteName(): string {
      return $this->route;
    }
  }

  final class HomeCopyTestRequest {
    public function __construct(private string $path) {}

    public function getPathInfo(): string {
      return $this->path;
    }
  }
}

namespace {
  if (!class_exists('Drupal', FALSE)) {
    class Drupal {
      public static string $route = '';
      public static string $path = '/';
      public static ?\HomeCopyTestCatalog $catalog = NULL;

      public static function routeMatch(): \HomeCopyTestRouteMatch {
        return new \HomeCopyTestRouteMatch(self::$route);
      }

      public static function request(): \HomeCopyTestRequest {
        return new \HomeCopyTestRequest(self::$path);
      }

      public static function hasService(string $id): bool {
        return $id === 'gs_brand_theme.catalog' && self::$catalog instanceof \HomeCopyTestCatalog;
      }

      public static function service(string $id): \HomeCopyTestCatalog {
        if (!self::hasService($id) || self::$catalog === NULL) {
          throw new \RuntimeException('missing catalog stub');
        }
        return self::$catalog;
      }
    }
  }

  $failures = [];
  $assert = static function (bool $cond, string $msg) use (&$failures): void {
    if (!$cond) {
      $failures[] = $msg;
    }
  };

  $homeCases = [
    ['gs_brand_theme.home', '/start'],
    ['gs_start.page', '/start'],
    ['gs_apps.home', '/'],
    ['', '/'],
    ['', '/start'],
  ];
  foreach ($homeCases as [$route, $path]) {
    $assert(
      \Drupal\gs_web_app\Hook\HomeLinkHooks::isHomePage($route, $path),
      "home page not recognized: route={$route} path={$path}"
    );
  }

  $otherCases = [
    ['gs_commerce.store', '/store'],
    ['gs_commerce.classroom', '/store/classroom'],
    ['gs_digest.wiki', '/wiki'],
    ['gs_digest.news', '/news'],
    ['gs_explore.hub', '/explore'],
    ['gs_quietearth.home', '/quietearth'],
    ['gs_web_app.app', '/app/'],
  ];
  foreach ($otherCases as [$route, $path]) {
    $assert(
      !\Drupal\gs_web_app\Hook\HomeLinkHooks::isHomePage($route, $path),
      "non-home page treated as home: route={$route} path={$path}"
    );
  }

  $gsHome = [
    'domain' => 'globalstatus.app',
    'map_cta' => 'Launch the globe',
    'map_mode_label' => '3D Globe',
    'hero_accent' => 'Live on one globe.',
    'card_title' => 'Email, then the globe',
    'map_url' => '/globe',
    'footer_links' => [
      ['title' => 'Launch the globe', 'url' => '/globe'],
    ],
  ];
  $gsVars = ['brand' => $gsHome, 'card_title' => 'Email, then the globe'];
  \Drupal\gs_web_app\Hook\HomeLinkHooks::applyHomeCopy($gsHome, $gsVars);
  $assert($gsHome['map_cta'] === 'Open the map', 'globalstatus home button must be Open the map');
  $assert($gsHome['map_mode_label'] === 'Web Map View', 'globalstatus home map card small label must be Web Map View');
  $assert($gsHome['hero_accent'] === 'Live across one map.', 'globalstatus home hero line must be Live across one map.');
  $assert($gsHome['card_title'] === 'Briefing, then the map', 'globalstatus home card title must be Briefing, then the map');
  $assert($gsVars['card_title'] === 'Briefing, then the map', 'globalstatus home render card title must be Briefing, then the map');
  $assert($gsHome['map_url'] === '/globe', 'home copy must not change the map destination');

  $qeHome = [
    'domain' => 'quietearth.app',
    'map_cta' => 'Enter the aftermath',
    'map_mode_label' => '3D Globe',
    'card_title' => 'Enter the aftermath',
  ];
  $qeVars = ['brand' => $qeHome, 'card_title' => 'Enter the aftermath'];
  \Drupal\gs_web_app\Hook\HomeLinkHooks::applyHomeCopy($qeHome, $qeVars);
  $assert($qeHome['map_cta'] === 'Open the map', 'QuietEarth home button must be Open the map');
  $assert($qeHome['map_mode_label'] === 'Web Map View', 'QuietEarth home map card small label must be Web Map View');
  $assert($qeHome['card_title'] === 'Enter the aftermath', 'QuietEarth home card title must stay Enter the aftermath');

  \Drupal::$catalog = new \HomeCopyTestCatalog();

  $runAfterPreprocess = static function (array $brand, array $variables, string $route, string $path): array {
    \Drupal::$route = $route;
    \Drupal::$path = $path;
    $variables['brand'] = $brand;
    \Drupal\gs_web_app\Hook\HomeLinkHooks::afterPreprocess($variables);
    return $variables;
  };

  $gsBrand = [
    'domain' => 'globalstatus.app',
    'map_cta' => 'Launch the globe',
    'map_mode_label' => '3D Globe',
    'hero_accent' => 'Live on one globe.',
    'card_title' => 'Email, then the globe',
    'map_url' => '/globe',
    'footer_links' => [
      ['title' => 'Launch the globe', 'url' => '/globe'],
    ],
  ];

  $homeVars = $runAfterPreprocess($gsBrand, ['card_title' => 'Email, then the globe'], 'gs_brand_theme.home', '/start');
  $homeBrand = $homeVars['brand'];
  $assert($homeBrand['map_cta'] === 'Open the map', 'afterPreprocess must rewrite the home header button to Open the map');
  $assert($homeBrand['map_mode_label'] === 'Web Map View', 'afterPreprocess must set the home map card small label to Web Map View');
  $assert($homeBrand['hero_accent'] === 'Live across one map.', 'afterPreprocess must set the home hero line to Live across one map.');
  $assert($homeBrand['card_title'] === 'Briefing, then the map', 'afterPreprocess must set the home card title to Briefing, then the map');
  $assert($homeVars['card_title'] === 'Briefing, then the map', 'afterPreprocess must set the home render card title to Briefing, then the map');
  $assert($homeBrand['map_url'] === '/app/', 'afterPreprocess must rewrite the home map URL to /app/');
  $assert($homeBrand['footer_links'][0]['title'] === 'Open the map', 'afterPreprocess must rewrite the home footer label to Open the map');
  $assert($homeBrand['footer_links'][0]['url'] === '/app/', 'afterPreprocess must rewrite the home footer URL to /app/');

  $qeHomeVars = $runAfterPreprocess([
    'domain' => 'quietearth.app',
    'map_cta' => 'Enter the aftermath',
    'map_mode_label' => '3D Globe',
    'card_title' => 'Enter the aftermath',
    'map_url' => '/globe',
    'footer_links' => [
      ['title' => 'Enter the aftermath', 'url' => '/globe'],
    ],
  ], ['card_title' => 'Enter the aftermath'], 'gs_brand_theme.home', '/start');
  $qeHomeBrand = $qeHomeVars['brand'];
  $assert($qeHomeBrand['map_cta'] === 'Open the map', 'afterPreprocess must rewrite the QuietEarth home button to Open the map');
  $assert($qeHomeBrand['map_mode_label'] === 'Web Map View', 'afterPreprocess must set the QuietEarth home map card small label to Web Map View');
  $assert($qeHomeBrand['card_title'] === 'Enter the aftermath', 'afterPreprocess must leave the QuietEarth home card title unchanged');
  $assert($qeHomeBrand['map_url'] === '/app/', 'afterPreprocess must rewrite the QuietEarth home map URL to /app/');
  $assert($qeHomeBrand['footer_links'][0]['title'] === 'Open the map', 'afterPreprocess must rewrite the QuietEarth home footer label to Open the map');

  foreach ([
    ['gs_commerce.store', '/store'],
    ['gs_digest.wiki', '/wiki'],
    ['gs_digest.news', '/news'],
    ['gs_explore.hub', '/explore'],
    ['gs_quietearth.home', '/quietearth'],
    ['gs_web_app.app', '/app/'],
  ] as [$route, $path]) {
    $keptVars = $runAfterPreprocess($gsBrand, ['card_title' => 'Email, then the globe'], $route, $path);
    $kept = $keptVars['brand'];
    $assert($kept['map_cta'] === 'Launch the globe', "{$path} header must keep Launch the globe");
    $assert($kept['map_mode_label'] === '3D Globe', "{$path} must keep the existing map mode label");
    $assert($kept['hero_accent'] === 'Live on one globe.', "{$path} must keep the existing hero line");
    $assert($kept['card_title'] === 'Email, then the globe', "{$path} must keep the existing card title");
    $assert($keptVars['card_title'] === 'Email, then the globe', "{$path} render card title must stay unchanged");
    $assert($kept['footer_links'][0]['title'] === 'Launch the globe', "{$path} footer must keep Launch the globe");
    $assert($kept['map_url'] === '/app/', "{$path} must still rewrite the map URL to /app/");
    $assert($kept['footer_links'][0]['url'] === '/app/', "{$path} footer must still rewrite the map URL to /app/");
  }

  $src = (string) file_get_contents(dirname(__DIR__) . '/src/Hook/HomeLinkHooks.php');
  $assert(str_contains($src, 'isHomePage($route, $path)'), 'HomeLinkHooks must gate copy on isHomePage');
  $assert(str_contains($src, "appendPreview('/app/'"), 'HomeLinkHooks must keep the /app/ URL rewrite');
  $testSrc = (string) file_get_contents(__FILE__);
  $assert(str_contains($testSrc, 'HomeLinkHooks::afterPreprocess'), 'home copy test must call the production afterPreprocess callback');

  if ($failures) {
    fwrite(STDERR, "Home copy test FAILED (" . count($failures) . " failures):\n - " . implode("\n - ", $failures) . "\n");
    exit(1);
  }

  echo "Home copy test PASSED: afterPreprocess applies approved wording on home pages; /store, wiki, news, explore, /quietearth, and /app/ keep existing labels and still rewrite map URLs to /app/.\n";
}
