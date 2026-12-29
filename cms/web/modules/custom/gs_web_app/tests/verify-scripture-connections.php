<?php

/**
 * @file
 * Checks that Drupal content wins over the Scripture Connections fallbacks.
 *
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-scripture-connections.php
 */

declare(strict_types=1);

use Drupal\gs_web_app\ScriptureConnections;

$dir = dirname(__DIR__);
require_once $dir . '/src/WebsiteViewCatalog.php';
require_once $dir . '/src/ScriptureConnections.php';

$check = static function (bool $ok, string $msg): void {
  if (!$ok) {
    fwrite(STDERR, "FAILED: $msg\n");
    exit(1);
  }
};
$seed = json_decode((string) file_get_contents($dir . '/seed/scripture_connections/tool.json'), TRUE);
$check(is_file($dir . '/config/install/node.type.gs_wv_xref.yml'), 'content type');
$check(is_file($dir . '/config/install/core.entity_form_display.node.gs_wv_xref.default.yml'), 'edit form');
foreach (array_merge(ScriptureConnections::FIELDS, ScriptureConnections::FILES) as $f) {
  $check(strlen($f) <= 32 && is_file("$dir/config/install/field.storage.node.$f.yml") && is_file("$dir/config/install/field.field.node.gs_wv_xref.$f.yml"), "field $f");
}
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.routing.yml'), '/app/scripture-connections.json'), 'route');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.install'), 'ScriptureConnections::install'), 'install');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.post_update.php'), 'ScriptureConnections::install'), 'post update');

$base = ScriptureConnections::compose($seed, [], 'fallback');
$check($base['title'] === $seed['title'] && count($base['palette']) >= 2 && $base['labels'] && $base['prophecies'], 'fallbacks');
$doc = ScriptureConnections::compose($seed, [
  'title' => 'Edited', 'fAll' => 'Everything', 'highlight' => '#ff0000', 'palette' => '#000000, #ffffff', 'category' => 'other',
  'labels' => "reset = Start over\r\nback = Go back ↔", 'stops' => "John 1\r\nJohn 2", 'prophecies' => 'Psalm 22:1 => Matthew 27:46',
  'dataset' => '/sites/default/files/a.json', 'picture' => '/sites/default/files/a.webp',
], 'cms');
$check($doc['title'] === 'Edited' && $doc['heading'] === 'Edited' && $doc['fAll'] === 'Everything' && $doc['category'] === 'other', 'text');
$check($doc['highlight'] === '#ff0000' && $doc['palette'] === ['#000000', '#ffffff'], 'colors');
$check($doc['labels']['reset'] === 'Start over' && $doc['labels']['back'] === 'Go back ↔' && $doc['labels']['close'] === $base['labels']['close'], 'labels');
$check($doc['stops'] === ['John 1', 'John 2'] && count($doc['prophecies']) === 1, 'lists');
$check($doc['dataset'] === '/sites/default/files/a.json' && $doc['picture'] === '/sites/default/files/a.webp', 'files');
$check($doc['fBook'] === $seed['fBook'], 'empty value falls back');
echo "Scripture Connections PHP test PASSED.\n";
