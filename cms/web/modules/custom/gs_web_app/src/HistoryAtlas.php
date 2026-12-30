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
  public const KINDS = ['item', 'entry', 'section', 'category', 'era', 'layer', 'viewpoint', 'register', 'settings'];
  public const HIDEABLE = ['item', 'entry', 'viewpoint'];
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
  public static function compose(array $seed, ?array $cms, string $site, ?array $imported = NULL): array {
    $byId = [];
    foreach ((array) ($seed['items'] ?? []) as $row) {
      if (($row['site'] ?? '') === $site) {
        $byId[$row['id']] = $row;
      }
    }
    $items = [];
    $rows = $cms ?? array_values($byId);
    if ($cms !== NULL && $imported !== NULL) {
      // Seed rows that have not been imported yet still use the fallback.
      foreach ($byId as $id => $row) {
        if (!isset($imported[$site . ':' . $id])) {
          $rows[] = $row;
        }
      }
    }
    foreach ($rows as $row) {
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
      if (!isset($items[$id]) && in_array($row['kind'] ?? '', self::HIDEABLE, TRUE)) {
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
      foreach (array_chunk(array_values($ids), 200) as $chunk) {
        foreach ($nodes->loadMultiple($chunk) as $node) {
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
        $nodes->resetCache($chunk);
      }
    }
    $doc = self::compose($seed, $rows, $site, $rows === NULL ? NULL : \Drupal::keyValue('gs_web_app.history_atlas_imported')->getAll());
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
  public static function install(?int $limit = NULL, ?int &$left = NULL): string {
    $left = 0;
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
    $seen = $done->getAll();
    foreach ($seed['items'] as $s) {
      $key = $s['site'] . ':' . $s['id'];
      if (isset($seen[$key])) {
        continue;
      }
      if ($limit !== NULL && $count >= $limit) {
        $left++;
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
        $node = $nodes->create($values);
        $node->save();
        \Drupal::keyValue(self::HASHES)->set($key, self::seedHash($s));
        $count++;
        if ($count % 100 === 0) {
          $nodes->resetCache();
        }
      }
      $done->set($key, TRUE);
    }
    \Drupal::state()->set(self::STATE, TRUE);
    Cache::invalidateTags(self::tags());
    return "History atlas: imported {$count} items.";
  }

  /**
   * Runs the import in steps for post updates.
   */
  public static function installBatch(array &$sandbox): string {
    $left = 0;
    $message = self::install(250, $left);
    $sandbox['total'] ??= max(1, $left + 250);
    $sandbox['#finished'] = $left ? max(0.01, 1 - $left / $sandbox['total']) : 1;
    return $message;
  }

  /**
   * Applies seed revisions to items that were imported earlier.
   *
   * Each entity has a stored hash of the values it was seeded with. The
   * revision is applied only while the stored values still match that hash,
   * so edits made by editors are kept. Skipped entities are logged. Running
   * it again changes nothing.
   */
  public static function applySeedUpdates(string $file): string {
    $path = DRUPAL_ROOT . '/' . self::path() . $file;
    $previous = is_file($path) ? json_decode((string) file_get_contents($path), TRUE) : [];
    $previous = is_array($previous) ? $previous : [];
    self::rememberSeedHashes($previous);
    $store = \Drupal::keyValue(self::HASHES);
    $seed = [];
    foreach (self::seed()['items'] ?? [] as $s) {
      $seed[$s['site'] . ':' . $s['id']] = $s;
    }
    $nodes = \Drupal::entityTypeManager()->getStorage('node');
    $changed = 0;
    $skipped = [];
    foreach ($previous as $key => $fields) {
      [$site, $id] = explode(':', (string) $key, 2);
      if (!isset($seed[$key]) || !is_array($fields)) {
        continue;
      }
      $target = self::seedHash($seed[$key]);
      $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', self::BUNDLE)->condition(self::FIELDS['site'], $site)->condition(self::FIELDS['id'], $id)->execute();
      foreach ($nodes->loadMultiple($ids) as $node) {
        $current = self::nodeHash($node);
        if ($current === $target) {
          $store->set($key, $target);
          continue;
        }
        $recorded = $store->get($key);
        if ($recorded === NULL || $current !== $recorded) {
          $skipped[] = $key;
          continue;
        }
        $node->setTitle($seed[$key]['title']);
        foreach ($fields as $field => $before) {
          if (isset(self::FIELDS[$field]) && $field !== 'site' && $field !== 'id') {
            $node->set(self::FIELDS[$field], $seed[$key][$field] ?? '');
          }
        }
        $node->save();
        $store->set($key, self::nodeHash($node));
        $changed++;
      }
    }
    if ($skipped) {
      \Drupal::logger('gs_web_app')->notice('History atlas seed revision skipped for @count edited items: @keys', ['@count' => count($skipped), '@keys' => implode(', ', $skipped)]);
    }
    if ($changed) {
      Cache::invalidateTags(self::tags());
    }
    return "History atlas: updated {$changed} revised items; skipped " . count($skipped) . ' edited items.';
  }

  private const HASHES = 'gs_web_app.history_atlas_seed_hash';
  private const SOURCES = 'sources.json';

  /**
   * Hash of the seed values of one item, used to detect editor changes.
   */
  public static function seedHash(array $row): string {
    $values = ['title' => trim((string) ($row['title'] ?? ''))];
    foreach (array_keys(self::FIELDS) as $k) {
      $values[$k] = trim((string) ($row[$k] ?? ''));
    }
    $values['picture'] = trim((string) ($row['picture'] ?? ''));
    ksort($values);
    return hash('sha256', json_encode($values, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
  }

  /**
   * Hash of the values currently stored on a history node.
   */
  public static function nodeHash($node): string {
    $row = ['title' => $node->getTitle()];
    foreach (self::FIELDS as $k => $f) {
      $row[$k] = $node->hasField($f) ? (string) $node->get($f)->value : '';
    }
    $file = $node->hasField(self::PICTURE) ? $node->get(self::PICTURE)->entity : NULL;
    $row['picture'] = $file ? 'img/' . $file->getFilename() : '';
    return self::seedHash($row);
  }

  /**
   * Records the hash of the seeded values for imported items that have none.
   *
   * Items imported before hashes were stored are matched against the seed as
   * it was before the first revision ($previous), against the current seed and
   * against the seed as it stood after each earlier batch. A revised item whose
   * stored values exactly equal one of those seeded versions has not been
   * edited, so its recorded hash is corrected to match it.
   */
  public static function rememberSeedHashes(array $previous = []): int {
    $store = \Drupal::keyValue(self::HASHES);
    $known = $store->getAll();
    $nodes = \Drupal::entityTypeManager()->getStorage('node');
    $count = 0;
    foreach (self::seed()['items'] ?? [] as $s) {
      $key = $s['site'] . ':' . $s['id'];
      if (isset($known[$key]) && !isset($previous[$key])) {
        continue;
      }
      $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', self::BUNDLE)->condition(self::FIELDS['site'], $s['site'])->condition(self::FIELDS['id'], $s['id'])->execute();
      $node = $ids ? $nodes->load(reset($ids)) : NULL;
      if (!$node) {
        continue;
      }
      $before = $s;
      foreach ((array) ($previous[$key] ?? []) as $field => $value) {
        $before[$field] = $value;
      }
      $knownSeeds = [self::seedHash($before), self::seedHash($s)];
      foreach ([self::snapshot('us-seed-base.json'), self::batchOneSnapshot(), self::jacksonSnapshot(), self::moneySnapshot()] as $snapshot) {
        if (isset($snapshot[$key])) {
          $knownSeeds[] = self::seedHash($snapshot[$key]);
        }
      }
      $current = self::nodeHash($node);
      if (isset($known[$key])) {
        // Already recorded: only correct it when the item is untouched seed.
        if ($known[$key] !== $current && in_array($current, $knownSeeds, TRUE)) {
          $store->set($key, $current);
          $count++;
        }
        continue;
      }
      if (in_array($current, $knownSeeds, TRUE)) {
        $store->set($key, $current);
      }
      else {
        // Edited before hashes existed: remember the earlier seed hash so the
        // difference is detected and the editor's version is kept.
        $store->set($key, self::seedHash($before));
      }
      $count++;
    }
    return $count;
  }

  /**
   * Copies source records into options as separate keys.
   *
   * sources.json maps "site:id" to a list of records, each with source_url,
   * rights and catalog_id. They are written as source_url, rights and
   * catalog_id lines in options, numbered from 2 when an item has more than
   * one source. Body text is not changed.
   */
  public static function sourceOptions(array $records): string {
    $lines = [];
    $n = 0;
    foreach ($records as $r) {
      $n++;
      $suffix = $n > 1 ? '_' . $n : '';
      foreach (['source_url', 'rights', 'catalog_id'] as $k) {
        if (!empty($r[$k])) {
          $lines[] = $k . $suffix . ' = ' . trim((string) $r[$k]);
        }
      }
    }
    return implode("\n", $lines);
  }

  public static function sources(): array {
    $file = DRUPAL_ROOT . '/' . self::path() . self::SOURCES;
    $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
    return is_array($doc) ? $doc : [];
  }

  /**
   * Adds or refreshes the separate source fields on seeded items.
   *
   * An item is changed only while its stored hash matches the hash recorded
   * when it was seeded, so editor changes are kept. Skipped items are logged.
   */
  public static function applySources(): string {
    self::rememberSeedHashes();
    $store = \Drupal::keyValue(self::HASHES);
    $nodes = \Drupal::entityTypeManager()->getStorage('node');
    $seed = [];
    foreach (self::seed()['items'] ?? [] as $s) {
      $seed[$s['site'] . ':' . $s['id']] = $s;
    }
    $changed = 0;
    $skipped = [];
    foreach (self::sources() as $key => $records) {
      if (!isset($seed[$key]) || !is_array($records)) {
        continue;
      }
      [$site, $id] = explode(':', (string) $key, 2);
      $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', self::BUNDLE)->condition(self::FIELDS['site'], $site)->condition(self::FIELDS['id'], $id)->execute();
      foreach ($nodes->loadMultiple($ids) as $node) {
        $want = trim((string) ($seed[$key]['options'] ?? ''));
        $storedOptions = trim((string) $node->get(self::FIELDS['options'])->value);
        if ($storedOptions === $want) {
          $store->set($key, self::nodeHash($node));
          continue;
        }
        $recorded = $store->get($key);
        if ($recorded === NULL || self::nodeHash($node) !== $recorded) {
          $skipped[] = $key;
          continue;
        }
        $node->set(self::FIELDS['options'], $want);
        $node->save();
        $store->set($key, self::nodeHash($node));
        $changed++;
      }
    }
    if ($skipped) {
      \Drupal::logger('gs_web_app')->notice('History atlas source fields skipped for @count edited items: @keys', ['@count' => count($skipped), '@keys' => implode(', ', $skipped)]);
    }
    if ($changed) {
      Cache::invalidateTags(self::tags());
    }
    return "History atlas: source fields set on {$changed} items; skipped " . count($skipped) . ' edited items.';
  }

  /**
   * Seed rows from a snapshot file, keyed by site and id.
   */
  private static function snapshot(string $file): array {
    static $cache = [];
    if (!isset($cache[$file])) {
      $path = DRUPAL_ROOT . '/' . self::path() . $file;
      $doc = is_file($path) ? json_decode((string) file_get_contents($path), TRUE) : NULL;
      $cache[$file] = [];
      foreach ((array) ($doc['items'] ?? []) as $row) {
        $cache[$file][$row['site'] . ':' . $row['id']] = $row;
      }
    }
    return $cache[$file];
  }

  /**
   * Seed rows as they were after the Money & Banking in America batch.
   */
  private static function moneySnapshot(): array {
    static $rows = NULL;
    if ($rows === NULL) {
      $file = DRUPAL_ROOT . '/' . self::path() . 'us-seed-money.json';
      $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
      $rows = [];
      foreach ((array) ($doc['items'] ?? []) as $row) {
        $rows[$row['site'] . ':' . $row['id']] = $row;
      }
    }
    return $rows;
  }

  /**
   * Seed rows as they were after the Andrew Jackson batch.
   */
  private static function jacksonSnapshot(): array {
    static $rows = NULL;
    if ($rows === NULL) {
      $file = DRUPAL_ROOT . '/' . self::path() . 'us-seed-jackson.json';
      $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
      $rows = [];
      foreach ((array) ($doc['items'] ?? []) as $row) {
        $rows[$row['site'] . ':' . $row['id']] = $row;
      }
    }
    return $rows;
  }

  /**
   * Seed rows as they were after the first Library of Congress batch.
   */
  private static function batchOneSnapshot(): array {
    static $rows = NULL;
    if ($rows === NULL) {
      $file = DRUPAL_ROOT . '/' . self::path() . 'us-seed-batch1.json';
      $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
      $rows = [];
      foreach ((array) ($doc['items'] ?? []) as $row) {
        $rows[$row['site'] . ':' . $row['id']] = $row;
      }
    }
    return $rows;
  }

}
