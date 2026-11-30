<?php

/**
 * @file
 * Unit tests for pure PHP helpers in gs_admin and gs_admin_ux.
 *
 * Run from cms/: php tests/admin-theme/unit/php-helpers.test.php
 * Only Composer autoloading is needed (no Drupal bootstrap).
 */

declare(strict_types=1);

$cms = dirname(__DIR__, 3);
require $cms . '/vendor/autoload.php';
// Function-level only: these files call \Drupal inside hooks, never at load.
require_once $cms . '/web/themes/custom/gs_admin/gs_admin.theme';
require_once $cms . '/web/modules/custom/gs_admin_ux/gs_admin_ux.module';

$fails = 0;
$count = 0;
function check(string $name, mixed $actual, mixed $expected): void {
  global $fails, $count;
  $count++;
  if ($actual === $expected) {
    echo "ok $count - $name\n";
    return;
  }
  $fails++;
  echo "not ok $count - $name\n#   expected: " . var_export($expected, TRUE) . "\n#   actual:   " . var_export($actual, TRUE) . "\n";
}

// gs_admin_cell_label(): header cell content to a plain data-label.
check('plain string', gs_admin_cell_label('Title'), 'Title');
check('markup is stripped and entities decoded', gs_admin_cell_label('<a href="?order=t">Updated &amp; sorted</a>'), 'Updated & sorted');
check('sort link render array uses #title', gs_admin_cell_label(['#type' => 'link', '#title' => 'Status']), 'Status');
check('#markup arrays', gs_admin_cell_label(['#markup' => '<span>Kind</span>']), 'Kind');
check('nested arrays without a title give no label', gs_admin_cell_label(['data' => ['#theme' => 'x']]), '');
check('stringable objects', gs_admin_cell_label(new class { public function __toString(): string { return ' Key '; } }), 'Key');

// gs_admin_ux_pill_tone(): status text to pill tone.
check('active is up', gs_admin_ux_pill_tone('Active'), 'up');
check('published is up', gs_admin_ux_pill_tone(' Published '), 'up');
check('broken is down', gs_admin_ux_pill_tone('<em>Broken</em>'), 'down');
check('candidate is pending', gs_admin_ux_pill_tone('Candidate'), 'pending');
check('retired is muted', gs_admin_ux_pill_tone('Retired'), 'muted');
check('unknown has no pill', gs_admin_ux_pill_tone('Something else'), NULL);

// Icon map covers every top-level admin section.
foreach (['system.admin_content', 'system.admin_structure', 'system.admin_config', 'entity.user.collection', 'system.admin_reports'] as $id) {
  check("icon for $id", isset(GS_ADMIN_MENU_ICONS[$id]), TRUE);
}

echo "1..$count\n";
exit($fails ? 1 : 0);
