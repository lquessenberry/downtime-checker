<?php

/**
 * @file
 * Unit tests for the hard ad rules (Drupal\gs_ads\AdRules). No Drupal needed.
 *
 * Run from cms/: php tests/ads/ads-rules-unit.php
 */

declare(strict_types=1);

require __DIR__ . '/../../web/modules/custom/gs_ads/src/AdRules.php';

use Drupal\gs_ads\AdRules as R;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass) use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name\n";
  $fails += $pass ? 0 : 1;
};

// Paths: only /tools, /demo, /wiki.
foreach (['/tools', '/tools/radius-map', '/demo/outages', '/wiki/scanner-basics', '/wiki/pyrateradio'] as $p) {
  $ok("allowed: $p", R::floorBlocks($p) === NULL);
}
foreach (['/', '/globe', '/globe/x', '/app', '/l/for-preppers', '/l', '/pricing', '/pricing/member', '/account', '/checkout', '/checkout/x', '/billing/stub/checkout/abc', '/user/1', '/admin/config', '/quietearth', '/subscribe/member', '/news', '/blog/x'] as $p) {
  $ok("blocked: $p", R::floorBlocks($p) !== NULL);
}
foreach (['/tools/nuclear-blast-radius', '/demo/nuclear', '/demo/nuclear-sim', '/wiki/hiroshima', '/wiki/nagasaki-1945', '/demo/history-hiroshima', '/wiki/memorial-day-storms', '/tools/atomic-clock', '/wiki/NUKE-facts', '/TOOLS/Nuclear', '/wiki/%68iroshima', '/tools//nuclear', '/wiki/account-help', '/tools/pricing-calc'] as $p) {
  $ok("floor topic blocked: $p", R::floorBlocks($p) !== NULL);
}

// Roles.
$ok('gs_member is paid', R::hasPaidRole(['authenticated', 'gs_member']));
$ok('gs_partner is paid', R::hasPaidRole(['gs_partner']));
$ok('authenticated is not paid', !R::hasPaidRole(['authenticated']));

// Brand / network pairing.
$gs = ['brand' => 'globalstatus', 'network' => 'adsense', 'vertical' => 'general', 'hosts' => ['globalstatus.app'], 'enabled' => TRUE];
$qe = ['brand' => 'quietearth', 'network' => 'adsterra', 'vertical' => 'news', 'hosts' => ['qe.example'], 'enabled' => TRUE];
$ok('globalstatus + adsense valid', R::validateDomain($gs, 'globalstatus') === []);
$ok('quietearth + adsterra valid', R::validateDomain($qe, 'qe') === []);
$ok('quietearth + adsense refused', in_array('AdSense never runs on a QuietEarth domain.', R::validateDomain(['network' => 'adsense'] + $qe), TRUE));
$ok('globalstatus + adsterra refused', R::validateDomain(['network' => 'adsterra'] + $gs) !== []);
$ok('quietearth with a publisher id refused', R::validateDomain(['publisher_id' => 'pub-7810847213099722'] + $qe) !== []);
$ok('unassigned + none + off valid', R::validateDomain(['brand' => '', 'network' => 'none', 'enabled' => FALSE] + $gs, 'noglobe') === []);
$ok('unassigned + enabled refused', R::validateDomain(['brand' => '', 'network' => 'none', 'enabled' => TRUE] + $gs) !== []);
$ok('unassigned + adsense refused', R::validateDomain(['brand' => '', 'network' => 'adsense', 'enabled' => FALSE] + $gs) !== []);
$ok('bad brand refused', R::validateDomain(['brand' => 'other'] + $gs) !== []);
$ok('networkAllowed gs adsense', R::networkAllowed($gs, 'adsense'));
$ok('networkAllowed never adsense on quietearth even if forced', !R::networkAllowed(['network' => 'adsense'] + $qe, 'adsense'));
$ok('networkAllowed needs enabled', !R::networkAllowed(['enabled' => FALSE] + $gs, 'adsense'));
$ok('networkAllowed none is never a network', !R::networkAllowed(['network' => 'none'] + $gs, 'none'));

// Adsterra formats.
$key = str_repeat('ab', 16);
$banner = ['format' => 'banner', 'key' => $key, 'width' => 728, 'height' => 90];
$native = ['format' => 'native', 'key' => $key, 'src' => '//pl1234.example-cdn.com/' . $key . '/invoke.js'];
$ok('banner zone valid', R::validateDomain(['slots' => ['top' => $banner]] + $qe) === []);
$ok('native zone valid', R::validateDomain(['slots' => ['top' => $native]] + $qe) === []);
foreach (['popunder', 'social_bar', 'smartlink', 'direct_link', 'push', 'interstitial', 'vignette', 'redirect', 'anchor'] as $f) {
  $ok("format $f refused", R::validateDomain(['slots' => ['top' => ['format' => $f] + $banner]] + $qe) !== []);
}
$ok('unknown format refused', R::validateDomain(['slots' => ['top' => ['format' => 'video'] + $banner]] + $qe) !== []);
$ok('native without src refused', R::validateDomain(['slots' => ['top' => ['format' => 'native', 'key' => $key]]] + $qe) !== []);
$ok('bad key refused', R::validateDomain(['slots' => ['top' => ['key' => 'xyz'] + $banner]] + $qe) !== []);
$ok('src for a different key refused', R::validateDomain(['slots' => ['top' => ['src' => 'https://a.example.com/' . str_repeat('cd', 16) . '/invoke.js'] + $native]] + $qe) !== []);
$ok('adsterra zone on a globalstatus domain refused', R::validateDomain(['slots' => ['top' => $banner]] + $gs) !== []);
$ok('oversized banner refused', R::validateDomain(['slots' => ['top' => ['width' => 2000] + $banner]] + $qe) !== []);
$bh = R::adsterraHtml($banner);
$ok('banner html uses atOptions + invoke.js over https', str_contains($bh, 'atOptions') && str_contains($bh, 'https://www.highperformanceformat.com/' . $key . '/invoke.js'));
$ok('native html normalises to https', str_contains(R::adsterraHtml($native), 'src="https://pl1234.example-cdn.com/'));
$ok('popunder renders nothing', R::adsterraHtml(['format' => 'popunder', 'key' => $key]) === '');

// Hosts and resolution.
$entries = ['gs' => $gs, 'qe' => $qe, 'wild' => ['hosts' => ['*.noglobe.app'], 'brand' => '', 'network' => 'none'], 'byrec' => ['domain_id' => 'sims_app', 'hosts' => []]];
$ok('host with port and case matches', (R::resolve($entries, 'GlobalStatus.app:443')['id'] ?? '') === 'gs');
$ok('wildcard host matches subdomain', (R::resolve($entries, 'www.noglobe.app')['id'] ?? '') === 'wild');
$ok('wildcard does not match bare domain', R::resolve($entries, 'noglobe.app') === NULL);
$ok('Domain module record wins', (R::resolve($entries, 'globalstatus.app', 'sims_app')['id'] ?? '') === 'byrec');
$ok('unknown host resolves to nothing', R::resolve($entries, 'evil.example') === NULL);
$ok('bad host refused', R::validateDomain(['hosts' => ['not a host']] + $gs) !== []);

// ads.txt.
$ok('globalstatus ads.txt has the Google line', R::adsTxt(['publisher_id' => 'pub-7810847213099722'] + $gs) === "google.com, pub-7810847213099722, DIRECT, f08c47fec0942fa0\n");
$q = R::adsTxt(['publisher_id' => 'pub-7810847213099722', 'ads_txt' => ['google.com, pub-1, DIRECT', 'adsterra.com, 123, DIRECT']] + $qe);
$ok('quietearth ads.txt never lists google.com', !str_contains($q, 'google.com') && str_contains($q, 'adsterra.com, 123, DIRECT'));
$ok('quietearth google line refused in validation', R::validateDomain(['ads_txt' => ['google.com, pub-7810847213099722, DIRECT']] + $qe) !== []);
$ok('empty ads.txt is a comment', R::adsTxt($qe) === "# ads.txt: no authorized sellers yet\n");

// Stats parsing.
$ok('eCPM', R::ecpm(2.5, 1000) === 2.5 && R::ecpm(1.0, 0) === NULL);
$rows = R::parseAdsterraStats(['items' => [['date' => '2026-12-13', 'impression' => 1200, 'clicks' => 3, 'revenue' => 0.84], ['date' => 'bad']]]);
$ok('adsterra stats parsed', count($rows) === 1 && $rows[0]['impressions'] === 1200 && abs($rows[0]['revenue'] - 0.84) < 1e-9);
$csv = "\xEF\xBB\xBFDate,Site,Page views,Impressions,Clicks,Estimated earnings (USD)\n2026-12-12,globalstatus.app,900,1500,4,\"1.23\"\n2026-12-13,www.globalstatus.app,10,20,0,0.01\n";
$p = R::parseAdsenseCsv($csv);
$ok('adsense csv parsed', $p['error'] === '' && count($p['rows']) === 2 && $p['rows'][0]['impressions'] === 1500 && abs($p['rows'][0]['revenue'] - 1.23) < 1e-9 && $p['rows'][1]['site'] === 'www.globalstatus.app');
$ok('adsense csv without earnings refused', R::parseAdsenseCsv("Date,Site\n2026-12-12,a.app\n")['error'] !== '');

echo "1..$count\n";
echo $fails ? "# $fails failed\n" : "# all passed\n";
exit($fails ? 1 : 0);
