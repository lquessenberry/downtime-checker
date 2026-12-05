<?php

/**
 * @file
 * gs_marketing: landing pages (meta tags, noindex, paused), sitemap, content
 * calendar privacy, funnel dashboard numbers, roles.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/marketing/marketing-test.php
 */

declare(strict_types=1);

use Drupal\Core\Session\AnonymousUserSession;
use Drupal\user\Entity\User;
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
$nodes = \Drupal::entityTypeManager()->getStorage('node');
$crm = \Drupal::service('gs_crm.crm');
$switcher = \Drupal::service('account_switcher');
$k = \Drupal::service('http_kernel');
$get = static function (string $path) use ($k) {
  $r = $k->handle(Request::create($path, 'GET'));
  return [$r->getStatusCode(), (string) $r->getContent(), $r];
};
$made = [];
$mk = static function (array $v) use ($nodes, &$made) {
  $n = $nodes->create($v + ['status' => 1, 'uid' => 1]);
  $n->save();
  $made[] = $n->id();
  return $n;
};
$now = \Drupal::time()->getRequestTime();
$iso = static fn (int $t) => gmdate('Y-m-d\TH:i:s', $t);

$camp = $mk(['type' => 'gs_campaign', 'title' => 'Spring', 'field_machine_name' => 'spring-mkt', 'field_campaign_channel' => 'paid_social', 'field_status' => 'active']);
$lp = $mk(['type' => 'gs_landing_page', 'title' => 'Storm landing', 'field_machine_name' => 'Storm-Map', 'field_headline' => 'See every outage near you, live',
  'field_body_md' => "Power, weather and **traffic** on one map.\n\n<script>alert(1)</script>", 'field_cta_label' => 'Start free trial',
  'field_url' => ['uri' => 'internal:/go/storm?utm_source=landing'], 'field_campaign' => $camp,
  'field_seo_title' => 'Live outage map', 'field_seo_description' => str_repeat('Outages on one live map. ', 10), 'field_status' => 'active']);
$ok('landing machine name lowercased', $lp->get('field_machine_name')->value === 'storm-map');
$ok('search description trimmed to 160 characters', mb_strlen((string) $lp->get('field_seo_description')->value) <= 160);
$hidden = $mk(['type' => 'gs_landing_page', 'title' => 'Ad-only', 'field_machine_name' => 'ad-only', 'field_headline' => 'Ad only', 'field_noindex' => TRUE, 'field_status' => 'active']);
$paused = $mk(['type' => 'gs_landing_page', 'title' => 'Paused', 'field_machine_name' => 'paused-lp', 'field_headline' => 'Paused', 'field_status' => 'paused']);
$wikiStaff = $nodes->loadByProperties(['type' => 'gs_wiki_page', 'field_audience' => 'staff']);
$wikiStaff = reset($wikiStaff);

$switcher->switchTo(new AnonymousUserSession());
[$c, $html] = $get('/l/storm-map');
$ok('landing page is public (200)', $c === 200, (string) $c);
$ok('headline is the page title (h1)', (bool) preg_match('#<h1[^>]*>\s*See every outage near you, live\s*</h1>#', $html));
$ok('Markdown rendered, raw HTML escaped', str_contains($html, '<strong>traffic</strong>') && !str_contains($html, '<script>alert(1)'));
$ok('button links to the form with utm tags', str_contains($html, '/go/storm?utm_source=landing') && str_contains($html, 'Start free trial'));
$ok('search and link-preview tags present', str_contains($html, '<meta property="og:title" content="Live outage map"') && str_contains($html, 'name="description"') && str_contains($html, 'rel="canonical"'));
$ok('indexable page has no noindex', !str_contains($html, 'noindex'));
[$c, $html] = $get('/l/ad-only');
$ok('ad-only page carries noindex', $c === 200 && str_contains($html, 'noindex, nofollow'));
[$c] = $get('/l/paused-lp');
$ok('paused landing page is 404', $c === 404, (string) $c);
[$c, $xml, $r] = $get('/sitemap.xml');
$ok('sitemap.xml is XML', $c === 200 && str_contains((string) $r->headers->get('Content-Type'), 'xml') && str_contains($xml, '<urlset'));
$ok('sitemap lists /help, /wiki, /pricing and the landing page', str_contains($xml, '/help</loc>') && str_contains($xml, '/wiki</loc>') && str_contains($xml, '/pricing</loc>') && str_contains($xml, '/l/storm-map</loc>'));
$ok('sitemap leaves out noindex and paused pages', !str_contains($xml, '/l/ad-only') && !str_contains($xml, '/l/paused-lp'));
$ok('sitemap leaves out staff wiki pages', !$wikiStaff || !str_contains($xml, '/wiki/' . $wikiStaff->get('field_machine_name')->value . '<'));
$ok('sitemap includes public wiki pages', str_contains($xml, '/wiki/pyrateradio-home</loc>'));
[$c, $html] = $get('/l/global-status');
$ok('product landing is public', $c === 200, (string) $c);
$ok('product landing headline is in an h1', (bool) preg_match('~<h1[^>]*>\s*The world(?:\'|&#0?39;)s dangers, live\s*</h1>~', $html));
$ok('product landing CTA goes to subscribe', str_contains($html, '/subscribe/supporter-monthly') && str_contains($html, 'Start 14-day trial'));
// The globe iframe is created lazily by hero.js; the page carries the URL, not the iframe.
$ok('product landing carries the globe URL for lazy start', str_contains($html, 'data-gs-hero-src=') && str_contains($html, 'embed=1') && !str_contains($html, '<iframe'));
$ok('product landing tours the chips (5 or fewer on the home landing)', str_contains($html, 'data-gs-tour') && str_contains($html, 'Live globe') && str_contains($html, 'data-gs-tour-go="1"') && !str_contains($html, 'data-gs-tour-go="5"'));
$ok('product landing has a pause control and labelled globe link', str_contains($html, 'data-gs-tour-toggle') && str_contains($html, 'Open the full globe'));
$ok('product landing never preloads the app splash frame', !str_contains($html, 'loading-v4-frame0'));
$ok('embed URL uses the classic splash (no video splash preloads)', str_contains($html, 'splash=classic'));
$ok('product landing lists plans to subscribe', str_contains($html, 'gs-landing__plans') && str_contains($html, '/subscribe/'));
// drush keeps the default theme for in-process requests, so the gs_admin shell itself
// (gs-landing-shell) is asserted over HTTP in e2e/landing-hero.spec.mjs; here: no app drawer.
$ok('product landing has no app drawer', !str_contains($html, 'data-gs-drawer'));
[$c, $html] = $get('/l/nuclear');
$ok('nuclear landing is public', $c === 200 && str_contains($html, 'Start 14-day trial') && !str_contains($html, 'Unlock the simulator'), (string) $c);
$ok('nuclear landing offers the nuke demo', str_contains($html, 'SHALL WE PLAY A GAME?') && str_contains($html, 'Nuke Me'));
$ok('nuke demo lists the published damage rings, marked schematic', str_contains($html, 'data-gs-zones=') && str_contains($html, 'Fireball') && str_contains($html, 'schematic, not to scale'));
$ok('nuke demo never carries blast radii or formulas', !preg_match('/data-gs-zones="[^"]*(radius|radii|psi_to|kt)/i', $html));
[$c, $html] = $get('/l/live-map');
$ok('live-map landing is public', $c === 200 && str_contains($html, 'Who&#039;s in the dark') || str_contains($html, 'Who\'s in the dark'), (string) $c);
$ok('sitemap lists product landings', str_contains($xml, '/l/global-status</loc>') && str_contains($xml, '/l/nuclear</loc>'));
$switcher->switchBack();

// Baked hero views: every beat has a poster entry whose key matches the beat.
foreach (\Drupal\gs_marketing\Landing::order() as $slug) {
  $beats = \Drupal\gs_marketing\Landing::tour($slug);
  $man = \Drupal\gs_marketing\Landing::manifest()['slugs'][$slug] ?? [];
  $fresh = count($man) === count($beats);
  foreach ($beats as $n => $b) {
    $e = $man[$n] ?? [];
    $fresh = $fresh && ($e['id'] ?? '') === $b['id'] && ($e['key'] ?? '') === \Drupal\gs_marketing\Landing::beatKey($b)
      && !empty($e['wide']['webp']) && !empty($e['wide']['avif']) && !empty($e['square']['webp']) && !empty($e['loop']['webm']) && !empty($e['loop']['mp4']) && !empty($e['lqip'])
      && is_file(dirname(__DIR__, 2) . '/web/modules/custom/gs_marketing/assets/landing/' . $e['wide']['webp']);
  }
  $ok("baked views match the $slug beats (re-run scripts/bake-landing-views.mjs if not)", $fresh);
}
$ok('every landing keeps at most 6 chips', !array_filter(\Drupal\gs_marketing\Landing::order(), static fn ($sl) => count(\Drupal\gs_marketing\Landing::tour($sl)) > 6) && count(\Drupal\gs_marketing\Landing::tour('global-status')) <= 5);
foreach (\Drupal\gs_marketing\Landing::order() as $slug) {
  foreach (\Drupal\gs_marketing\Landing::tour($slug) as $b) {
    $ok("$slug/{$b['id']}: no disabled Sentinel basemap or population tile that 404s", $b['basemap'] !== 'sentinel' && !in_array('worldpop', $b['layers'], TRUE));
  }
}
// Scenarios: registry, new landings, switcher, editor override, credits.
use Drupal\gs_marketing\Landing;
$ok('scenario registry has the three originals plus four new landings', count(Landing::order()) >= 7 && !array_diff(['global-status', 'nuclear', 'live-map', 'hazards', 'outages', 'skies', 'infrastructure'], Landing::order()));
$switcher->switchTo(new AnonymousUserSession());
foreach (['hazards', 'outages', 'skies', 'infrastructure'] as $sc) {
  [$c, $html] = $get("/l/$sc");
  $ok("/l/$sc is public with a switcher, caption and credit", $c === 200 && str_contains($html, 'data-gs-scenes') && str_contains($html, 'data-gs-caption') && str_contains($html, 'data-gs-credit') && str_contains($html, 'data-gs-tour-next'), (string) $c);
  $ok("/l/$sc has a baked first poster in the HTML", str_contains($html, 'gs-landing__poster is-on') && str_contains($html, '/assets/landing/' . $sc . '-'));
}
[$c, $html] = $get('/l/hazards');
$ok('scenario captions are escaped text, credit names the source', str_contains($html, 'NASA FIRMS') && !str_contains($html, '<script>alert'));
$ok('landings never name OSINT in the UI', stripos($html, 'osint') === FALSE);
$ok('crime layers stay out of every landing', !array_filter(Landing::order(), static function ($sl) {
  foreach (Landing::tour($sl) as $b) {
    if (array_intersect($b['layers'], ['gunsusa', 'gunsworld', 'ccw', 'militianational', 'militiastate', 'militialocal', 'militiainactive', 'crime'])) {
      return TRUE;
    }
  }
  return FALSE;
}));
$ok('every scenario beat has a data credit', !array_filter(Landing::order(), static function ($sl) {
  foreach (Landing::tour($sl) as $b) {
    if (($b['credit'] ?? '') === '') {
      return TRUE;
    }
  }
  return FALSE;
}));
$switcher->switchBack();
$parsed = Landing::parseBeats("# comment\nstorm | Storm track | marble | radar, hurricanes | -80, 25, 5500000, 0, -75 | Named storms. | Storms: NOAA NHC\nbad line\nbad2 | x | marble | radar | 999, 25, 5500000\nstorm | dup | marble | | 0, 0, 5000000\n<b>x | y | marble | | 0, 0, 5000000");
$ok('editor hero views: parses good lines, skips bad ones and duplicates', count($parsed) === 1 && $parsed[0]['id'] === 'storm' && $parsed[0]['layers'] === ['radar', 'hurricanes'] && $parsed[0]['credit'] === 'Storms: NOAA NHC');
$ok('editor hero views: out-of-range camera rejected', Landing::beatFromArray(['id' => 'a', 'target' => [0, 95, 5000000]]) === NULL && Landing::beatFromArray(['id' => 'a', 'target' => [0, 0, 10]]) === NULL);
$ok('editor hero views: unknown basemap falls back to marble', Landing::beatFromArray(['id' => 'a', 'basemap' => 'evil', 'target' => [0, 0, 5000000]])['basemap'] === 'marble');
$switcher->switchTo(new AnonymousUserSession());
[$c, $html] = $get('/l/space');
$ok('/l/space is public with the space tour', $c === 200 && str_contains($html, 'data-gs-scenes') && str_contains($html, 'data-gs-tour-go="5"') && !str_contains($html, 'data-gs-tour-go="6"'), (string) $c);
$ok('space tour names its data credits (ISS, CelesTrak, NOAA SWPC, sky sources)', str_contains($html, 'wheretheiss.at') && str_contains($html, 'CelesTrak') && str_contains($html, 'NOAA SWPC') && str_contains($html, 'Stellarium') && str_contains($html, 'HYG'));
$spaceLayers = array_merge(...array_map(static fn ($b) => $b['layers'], Landing::tour('space')));
$ok('space tour uses only the wired space layers', !array_diff($spaceLayers, ['iss', 'sats', 'aurora', 'daynight', 'sky']) && count(array_unique($spaceLayers)) === 5, implode(',', $spaceLayers));
$ok('space tour pulls out from Earth to orbit (range grows over the first beats)', Landing::tour('space')[0]['target']['range'] < Landing::tour('space')[1]['target']['range']);
$switcher->switchBack();
$ok('beat key is stable for the same camera and layers', Landing::beatKey(Landing::tour('hazards')[0]) === Landing::beatKey(Landing::tour('hazards')[0]));
\Drupal::moduleHandler()->loadInclude('gs_marketing', 'install');
$ok('update hook 11003 is idempotent', is_string(gs_marketing_update_11003()) && str_contains(gs_marketing_update_11003(), 'none'));
// Historic replays on /l/nuclear: documented figures, cited, schematic, no formulas.
$rp = \Drupal\gs_marketing\Landing::replays();
$ok('replays: Hiroshima and Nagasaki exist with five zones each', isset($rp['replays']['hiroshima'], $rp['replays']['nagasaki']) && count($rp['replays']['hiroshima']['zones']) === 5 && count($rp['replays']['nagasaki']['zones']) === 5);
$ok('replays: both cities are tour beats with baked posters', !array_diff(['hiroshima', 'nagasaki'], array_column(\Drupal\gs_marketing\Landing::tour('nuclear'), 'id')));
$ok('replays: yield and burst height cite RERF DS02 (16 kt, 600 m, DS86 580 m)', str_contains($rp['replays']['hiroshima']['yield'], '16') && str_contains($rp['replays']['hiroshima']['burst'], '600 m') && str_contains($rp['replays']['hiroshima']['burst'], '580 m') && str_contains($rp['replays']['nagasaki']['yield'], '21'));
$allCited = TRUE;
foreach ($rp['replays'] as $city) {
  foreach ($city['zones'] as $z) {
    $allCited = $allCited && isset($rp['sources'][$z['source']]) && $z['dist'] !== '' && $z['name'] !== '';
  }
  $allCited = $allCited && $city['cite'] && $city['totals'] !== '';
}
$ok('replays: every zone has a documented distance and a cited source', $allCited);
$ok('replays: sources are the public MED, USSBS, DS02 and RERF documents', count(array_filter($rp['sources'], static fn ($s) => preg_match('#^https://(www\.)?(atomicarchive\.com|rerf\.or\.jp)/#', $s['url']))) === 4);
$ok('replays: memorial line and schematic note present', str_contains($rp['memorial'], 'In memory') && str_contains($rp['note'], 'not to scale') && str_contains($rp['note'], 'NUKEMAP'));
$blob = (string) json_encode($rp);
$ok('replays: no formulas, scaling laws or private-calculator terms', !preg_match('/cube.?root|\bW\^|psi_to|scaling|overpressure|calculator|\bformula/i', $blob));
$ok('replays: no gore and no OSINT wording', !preg_match('/gore|corpse|charred bod|mutilat|osint/i', $blob));
$switcher->switchTo(new AnonymousUserSession());
[$c, $html] = $get('/l/nuclear');
$ok('nuclear landing carries the replay panel, rings, replay button and sources', $c === 200 && str_contains($html, 'data-gs-replay-data') && str_contains($html, 'data-gs-replay-rings') && str_contains($html, 'data-gs-replay-act="replay"') && str_contains($html, 'Hiroshima 1945') && str_contains($html, 'Nagasaki 1945'), (string) $c);
[$c, $html] = $get('/l/hazards');
$ok('other landings do not carry the replay', !str_contains($html, 'data-gs-replay'));
$switcher->switchBack();
$camera = \Drupal\gs_marketing\Landing::aim(['lon' => -97.0, 'lat' => 38.6, 'range' => 5600000, 'heading' => 0, 'pitch' => -80]);
$ok('aim() puts the camera south of a north-looking target, above it', $camera['lat'] < 38.6 && $camera['alt'] > 5000000 && abs($camera['lon'] + 97.0) < 0.01);

// Content calendar.
$due = $mk(['type' => 'gs_content_item', 'title' => 'Storm newsletter', 'field_content_channel' => 'newsletter', 'field_content_stage' => 'drafting',
  'field_publish_on' => $iso($now + 3 * 86400), 'field_campaign' => $camp]);
$late = $mk(['type' => 'gs_content_item', 'title' => 'Late X thread', 'field_content_channel' => 'x', 'field_content_stage' => 'review', 'field_publish_on' => $iso($now - 86400)]);
$done = $mk(['type' => 'gs_content_item', 'title' => 'Shipped post', 'field_content_channel' => 'blog', 'field_content_stage' => 'published', 'field_publish_on' => $iso($now - 2 * 86400)]);
$switcher->switchTo(new AnonymousUserSession());
[$c] = $get('/node/' . $due->id());
$ok('content calendar items are private', $c === 403, (string) $c);
foreach (['/admin/reports/gs-marketing', '/admin/content/calendar', '/jsonapi/landing-page', '/jsonapi/content-item'] as $p) {
  [$c] = $get($p);
  $ok("$p not public", in_array($c, [403, 404], TRUE), (string) $c);
}
$switcher->switchBack();

// Funnel numbers (deltas, so leftovers from other suites don't matter).
$ctl = \Drupal\gs_marketing\Controller\MarketingController::create(\Drupal::getContainer());
$n = static fn (array $d, string $t, ?string $ch = NULL) => $ch === NULL ? array_sum($d[$t] ?? []) : ($d[$t][$ch] ?? 0);
$b30 = $ctl->counts(30);
$b90 = $ctl->counts(90);
$p1 = $crm->upsertContact('mkt-a@example-m.org', []);
$p2 = $crm->upsertContact('mkt-b@example-m.org', []);
foreach ([[$p1, 'form'], [$p2, 'form'], [$p1, 'trial'], [$p1, 'purchase']] as [$p, $t]) {
  $crm->touch($t, $p, ['utm_campaign' => 'spring-mkt']);
}
$crm->touch('form', $p2, [], ['at' => $now - 60 * 86400]);
$m = User::create(['name' => 'mkt-' . random_int(1000, 9999), 'status' => 1, 'roles' => ['gs_marketer']]);
$m->save();
$switcher->switchTo($m);
[$c, $html] = $get('/admin/reports/gs-marketing');
$ok('marketers open the dashboard', $c === 200, (string) $c);
$ok('marketers can add landing pages and calendar items', \Drupal::entityTypeManager()->getAccessControlHandler('node')->createAccess('gs_landing_page') && \Drupal::entityTypeManager()->getAccessControlHandler('node')->createAccess('gs_content_item'));
$switcher->switchBack();
$a30 = $ctl->counts(30);
$a90 = $ctl->counts(90);
$ok('funnel: +2 forms in 30 days, +3 in 90 days', $n($a30, 'form') - $n($b30, 'form') === 2 && $n($a90, 'form') - $n($b90, 'form') === 3);
$ok('funnel: +1 trial, +1 purchase', $n($a30, 'trial') - $n($b30, 'trial') === 1 && $n($a30, 'purchase') - $n($b30, 'purchase') === 1);
$ok('by channel: campaign touches count under paid_social, untagged under direct', $n($a90, 'form', 'paid_social') - $n($b90, 'form', 'paid_social') === 2 && $n($a90, 'form', 'direct') - $n($b90, 'form', 'direct') === 1);
$text = preg_replace('/\s+/', ' ', strip_tags($html));
$ok('dashboard shows the funnel and channel tables', str_contains($text, 'Form sent') && str_contains($text, 'paid_social') && str_contains($text, 'From previous step'));
$ok('calendar shows overdue and due items, not published ones', str_contains($text, 'Overdue') && str_contains($text, 'Late X thread') && str_contains($text, 'Storm newsletter') && !str_contains($text, 'Shipped post'));

// Hero demo email, after the funnel deltas so a demo touch cannot change them.
$post = static function (string $body) use ($k) {
  $req = Request::create('/gs/marketing/play', 'POST', [], [], [], ['CONTENT_TYPE' => 'application/json'], $body);
  // php:script keeps the router context on the last GET. Point it at this POST
  // or a POST-only route answers 405 even though the request method is POST.
  $context = \Drupal::service('router.request_context');
  $context->fromRequest($req);
  \Drupal::service('router.no_access_checks')->setContext($context);
  return $k->handle($req);
};
$switcher->switchTo(new AnonymousUserSession());
$bad = $post('{"email":"not-an-email","consent":false,"campaign":"nuclear"}');
$ok('play rejects a bad email', $bad->getStatusCode() === 400, (string) $bad->getStatusCode());
$good = $post('{"email":"nuke-me@example-m.org","consent":true,"campaign":"nuclear"}');
$stored = json_decode((string) $good->getContent(), TRUE);
$lead = $crm->findOne('gs_contact', 'field_email', 'nuke-me@example-m.org');
$ok('play stores a consented demo lead', $good->getStatusCode() === 200 && !empty($stored['ok']) && $lead && (bool) $lead->get('field_consent_marketing')->value, (string) $good->getStatusCode() . ' ' . $good->getContent());
$switcher->switchBack();

// Export.
$blob = json_encode(\Drupal::service('gs_core.app_exporter')->build());
$ok('marketing records stay out of the app export', !str_contains($blob, 'Storm newsletter') && !str_contains($blob, 'mkt-a@example-m.org'));

// Clean up.
$all = $made;
foreach (['gs_touchpoint', 'gs_contact', 'gs_organization'] as $b) {
  $all = array_merge($all, array_values($nodes->getQuery()->accessCheck(FALSE)->condition('type', $b)->execute()));
}
$nodes->delete($nodes->loadMultiple($all));
$m->delete();
echo "$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails marketing test(s) failed");
}
