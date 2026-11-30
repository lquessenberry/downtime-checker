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
$ok('civilian aircraft at 180 s is accepted (3 min, Lee 30 Nov 2026)', $job('poll-aircraft', 180, 480) === 0);
$ok('civilian aircraft at 179 s is refused', $job('poll-aircraft', 179) > 0);
$ok('aircraft 180 s still blows a 400/day budget', $job('poll-aircraft', 180, 400) > 0);
$ok('180 s stays refused for other pollers', $job('poll-ioda', 180) > 0);
$air = $nodes->loadByProperties(['type' => 'gs_job', 'field_machine_name' => 'poll-aircraft']);
$air = reset($air);
$ok('seeded aircraft job is 180 s, budget 480, valid', $air && (int) $air->get('field_cadence_seconds')->value === 180 && (int) $air->get('field_request_budget')->value === 480 && count($air->validate()) === 0);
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
$ok('Sentinel-2 (EOX) basemap is retired (disabled everywhere)', $eox && ($eox->get('field_status')->value ?: 'active') !== 'active');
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

// 6. Export: runtime.json and i18n ui strings reach /api/v1 (public fields only).
$exporter = \Drupal::service('gs_core.app_exporter');
$files = $exporter->build()['files'];
$rt = $files['runtime'] ?? NULL;
$ok('export has runtime.json', is_array($rt) && ($rt['$schema'] ?? '') === 'schema/runtime.schema.json');
$jobs = array_column($rt['jobs'] ?? [], NULL, 'key');
$ok('runtime lists every published job', count($jobs) === $n('gs_job'), count($jobs) . ' vs ' . $n('gs_job'));
$ok('poll-mil keeps its 900 s floor in the export', ($jobs['poll-mil']['min_cadence_seconds'] ?? 0) >= 900 && ($jobs['poll-mil']['cadence_seconds'] ?? 0) >= 900);
$kinds = array_unique(array_column($rt['endpoints'] ?? [], 'kind'));
$ok('no write or control endpoint is exported', !array_intersect($kinds, ['write', 'control']), implode(',', $kinds));
$ok('basemaps exported (active only)', count($rt['basemaps'] ?? []) >= 3, (string) count($rt['basemaps'] ?? []));
$ok('EOX Sentinel-2 is not in the exported basemap list', !in_array('sentinel', array_column($rt['basemaps'] ?? [], 'key'), TRUE));
$flags = (array) ($rt['flags'] ?? []);
$ok('CMS-only flags stay out of the export', !array_filter($flags, static fn ($f) => ($f['scope'] ?? '') === 'cms'));
$ui = (array) ($files['i18n.en']['strings']['ui'] ?? []);
$ok('i18n.en carries the UI strings', count($ui) === $n('gs_ui_string'), count($ui) . ' vs ' . $n('gs_ui_string'));
$blob = json_encode($rt);
foreach (['request_budget', 'storage_path', 'notes', '"nid"'] as $needle) {
  $ok("runtime.json has no $needle", !str_contains($blob, $needle));
}
// An editor change reaches the export and marks it dirty.
$state = \Drupal::state();
$state->delete('gs_core.export_dirty_at');
$jid = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_job')->condition('field_machine_name', 'poll-aircraft')->execute();
$job = $nodes->load(reset($jid));
$was = (int) $job->get('field_cadence_seconds')->value;
$job->set('field_cadence_seconds', 1200)->save();
$after = array_column($exporter->build()['files']['runtime']['jobs'], 'cadence_seconds', 'key');
$ok('editing a job cadence changes runtime.json', ($after['poll-aircraft'] ?? 0) === 1200);
$ok('editing a job marks the export dirty', $state->get('gs_core.export_dirty_at') !== NULL);
$job->set('field_cadence_seconds', $was)->save();

// 7. Hidden streams and AM/FM places: status off -> listed in runtime.hidden.
$ok('nothing hidden in a fresh seed', ($rt['hidden'] ?? NULL) === ['streams' => [], 'amfm' => [], 'grid' => [], 'layers' => [], 'cams' => []], json_encode($rt['hidden'] ?? NULL));
$sid = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_stream')->condition('field_stream_kind', 'scanner_system')->range(0, 1)->execute();
$pid = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_playlist')->range(0, 1)->execute();
$wid = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_stream')->condition('field_stream_kind', 'websdr')->range(0, 1)->execute();
$stream = $nodes->load(reset($sid));
$place = $nodes->load(reset($pid));
$web = $wid ? $nodes->load(reset($wid)) : NULL;
$state->delete('gs_core.export_dirty_at');
$stream->set('field_status', 'retired')->save();
$place->set('field_status', 'paused')->save();
if ($web) {
  $web->set('field_status', 'broken')->save();
}
$h = $exporter->build()['files']['runtime']['hidden'];
$sk = substr((string) $stream->get('field_machine_name')->value, strlen('openmhz-'));
$pk = substr((string) $place->get('field_machine_name')->value, strlen('amfm-'));
$ok('a retired scanner system is hidden', $h['streams'] === [$sk], json_encode($h['streams']));
$ok('a paused AM/FM place is hidden', $h['amfm'] === [$pk], json_encode($h['amfm']));
$ok('websdr rows never land in the scanner list', !$web || !in_array(substr((string) $web->get('field_machine_name')->value, 7), $h['streams'], TRUE));
$ok('hiding a stream marks the export dirty', $state->get('gs_core.export_dirty_at') !== NULL);
$stream->set('field_status', 'active')->save();
$place->set('field_status', 'active')->save();
if ($web) {
  $web->set('field_status', 'active')->save();
}
$ok('switching back on un-hides', $exporter->build()['files']['runtime']['hidden'] === ['streams' => [], 'amfm' => [], 'grid' => [], 'layers' => [], 'cams' => []]);

// 8. Grid targets on/off, and editor renames (streams, grid) in runtime.labels.
$enc = static fn ($v) => json_encode($v);
$ok('no renames in a fresh seed', $enc($rt['labels'] ?? NULL) === '{"streams":{},"grid":{},"amfm":{}}', $enc($rt['labels'] ?? NULL));
$gq = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_grid_target')->sort('nid')->range(0, 400)->execute();
$byDomain = [];
foreach ($nodes->loadMultiple($gq) as $g) {
  $byDomain[strtolower((string) $g->get('field_domain')->value)][] = $g;
}
$single = NULL;
$dup = NULL;
foreach ($byDomain as $d => $rows) {
  if (count($rows) === 1 && !$single) {
    $single = [$d, $rows[0]];
  }
  if (count($rows) > 1 && !$dup) {
    $dup = [$d, $rows];
  }
}
$state->delete('gs_core.export_dirty_at');
$single[1]->set('field_status', 'paused')->save();
$ok('editing a grid target marks the export dirty', $state->get('gs_core.export_dirty_at') !== NULL);
$h = $exporter->build()['files']['runtime']['hidden'];
$ok('a paused grid target domain is hidden', $h['grid'] === [$single[0]], $enc($h['grid']));
if ($dup) {
  $dup[1][0]->set('field_status', 'retired')->save();
  $h = $exporter->build()['files']['runtime']['hidden'];
  $ok('a domain still on in another list stays visible', !in_array($dup[0], $h['grid'], TRUE), $enc($h['grid']));
  $dup[1][0]->set('field_status', 'active')->save();
}
else {
  $ok('a domain still on in another list stays visible (no duplicate in first 400)', TRUE);
}
$single[1]->set('field_status', 'active')->save();
$ok('grid back on un-hides', $exporter->build()['files']['runtime']['hidden']['grid'] === []);
$gWas = $single[1]->label();
$single[1]->setTitle('Renamed <b>target</b>   by editor')->save();
$sWas = $stream->label();
$stream->setTitle('Renamed scanner')->save();
$l = json_decode(json_encode($exporter->build()['files']['runtime']['labels']), TRUE);
$ok('a renamed grid target is exported, tags and extra spaces stripped', ($l['grid'][$single[0]] ?? NULL) === 'Renamed target by editor', $enc($l));
$ok('a renamed scanner system is exported by OpenMHz id', ($l['streams'][$sk] ?? NULL) === 'Renamed scanner', $enc($l));
$ok('only renamed rows are exported', count($l['grid']) === 1 && count($l['streams']) === 1);
$single[1]->setTitle($gWas)->save();
$stream->setTitle($sWas)->save();
$ok('restoring the seeded title drops the rename', $enc($exporter->build()['files']['runtime']['labels']) === '{"streams":{},"grid":{},"amfm":{}}');

// 8c. AM/FM places: renames (", Country" dropped) and station lists, seed-diff only.
$st = static fn () => json_decode(json_encode($exporter->build()['files']['runtime']), TRUE);
$ok('fresh seed: no AM/FM renames or station edits', $enc($exporter->build()['files']['runtime']['stations'] ?? NULL) === '{"amfm":{}}');
$pq = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_playlist')->condition('field_machine_name', 'amfm-tirana-albania')->execute();
$pl = $pq ? $nodes->load(reset($pq)) : NULL;
if ($pl) {
  $pWas = $pl->label();
  $sWasP = array_column($pl->get('field_stations')->getValue(), 'value');
  $pl->setTitle('Tirana <b>Centre</b>, Albania')->save();
  $r = $st();
  $ok('a renamed AM/FM place is exported without the country suffix or tags', ($r['labels']['amfm']['tirana-albania'] ?? NULL) === 'Tirana Centre', $enc($r['labels']['amfm']));
  $ok('a rename alone leaves the station list alone', $r['stations']['amfm'] === []);
  $pl->set('field_stations', array_merge($sWasP, ['New <i>Radio</i> 101.1 | FM', ' | fm', 'Talk 7 | ?', 'A | B | am']))->save();
  $r = $st();
  $list = $r['stations']['amfm']['tirana-albania'] ?? [];
  $ok('an edited station list is exported in full', count($list) === count($sWasP) + 3, (string) count($list));
  $ok('station rows parsed: band fm/am/blank, tags stripped, pipes in names kept', array_slice($list, -3) === [['name' => 'New Radio 101.1', 'band' => 'fm'], ['name' => 'Talk 7', 'band' => ''], ['name' => 'A | B', 'band' => 'am']], $enc(array_slice($list, -3)));
  $pl->setTitle($pWas)->set('field_stations', $sWasP)->save();
  $r = $st();
  $ok('restoring title and stations drops both overrides', $r['labels']['amfm'] === [] && $r['stations']['amfm'] === []);
}
else {
  $ok('Tirana playlist seeded', FALSE);
}

// 8b. Layers switched off: hidden.layers lists "group:legacy_key" so the app drops hand-written toggles too.
$lq = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_layer')->condition('field_machine_name', 'hospitals')->execute();
$lay = $lq ? $nodes->load(reset($lq)) : NULL;
$ok('fresh seed hides no layers', ($exporter->build()['files']['runtime']['hidden']['layers'] ?? NULL) === []);
if ($lay) {
  $gk = (string) $lay->get('field_layer_group')->entity->get('field_machine_name')->value;
  $lk = (string) $lay->get('field_legacy_key')->value ?: (string) $lay->get('field_machine_name')->value;
  $lay->set('field_status', 'paused')->save();
  $b = $exporter->build()['files'];
  $ok('a paused layer is listed in hidden.layers as group:legacy_key', $b['runtime']['hidden']['layers'] === [$gk . ':' . $lk], $enc($b['runtime']['hidden']['layers']));
  $ok('a paused layer is left out of the layer registry', !in_array('hospitals', array_column($b['layers']['items'], 'key'), TRUE));
  $lay->set('field_status', 'candidate')->save();
  $ok('a candidate layer is not hidden (not switched off by an editor)', $exporter->build()['files']['runtime']['hidden']['layers'] === []);
  $lay->set('field_status', 'active')->save();
  $ok('layer back on un-hides', $exporter->build()['files']['runtime']['hidden']['layers'] === []);
}
else {
  $ok('hospitals layer seeded', FALSE);
}

// 8c. Live-cam networks switched off: hidden.cams lists the network key from "livecams-<key>".
$cq = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_data_source')->condition('field_machine_name', 'livecams-iowadot')->execute();
$cam = $cq ? $nodes->load(reset($cq)) : NULL;
$ok('fresh seed hides no camera networks', ($exporter->build()['files']['runtime']['hidden']['cams'] ?? NULL) === []);
if ($cam) {
  $was = (string) $cam->get('field_status')->value;
  $cam->set('field_status', 'broken')->save();
  $ok('a broken camera network is listed in hidden.cams', $exporter->build()['files']['runtime']['hidden']['cams'] === ['iowadot'], $enc($exporter->build()['files']['runtime']['hidden']['cams']));
  $cam->set('field_status', $was)->save();
  $ok('camera network back on un-hides', $exporter->build()['files']['runtime']['hidden']['cams'] === []);
}
else {
  $ok('livecams-iowadot data source seeded', FALSE);
}

// 9. Layer titles are plain text: update 11008 decodes left-over HTML entities.
$hq = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_layer')->condition('field_machine_name', 'hospitals')->execute();
$hosp = $hq ? $nodes->load(reset($hq)) : NULL;
$ok('seeded hospitals layer title is plain text', $hosp && $hosp->label() === 'USA HOSPITALS & TRAUMA CENTERS', $hosp ? $hosp->label() : 'missing');
if ($hosp) {
  $hosp->setTitle('USA HOSPITALS &amp; TRAUMA CENTERS')->save();
  \Drupal::moduleHandler()->loadInclude('gs_core', 'install');
  $msg = gs_core_update_11008();
  $hosp = $nodes->load($hosp->id());
  $ok('update 11008 decodes &amp; in a layer title', $hosp->label() === 'USA HOSPITALS & TRAUMA CENTERS', $hosp->label() . ' / ' . $msg);
  $ok('update 11008 leaves plain titles alone (second run fixes 0)', str_contains(gs_core_update_11008(), ': 0 '));
}

echo "\n$count tests, $fails failed\n";
if ($fails) {
  throw new \RuntimeException("$fails wiring test(s) failed");
}
