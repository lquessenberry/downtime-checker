<?php

/**
 * @file
 * gs_ads per-domain layer: seed entries, host resolution, brand/network
 * isolation (AdSense never on QuietEarth), Adsterra banner/native only,
 * per-domain /ads.txt, the hard floor, paying members, the earnings report,
 * AdSense CSV import and the Adsterra API sync (mocked; no real calls).
 *
 * Run from cms/ on a TEST install only (never staging):
 *   vendor/bin/drush php:script tests/ads/ads-domains-test.php
 */

declare(strict_types=1);

use Drupal\Core\Form\FormState;
use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_ads\Adsterra\AdsterraClient;
use Drupal\gs_ads\Controller\AdsAdminController;
use Drupal\gs_ads\Form\AdsenseImportForm;
use GuzzleHttp\Client;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Psr7\Response;
use Symfony\Component\HttpFoundation\Request;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  $fails += $pass ? 0 : 1;
};
$k = \Drupal::service('http_kernel');
$flush = static function (): void {
  \Drupal::service('cache.page')->deleteAll();
  \Drupal::service('cache.render')->deleteAll();
  \Drupal::service('cache.dynamic_page_cache')->deleteAll();
  \Drupal::configFactory()->reset();
};
$get = static function (string $path, string $host = 'localhost') use ($k, $flush) {
  $flush();
  $req = Request::create('http://' . $host . $path, 'GET');
  \Drupal::requestStack()->push($req);
  try {
    $r = $k->handle($req);
  }
  finally {
    \Drupal::requestStack()->pop();
  }
  return [$r->getStatusCode(), (string) $r->getContent()];
};
$adsense = static fn (string $h) => str_contains($h, 'adsbygoogle') || str_contains($h, 'pagead2') || str_contains($h, 'googlesyndication');
$adsterra = static fn (string $h) => str_contains($h, 'invoke.js') || str_contains($h, 'atOptions');
\Drupal::service('account_switcher')->switchTo(new AnonymousUserSession());
$cfg = \Drupal::configFactory()->getEditable('gs_ads.settings');
$dom = \Drupal::configFactory()->getEditable('gs_ads.domains');
$orig = $dom->getRawData();
putenv('GS_ADSENSE_PUBLISHER_ID');
putenv('GS_ADSTERRA_API_TOKEN');

// Seed.
$d = (array) $dom->get('domains');
$ok('seed registers all 9 live domains', array_keys($d) === ['globalstatus', 'globalsims', 'sdr_mesh', 'noglobe', 'quietearth', 'globalhistory', 'globalbiblehistory', 'globalwarhistory', 'globalbigfootsightings'], implode(',', array_keys($d)));
$ok('every seeded domain is off', !array_filter(array_column($d, 'enabled')));
$ok('globalstatus.app is globalstatus/adsense', $d['globalstatus']['brand'] === 'globalstatus' && $d['globalstatus']['network'] === 'adsense');
$gsBrand = ['globalstatus', 'sdr_mesh', 'globalsims', 'globalhistory', 'globalbiblehistory', 'globalwarhistory', 'globalbigfootsightings'];
$ok('7 GlobalStatus-brand domains are globalstatus/adsense', !array_filter($gsBrand, static fn ($id) => ($d[$id]['brand'] ?? '') !== 'globalstatus' || ($d[$id]['network'] ?? '') !== 'adsense'));
$ok('quietearth.app and noglobe.app are quietearth/adsterra (noglobe proposed)', $d['quietearth']['brand'] === 'quietearth' && $d['quietearth']['network'] === 'adsterra' && $d['noglobe']['brand'] === 'quietearth' && $d['noglobe']['network'] === 'adsterra');
$ok('QuietEarth-brand entries carry no AdSense publisher id', $d['quietearth']['publisher_id'] === '' && $d['noglobe']['publisher_id'] === '');
$hosts = [];
foreach ($d as $e) { foreach ((array) $e['hosts'] as $h) { $hosts[] = $h; } }
$nine = ['globalstatus.app', 'sdr-mesh.app', 'globalsims.app', 'globalhistory.app', 'globalbiblehistory.app', 'globalwarhistory.app', 'globalbigfootsightings.app', 'quietearth.app', 'noglobe.app'];
$ok('every live domain host resolves to exactly one entry', !array_diff($nine, $hosts) && count(array_intersect($hosts, $nine)) === 9, implode(',', $hosts));
foreach ($d as $id => $e) {
  $ok("seed entry $id validates", \Drupal\gs_ads\AdRules::validateDomain($e, $id) === [], implode(' ', \Drupal\gs_ads\AdRules::validateDomain($e, $id)));
}

// Everything off: nothing anywhere.
[, $h] = $get('/tools');
$ok('defaults: no ad script on /tools', !$adsense($h) && !$adsterra($h));

// Turn on every switch for localhost (globalstatus) and add a test QuietEarth domain.
$key = str_repeat('ab', 16);
$cfg->set('ads_enabled', TRUE)->set('consent_mode', 'google_cmp')->set('slots.top.slot_id', '1234567890')->save();
putenv('GS_ADS_ENABLED=1');
$dom->set('domains.globalstatus.enabled', TRUE)
  ->set('domains.qetest', [
    'label' => 'QE test', 'note' => '', 'domain_id' => '', 'hosts' => ['qe.test'], 'brand' => 'quietearth', 'vertical' => 'news',
    'network' => 'adsterra', 'enabled' => TRUE, 'publisher_id' => '', 'adsterra_domain_id' => '424242',
    'slots' => ['top' => ['slot_id' => '', 'height' => 90, 'format' => 'banner', 'key' => $key, 'src' => '', 'width' => 728]],
    'ads_txt' => ['adsterra.com, 999, DIRECT', 'google.com, pub-7810847213099722, DIRECT, f08c47fec0942fa0'],
  ])->save();

[, $h] = $get('/tools');
$ok('globalstatus host, all on: AdSense script on /tools', $adsense($h));
$ok('globalstatus host: no Adsterra code', !$adsterra($h));
[, $h] = $get('/tools', 'noglobe.app');
$ok('noglobe.app (quietearth brand, off): no ads at all', !$adsense($h) && !$adsterra($h));
[, $h] = $get('/tools', 'quietearth.app');
$ok('quietearth.app (off): no ads at all', !$adsense($h) && !$adsterra($h));
foreach (['globalsims.app', 'sdr-mesh.app', 'globalhistory.app', 'globalbiblehistory.app', 'globalwarhistory.app', 'globalbigfootsightings.app'] as $gh) {
  [, $h] = $get('/tools', $gh);
  $ok("$gh (globalstatus brand, off): no ads at all", !$adsense($h) && !$adsterra($h));
}
[, $h] = $get('/tools', 'unknown.example');
$ok('unknown host: no ads at all', !$adsense($h) && !$adsterra($h));
[, $h] = $get('/tools', 'qe.test');
$ok('quietearth host: no AdSense', !$adsense($h));
$ok('quietearth host: Adsterra banner rendered on /tools', $adsterra($h) && str_contains($h, $key), substr(strip_tags($h), 0, 200));
[, $h] = $get('/pricing', 'qe.test');
$ok('quietearth host: no Adsterra on /pricing', !$adsterra($h));
[, $h] = $get('/quietearth');
$ok('/quietearth path on a globalstatus host: no AdSense', !$adsense($h));

// Force a wrong pairing straight into config (bypassing the form): still refused.
$dom->set('domains.qetest.network', 'adsense')->save();
[, $h] = $get('/tools', 'qe.test');
$ok('quietearth forced to adsense in config: still no AdSense', !$adsense($h));
$dom->set('domains.qetest.network', 'adsterra')->set('domains.qetest.slots.top.format', 'popunder')->save();
[, $h] = $get('/tools', 'qe.test');
$ok('popunder zone forced into config: renders nothing', !$adsterra($h));
$dom->set('domains.qetest.slots.top.format', 'banner')->save();

// Hard floor beats a loosened allowlist.
$cfg->set('allow_paths', ['/*'])->set('exclude_paths', [])->set('sensitive_words', [])->save();
foreach (['/tools/nuclear-blast-radius', '/pricing', '/l/for-preppers', '/user/login', '/account'] as $p) {
  [, $h] = $get($p);
  $ok("floor holds with allowlist /*: $p", !$adsense($h));
}
$gate = \Drupal::service('gs_ads.gate');
foreach (['/wiki/hiroshima', '/demo/nagasaki', '/wiki/memorial', '/globe', '/checkout'] as $p) {
  $ok("gate refuses $p", $gate->decide($p)['eligible'] === FALSE);
}
$cfg->set('allow_paths', ['/tools', '/tools/*', '/demo/*', '/wiki/*'])->save();

// Paying members.
foreach (['gs_member', 'gs_partner'] as $role) {
  if (!\Drupal\user\Entity\Role::load($role)) {
    \Drupal\user\Entity\Role::create(['id' => $role, 'label' => $role])->save();
  }
  $u = \Drupal\user\Entity\User::create(['name' => 'adtest_' . $role . '_' . random_int(1000, 9999), 'status' => 1, 'roles' => [$role]]);
  $u->save();
  $ok("$role is ad-free", $gate->isAdFree($u) === TRUE);
  $ok("$role gets no eligible page", $gate->decide('/tools', $u)['eligible'] === FALSE);
  $u->delete();
}
$free = \Drupal\user\Entity\User::create(['name' => 'adtest_free_' . random_int(1000, 9999), 'status' => 1]);
$free->save();
$ok('free account still eligible', $gate->decide('/tools', $free)['eligible'] === TRUE);
$free->delete();

// ads.txt per host.
[$c, $t] = $get('/ads.txt');
$ok('ads.txt globalstatus host: Google line', $c === 200 && $t === "google.com, pub-7810847213099722, DIRECT, f08c47fec0942fa0\n", $t);
[, $t] = $get('/ads.txt', 'qe.test');
$ok('ads.txt quietearth host: own lines, never google.com', str_contains($t, 'adsterra.com, 999, DIRECT') && !str_contains($t, 'google.com'), $t);
[, $t] = $get('/ads.txt', 'noglobe.app');
$ok('ads.txt noglobe.app (quietearth brand): comment only, never google.com', str_starts_with($t, '#') && !str_contains($t, 'google.com'), $t);
[, $t] = $get('/ads.txt', 'quietearth.app');
$ok('ads.txt quietearth.app: never google.com', !str_contains($t, 'google.com'), $t);

// Form validation refuses the wrong network.
$fs = (new FormState())->setValues(['id' => 'badqe', 'label' => 'Bad', 'hosts' => 'bad.test', 'brand' => 'quietearth', 'vertical' => 'news', 'network' => 'adsense', 'enabled' => 1, 'slots' => []]);
\Drupal::formBuilder()->submitForm('\Drupal\gs_ads\Form\DomainForm', $fs);
$ok('domain form refuses AdSense on a QuietEarth domain', (bool) $fs->getErrors() && \Drupal::config('gs_ads.domains')->get('domains.badqe') === NULL);
$fs = (new FormState())->setValues(['id' => 'badqe', 'label' => 'Bad', 'hosts' => 'bad.test', 'brand' => 'quietearth', 'vertical' => 'news', 'network' => 'adsterra', 'enabled' => 1, 'slots' => ['top' => ['format' => 'popunder', 'key' => $key, 'width' => 300, 'height' => 250]]]);
\Drupal::formBuilder()->submitForm('\Drupal\gs_ads\Form\DomainForm', $fs);
$ok('domain form refuses a popunder zone', (bool) $fs->getErrors());
$fs = (new FormState())->setValues(['id' => 'goodsims', 'label' => 'Sims', 'hosts' => "sims.test\nwww.sims.test", 'brand' => '', 'vertical' => 'sims', 'network' => 'none', 'enabled' => NULL, 'slots' => []]);
\Drupal::formBuilder()->submitForm('\Drupal\gs_ads\Form\DomainForm', $fs);
\Drupal::configFactory()->reset('gs_ads.domains');
$ok('domain form saves a valid unassigned domain', !$fs->getErrors() && \Drupal::config('gs_ads.domains')->get('domains.goodsims.hosts') === ['sims.test', 'www.sims.test'], json_encode($fs->getErrors()));

// Domain module (only when it is enabled on this test site).
if (\Drupal::moduleHandler()->moduleExists('domain')) {
  $storage = \Drupal::entityTypeManager()->getStorage('domain');
  foreach (['dm_test' => 'dm.test'] as $rid => $hn) {
    if (!$storage->load($rid)) {
      $storage->create(['id' => $rid, 'hostname' => $hn, 'name' => 'DM test', 'scheme' => 'http', 'status' => 1, 'weight' => 1, 'is_default' => TRUE])->save();
    }
  }
  $dom->set('domains.dmentry', ['label' => 'DM', 'note' => '', 'domain_id' => 'dm_test', 'hosts' => [], 'brand' => 'globalstatus', 'vertical' => 'weather', 'network' => 'adsense', 'enabled' => TRUE, 'publisher_id' => '', 'adsterra_domain_id' => '', 'slots' => [], 'ads_txt' => []])->save();
  // Drush is one long process: re-negotiate per host as a web request would.
  $neg = \Drupal::service('domain.negotiator');
  $neg->setRequestDomain('dm.test', TRUE);
  [, $h] = $get('/tools', 'dm.test');
  $ok('Domain module: record match picks the entry (AdSense on dm.test)', $adsense($h));
  $neg->setRequestDomain('fallback.example', TRUE);
  [, $h] = $get('/tools', 'fallback.example');
  $ok('Domain module: default-record fallback for an unknown host gets no ads', !$adsense($h) && !$adsterra($h));
  $neg->setRequestDomain('qe.test', TRUE);
  [, $h] = $get('/tools', 'qe.test');
  $ok('Domain module: host entries still work alongside records', !$adsense($h) && $adsterra($h));
  $dom->clear('domains.dmentry')->save();
  $storage->load('dm_test')?->delete();
}
else {
  echo "# Domain module not enabled: record matching skipped (host matching covered above)\n";
}

// Report and imports.
[$c] = $get('/admin/reports/gs-ads');
$ok('report needs a permission (anonymous 403)', $c === 403);
\Drupal::database()->truncate('gs_ads_stats')->execute();
$ctrl = \Drupal::classResolver()->getInstanceFromDefinition(AdsAdminController::class);
$b = $ctrl->report();
$ok('report says no data yet when empty', isset($b['empty']) && str_contains((string) $b['empty']['#markup'], 'No data yet'));
$adsterraClient = \Drupal::service('gs_ads.adsterra');
$ok('Adsterra not connected without a token', $adsterraClient->connected() === FALSE && $adsterraClient->maybeSync(TRUE) === FALSE);
$n = AdsenseImportForm::import(\Drupal\gs_ads\AdRules::parseAdsenseCsv("Date,Site,Impressions,Clicks,Estimated earnings (USD)\n2026-12-12,localhost,2000,5,3.00\n2026-12-12,stranger.example,10,0,0.10\n")['rows']);
$ok('AdSense CSV import maps hosts to entries', $n === ['imported' => 1, 'skipped' => 1]);

// Adsterra sync against a mocked API (no network).
putenv('GS_ADSTERRA_API_TOKEN=test-token');
$history = [];
$stack = HandlerStack::create(new MockHandler([new Response(200, ['Content-Type' => 'application/json'], json_encode(['items' => [['date' => gmdate('Y-m-d'), 'impression' => 1000, 'clicks' => 2, 'revenue' => 1.5]]]))]));
$stack->push(\GuzzleHttp\Middleware::history($history));
$client = new AdsterraClient(new Client(['handler' => $stack]), \Drupal::state(), \Drupal::service('gs_ads.domains'), \Drupal::service('gs_ads.stats'), \Drupal::logger('gs_ads'));
$client->sync();
$req = $history[0]['request'] ?? NULL;
$ok('Adsterra request: stats.json with X-API-Key and the site id', $req && str_contains((string) $req->getUri(), 'api3.adsterratools.com/publisher/stats.json') && $req->getHeaderLine('X-API-Key') === 'test-token' && str_contains((string) $req->getUri(), 'domain=424242'));
$ok('Adsterra sync stored and reported ok', $client->lastSync()['ok'] === TRUE);
putenv('GS_ADSTERRA_API_TOKEN');
$byNet = array_column(\Drupal::service('gs_ads.stats')->summary('network'), NULL, 'key');
$ok('report by network has adsense and adsterra', isset($byNet['adsense'], $byNet['adsterra']));
$ok('eCPM computed: adsense $1.50, adsterra $1.50', abs((float) $byNet['adsense']['ecpm'] - 1.5) < 1e-6 && abs((float) $byNet['adsterra']['ecpm'] - 1.5) < 1e-6);
$byVert = array_column(\Drupal::service('gs_ads.stats')->summary('vertical'), NULL, 'key');
$ok('report by vertical has general and news', isset($byVert['general'], $byVert['news']));
$b = $ctrl->report();
$ok('report renders the domain table', !isset($b['empty']) && count($b['domain_key']['#rows']) === 2);
\Drupal::database()->truncate('gs_ads_stats')->execute();
\Drupal::state()->delete(AdsterraClient::STATE);

// Restore.
putenv('GS_ADS_ENABLED');
$cfg->set('ads_enabled', FALSE)->set('consent_mode', 'none')->set('slots.top.slot_id', '')
  ->set('exclude_paths', \Drupal\Component\Serialization\Yaml::decode(file_get_contents(\Drupal::service('extension.list.module')->getPath('gs_ads') . '/config/install/gs_ads.settings.yml'))['exclude_paths'])
  ->set('sensitive_words', \Drupal\Component\Serialization\Yaml::decode(file_get_contents(\Drupal::service('extension.list.module')->getPath('gs_ads') . '/config/install/gs_ads.settings.yml'))['sensitive_words'])
  ->save();
\Drupal::configFactory()->getEditable('gs_ads.domains')->setData($orig)->save();
$flush();

echo "1..$count\n";
echo $fails ? "# $fails FAILED\n" : "# all passed\n";
