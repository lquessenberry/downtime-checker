<?php

/**
 * @file
 * Verifies the Secret Rapture? category seed, SDC structure, hash guard, and rules.
 *
 * Run: php cms/web/modules/custom/gs_web_app/tests/verify-secret-rapture.php
 */

declare(strict_types=1);

use Drupal\gs_web_app\SecretRapture;

$dir = dirname(__DIR__);
require_once $dir . '/src/SecretRapture.php';

$check = static function (bool $ok, string $msg): void {
  if (!$ok) {
    fwrite(STDERR, "FAILED: $msg\n");
    exit(1);
  }
};

$seed = json_decode((string) file_get_contents($dir . '/seed/secret_rapture/studies.json'), TRUE);
$check(is_array($seed) && count($seed['studies'] ?? []) === 6, 'six secret rapture studies');
$check(($seed['category']['id'] ?? '') === 'secret-rapture', 'category id');

foreach (['gbh-secret-rapture.component.yml', 'gbh-secret-rapture.twig', 'gbh-secret-rapture.css', 'gbh-secret-rapture.js'] as $f) {
  $check(is_file($dir . '/components/gbh-secret-rapture/' . $f), "SDC file $f");
}

$css = (string) file_get_contents($dir . '/components/gbh-secret-rapture/gbh-secret-rapture.css');
$check(!str_contains($css, '!important'), 'no !important in CSS');
$check(str_contains($css, 'var(--gbh-words-of-christ, #f54040)'), 'words_of_christ_color fallback');

$libs = (string) file_get_contents($dir . '/gs_web_app.libraries.yml');
$check(str_contains($libs, 'gbh_secret_rapture:'), 'library declared');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.routing.yml'), '/app/secret-rapture.json'), 'route declared');
$check(str_contains((string) file_get_contents($dir . '/gs_web_app.post_update.php'), 'gs_web_app_post_update_secret_rapture'), 'post_update declared');

$rawSeed = (string) file_get_contents($dir . '/seed/secret_rapture/studies.json');
$check(!preg_match('/youtu\.be|youtube\.com|hovind|will casey|state-of-the-dead/i', $rawSeed), 'no video links, no Kent Hovind, no owner name, no cross-link to state-of-the-dead');
$check(str_contains($rawSeed, '{{'), 'red-letter markers present');
$check(str_contains($rawSeed, 'flood') && str_contains($rawSeed, 'took them all away'), 'Noah flood context for one taken');
$check(str_contains($rawSeed, 'thief in the night') && str_contains($rawSeed, 'unexpected'), 'thief in the night unexpectedness');

foreach ($seed['studies'] as $s) {
  $pic = $dir . '/seed/secret_rapture/img/' . ($s['picture'] ?? '');
  $check(is_file($pic) && filesize($pic) > 10000, 'image exists: ' . ($s['picture'] ?? ''));
}

$fallback = SecretRapture::compose($seed, NULL, '/modules/custom/gs_web_app/seed/secret_rapture/img');
$check($fallback['source'] === 'fallback' && count($fallback['studies']) === 6, 'fallback compose');

$vals1 = SecretRapture::seedFieldValues($seed['studies'][0]);
$h1 = SecretRapture::contentHash($vals1);
$vals2 = $vals1;
$vals2['title'] = 'Editor Changed Title';
$h2 = SecretRapture::contentHash($vals2);
$check($h1 !== $h2, 'hash detects editor edits');

$cms = SecretRapture::compose($seed, [$vals2], '/modules/custom/gs_web_app/seed/secret_rapture/img');
$check($cms['source'] === 'cms' && $cms['studies'][$vals2['id']]['title'] === 'Editor Changed Title', 'CMS wins over seed');

echo "Secret Rapture PHP test PASSED.\n";
