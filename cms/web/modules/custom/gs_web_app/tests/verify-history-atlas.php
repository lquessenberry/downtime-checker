<?php

/**
 * @file
 * Checks that Drupal content drives the history atlas.
 *
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-history-atlas.php
 */

declare(strict_types=1);

use Drupal\gs_web_app\HistoryAtlas;

$dir = dirname(__DIR__);
require_once $dir . '/src/HistoryAtlas.php';
$check = static function (bool $ok, string $msg): void {
  if (!$ok) {
    fwrite(STDERR, "FAILED: $msg\n");
    exit(1);
  }
};
$seed = json_decode((string) file_get_contents($dir . '/seed/history_atlas/atlas.json'), TRUE);
$short = [];
foreach (array_merge(array_values(HistoryAtlas::FIELDS), [HistoryAtlas::PICTURE]) as $f) {
  $storage = "$dir/config/install/field.storage.node.$f.yml";
  $check(is_file($storage) && is_file("$dir/config/install/field.field.node.gs_wv_hist.$f.yml"), "field $f");
  if (str_contains((string) file_get_contents($storage), 'max_length: 255')) {
    $short[array_search($f, HistoryAtlas::FIELDS, TRUE)] = TRUE;
  }
}
foreach ($seed['items'] as $row) {
  $check(!array_diff(array_keys($row), array_keys(HistoryAtlas::FIELDS), ['title', 'picture']), 'unknown key in ' . $row['id']);
  $check(HistoryAtlas::validId($row['id']) && in_array($row['kind'], HistoryAtlas::KINDS, TRUE) && in_array($row['site'], HistoryAtlas::SITES, TRUE), 'bad row ' . $row['id']);
  foreach (array_intersect_key($row, $short) as $k => $v) {
    $check(mb_strlen((string) $v) <= 255, "$k too long in " . $row['id']);
  }
  $check(mb_strlen($row['title']) <= 255, 'title too long in ' . $row['id']);
  if ($row['kind'] === 'item' || $row['kind'] === 'entry') {
    $check(!empty($row['countries']) && !empty($row['date']) && is_numeric($row['start'] ?? NULL), 'no placement for ' . $row['id']);
  }
}
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.routing.yml'), '/app/history-atlas.json'), 'route');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.install'), 'HistoryAtlas::install'), 'install');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.post_update.php'), 'HistoryAtlas::install'), 'post update');

foreach (HistoryAtlas::SITES as $site) {
  $doc = HistoryAtlas::compose($seed, NULL, $site);
  $check($doc['source'] === 'fallback' && count($doc['items']) > 20 && !$doc['hidden'], "$site fallback");
  $rows = array_values(array_filter($seed['items'], static fn($r) => $r['site'] === $site && $r['kind'] === 'item'));
  $rows[0]['countries'] = 'Edited';
  $rows[0]['weight'] = 7;
  $cms = HistoryAtlas::compose($seed, [$rows[0]], $site);
  $check($cms['source'] === 'cms' && count($cms['items']) === 1, "$site cms only");
  $check($cms['items'][0]['countries'] === 'Edited' && $cms['items'][0]['weight'] === 7, "$site cms wins");
  $check(in_array($rows[1]['id'], $cms['hidden'], TRUE), "$site unpublished stays hidden");
  $part = HistoryAtlas::compose($seed, [$rows[0]], $site, ["$site:" . $rows[0]['id'] => TRUE]);
  $check(count($part['items']) === count($doc['items']) && !$part['hidden'] && $part['items'][0]['countries'] === 'Edited', "$site rows not imported yet use the fallback");
}
echo "History atlas CMS checks OK.\n";
