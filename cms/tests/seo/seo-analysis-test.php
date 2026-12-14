<?php

/**
 * @file
 * gs_seo analysis classes (plain PHP, no Drupal). Run from cms/:
 *   php tests/seo/seo-analysis-test.php
 */

declare(strict_types=1);

foreach (glob(__DIR__ . '/../../web/modules/custom/gs_seo/src/Analysis/*.php') as $f) {
  require_once $f;
}

use Drupal\gs_seo\Analysis\AuditRules;
use Drupal\gs_seo\Analysis\AuthorityScore;
use Drupal\gs_seo\Analysis\ContentGap;
use Drupal\gs_seo\Analysis\ContentScorer;
use Drupal\gs_seo\Analysis\Difficulty;
use Drupal\gs_seo\Analysis\Guardrails;
use Drupal\gs_seo\Analysis\Html;
use Drupal\gs_seo\Analysis\KeywordExpander;
use Drupal\gs_seo\Analysis\PpcPlanner;
use Drupal\gs_seo\Analysis\RobotsTxt;
use Drupal\gs_seo\Analysis\SchemaValidator;

$fails = 0;
$n = 0;
$ok = static function (string $name, bool $pass) use (&$fails, &$n): void {
  $n++;
  echo ($pass ? 'ok' : 'not ok') . " $n - $name\n";
  $fails += $pass ? 0 : 1;
};

// Guardrails.
$ok('banned word blocked', Guardrails::blockReason('free osint map') !== NULL);
$ok('nukemap blocked', Guardrails::blockReason('nukemap alternative') !== NULL);
$ok('memorial keyword blocked', Guardrails::blockReason('hiroshima bomb map') !== NULL);
$ok('race-based crime keyword blocked', Guardrails::blockReason('hispanic gang map') !== NULL);
$ok('individual lookup blocked', Guardrails::blockReason('mugshots near me') !== NULL);
$ok('county crime fine', Guardrails::blockReason('crime rate by county map') === NULL);
$ok('pyrateradio fine as a keyword', Guardrails::blockReason('pyrateradio guide') === NULL);
[$kept, $blocked] = Guardrails::filter(['Tornado Map', 'tornado map', 'osint tools']);
$ok('filter dedupes and lowercases', $kept === ['tornado map'] && isset($blocked['osint tools']));

// Expander and intent.
$ok('questions', in_array('how tornado map', KeywordExpander::questions('tornado map'), TRUE));
$ok('alphabet 26', count(KeywordExpander::alphabet('x')) === 26);
$ok('intent question', KeywordExpander::intent('how do tornadoes form') === 'question');
$ok('intent commercial', KeywordExpander::intent('best radar app') === 'commercial');
$ok('intent transactional', KeywordExpander::intent('radar app price') === 'transactional');
$ok('intent informational', KeywordExpander::intent('tornado alley map') === 'informational');

// Difficulty.
$hard = Difficulty::estimate('weather', [0.9, 0.95, 0.9], 1000000, NULL);
$easy = Difficulty::estimate('how far can a tornado travel map', [0.2, 0.3], 50, 4.0);
$ok('head term harder than long tail', $hard['score'] > $easy['score']);
$ok('difficulty in range', $hard['score'] <= 100 && $easy['score'] >= 0);
$ok('confidence medium with 3 signals', $easy['confidence'] === 'medium');
$ok('confidence very low with none', Difficulty::estimate('x y')['confidence'] === 'very low');
$ok('formula exact', Difficulty::estimate('a b', [], NULL, NULL)['score'] === (int) round(100 * (0.4 * 0.5 + 0.2 * 0.7 + 0.15 * 0.4 + 0.15 * 0.3 + 0.1 * 1)));

// Authority.
$a = AuthorityScore::score(['referring_domains' => 10000, 'open_pagerank' => 10, 'tranco_rank' => 1, 'cc_harmonic_rank' => 1, 'first_seen_year' => 2000], 2026);
$ok('max authority 100', $a['score'] === 100 && $a['coverage'] === 1.0);
$b = AuthorityScore::score(['referring_domains' => 9], 2026);
$ok('partial coverage', $b['coverage'] === 0.35 && $b['score'] === 25);
$ok('no inputs 0', AuthorityScore::score([])['score'] === 0);

// Robots.
$r = new RobotsTxt("User-agent: *\nDisallow: /admin\nAllow: /admin/public\nCrawl-delay: 2\n\nUser-agent: GlobalStatusSEO\nDisallow: /private\nSitemap: https://x.test/sitemap.xml");
$ok('specific UA group used', !$r->allowed('GlobalStatusSEO/1.0', '/private/x') && $r->allowed('GlobalStatusSEO/1.0', '/admin'));
$ok('generic disallow', !$r->allowed('OtherBot', '/admin/x'));
$ok('longest allow wins', $r->allowed('OtherBot', '/admin/public/page'));
$ok('crawl delay', $r->crawlDelay('OtherBot') === 2.0);
$ok('sitemaps', $r->sitemaps === ['https://x.test/sitemap.xml']);
$w = new RobotsTxt("User-agent: *\nDisallow: /*.pdf$");
$ok('wildcard and end anchor', !$w->allowed('x', '/a/b.pdf') && $w->allowed('x', '/a/b.pdf?x=1'));

// Html helpers.
$ok('absolute relative', Html::absolute('../b', 'https://x.test/a/c/d') === 'https://x.test/a/b');
$ok('absolute root', Html::absolute('/z', 'https://x.test/a') === 'https://x.test/z');
$ok('absolute mailto empty', Html::absolute('mailto:a@b', 'https://x.test/') === '');

// Content scorer.
$body = '<h1>Tornado map: live tornado tracks</h1><p>' . str_repeat('The tornado map shows live tracks from the Storm Prediction Center. ', 3) . str_repeat('Each storm report links to its source so you can check it. ', 60) . '</p><h2>How the tornado map works</h2><a href="/wiki/a">a</a><a href="/wiki/b">b</a><a href="https://www.spc.noaa.gov/">SPC</a><img src="x.png" alt="map">';
$s = ContentScorer::score(['title' => 'Tornado map: live tornado tracks and history', 'meta' => 'A live tornado map with tracks, warnings and history from official sources, free on Global Status.', 'html' => $body, 'url' => 'https://globalstatus.app/tools/tornado-map', 'site_host' => 'globalstatus.app'], 'tornado map');
$ok('good page scores high', $s['score'] >= 85);
$bad = ContentScorer::score(['title' => 'Home', 'meta' => '', 'html' => '<p>Hello world.</p>', 'url' => 'https://globalstatus.app/', 'site_host' => 'globalstatus.app'], 'tornado map');
$ok('thin page scores low', $bad['score'] <= 20);
$ok('reasons given', count(array_filter($bad['checks'], static fn ($c) => $c['points'] < $c['max'] && $c['reason'] !== '')) >= 8);
$ok('blocked keyword scores 0', ContentScorer::score(['html' => $body], 'nagasaki')['score'] === 0);
$stuffed = ContentScorer::score(['title' => 'x', 'html' => '<p>' . str_repeat('tornado map ', 200) . '</p>'], 'tornado map');
$density = array_values(array_filter($stuffed['checks'], static fn ($c) => $c['check'] === 'density'))[0];
$ok('stuffing gets 0 density points', $density['points'] === 0);
$ok('score never above 100', $s['score'] <= 100);

// Schema.
$v = SchemaValidator::validate(['{"@context":"https://schema.org","@type":"Article","headline":"X"}', '{"@context":"https://schema.org","@type":"Event","name":"Y"}', '{bad']);
$ok('schema types', in_array('Article', $v['types'], TRUE) && in_array('Event', $v['types'], TRUE));
$ok('schema missing props', in_array('Event is missing startDate.', $v['errors'], TRUE) && in_array('Event is missing location.', $v['errors'], TRUE));
$ok('schema parse error', (bool) preg_grep('/does not parse/', $v['errors']));
$ok('schema graph', SchemaValidator::validate(['{"@context":"https://schema.org","@graph":[{"@type":"WebSite","name":"a","url":"b"}]}'])['errors'] === []);
$ok('schema banned term', (bool) SchemaValidator::validate(['{"@context":"https://schema.org","@type":"WebPage","name":"NUKEMAP clone"}'])['errors']);

// Audit.
$html = '<html><head><title>Tornado map</title><link rel="canonical" href="https://x.test/a"><link rel="alternate" hreflang="es" href="https://x.test/es/a"><meta name="robots" content="noindex"></head><body><h1>A</h1><h1>B</h1><img src="i.png"><a href="/b">b</a><a href="http://x.test/c">c</a></body></html>';
$p = AuditRules::page('https://x.test/a', 200, [], $html);
$codes = array_column($p['issues'], 'code');
$ok('audit finds meta, h1, noindex, hreflang, alt, mixed, schema', !array_diff(['meta_missing', 'h1_multiple', 'noindex', 'hreflang_default', 'img_alt', 'mixed_link', 'schema_none'], $codes));
$ok('audit canonical self ok', !in_array('canonical_other', $codes, TRUE));
$ok('audit links absolute', in_array('https://x.test/b', $p['links'], TRUE));
$ok('audit 404', AuditRules::page('https://x.test/z', 404, [], '')['issues'][0]['code'] === 'http_status');
$p2 = AuditRules::page('https://x.test/b', 200, [], '<title>Tornado map</title><h1>x</h1>');
$site = AuditRules::site(['https://x.test/a' => $p, 'https://x.test/b' => $p2], ['https://x.test/b' => 200, 'http://x.test/c' => 404]);
$sc = array_column($site, 'code');
$ok('site: duplicate title and broken link', in_array('title_duplicate', $sc, TRUE) && in_array('broken_link', $sc, TRUE));

// Gap.
$g = ContentGap::gap(['Tornado map live', 'Hurricane tracker'], ['a.test' => ['/storm-surge-map', '/tornado-map-live', '/flood-risk-map'], 'b.test' => ['/storm-surge-map/', '/osint-tools-list']]);
$ok('gap ranks shared competitor phrase first', ($g[0]['phrase'] ?? '') === 'storm surge' && $g[0]['competitors'] === 2);
$ok('gap excludes what we cover', !in_array('tornado map', array_column($g, 'phrase'), TRUE));
$ok('gap excludes banned', !preg_grep('/osint/', array_column($g, 'phrase')));

// PPC.
$pp = PpcPlanner::groups(['tornado map app' => ['cpc_low' => 0.5, 'cpc_high' => 1.5], 'tornado map live' => [], 'radar app' => []], 10);
$ok('ppc groups by head term', $pp[0]['ad_group'] === 'tornado' && count($pp[0]['keywords']) === 2);
$ok('ppc budget only from real CPC', $pp[0]['est_daily_budget'] === 15.0 && $pp[1]['cpc_high'] === NULL && str_starts_with($pp[1]['cpc_source'], 'none'));

echo $fails ? "# FAILED $fails of $n\n" : "# all $n passed\n";
exit($fails ? 1 : 0);
