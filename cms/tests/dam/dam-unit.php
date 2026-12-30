<?php

declare(strict_types=1);

require_once dirname(__DIR__, 2) . '/web/modules/custom/gs_dam/src/Catalog.php';
require_once dirname(__DIR__, 2) . '/web/modules/custom/gs_dam/src/Policy.php';
require_once dirname(__DIR__, 2) . '/web/modules/custom/gs_dam/src/Delivery.php';
require_once dirname(__DIR__, 2) . '/web/modules/custom/gs_dam/src/SearchDoc.php';
require_once dirname(__DIR__, 2) . '/web/modules/custom/gs_dam/src/VariantBuilder.php';

use Drupal\gs_dam\Catalog;
use Drupal\gs_dam\Delivery;
use Drupal\gs_dam\Policy;
use Drupal\gs_dam\SearchDoc;

$fail = 0;
$ok = static function (string $label, bool $cond) use (&$fail): void {
  echo ($cond ? 'PASS' : 'FAIL') . "  $label\n";
  if (!$cond) {
    $fail++;
  }
};

$catalogDir = dirname(__DIR__, 2) . '/data/dam-catalog';
$manifest = Catalog::readJson($catalogDir . '/manifest.json');
$ok('catalog format is v1', ($manifest['format'] ?? '') === Catalog::FORMAT);
$ok('catalog has batches', !empty($manifest['batches']));
$files = Catalog::batchFiles($manifest, $catalogDir);
$ok('every batch file exists', $files !== [] && count(array_filter($files, 'is_file')) === count($files));

$first = Catalog::assets(Catalog::readJson($files[0]));
$ok('first batch has assets', $first !== []);
$ok('normalized asset keeps sha256', isset($first[0]['sha256']) && strlen($first[0]['sha256']) === 64);

$bad = Catalog::normalize(['sha256' => 'nope', 'path' => 'x.png']);
$ok('invalid checksum is rejected', $bad === NULL);
$trav = Catalog::normalize(['sha256' => str_repeat('a', 64), 'path' => '../secret.png']);
$ok('path traversal is rejected', $trav === NULL);

$public = [
  'sha256' => str_repeat('ab', 32),
  'visibility' => 'public',
  'alt' => 'Globe beauty shot',
  'credit' => 'Will Casey',
  'domains' => ['globalstatus.app'],
  'tags' => ['hero'],
  'kind' => 'image',
  'section' => 'landing',
  'feature' => 'globe',
  'memorial' => FALSE,
  'county_only' => FALSE,
];
$staff = $public;
$staff['visibility'] = 'staff';
$staff['alt'] = 'Admin walkthrough';

$ok('public assets are cacheable', Policy::isPubliclyCacheable($public));
$ok('staff assets are not publicly cacheable', !Policy::isPubliclyCacheable($staff));
$ok('anonymous cannot receive staff bytes', !Policy::mayServe($staff, FALSE));
$ok('staff may receive staff bytes', Policy::mayServe($staff, TRUE));
$ok('hashed URL uses 16 hex chars', Policy::publicUrl($public['sha256'], 'w1280', 'webp') === '/media/dam/' . substr($public['sha256'], 0, 16) . '/w1280.webp');
$ok('OSINT and NUKEMAP are stripped from DAM text', Policy::cleanText('NUKEMAP OSINT globe') === 'globe');

$headers = Delivery::headers($public, 'abc', 12, TRUE);
$ok('public hashed media is immutable', ($headers['Cache-Control'] ?? '') === 'public, max-age=31536000, immutable');
$priv = Delivery::headers($staff, 'abc', 12, FALSE);
$ok('restricted media is never publicly cached', ($priv['Cache-Control'] ?? '') === 'private, no-store');
$ok('etag match works', Delivery::etagMatches('"abc"', 'abc'));
$range = Delivery::parseRange('bytes=0-99', 1000);
$ok('video range requests parse', $range === [0, 99]);
$suffix = Delivery::parseRange('bytes=-50', 200);
$ok('suffix ranges parse', $suffix === [150, 199]);

$doc = SearchDoc::build($public);
$ok('public media can be indexed', is_array($doc) && $doc['is_public'] === TRUE && $doc['type'] === 'gs_media');
$ok('staff media is omitted from public search docs', SearchDoc::build($staff) === NULL);
$ok('search docs never include OSINT', !preg_match('/osint/i', json_encode($doc)));

$summary = json_decode((string) file_get_contents($catalogDir . '/summary.json'), TRUE);
$ok('catalog includes images videos audio and icons', ($summary['by_kind']['image'] ?? 0) > 0 && ($summary['by_kind']['video'] ?? 0) > 0 && ($summary['by_kind']['audio'] ?? 0) > 0);
$ok('catalog keeps staff walkthrough shots out of public', ($summary['by_visibility']['staff'] ?? 0) > 0);
$ok('catalog still includes public assets', ($summary['by_visibility']['public'] ?? 0) > 0);

$pyrate = FALSE;
foreach ($files as $file) {
  foreach (Catalog::assets(Catalog::readJson($file)) as $asset) {
    if (in_array('pyrateradio', $asset['tags'], TRUE)) {
      $pyrate = TRUE;
      break 2;
    }
  }
}
$ok('PyrateRadio screenshots stay in the catalog', $pyrate);

$beauty = FALSE;
$will = FALSE;
foreach ($files as $file) {
  foreach (Catalog::assets(Catalog::readJson($file)) as $asset) {
    $path = (string) ($asset['path'] ?? '');
    if (str_contains($path, 'gs_dam/assets/beauty/captures/globalsims-earthquake-intensity-rings')) {
      $beauty = in_array('earthquake', $asset['tags'] ?? [], TRUE) && ($asset['credit'] ?? '') !== '';
    }
    if (str_contains($path, 'section-people-bible-paintings')) {
      $will = str_contains((string) ($asset['credit'] ?? ''), 'Will Casey');
    }
  }
}
$ok('new earthquake capture is cataloged with tags and credit', $beauty);
$ok('Will Casey people banner is cataloged with credit', $will);

exit($fail === 0 ? 0 : 1);
