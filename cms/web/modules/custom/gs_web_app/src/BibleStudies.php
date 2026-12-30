<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\Cache;
use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\File\FileExists;
use Drupal\Core\File\FileSystemInterface;

/**
 * Bible study cards for globalbiblehistory.app, kept in Drupal.
 *
 * This first part adds the content type and the guided salvation study,
 * "What Must I Do to Be Saved". Later study cards use the same content type.
 *
 * Each published gs_wv_bstudy node is one card and page, editable at
 * /admin/content?type=gs_wv_bstudy. The bundled seed is only the fallback
 * before the import has run and for missing wording or pictures.
 */
final class BibleStudies {

  public const BUNDLE = 'gs_wv_bstudy';
  public const STATE = 'gs_web_app.bible_studies_seeded';
  public const WORDING = 'bible-studies-wording';
  public const PICTURE = 'field_wvb_picture';
  private const CID = 'gs_web_app:bible_studies';
  private const DIR = 'public://gs/bible-studies';
  private const IMPORTED = 'gs_web_app.bible_studies_imported';
  private const HASHES = 'gs_web_app.bible_studies_seed_hash';

  public const FIELDS = [
    'id' => 'field_wvb_id',
    'category' => 'field_wvb_category',
    'group' => 'field_wvb_group',
    'sub' => 'field_wvb_sub',
    'order' => 'field_wvb_weight',
    'desc' => 'field_wvb_desc',
    'credit' => 'field_wvb_credit',
    'intro' => 'field_wvb_intro',
    'passages' => 'field_wvb_passages',
    'meaning' => 'field_wvb_meaning',
    'view1' => 'field_wvb_view1',
    'view2' => 'field_wvb_view2',
    'timeline' => 'field_wvb_timeline',
    'places' => 'field_wvb_places',
    'route' => 'field_wvb_route',
    'notes' => 'field_wvb_notes',
    'sources' => 'field_wvb_sources',
    'labels' => 'field_wvb_labels',
  ];

  private const CARD = ['id', 'title', 'category', 'group', 'sub', 'desc', 'order', 'picture'];

  private static function path(): string {
    return \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/seed/bible_studies/';
  }

  public static function seed(): array {
    $file = DRUPAL_ROOT . '/' . self::path() . 'studies.json';
    $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
    return is_array($doc) ? $doc : ['labels' => [], 'studies' => []];
  }

  public static function validId(string $id): bool {
    return (bool) preg_match('/^[a-z0-9][a-z0-9_-]{0,80}$/', $id);
  }

  public static function labels(string $text): array {
    $out = [];
    foreach (preg_split('/\R/u', $text) ?: [] as $line) {
      if (preg_match('/^\s*([a-z0-9_]+)\s*=\s*(.+?)\s*$/u', $line, $m)) {
        $out[$m[1]] = $m[2];
      }
    }
    return $out;
  }

  /**
   * Builds the document. With $cms NULL the seed is served as the fallback.
   *
   * Once imported, only CMS items are served and their text is used as is.
   */
  public static function compose(array $seed, ?array $cms): array {
    $labels = (array) ($seed['labels'] ?? []);
    $byId = array_column((array) ($seed['studies'] ?? []), NULL, 'id');
    $items = [];
    foreach ($cms ?? array_values($byId) as $row) {
      $id = trim((string) ($row['id'] ?? ''));
      if ($id === self::WORDING) {
        $labels = self::labels((string) ($row['labels'] ?? '')) + $labels;
        continue;
      }
      $cat = trim((string) ($row['category'] ?? ''));
      if (!self::validId($id) || !self::validId($cat) || isset($items[$id])) {
        continue;
      }
      $item = ['title' => (string) ($row['title'] ?? $id)];
      foreach (array_keys(self::FIELDS) as $k) {
        if ($k !== 'labels' && ($row[$k] ?? '') !== '' && $row[$k] !== NULL) {
          $item[$k] = $k === 'order' ? (int) $row[$k] : trim((string) $row[$k]);
        }
      }
      $item['order'] ??= 0;
      $pic = (string) ($row['picture'] ?? '');
      if ($pic === '' && isset($byId[$id]['picture'])) {
        $pic = (string) $byId[$id]['picture'];
        $item['credit'] = (string) ($byId[$id]['credit'] ?? '');
      }
      $item['picture'] = $pic;
      $items[$id] = $item;
    }
    uasort($items, static fn ($a, $b) => [$a['order'], $a['title']] <=> [$b['order'], $b['title']]);
    return ['source' => $cms === NULL ? 'fallback' : 'cms', 'labels' => $labels, 'studies' => $items];
  }

  /**
   * The short list handed to the page.
   */
  public static function cards(array $doc): array {
    $keep = array_flip(self::CARD);
    return ['source' => $doc['source'], 'url' => '/app/bible-studies.json', 'labels' => $doc['labels'], 'studies' => array_values(array_map(static fn ($s) => array_intersect_key($s, $keep), $doc['studies']))];
  }

  public static function build(): array {
    $cache = \Drupal::cache('data');
    if ($hit = $cache->get(self::CID)) {
      return $hit->data;
    }
    $seed = self::seed();
    foreach ($seed['studies'] as &$s) {
      $s['picture'] = !empty($s['picture']) ? base_path() . self::path() . $s['picture'] : '';
    }
    unset($s);
    $etm = \Drupal::entityTypeManager();
    $ready = \Drupal::state()->get(self::STATE, FALSE) && $etm->getStorage('node_type')->load(self::BUNDLE) && \Drupal::database()->schema()->tableExists('node__field_wvb_id');
    $rows = NULL;
    if ($ready) {
      $rows = [];
      $nodes = $etm->getStorage('node');
      $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', self::BUNDLE)->condition('status', 1)->sort('nid')->execute();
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
          $row['picture'] = self::shippedPicture((string) $file->getFileUri(), $row['picture']);
        }
        $rows[] = $row;
      }
    }
    $doc = self::compose($seed, $rows);
    $cache->set(self::CID, $doc, CacheBackendInterface::CACHE_PERMANENT, self::tags());
    return $doc;
  }

  /**
   * Seeded pictures are copied to public://gs/bible-studies on the files volume.
   * While the stored copy is still the committed seed picture, or is missing,
   * serve the committed file from the module. An editor's replacement keeps
   * its public file URL.
   */
  private static function shippedPicture(string $uri, string $url): string {
    if (!str_starts_with($uri, self::DIR . '/')) {
      return $url;
    }
    $name = basename($uri);
    $module = \Drupal::service('extension.list.module')->getPath('gs_web_app');
    $seed = DRUPAL_ROOT . '/' . $module . '/seed/bible_studies/img/' . $name;
    if (!is_file($seed)) {
      return $url;
    }
    $copy = \Drupal::service('file_system')->realpath($uri);
    if (is_string($copy) && is_file($copy) && hash_file('sha256', $copy) !== hash_file('sha256', $seed)) {
      return $url;
    }
    return base_path() . $module . '/seed/bible_studies/img/' . $name;
  }

  /**
   * Hash of the seeded values of one item, pictures included.
   */
  public static function seedHash(array $s): string {
    $values = ['title' => (string) ($s['title'] ?? '')];
    foreach (self::FIELDS as $k => $f) {
      $values[$k] = $k === 'order' ? (string) (int) ($s[$k] ?? 0) : str_replace("\r\n", "\n", trim((string) ($s[$k] ?? '')));
    }
    $src = !empty($s['picture']) ? DRUPAL_ROOT . '/' . self::path() . $s['picture'] : '';
    $values['picture'] = $src !== '' && is_file($src) ? hash_file('sha256', $src) : '';
    return hash('sha256', (string) json_encode($values, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
  }

  /**
   * Hash of the values a stored item has now, in the same shape as seedHash().
   */
  public static function nodeHash(object $node): string {
    $values = ['title' => (string) $node->label()];
    foreach (self::FIELDS as $k => $f) {
      $v = $node->hasField($f) ? (string) $node->get($f)->value : '';
      $values[$k] = $k === 'order' ? (string) (int) $v : str_replace("\r\n", "\n", trim($v));
    }
    $file = $node->hasField(self::PICTURE) ? $node->get(self::PICTURE)->entity : NULL;
    $path = $file ? \Drupal::service('file_system')->realpath($file->getFileUri()) : FALSE;
    $values['picture'] = is_string($path) && is_file($path) ? hash_file('sha256', $path) : '';
    return hash('sha256', (string) json_encode($values, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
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
    BibleStudyCardsConfig::installConfig();
    // Config stays aligned on every site; only the content import is scoped.
    if (!ImportScope::wanted(ImportScope::BIBLE_HISTORY)) {
      return 'Bible studies content skipped on this domain site.';
    }
    $seed = self::seed();
    if (empty($seed['studies'])) {
      return 'Bible studies seed file is missing.';
    }
    $wording = [];
    foreach ($seed['labels'] as $k => $v) {
      $wording[] = "$k = $v";
    }
    $list = array_merge([['id' => self::WORDING, 'title' => 'Bible study cards: shared wording', 'category' => 'settings', 'order' => 0, 'labels' => implode("\n", $wording)]], $seed['studies']);
    $etm = \Drupal::entityTypeManager();
    $done = \Drupal::keyValue(self::IMPORTED);
    $hashes = \Drupal::keyValue(self::HASHES);
    $nodes = $etm->getStorage('node');
    $fs = \Drupal::service('file_system');
    $log = \Drupal::logger('gs_web_app');
    $dir = self::DIR;
    $fs->prepareDirectory($dir, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
    $count = 0;
    $skipped = 0;
    foreach ($list as $s) {
      $id = (string) $s['id'];
      $existing = $nodes->loadByProperties(['type' => self::BUNDLE, 'field_wvb_id' => $id]);
      if ($done->get($id)) {
        // Imported before. Report items an editor has changed or deleted.
        $node = reset($existing);
        if (!$node) {
          $log->notice('Bible study @id was deleted by an editor; the seed does not bring it back.', ['@id' => $id]);
          $skipped++;
        }
        elseif (($stored = $hashes->get($id)) !== NULL && $id !== self::WORDING && self::nodeHash($node) !== $stored) {
          $log->notice('Bible study @id was edited by an editor; the seed leaves it alone.', ['@id' => $id]);
          $skipped++;
        }
        continue;
      }
      if ($existing) {
        $log->notice('Bible study @id already exists; the seed leaves it alone.', ['@id' => $id]);
        $skipped++;
        $done->set($id, TRUE);
        continue;
      }
      $values = ['type' => self::BUNDLE, 'title' => $s['title'], 'uid' => 1, 'status' => 1, 'promote' => 0];
      foreach (self::FIELDS as $k => $f) {
        if (($s[$k] ?? '') !== '') {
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
      $hashes->set($id, self::nodeHash($node));
      $done->set($id, TRUE);
      $count++;
    }
    // Offer newly added wording to editors without changing wording they have.
    foreach ($nodes->loadByProperties(['type' => self::BUNDLE, self::FIELDS['id'] => self::WORDING]) as $node) {
      $text = rtrim((string) $node->get(self::FIELDS['labels'])->value);
      $missing = array_diff_key($seed['labels'], self::labels($text));
      if ($missing) {
        $add = [];
        foreach ($missing as $k => $v) {
          $add[] = "$k = $v";
        }
        $node->set(self::FIELDS['labels'], ltrim($text . "\n" . implode("\n", $add)));
        $node->save();
      }
    }
    \Drupal::state()->set(self::STATE, TRUE);
    Cache::invalidateTags(self::tags());
    return "Bible studies: imported {$count} items, {$skipped} left to editors.";
  }

}
