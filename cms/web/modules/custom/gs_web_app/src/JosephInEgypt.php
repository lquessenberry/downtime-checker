<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\Cache;
use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\File\FileExists;
use Drupal\Core\File\FileSystemInterface;

/**
 * Study loader for "Joseph in Egypt: From the Pit to the Palace".
 *
 * One published gs_wv_bstudy node (category "joseph-in-egypt") holds the study.
 * Its steps, with the study text, are stored as JSON in the Timeline field,
 * and the map stops as JSON in the Places field. The seed import is idempotent
 * and hash-guarded, so changes made by editors are never overwritten.
 */
final class JosephInEgypt {

  public const BUNDLE = 'gs_wv_bstudy';
  public const CATEGORY = 'joseph-in-egypt';
  public const ID = 'joseph-in-egypt-pit-to-palace';
  public const STATE = 'gs_web_app.joseph_in_egypt_seeded';
  public const HASHES = 'gs_web_app.joseph_in_egypt_seed_hash';
  public const PICTURE = 'field_wvb_picture';
  public const LIBRARY = 'gs_web_app/gbh_joseph_in_egypt';
  private const CID = 'gs_web_app:joseph_in_egypt';
  private const DIR = 'public://gs/joseph-in-egypt';

  public const FIELDS = [
    'id' => 'field_wvb_id',
    'category' => 'field_wvb_category',
    'sub' => 'field_wvb_sub',
    'desc' => 'field_wvb_desc',
    'credit' => 'field_wvb_credit',
    'intro' => 'field_wvb_intro',
    'timeline' => 'field_wvb_timeline',
    'places' => 'field_wvb_places',
    'sources' => 'field_wvb_sources',
  ];

  /**
   * Returns the directory containing the study seed data.
   */
  private static function path(): string {
    return \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/seed/joseph_in_egypt/';
  }

  /**
   * Loads the study seed data.
   */
  public static function seed(): array {
    $file = DRUPAL_ROOT . '/' . self::path() . 'study.json';
    $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
    return is_array($doc) && isset($doc['study']) ? $doc['study'] : [];
  }

  /**
   * Maps the seed study into the field values saved on its node.
   */
  public static function seedFieldValues(array $s): array {
    $json = static fn ($v) => json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    return [
      'id' => self::ID,
      'title' => trim((string) ($s['title'] ?? '')),
      'category' => self::CATEGORY,
      'sub' => trim((string) ($s['sub'] ?? '')),
      'desc' => trim((string) ($s['desc'] ?? '')),
      'credit' => trim((string) ($s['credit'] ?? '')),
      'intro' => trim((string) ($s['intro'] ?? '')),
      'timeline' => $json([
        'steps' => $s['steps'] ?? [],
        'route' => $s['route'] ?? [],
        'introNote' => $s['introNote'] ?? '',
        'sourceNote' => $s['sourceNote'] ?? '',
      ]),
      'places' => $json($s['places'] ?? []),
      'sources' => trim((string) ($s['sources'] ?? '')),
    ];
  }

  /**
   * Computes a deterministic hash of the seeded text fields.
   */
  public static function contentHash(array $values): string {
    $norm = [];
    foreach (['title', 'sub', 'desc', 'credit', 'intro', 'timeline', 'places', 'sources'] as $k) {
      $norm[$k] = trim((string) ($values[$k] ?? ''));
    }
    return hash('sha256', json_encode($norm, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
  }

  /**
   * Builds the study document from the CMS node, or from the seed as fallback.
   */
  public static function build(): array {
    $cache = \Drupal::cache()->get(self::CID);
    if ($cache && is_array($cache->data)) {
      return $cache->data;
    }
    $seed = self::seed();
    $row = $seed;
    $source = 'fallback';
    if (\Drupal::state()->get(self::STATE, FALSE) && \Drupal::entityTypeManager()->getStorage('node_type')->load(self::BUNDLE)) {
      $cms = self::loadFromCms();
      if ($cms !== NULL) {
        $row = $cms;
        $source = 'cms';
      }
    }
    $doc = ['source' => $source, 'study' => self::normalize($row, $seed)];
    \Drupal::cache()->set(self::CID, $doc, CacheBackendInterface::CACHE_PERMANENT, ['node_list:' . self::BUNDLE]);
    return $doc;
  }

  /**
   * Turns a seed or CMS row into the document sent to the page.
   */
  private static function normalize(array $row, array $seed): array {
    if (isset($row['steps'])) {
      $steps = (array) $row['steps'];
      $route = (array) ($row['route'] ?? []);
      $introNote = (string) ($row['introNote'] ?? '');
      $sourceNote = (string) ($row['sourceNote'] ?? '');
      $places = (array) ($row['places'] ?? []);
    }
    else {
      $t = json_decode((string) ($row['timeline'] ?? ''), TRUE);
      $t = is_array($t) ? $t : [];
      $steps = (array) ($t['steps'] ?? $seed['steps'] ?? []);
      $route = (array) ($t['route'] ?? $seed['route'] ?? []);
      $introNote = (string) ($t['introNote'] ?? $seed['introNote'] ?? '');
      $sourceNote = (string) ($t['sourceNote'] ?? $seed['sourceNote'] ?? '');
      $p = json_decode((string) ($row['places'] ?? ''), TRUE);
      $places = is_array($p) ? $p : (array) ($seed['places'] ?? []);
    }
    $pic = trim((string) ($row['picture'] ?? ''));
    if ($pic === '') {
      $pic = (string) ($seed['picture'] ?? '');
    }
    return [
      'id' => self::ID,
      'title' => trim((string) ($row['title'] ?? $seed['title'] ?? '')),
      'sub' => trim((string) ($row['sub'] ?? '')),
      'desc' => trim((string) ($row['desc'] ?? '')),
      'credit' => trim((string) ($row['credit'] ?? '')),
      'intro' => trim((string) ($row['intro'] ?? '')),
      'introNote' => $introNote,
      'sourceNote' => $sourceNote,
      'picture' => $pic,
      'steps' => array_values($steps),
      'places' => array_values($places),
      'route' => array_values($route),
      'sources' => trim((string) ($row['sources'] ?? '')),
      'category' => 'bible-era-1',
    ];
  }

  /**
   * Loads the study node from CMS content.
   */
  private static function loadFromCms(): ?array {
    $storage = \Drupal::entityTypeManager()->getStorage('node');
    $nids = $storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('type', self::BUNDLE)
      ->condition('field_wvb_id', self::ID)
      ->range(0, 1)
      ->execute();
    if (!$nids) {
      return NULL;
    }
    $node = $storage->load(reset($nids));
    if (!$node || !$node->isPublished()) {
      return NULL;
    }
    $row = ['title' => (string) $node->label()];
    foreach (self::FIELDS as $k => $field) {
      if ($node->hasField($field) && !$node->get($field)->isEmpty()) {
        $row[$k] = $node->get($field)->value;
      }
    }
    if ($node->hasField(self::PICTURE) && !$node->get(self::PICTURE)->isEmpty()) {
      $file = $node->get(self::PICTURE)->entity;
      if ($file) {
        $url = \Drupal::service('file_url_generator')->generateString($file->getFileUri());
        $row['picture'] = preg_match('#^https?://[^/]+(/sites/.+)$#', $url, $m) ? $m[1] : $url;
      }
    }
    return $row;
  }

  /**
   * Returns a hash of the node's current content.
   */
  private static function currentHash($node): string {
    $vals = ['title' => (string) $node->label()];
    foreach (self::FIELDS as $k => $field) {
      $vals[$k] = ($node->hasField($field) && !$node->get($field)->isEmpty()) ? $node->get($field)->value : '';
    }
    return self::contentHash($vals);
  }

  /**
   * Copies the study picture and returns its file identifier.
   */
  private static function copyPicture(string $picture): ?int {
    $name = basename($picture);
    if ($name === '' || !preg_match('/^[a-z0-9-]+\.(webp|jpg|png)$/', $name)) {
      return NULL;
    }
    $src = DRUPAL_ROOT . '/' . self::path() . 'img/' . $name;
    if (!is_file($src)) {
      return NULL;
    }
    $fs = \Drupal::service('file_system');
    $dir = self::DIR;
    $fs->prepareDirectory($dir, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
    $uri = $fs->copy($src, $dir . '/' . $name, FileExists::Replace);
    $fileStorage = \Drupal::entityTypeManager()->getStorage('file');
    $existing = $fileStorage->loadByProperties(['uri' => $uri]);
    $file = $existing ? reset($existing) : $fileStorage->create(['uri' => $uri, 'status' => 1]);
    $file->setPermanent();
    $file->save();
    return (int) $file->id();
  }

  /**
   * Idempotently imports the study into a gs_wv_bstudy node.
   *
   * Hash-guarded: an existing node that still matches the previous seed hash is
   * updated; a node edited by an editor is skipped and logged.
   */
  public static function install(): string {
    BibleStudyCardsConfig::installConfig();
    if (!\Drupal::entityTypeManager()->getStorage('node_type')->load(self::BUNDLE)) {
      return 'Skipped Joseph in Egypt seed: gs_wv_bstudy content type is missing.';
    }
    $seed = self::seed();
    if (!$seed) {
      return 'Skipped Joseph in Egypt seed: seed file is missing.';
    }
    $storage = \Drupal::entityTypeManager()->getStorage('node');
    $state = \Drupal::state();
    $hashes = (array) $state->get(self::HASHES, []);
    $vals = self::seedFieldValues($seed);
    $newHash = self::contentHash($vals);
    $created = 0;
    $updated = 0;
    $skipped = 0;
    $nids = $storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('type', self::BUNDLE)
      ->condition('field_wvb_id', self::ID)
      ->range(0, 1)
      ->execute();
    $node = $nids ? $storage->load(reset($nids)) : NULL;
    if ($node) {
      $curHash = self::currentHash($node);
      $prevHash = (string) ($hashes[self::ID] ?? '');
      if ($curHash === $newHash) {
        $hashes[self::ID] = $newHash;
      }
      elseif ($prevHash !== '' && $curHash !== $prevHash) {
        $skipped++;
        \Drupal::logger('gs_web_app')->notice('Skipped Joseph in Egypt study (nid @nid): edited in CMS.', ['@nid' => $node->id()]);
      }
      else {
        $node->setTitle($vals['title']);
        foreach (self::FIELDS as $k => $field) {
          if ($node->hasField($field)) {
            $node->set($field, $vals[$k]);
          }
        }
        $fid = self::copyPicture((string) ($seed['picture'] ?? ''));
        if ($fid && $node->hasField(self::PICTURE)) {
          $node->set(self::PICTURE, ['target_id' => $fid, 'alt' => $vals['title']]);
        }
        $node->save();
        $hashes[self::ID] = $newHash;
        $updated++;
      }
    }
    else {
      $data = ['type' => self::BUNDLE, 'title' => $vals['title'], 'status' => 1];
      foreach (self::FIELDS as $k => $field) {
        $data[$field] = $vals[$k];
      }
      $fid = self::copyPicture((string) ($seed['picture'] ?? ''));
      if ($fid) {
        $data[self::PICTURE] = ['target_id' => $fid, 'alt' => $vals['title']];
      }
      $storage->create($data)->save();
      $hashes[self::ID] = $newHash;
      $created++;
    }
    $state->set(self::HASHES, $hashes);
    $state->set(self::STATE, TRUE);
    Cache::invalidateTags(['node_list:' . self::BUNDLE]);
    \Drupal::cache()->delete(self::CID);
    return sprintf('Joseph in Egypt seed: %d created, %d updated, %d skipped (editor-modified).', $created, $updated, $skipped);
  }

}
