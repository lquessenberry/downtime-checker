<?php

/**
 * @file
 * Structural checks for shipped gs_tours Tour config.
 *
 * Run from cms/: php tests/tours/tours-config.test.php
 */

declare(strict_types=1);

$cms = dirname(__DIR__, 2);
require $cms . '/vendor/autoload.php';

use Symfony\Component\Yaml\Yaml;

$fails = 0;
$count = 0;
function check(string $name, mixed $actual, mixed $expected = TRUE): void {
  global $fails, $count;
  $count++;
  if ($actual === $expected) {
    echo "ok $count - $name\n";
    return;
  }
  $fails++;
  echo "not ok $count - $name\n#   expected: " . var_export($expected, TRUE) . "\n#   actual:   " . var_export($actual, TRUE) . "\n";
}

$dir = $cms . '/web/modules/custom/gs_tours/config/install';
$files = glob($dir . '/tour.tour.*.yml') ?: [];
sort($files);
check('fourteen shipped tours', count($files), 14);

$expected_ids = [
  'gs_admin', 'gs_content', 'gs_layers', 'gs_sources', 'gs_pins', 'gs_runtime',
  'gs_crm', 'gs_billing', 'gs_marketing', 'gs_mail', 'gs_support', 'gs_licences',
  'gs_people', 'gs_reports',
];
$seen = [];
foreach ($files as $file) {
  $data = Yaml::parseFile($file);
  $id = $data['id'] ?? '';
  $seen[] = $id;
  check("$id: status is true", !empty($data['status']));
  check("$id: module is gs_tours", $data['module'] ?? '', 'gs_tours');
  check("$id: has at least one route", !empty($data['routes']));
  $tips = $data['tips'] ?? [];
  check("$id: has at least two tips", count($tips) >= 2);
  $ids = [];
  $weights = [];
  foreach ($tips as $key => $tip) {
    $tid = $tip['id'] ?? '';
    check("$id.$tid: tip key matches id", $key, $tid);
    check("$id.$tid: plugin is text", $tip['plugin'] ?? '', 'text');
    check("$id.$tid: has a label", is_string($tip['label'] ?? NULL) && $tip['label'] !== '');
    check("$id.$tid: has a body", is_string($tip['body'] ?? NULL) && $tip['body'] !== '');
    $body = strtolower($tip['body'] . ' ' . ($tip['label'] ?? ''));
    check("$id.$tid: no OSINT wording", !str_contains($body, 'osint'));
    if (array_key_exists('selector', $tip) && $tip['selector'] !== NULL && $tip['selector'] !== '') {
      check("$id.$tid: selector looks like CSS", (bool) preg_match('/^[.#\[a-zA-Z]/', (string) $tip['selector']));
    }
    $ids[] = $tid;
    $weights[] = $tip['weight'] ?? 0;
  }
  check("$id: tip ids are unique", $ids, array_values(array_unique($ids)));
  $sorted = $weights;
  sort($sorted, SORT_NUMERIC);
  check("$id: tip weights are unique and ordered", $weights, $sorted);
}

sort($seen);
sort($expected_ids);
check('tour ids match the expected set', $seen, $expected_ids);

echo "1..$count\n";
exit($fails ? 1 : 0);
