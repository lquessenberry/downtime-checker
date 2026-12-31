<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\File\Exception\FileException;
use Drupal\Core\Cache\Cache;
use Drupal\Core\File\FileExists;
use Drupal\Core\File\FileSystemInterface;

/**
 * Replaces copies of the retired armless statue on history atlas cards.
 *
 * The history atlas may be installed after this module update. The update is
 * independent of that feature and leaves every editor-modified item alone.
 */
final class RetiredStatuePictures {

  public const OLD_HASHES = [
    '7da68eb2cbe10f854b21cbc206e40331cdb2f3c5364e6a6e6314b9f3a39fd359',
    'ab6afd5be40e0750fb1ababb8af3252af72b9766dfe1111e4675c388dd650096',
  ];

  private const FIELDS = [
    'site', 'id', 'kind', 'category', 'countries', 'date', 'start', 'end',
    'weight', 'parent', 'related', 'location', 'summary', 'details',
    'timeline', 'involvement', 'globe', 'options', 'credit',
  ];

  private const OLD_CREDIT = 'Illustration from the globalbiblehistory.app picture collection.';

  /**
   * Replacement pictures, keyed by site and history item.
   */
  public static function replacements(): array {
    return [
      'globalwarhistory:bh-babylonian-sieges-of-jerusalem' => [
        'old' => 'w-bh-babylonian-sieges-of-jerusalem.jpg',
        'new' => 'w-bh-babylonian-sieges-of-jerusalem-burning.jpg',
        'credit' => 'Circle of Juan de la Corte, The Burning of Jerusalem by Nebuchadnezzar’s Army, 1630–1660. Public domain. Wikimedia Commons.',
      ],
      'globalhistory:bh-babylonian-conquest-and-exile' => [
        'old' => 'h-bh-babylonian-conquest-and-exile.jpg',
        'new' => 'h-bh-babylonian-conquest-and-exile-mourning.jpg',
        'credit' => 'Joseph von Führich, The Sorrowing Jews, 1837. Public domain. Wikimedia Commons.',
      ],
    ];
  }

  /**
   * Hashes history values in the same way as the history atlas importer.
   */
  public static function hash(array $row): string {
    $values = ['title' => trim((string) ($row['title'] ?? ''))];
    foreach (self::FIELDS as $k) {
      $values[$k] = trim((string) ($row[$k] ?? ''));
    }
    $values['picture'] = trim((string) ($row['picture'] ?? ''));
    ksort($values);
    return hash('sha256', json_encode($values, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
  }

  /**
   * Decides whether one stored history item can be changed.
   */
  public static function decide(string $current, ?string $recorded, string $picture, ?string $fileHash, array $replacement, ?string $newHash): string {
    if ($picture === 'img/' . $replacement['new'] && $newHash !== NULL && $fileHash === $newHash) {
      return 'current';
    }
    if ($recorded === NULL || $current !== $recorded) {
      return 'an editor changed the item or its seed hash is missing';
    }
    if ($picture !== 'img/' . $replacement['old']) {
      return 'an editor changed or removed the picture';
    }
    if ($fileHash === NULL || !in_array($fileHash, self::OLD_HASHES, TRUE)) {
      return 'the stored image is missing or was edited';
    }
    return 'update';
  }

  /**
   * Refreshes stored history pictures. Safe to run more than once.
   */
  public static function refresh(): string {
    $db = \Drupal::database();
    $etm = \Drupal::entityTypeManager();
    if (!$db->schema()->tableExists('node__field_wvh_id') || !$etm->getStorage('node_type')->load('gs_wv_hist')) {
      return 'Retired statue pictures: history atlas is not installed.';
    }
    $fs = \Drupal::service('file_system');
    $nodes = $etm->getStorage('node');
    $files = $etm->getStorage('file');
    $store = \Drupal::keyValue('gs_web_app.history_atlas_seed_hash');
    $log = \Drupal::logger('gs_web_app');
    $base = DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/assets/history-replacements/';
    $n = ['updated' => 0, 'current' => 0, 'skipped' => 0];
    $skip = static function (string $key, string $why) use ($log, &$n): void {
      $n['skipped']++;
      $log->notice('Skipped replacing the retired statue picture for @key: @why.', ['@key' => $key, '@why' => $why]);
    };

    foreach (self::replacements() as $key => $replacement) {
      [$site, $id] = explode(':', $key, 2);
      $ids = $nodes->getQuery()->accessCheck(FALSE)
        ->condition('type', 'gs_wv_hist')
        ->condition('field_wvh_site', $site)
        ->condition('field_wvh_id', $id)
        ->execute();
      foreach ($nodes->loadMultiple($ids) as $node) {
        $row = ['title' => (string) $node->getTitle()];
        foreach (self::FIELDS as $k) {
          $f = 'field_wvh_' . $k;
          $row[$k] = $node->hasField($f) ? (string) $node->get($f)->value : '';
        }
        $old = $node->hasField('field_wvh_picture') ? $node->get('field_wvh_picture')->entity : NULL;
        $row['picture'] = $old ? 'img/' . $old->getFilename() : '';
        $oldPath = $old ? $fs->realpath($old->getFileUri()) : FALSE;
        $oldHash = is_string($oldPath) && is_file($oldPath) ? (string) hash_file('sha256', $oldPath) : NULL;
        $src = $base . $replacement['new'];
        if (!is_file($src)) {
          $skip($key, 'the replacement image is missing');
          continue;
        }
        $newHash = (string) hash_file('sha256', $src);
        $action = self::decide(self::hash($row), $store->get($key), $row['picture'], $oldHash, $replacement, $newHash);
        if ($action === 'current') {
          $n['current']++;
          continue;
        }
        if ($action !== 'update') {
          $skip($key, $action);
          continue;
        }
        $dir = 'public://gs/history-atlas';
        $uri = $dir . '/' . $replacement['new'];
        $fs->prepareDirectory($dir, FileSystemInterface::CREATE_DIRECTORY | FileSystemInterface::MODIFY_PERMISSIONS);
        if (file_exists($uri) || $files->loadByProperties(['uri' => $uri])) {
          $skip($key, 'the destination file already exists');
          continue;
        }
        try {
          $written = $fs->copy($src, $uri, FileExists::Error);
        }
        catch (FileException $e) {
          $skip($key, 'the replacement image could not be stored');
          continue;
        }
        $file = $files->create(['uri' => $written, 'uid' => 1, 'status' => 1]);
        $file->save();
        $node->set('field_wvh_picture', [
          'target_id' => $file->id(),
          'alt' => (string) $node->label(),
          'width' => 800,
          'height' => 500,
        ]);
        if ($node->hasField('field_wvh_credit') && trim((string) $node->get('field_wvh_credit')->value) === self::OLD_CREDIT) {
          $node->set('field_wvh_credit', $replacement['credit']);
        }
        $node->save();
        $row['picture'] = 'img/' . $file->getFilename();
        $row['credit'] = $node->hasField('field_wvh_credit') ? (string) $node->get('field_wvh_credit')->value : '';
        $store->set($key, self::hash($row));
        $n['updated']++;

        // Remove the retired file only when no current card still uses it.
        $usage = $db->select('node__field_wvh_picture', 'p')
          ->fields('p', ['entity_id'])
          ->condition('field_wvh_picture_target_id', $old->id())
          ->countQuery()
          ->execute()
          ->fetchField();
        if (!$usage) {
          $old->delete();
        }
      }
    }

    // Report any other history card that still displays a retired copy.
    $retired = [];
    foreach (self::replacements() as $replacement) {
      $retired[] = $replacement['old'];
    }
    $remaining = $files->loadByProperties(['filename' => $retired]);
    foreach ($nodes->loadMultiple($nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_wv_hist')
      ->condition('field_wvh_picture', array_merge([0], array_keys($remaining)), 'IN')->execute()) as $node) {
      $log->notice('History item @id still uses a retired statue picture.', ['@id' => $node->id()]);
    }

    Cache::invalidateTags(['gs_web_app:history_atlas', 'node_list:gs_wv_hist']);
    return "Retired statue pictures: {$n['updated']} refreshed, {$n['current']} already current, {$n['skipped']} skipped.";
  }

}
