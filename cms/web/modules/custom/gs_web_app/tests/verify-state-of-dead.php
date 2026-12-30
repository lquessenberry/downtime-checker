<?php

/**
 * @file
 * Verifies the State of the Dead? category seed, SDC structure, hash guard, and rules.
 *
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-state-of-dead.php
 */

declare(strict_types=1);

use Drupal\gs_web_app\StateOfDead;

$dir = dirname(__DIR__);
require_once $dir . '/src/StateOfDead.php';

$check = static function (bool $ok, string $msg): void {
  if (!$ok) {
    fwrite(STDERR, "FAILED: $msg\n");
    exit(1);
  }
};

$seed = json_decode((string) file_get_contents($dir . '/seed/state_of_dead/studies.json'), TRUE);
$check(is_array($seed) && count($seed['studies'] ?? []) === 6, 'six state of the dead studies');
$check(($seed['category']['id'] ?? '') === 'state-of-the-dead', 'category id');

foreach (['gbh-state-of-dead.component.yml', 'gbh-state-of-dead.twig', 'gbh-state-of-dead.css', 'gbh-state-of-dead.js'] as $f) {
  $check(is_file($dir . '/components/gbh-state-of-dead/' . $f), "SDC file $f");
}

$css = (string) file_get_contents($dir . '/components/gbh-state-of-dead/gbh-state-of-dead.css');
$check(!str_contains($css, '!important'), 'no forced CSS overrides');
$check(str_contains($css, 'var(--gbh-words-of-christ, #f54040)'), 'words_of_christ_color fallback');

$libs = (string) file_get_contents($dir . '/gs_web_app.libraries.yml');
$check(str_contains($libs, 'gbh_state_of_dead:'), 'library declared');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.routing.yml'), '/app/state-of-the-dead.json'), 'route declared');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.post_update.php'), 'gs_web_app_post_update_state_of_dead'), 'post_update declared');

$rawSeed = (string) file_get_contents($dir . '/seed/state_of_dead/studies.json');
$check(!preg_match('/youtu\.be|youtube\.com|hovind|will casey|secret-rapture/i', $rawSeed), 'no video links, no Kent Hovind, no owner name, no cross-link to secret-rapture');
$check(str_contains($rawSeed, '{{'), 'red-letter markers present');
$check(str_contains($rawSeed, 'Ecclesiastes 9:5') && str_contains($rawSeed, 'Psalm 146:4') && str_contains($rawSeed, 'Acts 2:29, 34'), 'key biblical texts present');

foreach ($seed['studies'] as $s) {
  $pic = $dir . '/seed/state_of_dead/img/' . ($s['picture'] ?? '');
  $check(is_file($pic) && filesize($pic) > 10000, 'image exists: ' . ($s['picture'] ?? ''));
}

$fallback = StateOfDead::compose($seed, NULL, '/modules/custom/gs_web_app/seed/state_of_dead/img');
$check($fallback['source'] === 'fallback' && count($fallback['studies']) === 6, 'fallback compose');

$vals1 = StateOfDead::seedFieldValues($seed['studies'][0]);
$h1 = StateOfDead::contentHash($vals1);
$vals2 = $vals1;
$vals2['title'] = 'Editor Changed Title';
$h2 = StateOfDead::contentHash($vals2);
$check($h1 !== $h2, 'hash detects editor edits');

$cms = StateOfDead::compose($seed, [$vals2], '/modules/custom/gs_web_app/seed/state_of_dead/img');
$check($cms['source'] === 'cms' && $cms['studies'][$vals2['id']]['title'] === 'Editor Changed Title', 'CMS wins over seed');

echo "State of the Dead PHP test PASSED.\n";
