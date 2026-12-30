<?php

/**
 * @file
 * Rescans and imports must keep editorial DAM metadata and the canonical path.
 *
 * Run: vendor/bin/drush php:script tests/dam/dam-upsert-test.php
 */

declare(strict_types=1);

$fail = 0;
$ok = static function (string $label, bool $pass) use (&$fail): void {
  echo ($pass ? 'ok' : 'not ok') . ' - ' . $label . "\n";
  if (!$pass) {
    $fail++;
  }
};

$store = \Drupal::service('gs_dam.store');
$sha = hash('sha256', 'dam-upsert-editorial-' . bin2hex(random_bytes(4)));
$base = [
  'sha256' => $sha,
  'checksum_kind' => 'sha256',
  'path' => 'cms/data/dam-test/original.png',
  'remote_url' => '',
  'kind' => 'image',
  'mime' => 'image/png',
  'bytes' => 12,
  'width' => 2,
  'height' => 2,
  'domains' => ['globalstatus.app'],
  'section' => 'landing',
  'feature' => 'globe',
  'tags' => ['hero'],
  'alt' => 'Scan alt',
  'credit' => 'Scan credit',
  'source' => 'scan-source',
  'license' => 'scan-license',
  'visibility' => 'public',
  'usage' => [],
  'memorial' => FALSE,
  'county_only' => FALSE,
  'focal_x' => 50,
  'focal_y' => 50,
  'storage' => 'local',
];

$created = $store->upsert($base);
$row = $store->load($created['id']);
$ok('new asset stores the scan credit', ($row['credit'] ?? '') === 'Scan credit');

\Drupal::database()->update('gs_dam_asset')->fields([
  'credit' => 'Editor credit',
  'alt' => 'Editor alt',
  'license' => 'Editor license',
  'source' => 'Editor source',
  'section' => 'wiki',
  'feature' => 'editor-feature',
])->condition('id', $created['id'])->execute();

$rescan = $base;
$rescan['path'] = 'cms/data/dam-test/duplicate.png';
$rescan['credit'] = 'Generated credit';
$rescan['alt'] = 'Generated alt';
$rescan['license'] = 'Generated license';
$rescan['source'] = 'generated-source';
$rescan['section'] = 'landing';
$rescan['feature'] = 'generated-feature';
$store->upsert($rescan);
$after = $store->load($created['id']);
$ok('rescan keeps editorial credit, alt, license, source, and section', ($after['credit'] ?? '') === 'Editor credit' && ($after['alt'] ?? '') === 'Editor alt' && ($after['license'] ?? '') === 'Editor license' && ($after['source'] ?? '') === 'Editor source' && ($after['section'] ?? '') === 'wiki');
$ok('rescan keeps the canonical path when a duplicate file is scanned', ($after['path'] ?? '') === 'cms/data/dam-test/original.png');
$aliases = array_column($store->aliases($created['id']), 'path');
$ok('duplicate path is stored as an alias', in_array('cms/data/dam-test/duplicate.png', $aliases, TRUE));

$empty = $base;
$empty['sha256'] = hash('sha256', 'dam-upsert-empty-' . $sha);
$empty['credit'] = '';
$empty['alt'] = '';
$empty['license'] = '';
$empty['source'] = '';
$empty['section'] = '';
$emptyId = $store->upsert($empty)['id'];
$fill = $empty;
$fill['credit'] = 'Filled credit';
$fill['alt'] = 'Filled alt';
$fill['license'] = 'Filled license';
$fill['source'] = 'filled-source';
$fill['section'] = 'news';
$store->upsert($fill);
$filled = $store->load($emptyId);
$ok('rescan fills editorial fields that were empty', ($filled['credit'] ?? '') === 'Filled credit' && ($filled['alt'] ?? '') === 'Filled alt' && ($filled['section'] ?? '') === 'news');

\Drupal::database()->delete('gs_dam_alias')->condition('asset_id', [$created['id'], $emptyId], 'IN')->execute();
\Drupal::database()->delete('gs_dam_asset')->condition('id', [$created['id'], $emptyId], 'IN')->execute();

echo $fail ? "$fail failed\n" : "all passed\n";
exit($fail ? 1 : 0);
