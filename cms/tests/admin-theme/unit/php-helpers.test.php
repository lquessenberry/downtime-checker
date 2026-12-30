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
check('Link-like objects use getText (sortable dblog headers)', gs_admin_cell_label(new class {
  public function getText(): string { return 'Message'; }
}), 'Message');
check('getText may return a stringable (TranslatableMarkup-like)', gs_admin_cell_label(new class {
  public function getText(): object { return new class { public function __toString(): string { return 'Type'; } }; }
}), 'Type');
check('non-stringable objects do not fatal', gs_admin_cell_label(new class {}), '');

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

// gs_admin_input_hints(): mobile keyboard / autofill attributes.
$tech = ['autocapitalize' => 'none', 'autocorrect' => 'off', 'spellcheck' => 'false'];
check('email keyboard + autofill', gs_admin_input_hints(['#type' => 'email', '#name' => 'mail']), ['inputmode' => 'email', 'autocomplete' => 'email'] + $tech);
check('tel keyboard', gs_admin_input_hints(['#type' => 'tel'])['inputmode'], 'tel');
check('url keyboard, no autocorrect', gs_admin_input_hints(['#type' => 'url']), ['inputmode' => 'url'] + $tech);
check('search: search key, no autofill', gs_admin_input_hints(['#type' => 'search']), ['enterkeyhint' => 'search', 'autocomplete' => 'off']);
check('non-negative integer: numeric pad', gs_admin_input_hints(['#type' => 'number', '#min' => 0]), ['inputmode' => 'numeric']);
check('non-negative decimal: decimal pad', gs_admin_input_hints(['#type' => 'number', '#min' => 0, '#step' => '0.01']), ['inputmode' => 'decimal']);
check('negative allowed: keep the default keyboard (needs minus)', gs_admin_input_hints(['#type' => 'number', '#min' => -90]), []);
check('number without min: default keyboard', gs_admin_input_hints(['#type' => 'number']), []);
check('login password', gs_admin_input_hints(['#type' => 'password', '#name' => 'pass'])['autocomplete'], 'current-password');
check('new password', gs_admin_input_hints(['#type' => 'password', '#name' => 'pass[pass1]'])['autocomplete'], 'new-password');
check('confirm password', gs_admin_input_hints(['#type' => 'password', '#name' => 'pass[pass2]'])['autocomplete'], 'new-password');
check('entity autocomplete', gs_admin_input_hints(['#type' => 'entity_autocomplete']), ['autocomplete' => 'off', 'enterkeyhint' => 'done']);
check('machine name: technical', gs_admin_input_hints(['#type' => 'machine_name', '#name' => 'type']), $tech);
check('key-like textfield: technical', gs_admin_input_hints(['#type' => 'textfield', '#name' => 'field_api_path[0][value]']), $tech);
check('secret ref textfield: technical', gs_admin_input_hints(['#type' => 'textfield', '#name' => 'field_secret_ref[0][value]']), $tech);
check('plain textfield: nothing', gs_admin_input_hints(['#type' => 'textfield', '#name' => 'title[0][value]']), []);
check('checkbox: nothing', gs_admin_input_hints(['#type' => 'checkbox']), []);

// gs_admin_form_sections(): only present fields, empty sections dropped, ordered weights.
$sec = gs_admin_form_sections('gs_layer', ['title', 'field_api_path', 'field_status', 'body']);
check('layer sections present', array_keys($sec), ['basics', 'source', 'access']);
check('basics holds title', $sec['basics'][2], ['title']);
check('source holds api path', $sec['source'][2], ['field_api_path']);
check('weights ascend from -100', [$sec['basics'][1], $sec['source'][1], $sec['access'][1]], [-100, -99, -98]);
check('labels', [$sec['basics'][0], $sec['access'][0]], ['Basics', 'Access']);
check('unknown bundle: no sections', gs_admin_form_sections('page', ['title']), []);
foreach (['gs_layer', 'gs_data_source', 'gs_pin', 'gs_simulator'] as $bundle) {
  $all = array_merge(...array_values(array_map(static fn ($s) => $s[1], GS_ADMIN_FORM_SECTIONS[$bundle])));
  check("$bundle: no field in two sections", count($all), count(array_unique($all)));
}

echo "1..$count\n";
exit($fails ? 1 : 0);
