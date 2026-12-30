<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\Cache;
use Drupal\Core\File\FileExists;
use Drupal\Core\File\FileSystemInterface;
use Drupal\Core\Site\Settings;

/**
 * Imports seed/globalstatus into Drupal content once.
 *
 * Every imported key is remembered, so items editors change or delete are
 * never overwritten or brought back, and an interrupted import resumes.
 */
final class WebsiteViewSeeder {

  private const DIR = 'public://gs/website-view';

  public static function seed(string $base): array {
    $file = $base . '/seed/globalstatus/catalog.json';
    $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
    return (is_array($doc) ? $doc : []) + ['categories' => [], 'layers' => []];
  }

  /**
   * Other brands' own per-domain sites do not need this catalog.
   */
  public static function wanted(): bool {
    return (bool) Settings::get('gs_apps_control_plane', TRUE) || strtolower((string) Settings::get('gs_app_domain', 'globalstatus.app')) === 'globalstatus.app';
  }

  public static function run(): string {
    $etm = \Drupal::entityTypeManager();
    if (!self::wanted()) {
      return 'Website View content skipped on this domain site.';
    }
    if (!$etm->getStorage('node_type')->load(WebsiteViewCatalog::BUNDLE) || !$etm->getStorage('taxonomy_vocabulary')->load(WebsiteViewCatalog::VOCAB)) {
      return 'Website View content types are missing.';
    }
    $base = DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app');
    $seed = self::seed($base);
    $img = $base . '/seed/globalstatus/img/';
    $dir = self::DIR;
    \Drupal::service('file_system')->prepareDirectory($dir, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
    $done = \Drupal::keyValue('gs_web_app.seeded');
    $have = $done->getAll();
    $read = \Drupal::service('gs_core.field_reader');
    $db = \Drupal::database();
    $terms = $etm->getStorage('taxonomy_term');
    $nodes = $etm->getStorage('node');
    $counts = ['categories' => 0, 'layers' => 0];

    $config = \Drupal::configFactory()->getEditable(WebsiteViewCatalog::CONFIG);
    if (!isset($have['default'])) {
      $media = self::picture($img . 'overview.webp', 'overview', 'Global Status overview');
      if ($media && !(string) $config->get('default_picture')) {
        $config->set('default_picture', $media->uuid())->save();
      }
      $done->set('default', TRUE);
    }

    $tkeys = $read->single('taxonomy_term', 'field_wv_key');
    $tids = [];
    foreach ($seed['categories'] as $i => $c) {
      $id = 'c:' . $c['id'];
      $tid = array_search($c['id'], $tkeys, TRUE);
      if ($tid === FALSE && !isset($have[$id])) {
        $media = self::picture($img . $c['id'] . '.webp', 'category-' . $c['id'], $c['title']);
        $term = $terms->create([
          'vid' => WebsiteViewCatalog::VOCAB, 'name' => $c['title'], 'weight' => $i, 'status' => 1,
          'description' => ['value' => $c['desc'], 'format' => 'plain_text'],
          'field_wv_key' => $c['id'], 'field_wv_icon' => $c['icon'], 'field_wv_color' => $c['color'],
          'field_wv_first' => $c['first'], 'field_wv_optional' => !empty($c['optional']),
          'field_wv_picture' => $media ? $media->id() : NULL,
        ]);
        $term->save();
        $tid = (int) $term->id();
        $counts['categories']++;
      }
      if (!isset($have[$id])) {
        $done->set($id, TRUE);
      }
      if ($tid !== FALSE) {
        $tids[$c['id']] = (int) $tid;
      }
    }

    $nkeys = array_flip(array_map('strval', $db->select('node__field_wv_key', 'k')->fields('k', ['entity_id', 'field_wv_key_value'])->condition('k.bundle', WebsiteViewCatalog::BUNDLE)->execute()->fetchAllKeyed()));
    $globe = $db->select('node__field_machine_name', 'm')->fields('m', ['field_machine_name_value', 'entity_id'])->condition('m.bundle', 'gs_layer')->execute()->fetchAllKeyed();

    $batch = NULL;
    $n = 0;
    foreach ($seed['layers'] as $i => $l) {
      $id = 'l:' . $l['id'];
      if (isset($have[$id]) || !isset($tids[$l['group']])) {
        continue;
      }
      // Small transactions keep SQLite imports quick on modest machines.
      $batch ??= $db->startTransaction();
      if (!isset($nkeys[$l['id']])) {
        $media = self::picture($img . 'layers/' . $l['img'] . '.webp', 'layer-' . $l['img'], $l['name']);
        $nodes->create([
          'type' => WebsiteViewCatalog::BUNDLE, 'title' => mb_substr($l['name'], 0, 255), 'uid' => 1, 'status' => 1, 'promote' => 0,
          'field_wv_key' => $l['id'], 'field_wv_category' => $tids[$l['group']],
          'field_wv_sub' => $l['sub'] !== '' ? $l['sub'] : NULL, 'field_wv_summary' => $l['desc'],
          'field_wv_picture' => $media ? $media->id() : NULL,
          'field_wv_live' => !empty($l['live']), 'field_wv_featured' => !empty($l['featured']),
          'field_wv_weight' => !empty($l['featured']) ? (int) $l['featured'] : 100 + $i * 10,
          'field_wv_kind' => $l['attr'],
          'field_wv_source' => isset($globe[$l['id']]) ? (int) $globe[$l['id']] : NULL,
          'field_wv_data' => isset($l['reg']) ? json_encode($l['reg'], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) : NULL,
        ])->save();
        $counts['layers']++;
      }
      $done->set($id, TRUE);
      if (++$n % 40 === 0) {
        unset($batch);
        $batch = NULL;
        foreach (['node', 'media', 'file'] as $type) {
          $etm->getStorage($type)->resetCache();
        }
        $nodes = $etm->getStorage('node');
        gc_collect_cycles();
      }
    }
    unset($batch);

    \Drupal::state()->set(WebsiteViewCatalog::STATE_SEEDED, TRUE);
    Cache::invalidateTags([WebsiteViewCatalog::CACHE_TAG]);
    \Drupal::service('gs_core.export_scheduler')->markDirty();
    return "Website View: imported {$counts['categories']} categories and {$counts['layers']} layers.";
  }

  /**
   * Card pictures replaced in the seed => SHA-256 of the picture first shipped.
   */
  public const REPLACED = [
    'c:health' => '5ba924cd675e8cb7e898b5f672052ae0b7962d50cd9549cce6231c85dbd15ccc',
    'l:cp-fracking-cavern-field-etzel' => 'c5dbc0a13dc679831eb04634f1b010e9f769db6e186b2ab4efec7c4f48d25e34',
    'l:cp-global-waste-to-energy-plants' => 'b4b4c89c5f2fc0a10fd722a7b75f638f3b7b37ccac8f0b0930440c400d90d94d',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-h-rfi' => '5e5e3e064f95008e7f729af25c9a7e784b5f1584ff57ad70bfc70d07ee4530d8',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-aft-v-rfi' => 'ea510e88a237ba4e1930bf1e1d80d76043304884668105c188577b612ac3ba40',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-h-rfi' => '70e64740a362836a844faa6e6984a85b44660cf2d6e12f4979f0191491ccaf24',
    'l:gibs-smap-l1-passive-enhanced-brightness-temp-fore-v-rfi' => '41110188862d0151279c37707a5dae6788f44ff654f6c46a31a412553605cb10',
    'l:gibs-smap-l3-passive-day-soil-moisture' => 'a4bbdaa59f3d25ee92eb18839e2f24d28b36cff40565bd17d508da4d309db447',
    'l:gibs-smap-l3-passive-enhanced-day-soil-moisture' => '4a4cb6425ba49ecdb7d792f8702e6083af263ca1dff49c879a492f3f09bce7c4',
    'l:nc-tropical-cyclone-observed-track' => '322e25ae88e896de1e978de328714734c0845ed410f93e6d70d928cf2eb262d9',
    'l:usgs-1-0-week' => '602354b35acbc52c7fa6cce4bd9cfd7e06eb90c17f054f2bcb54b94fc5eb774a',
    'l:usgs-2-5-month' => '02a3b624110b984f1925255b088f09fec8fcddba638483aca80482f377ecff5c',
    'l:usgs-4-5-month' => 'ef526c25419b6063a8fd104a9a3229b48c9d9a64ff045b2cc741874d980fe13c',
    'l:usgs-4-5-week' => '9a2f7247ea74e65f7821d351ded6c2bb04cd3ed3de8ddbc65352a745035609b6',
    'c:livecams' => 'e54b274c391d26fc63e2796b80127b8e8fe371aad29ada91a351d85082b2bcd7',
  ];

  /**
   * Refreshes stored copies of replaced seed pictures.
   *
   * A copy is replaced only while the card still uses the seeded file and that
   * file is byte-for-byte the one first shipped. Anything an editor changed or
   * removed is left alone and logged.
   */
  public static function refreshPictures(): string {
    if (!self::wanted() || !\Drupal::state()->get(WebsiteViewCatalog::STATE_SEEDED, FALSE)) {
      return 'Website View pictures: nothing to refresh on this site.';
    }
    $etm = \Drupal::entityTypeManager();
    $fs = \Drupal::service('file_system');
    $log = \Drupal::logger('gs_web_app');
    $img = DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/seed/globalstatus/img/';
    $n = ['updated' => 0, 'current' => 0, 'skipped' => 0];
    $skip = static function (string $key, string $why) use ($log, &$n): void {
      $n['skipped']++;
      $log->notice('Skipped refreshing the Website View picture for @key: @why.', ['@key' => $key, '@why' => $why]);
    };
    foreach (self::REPLACED as $key => $old) {
      [$kind, $id] = explode(':', $key, 2);
      $src = $img . ($kind === 'c' ? '' : 'layers/') . $id . '.webp';
      $uri = self::DIR . '/' . ($kind === 'c' ? 'category-' : 'layer-') . $id . '.webp';
      $found = $kind === 'c'
        ? $etm->getStorage('taxonomy_term')->loadByProperties(['vid' => WebsiteViewCatalog::VOCAB, 'field_wv_key' => $id])
        : $etm->getStorage('node')->loadByProperties(['type' => WebsiteViewCatalog::BUNDLE, 'field_wv_key' => $id]);
      $entity = reset($found);
      if (!$entity) {
        $skip($key, 'the card was removed');
        continue;
      }
      $media = $entity->get('field_wv_picture')->entity;
      $file = $media ? $media->get('field_media_gs_image')->entity : NULL;
      if (!$file || $file->getFileUri() !== $uri) {
        $skip($key, 'an editor changed or removed the picture');
        continue;
      }
      $path = $fs->realpath($uri);
      if (!is_file($src) || !is_string($path) || !is_file($path)) {
        $skip($key, 'the image file is missing');
        continue;
      }
      $now = hash_file('sha256', $path);
      if ($now === hash_file('sha256', $src)) {
        $n['current']++;
        continue;
      }
      if ($now !== $old) {
        $skip($key, 'the stored image was edited');
        continue;
      }
      $fs->copy($src, $uri, FileExists::Replace);
      clearstatcache(TRUE, $path);
      $file->setSize(filesize($path));
      $file->save();
      if (function_exists('image_path_flush')) {
        image_path_flush($uri);
      }
      $size = getimagesize($path);
      if ($size) {
        $media->get('field_media_gs_image')->width = $size[0];
        $media->get('field_media_gs_image')->height = $size[1];
        $media->save();
      }
      $n['updated']++;
    }
    Cache::invalidateTags([WebsiteViewCatalog::CACHE_TAG]);
    \Drupal::service('gs_core.export_scheduler')->markDirty();
    return "Website View pictures: {$n['updated']} refreshed, {$n['current']} already current, {$n['skipped']} skipped.";
  }

  private static function picture(string $src, string $name, string $alt) {
    if (!is_file($src)) {
      return NULL;
    }
    $uri = \Drupal::service('file_system')->copy($src, self::DIR . '/' . $name . '.webp', FileExists::Replace);
    $file = \Drupal::entityTypeManager()->getStorage('file')->create(['uri' => $uri, 'uid' => 1, 'status' => 1]);
    $file->save();
    $media = \Drupal::entityTypeManager()->getStorage('media')->create([
      'bundle' => 'gs_image', 'name' => mb_substr('Website View: ' . $alt, 0, 255), 'uid' => 1, 'status' => 1,
      'field_media_gs_image' => ['target_id' => $file->id(), 'alt' => mb_substr($alt, 0, 255)],
    ]);
    $media->save();
    return $media;
  }

}
