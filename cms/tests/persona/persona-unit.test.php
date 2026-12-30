<?php

/**
 * @file
 * gs_persona unit tests: no Drupal, no database. Coverage::compute(), the
 * Seeder text helpers and the seed file itself.
 *
 * Run from cms/: php tests/persona/persona-unit.test.php
 */

declare(strict_types=1);

$root = dirname(__DIR__, 2) . '/web/modules/custom';
require_once $root . '/gs_persona/src/Coverage.php';
require_once $root . '/gs_persona/src/Seeder.php';

use Drupal\gs_persona\Coverage;
use Drupal\gs_persona\Seeder;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

// --- Coverage::compute
$min = ['min_content' => 3, 'min_landings' => 1, 'min_wiki_help' => 1];
$personas = [
  ['nid' => 1, 'title' => 'Rich', 'weight' => 2],
  ['nid' => 2, 'title' => 'Thin', 'weight' => 1],
  ['nid' => 3, 'title' => 'Empty', 'weight' => 3],
  ['nid' => 4, 'title' => 'NoWiki', 'weight' => 4],
];
$tags = [
  1 => ['gs_landing_page' => 2, 'gs_wiki_page' => 2, 'gs_kb_article' => 1, 'gs_contact' => 9],
  2 => ['gs_landing_page' => 1],
  4 => ['gs_landing_page' => 3, 'gs_campaign' => 1],
];
$rows = Coverage::compute($personas, $tags, $min);
$by = [];
foreach ($rows as $r) {
  $by[$r['title']] = $r;
}
$ok('rows come back fewest content first', array_column($rows, 'title') === ['Empty', 'Thin', 'NoWiki', 'Rich'], json_encode(array_column($rows, 'title')));
$ok('content total counts landings, wiki, help and campaigns only', $by['Rich']['content_total'] === 5 && $by['Rich']['counts']['crm'] === 9);
$ok('a persona at the threshold with every column is covered', !$by['Rich']['is_gap'] && $by['Rich']['gaps'] === []);
$ok('an empty persona is a gap on all three rules', $by['Empty']['is_gap'] && count($by['Empty']['gaps']) === 3);
$ok('one landing is thin and has no wiki or help', $by['Thin']['gaps'] === ['Only 1 tagged content item', 'No wiki or help page'], json_encode($by['Thin']['gaps']));
$ok('enough content but no wiki or help is still flagged', $by['NoWiki']['is_gap'] && $by['NoWiki']['gaps'] === ['No wiki or help page'], json_encode($by['NoWiki']['gaps']));
$loose = Coverage::compute($personas, $tags, ['min_content' => 0, 'min_landings' => 0, 'min_wiki_help' => 0]);
$ok('thresholds of zero mean no gaps', count(array_filter($loose, static fn($r) => $r['is_gap'])) === 0);
$ok('extra persona fields pass through', $by['Rich']['weight'] === 2 && $by['Rich']['nid'] === 1);
$ok('an empty input is an empty report', Coverage::compute([], [], $min) === []);

// --- Seeder helpers
$ok('lines joins one item per line', Seeder::lines(['a', 'b']) === "a\nb");
$ok('splitPain splits at the first double colon', Seeder::splitPain('Scattered :: Live map :: more') === ['Scattered', 'Live map :: more']);
$ok('splitPain without a solution leaves it empty', Seeder::splitPain('Only a problem') === ['Only a problem', '']);

// --- Seed file
$items = Seeder::items();
$ok('nineteen personas in the seed', count($items) === 19);
$ids = array_column($items, 'id');
$ok('persona ids are unique, lowercase and URL safe', count(array_unique($ids)) === 19 && !array_filter($ids, static fn($i) => !preg_match('/^[a-z0-9-]+$/', $i)));
$ok('every persona is a hypothesis', !array_filter($items, static fn($p) => ($p['validation'] ?? 'hypothesis') !== 'hypothesis'));
$ok('six primary and thirteen secondary', count(array_filter($items, static fn($p) => $p['priority'] === 'primary')) === 6 && count(array_filter($items, static fn($p) => $p['priority'] === 'secondary')) === 13);
$ok('no seed copy uses the word OSINT', stripos((string) file_get_contents($root . '/gs_persona/seed/personas.json'), 'osint') === FALSE);
$layers = array_column(json_decode((string) file_get_contents($root . '/gs_core/seed/layers.json'), TRUE)['items'], 'key');
$bad = [];
foreach ($items as $p) {
  foreach ($p['layers'] as $l) {
    if (!in_array($l, $layers, TRUE)) {
      $bad[] = $p['id'] . ':' . $l;
    }
  }
}
$ok('every linked layer exists in the layer seed', $bad === [], implode(', ', $bad));
$missing = [];
foreach ($items as $p) {
  foreach (['name', 'archetype', 'summary', 'context', 'goals', 'pains', 'jobs', 'triggers', 'features', 'gaps', 'content_ideas', 'channels', 'objections', 'tiers'] as $f) {
    if (empty($p[$f])) {
      $missing[] = $p['id'] . '.' . $f;
    }
  }
}
$ok('every persona fills every section', $missing === [], implode(', ', $missing));
$pains = TRUE;
foreach ($items as $p) {
  foreach ($p['pains'] as $line) {
    $pains = $pains && str_contains($line, ' :: ');
  }
}
$ok('every pain line has a problem and a solution', $pains);
$radio = array_values(array_filter($items, static fn($p) => $p['id'] === 'radio-mesh-operator'))[0] ?? [];
$ok('the radio persona keeps PyrateRadio in its copy and wiki tags', stripos(json_encode($radio), 'pyrateradio') !== FALSE && count(array_filter($radio['tag_wiki'] ?? [], static fn($w) => str_starts_with($w, 'pyrateradio-'))) === 5);

$stable = ['prepared-household', 'radio-mesh-operator', 'county-emergency-manager', 'newsroom-researcher', 'noc-sre-engineer', 'fleet-dispatcher', 'civics-geography-teacher', 'aviation-space-watcher',
  'ems-responder', 'fire-responder', 'police-responder', 'first-responder-volunteer', 'ham-operator', 'storm-spotter', 'neighborhood-watch', 'meshcore-enthusiast', 'meshtastic-enthusiast', 'otr-trucker', 'fleet-driver'];
$ok('persona slugs are stable (other work builds demos from them)', $ids === $stable, json_encode(array_diff($stable, $ids)));
$nw = array_values(array_filter($items, static fn($p) => $p['id'] === 'neighborhood-watch'))[0] ?? [];
$nwText = json_encode($nw);
$ok('neighborhood watch keeps crime data opt-in, county level and free of person data', stripos($nwText, 'opt-in') !== FALSE && stripos($nwText, 'county level') !== FALSE && stripos($nwText, 'no race') !== FALSE && stripos($nwText, 'no individual addresses') !== FALSE);
$ham = array_values(array_filter($items, static fn($p) => $p['id'] === 'ham-operator'))[0] ?? [];
$ok('the ham persona keeps PyrateRadio in its copy and tags the five wiki pages', stripos(json_encode($ham), 'pyrateradio') !== FALSE && count($ham['tag_wiki'] ?? []) === 5);
$ok('no persona links a crime layer', !array_filter($items, static fn($p) => array_filter($p['layers'], static fn($l) => stripos($l, 'crime') !== FALSE)));
$stats = array_filter($items, static fn($p) => preg_match('/\\d+(\\.\\d+)?\\s?%/', json_encode($p)));
$ok('no percentage statistics in persona copy', !$stats, implode(', ', array_column($stats, 'id')));
echo "$count tests, $fails failed\n";
exit($fails ? 1 : 0);
