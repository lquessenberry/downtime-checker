<?php

/**
 * @file
 * gs_explore unit tests. PHP only: no Drupal, no network.
 *
 * Run from cms/: php tests/explore/explore-unit.php
 */

declare(strict_types=1);

$root = dirname(__DIR__, 2) . '/web/modules/custom/gs_explore';
spl_autoload_register(static function (string $c) use ($root): void {
  if (str_starts_with($c, 'Drupal\\gs_explore\\')) {
    $f = $root . '/src/' . str_replace('\\', '/', substr($c, strlen('Drupal\\gs_explore\\'))) . '.php';
    if (is_file($f)) {
      require $f;
    }
  }
});

use Drupal\gs_explore\ContentStore;
use Drupal\gs_explore\Flag;
use Drupal\gs_explore\Guardrails;
use Drupal\gs_explore\Puzzle;
use Drupal\gs_explore\Quiz;

$fails = 0;
$count = 0;
$ok = static function (string $name, bool $pass, string $detail = '') use (&$fails, &$count): void {
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name" . ($pass || $detail === '' ? '' : "\n#   $detail") . "\n";
  if (!$pass) {
    $fails++;
  }
};

$ok('flag off by default', Flag::enabled([]) === FALSE);
$ok('flag on for 1', Flag::enabled(['GS_EXPLORE_ENABLED' => '1']) === TRUE);
$ok('public index stays off unless set', Flag::publicIndex([]) === FALSE);

$seed = ContentStore::readSeed($root . '/seed/content.json');
$ok('hub uses WOPR headline', ($seed['hub']['headline'] ?? '') === 'Nine Worlds, One Map');
$ok('hub primary CTA is the quiz', ($seed['hub']['cta_primary'] ?? '') === 'Start the 5-Question Quiz');
$ok('nine domain tours exist', count($seed['tours'] ?? []) === 9);
$ok('globalstatus tour has seven stops', count($seed['tours']['globalstatus']['stops'] ?? []) === 7);
$ok('globalsims tour has seven stops', count($seed['tours']['globalsims']['stops'] ?? []) === 7);
$ok('noglobe tour has six stops', count($seed['tours']['noglobe']['stops'] ?? []) === 6);
$ok('quietearth tour has seven stops', count($seed['tours']['quietearth']['stops'] ?? []) === 7);
$ok('noglobe tour includes a side-by-side comparison', !empty($seed['tours']['noglobe']['stops'][0]['compare']));
$ok('quiz has five questions', count($seed['quiz']['questions'] ?? []) === 5);
$ok('Q5 is the inbox question', str_contains((string) ($seed['quiz']['questions'][4]['prompt'] ?? ''), 'inbox'));

$live = Quiz::score($seed, ['q1' => 'a', 'q2' => 'a', 'q3' => 'a', 'q4' => 'a', 'q5' => 'a']);
$ok('live answers map to Global Status', $live['domain'] === 'globalstatus' && $live['list'] === 'globalstatus');
$qe = Quiz::score($seed, ['q1' => 'a', 'q2' => 'c', 'q3' => 'd', 'q4' => 'a', 'q5' => 'b']);
$ok('QuietEarth inbox still maps to the QuietEarth domain', $qe['list'] === 'quietearth' && $qe['domain'] === 'quietearth');
$ok('wiki labels are not raw slugs', \Drupal\gs_explore\Html::wikiLabel('live-air-traffic', $seed) !== 'live-air-traffic');
$header = \Drupal\gs_explore\BrandChrome::header('globalstatus');
$ok('campaign header stays short', substr_count($header, '<a ') <= 7 && !str_contains($header, '/explore/quiz') && !str_contains($header, '#layers'));
$ok('campaign footer keeps PyrateRadio', str_contains(\Drupal\gs_explore\BrandChrome::footer('sdr-mesh'), 'PyrateRadio'));
$renderer = file_get_contents($root . '/src/PageRenderer.php');
$ok('quiz results do not preselect an email list', str_contains($renderer, "leadForm(\$c, 'results', \$score['persona'], ''"));
$ok('quiz results do not print raw wiki slugs as labels', str_contains($renderer, 'Html::wikiLabel'));
$qeCss = file_get_contents($root . '/css/quietearth.css');
$ok('QuietEarth signup form has its own layout', str_contains($qeCss, '.qe-signup__form'));
$js = file_get_contents($root . '/js/explore.js') . file_get_contents($root . '/js/terminal.js');
$ok('campaign scripts do not autoplay or start demos', !preg_match('/autoplay|slideshow|setInterval/', $js));
$disk = Quiz::score($seed, ['q1' => 'a', 'q2' => 'a', 'q3' => 'b', 'q4' => 'a', 'q5' => 'a']);
$ok('side-by-side comparison can surface NoGlobe', $disk['domain'] === 'noglobe');
$code = Quiz::encode(['q1' => 'b', 'q2' => 'b', 'q3' => 'c', 'q4' => 'd', 'q5' => 'a']);
$ok('share codes round-trip', Quiz::decode($code) === ['q1' => 'b', 'q2' => 'b', 'q3' => 'c', 'q4' => 'd', 'q5' => 'a']);

$puzzle = $seed['quietearth']['puzzles'][0];
$ok('puzzle cipher decodes with Caesar 3', Puzzle::caesar((string) $puzzle['cipher'], -3) === (string) $puzzle['answer']);
$ok('puzzle accepts the public answer', Puzzle::solved($puzzle, 'power plants on the grid'));
$ok('puzzle rejects a wrong guess', Puzzle::solved($puzzle, 'wrong') === FALSE);

$blob = json_encode($seed);
$ok('seed copy passes campaign guardrails', Guardrails::clean((string) $blob), implode(',', Guardrails::issues((string) $blob)));
$ok('PyrateRadio stays in campaign copy', str_contains((string) $blob, 'pyrateradio-home') && str_contains((string) $blob, 'PyrateRadio'));
$ok('mesh copy says MQTT relay', str_contains((string) $blob, 'MQTT'));
$ok('county-level wording is present', str_contains((string) $blob, 'county-level') || str_contains((string) $blob, 'County-level'));
$ok('History and War History are separate tours', isset($seed['tours']['globalhistory'], $seed['tours']['globalwarhistory']));
$ok('migration heraldry emblems are not used as images', !str_contains((string) $blob, 'bible-migrations/'));
$ok('results form consent is required in copy', str_contains((string) ($seed['forms']['results']['consent'] ?? ''), 'unsubscribe'));

$css = (string) file_get_contents($root . '/css/admin.css');
preg_match('/\.gsx-admin-hero\s*\{[^}]*linear-gradient\([^,]+,\s*(#[0-9a-fA-F]{6}),\s*(#[0-9a-fA-F]{6})\)/', $css, $hero);
$contrast = static function (string $hex): float {
  $channel = static function (int $value): float {
    $c = $value / 255;
    return $c <= 0.04045 ? $c / 12.92 : (($c + 0.055) / 1.055) ** 2.4;
  };
  $r = $channel((int) hexdec(substr($hex, 1, 2)));
  $g = $channel((int) hexdec(substr($hex, 3, 2)));
  $b = $channel((int) hexdec(substr($hex, 5, 2)));
  $lum = 0.2126 * $r + 0.7152 * $g + 0.0722 * $b;
  return 1.05 / ($lum + 0.05);
};
$ok('explore admin hero keeps white text at WCAG AA contrast', isset($hero[1], $hero[2]) && $contrast($hero[1]) >= 4.5 && $contrast($hero[2]) >= 4.5, isset($hero[1], $hero[2]) ? $hero[1] . ' ' . round($contrast($hero[1]), 2) . ' ' . $hero[2] . ' ' . round($contrast($hero[2]), 2) : 'gradient missing');

echo $fails ? "FAILED $fails of $count\n" : "OK $count\n";
exit($fails ? 1 : 0);
