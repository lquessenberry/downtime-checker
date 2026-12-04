<?php

/**
 * @file
 * gs_rag tests incl. the LEAK TEST. Run in a bootstrapped throwaway site:
 *   vendor/bin/drush php:script tests/rag/rag-test.php
 * Prints one line per check, exits 1 on any failure. Creates fixtures with
 * unique sentinel strings and deletes them again.
 */

declare(strict_types=1);

use Drupal\gs_rag\RagExport;
use Drupal\node\Entity\Node;
use JsonSchema\Constraints\Constraint;
use JsonSchema\Validator;

$fail = 0;
$ok = static function (bool $cond, string $what, string $detail = '') use (&$fail): void {
  $cond || $fail++;
  echo ($cond ? 'ok   ' : 'FAIL ') . $what . ($cond || $detail === '' ? '' : "\n       $detail") . "\n";
};
$db = \Drupal::database();
$idx = \Drupal::service('gs_rag.indexer');
$exp = \Drupal::service('gs_rag.export');
$etm = \Drupal::entityTypeManager();
$made = [];
$mk = static function (array $v) use (&$made): Node {
  $n = Node::create($v + ['status' => 1, 'uid' => 1]);
  $n->save();
  $made[] = $n;
  return $n;
};
$layerByKey = static function (string $k) use ($etm): ?Node {
  $ids = \Drupal::entityQuery('node')->accessCheck(FALSE)->condition('type', 'gs_layer')->condition('field_machine_name', $k)->execute();
  return $ids ? $etm->getStorage('node')->load(reset($ids)) : NULL;
};

// --- fixtures: everything below must NOT appear anywhere in the export --------
$pubLayer = $layerByKey('outages');
$militia = $layerByKey('militianational');
$ok($pubLayer && $militia, 'fixture layers exist (outages, militianational)');
$S = 'LEAKSENTINEL' . bin2hex(random_bytes(4));
$mk(['type' => 'gs_pin', 'title' => "$S unpublished pin", 'status' => 0, 'field_machine_name' => "$S-unpub", 'field_layers' => [['target_id' => $pubLayer->id()]], 'field_summary' => "$S unpublished"]);
$mk(['type' => 'gs_pin', 'title' => "$S militia pin", 'field_machine_name' => "$S-mil", 'field_layers' => [['target_id' => $militia->id()]], 'field_summary' => "$S militia"]);
$mk(['type' => 'gs_kb_article', 'title' => "$S staff kb", 'field_machine_name' => "$S-kb", 'field_audience' => 'staff', 'field_body_md' => "$S staff body"]);
$mk(['type' => 'gs_wiki_page', 'title' => "$S pyrate wiki", 'field_machine_name' => "$S-wiki", 'field_audience' => 'public', 'field_wiki_space' => 'pyrateradio', 'field_body_md' => "$S pyrate"]);
$mk(['type' => 'gs_idea', 'title' => "$S idea", 'field_machine_name' => "$S-idea", 'field_idea_summary' => "$S idea"]);
$mk(['type' => 'gs_playlist', 'title' => "$S playlist", 'field_machine_name' => "$S-pl", 'field_stations' => "$S stations"]);
$cand = $mk(['type' => 'gs_data_source', 'title' => "$S candidate source", 'field_machine_name' => "$S-cand", 'field_status' => 'candidate', 'field_access_mode' => 'server_poll']);
$sim = $mk(['type' => 'gs_simulator', 'title' => 'Fixture simulator', 'field_machine_name' => 'rag-fx-sim', 'field_parameters' => "$S params {\"formula\":\"x*7.319173\"}", 'field_disclaimer' => 'Plain disclaimer text.']);
$mk(['type' => 'gs_sim_ring', 'title' => "$S ring", 'field_machine_name' => "$S-ring", 'field_simulator' => [['target_id' => $sim->id()]], 'field_ring_radius' => 98765.4321, 'field_ring_share' => 0.3133731, 'field_zone_text' => 'Windows shatter in this zone.']);
$mk(['type' => 'gs_sim_step', 'title' => "$S step", 'field_machine_name' => "$S-step", 'field_simulator' => [['target_id' => $sim->id()]], 'field_untreated_deaths' => 4242424, 'field_cohorts' => "$S cohorts", 'field_zone_text' => 'Fever begins.']);
$live = $mk(['type' => 'gs_data_source', 'title' => 'Fixture live source', 'field_machine_name' => 'rag-fx-live', 'field_status' => 'active', 'field_access_mode' => 'server_poll', 'field_endpoint' => "https://$S.example/secret", 'field_secret_ref' => "$S-secretref", 'field_notes' => "$S notes", 'field_health_last_error' => "$S error"]);
$okpin = $mk(['type' => 'gs_pin', 'title' => 'Fixture good pin', 'field_machine_name' => 'rag-fx-good', 'field_layers' => [['target_id' => $pubLayer->id()]], 'field_summary' => 'A harmless public pin about SENTINELGOOD.', 'field_place' => 'Jonesboro, Arkansas']);

$idx->markPending();
$stats = $idx->build();
$ok($stats['chunks'] > 3000, 'built ' . $stats['chunks'] . ' chunks in ' . $stats['ms'] . ' ms (peak ' . $stats['peak_mb'] . ' MB)');
$files = $exp->files(FALSE);
$raw = json_encode($files, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
$lc = mb_strtolower($raw);

// --- 1. sentinel leaks --------------------------------------------------------
$hitIds = array_map(static fn ($i) => $i['id'], array_filter($files['rag']['items'], static fn ($i) => str_contains(json_encode($i), $S)));
$ok(!str_contains($raw, $S), 'no fixture sentinel in the export (unpublished, staff, pyrateradio, idea, playlist, candidate, militia, sim params/rings/steps, source endpoint/secret/notes)', 'in items: ' . implode(',', $hitIds));
$ok(str_contains($raw, 'SENTINELGOOD'), 'control: the good public pin IS indexed');
$ok(!str_contains($raw, '98765.4321') && !str_contains($raw, '4242424') && !str_contains($raw, '0.3133731') && !str_contains($raw, "7.319173"), 'no simulator ring radius, death count, share or formula in the export');
$ok(str_contains($raw, 'Windows shatter in this zone.') && str_contains($raw, 'Fever begins.'), 'control: simulator zone_text IS indexed');

// --- 2. restricted names never appear -----------------------------------------
$bad = ['southern poverty', 'splc', 'anti-defamation', 'h.e.a.t', 'radioreference', 'broadcastify', 'nsopw', 'sex offender', 'gadm', 'historical-basemaps', 'ourednik', 'pyrateradio', 'pyrate radio'];
foreach ($bad as $w) {
  $hits = 0;
  $first = '';
  foreach ($files['rag']['items'] as $it) {
    if (str_contains(mb_strtolower($it['title'] . ' ' . $it['header'] . ' ' . $it['text'] . ' ' . ($it['url'] ?? '')), $w)) {
      $hits++;
      $first = $first ?: $it['id'];
    }
  }
  $ok($hits === 0, "no indexed item mentions '$w'", "$hits items, first $first");
}
$ok(!array_filter(array_keys((array) $files['rag']['layers']), static fn ($k) => str_starts_with($k, 'militia')) && !array_filter($files['rag']['items'], static fn ($i) => str_starts_with($i['id'], 'layer:militia')), 'no militia (designation) layer card or layer-map entry');

// --- 3. every indexed node passes Drupal access as anonymous -------------------
$anon = new Drupal\Core\Session\AnonymousUserSession();
$nids = array_unique($db->query('SELECT entity_id FROM {gs_rag_chunk}')->fetchCol());
$viol = [];
foreach (array_chunk($nids, 200) as $b) {
  foreach ($etm->getStorage('node')->loadMultiple($b) as $n) {
    if (!$n->isPublished() || !$n->access('view', $anon) || ($n->hasField('field_audience') && $n->get('field_audience')->value === 'staff')
      || !in_array($n->bundle(), Drupal\gs_rag\RagPolicy::ALLOWED, TRUE)) {
      $viol[] = $n->bundle() . ':' . $n->id();
    }
  }
  $etm->getStorage('node')->resetCache();
}
$ok(!$viol, count($nids) . ' indexed nodes: all published, anonymous-viewable, not staff, on the allow-list', implode(',', array_slice($viol, 0, 5)));

// --- 4. default deny -----------------------------------------------------------
$types = array_unique($db->query('SELECT DISTINCT bundle FROM {gs_rag_decision} WHERE decision = :d', [':d' => 'include'])->fetchCol());
$ok(!array_diff($types, Drupal\gs_rag\RagPolicy::ALLOWED), 'only allow-listed bundles have included rows: ' . implode(',', $types));
$ok(!(bool) $db->query("SELECT COUNT(*) FROM {gs_rag_chunk} c JOIN {node_field_data} n ON n.nid = c.entity_id WHERE n.type IN ('gs_grid_target','gs_endpoint','gs_feed','gs_job','gs_plan','gs_resource','gs_ui_string','gs_feature_flag','gs_basemap','gs_nuke_preset','gs_ticker_item','gs_wiki_page','gs_landing_page','gs_playlist','gs_idea')")->fetchField(), 'no chunks from ops, billing, wiki, landing, playlist or idea bundles');
$reasons = $db->query("SELECT reason, COUNT(*) c FROM {gs_rag_decision} WHERE decision='exclude' GROUP BY reason")->fetchAllKeyed();
foreach (['unpublished', 'staff_only', 'wiki_space_excluded', 'ideas', 'held_provenance', 'not_active', 'sensitivity_designation'] as $r) {
  $ok(($reasons[$r] ?? 0) >= 1, "coverage records reason $r (" . ($reasons[$r] ?? 0) . ')');
}

// --- 5. changed-chunk hashing --------------------------------------------------
$again = $idx->build();
$ok($again['changed'] === 0 && $again['removed'] === 0, 'rebuild with no edits writes 0 chunks', json_encode($again));
$h1 = $db->query("SELECT hash FROM {gs_rag_chunk} WHERE id = :i", [':i' => 'pin:rag-fx-good'])->fetchField();
$okpin->set('field_summary', 'A harmless public pin about SENTINELGOOD, edited.')->save();
$ok((bool) $idx->isPending(), 'saving a pin marks the index pending');
$third = $idx->build();
$h2 = $db->query("SELECT hash FROM {gs_rag_chunk} WHERE id = :i", [':i' => 'pin:rag-fx-good'])->fetchField();
$ok($h1 && $h2 && $h1 !== $h2 && $third['changed'] === 1, 'editing one pin changes exactly one chunk and its hash', json_encode($third));

// --- 6. vectors follow the hash --------------------------------------------------
$vec = base64_encode(random_bytes(384));
$db->merge('gs_rag_vector')->keys(['hash' => $h2, 'model' => RagExport::MODEL])->fields(['vec' => $vec])->execute();
$f = $exp->files(FALSE);
$i = array_search($h2, $f['rag-vectors']['hashes'], TRUE);
$ok($i !== FALSE && substr(base64_decode($f['rag-vectors']['data']), $i * 384, 384) === base64_decode($vec), 'vector is exported at the position of its hash');
$okpin->set('field_summary', 'Changed again.')->save();
$idx->build();
$left = (int) $db->query('SELECT COUNT(*) FROM {gs_rag_vector} WHERE hash = :h', [':h' => $h2])->fetchField();
$ok($left === 0, 'a vector whose chunk changed is dropped (re-embedded next run)');

// --- 7. preview builds do not rebuild ---------------------------------------------
$idx->markPending();
$before = $db->query('SELECT COUNT(*) FROM {gs_rag_chunk}')->fetchField();
$exp->files(TRUE);
$ok($idx->isPending(), 'preview (includesUnpublished) build leaves the index untouched and still pending');
$idx->build();

// --- 8. schema + export wiring ----------------------------------------------------
$schemaDir = realpath(\Drupal::service('extension.list.module')->getPath('gs_core') . '/schema');
$res = \Drupal::service('gs_core.app_exporter')->export(TRUE);
$dir = $res['dir'];
$cfg = json_decode((string) file_get_contents("$dir/app-config.json"), TRUE);
$ok(isset($cfg['files']['rag'], $cfg['files']['rag-vectors']), 'app-config lists rag and rag-vectors');
foreach (['rag', 'rag-vectors'] as $name) {
  $data = json_decode((string) file_get_contents("$dir/{$cfg['files'][$name]['path']}"), FALSE);
  $v = new Validator();
  $v->validate($data, (object) ['$ref' => "file://$schemaDir/$name.schema.json"], Constraint::CHECK_MODE_NORMAL | Constraint::CHECK_MODE_VALIDATE_SCHEMA);
  $ok($v->isValid(), "$name validates against its schema", json_encode(array_slice($v->getErrors(), 0, 2)));
}
$ok(!str_contains((string) file_get_contents("$dir/{$cfg['files']['rag']['path']}"), $S), 'written rag file has no sentinel');

foreach ($made as $n) {
  $n->delete();
}
$idx->markPending();
$idx->build();
echo $fail ? "\n$fail FAILED\n" : "\nall rag checks passed\n";
exit($fail ? 1 : 0);
