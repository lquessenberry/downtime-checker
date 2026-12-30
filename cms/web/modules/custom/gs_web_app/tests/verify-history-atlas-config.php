<?php

// Checks the exported config for the history atlas content type (gs_wv_hist).
// Run: php cms/web/modules/custom/gs_web_app/tests/verify-history-atlas-config.php
declare(strict_types=1);

$dir = dirname(__DIR__);
$c = $dir . '/config/install/';
$fail = 0;
$check = static function (bool $ok, string $what) use (&$fail): void {
  if (!$ok) {
    $fail++;
    echo "FAILED: $what\n";
  }
};
$check(is_file($c . 'node.type.gs_wv_hist.yml'), 'content type');
$fields = [];
foreach (glob($c . 'field.field.node.gs_wv_hist.field_wvh_*.yml') as $f) {
  $fields[] = preg_replace('/^field\.field\.node\.gs_wv_hist\.|\.yml$/', '', basename($f));
}
$check(count($fields) === 24, '24 fields, found ' . count($fields));
foreach (['field_wvh_source_url', 'field_wvh_rights', 'field_wvh_catalog_id', 'field_wvh_seed_hash'] as $f) {
  $check(in_array($f, $fields, TRUE), "$f field");
  $check(is_file($c . "field.storage.node.$f.yml"), "$f storage");
}
foreach ($fields as $f) {
  $storage = (string) file_get_contents($c . "field.storage.node.$f.yml");
  $check(!preg_match('/^settings:\nmodule:/m', $storage), "$f storage settings are not empty");
}
$form = (string) file_get_contents($c . 'core.entity_form_display.node.gs_wv_hist.default.yml');
foreach (['field_wvh_source_url', 'field_wvh_rights', 'field_wvh_catalog_id'] as $f) {
  $check(str_contains($form, "  $f:\n"), "$f on the edit form");
}
$check((bool) preg_match('/hidden:\n  field_wvh_seed_hash: true/', $form), 'seed hash hidden on the edit form');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.post_update.php'), 'gs_web_app_post_update_history_atlas_config'), 'post update');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.install'), 'HistoryAtlasConfig::installConfig'), 'install hook');
// The follow-up post update puts the three source fields on an existing edit
// form, reading their widgets from config/install, and never touches the seed hash.
$post = (string) file_get_contents($dir . '/gs_web_app.post_update.php');
$cls = (string) file_get_contents($dir . '/src/HistoryAtlasConfig.php');
$check(str_contains($post, 'gs_web_app_post_update_history_atlas_form_display'), 'form display post update');
$check(strpos($post, 'function gs_web_app_post_update_history_atlas_form_display') > strpos($post, 'function gs_web_app_post_update_history_atlas_config'), 'form display post update runs after the config post update');
$check(str_contains($post, 'HistoryAtlasConfig::showSourceFieldsOnForm'), 'form display post update calls showSourceFieldsOnForm');
$show = substr($cls, (int) strpos($cls, 'function showSourceFieldsOnForm'));
$check($show !== '', 'showSourceFieldsOnForm exists');
$check(str_contains($cls, "SOURCE_FIELDS = ['field_wvh_source_url', 'field_wvh_rights', 'field_wvh_catalog_id']"), 'only the three source fields are listed');
$check(str_contains($show, "core.entity_form_display.node.' . self::BUNDLE . '.default')['content']"), 'widgets come from config/install');
$check(!str_contains($show, 'seed_hash'), 'seed hash is not changed by the form display fix');
$check(substr_count($show, 'setComponent(') === 1 && str_contains($show, '$display->setComponent($field, $shipped[$field])'), 'only the listed source fields are set');
$seeds = glob($dir . '/seed/*hist*') ?: [];
$check($seeds === [], 'no history seed content in the config PR');
echo $fail ? "History atlas config test FAILED ($fail)\n" : "History atlas config OK: " . count($fields) . " fields.\n";
exit($fail ? 1 : 0);
