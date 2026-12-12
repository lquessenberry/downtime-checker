<?php

/**
 * @file
 * gs_tools: tool pages, JSON-LD, ad gate, robots.txt, llms.txt, sitemap entries.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/tools/tools-test.php
 */

declare(strict_types=1);

use Drupal\Core\Session\AnonymousUserSession;
use Symfony\Component\HttpFoundation\Request;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};
$k = \Drupal::service('http_kernel');
$get = static function (string $path, string $host = 'localhost') use ($k) {
  $r = $k->handle(Request::create('http://' . $host . $path, 'GET'));
  return [$r->getStatusCode(), (string) $r->getContent(), $r];
};
$switcher = \Drupal::service('account_switcher');
$switcher->switchTo(new AnonymousUserSession());

$jsonld = static function (string $html): array {
  preg_match_all('#<script type="application/ld\+json">(.*?)<\/script>#s', $html, $m);
  return array_map(static fn ($j) => json_decode($j, TRUE), $m[1]);
};

foreach (['population-radius', 'radius-map'] as $slug) {
  [$c, $html] = $get('/tools/' . $slug);
  $ok("/tools/$slug is public (200)", $c === 200, (string) $c);
  $ok("$slug has an h1 (the theme adds a second, as on landings and demos)", preg_match_all('#<h1[ >]#', $html) >= 1);
  $ld = $jsonld($html);
  $ok("$slug JSON-LD parses", count($ld) === 1 && is_array($ld[0]));
  $types = array_column($ld[0]['@graph'] ?? [], '@type');
  $ok("$slug has WebApplication, FAQPage, BreadcrumbList", in_array('WebApplication', $types, TRUE) && in_array('FAQPage', $types, TRUE) && in_array('BreadcrumbList', $types, TRUE), implode(',', $types));
  $ok("$slug canonical link", str_contains($html, 'rel="canonical"'));
  $ok("$slug iframe embed uses embed=1 and gs-shot", str_contains($html, 'embed=1') && str_contains($html, 'gs-shot='));
  $ok("$slug open-in-globe CTA", str_contains($html, 'data-gs-tool-cta="open-globe"'));
  $ok("$slug has FAQ and how-to steps", str_contains($html, 'gs-tool__qa') && str_contains($html, 'gs-tool__steps'));
  $ok("$slug links a persona landing and a demo", str_contains($html, '/l/for-') && str_contains($html, '/demo/'));
  $ok("$slug has three ad slot containers for visitors", substr_count($html, 'data-gs-ad-slot=') === 3);
  $ok("$slug never says OSINT", stripos($html, 'osint') === FALSE);
  $faq = array_values(array_filter($ld[0]['@graph'] ?? [], static fn ($g) => ($g['@type'] ?? '') === 'FAQPage'))[0] ?? [];
  $ok("$slug FAQ schema answers are on the page", $faq && count($faq['mainEntity']) >= 4);
}
[$c, $html] = $get('/tools');
$ok('/tools index is public', $c === 200 && str_contains($html, '/tools/population-radius') && str_contains($html, '/tools/radius-map'));
$ld = $jsonld($html);
$ok('/tools JSON-LD parses', count($ld) === 1 && is_array($ld[0]));
[$c] = $get('/tools/nope');
$ok('unknown tool is 404', $c === 404);

// Ad gate: a paying Member gets no ad markup.
$etm = \Drupal::entityTypeManager();
$tiers = $etm->getStorage('taxonomy_term')->loadByProperties(['vid' => 'gs_plan_tier', 'field_machine_name' => 'member']);
$member = $etm->getStorage('user')->create(['name' => 'tools_member_test', 'mail' => 'tools-member@example.invalid', 'status' => 1]);
if ($tiers && $member->hasField('field_plan_tier')) {
  $member->set('field_plan_tier', reset($tiers)->id());
}
$member->save();
$switcher->switchTo($member);
[$c, $html] = $get('/tools/population-radius');
$ok('ad-free Member sees no ad slots', $c === 200 && !str_contains($html, 'data-gs-ad-slot'), (string) substr_count($html, 'data-gs-ad-slot'));
$switcher->switchBack();
$member->delete();
$switcher->switchTo(new AnonymousUserSession());

// robots.txt
[$c, $txt, $r] = $get('/robots.txt', 'localhost');
$ok('robots.txt on a non-public host blocks crawlers', $c === 200 && str_contains($txt, 'Disallow: /' . "\n") && !str_contains($txt, 'Allow: /'));
[$c, $txt] = $get('/robots.txt', 'globalstatus.app');
$ok('robots.txt on the public host allows and lists the sitemap', str_contains($txt, "User-agent: *\nAllow: /") && str_contains($txt, 'Sitemap: http://globalstatus.app/sitemap.xml'));
$ok('robots.txt keeps /l, /demo, /wiki, /tools open', !preg_match('#Disallow: /(l|demo|wiki|tools|help|pricing)/#', $txt));
$ok('robots.txt names AI crawlers', str_contains($txt, 'User-agent: GPTBot') && str_contains($txt, 'User-agent: ClaudeBot'));
$ok('robots.txt blocks admin and private routes', str_contains($txt, 'Disallow: /admin/') && str_contains($txt, 'Disallow: /jsonapi/'));

// llms.txt
[$c, $txt] = $get('/llms.txt');
$ok('llms.txt is served', $c === 200 && str_starts_with($txt, '# Global Status'));
$ok('llms.txt lists both tools', str_contains($txt, '/tools/population-radius') && str_contains($txt, '/tools/radius-map'));
$ok('llms.txt lists landings, demos and PyrateRadio wiki', str_contains($txt, '/l/') && str_contains($txt, '/demo/') && stripos($txt, 'pyrateradio') !== FALSE);
$ok('llms.txt never says OSINT', stripos($txt, 'osint') === FALSE);
[$c, $txt] = $get('/llms-full.txt');
$ok('llms-full.txt has the FAQ text', $c === 200 && str_contains($txt, 'Questions and answers'));

// sitemap
[$c, $xml] = $get('/sitemap.xml');
$ok('sitemap is valid XML', $c === 200 && @simplexml_load_string($xml) !== FALSE);
$x = @simplexml_load_string($xml);
$locs = $x ? array_map('strval', iterator_to_array($x->url->loc ?? [], FALSE)) : [];
$locs = [];
if ($x) {
  foreach ($x->url as $u) {
    $locs[] = (string) $u->loc;
  }
}
$has = static fn (string $needle) => (bool) array_filter($locs, static fn ($l) => str_contains($l, $needle));
$ok('sitemap has /tools and both tool pages', $has('/tools') && $has('/tools/population-radius') && $has('/tools/radius-map'));
$ok('sitemap keeps /l/* entries', $has('/l/'));
$ok('sitemap keeps /wiki and PyrateRadio entries', $has('/wiki') && $has('pyrateradio'));
$ok('sitemap adds /demo/* entries', $has('/demo/'));
$ok('sitemap has no duplicate URLs', count($locs) === count(array_unique($locs)));

echo "\n1.." . $count . "\n";
echo $fails === 0 ? "# all passed\n" : "# $fails FAILED\n";
exit($fails === 0 ? 0 : 1);
