<?php

/**
 * Prints every landing tour beat as JSON for scripts/bake-landing-views.mjs.
 * Run from cms/:  php scripts/dump-landing-beats.php
 */

declare(strict_types=1);

$loader = require __DIR__ . '/../vendor/autoload.php';
$loader->addPsr4('Drupal\\gs_marketing\\', __DIR__ . '/../web/modules/custom/gs_marketing/src');

use Drupal\gs_marketing\Landing;

$out = [];
foreach (['global-status', 'nuclear', 'live-map'] as $slug) {
  $out[$slug] = array_map(static function (array $f): array {
    $f['key'] = Landing::beatKey($f);
    return $f;
  }, Landing::tour($slug));
}
echo json_encode($out, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), "\n";
