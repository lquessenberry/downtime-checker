<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\Cache;
use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Config\FileStorage;
use Drupal\Core\File\FileExists;
use Drupal\Core\File\FileSystemInterface;

/**
 * Wars, map layers, sections and placement for the two history sites.
 *
 * Each published gs_wv_hist node is one item, editable at
 * /admin/content?type=gs_wv_hist. The bundled seed is only the fallback
 * before the import has run and for missing pictures.
 */
final class HistoryAtlas {

  public const BUNDLE = 'gs_wv_hist';
  public const STATE = 'gs_web_app.history_atlas_seeded';
  public const PICTURE = 'field_wvh_picture';
  public const SITES = ['globalhistory', 'globalwarhistory'];
  public const KINDS = ['item', 'section', 'category', 'register', 'settings'];
  private const CID = 'gs_web_app:history_atlas';
  private const DIR = 'public://gs/history-atlas';

  public const FIELDS = [
    'site' => 'field_wvh_site',
    'id' => 'field_wvh_id',
    'kind' => 'field_wvh_kind',
    'category' => 'field_wvh_category',
    'countries' => 'field_wvh_countries',
    'date' => 'field_wvh_date',
    'start' => 'field_wvh_start',
    'end' => 'field_wvh_end',
    'weight' => 'field_wvh_weight',
    'parent' => 'field_wvh_parent',
    'related' => 'field_wvh_related',
    'location' => 'field_wvh_location',
    'summary' => 'field_wvh_summary',
    'details' => 'field_wvh_details',
    'timeline' => 'field_wvh_timeline',
    'involvement' => 'field_wvh_involvement',
    'globe' => 'field_wvh_globe',
    'options' => 'field_wvh_options',
    'credit' => 'field_wvh_credit',
  ];

  private static function path(): string {
    return \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/seed/history_atlas/';
  }

  public static function seed(): array {
    $file = DRUPAL_ROOT . '/' . self::path() . 'atlas.json';
    $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
    return is_array($doc) ? $doc : ['items' => []];
  }

  public static function validId(string $id): bool {
    return (bool) preg_match('/^[a-z0-9][a-z0-9_-]{0,120}$/', $id);
  }

  /**
   * Builds one site's document. With $cms NULL the seed is the fallback.
   *
   * Once imported, only CMS items are served. Seeded items that editors
   * unpublished or deleted are listed as hidden.
   */
  public static function compose(array $seed, ?array $cms, string $site): array {
    $byId = [];
    foreach ((array) ($seed['items'] ?? []) as $row) {
      if (($row['site'] ?? '') === $site) {
        $byId[$row['id']] = $row;
      }
    }
    $items = [];
    foreach ($cms ?? array_values($byId) as $row) {
      $id = trim((string) ($row['id'] ?? ''));
      $kind = trim((string) ($row['kind'] ?? ''));
      if (trim((string) ($row['site'] ?? '')) !== $site || !self::validId($id) || !in_array($kind, self::KINDS, TRUE) || isset($items[$id])) {
        continue;
      }
      $item = ['title' => (string) ($row['title'] ?? $id)];
      foreach (array_keys(self::FIELDS) as $k) {
        if ($k !== 'site' && isset($row[$k]) && $row[$k] !== '') {
          $item[$k] = $k === 'weight' ? (int) $row[$k] : trim((string) $row[$k]);
        }
      }
      $item['weight'] ??= 0;
      $pic = (string) ($row['picture'] ?? '');
      if ($pic === '' && !empty($byId[$id]['picture'])) {
        $pic = (string) $byId[$id]['picture'];
      }
      if ($pic !== '') {
        $item['picture'] = $pic;
      }
      $items[$id] = $item;
    }
    $hidden = [];
    foreach ($byId as $id => $row) {
      if (!isset($items[$id]) && ($row['kind'] ?? '') === 'item') {
        $hidden[] = (string) $id;
      }
    }
    return ['source' => $cms === NULL ? 'fallback' : 'cms', 'site' => $site, 'items' => array_values($items), 'hidden' => $hidden];
  }

  public static function build(string $site): array {
    $cache = \Drupal::cache('data');
    $cid = self::CID . ':' . $site;
    if ($hit = $cache->get($cid)) {
      return $hit->data;
    }
    $seed = self::seed();
    foreach ($seed['items'] as &$s) {
      if (!empty($s['picture'])) {
        $s['picture'] = base_path() . self::path() . $s['picture'];
      }
    }
    unset($s);
    $etm = \Drupal::entityTypeManager();
    $ready = \Drupal::state()->get(self::STATE, FALSE) && $etm->getStorage('node_type')->load(self::BUNDLE) && \Drupal::database()->schema()->tableExists('node__field_wvh_id');
    $rows = NULL;
    if ($ready) {
      $rows = [];
      $nodes = $etm->getStorage('node');
      $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', self::BUNDLE)->condition('status', 1)->condition(self::FIELDS['site'], $site)->sort('nid')->execute();
      foreach ($nodes->loadMultiple($ids) as $node) {
        $row = ['title' => (string) $node->label()];
        foreach (self::FIELDS as $k => $f) {
          if ($node->hasField($f)) {
            $row[$k] = trim((string) $node->get($f)->value);
          }
        }
        $file = $node->hasField(self::PICTURE) ? $node->get(self::PICTURE)->entity : NULL;
        if ($file) {
          $url = \Drupal::service('file_url_generator')->generateString($file->getFileUri());
          $row['picture'] = preg_match('#^https?://[^/]+(/sites/.+)$#', $url, $m) ? $m[1] : $url;
        }
        $rows[] = $row;
      }
    }
    $doc = self::compose($seed, $rows, $site);
    $cache->set($cid, $doc, CacheBackendInterface::CACHE_PERMANENT, self::tags());
    return $doc;
  }

  public static function tags(): array {
    return [self::CID, 'node_list:' . self::BUNDLE];
  }

  /**
   * Creates missing config and imports each starting item once.
   *
   * Imported IDs are remembered, so edits and deletions by editors are kept.
   */
  public static function install(): string {
    $source = new FileStorage(DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/config/install');
    $etm = \Drupal::entityTypeManager();
    $manager = \Drupal::service('config.manager');
    foreach (['node.type.' . self::BUNDLE, 'field.storage.node.field_wvh_', 'field.field.node.' . self::BUNDLE . '.', 'core.entity_form_display.node.' . self::BUNDLE . '.'] as $prefix) {
      foreach ($source->listAll($prefix) as $name) {
        $storage = $etm->getStorage($manager->getEntityTypeIdByName($name));
        $data = $source->read($name);
        if (!$storage->load($data['id'] ?? $data['type'])) {
          $storage->createFromStorageRecord($data)->save();
        }
      }
    }
    \Drupal::service('entity_field.manager')->clearCachedFieldDefinitions();
    $seed = self::seed();
    if (empty($seed['items'])) {
      return 'History atlas seed file is missing.';
    }
    $done = \Drupal::keyValue('gs_web_app.history_atlas_imported');
    $nodes = $etm->getStorage('node');
    $fs = \Drupal::service('file_system');
    $dir = self::DIR;
    $fs->prepareDirectory($dir, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
    $count = 0;
    foreach ($seed['items'] as $s) {
      $key = $s['site'] . ':' . $s['id'];
      if ($done->get($key)) {
        continue;
      }
      if (!$nodes->getQuery()->accessCheck(FALSE)->condition('type', self::BUNDLE)->condition(self::FIELDS['site'], $s['site'])->condition(self::FIELDS['id'], $s['id'])->count()->execute()) {
        $values = ['type' => self::BUNDLE, 'title' => $s['title'], 'uid' => 1, 'status' => 1, 'promote' => 0];
        foreach (self::FIELDS as $k => $f) {
          if (isset($s[$k]) && $s[$k] !== '') {
            $values[$f] = $s[$k];
          }
        }
        $src = !empty($s['picture']) ? DRUPAL_ROOT . '/' . self::path() . $s['picture'] : '';
        if ($src !== '' && is_file($src)) {
          $file = $etm->getStorage('file')->create(['uri' => $fs->copy($src, $dir . '/' . basename($src), FileExists::Replace), 'uid' => 1, 'status' => 1]);
          $file->save();
          $values[self::PICTURE] = ['target_id' => $file->id(), 'alt' => $s['title']];
        }
        $nodes->create($values)->save();
        $count++;
      }
      $done->set($key, TRUE);
    }
    \Drupal::state()->set(self::STATE, TRUE);
    Cache::invalidateTags(self::tags());
    return "History atlas: imported {$count} items.";
  }

}
