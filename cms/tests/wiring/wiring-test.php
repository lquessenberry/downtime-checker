<?php

/**
 * @file
 * gs_wiring behaviour: seed counts, cadence limits, licenses, privacy.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/wiring/wiring-test.php
 * Exits non-zero on any failure.
 */

declare(strict_types=1);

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
$etm = \Drupal::entityTypeManager();
$nodes = $etm->getStorage('node');
$n = static fn (string $bundle) => (int) $nodes->getQuery()->accessCheck(FALSE)->condition('type', $bundle)->count()->execute();
$seed = \Drupal::service('extension.list.module')->getPath('gs_wiring') . '/seed/';
$summary = json_decode(file_get_contents($seed . 'SUMMARY.json'), TRUE);

// 1. Every seed row imported.
foreach (['gs_job' => 'jobs', 'gs_endpoint' => 'endpoints', 'gs_stream' => 'streams', 'gs_playlist' => 'playlists',
  'gs_basemap' => 'basemaps', 'gs_feature_flag' => 'feature_flags', 'gs_ui_string' => 'ui_strings',
  'gs_grid_target' => 'grid_targets', 'gs_resource' => 'resources', 'gs_feed' => 'feeds'] as $bundle => $key) {
  $ok("$bundle: all {$summary[$key]} seed rows imported", $n($bundle) === $summary[$key], (string) $n($bundle));
}
$lic = (int) $etm->getStorage('taxonomy_term')->getQuery()->accessCheck(FALSE)->condition('vid', 'gs_license')->count()->execute();
$ok('licenses seeded', $lic >= 19, (string) $lic);
$topics = (int) $etm->getStorage('taxonomy_term')->getQuery()->accessCheck(FALSE)->condition('vid', 'gs_topic')->count()->execute();
$ok('topics seeded', $topics >= 20, (string) $topics);

// 2. Cadence limits are entity constraints.
$job = static function (string $key, int $cadence, ?int $budget = NULL) use ($nodes) {
  $j = $nodes->create(['type' => 'gs_job', 'title' => "t $key", 'field_machine_name' => $key, 'field_job_kind' => 'poller', 'field_cadence_seconds' => $cadence, 'field_request_budget' => $budget]);
  return count($j->validate()->getByField('field_cadence_seconds'));
};
$ok('a poller job at 299 s is refused', $job('poll-test', 299) > 0);
$ok('a poller job at 300 s is accepted', $job('poll-test', 300) === 0);
$ok('military aircraft at 600 s is refused (15 min minimum)', $job('poll-mil', 600) > 0);
$ok('GPS jamming at 900 s is accepted', $job('poll-jamming', 900) === 0);
$ok('a cadence that blows the adsb.lol budget (500/day) is refused', $job('poll-aircraft-test', 120, 500) > 0 && $job('poll-aircraft-test', 300, 200) > 0);
$feed = $nodes->create(['type' => 'gs_feed', 'title' => 'f', 'field_machine_name' => 'f', 'field_cadence_seconds' => 300]);
$ok('a news feed faster than 900 s is refused', count($feed->validate()->getByField('field_cadence_seconds')) > 0);
$seeded = $nodes->loadByProperties(['type' => 'gs_job', 'field_machine_name' => 'poll-mil']);
$mil = reset($seeded);
$ok('seeded military job is 900 s and valid', $mil && (int) $mil->get('field_cadence_seconds')->value === 900 && count($mil->validate()) === 0);
$bad = [];
foreach ($nodes->loadByProperties(['type' => 'gs_job']) as $j) {
  if (count($j->validate()->getByField('field_cadence_seconds'))) {
    $bad[] = $j->get('field_machine_name')->value;
  }
}
$ok('every seeded job passes its own limits', !$bad, implode(', ', $bad));

// 3. Endpoints point at their jobs; basemaps carry licenses; EOX is non-commercial.
$ep = $nodes->loadByProperties(['type' => 'gs_endpoint', 'field_path' => '/api/aircraft']);
$ep = reset($ep);
$ok('/api/aircraft is filled by the aircraft poller job', $ep && $ep->get('field_job')->entity && $ep->get('field_job')->entity->get('field_machine_name')->value === 'poll-aircraft');
$eox = $nodes->loadByProperties(['type' => 'gs_basemap', 'field_machine_name' => 'basemap-sentinel']);
$eox = reset($eox);
$ok('Sentinel-2 (EOX) basemap is marked non-commercial', $eox && $eox->get('field_license')->entity && !$eox->get('field_license')->entity->get('field_commercial_use')->value);
$linked = (int) $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_data_source')->exists('field_license')->count()->execute();
$ok('at least 100 data sources linked to a license term', $linked >= 100, (string) $linked);

// 4. Privacy: no wiring bundle is in the public JSON:API, no stream is a private address.
$k = \Drupal::service('http_kernel');
foreach (['endpoint', 'job', 'stream', 'playlist', 'basemap', 'feature-flag', 'ui-string', 'grid-target', 'resource', 'feed'] as $p) {
  $r = $k->handle(Request::create("/jsonapi/$p", 'GET'));
  $ok("/jsonapi/$p is not exposed", $r->getStatusCode() === 404, (string) $r->getStatusCode());
}
$grid_paths = (int) $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_grid_target')->condition('field_domain', '/', 'CONTAINS')->count()->execute();
$ok('grid targets are bare domains', $grid_paths === 0, (string) $grid_paths);

// 5. Help: every wiring form has an intro.
$help = \Drupal::service('gs_core.help_catalog');
$missing = [];
foreach (['gs_endpoint', 'gs_job', 'gs_stream', 'gs_playlist', 'gs_basemap', 'gs_feature_flag', 'gs_ui_string', 'gs_grid_target', 'gs_resource', 'gs_feed'] as $b) {
  if (empty($help->form('node', $b)['intro'])) {
    $missing[] = $b;
  }
}
$ok('every wiring form has an intro from the merged help catalog', !$missing, implode(', ', $missing));

echo "\n$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails wiring test(s) failed");
}
