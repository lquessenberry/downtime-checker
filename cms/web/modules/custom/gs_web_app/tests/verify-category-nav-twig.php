<?php

/**
 * @file
 * Compiles gs_web_app Twig templates and renders the Website View navigation.
 */

declare(strict_types=1);

/**
 * Compiles gs_web_app Twig templates and renders the navigation.
 *
 * Run from the repository root:
 *   php cms/web/modules/custom/gs_web_app/tests/verify-category-nav-twig.php
 * Set GS_AUTOLOAD to Drupal's vendor/autoload.php when needed.
 */

use Twig\Environment;
use Twig\Loader\ArrayLoader;
use Twig\Source;
use Twig\TwigFilter;

$module = isset($argv[1]) ? rtrim($argv[1], '/') : dirname(__DIR__);
$candidates = array_filter([
  getenv('GS_AUTOLOAD') ?: NULL,
  dirname($module, 4) . '/vendor/autoload.php',
  '/app/vendor/autoload.php',
  '/opt/drupal/vendor/autoload.php',
  '/var/www/html/vendor/autoload.php',
]);
$autoload = NULL;
foreach ($candidates as $candidate) {
  if (is_file($candidate) && is_file(dirname($candidate) . '/twig/twig/src/Environment.php')) {
    $autoload = $candidate;
    break;
  }
}
if (!$autoload) {
  fwrite(STDERR, "FAILED: Twig was not found. Set GS_AUTOLOAD to the CMS vendor/autoload.php.\n");
  exit(1);
}
require $autoload;

$loader = new ArrayLoader([]);
$twig = new Environment($loader, ['cache' => FALSE, 'strict_variables' => FALSE]);
$twig->addFilter(new TwigFilter('t', static fn($value) => $value));
$twig->addFilter(new TwigFilter('clean_class', static fn($value) => preg_replace('/[^a-z0-9_-]+/i', '-', (string) $value)));

$files = [];
foreach ([$module . '/templates', $module . '/components'] as $directory) {
  if (!is_dir($directory)) {
    continue;
  }
  $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($directory, FilesystemIterator::SKIP_DOTS));
  foreach ($it as $file) {
    if ($file->isFile() && str_ends_with($file->getFilename(), '.twig')) {
      $files[] = $file->getPathname();
    }
  }
}
sort($files);

$failures = [];
foreach ($files as $file) {
  $name = substr($file, strlen($module) + 1);
  $source = (string) file_get_contents($file);
  $loader->setTemplate($name, $source);
  if (preg_match('#^components/([^/]+)/\1\.twig$#', $name, $m)) {
    $loader->setTemplate('gs_web_app:' . $m[1], $source);
  }
  try {
    $code = $twig->compileSource(new Source($source, $name, $file));
    // Template syntax can compile in Twig while producing invalid PHP.
    token_get_all($code, TOKEN_PARSE);
  }
  catch (\Throwable $e) {
    $failures[] = $name . ': ' . $e->getMessage();
  }
}

if (!$failures) {
  try {
    $loader->setTemplate('test-mount', '<div data-test-mount>Mounted Website View</div>');
    foreach ([
      'globalstatus',
      'globalbiblehistory',
      'noglobe',
      'globalsims',
      'quietearth',
      'globalhistory',
      'globalwarhistory',
      'globalbigfootsightings',
      'sdr_mesh',
    ] as $site) {
      $html = $twig->render('templates/gs-web-app.html.twig', [
        'site' => ['key' => $site, 'domain' => $site . '.app', 'theme' => 'gs_brand_' . $site],
        'mount_template' => 'test-mount',
        'globe_url' => '/app/globe/',
        'app_version' => 'test',
        'attributes' => new class {

          /**
           * Accepts classes without storing them.
           */
          public function addClass(string ...$classes): self {
            return $this;
          }

          /**
           * Accepts an attribute without storing it.
           */
          public function setAttribute(string $name, $value): self {
            return $this;
          }

          /**
           * Renders no attributes.
           */
          public function __toString(): string {
            return '';
          }

        },
      ]);
      if (substr_count($html, 'data-gs-category-nav=') > 1) {
        throw new \RuntimeException("Website View rendered duplicate category navigation for $site");
      }
      if (!str_contains($html, 'Mounted Website View')) {
        throw new \RuntimeException("Website View did not render its mount for $site");
      }
      $detail = $twig->render('gs_web_app:detail-header', ['attributes' => '']);
      if (substr_count($detail, 'data-gs-detail-template') !== 1 || !str_contains($detail, 'data-gs-detail-title') || !str_contains($detail, 'data-gs-detail-home')) {
        throw new \RuntimeException("Detail header did not render for $site");
      }
      $nav = $twig->render('gs_web_app:category-nav', ['site_key' => $site]);
      if (!str_contains($nav, 'data-gs-category-nav="' . $site . '"') || substr_count($nav, '<template ') !== 4) {
        throw new \RuntimeException("Category navigation did not render for $site");
      }
    }
  }
  catch (\Throwable $e) {
    $failures[] = $e->getMessage();
  }
}

if ($failures) {
  foreach ($failures as $failure) {
    fwrite(STDERR, 'FAILED: ' . $failure . "\n");
  }
  exit(1);
}
echo 'Twig test PASSED: ' . count($files) . " templates compiled; Website View and category navigation rendered for all 9 sites.\n";
