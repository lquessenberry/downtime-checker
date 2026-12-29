<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\Cache;
use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Config\FileStorage;
use Drupal\Core\File\FileExists;
use Drupal\Core\File\FileSystemInterface;

/**
 * Scripture Connections, the cross-reference chart on globalbiblehistory.app.
 *
 * The card, wording, colors, prophecy pairs and dataset are one published
 * gs_wv_xref node, editable at /admin/content?type=gs_wv_xref. The bundled
 * seed is only the fallback before the import has run and for empty values.
 */
final class ScriptureConnections {

  public const BUNDLE = 'gs_wv_xref';
  public const STATE = 'gs_web_app.scripture_connections_seeded';
  private const CID = 'gs_web_app:scripture_connections';
  private const DIR = 'public://gs/scripture-connections';

  public const FIELDS = [
    'summary' => 'field_wvx_summary',
    'category' => 'field_wvx_category',
    'sub' => 'field_wvx_sub',
    'position' => 'field_wvx_weight',
    'heading' => 'field_wvx_heading',
    'tagline' => 'field_wvx_tagline',
    'search' => 'field_wvx_search',
    'fAll' => 'field_wvx_f_all',
    'fOtNt' => 'field_wvx_f_otnt',
    'fProphecy' => 'field_wvx_f_proph',
    'fBook' => 'field_wvx_f_book',
    'defaultBook' => 'field_wvx_def_book',
    'hover' => 'field_wvx_hover',
    'hint' => 'field_wvx_hint',
    'legend' => 'field_wvx_legend',
    'legendLow' => 'field_wvx_legend_lo',
    'legendHigh' => 'field_wvx_legend_hi',
    'strength' => 'field_wvx_strength',
    'palette' => 'field_wvx_palette',
    'highlight' => 'field_wvx_hilite',
    'bars' => 'field_wvx_bars',
    'note' => 'field_wvx_note',
    'labels' => 'field_wvx_labels',
    'stops' => 'field_wvx_stops',
    'prophecies' => 'field_wvx_proph',
  ];

  public const FILES = [
    'picture' => 'field_wvx_picture',
    'dataset' => 'field_wvx_dataset',
    'kjv' => 'field_wvx_kjv',
  ];

  private static function path(): string {
    return \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/seed/scripture_connections/';
  }

  public static function seed(): array {
    $file = DRUPAL_ROOT . '/' . self::path() . 'tool.json';
    $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
    return is_array($doc) ? $doc : [];
  }

  /**
   * Parses "key = text" lines.
   */
  public static function labels(string $text): array {
    $out = [];
    foreach (preg_split('/\R/u', $text) ?: [] as $line) {
      if (preg_match('/^\s*([a-z0-9_]+)\s*=\s*(.+?)\s*$/', $line, $m)) {
        $out[$m[1]] = $m[2];
      }
    }
    return $out;
  }

  public static function lines(string $text): array {
    return array_values(array_filter(array_map('trim', preg_split('/\R/u', $text) ?: []), 'strlen'));
  }

  /**
   * Merges CMS values over the fallback seed. CMS values always win.
   */
  public static function compose(array $seed, array $cms, string $source): array {
    $get = static function (string $k) use ($seed, $cms) {
      $v = $cms[$k] ?? '';
      return ($v === '' || $v === NULL) ? ($seed[$k] ?? '') : $v;
    };
    $labels = self::labels((string) ($seed['labels'] ?? ''));
    if (!empty($cms['labels'])) {
      $labels = self::labels((string) $cms['labels']) + $labels;
    }
    $palette = array_values(array_filter(array_map([WebsiteViewCatalog::class, 'color'], explode(',', (string) $get('palette')))));
    if (count($palette) < 2) {
      $palette = array_values(array_filter(array_map([WebsiteViewCatalog::class, 'color'], explode(',', (string) ($seed['palette'] ?? '')))));
    }
    $title = (string) $get('title');
    $doc = [
      'source' => $source,
      'id' => (string) $seed['id'],
      'title' => $title,
      'heading' => (string) (($cms['heading'] ?? '') !== '' ? $cms['heading'] : ($source === 'cms' ? $title : $get('heading'))),
      'position' => max(0, (int) $get('position')),
      'palette' => array_slice($palette, 0, 10),
      'labels' => $labels,
      'stops' => self::lines((string) $get('stops')),
      'prophecies' => self::lines((string) $get('prophecies')),
    ];
    foreach (['highlight', 'bars'] as $k) {
      $doc[$k] = WebsiteViewCatalog::color($get($k)) ?: WebsiteViewCatalog::color($seed[$k] ?? '');
    }
    foreach (array_merge(array_keys(self::FIELDS), array_keys(self::FILES)) as $k) {
      if (!array_key_exists($k, $doc)) {
        $doc[$k] = (string) $get($k);
      }
    }
    if (!preg_match('/^[a-z0-9][a-z0-9_-]*$/', $doc['category'])) {
      $doc['category'] = (string) $seed['category'];
    }
    return $doc;
  }

  /**
   * The settings handed to the page, or NULL when an editor hid the tool.
   */
  public static function build(): ?array {
    $cache = \Drupal::cache('data');
    if ($hit = $cache->get(self::CID)) {
      return $hit->data ?: NULL;
    }
    $seed = self::seed();
    if (!$seed) {
      return NULL;
    }
    foreach (self::FILES as $k => $f) {
      $seed[$k] = !empty($seed[$k]) ? base_path() . self::path() . $seed[$k] : '';
    }
    $etm = \Drupal::entityTypeManager();
    $seeded = (bool) \Drupal::state()->get(self::STATE, FALSE);
    $doc = NULL;
    $ready = $seeded && $etm->getStorage('node_type')->load(self::BUNDLE) && \Drupal::database()->schema()->tableExists('node__field_wvx_summary');
    if (!$ready) {
      $doc = self::compose($seed, [], 'fallback');
    }
    else {
      $nodes = $etm->getStorage('node');
      $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', self::BUNDLE)->condition('status', 1)->sort('nid')->range(0, 1)->execute();
      if ($node = $ids ? $nodes->load(reset($ids)) : NULL) {
        $cms = ['title' => (string) $node->label()];
        foreach (self::FIELDS as $k => $f) {
          if ($node->hasField($f)) {
            $cms[$k] = trim((string) $node->get($f)->value);
          }
        }
        $cms['position'] = (string) (int) ($cms['position'] ?? 0);
        foreach (self::FILES as $k => $f) {
          $file = $node->hasField($f) ? $node->get($f)->entity : NULL;
          if ($file) {
            $uri = (string) $file->getFileUri();
            $url = \Drupal::service('file_url_generator')->generateString($uri);
            $cms[$k] = preg_match('#^https?://[^/]+(/sites/.+)$#', $url, $m) ? $m[1] : $url;
            if ($k === 'picture') {
              $cms[$k] = self::shippedPicture($uri, $cms[$k]);
            }
          }
        }
        $doc = self::compose($seed, $cms, 'cms');
      }
    }
    $cache->set(self::CID, $doc ?? FALSE, CacheBackendInterface::CACHE_PERMANENT, self::tags());
    return $doc;
  }


  /**
   * The seeded chart picture is copied to public://gs/scripture-connections,
   * which is on the files volume. Serve the module copy when that file is the
   * shipped picture or the volume copy is missing, so stage and prod do not
   * depend on dev's volume. An editor replacement stays on its public URL.
   */
  private static function shippedPicture(string $uri, string $url): string {
    if (!str_starts_with($uri, 'public://gs/scripture-connections/')) {
      return $url;
    }
    $name = basename($uri);
    $seed = DRUPAL_ROOT . '/' . self::path() . $name;
    if (!is_file($seed)) {
      return $url;
    }
    $public = \Drupal::service('file_system')->realpath($uri);
    if (is_string($public) && is_file($public) && hash_file('sha256', $public) !== hash_file('sha256', $seed)) {
      return $url;
    }
    return '/' . ltrim(self::path(), '/') . $name;
  }

  public static function tags(): array {
    return [self::CID, 'node_list:' . self::BUNDLE];
  }

  /**
   * Creates missing config and imports the starting item once.
   *
   * After that, edits, unpublishing and deletion by editors are kept.
   */
  public static function install(): string {
    $source = new FileStorage(DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/config/install');
    $etm = \Drupal::entityTypeManager();
    $manager = \Drupal::service('config.manager');
    foreach (['node.type.' . self::BUNDLE, 'field.storage.node.field_wvx_', 'field.field.node.' . self::BUNDLE . '.', 'core.entity_form_display.node.' . self::BUNDLE . '.'] as $prefix) {
      foreach ($source->listAll($prefix) as $name) {
        $storage = $etm->getStorage($manager->getEntityTypeIdByName($name));
        $data = $source->read($name);
        if (!$storage->load($data['id'] ?? $data['type'])) {
          $storage->createFromStorageRecord($data)->save();
        }
      }
    }
    \Drupal::service('entity_field.manager')->clearCachedFieldDefinitions();
    if (\Drupal::state()->get(self::STATE, FALSE)) {
      return 'Scripture Connections was imported before.';
    }
    $seed = self::seed();
    if (!$seed) {
      return 'Scripture Connections seed file is missing.';
    }
    $nodes = $etm->getStorage('node');
    $message = 'Scripture Connections already exists.';
    if (!$nodes->getQuery()->accessCheck(FALSE)->condition('type', self::BUNDLE)->count()->execute()) {
      $values = ['type' => self::BUNDLE, 'title' => $seed['title'], 'uid' => 1, 'status' => 1, 'promote' => 0];
      foreach (self::FIELDS as $k => $f) {
        if (($seed[$k] ?? '') !== '') {
          $values[$f] = $seed[$k];
        }
      }
      foreach (self::FILES as $k => $f) {
        $src = !empty($seed[$k]) ? DRUPAL_ROOT . '/' . self::path() . $seed[$k] : '';
        if ($src !== '' && is_file($src)) {
          $dir = self::DIR;
          $fs = \Drupal::service('file_system');
          $fs->prepareDirectory($dir, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
          $file = $etm->getStorage('file')->create(['uri' => $fs->copy($src, $dir . '/' . $seed[$k], FileExists::Replace), 'uid' => 1, 'status' => 1]);
          $file->save();
          $values[$f] = ['target_id' => $file->id()] + ($k === 'picture' ? ['alt' => $seed['title']] : []);
        }
      }
      $nodes->create($values)->save();
      $message = 'Scripture Connections imported.';
    }
    \Drupal::state()->set(self::STATE, TRUE);
    Cache::invalidateTags(self::tags());
    return $message;
  }

}
