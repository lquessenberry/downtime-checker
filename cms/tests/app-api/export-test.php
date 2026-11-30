<?php

/**
 * @file
 * App export contract tests. Run inside a bootstrapped throwaway site:
 *   vendor/bin/drush php:script tests/app-api/export-test.php
 * (scripts/app-api-test.sh does the install first). Prints one line per
 * check and exits 1 on any failure. Writes tests/app-api/out/perf.json.
 */

declare(strict_types=1);

use Drupal\gs_core\Export\AppExporter;
use JsonSchema\Constraints\Constraint;
use JsonSchema\Validator;
use Symfony\Component\HttpFoundation\Request;

$fail = 0;
$pass = 0;
$ok = static function (bool $cond, string $what, string $detail = '') use (&$fail, &$pass): void {
  $cond ? $pass++ : $fail++;
  echo ($cond ? 'ok   ' : 'FAIL ') . $what . ($cond || $detail === '' ? '' : "\n       $detail") . "\n";
};

$exporter = \Drupal::service('gs_core.app_exporter');
$scheduler = \Drupal::service('gs_core.export_scheduler');
$state = \Drupal::state();
$schemaDir = \Drupal::service('extension.list.module')->getPath('gs_core') . '/schema';
$schemaDir = realpath($schemaDir);

// --- 1. export, timing --------------------------------------------------------
$runs = [];
for ($i = 0; $i < 5; $i++) {
  $runs[] = $exporter->export($i === 0);
}
$first = $runs[0];
$dir = $first['dir'];
$builds = array_column(array_slice($runs, 1), 'ms');
sort($builds);
$ok(is_dir($dir) && is_file("$dir/app-config.json") && is_file("$dir/manifest.json"), 'export wrote app-config.json and manifest.json');

// --- 2. schemas --------------------------------------------------------------
$validate = static function (string $file, string $schema) use ($schemaDir): array {
  $data = json_decode((string) file_get_contents($file), FALSE, 512, JSON_THROW_ON_ERROR);
  $v = new Validator();
  $v->validate($data, (object) ['$ref' => 'file://' . $schemaDir . '/' . $schema . '.schema.json'], Constraint::CHECK_MODE_NORMAL | Constraint::CHECK_MODE_VALIDATE_SCHEMA);
  return array_map(static fn ($e) => ($e['property'] ?: '/') . ': ' . $e['message'], $v->getErrors());
};
$cfg = json_decode((string) file_get_contents("$dir/app-config.json"), TRUE);
$errs = $validate("$dir/app-config.json", 'app-config');
$ok(!$errs, 'app-config.json matches app-config.schema.json', implode('; ', array_slice($errs, 0, 5)));
$errs = $validate("$dir/manifest.json", 'manifest');
$ok(!$errs, 'manifest.json matches manifest.schema.json', implode('; ', array_slice($errs, 0, 5)));
foreach ($cfg['files'] as $name => $e) {
  $schema = match (TRUE) {
    $name === 'i18n.en' => 'i18n',
    str_starts_with($name, 'pins/pack-') => 'pack',
    str_starts_with($name, 'pins') => 'pins',
    default => $name,
  };
  $errs = $validate("$dir/{$e['path']}", $schema);
  $ok(!$errs, "$name matches $schema.schema.json", implode('; ', array_slice($errs, 0, 5)));
  $raw = (string) file_get_contents("$dir/{$e['path']}");
  $ok(hash($cfg['hashAlgo'], $raw) === $e['hash'] && strlen($raw) === $e['bytes'] && str_contains($e['path'], '.' . substr($e['hash'], 0, 16) . '.'), "$name: name, hash and bytes match content");
  $ok(gzdecode((string) file_get_contents("$dir/{$e['path']}.gz")) === $raw, "$name: .gz is the same bytes");
}
$ok(is_file("$dir/schema/layers.schema.json"), 'schemas ship next to the export (schema/)');

// --- 3. determinism ------------------------------------------------------------
$again = $exporter->export();
$ok($again['revision'] === $first['revision'] && $again['written'] === 0, 'unchanged content: same revision, nothing rewritten');
$cfg2 = json_decode((string) file_get_contents("$dir/app-config.json"), TRUE);
$ok($cfg2['generated'] === $cfg['generated'], 'unchanged content: generated time kept (app-config.json bytes stable)');

// --- 4. stripping: internal fields and unpublished content ----------------------
$all = '';
foreach ($cfg['files'] as $e) {
  $all .= file_get_contents("$dir/{$e['path']}");
}
// ("notes" inside nuclear weapon parameters is public app data from nuke-weapons.json.)
foreach (['secret_ref', 'request_budget', 'health_last_error', 'field_notes', 'drupal_internal', '"uid"', '"nid"'] as $needle) {
  $ok(!str_contains($all, $needle), "no $needle anywhere in the export");
}
$sources = json_decode((string) file_get_contents("$dir/{$cfg['files']['sources']['path']}"), TRUE)['items'];
$ok(!array_filter($sources, static fn ($s) => in_array($s['status'], ['candidate', 'retired'], TRUE)), 'candidate and retired sources are left out');

$nodes = \Drupal::entityTypeManager()->getStorage('node');
$ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_layer')->condition('field_machine_name', 'quakes')->execute();
$quakes = $nodes->load(reset($ids));
// A sensitive value on a real source to prove it never leaves Drupal.
$sids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_data_source')->condition('field_status', 'active')->range(0, 1)->execute();
$src = $nodes->load(reset($sids));
$src->set('field_secret_ref', 'GS_TEST_SECRET_REF_NAME')->set('field_notes', 'gs-test-internal-note')->save();
$quakes->setUnpublished()->save();
$s = $exporter->export();
$layers = json_decode((string) file_get_contents("$dir/{$s['entries']['layers']['path']}"), TRUE)['items'];
$ok(!in_array('quakes', array_column($layers, 'key'), TRUE), 'unpublished layer is left out of layers.json');
$blob = '';
foreach ($s['entries'] as $e) {
  $blob .= file_get_contents("$dir/{$e['path']}");
}
$ok(!str_contains($blob, 'GS_TEST_SECRET_REF_NAME') && !str_contains($blob, 'gs-test-internal-note'), 'secret_ref and notes values never reach the export');
$k = \Drupal::service('http_kernel');
$r = $k->handle(Request::create('/jsonapi/data-source/' . $src->uuid(), 'GET'));
$body = (string) $r->getContent();
$ok($r->getStatusCode() === 200 && !str_contains($body, 'GS_TEST_SECRET_REF_NAME') && !str_contains($body, 'gs-test-internal-note') && !str_contains($body, 'field_secret_ref'), 'JSON:API data-source hides secret_ref and notes');
$quakes->setPublished()->save();
$src->set('field_secret_ref', NULL)->set('field_notes', NULL)->save();
$s = $exporter->export();
$ok($s['revision'] === $first['revision'], 'republishing restores the identical revision');
$ok(count($state->get('gs_core.export_generations', [])) <= 3, 'old generations pruned (keep 3)');

// --- 5. debounce -------------------------------------------------------------
$state->delete('gs_core.export_dirty_at');
$state->delete('gs_core.export_queued');
\Drupal::queue('gs_core_app_export')->deleteQueue();
$quakes->set('field_weight', $quakes->get('field_weight')->value)->save();
$ok($scheduler->dueIn() !== NULL && $scheduler->dueIn() > 0, 'saving a layer marks the export dirty, debounced (' . $scheduler->dueIn() . ' s)');
$ok(\Drupal::queue('gs_core_app_export')->numberOfItems() === 1, 'one queue item per dirty window');
$ok($scheduler->runIfDue() === NULL && $scheduler->processQueue() === NULL, 'nothing runs inside the debounce window');
$state->set('gs_core.export_dirty_at', \Drupal::time()->getCurrentTime() - 3600);
$st = $scheduler->processQueue();
$ok(is_array($st) && $scheduler->dueIn() === NULL && \Drupal::queue('gs_core_app_export')->numberOfItems() === 0, 'after the window the queue exports once and clears');

// --- 6. HTTP: caching, 304, gzip, CORS, traversal --------------------------------
$get = static function (string $path, array $headers = [], string $method = 'GET') use ($k) {
  $req = Request::create($path, $method);
  foreach ($headers as $h => $v) {
    $req->headers->set($h, $v);
  }
  return $k->handle($req);
};
$lp = $cfg['files']['layers']['path'];
$r = $get("/api/v1/$lp", ['Origin' => 'https://globalstatus.app', 'Accept-Encoding' => 'gzip, br']);
$ok($r->getStatusCode() === 200 && str_contains((string) $r->headers->get('Cache-Control'), 'immutable') && str_contains((string) $r->headers->get('Cache-Control'), 'max-age=31536000'), 'hashed file: 200, immutable, 1 year');
$ok($r->headers->get('Content-Encoding') === 'gzip' && $r->headers->get('ETag') === '"' . substr($cfg['files']['layers']['hash'], 0, 16) . '"', 'hashed file: precompressed gzip and ETag = hash');
$ok($r->headers->get('Access-Control-Allow-Origin') === 'https://globalstatus.app' && str_contains(implode(',', $r->headers->all('vary')), 'Origin'), 'allowed origin gets CORS + Vary: Origin');
$r2 = $get("/api/v1/$lp", ['If-None-Match' => (string) $r->headers->get('ETag')]);
$ok($r2->getStatusCode() === 304, 'If-None-Match -> 304');
$r = $get('/api/v1/app-config.json', ['Origin' => 'https://evil.example']);
$ok($r->getStatusCode() === 200 && str_contains((string) $r->headers->get('Cache-Control'), 'max-age=60') && !$r->headers->has('Access-Control-Allow-Origin'), 'app-config.json: 60 s TTL; unknown origin gets no CORS');
$r = $get('/api/v1/' . $cfg['files']['pins']['path']);
$ok(str_starts_with((string) $r->headers->get('Content-Type'), 'application/geo+json'), 'pins are served as application/geo+json');
$r = $get('/jsonapi/layer', ['Origin' => 'http://localhost:8080', 'Access-Control-Request-Method' => 'GET'], 'OPTIONS');
$ok($r->getStatusCode() < 300 && $r->headers->get('Access-Control-Allow-Origin') === 'http://localhost:8080', 'CORS preflight on /jsonapi');
foreach (['../settings.php', '.htaccess', 'pins/../manifest.json', 'nope.json'] as $bad) {
  $ok($get('/api/v1/' . $bad)->getStatusCode() === 404, "/api/v1/$bad -> 404");
}
$r = $get('/api/v1/schema/layers.schema.json');
$ok($r->getStatusCode() === 200, 'schemas served at /api/v1/schema/');
$r = $get('/api/v1/' . $cfg['files']['pins/pack-1']['path'], ['Accept-Encoding' => 'identity']);
$ok($r->getStatusCode() === 200 && str_contains((string) $r->headers->get('Cache-Control'), 'immutable'), 'pins/pack-N files served (sub-directory route)');
$ok($get('/api/v1/other/x.json')->getStatusCode() === 404, 'only pins/ and schema/ sub-directories');

// --- 7. JSON:API recipes (documented in docs/APP-API.md) ---------------------------
$recipes = [
  'one layer with group and sources' => '/jsonapi/layer?filter[field_machine_name]=quakes&include=field_layer_group,field_sources&fields[layer]=title,field_machine_name,field_weight,field_swatch,field_layer_group,field_sources&fields[layer-group]=name,field_machine_name&fields[data-source]=title,field_endpoint',
  'a group\'s layers in picker order' => '/jsonapi/layer?filter[g][condition][path]=field_layer_group.field_machine_name&filter[g][condition][value]=weather&sort=field_weight,title&fields[layer]=title,field_machine_name,field_weight',
  'pins of one layer, paged' => '/jsonapi/pin?filter[field_layers.field_machine_name]=sim-nuclear-history&sort=field_weight&fields[pin]=title,field_geo,field_summary,field_weight&page[limit]=50',
];
foreach ($recipes as $what => $path) {
  $r = $get($path);
  $b = json_decode((string) $r->getContent(), TRUE);
  $ok($r->getStatusCode() === 200 && !empty($b['data']) && empty($b['errors']), "JSON:API recipe: $what", substr((string) $r->getContent(), 0, 300));
}

// --- perf --------------------------------------------------------------------
$perf = [
  'revision' => $first['revision'], 'files' => $first['files'], 'bytes' => $first['bytes'], 'gz_bytes' => $first['gz_bytes'],
  'first_export_ms' => $first['ms'], 'build_ms_median' => $builds[intdiv(count($builds), 2)], 'build_ms_min' => $builds[0],
  'peak_mb' => $first['peak_mb'], 'build_only_ms' => $first['build_ms'], 'php' => PHP_VERSION,
  'per_file' => array_map(static fn ($e) => ['bytes' => $e['bytes'], 'gz_bytes' => $e['gz_bytes'], 'count' => $e['count']], $first['entries']),
];
@mkdir(__DIR__ . '/out', 0775, TRUE);
file_put_contents(__DIR__ . '/out/perf.json', json_encode($perf, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
file_put_contents(__DIR__ . '/out/export-dir.txt', $dir . "\n");

echo "\n$pass passed, $fail failed\n";
if ($fail) {
  exit(1);
}
