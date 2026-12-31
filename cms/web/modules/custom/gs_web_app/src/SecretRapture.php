<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Cache\Cache;
use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\File\FileExists;
use Drupal\Core\File\FileSystemInterface;

/**
 * Secret Rapture? category studies for globalbiblehistory.app, kept in Drupal.
 *
 * Each published gs_wv_bstudy node with category "secret-rapture" is one card
 * and interactive study page, editable at /admin/content?type=gs_wv_bstudy.
 * Seed imports are idempotent and hash-guarded so editor changes are preserved.
 */
final class SecretRapture {

  public const BUNDLE = 'gs_wv_bstudy';
  public const CATEGORY = 'secret-rapture';
  public const STATE = 'gs_web_app.secret_rapture_seeded';
  public const HASHES = 'gs_web_app.secret_rapture_seed_hash';
  public const PICTURE = 'field_wvb_picture';
  public const LIBRARY = 'gs_web_app/gbh_secret_rapture';
  private const CID = 'gs_web_app:secret_rapture';
  private const DIR = 'public://gs/secret-rapture';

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
    'sources' => 'field_wvb_sources',
  ];

  /**
   * Returns the directory containing the study seed data.
   */
  private static function path(): string {
    return \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/seed/secret_rapture/';
  }

  /**
   * Loads the study seed data.
   */
  public static function seed(): array {
    $file = DRUPAL_ROOT . '/' . self::path() . 'studies.json';
    $doc = is_file($file) ? json_decode((string) file_get_contents($file), TRUE) : NULL;
    return is_array($doc) ? $doc : ['category' => [], 'labels' => [], 'studies' => []];
  }

  /**
   * Determines whether a study identifier is valid.
   */
  public static function validId(string $id): bool {
    return (bool) preg_match('/^[a-z0-9][a-z0-9_-]{0,80}$/', $id);
  }

  /**
   * Formats passages for storage.
   */
  public static function formatPassages(array $passages): string {
    $lines = [];
    foreach ($passages as $p) {
      $ref = trim((string) ($p['ref'] ?? ''));
      $text = trim((string) ($p['text'] ?? ''));
      $note = trim((string) ($p['note'] ?? ''));
      if ($ref !== '' && $text !== '') {
        $lines[] = $ref . ' | ' . $text . ($note !== '' ? ' | ' . $note : '');
      }
    }
    return implode("\n", $lines);
  }

  /**
   * Parses stored passages.
   */
  public static function parsePassages($raw): array {
    if (is_array($raw)) {
      return array_values(array_filter($raw, static fn ($p) => is_array($p) && !empty($p['ref']) && !empty($p['text'])));
    }
    $out = [];
    foreach (preg_split('/\R/u', (string) $raw) ?: [] as $line) {
      $line = trim($line);
      if ($line === '') {
        continue;
      }
      $parts = array_map('trim', explode('|', $line, 3));
      if (count($parts) >= 2 && $parts[0] !== '' && $parts[1] !== '') {
        $out[] = ['ref' => $parts[0], 'text' => $parts[1], 'note' => $parts[2] ?? ''];
      }
    }
    return $out;
  }

  /**
   * Formats timeline entries for storage.
   */
  public static function formatTimeline(array $items): string {
    $lines = [];
    foreach ($items as $t) {
      $lines[] = implode(' | ', [
        trim((string) ($t['date'] ?? '')),
        trim((string) ($t['title'] ?? '')),
        trim((string) ($t['place'] ?? '')),
        (string) ($t['lat'] ?? ''),
        (string) ($t['lon'] ?? ''),
        trim((string) ($t['summary'] ?? '')),
      ]);
    }
    return implode("\n", $lines);
  }

  /**
   * Parses stored timeline entries.
   */
  public static function parseTimeline($raw): array {
    if (is_array($raw)) {
      return array_values(array_filter($raw, static fn ($t) => is_array($t) && !empty($t['title'])));
    }
    $out = [];
    foreach (preg_split('/\R/u', (string) $raw) ?: [] as $line) {
      $line = trim($line);
      if ($line === '') {
        continue;
      }
      $p = array_map('trim', explode('|', $line, 6));
      if (count($p) >= 2) {
        $out[] = [
          'date' => $p[0] ?? '',
          'title' => $p[1] ?? '',
          'place' => $p[2] ?? '',
          'lat' => is_numeric($p[3] ?? '') ? (float) $p[3] : NULL,
          'lon' => is_numeric($p[4] ?? '') ? (float) $p[4] : NULL,
          'summary' => $p[5] ?? '',
        ];
      }
    }
    return $out;
  }

  /**
   * Formats map places for storage.
   */
  public static function formatPlaces(array $items): string {
    $lines = [];
    foreach ($items as $p) {
      $lines[] = implode(' | ', [
        trim((string) ($p['name'] ?? '')),
        (string) ($p['lat'] ?? ''),
        (string) ($p['lon'] ?? ''),
        trim((string) ($p['note'] ?? '')),
      ]);
    }
    return implode("\n", $lines);
  }

  /**
   * Parses stored map places.
   */
  public static function parsePlaces($raw): array {
    if (is_array($raw)) {
      return array_values(array_filter($raw, static fn ($p) => is_array($p) && !empty($p['name'])));
    }
    $out = [];
    foreach (preg_split('/\R/u', (string) $raw) ?: [] as $line) {
      $line = trim($line);
      if ($line === '') {
        continue;
      }
      $p = array_map('trim', explode('|', $line, 4));
      if (count($p) >= 3 && is_numeric($p[1]) && is_numeric($p[2])) {
        $out[] = [
          'name' => $p[0],
          'lat' => (float) $p[1],
          'lon' => (float) $p[2],
          'note' => $p[3] ?? '',
        ];
      }
    }
    return $out;
  }

  /**
   * Computes a deterministic SHA-256 hash of a study's seeded text fields.
   */
  public static function contentHash(array $values): string {
    $norm = [
      'title' => trim((string) ($values['title'] ?? '')),
      'sub' => trim((string) ($values['sub'] ?? '')),
      'group' => trim((string) ($values['group'] ?? '')),
      'order' => (int) ($values['order'] ?? 0),
      'desc' => trim((string) ($values['desc'] ?? '')),
      'intro' => trim((string) ($values['intro'] ?? '')),
      'passages' => trim((string) ($values['passages'] ?? '')),
      'meaning' => trim((string) ($values['meaning'] ?? '')),
      'view1' => trim((string) ($values['view1'] ?? '')),
      'view2' => trim((string) ($values['view2'] ?? '')),
      'timeline' => trim((string) ($values['timeline'] ?? '')),
      'places' => trim((string) ($values['places'] ?? '')),
      'sources' => trim((string) ($values['sources'] ?? '')),
    ];
    return hash('sha256', json_encode($norm, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
  }

  /**
   * Maps a seed row into the field values saved on a gs_wv_bstudy node.
   */
  public static function seedFieldValues(array $row): array {
    return [
      'id' => trim((string) ($row['id'] ?? '')),
      'title' => trim((string) ($row['title'] ?? '')),
      'category' => self::CATEGORY,
      'group' => trim((string) ($row['group'] ?? '')),
      'sub' => trim((string) ($row['sub'] ?? '')),
      'order' => (int) ($row['order'] ?? 0),
      'desc' => trim((string) ($row['desc'] ?? '')),
      'credit' => trim((string) ($row['credit'] ?? '')),
      'intro' => trim((string) ($row['intro'] ?? '')),
      'passages' => self::formatPassages((array) ($row['passages'] ?? [])),
      'meaning' => trim((string) ($row['meaning'] ?? '')),
      'view1' => trim((string) ($row['commonly_taught'] ?? '')),
      'view2' => trim((string) ($row['scripture_answer'] ?? '')),
      'timeline' => self::formatTimeline((array) ($row['timeline'] ?? [])),
      'places' => self::formatPlaces((array) ($row['places'] ?? [])),
      'sources' => trim((string) ($row['sources'] ?? '')),
    ];
  }

  /**
   * Composes the full document from seed fallback or CMS nodes.
   */
  public static function compose(array $seed, ?array $cms, string $imgBase = ''): array {
    $category = (array) ($seed['category'] ?? [
      'id' => self::CATEGORY,
      'thumb' => '/modules/custom/gs_web_app/seed/secret_rapture/img/sr-category-cover.webp',
      'label' => 'Secret Rapture?',
      'intro' => '',
    ]);
    $labels = (array) ($seed['labels'] ?? []);
    $byId = array_column((array) ($seed['studies'] ?? []), NULL, 'id');
    $rows = $cms ?? array_values($byId);
    $items = [];
    foreach ($rows as $row) {
      $id = trim((string) ($row['id'] ?? ''));
      if (!self::validId($id) || isset($items[$id])) {
        continue;
      }
      $fallback = $byId[$id] ?? [];
      $pic = trim((string) ($row['picture'] ?? ''));
      if ($pic === '' && !empty($fallback['picture'])) {
        $pic = (string) $fallback['picture'];
      }
      if ($pic !== '' && !str_starts_with($pic, '/') && $imgBase !== '') {
        $pic = rtrim($imgBase, '/') . '/' . ltrim($pic, '/');
      }
      $items[$id] = [
        'id' => $id,
        'title' => trim((string) ($row['title'] ?? $fallback['title'] ?? $id)),
        'category' => self::CATEGORY,
        'group' => trim((string) ($row['group'] ?? $fallback['group'] ?? '')),
        'sub' => trim((string) ($row['sub'] ?? $fallback['sub'] ?? '')),
        'order' => (int) ($row['order'] ?? $fallback['order'] ?? 0),
        'desc' => trim((string) ($row['desc'] ?? $fallback['desc'] ?? '')),
        'intro' => trim((string) ($row['intro'] ?? $fallback['intro'] ?? '')),
        'picture' => $pic,
        'passages' => self::parsePassages($row['passages'] ?? $fallback['passages'] ?? []),
        'meaning' => trim((string) ($row['meaning'] ?? $fallback['meaning'] ?? '')),
        'commonly_taught' => trim((string) ($row['view1'] ?? $row['commonly_taught'] ?? $fallback['commonly_taught'] ?? '')),
        'scripture_answer' => trim((string) ($row['view2'] ?? $row['scripture_answer'] ?? $fallback['scripture_answer'] ?? '')),
        'timeline' => self::parseTimeline($row['timeline'] ?? $fallback['timeline'] ?? []),
        'places' => self::parsePlaces($row['places'] ?? $fallback['places'] ?? []),
        'sources' => trim((string) ($row['sources'] ?? $fallback['sources'] ?? '')),
      ];
    }
    uasort($items, static fn ($a, $b) => [$a['order'], $a['title']] <=> [$b['order'], $b['title']]);
    return [
      'source' => $cms === NULL ? 'fallback' : 'cms',
      'category' => $category,
      'labels' => $labels,
      'studies' => $items,
    ];
  }

  /**
   * Builds the study cards from the seed document.
   */
  public static function cards(array $doc): array {
    $out = [];
    foreach ($doc['studies'] ?? [] as $s) {
      $out[] = [
        'id' => $s['id'],
        'title' => $s['title'],
        'category' => $s['category'],
        'group' => $s['group'],
        'sub' => $s['sub'],
        'desc' => $s['desc'],
        'order' => $s['order'],
        'picture' => $s['picture'],
      ];
    }
    return [
      'source' => $doc['source'] ?? 'fallback',
      'url' => '/app/secret-rapture.json',
      'category' => $doc['category'] ?? ['id' => self::CATEGORY, 'label' => 'Secret Rapture?', 'intro' => ''],
      'labels' => $doc['labels'] ?? [],
      'studies' => $out,
    ];
  }

  /**
   * Returns cache tags for the studies.
   */
  public static function tags(): array {
    return ['node_list:' . self::BUNDLE];
  }

  /**
   * Builds the data returned to the application.
   */
  public static function build(): array {
    $cache = \Drupal::cache()->get(self::CID);
    if ($cache && is_array($cache->data)) {
      return $cache->data;
    }
    $seed = self::seed();
    $imgBase = base_path() . self::path() . 'img';
    $cms = NULL;
    if (\Drupal::state()->get(self::STATE, FALSE) && \Drupal::entityTypeManager()->getStorage('node_type')->load(self::BUNDLE)) {
      $cms = self::loadFromCms();
    }
    $doc = self::compose($seed, $cms, $imgBase);
    \Drupal::cache()->set(self::CID, $doc, CacheBackendInterface::CACHE_PERMANENT, self::tags());
    return $doc;
  }

  /**
   * Loads the studies from CMS content.
   */
  private static function loadFromCms(): array {
    $storage = \Drupal::entityTypeManager()->getStorage('node');
    $nids = $storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('type', self::BUNDLE)
      ->condition('status', 1)
      ->condition('field_wvb_category', self::CATEGORY)
      ->execute();
    if (!$nids) {
      return [];
    }
    $urlGen = \Drupal::service('file_url_generator');
    $rows = [];
    foreach ($storage->loadMultiple($nids) as $node) {
      $row = ['title' => (string) $node->label()];
      foreach (self::FIELDS as $k => $field) {
        if ($node->hasField($field) && !$node->get($field)->isEmpty()) {
          $row[$k] = $node->get($field)->value;
        }
      }
      if ($node->hasField(self::PICTURE) && !$node->get(self::PICTURE)->isEmpty()) {
        $file = $node->get(self::PICTURE)->entity;
        if ($file) {
          $row['picture'] = $urlGen->generateString($file->getFileUri());
        }
      }
      $rows[] = $row;
    }
    return $rows;
  }

  /**
   * Returns a hash of the current content.
   */
  private static function currentHash($node): string {
    $vals = ['title' => (string) $node->label()];
    foreach (self::FIELDS as $k => $field) {
      $vals[$k] = ($node->hasField($field) && !$node->get($field)->isEmpty()) ? $node->get($field)->value : '';
    }
    return self::contentHash($vals);
  }

  /**
   * Copies a study picture and returns its media identifier.
   */
  private static function copyPicture(string $name): ?int {
    if ($name === '' || str_contains($name, '/') || str_contains($name, '..')) {
      return NULL;
    }
    $src = DRUPAL_ROOT . '/' . self::path() . 'img/' . $name;
    if (!is_file($src)) {
      return NULL;
    }
    $fs = \Drupal::service('file_system');
    $dir = self::DIR;
    $fs->prepareDirectory($dir, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
    $dest = $dir . '/' . $name;
    $uri = $fs->copy($src, $dest, FileExists::Replace);
    $fileStorage = \Drupal::entityTypeManager()->getStorage('file');
    $existing = $fileStorage->loadByProperties(['uri' => $uri]);
    $file = $existing ? reset($existing) : $fileStorage->create(['uri' => $uri, 'status' => 1]);
    $file->setPermanent();
    $file->save();
    return (int) $file->id();
  }

  /**
   * Idempotently imports Secret Rapture studies into gs_wv_bstudy nodes.
   *
   * Hash-guarded: existing nodes that match the previous seed hash are updated;
   * nodes edited by a human editor are skipped and logged.
   */
  public static function install(): string {
    BibleStudyCardsConfig::installConfig();
    if (!\Drupal::entityTypeManager()->getStorage('node_type')->load(self::BUNDLE)) {
      return 'Skipped Secret Rapture seed: gs_wv_bstudy content type is missing.';
    }
    $seed = self::seed();
    $storage = \Drupal::entityTypeManager()->getStorage('node');
    $state = \Drupal::state();
    $hashes = (array) $state->get(self::HASHES, []);
    $logger = \Drupal::logger('gs_web_app');
    $created = 0;
    $updated = 0;
    $skipped = 0;

    foreach ((array) ($seed['studies'] ?? []) as $row) {
      $vals = self::seedFieldValues($row);
      $id = $vals['id'];
      if (!self::validId($id)) {
        continue;
      }
      $newHash = self::contentHash($vals);
      $nids = $storage->getQuery()
        ->accessCheck(FALSE)
        ->condition('type', self::BUNDLE)
        ->condition('field_wvb_id', $id)
        ->range(0, 1)
        ->execute();
      $node = $nids ? $storage->load(reset($nids)) : NULL;

      if ($node) {
        $curHash = self::currentHash($node);
        $prevHash = (string) ($hashes[$id] ?? '');
        if ($curHash === $newHash) {
          $hashes[$id] = $newHash;
          continue;
        }
        if ($prevHash !== '' && $curHash !== $prevHash) {
          $skipped++;
          $logger->notice('Skipped Secret Rapture study @id (nid @nid): edited in CMS.', [
            '@id' => $id,
            '@nid' => $node->id(),
          ]);
          continue;
        }
        $node->setTitle($vals['title']);
        foreach (self::FIELDS as $k => $field) {
          if ($node->hasField($field)) {
            $node->set($field, $vals[$k]);
          }
        }
        $fid = self::copyPicture((string) ($row['picture'] ?? ''));
        if ($fid && $node->hasField(self::PICTURE)) {
          $node->set(self::PICTURE, ['target_id' => $fid, 'alt' => $vals['title']]);
        }
        $node->save();
        $hashes[$id] = $newHash;
        $updated++;
        continue;
      }

      $data = [
        'type' => self::BUNDLE,
        'title' => $vals['title'],
        'status' => 1,
      ];
      foreach (self::FIELDS as $k => $field) {
        $data[$field] = $vals[$k];
      }
      $fid = self::copyPicture((string) ($row['picture'] ?? ''));
      if ($fid) {
        $data[self::PICTURE] = ['target_id' => $fid, 'alt' => $vals['title']];
      }
      $storage->create($data)->save();
      $hashes[$id] = $newHash;
      $created++;
    }

    $state->set(self::HASHES, $hashes);
    $state->set(self::STATE, TRUE);
    Cache::invalidateTags(self::tags());
    return sprintf('Secret Rapture seed: %d created, %d updated, %d skipped (editor-modified).', $created, $updated, $skipped);
  }

}
