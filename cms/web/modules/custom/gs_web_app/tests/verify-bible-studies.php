<?php

/**
 * @file
 * Checks that Drupal content drives the Bible study cards (salvation study).
 *
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-bible-studies.php
 */

declare(strict_types=1);

use Drupal\gs_web_app\BibleStudies;

$dir = dirname(__DIR__);
require_once $dir . '/src/BibleStudies.php';
$check = static function (bool $ok, string $msg): void {
  if (!$ok) {
    fwrite(STDERR, "FAILED: $msg\n");
    exit(1);
  }
};
$seed = json_decode((string) file_get_contents($dir . '/seed/bible_studies/studies.json'), TRUE);
foreach (array_merge(array_values(BibleStudies::FIELDS), [BibleStudies::PICTURE]) as $f) {
  $check(is_file("$dir/config/install/field.storage.node.$f.yml") && is_file("$dir/config/install/field.field.node.gs_wv_bstudy.$f.yml"), "field $f");
}
$check(is_file("$dir/config/install/node.type.gs_wv_bstudy.yml"), 'content type config');
foreach ($seed['studies'] as $s) {
  $check(!array_diff(array_keys($s), array_keys(BibleStudies::FIELDS), ['title', 'picture']), 'unknown key in ' . $s['id']);
  // The Road to Emmaus guide has no picture of its own.
  $check(($s['picture'] ?? '') === '' ? ($s['category'] ?? '') === 'study-guide' : is_file($dir . '/seed/bible_studies/' . $s['picture']), 'committed seed picture for ' . $s['id']);
}
$ids = array_column($seed['studies'], 'id');
$check($ids[0] === 'what-must-i-do-to-be-saved' && count($ids) >= 53 && count(array_filter($ids, static fn ($id) => str_starts_with($id, 'parable-'))) === 52, 'the salvation study and 52 parables are seeded');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.post_update.php'), 'gs_web_app_post_update_parables'), 'parables post update');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.routing.yml'), '/app/bible-studies.json'), 'route');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.install'), 'BibleStudies::install'), 'install');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.post_update.php'), 'gs_web_app_post_update_salvation_study'), 'post update');
$src = (string) file_get_contents($dir . '/src/BibleStudies.php');
foreach (['bible_studies_imported', 'bible_studies_seed_hash', 'nodeHash(', "logger('gs_web_app')", 'ImportScope::wanted'] as $needle) {
  $check(str_contains($src, $needle), "seed guard: $needle");
}
$base = BibleStudies::compose($seed, NULL);
$check($base['source'] === 'fallback' && count($base['studies']) >= 53, 'fallback');
$first = $seed['studies'][0];
$doc = BibleStudies::compose($seed, [
  ['id' => $first['id'], 'title' => 'Edited', 'category' => 'guided-study', 'desc' => 'New', 'order' => '5'],
  ['id' => 'parable-sower', 'title' => 'The Sower', 'category' => 'bible-parables', 'order' => '9'],
  ['id' => 'Bad ID', 'title' => 'x', 'category' => 'guided-study'],
  ['id' => BibleStudies::WORDING, 'title' => 'w', 'category' => 'settings', 'labels' => 'salvation_button = Start'],
]);
$check(array_keys($doc['studies']) === [$first['id'], 'parable-sower'], 'only CMS items, in order');
$check($doc['studies'][$first['id']]['title'] === 'Edited' && !isset($doc['studies'][$first['id']]['meaning']), 'CMS text wins');
$check($doc['studies'][$first['id']]['picture'] === $first['picture'], 'picture fallback');
$check($doc['labels']['salvation_button'] === 'Start' && $doc['labels']['salvation_step'] === $seed['labels']['salvation_step'], 'labels');
$cards = BibleStudies::cards($base);
$check(!isset($cards['studies'][0]['meaning']) && isset($cards['studies'][0]['picture']), 'cards stay small');
echo "Bible studies CMS checks OK.\n";
