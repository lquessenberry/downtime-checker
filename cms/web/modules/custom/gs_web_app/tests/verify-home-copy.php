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

  $applyForPage = static function (array $brand, array $variables, string $route, string $path): array {
    if (\Drupal\gs_web_app\Hook\HomeLinkHooks::isHomePage($route, $path)) {
      \Drupal\gs_web_app\Hook\HomeLinkHooks::applyHomeCopy($brand, $variables);
    }
    return $brand;
  };

  $homeBrand = $applyForPage([
    'domain' => 'globalstatus.app',
    'map_cta' => 'Launch the globe',
    'map_mode_label' => '3D Globe',
    'hero_accent' => 'Live on one globe.',
    'card_title' => 'Email, then the globe',
  ], ['card_title' => 'Email, then the globe'], 'gs_brand_theme.home', '/start');
  $assert($homeBrand['map_cta'] === 'Open the map', 'home route must rewrite Launch the globe to Open the map');

  foreach ([
    ['gs_commerce.store', '/store'],
    ['gs_digest.wiki', '/wiki'],
    ['gs_digest.news', '/news'],
    ['gs_explore.hub', '/explore'],
  ] as [$route, $path]) {
    $kept = $applyForPage([
      'domain' => 'globalstatus.app',
      'map_cta' => 'Launch the globe',
      'map_mode_label' => '3D Globe',
      'hero_accent' => 'Live on one globe.',
      'card_title' => 'Email, then the globe',
      'footer_links' => [
        ['title' => 'Launch the globe', 'url' => '/globe'],
      ],
    ], ['card_title' => 'Email, then the globe'], $route, $path);
    $assert($kept['map_cta'] === 'Launch the globe', "{$path} header must keep Launch the globe");
    $assert($kept['map_mode_label'] === '3D Globe', "{$path} must keep the existing map mode label");
    $assert($kept['footer_links'][0]['title'] === 'Launch the globe', "{$path} footer must keep Launch the globe");
  }

  $src = (string) file_get_contents(dirname(__DIR__) . '/src/Hook/HomeLinkHooks.php');
  $assert(str_contains($src, 'isHomePage($route, $path)'), 'HomeLinkHooks must gate copy on isHomePage');
  $assert(str_contains($src, "appendPreview('/app/'"), 'HomeLinkHooks must keep the /app/ URL rewrite');

  if ($failures) {
    fwrite(STDERR, "Home copy test FAILED (" . count($failures) . " failures):\n - " . implode("\n - ", $failures) . "\n");
    exit(1);
  }

  echo "Home copy test PASSED: home pages get the approved wording; /store, wiki, news, explore, /quietearth, and /app/ keep existing labels.\n";
}
