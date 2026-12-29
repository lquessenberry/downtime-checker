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
