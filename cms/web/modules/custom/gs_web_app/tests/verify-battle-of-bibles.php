<?php

/**
 * @file
 * Contract & content verification for The Battle of the Bibles module feature.
 */

declare(strict_types=1);

use Drupal\gs_web_app\BattleOfBibles;

$modDir = dirname(__DIR__);
$_gs_web_app_fail = 0;

/**
 * Records the result of a verification check.
 */
function check(bool $cond, string $msg): void {
  global $_gs_web_app_fail;
  if ($cond) {
    echo "PASS: {$msg}\n";
  }
  else {
    echo "FAIL: {$msg}\n";
    $_gs_web_app_fail++;
  }
}

// 1. Config install & schema files
$cfgPath = $modDir . '/config/install/gs_web_app.battle_of_bibles.yml';
check(is_file($cfgPath), 'config/install/gs_web_app.battle_of_bibles.yml exists');
$cfgText = is_file($cfgPath) ? (string) file_get_contents($cfgPath) : '';
check(str_contains($cfgText, "words_of_christ_color: '#f54040'"), 'words_of_christ_color defaults to #f54040');
check(str_contains($cfgText, "category: 'bible-era-7'"), 'parent category is bible-era-7 (Bible history)');

$schemaText = (string) file_get_contents($modDir . '/config/schema/gs_web_app.schema.yml');
check(str_contains($schemaText, 'gs_web_app.battle_of_bibles:'), 'config schema defines gs_web_app.battle_of_bibles');

// 2. SDC files & Lee's rules (no !important, explicit library, component.yml)
$sdcDir = $modDir . '/components/gbh-battle-of-bibles';
check(is_file($sdcDir . '/gbh-battle-of-bibles.component.yml'), 'SDC component.yml exists');
check(is_file($sdcDir . '/gbh-battle-of-bibles.twig'), 'SDC twig template exists');
check(is_file($sdcDir . '/gbh-battle-of-bibles.css'), 'SDC css exists');
check(is_file($sdcDir . '/gbh-battle-of-bibles.js'), 'SDC js exists');

$css = (string) file_get_contents($sdcDir . '/gbh-battle-of-bibles.css');
check(!str_contains($css, '!important'), 'SDC css contains zero !important declarations');
check(str_contains($css, '--gs-words-of-christ'), 'SDC css uses --gs-words-of-christ custom property');

$libs = (string) file_get_contents($modDir . '/gs_web_app.libraries.yml');
check(str_contains($libs, 'gbh_battle_of_bibles:'), 'libraries.yml declares gbh_battle_of_bibles');
check(str_contains($libs, '- gs_web_app/gbh_battle_of_bibles'), 'app_globalbiblehistory depends on gbh_battle_of_bibles');

// 3. Seed JSON & 11 unique webp images
$seedPath = $modDir . '/seed/battle_of_bibles/data.json';
check(is_file($seedPath), 'seed/battle_of_bibles/data.json exists');
$seed = json_decode((string) file_get_contents($seedPath), TRUE);
check(is_array($seed), 'seed JSON decodes cleanly');
check(count($seed['cards'] ?? []) === 11, 'seed has all 11 cards (including secret-societies card 11)');
check(count($seed['verses'] ?? []) === 37, 'seed has all 37 compared verses');
check(count($seed['timeline'] ?? []) === 18, 'seed has all 18 timeline steps');
check(count($seed['places'] ?? []) === 21, 'seed has all 21 map places');

$seenPics = [];
foreach ($seed['cards'] ?? [] as $c) {
  $pic = (string) ($c['picture'] ?? '');
  $full = $modDir . '/seed/battle_of_bibles/' . $pic;
  check(is_file($full) && str_ends_with($pic, '.webp'), 'card image exists as webp: ' . $pic);
  check(!isset($seenPics[$pic]), 'card image is unique: ' . $pic);
  $seenPics[$pic] = TRUE;
}

// 4. Content rules: NIV copyright, no author name, no Veith URLs, no UMich,
// and both sides of the secret-societies claims.
$rawSeed = (string) file_get_contents($seedPath);
check(str_contains($rawSeed, 'Biblica, Inc.'), 'NIV Biblica copyright notice is present');
check(stripos($rawSeed, 'Will Casey') === FALSE, 'Will Casey name does not appear in seed');
check(stripos($rawSeed, 'youtu.be') === FALSE && stripos($rawSeed, 'youtube.com') === FALSE && stripos($rawSeed, 'veith') === FALSE, 'No Veith links or references in seed');
check(stripos($rawSeed, 'umich.edu') === FALSE, 'No UMich reference in seed');
check(str_contains($rawSeed, 'Cambridge Apostles') && str_contains($rawSeed, 'Freemasonry'), 'Secret-society claims card includes both sides');

$nivCount = 0;
foreach ($seed['verses'] ?? [] as $v) {
  if (!empty($v['niv'])) {
    $nivCount++;
  }
}
check($nivCount > 0 && $nivCount <= 500, "NIV quotes present and within Biblica 500-verse limit ({$nivCount})");

// 5. PHP class hash determinism (without needing Drupal bootstrap)
require_once $modDir . '/src/BattleOfBibles.php';
$h1 = BattleOfBibles::cardHash(['title' => 'A', 'desc' => 'B', 'order' => 1, 'body' => '<p>C</p>']);
$h2 = BattleOfBibles::cardHash(['title' => 'A', 'desc' => 'B', 'order' => 1, 'body' => '<p>C</p>']);
$h3 = BattleOfBibles::cardHash(['title' => 'A2', 'desc' => 'B', 'order' => 1, 'body' => '<p>C</p>']);
check($h1 === $h2 && $h1 !== $h3 && strlen($h1) === 64, 'BattleOfBibles::cardHash is deterministic SHA-256');
check(BattleOfBibles::normalizeHexColor('#f54040') === '#f54040', 'normalizeHexColor accepts valid hex');
check(BattleOfBibles::normalizeHexColor('bad') === '#f54040', 'normalizeHexColor falls back to #f54040');

exit($_gs_web_app_fail > 0 ? 1 : 0);
