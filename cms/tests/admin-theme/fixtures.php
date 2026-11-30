<?php

/**
 * @file
 * Test fixtures for the admin-theme suite (local throwaway site only).
 *
 * Run: vendor/bin/drush php:script tests/admin-theme/fixtures.php
 * Creates a few icon media items (PNG drawn with GD, brand colors) so the
 * media library grid and widget have something to show. Idempotent.
 */

use Drupal\file\Entity\File;
use Drupal\media\Entity\Media;

$existing = \Drupal::entityQuery('media')->accessCheck(FALSE)->condition('name', 'GS fixture', 'STARTS_WITH')->count()->execute();
if ($existing) {
  echo "fixtures present ($existing)\n";
  return;
}
$colors = [
  'Signal' => [126, 200, 255],
  'Pulse' => [61, 255, 154],
  'Alarm' => [255, 77, 77],
  'Amber' => [255, 176, 32],
  'Ember' => [255, 122, 58],
  'Lime' => [212, 224, 106],
  'Mist' => [154, 168, 178],
  'Night' => [20, 48, 68],
];
$dir = 'public://gs-fixtures';
\Drupal::service('file_system')->prepareDirectory($dir, 1);
foreach ($colors as $name => [$r, $g, $b]) {
  $im = imagecreatetruecolor(256, 256);
  imagefill($im, 0, 0, imagecolorallocate($im, 7, 11, 16));
  imagefilledellipse($im, 128, 128, 180, 180, imagecolorallocate($im, 16, 40, 58));
  imagesetthickness($im, 10);
  imageellipse($im, 128, 128, 180, 180, imagecolorallocate($im, $r, $g, $b));
  imageline($im, 40, 128, 216, 128, imagecolorallocate($im, $r, $g, $b));
  ob_start();
  imagepng($im);
  $png = ob_get_clean();
  $uri = \Drupal::service('file_system')->saveData($png, "$dir/" . strtolower($name) . '.png', 1);
  $file = File::create(['uri' => $uri, 'status' => 1]);
  $file->save();
  Media::create([
    'bundle' => 'gs_icon',
    'name' => "GS fixture $name",
    'field_media_image' => ['target_id' => $file->id(), 'alt' => "$name test icon"],
    'status' => 1,
  ])->save();
}
echo "created " . count($colors) . " media\n";
