<?php

declare(strict_types=1);

/**
 * Checks the words of Christ config and its fallback.
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-words-of-christ.php
 */

use Drupal\gs_web_app\WordsOfChrist;

$dir = dirname(__DIR__);
require $dir . '/src/WordsOfChrist.php';

$fails = [];
$check = static function (bool $ok, string $what) use (&$fails): void {
  if (!$ok) {
    $fails[] = $what;
  }
};
$read = static fn (string $f): string => (string) @file_get_contents($dir . '/' . $f);

$check(WordsOfChrist::color('#CC0000') === '#cc0000', 'configured color wins');
foreach ([NULL, '', 'red', '#f00', "#f54040\n;x", ['#cc0000']] as $bad) {
  $check(WordsOfChrist::color($bad) === '#f54040', 'fallback for ' . json_encode($bad));
}
$check(str_contains($read('config/install/' . WordsOfChrist::CONFIG . '.yml'), "words_of_christ_color: '#f54040'"), 'install config');
$schema = $read('config/schema/gs_web_app.globalbiblehistory.schema.yml');
$check(str_contains($schema, WordsOfChrist::CONFIG . ':') && str_contains($schema, 'words_of_christ_color:'), 'schema');
$check(str_contains($read('gs_web_app.post_update.php'), 'WordsOfChrist::install()'), 'post-update hook');
$check(str_contains($read('gs_web_app.routing.yml'), 'WordsOfChristSettingsForm'), 'settings route');
$check(is_file($dir . WordsOfChrist::DATA), 'data file');

if ($fails) {
  fwrite(STDERR, 'Words of Christ PHP test FAILED: ' . implode(', ', $fails) . "\n");
  exit(1);
}
echo "Words of Christ PHP test PASSED.\n";
