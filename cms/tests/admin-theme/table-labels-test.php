<?php

/**
 * @file
 * Table card labels (gs_admin): sortable Link headers and colspan cells.
 *
 * Run: vendor/bin/drush php:script tests/admin-theme/table-labels-test.php
 * Staging log, 30 Nov 2026: "Link could not be converted to string" in
 * gs_admin_cell_label() and "AttributeString could not be converted to int"
 * in gs_admin_preprocess_table().
 */

use Drupal\Core\Link;
use Drupal\Core\Url;

$warnings = [];
set_error_handler(static function (int $n, string $s) use (&$warnings): bool {
  if (!str_contains($s, 'deprecated')) {
    $warnings[] = $s;
  }
  return TRUE;
});
\Drupal::theme()->setActiveTheme(\Drupal::service('theme.initialization')->initTheme('gs_admin'));
$fails = 0;
$ok = static function (string $name, bool $pass, string $info = '') use (&$fails): void {
  echo ($pass ? 'ok' : 'not ok') . " - $name" . ($pass || $info === '' ? '' : " ($info)") . "\n";
  $fails += $pass ? 0 : 1;
};
$build = [
  '#type' => 'table',
  '#header' => ['Name', ['data' => Link::fromTextAndUrl('Sorted & more', Url::fromRoute('<front>'))], 'Last'],
  '#rows' => [[['data' => 'wide', 'colspan' => 2], 'y']],
];
$html = (string) \Drupal::service('renderer')->renderInIsolation($build);
restore_error_handler();
$ok('no PHP warnings rendering Link headers and colspan cells', $warnings === [], implode(' | ', $warnings));
$ok('a cell after a colspan gets the right column label', str_contains($html, 'data-label="Last"'));
$ok('a Link header becomes a plain label', gs_admin_cell_label(Link::fromTextAndUrl('Sorted & more', Url::fromRoute('<front>'))) === 'Sorted & more');
echo $fails ? "$fails failed\n" : "all passed\n";
