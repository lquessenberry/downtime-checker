<?php

/**
 * @file
 * Unit tests for public wiki/news SEO ownership and the indexing switch.
 *
 * Run: php cms/tests/ops/public-seo-test.php
 */

declare(strict_types=1);

$root = dirname(__DIR__, 2);
require_once $root . '/web/modules/custom/gs_digest/src/DomainRegistry.php';
require_once $root . '/web/modules/custom/gs_digest/src/PublicSeo.php';

use Drupal\gs_digest\PublicSeo;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

putenv('GS_PUBLIC_INDEX=0');
$ok('staging stays noindex even if the switch is later enabled', PublicSeo::robots('globalstatus-cms-stage.fly.dev') === 'noindex');
$ok('live hosts stay noindex while the switch is off', PublicSeo::robots('globalstatus.app') === 'noindex');
$ok('private pages stay noindex', PublicSeo::robots('globalstatus.app', TRUE) === 'noindex');

putenv('GS_PUBLIC_INDEX=1');
$ok('live public hosts can index when the switch is on', PublicSeo::robots('noglobe.app') === 'index, follow');
$ok('staging stays noindex when the switch is on', PublicSeo::robots('globalstatus-cms-stage.fly.dev') === 'noindex');
$ok('private pages stay noindex when the switch is on', PublicSeo::robots('noglobe.app', TRUE) === 'noindex');

$ok('single-domain wiki pages canonicalise to that domain', PublicSeo::wikiCanonical(['slug' => 'chicago', 'domains' => ['noglobe.app'], 'space' => 'app_reference']) === 'https://noglobe.app/wiki/chicago');
$ok('shared wiki pages canonicalise to globalstatus.app', PublicSeo::wikiOwner(['slug' => 'shared', 'domains' => ['noglobe.app', 'globalstatus.app'], 'space' => 'app_reference']) === 'globalstatus.app');
$ok('PyrateRadio pages canonicalise to globalstatus.app', PublicSeo::wikiOwner(['slug' => 'pyrateradio-home', 'domains' => ['sdr-mesh.app'], 'space' => 'pyrateradio']) === 'globalstatus.app');
$ok('news canonical uses the owning domain', PublicSeo::newsCanonical('quietearth.app', '2026-12-26') === 'https://quietearth.app/news/quietearth.app/2026-12-26');
$encoded = json_encode(['title' => '</script><b>&\'"'], JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP);
$ok('JSON-LD encoding escapes script-breaking characters', is_string($encoded) && !str_contains($encoded, '</script>') && str_contains($encoded, '\\u003C'));

echo $fails ? "FAILED $fails of $count\n" : "PASSED $count\n";
exit($fails ? 1 : 0);
