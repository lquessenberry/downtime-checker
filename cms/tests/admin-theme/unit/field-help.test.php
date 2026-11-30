<?php

/**
 * @file
 * Every field on every Global Status edit form has plain-language help.
 *
 * Fails when a field, base field or form section has no entry in
 * gs_core/help/editor-help.yml, when the catalog names a field that no
 * longer exists, or when config descriptions are out of date (run
 * python3 cms/scripts/build_help.py).
 *
 * Run from cms/: php tests/admin-theme/unit/field-help.test.php
 * Only Composer autoloading is needed (no Drupal bootstrap).
 */

declare(strict_types=1);

use Drupal\Component\Serialization\Yaml;
use Drupal\Core\Cache\NullBackend;
use Drupal\gs_core\HelpCatalog;

$cms = dirname(__DIR__, 3);
require $cms . '/vendor/autoload.php';
$mod = $cms . '/web/modules/custom/gs_core';
require_once $mod . '/src/HelpCatalog.php';
require_once $cms . '/web/themes/custom/gs_admin/gs_admin.theme';

$fails = 0;
$count = 0;
function ok(string $name, bool $pass, string $detail = ''): void {
  global $fails, $count;
  $count++;
  echo ($pass ? 'ok' : 'not ok') . " $count - $name\n";
  if (!$pass) {
    $fails++;
    echo "#   $detail\n";
  }
}

$help = new HelpCatalog(new NullBackend('test'));
$catalog = $help->data();
$read = static fn (string $f) => Yaml::decode(file_get_contents($f));
// Every Global Status module's config (gs_core, gs_wiring, gs_crm ...).
$config = array_merge(glob("$cms/web/modules/custom/gs_*/config/install/*.yml"), glob("$cms/web/modules/custom/gs_*/config/optional/*.yml"));

// 1. Every configured field has help, and its config description matches.
$fields = [];
$missing = [];
$stale_desc = [];
foreach (preg_grep('/field\.field\./', $config) as $file) {
  $cfg = $read($file);
  $key = "{$cfg['entity_type']}.{$cfg['bundle']}.{$cfg['field_name']}";
  $fields[$key] = TRUE;
  $e = $help->field($cfg['entity_type'], $cfg['bundle'], $cfg['field_name']);
  if (!$e || trim((string) ($e['help'] ?? '')) === '') {
    $missing[] = $key;
  }
  elseif (($cfg['description'] ?? '') !== HelpCatalog::render($e)) {
    $stale_desc[] = $key;
  }
}
ok(count($fields) . ' configured fields all have help', !$missing, 'no help for: ' . implode(', ', $missing));
ok('field config descriptions match the catalog', !$stale_desc, 'run python3 cms/scripts/build_help.py; out of date: ' . implode(', ', $stale_desc));
ok('the catalog covers at least 100 configured fields', count($fields) >= 100, (string) count($fields));

// 2. Every component on every form display, and every base field, has help.
$bundles = [];
foreach ($config as $file) {
  if (preg_match('/(node\.type|taxonomy\.vocabulary|media\.type)\.([a-z_]+)\.yml$/', $file, $m)) {
    $bundles[] = [['node.type' => 'node', 'taxonomy.vocabulary' => 'taxonomy_term', 'media.type' => 'media'][$m[1]], $m[2]];
  }
}
$form_missing = [];
$base_count = 0;
foreach (preg_grep('/core\.entity_form_display\./', $config) as $file) {
  $cfg = $read($file);
  foreach (array_keys($cfg['content'] ?? []) as $component) {
    if (!$help->field($cfg['targetEntityType'], $cfg['bundle'], $component)) {
      $form_missing[] = "{$cfg['id']}:$component";
    }
  }
}
foreach ($bundles as [$type, $bundle]) {
  foreach (HelpCatalog::BASE_FIELDS[$type] as $base) {
    $base_count++;
    if (!$help->field($type, $bundle, $base)) {
      $form_missing[] = "$type.$bundle:$base";
    }
  }
}
ok("form components and $base_count base fields all have help", !$form_missing, implode(', ', $form_missing));

// 3. No stale catalog entries (fields that no longer exist).
$stale = [];
foreach ($catalog['bundles'] as $type => $by_bundle) {
  foreach ($by_bundle as $bundle => $spec) {
    foreach (array_keys($spec['fields'] ?? []) as $name) {
      if (!isset($fields["$type.$bundle.$name"]) && !in_array($name, HelpCatalog::BASE_FIELDS[$type] ?? [], TRUE)) {
        $stale[] = "$type.$bundle.$name";
      }
    }
  }
}
ok('no catalog entries for fields that do not exist', !$stale, implode(', ', $stale));

// 4. Every bundle has an intro; node bundles a checklist and help per form section.
$intro_missing = [];
foreach ($bundles as [$type, $bundle]) {
  $spec = $help->form($type, $bundle);
  if (trim((string) ($spec['intro'] ?? '')) === '' || trim((string) ($spec['label'] ?? '')) === '') {
    $intro_missing[] = "$type.$bundle";
  }
  if ($type === 'node' && empty($spec['checklist'])) {
    $intro_missing[] = "$type.$bundle (checklist)";
  }
}
ok(count($bundles) . ' bundles all have a label and intro (and node checklists)', !$intro_missing, implode(', ', $intro_missing));
$section_missing = [];
foreach (GS_ADMIN_FORM_SECTIONS as $bundle => $sections) {
  foreach (array_keys($sections) as $key) {
    if (trim((string) ($catalog['bundles']['node'][$bundle]['sections'][$key] ?? '')) === '') {
      $section_missing[] = "$bundle.$key";
    }
  }
  foreach ($sections as [, $names]) {
    foreach ($names as $name) {
      if (!$help->field('node', $bundle, $name)) {
        $section_missing[] = "$bundle:$name";
      }
    }
  }
}
ok('every form section has help', !$section_missing, implode(', ', $section_missing));
$vocab_missing = [];
foreach ($bundles as [$type, $bundle]) {
  if ($type === 'taxonomy_term' && trim((string) ($catalog['bundles'][$type][$bundle]['description'] ?? '')) === '') {
    $vocab_missing[] = $bundle;
  }
}
ok('every vocabulary has a description', !$vocab_missing, implode(', ', $vocab_missing));

// 5. Short help stays short; details go in "more".
$long = [];
foreach ($catalog['bundles'] as $type => $by_bundle) {
  foreach ($by_bundle as $bundle => $spec) {
    foreach ($spec['fields'] ?? [] as $name => $e) {
      $text = is_string($e) ? $e : ($e['help'] ?? '');
      if (mb_strlen($text) > 200) {
        $long[] = "$type.$bundle.$name (" . mb_strlen($text) . ')';
      }
    }
  }
}
ok('short help is at most 200 characters', !$long, implode(', ', $long));

// 6. Rendering: escaped text, details and example in the "More" span.
$html = HelpCatalog::render(['help' => 'Use <b>news-xx</b> & keys.', 'more' => 'Detail.', 'example' => 'news-es']);
ok('render escapes text and wraps details', $html === 'Use &lt;b&gt;news-xx&lt;/b&gt; &amp; keys. <span class="gs-more">Detail. Example: <code>news-es</code></span>', $html);
ok('render without details has no More span', HelpCatalog::render(['help' => 'Short.']) === 'Short.');
ok('illustrative examples are labelled', str_contains(HelpCatalog::render(['help' => 'x', 'example' => 'y', 'illustrative' => TRUE]), 'Example (illustrative): <code>y</code>'));

// 7. Seeded layer groups all get a default description.
$groups = json_decode(file_get_contents("$mod/seed/layer_groups.json"), TRUE)['items'];
$no_desc = [];
foreach ($groups as $g) {
  $machine = $g['machine_name'] ?? $g['key'] ?? NULL;
  if ($machine && !$help->term('gs_layer_group', $machine)) {
    $no_desc[] = $machine;
  }
}
ok(count($groups) . ' seeded layer groups have descriptions', !$no_desc, implode(', ', $no_desc));

// 8. The analytics event (read-only) is documented field by field.
ok('read-only analytics event is documented', count($catalog['readonly']['gs_analytics_event']['fields'] ?? []) >= 15);

echo "\n1..$count\n# " . ($count - $fails) . " passed, $fails failed\n";
exit($fails ? 1 : 0);
