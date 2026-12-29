<?php

/**
 * @file
 * Checks that Drupal content drives the Bible study cards.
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
foreach ($seed['studies'] as $s) {
  $check(!array_diff(array_keys($s), array_keys(BibleStudies::FIELDS), ['title', 'picture']), 'unknown key in ' . $s['id']);
}
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.routing.yml'), '/app/bible-studies.json'), 'route');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.install'), 'BibleStudies::install'), 'install');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.post_update.php'), 'BibleStudies::install'), 'post update');
$base = BibleStudies::compose($seed, NULL);
$check($base['source'] === 'fallback' && count($base['studies']) === count($seed['studies']), 'fallback');
$first = $seed['studies'][0];
$doc = BibleStudies::compose($seed, [
  ['id' => $first['id'], 'title' => 'Edited', 'category' => 'bible-prophecy', 'desc' => 'New', 'order' => '5'],
  ['id' => 'parable-new', 'title' => 'Added', 'category' => 'bible-parables', 'order' => '1', 'picture' => '/x.webp'],
  ['id' => 'Bad ID', 'title' => 'x', 'category' => 'bible-parables'],
  ['id' => BibleStudies::WORDING, 'title' => 'w', 'category' => 'settings', 'labels' => 'says = The text'],
]);
$check(array_keys($doc['studies']) === ['parable-new', $first['id']], 'only CMS items, in order');
$check($doc['studies'][$first['id']]['title'] === 'Edited' && !isset($doc['studies'][$first['id']]['timeline']), 'CMS text wins');
$check($doc['studies'][$first['id']]['picture'] === $first['picture'], 'picture fallback');
$check($doc['labels']['says'] === 'The text' && $doc['labels']['means'] === $seed['labels']['means'], 'labels');
$cards = BibleStudies::cards($base);
$check(!isset($cards['studies'][0]['timeline']) && isset($cards['studies'][0]['picture']), 'cards stay small');
echo "Bible studies CMS checks OK.\n";
