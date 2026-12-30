<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Config\FileStorage;
use Drupal\file\FileInterface;
use Drupal\node\Entity\Node;
use Drupal\node\NodeInterface;

/**
 * Config, idempotent hash-guarded seeder, and payload builder for The Battle of the Bibles.
 */
final class BattleOfBibles {

  public const BUNDLE = 'gs_wv_bstudy';
  public const CONFIG_NAME = 'gs_web_app.battle_of_bibles';
  public const CATEGORY = 'battle-of-bibles';
  public const DEFAULT_LAYER_ID = 'bch-battle-of-bibles';
  public const DEFAULT_PARENT_CATEGORY = 'bible-era-7';
  public const DEFAULT_WORDS_OF_CHRIST_COLOR = '#f54040';
  public const STATE_IMPORTED = 'gs_web_app.battle_of_bibles_imported';
  public const STATE_HASHES = 'gs_web_app.battle_of_bibles_seed_hashes';

  /**
   * Returns cache tags for The Battle of the Bibles.
   */
  public static function tags(): array {
    return [
      'config:' . self::CONFIG_NAME,
      'node_list:' . self::BUNDLE,
    ];
  }

  /**
   * Returns the web path of the gs_web_app module.
   */
  public static function moduleWebPath(): string {
    if (\Drupal::hasService('extension.list.module')) {
      return '/' . ltrim(\Drupal::service('extension.list.module')->getPath('gs_web_app'), '/');
    }
    return '/modules/custom/gs_web_app';
  }

  /**
   * Returns the filesystem path to the seed data.
   */
  public static function seedFilePath(): string {
    return dirname(__DIR__) . '/seed/battle_of_bibles/data.json';
  }

  /**
   * Loads the seed data.
   */
  public static function loadSeed(): array {
    $path = self::seedFilePath();
    if (!is_file($path)) {
      return [];
    }
    $raw = file_get_contents($path);
    if ($raw === FALSE) {
      return [];
    }
    $decoded = json_decode($raw, TRUE);
    return is_array($decoded) ? $decoded : [];
  }

  /**
   * Normalizes a hexadecimal color or returns the fallback.
   */
  public static function normalizeHexColor(string $value, string $fallback = self::DEFAULT_WORDS_OF_CHRIST_COLOR): string {
    $trimmed = trim($value);
    return preg_match('/^#[0-9a-fA-F]{6}$/', $trimmed) === 1 ? strtolower($trimmed) : $fallback;
  }

  /**
   * Installs the configuration when it is missing.
   */
  public static function installConfig(): void {
    if (class_exists(BibleStudyCardsConfig::class)) {
      BibleStudyCardsConfig::installConfig();
    }
    elseif (class_exists(BibleStudies::class) && method_exists(BibleStudies::class, 'installConfig')) {
      BibleStudies::installConfig();
    }
    $storage = \Drupal::service('config.storage');
    if ($storage->exists(self::CONFIG_NAME)) {
      return;
    }
    $source = new FileStorage(dirname(__DIR__) . '/config/install');
    $data = $source->read(self::CONFIG_NAME);
    if (is_array($data)) {
      $storage->write(self::CONFIG_NAME, $data);
    }
  }

  /**
   * Installs the configuration and seeds the study cards.
   */
  public static function install(): array {
    self::installConfig();
    return self::seed(FALSE);
  }

  /**
   * Computes a deterministic SHA-256 hash of the seeded field values for one card.
   */
  public static function cardHash(array $values): string {
    $normalized = [
      'title' => (string) ($values['title'] ?? ''),
      'desc' => (string) ($values['desc'] ?? ''),
      'weight' => (int) ($values['weight'] ?? ($values['order'] ?? 0)),
      'intro' => (string) ($values['intro'] ?? ($values['body'] ?? '')),
      'view1' => (string) ($values['view1'] ?? ''),
      'view2' => (string) ($values['view2'] ?? ''),
    ];
    return hash('sha256', (string) json_encode($normalized, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
  }

  /**
   * Returns a hash of the current node values.
   */
  private static function currentNodeHash(NodeInterface $node): string {
    return self::cardHash([
      'title' => $node->label(),
      'desc' => $node->hasField('field_wvb_desc') ? (string) ($node->get('field_wvb_desc')->value ?? '') : '',
      'weight' => $node->hasField('field_wvb_weight') ? (int) ($node->get('field_wvb_weight')->value ?? 0) : 0,
      'intro' => $node->hasField('field_wvb_intro') ? (string) ($node->get('field_wvb_intro')->value ?? '') : '',
      'view1' => $node->hasField('field_wvb_view1') ? (string) ($node->get('field_wvb_view1')->value ?? '') : '',
      'view2' => $node->hasField('field_wvb_view2') ? (string) ($node->get('field_wvb_view2')->value ?? '') : '',
    ]);
  }

  /**
   * Idempotently seeds the 11 Battle of the Bibles cards into gs_wv_bstudy.
   *
   * Keyed on field_wvb_id. Stores a SHA-256 hash of seeded values per entity in
   * keyValue and skips (and logs) any entity edited or deleted by a CMS editor.
   */
  public static function seed(bool $force = FALSE): array {
    $summary = ['created' => 0, 'updated' => 0, 'skipped' => 0];
    if (class_exists(ImportScope::class) && !ImportScope::wanted(ImportScope::BIBLE_HISTORY)) {
      return $summary;
    }

    self::installConfig();
    $seed = self::loadSeed();
    $cards = is_array($seed['cards'] ?? NULL) ? $seed['cards'] : [];
    if ($cards === []) {
      return $summary;
    }

    $kv = \Drupal::keyValue('gs_web_app');
    $hashes = $kv->get(self::STATE_HASHES, []);
    if (!is_array($hashes)) {
      $hashes = [];
    }

    $storage = \Drupal::entityTypeManager()->getStorage('node');
    $logger = \Drupal::logger('gs_web_app');

    foreach ($cards as $card) {
      $machineId = trim((string) ($card['id'] ?? ''));
      if ($machineId === '') {
        continue;
      }

      $seedValues = [
        'title' => (string) ($card['title'] ?? ''),
        'desc' => (string) ($card['desc'] ?? ''),
        'weight' => (int) ($card['order'] ?? 0),
        'intro' => (string) ($card['intro'] ?? ''),
        'view1' => (string) ($card['view1'] ?? ''),
        'view2' => (string) ($card['view2'] ?? ''),
      ];
      $sourcesText = is_array($card['sources'] ?? NULL) ? implode("\n", $card['sources']) : '';
      $newHash = self::cardHash($seedValues);

      $existingIds = $storage->getQuery()
        ->accessCheck(FALSE)
        ->condition('type', self::BUNDLE)
        ->condition('field_wvb_id', $machineId)
        ->range(0, 1)
        ->execute();

      if ($existingIds !== []) {
        $node = $storage->load(reset($existingIds));
        if (!$node instanceof NodeInterface) {
          continue;
        }
        $storedHash = is_string($hashes[$machineId] ?? NULL) ? $hashes[$machineId] : '';
        $liveHash = self::currentNodeHash($node);

        if (!$force && $storedHash !== '' && $liveHash !== $storedHash) {
          $summary['skipped']++;
          $logger->notice('Skipped Battle of the Bibles seed for @id (node @nid): editor edits detected.', [
            '@id' => $machineId,
            '@nid' => $node->id(),
          ]);
          continue;
        }

        if ($liveHash === $newHash) {
          $hashes[$machineId] = $newHash;
          $summary['skipped']++;
          continue;
        }

        $node->setTitle($seedValues['title']);
        if ($node->hasField('field_wvb_desc')) {
          $node->set('field_wvb_desc', $seedValues['desc']);
        }
        if ($node->hasField('field_wvb_weight')) {
          $node->set('field_wvb_weight', $seedValues['weight']);
        }
        if ($node->hasField('field_wvb_intro')) {
          $node->set('field_wvb_intro', $seedValues['intro']);
        }
        if ($node->hasField('field_wvb_view1')) {
          $node->set('field_wvb_view1', $seedValues['view1']);
        }
        if ($node->hasField('field_wvb_view2')) {
          $node->set('field_wvb_view2', $seedValues['view2']);
        }
        if ($sourcesText !== '' && $node->hasField('field_wvb_sources')) {
          $node->set('field_wvb_sources', $sourcesText);
        }
        $node->save();
        $hashes[$machineId] = $newHash;
        $summary['updated']++;
        continue;
      }

      if (!$force && isset($hashes[$machineId])) {
        $summary['skipped']++;
        $logger->notice('Skipped Battle of the Bibles seed for @id: previously seeded entity was deleted by an editor.', [
          '@id' => $machineId,
        ]);
        continue;
      }

      $nodeData = [
        'type' => self::BUNDLE,
        'title' => $seedValues['title'],
        'status' => 1,
        'field_wvb_id' => $machineId,
        'field_wvb_category' => self::CATEGORY,
        'field_wvb_weight' => $seedValues['weight'],
        'field_wvb_desc' => $seedValues['desc'],
        'field_wvb_intro' => $seedValues['intro'],
        'field_wvb_view1' => $seedValues['view1'],
        'field_wvb_view2' => $seedValues['view2'],
      ];
      if ($sourcesText !== '') {
        $nodeData['field_wvb_sources'] = $sourcesText;
      }
      $node = Node::create($nodeData);
      $node->save();
      $hashes[$machineId] = $newHash;
      $summary['created']++;
    }

    $kv->set(self::STATE_HASHES, $hashes);
    $kv->set(self::STATE_IMPORTED, TRUE);
    return $summary;
  }

  /**
   * Builds the bootstrap settings attached to drupalSettings.gsBattleOfBibles.
   */
  public static function settings(): array {
    $cfg = \Drupal::config(self::CONFIG_NAME);
    $seed = self::loadSeed();
    $imgBase = self::moduleWebPath() . '/seed/battle_of_bibles/';
    $thumb = $imgBase . 'img/compare-verses.webp';
    return [
      'layerId' => (string) ($cfg->get('layer_id') ?: ($seed['layer_id'] ?? self::DEFAULT_LAYER_ID)),
      'category' => (string) ($cfg->get('category') ?: ($seed['category'] ?? self::DEFAULT_PARENT_CATEGORY)),
      'title' => (string) ($cfg->get('title') ?: ($seed['title'] ?? 'The Battle of the Bibles')),
      'subtitle' => (string) ($cfg->get('subtitle') ?: ($seed['subtitle'] ?? '')),
      'wordsOfChristColor' => self::normalizeHexColor((string) ($cfg->get('words_of_christ_color') ?: self::DEFAULT_WORDS_OF_CHRIST_COLOR)),
      'thumb' => $thumb,
      'dataUrl' => '/app/battle-of-bibles.json',
    ];
  }

  /**
   * Builds the full JSON payload served at /app/battle-of-bibles.json.
   */
  public static function build(): array {
    $cfg = \Drupal::config(self::CONFIG_NAME);
    $seed = self::loadSeed();
    $imgBase = self::moduleWebPath() . '/seed/battle_of_bibles/';
    $fileUrlGen = \Drupal::service('file_url_generator');

    $nodeMap = [];
    if (\Drupal::entityTypeManager()->hasDefinition('node')) {
      $storage = \Drupal::entityTypeManager()->getStorage('node');
      $ids = $storage->getQuery()
        ->accessCheck(TRUE)
        ->condition('type', self::BUNDLE)
        ->condition('status', 1)
        ->condition('field_wvb_category', self::CATEGORY)
        ->sort('field_wvb_weight', 'ASC')
        ->execute();
      if ($ids !== []) {
        foreach ($storage->loadMultiple($ids) as $node) {
          if (!$node instanceof NodeInterface) {
            continue;
          }
          $mid = $node->hasField('field_wvb_id') ? (string) ($node->get('field_wvb_id')->value ?? '') : '';
          if ($mid !== '') {
            $nodeMap[$mid] = $node;
          }
        }
      }
    }

    $cards = [];
    foreach ($seed['cards'] ?? [] as $card) {
      $mid = (string) ($card['id'] ?? '');
      $pictureUrl = !empty($card['picture']) ? $imgBase . ltrim((string) $card['picture'], '/') : '';
      $item = [
        'id' => $mid,
        'order' => (int) ($card['order'] ?? 0),
        'title' => (string) ($card['title'] ?? ''),
        'desc' => (string) ($card['desc'] ?? ''),
        'picture' => $pictureUrl,
        'intro' => (string) ($card['intro'] ?? ''),
        'view1' => (string) ($card['view1'] ?? ''),
        'view2' => (string) ($card['view2'] ?? ''),
        'sources' => is_array($card['sources'] ?? NULL) ? array_values($card['sources']) : [],
        'placeGroup' => (string) ($card['placeGroup'] ?? 'all'),
        'lat' => isset($card['lat']) ? (float) $card['lat'] : NULL,
        'lon' => isset($card['lon']) ? (float) $card['lon'] : NULL,
        'date' => (string) ($card['date'] ?? ''),
      ];
      if (isset($nodeMap[$mid])) {
        $node = $nodeMap[$mid];
        $item['title'] = $node->label();
        if ($node->hasField('field_wvb_desc')) {
          $desc = (string) ($node->get('field_wvb_desc')->value ?? '');
          if ($desc !== '') {
            $item['desc'] = $desc;
          }
        }
        if ($node->hasField('field_wvb_weight')) {
          $item['order'] = (int) ($node->get('field_wvb_weight')->value ?? $item['order']);
        }
        if ($node->hasField('field_wvb_intro')) {
          $intro = (string) ($node->get('field_wvb_intro')->value ?? '');
          if ($intro !== '') {
            $item['intro'] = $intro;
          }
        }
        if ($node->hasField('field_wvb_view1')) {
          $v1 = (string) ($node->get('field_wvb_view1')->value ?? '');
          if ($v1 !== '') {
            $item['view1'] = $v1;
          }
        }
        if ($node->hasField('field_wvb_view2')) {
          $v2 = (string) ($node->get('field_wvb_view2')->value ?? '');
          if ($v2 !== '') {
            $item['view2'] = $v2;
          }
        }
        if ($node->hasField('field_wvb_sources')) {
          $srcRaw = trim((string) ($node->get('field_wvb_sources')->value ?? ''));
          if ($srcRaw !== '') {
            $item['sources'] = array_values(array_filter(array_map('trim', preg_split('/\r?\n/', $srcRaw) ?: [])));
          }
        }
        if ($node->hasField('field_wvb_picture') && !$node->get('field_wvb_picture')->isEmpty()) {
          $file = $node->get('field_wvb_picture')->entity;
          if ($file instanceof FileInterface) {
            $item['picture'] = $fileUrlGen->generateString($file->getFileUri());
          }
        }
      }
      $cards[] = $item;
    }

    usort($cards, static fn(array $a, array $b): int => $a['order'] <=> $b['order']);

    return [
      'layerId' => (string) ($cfg->get('layer_id') ?: ($seed['layer_id'] ?? self::DEFAULT_LAYER_ID)),
      'category' => (string) ($cfg->get('category') ?: ($seed['category'] ?? self::DEFAULT_PARENT_CATEGORY)),
      'title' => (string) ($cfg->get('title') ?: ($seed['title'] ?? 'The Battle of the Bibles')),
      'subtitle' => (string) ($cfg->get('subtitle') ?: ($seed['subtitle'] ?? '')),
      'wordsOfChristColor' => self::normalizeHexColor((string) ($cfg->get('words_of_christ_color') ?: self::DEFAULT_WORDS_OF_CHRIST_COLOR)),
      'nivNotice' => (string) ($cfg->get('niv_notice') ?: ($seed['niv_notice'] ?? '')),
      'cards' => $cards,
      'verses' => is_array($seed['verses'] ?? NULL) ? $seed['verses'] : [],
      'timeline' => is_array($seed['timeline'] ?? NULL) ? $seed['timeline'] : [],
      'places' => is_array($seed['places'] ?? NULL) ? $seed['places'] : [],
    ];
  }

}
