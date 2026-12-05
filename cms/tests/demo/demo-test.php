<?php

/**
 * @file
 * gs_demo: demo bundle, seed, persona generator (data-driven, add-only),
 * cached data (TTL, no scans, snapshot fallback), pages, privacy.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/demo/demo-test.php
 */

declare(strict_types=1);

use Drupal\Core\Session\AnonymousUserSession;
use Drupal\gs_demo\DemoBuilder;
use Drupal\gs_demo\DemoData;
use Drupal\gs_demo\Generator;
use GuzzleHttp\Client;
use GuzzleHttp\Handler\MockHandler;
use GuzzleHttp\HandlerStack;
use GuzzleHttp\Middleware;
use GuzzleHttp\Psr7\Response;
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
$switcher = \Drupal::service('account_switcher');
$k = \Drupal::service('http_kernel');
$get = static function (string $path) use ($k) {
  $r = $k->handle(Request::create($path, 'GET'));
  return [$r->getStatusCode(), (string) $r->getContent(), $r];
};
$find = static function (string $bundle, string $m) use ($nodes) {
  $f = $nodes->loadByProperties(['type' => $bundle, 'field_machine_name' => $m]);
  return $f ? reset($f) : NULL;
};

// Bundle and seed.
$ok('gs_demo bundle exists with steps, source, landing, chain, snapshot and persona fields', (bool) \Drupal\node\Entity\NodeType::load('gs_demo')
  && !array_diff(['field_demo_kind', 'field_demo_source', 'field_demo_landing', 'field_demo_steps', 'field_demo_chain', 'field_demo_snapshot', 'field_personas', 'field_machine_name'], array_keys(\Drupal::service('entity_field.manager')->getFieldDefinitions('node', 'gs_demo'))));
$seed = Generator::seed();
foreach ($seed['items'] as $item) {
  $n = $find('gs_demo', $item['id']);
  $ok("feature demo {$item['id']} seeded and paired with landing {$item['landing']}", $n && $n->get('field_demo_landing')->value === $item['landing'] && $find('gs_landing_page', $item['landing']));
}
$ok('outages demo reads the outages source', $find('gs_demo', 'outages')->get('field_demo_source')->value === 'outages');
foreach ($seed['items'] as $item) {
  if ($item['kind'] !== 'scan') {
    continue;
  }
  $ok("{$item['id']} has a recorded snapshot", $item['source'] === 'nuclear' || is_file(dirname(__DIR__, 2) . "/web/modules/custom/gs_demo/snapshots/{$item['source']}.json"));
}

// Step parser.
$steps = DemoBuilder::parseSteps("# c\nscan | Service check | kind=0;group=1,2 | 10, 22, 1 | {count} items\nbad id | x\nt | Tour | beat=iss | | \ncam | Cam | | 999, 99, 0 | x");
$ok('steps: parses filters, camera and beats, skips bad ids, clamps the camera', count($steps) === 3 && $steps[0]['filter'] === ['kind' => [0], 'group' => [1, 2]] && $steps[0]['camera'] === [10.0, 22.0, 1.0] && $steps[1]['beat'] === 'iss' && $steps[2]['camera'] === [180.0, 85.0, 1.0]);

// Persona generator: every persona gets a landing and a demo, tagged.
$personas = $nodes->loadByProperties(['type' => 'gs_persona']);
$ok('personas exist to generate from', count($personas) >= 8, (string) count($personas));
foreach ($personas as $p) {
  $slug = 'for-' . $p->get('field_machine_name')->value;
  $l = $find('gs_landing_page', $slug);
  $d = $find('gs_demo', $slug);
  $tagged = $l && $d && in_array((int) $p->id(), array_map(static fn ($v) => (int) $v['target_id'], $l->get('field_personas')->getValue()), TRUE)
    && in_array((int) $p->id(), array_map(static fn ($v) => (int) $v['target_id'], $d->get('field_personas')->getValue()), TRUE);
  $ok("$slug: landing and chained demo exist, tagged with the persona", $tagged && $d->get('field_demo_kind')->value === 'chain' && trim((string) $d->get('field_demo_chain')->value) !== '');
}
foreach (['radio-mesh-operator', 'ham-operator'] as $hs) {
  if (!$find('gs_persona', $hs)) {
    continue;
  }
  $hl = $find('gs_landing_page', 'for-' . $hs);
  $ok("for-$hs keeps its PyrateRadio reading list", $hl && str_contains((string) $hl->get('field_body_md')->value, '](/wiki/pyrateradio'), $hl ? substr((string) $hl->get('field_body_md')->value, -400) : 'missing');
}
$em = $find('gs_landing_page', 'for-county-emergency-manager');
$ok('county EM landing: Data partner CTA from the tier note, hero views reuse baked beats', $em && $em->get('field_cta_label')->value === 'See Data partner plans' && trim((string) $em->get('field_hero_beats')->value) !== '');
$hh = $find('gs_demo', 'for-prepared-household');
$ok('household demo chains outages and hazards from its landings', $hh && str_contains((string) $hh->get('field_demo_chain')->value, 'outages') && str_contains((string) $hh->get('field_demo_chain')->value, 'hazards'));
$teacher = $find('gs_landing_page', 'for-civics-geography-teacher');
$ok('teacher landing: Free CTA from the tier note', $teacher && $teacher->get('field_cta_label')->value === 'Start free');

// New persona: generated automatically on insert; add-only on reruns.
$new = $nodes->create(['type' => 'gs_persona', 'title' => 'Test Spotter', 'field_machine_name' => 'test-storm-spotter', 'field_archetype' => 'Storm spotter', 'field_summary' => 'Wants storm and river data in one place.', 'field_persona_pains' => "Radar and river gauges are two tabs :: hazards\nThe grid drops during storms :: outages", 'field_persona_jobs' => 'When a cell forms, check rivers and power.', 'field_persona_tier_note' => 'Member.', 'status' => 1, 'uid' => 1]);
$new->save();
$nl = $find('gs_landing_page', 'for-test-storm-spotter');
$nd = $find('gs_demo', 'for-test-storm-spotter');
$ok('a new persona gets /l/for-<slug> and /demo/for-<slug> on save', $nl && $nd && str_contains((string) $nd->get('field_demo_chain')->value, 'hazards') && str_contains((string) $nd->get('field_demo_chain')->value, 'outages'));
$nl->set('field_headline', 'Edited by a marketer');
$nl->save();
\Drupal::service('gs_demo.generator')->run();
$ok('generator is add-only: an edited persona landing is not rewritten', $find('gs_landing_page', 'for-test-storm-spotter')->get('field_headline')->value === 'Edited by a marketer');
$copy = (string) $nl->get('field_body_md')->value . (string) $nd->get('field_body_md')->value;
$ok('persona copy carries no internal mapping text and no invented numbers', !str_contains($copy, ' :: ') && !preg_match('/\d+\s*%/', $copy));

// Cached data: one read of the poller cache per TTL, never a scan.
$history = [];
$stack = HandlerStack::create(new MockHandler(array_fill(0, 20, new Response(200, ['Content-Type' => 'application/json'], json_encode(['results' => [['name' => 'Example', 'address' => 'example.com', 'status' => 'down', 'ms' => 2000, 'lat' => 40, 'lon' => -100, 'kinds' => ['banks']]], 'points' => [['name' => 'Hamilton County', 'state' => 'OH', 'lat' => 39.2, 'lon' => -84.5, 'customers' => 1200, 'utilities' => ['DUKE']]], 'startedAt' => 1796489938184, 'finishedAt' => 1796490118057, 'total' => 1, 'up' => 0, 'down' => 1])))));
$stack->push(Middleware::history($history));
$data = new DemoData(new Client(['handler' => $stack]), \Drupal::cache(), \Drupal::lock(), \Drupal::time());
\Drupal::cache()->delete('gs_demo:data:outages');
$a = $data->get('outages', 'https://gs-app.test/');
$n1 = count($history);
$b = $data->get('outages', 'https://gs-app.test/');
$ok('data: first read fetches the poller cache files only (api/*)', $n1 === count(DemoData::SOURCES['outages']) && !array_filter($history, static fn ($h) => !str_starts_with((string) $h['request']->getUri(), 'https://gs-app.test/api/')));
$ok('data: a second read within 5 minutes makes no request', count($history) === $n1 && $b['live'] === TRUE && $b['recorded'] === FALSE);
$ok('data: normalised items carry status, place and detail', ($a['items'][0][3] ?? NULL) === 2 && $a['summary']['down'] >= 1 && $a['legend'][2] === 'Down');
$ok('data: power outage of 1,000+ customers is Down', (bool) array_filter($a['items'], static fn ($i) => $i[2] === 1 && $i[3] === 2));
\Drupal::cache()->delete('gs_demo:data:hazards');
$dead = new DemoData(new Client(['handler' => HandlerStack::create(new MockHandler(array_fill(0, 10, new Response(503))))]), \Drupal::cache(), \Drupal::lock(), \Drupal::time());
$h = $dead->get('hazards', 'https://gs-app.test/');
$ok('data: when the app does not answer, the recorded snapshot is served and labelled', $h['recorded'] === TRUE && $h['live'] === FALSE && count($h['items']) > 0);
$ok('data: unknown source is refused', $data->get('evil', 'https://gs-app.test/') === [] && !DemoData::valid('../etc'));
$nuc = DemoData::nuclear();
$ok('nuclear demo uses the documented replay zones with cited sources', count($nuc['items']) >= 8 && count($nuc['sources']) >= 2 && $nuc['history'] === TRUE);
$ok('regions: Ohio is North America, Paris Europe, Tokyo Asia, Sydney Oceania, Lagos Africa', DemoData::region(39, -84) === 0 && DemoData::region(48.8, 2.3) === 2 && DemoData::region(35.7, 139.7) === 5 && DemoData::region(-33.9, 151.2) === 6 && DemoData::region(6.5, 3.4) === 3);

// Pages (anonymous).
\Drupal::cache()->set('gs_demo:data:outages', NULL, 0);
$switcher->switchTo(new AnonymousUserSession());
[$c, $html] = $get('/demo/outages');
$ok('/demo/outages is public', $c === 200, (string) $c);
$ok('outages demo: instant poster markers and a labelled data badge in the HTML', str_contains($html, 'gs-demo__mk s2') && (str_contains($html, 'Recorded snapshot') || str_contains($html, 'Cached poller data')));
$ok('outages demo: steps, progress, counts, summary and sources', str_contains($html, 'data-gs-demo-steps') && str_contains($html, 'data-gs-demo-progress') && str_contains($html, 'data-gs-demo-count="2"') && str_contains($html, 'data-gs-demo-summary') && str_contains($html, 'IODA'));
$ok('outages demo says it never starts a scan', str_contains($html, 'never starts a scan'));
$ok('demo pages never name OSINT', stripos($html, 'osint') === FALSE);
[$c, $html] = $get('/l/outages');
$ok('/l/outages links to its scan demo', $c === 200 && str_contains($html, 'href="/demo/outages"') && str_contains($html, 'Watch the scan demo'));
foreach (['hazards', 'skies', 'infrastructure', 'nuclear', 'space', 'live-map'] as $s) {
  [$c] = $get("/demo/$s");
  $ok("/demo/$s is public", $c === 200, (string) $c);
}
foreach ($personas as $p) {
  $slug = 'for-' . $p->get('field_machine_name')->value;
  [$c1, $h1] = $get("/l/$slug");
  [$c2, $h2] = $get("/demo/$slug");
  $ok("/l/$slug and /demo/$slug are public, linked, with a baked poster", $c1 === 200 && $c2 === 200 && str_contains($h1, "/demo/$slug") && str_contains($h1, 'gs-landing__poster is-on') && stripos($h1 . $h2, 'osint') === FALSE, "$c1 $c2");
}
[$c] = $get('/jsonapi/node/gs_demo');
$ok('demos are not in JSON:API', $c === 404, (string) $c);
[$c, $body, $r] = $get('/demo-data/outages');
$ok('/demo-data/outages answers JSON with a 5-minute public cache header', $c === 200 && str_contains((string) $r->headers->get('Cache-Control'), 'max-age=300') && is_array(json_decode($body, TRUE)));
[$c] = $get('/demo-data/nope');
$ok('/demo-data/<unknown> is 404', $c === 404);
$switcher->switchBack();

// Crime layers stay out of persona hero views.
$crime = ['gunsusa', 'gunsworld', 'ccw', 'militianational', 'militiastate', 'militialocal', 'militiainactive', 'crime'];
$bad = [];
foreach ($nodes->loadByProperties(['type' => 'gs_landing_page']) as $l) {
  foreach (\Drupal\gs_marketing\Landing::parseBeats((string) $l->get('field_hero_beats')->value) as $b) {
    if (array_intersect($b['layers'], $crime)) {
      $bad[] = $l->get('field_machine_name')->value;
    }
  }
}
$ok('crime layers stay out of persona hero views', $bad === [], implode(', ', $bad));

// Clean up the test persona.
$nodes->delete(array_filter([$nl, $nd, $new]));
echo "$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails demo test(s) failed");
}
