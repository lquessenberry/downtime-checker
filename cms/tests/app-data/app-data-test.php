<?php

/**
 * @file
 * gs_app_data behaviour: Nuke Simulator catalog, rings, presets, settings, export, privacy.
 *
 * Run from cms/ on a test install: vendor/bin/drush php:script tests/app-data/app-data-test.php
 * Exits non-zero on any failure.
 */

declare(strict_types=1);

use Drupal\gs_app_data\Export\AppDataExport;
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
$one = static function (string $bundle, string $key) use ($nodes) {
  $hit = $nodes->loadByProperties(['type' => $bundle, 'field_machine_name' => $key]);
  return reset($hit) ?: NULL;
};
\Drupal::moduleHandler()->loadInclude('gs_app_data', 'install');
$exporter = \Drupal::service('gs_core.app_exporter');
$nuke = static fn (): array => json_decode(json_encode($exporter->build()['files']['nuke']), TRUE);

// 1. Seeds.
$zones = (int) $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_blast_zone')->count()->execute();
$presets = (int) $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_nuke_preset')->count()->execute();
$ok('seven damage rings seeded', $zones === 7, (string) $zones);
$ok('six hypothetical presets seeded', $presets === 6, (string) $presets);
$lb = $one('gs_simulator', 'nuke-little-boy');
$ok('Little Boy: 15 kt airburst at 580 m, 1945, United States', $lb && (float) $lb->get('field_yield_kt')->value === 15.0
  && $lb->get('field_burst_type')->value === 'air' && (int) $lb->get('field_burst_altitude_m')->value === 580
  && (int) $lb->get('field_weapon_year')->value === 1945 && $lb->get('field_weapon_country')->value === 'United States');
$tsar = $one('gs_simulator', 'nuke-tsar-tested');
$ok('Tsar Bomba (tested) is 50,000 kt airburst at 4000 m', $tsar && (float) $tsar->get('field_yield_kt')->value === 50000.0 && (int) $tsar->get('field_burst_altitude_m')->value === 4000);
$bravo = $one('gs_simulator', 'nuke-castle-bravo');
$ok('Castle Bravo is a ground burst', $bravo && $bravo->get('field_burst_type')->value === 'surface');
$dc = $one('gs_simulator', 'nuke-davy-crockett');
$ok('Davy Crockett keeps a fractional yield (0.02 kt)', $dc && abs((float) $dc->get('field_yield_kt')->value - 0.02) < 1e-9);
$layer = $one('gs_layer', 'effects');
$ok('the layer is named exactly "Nuke Simulator"', $layer && $layer->label() === 'Nuke Simulator', $layer ? $layer->label() : 'missing');

// 2. Re-running the sync keeps edits (empty fields only).
$lb->set('field_burst_altitude_m', 600)->save();
\Drupal::moduleHandler()->loadInclude('gs_app_data', 'install');
$again = gs_app_data_sync();
$lb = $one('gs_simulator', 'nuke-little-boy');
$ok('sync is idempotent (nothing to do the second time)', $again === [], implode('; ', $again));
$ok('sync keeps an editor\'s burst height', (int) $lb->get('field_burst_altitude_m')->value === 600);
$lb->set('field_burst_altitude_m', 580)->save();

// 3. Validation.
$z = $nodes->create(['type' => 'gs_blast_zone', 'title' => 't', 'field_machine_name' => 'zone-5psi', 'field_effect' => 'overpressure', 'field_fatality_percent' => 150]);
$v = $z->validate();
$ok('a ring above 100% killed is refused', count($v->getByField('field_fatality_percent')) > 0);
$ok('ring keys are unique', count($v->getByField('field_machine_name')) > 0);
$p = $nodes->create(['type' => 'gs_nuke_preset', 'title' => 'p', 'field_machine_name' => 'preset-neg', 'field_yield_kt' => -5]);
$ok('a negative yield is refused', count($p->validate()->getByField('field_yield_kt')) > 0);

// 4. Export.
$n = $nuke();
$ok('nuke.json lists 33 historic weapons', count($n['weapons']) === 33, (string) count($n['weapons']));
$keys = array_column($n['weapons'], 'key');
$ok('weapons include Tsar Bomba and Little Boy', in_array('nuke-tsar-tested', $keys, TRUE) && in_array('nuke-little-boy', $keys, TRUE));
$byKey = array_column($n['weapons'], NULL, 'key');
$ok('yield labels read naturally (20 t, 15 kt, 50 Mt)', $byKey['nuke-davy-crockett']['yield_label'] === '20 t' && $byKey['nuke-little-boy']['yield_label'] === '15 kt' && $byKey['nuke-tsar-tested']['yield_label'] === '50 Mt');
$ok('every weapon has a burst type', !array_filter($n['weapons'], static fn ($w) => !in_array($w['burst'], ['air', 'surface'], TRUE)));
$ok('presets run 1 kt to 100 Mt in order', array_column($n['presets'], 'yield_kt') === [1, 10, 100, 1000, 10000, 100000], json_encode(array_column($n['presets'], 'yield_kt')));
$ok('rings are ordered inner to outer', array_column($n['zones'], 'key')[0] === 'zone-fireball');
$ok('every ring has a colour and a source', !array_filter($n['zones'], static fn ($z) => !$z['color'] || !$z['source_url']));
$five = array_column($n['zones'], NULL, 'key')['zone-5psi'];
$ok('5 psi ring: 50% killed, 40% injured (OTA 1979)', $five['killed_pct'] === 50 && $five['injured_pct'] === 40);
$ok('casualties are percentages by distance', $n['settings']['casualty_display'] === 'percent_by_distance');
$ok('layer label setting is "Nuke Simulator"', $n['settings']['layer_label'] === 'Nuke Simulator');
$ok('three detonations at once, starting at the visitor\'s location', $n['settings']['max_concurrent'] === 3 && $n['settings']['start_at_user_location'] === TRUE);
$ok('Little Boy carries its historic places (Hiroshima)', in_array('Hiroshima hypocenter', array_column($byKey['nuke-little-boy']['places'], 'name'), TRUE));
$ok('Detonate label present', ($n['settings']['labels']['detonate'] ?? '') === 'Detonate');
$json = json_encode($n);
$ok('nuke.json has no notes or OSINT wording', !str_contains($json, 'field_notes') && !preg_match('/osint/i', $json) && !str_contains($json, 'Tested underground'));
$zone = $one('gs_blast_zone', 'zone-1psi');
$zone->set('field_status', 'paused')->save();
$ok('a paused ring leaves the export', !in_array('zone-1psi', array_column($nuke()['zones'], 'key'), TRUE));
$zone->set('field_status', 'active')->save();
$ok('yieldLabel: 1.2 Mt', AppDataExport::yieldLabel(1200) === '1.2 Mt');

// 5. Settings change reaches the export.
$cfg = \Drupal::configFactory()->getEditable('gs_app_data.nuke');
$was = $cfg->get('theme');
$cfg->set('theme', 'plain')->save();
$ok('theme setting reaches nuke.json', $nuke()['settings']['theme'] === 'plain');
$cfg->set('theme', $was)->save();

// 6. Privacy and access.
$k = \Drupal::service('http_kernel');
foreach (['/jsonapi/node/gs_blast_zone', '/jsonapi/node/gs_nuke_preset', '/jsonapi/blast-zone'] as $path) {
  $r = $k->handle(Request::create($path, 'GET'));
  $ok("$path is not exposed", $r->getStatusCode() === 404, (string) $r->getStatusCode());
}
foreach (['/admin/config/content/nuke-simulator', '/admin/config/content/nuke-simulator/classic', '/admin/content/app-data', '/admin/gs/api/nuke-panel?_format=json'] as $path) {
  $r = $k->handle(Request::create($path, 'GET'));
  $ok("$path is closed to visitors", in_array($r->getStatusCode(), [403, 404], TRUE), (string) $r->getStatusCode());
}
$r = $k->handle(Request::create('/admin/gs/api/nuke-panel', 'POST', [], [], [], ['CONTENT_TYPE' => 'application/json'], '{"settings":{"max_concurrent":9}}'));
$ok('anonymous POST to the panel save endpoint is refused', in_array($r->getStatusCode(), [403, 405], TRUE), (string) $r->getStatusCode());
$ok('refused anonymous POST changed nothing', (int) \Drupal::config('gs_app_data.nuke')->get('max_concurrent') !== 9);

// 7. Chemical, biological and disease simulators (rings, stages, timeline, places).
$sims = static fn (): array => json_decode(json_encode($exporter->build()['files']['sims']), TRUE);
$count4 = [];
foreach (['gs_sim_ring', 'gs_sim_stage', 'gs_sim_step', 'gs_sim_place'] as $b) {
  $count4[$b] = (int) $nodes->getQuery()->accessCheck(FALSE)->condition('type', $b)->count()->execute();
}
$ok('rings, stages and steps seeded from the app items', $count4['gs_sim_ring'] === 144 && $count4['gs_sim_stage'] === 240 && $count4['gs_sim_step'] === 240, json_encode($count4));
$ok('historic places seeded for agents and weapons', $count4['gs_sim_place'] >= 250, (string) $count4['gs_sim_place']);
$again = gs_app_data_seed_sims();
$ok('sim seeding is idempotent', $again === [], json_encode($again));
$s = $sims();
$ok('sims.json lists 48 chemical, biological and disease simulators', count($s['simulators']) === 48, (string) count($s['simulators']));
$by = array_column($s['simulators'], NULL, 'key');
$an = $by['anthrax-inhalational'] ?? NULL;
$ok('anthrax: 3 rings, 5 stages, 5 steps, places', $an && count($an['rings']) === 3 && count($an['stages']) === 5 && count($an['steps']) === 5 && count($an['places']) > 0);
$ok('stage and ring keys drop their prefixes', $an && $an['stages'][0]['key'] === 'exposure' && $an['rings'][0]['key'] === 'site', json_encode([$an['stages'][0]['key'] ?? NULL, $an['rings'][0]['key'] ?? NULL]));
$ok('timeline steps are in day order with ring sizes', $an && array_column($an['steps'], 'day') === array_values(array_unique(array_column($an['steps'], 'day'))) && ($an['steps'][1]['ring_sizes']['site'] ?? NULL) == 0.2);
$withCfr = array_filter($s['simulators'], static fn ($x) => $x['treated_cfr_pct'] !== NULL && $x['untreated_cfr_pct'] !== NULL);
$ok('treated and untreated case fatality on simulators that have it', count($withCfr) >= 15, (string) count($withCfr));
$ok('no spread-model internals in sims.json', !preg_match('/"(formula|r0|contact_rate|model)"/i', json_encode($s)));
$ring = $one('gs_sim_ring', 'anthrax-inhalational:ring-site');
$ring->set('field_status', 'paused')->save();
$ok('a paused ring leaves sims.json', !in_array('site', array_column($sims()['simulators'][array_search('anthrax-inhalational', array_column($sims()['simulators'], 'key'))]['rings'], 'key'), TRUE));
$ring->set('field_status', 'active')->save();
$lbPlaces = array_column($nuke()['weapons'], 'places', 'key')['nuke-little-boy'] ?? [];
$ok('Little Boy places come from managed places, with a kind', $lbPlaces && isset($lbPlaces[0]['kind']));
$pl = $one('gs_sim_place', 'nuke-little-boy:place-0');
$was = $pl->get('field_summary')->value;
$pl->set('field_summary', 'Edited in the CMS.')->save();
$ok('editing a place reaches nuke.json', (array_column($nuke()['weapons'], 'places', 'key')['nuke-little-boy'][0]['summary'] ?? '') === 'Edited in the CMS.');
$pl->set('field_summary', $was)->save();
foreach (['/jsonapi/node/gs_sim_ring', '/jsonapi/node/gs_sim_place'] as $path) {
  $r = $k->handle(Request::create($path, 'GET'));
  $ok("$path is not exposed", $r->getStatusCode() === 404, (string) $r->getStatusCode());
}

// 8. Layer panel: live/static, cadence, counts; groups; bulk edit.
$ls = static fn (): array => json_decode(json_encode($exporter->build()['files']['layer-status']), TRUE);
$st = $ls();
$total = (int) $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_layer')->condition('status', 1)->count()->execute();
$ok('every published layer is in layer-status.json', count($st['layers']) === $total, count($st['layers']) . " / $total");
$ok('every layer has a group', !array_filter($st['layers'], static fn ($l) => $l['group'] === ''));
$ok('aircraft: live, published every 180 s', ($st['layers']['aircraft']['mode'] ?? '') === 'live' && ($st['layers']['aircraft']['updates_every_s'] ?? 0) === 180);
$ok('community feeds show an online/offline tally', ($st['layers']['community-adsb']['count']['tally'] ?? FALSE) === TRUE);
$static = array_filter($st['layers'], static fn ($l) => $l['mode'] === 'static');
$ok('static layers carry no cadence', !array_filter($static, static fn ($l) => $l['updates_every_s'] !== NULL));
$ok('schedule: aircraft 3 min, down detector 10 min, downage test and military 15 min',
  array_column($st['schedule'], 'every_s', 'key') === ['aircraft' => 180, 'aircraft-military' => 900, 'down-detector' => 600, 'downage-test' => 900]);
$again = gs_app_data_seed_layer_status();
$ok('layer panel seeding is idempotent', $again === [], json_encode($again));
$groupsOut = json_decode(json_encode($exporter->build()['files']['groups']), TRUE);
$gl = array_column($groupsOut['items'] ?? $groupsOut, 'label', 'key');
$ok('first group is SIMULATORS & GAMES', reset($gl) === 'SIMULATORS & GAMES', (string) reset($gl));
// The Population group started as a hidden placeholder. It is now published
// in the seed because the US and global population layers are live.
$populationGroups = \Drupal::entityTypeManager()->getStorage('taxonomy_term')
  ->loadByProperties(['vid' => 'gs_layer_group', 'field_machine_name' => 'population']);
ksort($populationGroups);
$populationPublished = [];
foreach ($populationGroups as $tid => $term) {
  $populationPublished[$tid] = $term->isPublished();
}
$populationHidden = FALSE;
$populationReseeded = FALSE;
$populationReseedResult = NULL;
$populationRepublished = FALSE;
try {
  if ($populationGroups) {
    foreach ($populationGroups as $term) {
      $term->setUnpublished()->save();
    }
    $hidden = json_decode(json_encode($exporter->build()['files']), TRUE);
    $hiddenGroupsOut = $hidden['groups'];
    $hiddenGroups = array_column($hiddenGroupsOut['items'] ?? $hiddenGroupsOut, 'label', 'key');
    $populationHidden = !isset($hiddenGroups['population']) && isset($hidden['layer-status']['groups'])
      && !isset($hidden['layer-status']['groups']['population']);

    // Reseeding must respect an editor who unpublished the group.
    $populationReseedResult = gs_app_data_seed_layer_status();
    $termStorage = \Drupal::entityTypeManager()->getStorage('taxonomy_term');
    $termStorage->resetCache(array_keys($populationGroups));
    $populationReseeded = $populationReseedResult === [] && count($termStorage->loadByProperties([
      'vid' => 'gs_layer_group', 'field_machine_name' => 'population',
    ])) === count($populationGroups);
    foreach ($termStorage->loadMultiple(array_keys($populationGroups)) as $term) {
      $populationReseeded = $populationReseeded && !$term->isPublished();
    }

    foreach ($termStorage->loadMultiple(array_keys($populationGroups)) as $term) {
      $term->setPublished()->save();
    }
    $published = json_decode(json_encode($exporter->build()['files']), TRUE);
    $publishedGroupsOut = $published['groups'];
    $publishedGroups = array_column($publishedGroupsOut['items'] ?? $publishedGroupsOut, 'label', 'key');
    $populationRepublished = ($publishedGroups['population'] ?? '') === 'POPULATION'
      && isset($published['layer-status']['groups']['population']);
  }
}
finally {
  foreach ($populationPublished as $tid => $wasPublished) {
    $termStorage = \Drupal::entityTypeManager()->getStorage('taxonomy_term');
    $term = $termStorage->load($tid);
    if ($term && $term->isPublished() !== $wasPublished) {
      $term->setPublished($wasPublished)->save();
    }
  }
}
$ok('the Population group stays hidden while unpublished', $populationHidden);
$ok('at least 9 visible groups', count($gl) >= 9, (string) count($gl));
$populationLayers = [$one('gs_layer', 'uspop'), $one('gs_layer', 'worldpop')];
$populationLayersVisible = TRUE;
foreach ($populationLayers as $index => $populationLayer) {
  $key = ['uspop', 'worldpop'][$index];
  $populationLayersVisible = $populationLayersVisible && $populationLayer && $populationLayer->isPublished()
    && ($st['layers'][$key]['group'] ?? '') === 'population'
    && in_array((int) $populationLayer->get('field_layer_group')->target_id, array_map('intval', array_keys($populationGroups)), TRUE);
}
$ok('published Population group contains the live US and global population layers',
  ($gl['population'] ?? '') === 'POPULATION' && isset($st['groups']['population']) && $populationLayersVisible);
$ok('reseeding keeps an editor-unpublished Population group hidden', $populationReseeded, json_encode($populationReseedResult));
$ok('publishing the Population group adds it to both exports', $populationRepublished);
$air = $one('gs_layer', 'aircraft');
$air->set('field_count_source', 'fixed')->set('field_static_count', 4242)->save();
$a = $ls()['layers']['aircraft']['count'];
$ok('a fixed count reaches the export', $a['source'] === 'fixed' && $a['fixed'] === 4242);
$air->set('field_count_source', 'features')->set('field_static_count', NULL)->save();
$ok('the bulk edit action is installed', (bool) \Drupal::entityTypeManager()->getStorage('action')->load('gs_app_data_bulk_edit_layers'));
foreach (['/admin/config/content/layer-panel', '/admin/content/layers/bulk-edit'] as $path) {
  $r = $k->handle(Request::create($path, 'GET'));
  $ok("$path is closed to visitors", in_array($r->getStatusCode(), [403, 404], TRUE), (string) $r->getStatusCode());
}

// 9. Ticker.
$tk = static fn (): array => json_decode(json_encode($exporter->build()['files']['ticker']), TRUE);
$t = $tk();
$ok('ticker.json has settings and the seeded messages', ($t['settings']['enabled'] ?? FALSE) === TRUE && count($t['items']) >= 2, json_encode(array_column($t['items'], 'key')));
$msg = $one('gs_ticker_item', 'ticker-air-cadence');
$msg->set('field_show_until', '2026-12-08T23:59:00')->set('field_ticker_link', ['uri' => 'javascript:alert(1)'])->save();
$row = array_column($tk()['items'], NULL, 'key')['ticker-air-cadence'] ?? [];
$ok('end date exported as UTC ISO', ($row['until'] ?? '') === '2026-12-08T23:59:00Z', json_encode($row));
$ok('only http(s) links are exported', array_key_exists('link', $row) && $row['link'] === NULL);
$msg->set('field_status', 'paused')->save();
$ok('a paused message leaves the ticker', !in_array('ticker-air-cadence', array_column($tk()['items'], 'key'), TRUE));
$msg->set('field_status', 'active')->set('field_show_until', NULL)->set('field_ticker_link', NULL)->save();
$cfg = \Drupal::configFactory()->getEditable('gs_app_data.ticker');
$cfg->set('enabled', FALSE)->save();
$ok('turning the ticker off reaches ticker.json', $tk()['settings']['enabled'] === FALSE);
$cfg->set('enabled', TRUE)->save();
$r = $k->handle(Request::create('/admin/config/content/ticker', 'GET'));
$ok('/admin/config/content/ticker is closed to visitors', in_array($r->getStatusCode(), [403, 404], TRUE), (string) $r->getStatusCode());

// 8. Nuke Simulator control panel (WOR-34): JSON read + save (controller level;
// the route's CSRF header requirement is covered by the Playwright spec).
$switcher = \Drupal::service('account_switcher');
$switcher->switchTo(\Drupal\user\Entity\User::load(1));
$ctl = \Drupal::classResolver()->getInstanceFromDefinition(\Drupal\gs_app_data\Controller\NukePanelController::class);
$d = json_decode((string) $ctl->data()->getContent(), TRUE);
$ok('panel data has settings, 14 labels, weapons and zones', isset($d['settings']['max_concurrent']) && count($d['labels']) === 14 && count($d['weapons']) > 0 && count($d['zones']) > 0, json_encode(['l' => count($d['labels'] ?? []), 'w' => count($d['weapons'] ?? [])]));
$ok('panel data is no-store', str_contains((string) $ctl->data()->headers->get('Cache-Control'), 'no-store'));
$post = static fn (array $b) => $ctl->save(Request::create('/admin/gs/api/nuke-panel', 'POST', [], [], [], ['CONTENT_TYPE' => 'application/json'], json_encode($b)));
$wid = NULL;
foreach ($d['weapons'] as $w) { if ($w['kind'] === 'weapon') { $wid = $w['id']; $wkt = $w['yield_kt']; break; } }
$cfgBefore = \Drupal::config('gs_app_data.nuke')->getRawData();
$r = $post(['settings' => ['max_concurrent' => 11, 'pin_icon_key' => 'Bad Key'], 'labels' => ['detonate' => 'OSINT go'], 'weapons' => [['id' => $wid, 'yield_kt' => -1]]]);
$e = json_decode((string) $r->getContent(), TRUE)['errors'] ?? [];
$ok('bad save is refused with 422 and every problem', $r->getStatusCode() === 422 && count($e) === 4, $r->getStatusCode() . ' ' . json_encode(array_column($e, 'field')));
$ok('a refused save writes nothing', \Drupal::config('gs_app_data.nuke')->get('max_concurrent') === $cfgBefore['max_concurrent']);
$r = $post(['weapons' => [['id' => 999999, 'yield_kt' => 5]]]);
$ok('unknown weapon id is refused', $r->getStatusCode() === 422);
$blast = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_blast_zone')->range(0, 1)->execute();
$r = $post(['weapons' => [['id' => (int) reset($blast), 'yield_kt' => 5]]]);
$ok('a damage zone cannot be edited as a weapon', $r->getStatusCode() === 422);
$r = $post(['settings' => ['shell_cmd' => 'x']]);
$ok('unknown settings are refused', $r->getStatusCode() === 422);
$revBefore = (int) $nodes->load($wid)->getRevisionId();
$r = $post(['settings' => ['max_concurrent' => 4], 'labels' => ['detonate' => 'Launch'], 'weapons' => [['id' => $wid, 'yield_kt' => 17.5, 'burst' => 'surface']], 'note' => 'panel test note']);
$b = json_decode((string) $r->getContent(), TRUE);
$nodes->resetCache([$wid]);
$n = $nodes->load($wid);
$ok('good save returns 200 with fresh data', $r->getStatusCode() === 200 && ($b['settings']['max_concurrent'] ?? 0) === 4, (string) $r->getStatusCode());
$ok('settings and labels saved to config', \Drupal::config('gs_app_data.nuke')->get('max_concurrent') === 4 && \Drupal::config('gs_app_data.nuke')->get('labels')['detonate'] === 'Launch');
$ok('other labels kept', \Drupal::config('gs_app_data.nuke')->get('labels')['clear'] === ($cfgBefore['labels']['clear'] ?? NULL));
$ok('weapon saved as a new revision with the note', (int) $n->getRevisionId() > $revBefore && $n->getRevisionLogMessage() === 'panel test note' && (float) $n->get('field_yield_kt')->value === 17.5 && $n->get('field_burst_type')->value === 'surface');
$ok('save marks the export dirty', \Drupal::service('gs_core.export_scheduler')->dueIn() !== NULL);
$ok('nuke.json carries the saved values', (function () use ($exporter, $n) {
  $nk = json_decode(json_encode($exporter->build()['files']['nuke']), TRUE);
  $w = array_column($nk['weapons'], NULL, 'key')[$n->get('field_machine_name')->value] ?? [];
  return $nk['settings']['max_concurrent'] === 4 && $nk['settings']['labels']['detonate'] === 'Launch' && (float) $w['yield_kt'] === 17.5;
})());
// Put things back.
$post(['settings' => ['max_concurrent' => $cfgBefore['max_concurrent']], 'labels' => ['detonate' => $cfgBefore['labels']['detonate'] ?? 'Detonate'], 'weapons' => [['id' => $wid, 'yield_kt' => $wkt, 'burst' => $d['weapons'][array_search($wid, array_column($d['weapons'], 'id'))]['burst']]], 'note' => 'panel test: restore']);
$switcher->switchBack();

// 10. Historical borders (B10): GPL-3 data source, free tier only, year slider.
$hb = static fn (): array => json_decode(json_encode($exporter->build()['files']['historical-borders']), TRUE);
$h = $hb();
$src = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => 'gs_data_source', 'field_machine_name' => 'historical-borders']);
$src = reset($src);
$ok('historical-borders data source is seeded with GPL 3.0, free tier only', $src && $src->get('field_license')->entity && $src->get('field_license')->entity->get('field_machine_name')->value === 'gpl-3-0' && (bool) $src->get('field_free_tier_only')->value);
$ok('historical-borders.json is free tier only and credits the dataset', $h['enabled'] === TRUE && $h['plans'] === ['free'] && $h['source']['licence'] === 'gpl-3-0' && str_contains($h['source']['credit'], 'historical-basemaps'), json_encode($h['plans'] + $h['source']));
$years = array_column($h['snapshots'], 'year');
$ok('slider runs from World War I with sorted snapshots', ($years[0] ?? 0) === 1914 && $years === array_values(array_unique($years)) && $years == (function ($y) { sort($y); return $y; })($years) && $h['default_year'] === 1914 && $h['include_present'] === TRUE, implode(',', $years));
$ack = \Drupal::service('gs_core.licence_registry')->build();
$row = array_column($ack['items'], NULL, 'id')['source-historical-borders'] ?? [];
$ok('the acknowledgement form lists historical borders as GPL 3.0, free tier only', ($row['licence'] ?? '') === 'gpl-3-0' && ($row['free_tier_only'] ?? NULL) === TRUE, json_encode($row));
$ok('every acknowledgement row says whether it is free tier only', !array_filter($ack['items'], static fn ($r) => !is_bool($r['free_tier_only'] ?? NULL)));
$src->set('field_free_tier_only', FALSE)->save();
$ok('unticking Free tier only reaches the export', $hb()['plans'] === ['all']);
$src->set('field_free_tier_only', TRUE)->save();
[$rows, $errs] = \Drupal\gs_app_data\Form\HistoricalBordersSettingsForm::parseLines("1945 | End of WW2 | world_1945.geojson\n1914 | WW1 | world_1914.geojson\nnope | x | y.geojson\n1920 | bad | ../etc/passwd");
$ok('snapshot lines are parsed, sorted, and bad years or paths refused', array_column($rows, 'year') === [1914, 1945] && count($errs) === 2, json_encode([$rows, $errs]));
$r = $k->handle(Request::create('/admin/config/content/historical-borders', 'GET'));
$ok('/admin/config/content/historical-borders is closed to visitors', in_array($r->getStatusCode(), [403, 404], TRUE), (string) $r->getStatusCode());

// 11. Pins near me (B5): distances, first distance, list length.
$ls = static fn (): array => json_decode(json_encode($exporter->build()['files']['layer-status']), TRUE);
$pr = $ls()['settings']['pin_radius'] ?? [];
$ok('pin radius defaults: 10/25/50/100/250 miles, 50 first, 10 listed', ($pr['radii_mi'] ?? []) === [10, 25, 50, 100, 250] && $pr['default_mi'] === 50 && $pr['max_results'] === 10 && $pr['units'] === 'mi', json_encode($pr));
$lp = \Drupal::configFactory()->getEditable('gs_app_data.layer_panel');
$keep = $lp->get('pin_radius');
$lp->set('pin_radius', ['radii_mi' => [100, 5, 25], 'default_mi' => 7, 'max_results' => 5])->save();
$pr = $ls()['settings']['pin_radius'];
$ok('radii are exported ascending; an unknown first distance falls back to the smallest', $pr['radii_mi'] === [5, 25, 100] && $pr['default_mi'] === 5 && $pr['max_results'] === 5, json_encode($pr));
$lp->set('pin_radius', $keep)->save();
$P = '\Drupal\gs_app_data\Form\LayerPanelSettingsForm';
$ok('distance lists are parsed and bad ones refused', $P::parseRadii('250, 10,50,10') === [10, 50, 250] && $P::parseRadii('10, ten') === NULL && $P::parseRadii('') === NULL && $P::parseRadii('0') === NULL);

// 12. Alert categories (B9).
$al = static fn (): array => json_decode(json_encode($exporter->build()['files']['alerts']), TRUE);
$a = array_column($al()['categories'], NULL, 'key');
$ok('ten alert categories seeded and exported in order', count($a) >= 10 && array_key_first($a) === 'alert-weather', implode(',', array_keys($a)));
$ok('severe weather is on by default, fed by nwsalerts, 50 mi, severe', ($a['alert-weather']['layers'] ?? []) === ['nwsalerts'] && $a['alert-weather']['default_on'] === TRUE && $a['alert-weather']['radius_mi'] === 50 && $a['alert-weather']['min_severity'] === 'severe', json_encode($a['alert-weather'] ?? NULL));
$ok('wildfires start off for new visitors', ($a['alert-wildfires']['default_on'] ?? TRUE) === FALSE);
$cat = $one('gs_alert_category', 'alert-quakes');
$cat->set('field_status', 'paused')->save();
$ok('a paused category leaves alerts.json', !in_array('alert-quakes', array_column($al()['categories'], 'key'), TRUE));
$cat->set('field_status', 'active')->save();
$ok('no OSINT wording in alert categories', !preg_match('/osint/i', json_encode($al())));

// 13. Ideas backlog (B11): team only, never exported.
$idea = $one('gs_idea', 'idea-asteroid-sim');
$ok('six ideas are seeded with kind, summary and sources', $idea && $idea->get('field_idea_kind')->value === 'simulator' && str_contains((string) $idea->get('field_idea_sources')->value, 'cneos') && count($nodes->loadByProperties(['type' => 'gs_idea'])) >= 6);
$ok('ideas never reach the export', !str_contains(json_encode($exporter->build()['files']), 'idea-asteroid-sim'));
$r = $k->handle(Request::create('/node/' . $idea->id(), 'GET'));
$ok('visitors cannot open an idea', in_array($r->getStatusCode(), [403, 404], TRUE), (string) $r->getStatusCode());
$ok('ideas name public, licensed sources (no scraping wording)', !preg_match('/scrap/i', (string) $idea->get('field_idea_sources')->value));

// 14. Station links (B7): amfm-links.json and /radio/amfm.m3u.
$sl = static fn (): array => json_decode(json_encode($exporter->build()['files']['amfm-links']), TRUE);
$mk = static fn (array $v): object => tap_save($nodes->create(['type' => 'gs_station_link', 'uid' => 1, 'status' => 1, 'field_status' => 'active'] + $v));
function tap_save(object $n): object {
  $n->save();
  return $n;
}
$s1 = $mk(['title' => 'Club FM Shqiperi', 'field_machine_name' => 'test-club-fm', 'field_station_city' => 'Tirana', 'field_station_country' => 'Albania',
  'field_station_band' => 'fm', 'field_station_frequency' => '100.4 FM', 'field_station_website' => ['uri' => 'https://club.example/'],
  'field_station_stream' => ['uri' => 'https://club.example/live.mp3']]);
$s2 = $mk(['title' => 'Bad, "Links"', 'field_machine_name' => 'test-bad-links', 'field_station_city' => 'Oslo', 'field_station_country' => 'Norway',
  'field_station_website' => ['uri' => 'ftp://bad.example/'], 'field_station_stream' => ['uri' => 'https://ok.example/s.aac']]);
$s3 = $mk(['title' => 'No Links', 'field_machine_name' => 'test-no-links', 'field_station_city' => 'Oslo', 'field_station_country' => 'Norway']);
$st = array_column($sl()['stations'], NULL, 'key');
$ok('station links are exported with band, frequency and both links', ($st['test-club-fm']['stream'] ?? '') === 'https://club.example/live.mp3' && $st['test-club-fm']['website'] === 'https://club.example/' && $st['test-club-fm']['frequency'] === '100.4 FM' && $sl()['playlist'] === '/radio/amfm.m3u', json_encode($st['test-club-fm'] ?? NULL));
$ok('links that are not http(s) are dropped; stations with no links are left out', isset($st['test-bad-links']) && $st['test-bad-links']['website'] === NULL && !isset($st['test-no-links']));
$s4 = $mk(['title' => 'Upper Scheme', 'field_machine_name' => 'test-upper-scheme', 'field_station_city' => 'Oslo', 'field_station_country' => 'Norway',
  'field_station_website' => ['uri' => 'HTTPS://upper.example/'], 'field_station_stream' => ['uri' => 'Http://upper.example/live.mp3']]);
$st = array_column($sl()['stations'], NULL, 'key');
$ok('mixed-case http(s) schemes are exported lower-cased to match the schema', ($st['test-upper-scheme']['website'] ?? '') === 'https://upper.example/' && ($st['test-upper-scheme']['stream'] ?? '') === 'http://upper.example/live.mp3', json_encode($st['test-upper-scheme'] ?? NULL));
$m3u = \Drupal\gs_app_data\Export\AppDataExport::m3u($sl()['stations']);
$ok('playlist lists each stream under country and city, without quotes or commas in names', str_starts_with($m3u, "#EXTM3U\n") && str_contains($m3u, "#EXTINF:-1 group-title=\"Albania - Tirana\",Club FM Shqiperi 100.4 FM\nhttps://club.example/live.mp3") && str_contains($m3u, 'group-title="Norway - Oslo",Bad Links'), $m3u);
$ok('playlist can be limited to one country', !str_contains(\Drupal\gs_app_data\Export\AppDataExport::m3u($sl()['stations'], 'albania'), 'ok.example'));
$r = $k->handle(Request::create('/radio/amfm.m3u', 'GET'));
$ok('/radio/amfm.m3u is public and served as a playlist', $r->getStatusCode() === 200 && str_starts_with((string) $r->headers->get('Content-Type'), 'audio/x-mpegurl') && str_contains((string) $r->getContent(), 'club.example/live.mp3'), $r->getStatusCode() . ' ' . $r->headers->get('Content-Type'));
$s1->set('field_status', 'paused')->save();
$ok('a paused station leaves the export', !in_array('test-club-fm', array_column($sl()['stations'], 'key'), TRUE));
foreach ([$s1, $s2, $s3] as $n) {
  $n->delete();
}

echo "1..$count\n";
echo "$count tests, $fails failed\n";
// exit() inside drush php:script always reports "terminated abnormally"
// (exit code 1), which stopped admin-theme-test.sh here; only exit on failure.
if ($fails) {
  exit(1);
}
