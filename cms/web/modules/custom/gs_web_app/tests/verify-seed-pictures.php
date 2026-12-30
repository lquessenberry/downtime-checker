<?php

/**
 * @file
 * Checks that seeded card pictures map to committed files and edits are kept.
 *
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-seed-pictures.php.
 */

declare(strict_types=1);

use Drupal\gs_web_app\SeedPictures;

$dir = dirname(__DIR__);
require $dir . '/src/SeedPictures.php';

$fails = [];
$check = static function (bool $ok, string $what) use (&$fails): void {
  if (!$ok) {
    $fails[] = $what;
  }
};
$d = SeedPictures::DIR;

$check(SeedPictures::seedPath($d . 'overview.webp') === 'seed/globalstatus/img/overview.webp', 'overview');
$check(SeedPictures::seedPath($d . 'category-health.webp') === 'seed/globalstatus/img/health.webp', 'category');
$check(SeedPictures::seedPath($d . 'layer-quakes.webp') === 'seed/globalstatus/img/layers/quakes.webp', 'layer');
foreach (['public://2026-12/layer-quakes.webp', $d . 'mine.webp', $d . 'layer-../x.webp', $d . 'layer-quakes.png'] as $other) {
  $check(SeedPictures::seedPath($other) === NULL, 'not a seed picture: ' . $other);
}

$seed = json_decode((string) file_get_contents($dir . '/seed/globalstatus/catalog.json'), TRUE);
$cards = [];
foreach ($seed['categories'] as $c) {
  $cards['c:' . $c['id']] = $d . 'category-' . $c['id'] . '.webp';
}
foreach ($seed['layers'] as $l) {
  $cards['l:' . $l['id']] = $d . 'layer-' . $l['img'] . '.webp';
}
foreach ($cards as $key => $uri) {
  $check(SeedPictures::seedPath($uri) !== NULL, 'maps ' . $key);
}
$check(count(SeedPictures::REPLACED) === 271, '271 replaced pictures');
foreach (SeedPictures::REPLACED as $key => $old) {
  $file = $dir . '/' . SeedPictures::seedPath($cards[$key] ?? '');
  $check(isset($cards[$key]) && str_contains($cards[$key], '-' . substr($key, 2) . '.webp'), 'card ' . $key);
  $check(is_file($file) && hash_file('sha256', $file) !== $old, 'new picture for ' . $key);
}

$a = $dir . '/seed/globalstatus/img/health.webp';
$b = $dir . '/seed/globalstatus/img/livecams.webp';
$check(SeedPictures::useSeed($a, $a), 'untouched copy uses the seed');
$check(SeedPictures::useSeed($a, $dir . '/missing.webp') && SeedPictures::useSeed($a, FALSE), 'missing copy uses the seed');
$check(!SeedPictures::useSeed($a, $b), 'edited copy keeps its URL');
$check(!SeedPictures::useSeed($dir . '/missing.webp', $a), 'no seed keeps the URL');

$check(SeedPictures::decide('old', 'old', 'new') === 'update', 'update');
$check(SeedPictures::decide('new', 'old', 'new') === 'current', 're-run is a no-op');
$check(!in_array(SeedPictures::decide('edited', 'old', 'new'), ['update', 'current'], TRUE), 'edited is skipped');
$check(!in_array(SeedPictures::decide(NULL, 'old', 'new'), ['update', 'current'], TRUE), 'missing is skipped');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.post_update.php'), 'SeedPictures::refresh()'), 'post-update hook');


// Satellite cards: each documented photograph is local, correctly sized,
// public domain or CC0, and distinct from every other satellite card.
$sources = json_decode((string) file_get_contents($dir . '/seed/globalstatus/satellite-picture-sources.json'), TRUE);
$check(is_array($sources) && $sources !== [], 'satellite picture sources');
$seen = [];
foreach ((array) $sources as $id => $source) {
  $file = $dir . '/seed/globalstatus/img/layers/' . $id . '.webp';
  $size = is_file($file) ? getimagesize($file) : FALSE;
  $check(isset(SeedPictures::REPLACED['l:' . $id]), 'refresh satellite picture ' . $id);
  $check($size !== FALSE && $size[0] === 560 && $size[1] === 350 && $size['mime'] === 'image/webp', 'satellite picture format ' . $id);
  $check(in_array($source['license'] ?? '', ['Public domain', 'CC0'], TRUE) && str_starts_with($source['source'] ?? '', 'https://commons.wikimedia.org/wiki/File:'), 'satellite picture rights ' . $id);
  $hash = is_file($file) ? hash_file('sha256', $file) : '';
  $check($hash !== '' && !isset($seen[$hash]), 'unique satellite picture ' . $id);
  $seen[$hash] = TRUE;
}
if (defined(SeedPictures::class . '::REPLACED_INTERMEDIATE')) {
  foreach (SeedPictures::REPLACED_INTERMEDIATE as $key => $previous) {
    $file = $dir . '/' . SeedPictures::seedPath($cards[$key] ?? '');
    $check(isset(SeedPictures::REPLACED[$key]) && is_file($file) && hash_file('sha256', $file) !== $previous, 'replace intermediate picture ' . $key);
  }
}

if ($fails) {
  fwrite(STDERR, 'Seed pictures test FAILED: ' . implode(', ', $fails) . "\n");
  exit(1);
}
echo "Seed pictures test PASSED.\n";
