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
foreach (['/admin/config/content/nuke-simulator', '/admin/content/app-data'] as $path) {
  $r = $k->handle(Request::create($path, 'GET'));
  $ok("$path is closed to visitors", in_array($r->getStatusCode(), [403, 404], TRUE), (string) $r->getStatusCode());
}

echo "1..$count\n";
exit($fails ? 1 : 0);
