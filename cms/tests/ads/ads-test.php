<?php

/**
 * @file
 * gs_ads: legal pages, footer, /ads.txt, the single ad gate (off by default),
 * exclusions, consent gate, sitemap entries.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/ads/ads-test.php
 */

declare(strict_types=1);

use Drupal\Core\Session\AnonymousUserSession;
use Symfony\Component\HttpFoundation\Request;

$fails = 0;
$count = 0;
$restricted = 'os' . 'int';
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};
$k = \Drupal::service('http_kernel');
$get = static function (string $path, string $host = 'localhost') use ($k) {
  $req = Request::create('http://' . $host . $path, 'GET');
  \Drupal::requestStack()->push($req);
  try {
    $r = $k->handle($req);
  }
  finally {
    \Drupal::requestStack()->pop();
  }
  return [$r->getStatusCode(), (string) $r->getContent(), $r];
};
$flush = static function (): void {
  \Drupal::service('cache.page')->deleteAll();
  \Drupal::service('cache.render')->deleteAll();
  \Drupal::service('cache.dynamic_page_cache')->deleteAll();
  \Drupal::configFactory()->reset('gs_ads.settings');
};
$switcher = \Drupal::service('account_switcher');
$switcher->switchTo(new AnonymousUserSession());
$gate = \Drupal::service('gs_ads.gate');
$cfg = \Drupal::configFactory()->getEditable('gs_ads.settings');
$adScript = static fn (string $h) => str_contains($h, 'adsbygoogle') || str_contains($h, 'pagead2') || str_contains($h, 'googlesyndication');
putenv('GS_ADS_ENABLED');
putenv('GS_ADSENSE_PUBLISHER_ID');

// Defaults.
$ok('ads_enabled defaults to FALSE', $cfg->get('ads_enabled') === FALSE);
$ok('gate is off by default', $gate->enabled() === FALSE);
$ok('default publisher id is pub-7810847213099722', $gate->publisherId() === 'pub-7810847213099722');
$ok('consent gate is not ready by default', $gate->consentReady('/tools/radius-map') === FALSE);
$ok('script not allowed by default', $gate->scriptAllowed('/tools/radius-map') === FALSE);

// Legal pages.
$legal = ['privacy', 'terms', 'cookies', 'about', 'contact'];
foreach ($legal as $p) {
  [$c, $html] = $get('/' . $p);
  $ok("/$p returns 200", $c === 200, (string) $c);
  $ok("/$p has an h1 and body", str_contains($html, 'gs-legal__title') && str_contains($html, 'gs-legal__body'));
  $ok("/$p shows no TODO marker", stripos($html, 'TODO') === FALSE);
  $ok("/$p never uses the restricted research acronym", stripos($html, $restricted) === FALSE);
  $ok("/$p has no ad script or ad slot", !$adScript($html) && !str_contains($html, 'data-gs-ad-slot'));
  $ok("/$p has the legal footer", str_contains($html, 'data-gs-legal-footer'));
}
[, $pv] = $get('/privacy');
$ok('privacy links adssettings.google.com', str_contains($pv, 'https://adssettings.google.com'));
$ok('privacy links Google partner-sites page', str_contains($pv, 'https://policies.google.com/technologies/partner-sites'));
$ok('privacy discloses third-party vendor cookies', str_contains($pv, 'Third-party vendors, including Google, use cookies'));
[, $ct] = $get('/contact');
$ok('contact shows the placeholder email and no phone', str_contains($ct, 'hello@globalstatus.app') && !preg_match('/\(\d{3}\)\s?\d{3}-\d{4}|\b\d{3}-\d{3}-\d{4}\b/', strip_tags($ct)));
[$c] = $get('/nope-legal');
$ok('unknown page 404', $c === 404);

// Footer on public pages.
foreach (['/tools', '/tools/population-radius', '/demo/history-earthquakes', '/l/for-prepared-household', '/wiki', '/pricing'] as $p) {
  [$c, $html] = $get($p);
  $ok("$p 200 with footer links to all legal pages", $c === 200 && str_contains($html, 'data-gs-legal-footer') && count(array_filter($legal, static fn ($l) => str_contains($html, 'href="/' . $l . '"'))) === 5, (string) $c);
}

// ads.txt.
[$c, $txt, $r] = $get('/ads.txt');
$ok('ads.txt 200 text/plain with default id', $c === 200 && str_starts_with((string) $r->headers->get('Content-Type'), 'text/plain') && $txt === "google.com, pub-7810847213099722, DIRECT, f08c47fec0942fa0\n", $txt);
$cfg->set('publisher_id', '')->save();
$flush();
[$c, $txt] = $get('/ads.txt');
$ok('ads.txt without id is a harmless 200 comment', $c === 200 && $txt === "# ads.txt pending AdSense approval\n", $txt);
putenv('GS_ADSENSE_PUBLISHER_ID=pub-1111222233334444');
$flush();
[, $txt] = $get('/ads.txt');
$ok('env publisher id overrides config', $txt === "google.com, pub-1111222233334444, DIRECT, f08c47fec0942fa0\n", $txt);
putenv('GS_ADSENSE_PUBLISHER_ID=not-an-id');
$flush();
[, $txt] = $get('/ads.txt');
$ok('invalid id never produces a seller line', str_starts_with($txt, '#'));
putenv('GS_ADSENSE_PUBLISHER_ID');
$cfg->set('publisher_id', 'pub-7810847213099722')->save();
$flush();

// Gate decisions (path rules).
$expect = [
  '/tools' => TRUE, '/tools/population-radius' => TRUE, '/tools/radius-map' => TRUE, '/demo/live-skies-launches' => TRUE, '/wiki/pyrateradio-home' => TRUE,
  '/tools/nuclear-blast-radius' => FALSE, '/demo/nuclear' => FALSE, '/demo/hiroshima-nagasaki' => FALSE, '/wiki/hiroshima-memorial' => FALSE,
  '/demo/history-earthquakes' => FALSE, '/demo/history-hurricanes' => FALSE, '/l/for-prepared-household' => FALSE, '/l/nuclear' => FALSE,
  '/pricing' => FALSE, '/user/login' => FALSE, '/admin/config' => FALSE, '/privacy' => FALSE, '/contact' => FALSE, '/' => FALSE, '/app' => FALSE,
];
foreach ($expect as $p => $want) {
  $d = $gate->decide($p);
  $ok("gate: $p " . ($want ? 'eligible' : 'excluded') . " ({$d['reason']})", $d['eligible'] === $want);
}
$cfg->set('allow_history_demos', TRUE)->save();
\Drupal::configFactory()->reset('gs_ads.settings');
$ok('history demos can be allowed by setting', $gate->decide('/demo/history-earthquakes')['eligible'] === TRUE);
$ok('nuclear/memorial stay excluded even with history allowed', $gate->decide('/demo/history-nuclear-tests')['eligible'] === FALSE);
$cfg->set('allow_history_demos', FALSE)->save();
\Drupal::configFactory()->reset('gs_ads.settings');

// Default (off) rendering.
foreach (['/tools', '/tools/population-radius', '/tools/nuclear-blast-radius', '/demo/history-earthquakes', '/demo/live-skies-launches', '/l/for-prepared-household', '/wiki/pyrateradio-home', '/pricing'] as $p) {
  [$c, $html] = $get($p);
  $ok("ads off: $p has no ad script", $c === 200 && !$adScript($html), (string) $c);
  $ok("ads off: $p has no live slot", !str_contains($html, 'gs-ad--live') && !str_contains($html, 'data-gs-ad-client'));
}
[, $h] = $get('/tools/nuclear-blast-radius');
$ok('nuclear tool has no slot containers at all', !str_contains($h, 'data-gs-ad-slot'));
[, $h] = $get('/l/for-prepared-household');
$ok('persona landing has no slot containers', !str_contains($h, 'data-gs-ad-slot'));
[, $h] = $get('/tools/population-radius');
$ok('eligible tool keeps 3 hidden containers', substr_count($h, 'data-gs-ad-slot=') === 3 && substr_count($h, ' hidden aria-label') >= 3);
[, $h] = $get('/demo/live-skies-launches');
$ok('eligible demo gets hidden gate-decided slots', substr_count($h, 'data-gs-ad-slot=') === 2);

// Each switch alone is not enough.
$cfg->set('ads_enabled', TRUE)->set('consent_mode', 'google_cmp')->set('slots.top.slot_id', '1234567890')->save();
// Per-domain layer: the localhost entry (brand globalstatus, network adsense) must be on too.
\Drupal::configFactory()->getEditable('gs_ads.domains')->set('domains.globalstatus.enabled', TRUE)->save();
$flush();
[, $h] = $get('/tools/population-radius');
$ok('config on but GS_ADS_ENABLED unset: no script', !$adScript($h));
putenv('GS_ADS_ENABLED=true');
$flush();
[, $h] = $get('/tools/population-radius');
$ok('GS_ADS_ENABLED other than "1" forces off', !$adScript($h));
putenv('GS_ADS_ENABLED=1');
$cfg->set('consent_mode', 'none')->save();
$flush();
[, $h] = $get('/tools/population-radius');
$ok('consent not ready: no script', !$adScript($h));
$cfg->set('consent_mode', 'google_cmp')->save();
$flush();
[, $h] = $get('/tools/population-radius');
$ok('all switches on: script and a live fixed-height slot appear (test only)', str_contains($h, 'pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7810847213099722') && str_contains($h, 'gs-ad--live') && str_contains($h, 'height:100px'));
$ok('no auto ads, vignette or anchor config pushed', !preg_match('/enable_page_level_ads|overlays|vignette|anchor/i', $h));
[, $h] = $get('/tools/nuclear-blast-radius');
$ok('all switches on: nuclear tool still has no ads', !$adScript($h) && !str_contains($h, 'data-gs-ad-slot'));
[, $h] = $get('/demo/history-earthquakes');
$ok('all switches on: history demo still has no ads', !$adScript($h));
[, $h] = $get('/l/for-prepared-household');
$ok('all switches on: persona landing still has no ads', !$adScript($h));
[, $h] = $get('/privacy');
$ok('all switches on: legal page still has no ads', !$adScript($h));
$etm = \Drupal::entityTypeManager();
$tiers = $etm->getStorage('taxonomy_term')->loadByProperties(['vid' => 'gs_plan_tier', 'field_machine_name' => 'member']);
$member = $etm->getStorage('user')->create(['name' => 'ads_member_test', 'mail' => 'ads-member@example.invalid', 'status' => 1]);
if ($tiers && $member->hasField('field_plan_tier')) {
  $member->set('field_plan_tier', reset($tiers)->id());
}
$member->save();
$switcher->switchTo($member);
$flush();
[, $h] = $get('/tools/population-radius');
$ok('all switches on: paying Member sees no ads', !$adScript($h) && !str_contains($h, 'data-gs-ad-slot'));
$switcher->switchBack();
$member->delete();
// Back to defaults.
putenv('GS_ADS_ENABLED');
$cfg->set('ads_enabled', FALSE)->set('consent_mode', 'none')->set('slots.top.slot_id', '')->save();
\Drupal::configFactory()->getEditable('gs_ads.domains')->set('domains.globalstatus.enabled', FALSE)->save();
$flush();
[, $h] = $get('/tools/population-radius');
$ok('restored defaults: no script', !$adScript($h));

// Sitemap, llms, robots.
[$c, $sm] = $get('/sitemap.xml');
$ok('sitemap valid XML', $c === 200 && @simplexml_load_string($sm) !== FALSE);
foreach ($legal as $p) {
  $ok("sitemap lists /$p", str_contains($sm, '/' . $p . '<'));
}
$ok('sitemap keeps PyrateRadio', stripos($sm, 'pyrateradio') !== FALSE);
$ok('sitemap keeps tools, demos, landings', str_contains($sm, '/tools/population-radius<') && str_contains($sm, '/demo/') && str_contains($sm, '/l/'));
$locs = [];
foreach (simplexml_load_string($sm)->url as $u) {
  $locs[] = (string) $u->loc;
}
$ok('sitemap has no duplicate URLs', count($locs) === count(array_unique($locs)));
[, $lt] = $get('/llms.txt');
[, $lf] = $get('/llms-full.txt');
$ok('no restricted acronym in sitemap or llms', stripos($sm . $lt . $lf, $restricted) === FALSE);
[, $rb] = $get('/robots.txt');
$ok('robots.txt on staging host still Disallow: /', str_contains($rb, "Disallow: /\n"));
foreach (['tornado-damage-estimator', 'nuclear-blast-radius', 'population-radius'] as $t) {
  [, $th] = $get('/tools/' . $t);
  preg_match('#<title>(.*?)</title>#s', $th, $tm);
  preg_match_all('#<meta[^>]+content="([^"]*)"#', $th, $mm);
  $ok("$t: NUKEMAP absent from title and meta", stripos(($tm[1] ?? '') . implode(' ', $mm[1]), 'nukemap') === FALSE);
}
// Config holds TODOs, public pages never do.
$ok('owner TODOs live in config', count((array) $cfg->get('todo')) >= 3 && str_contains(implode(' ', (array) $cfg->get('todo')), '[TODO: Lee]'));
$ok('legal entity and address blank until Lee gives them', $cfg->get('legal_entity_name') === '' && $cfg->get('postal_address') === '');
$switcher->switchBack();

echo "\n1.." . $count . "\n";
echo $fails === 0 ? "# all passed\n" : "# $fails FAILED\n";
exit($fails === 0 ? 0 : 1);
