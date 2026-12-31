<?php

/**
 * @file
 * Ensures the retired armless statue and references to it are gone.
 *
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-retired-statue.php.
 */

use Drupal\gs_web_app\RetiredStatuePictures as Retired;

$dir = dirname(__DIR__);
require_once $dir . '/src/RetiredStatuePictures.php';

// Build the retired names so this check does not itself contain them.
$names = array_map(
  static fn(array $parts) => implode('', $parts),
  [
    ['nebuchadnezzar-statue-', 'dream'],
    ['h-bh-babylonian-', 'conquest-and-exile.jpg'],
    ['w-bh-babylonian-', 'sieges-of-jerusalem.jpg'],
  ]
);
$cms = dirname($dir, 4);
$root = is_dir(dirname($cms) . '/sites') ? dirname($cms) : $cms;
$fails = [];
$check = static function (bool $ok, string $what) use (&$fails): void {
  if (!$ok) {
    $fails[] = $what;
  }
};

$grep = [];
foreach ($names as $name) {
  $grep[] = '-e ' . escapeshellarg($name);
}
$paths = $root === $cms ? [$cms] : [$cms, $root . '/sites'];
foreach (['globalstatus', 'noglobe', 'visualizer', 'scripts'] as $extra) {
  if (is_dir($root . '/' . $extra)) {
    $paths[] = $root . '/' . $extra;
  }
}
$exclude = '';
foreach (['.git', 'vendor', 'node_modules', 'core', 'contrib', 'private'] as $skip) {
  $exclude .= ' --exclude-dir=' . escapeshellarg($skip);
}
$cmd = 'grep -rnIF ' . implode(' ', $grep) . $exclude . ' -- ' . implode(' ', array_map('escapeshellarg', $paths)) . ' 2>&1';
exec($cmd, $out, $code);
$check(in_array($code, [0, 1], TRUE), "grep completed (exit $code): " . implode(', ', $out));
$migration = $dir . '/src/RetiredStatuePictures.php';
foreach ($out as $line) {
  // The migration must recognize the two renamed copies already stored in CMS.
  $allowed = FALSE;
  foreach (Retired::replacements() as $replacement) {
    if (str_starts_with($line, $migration . ':') && preg_match("/:\d+:\\s*'old' => '" . preg_quote($replacement['old'], '/') . "',\\s*$/", $line)) {
      $allowed = TRUE;
    }
  }
  $check($allowed, 'retired filename reference: ' . $line);
}

$newFiles = [
  'w-bh-babylonian-sieges-of-jerusalem-burning.jpg' => $dir . '/assets/history-replacements/w-bh-babylonian-sieges-of-jerusalem-burning.jpg',
  'h-bh-babylonian-conquest-and-exile-mourning.jpg' => $dir . '/assets/history-replacements/h-bh-babylonian-conquest-and-exile-mourning.jpg',
];
foreach ([
  'babylon-aoki-daniel-before-nebuchadnezzar.jpg',
  'babylon-hauslab-nebuchadnezzar-dream.jpg',
  'babylon-basoli-city-of-babylon.jpg',
  'rome-cole-consummation-of-empire.jpg',
  'babylon-de-morgan-waters-of-babylon.jpg',
  'babylon-degas-semiramis-building-babylon.jpg',
  'dalmatia-moll-ragusa.jpg',
] as $name) {
  $newFiles[$name] = $dir . '/assets/globalbiblehistory/img/' . $name;
}
$hashes = [];
foreach ($newFiles as $name => $path) {
  $size = is_file($path) ? getimagesize($path) : FALSE;
  $check($size && $size[0] === 800 && $size[1] === 500, "replacement exists at 800x500: $name");
  if (is_file($path)) {
    $hashes[$name] = hash_file('sha256', $path);
  }
}
$check(count(array_unique($hashes)) === count($newFiles), 'replacement pictures are distinct');

// Check renamed and byte-identical copies as well as textual references.
$canonicalSha = array_flip($hashes);
$cmd = 'find ' . implode(' ', array_map('escapeshellarg', $paths))
  . ' \( -type d \( -name .git -o -name vendor -o -name node_modules -o -name core -o -name contrib -o -name private \) -prune \)'
  . ' -o \( -type f \( -iname "*.jpg" -o -iname "*.jpeg" -o -iname "*.png" -o -iname "*.webp" \) -print0 \)';
$converted = [];
exec($cmd . ' | tr "\000" "\n"', $converted);
foreach ($converted as $path) {
  $name = basename($path);
  $check(!in_array($name, [$names[0] . '.jpg', $names[1], $names[2]], TRUE), "retired file remains: $path");
  $size = filesize($path);
  if ($size === 175223 || $size === 78634) {
    $check(!in_array(hash_file('sha256', $path), Retired::OLD_HASHES, TRUE), "retired image bytes remain: $path");
  }
  if (in_array($size, array_map(static fn($p) => is_file($p) ? filesize($p) : -1, $newFiles), TRUE)) {
    $hash = hash_file('sha256', $path);
    if (isset($canonicalSha[$hash])) {
      $expected = $canonicalSha[$hash];
      $legacy = $root . '/sites/bible-pictures/img/' . $expected;
      $atlas = $dir . '/seed/history_atlas/img/' . $expected;
      $check(in_array($path, [$newFiles[$expected], $legacy, $atlas], TRUE), "replacement is reused by another picture: $path");
    }
  }
}

foreach (Retired::replacements() as $key => $replacement) {
  $old = 'img/' . $replacement['old'];
  $oldHash = Retired::OLD_HASHES[1];
  $newHash = $hashes[$replacement['new']] ?? NULL;
  $check(Retired::decide('same', 'same', $old, $oldHash, $replacement, $newHash) === 'update', "$key untouched seed updates");
  $check(Retired::decide('edit', 'same', $old, $oldHash, $replacement, $newHash) !== 'update', "$key editor text is kept");
  $check(Retired::decide('same', NULL, $old, $oldHash, $replacement, $newHash) !== 'update', "$key missing hash is kept");
  $check(Retired::decide('same', 'same', $old, 'edited-bytes', $replacement, $newHash) !== 'update', "$key edited image is kept");
  $check(Retired::decide('same', 'same', '', $oldHash, $replacement, $newHash) !== 'update', "$key removed image is kept");
  $check(Retired::decide('same', 'same', 'img/' . $replacement['new'], $newHash, $replacement, $newHash) === 'current', "$key rerun is current");
}

if ($fails) {
  fwrite(STDERR, "Retired statue test FAILED:\n" . implode("\n", $fails) . "\n");
  exit(1);
}
echo "Retired statue test PASSED.\n";
