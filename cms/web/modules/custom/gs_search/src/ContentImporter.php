<?php

declare(strict_types=1);

namespace Drupal\gs_search;

use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\State\StateInterface;
use Drupal\node\NodeInterface;
use Psr\Log\LoggerInterface;

/**
 * Idempotent batch importer for pins, Bible scenes, and site pages into
 * fielded Drupal entities.
 */
final class ContentImporter {

  private readonly LoggerInterface $log;

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly Connection $db,
    private readonly StateInterface $state,
    $loggerFactory,
  ) {
    $this->log = $loggerFactory->get('gs_search');
  }

  /**
   * Imports an array of records idempotently by machine_name + content hash.
   *
   * @param string $kind
   *   One of: 'pin', 'bible_scene', 'site_page'.
   * @param array<int, array<string, mixed>> $items
   *
   * @return array{created: int, updated: int, unchanged: int, skipped: int}
   */
  public function import(string $kind, array $items, int $batchSize = 100): array {
    $bundle = match ($kind) {
      'bible_scene' => 'gs_bible_scene',
      'site_page' => 'gs_site_page',
      default => 'gs_pin',
    };
    $mnField = $bundle === 'gs_pin' ? 'field_machine_name' : 'field_search_machine_name';
    $storage = $this->etm->getStorage('node');

    $stats = ['created' => 0, 'updated' => 0, 'unchanged' => 0, 'skipped' => 0];
    $layerNidCache = [];

    foreach (array_chunk($items, max(10, $batchSize)) as $batch) {
      foreach ($batch as $item) {
        $mn = trim((string) ($item['machine_name'] ?? ''));
        $title = trim((string) ($item['title'] ?? ''));
        if ($mn === '' || $title === '') {
          $stats['skipped']++;
          continue;
        }
        $mnKey = mb_substr($mn, 0, 191);
        $hash = hash('sha256', json_encode($item, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?: '');

        // Fast idempotency check via import hash table.
        $existingHash = $this->db->select('gs_search_import_hash', 'h')
          ->fields('h', ['nid', 'content_hash'])
          ->condition('machine_name', $mnKey)
          ->execute()
          ->fetchAssoc();

        if ($existingHash && $existingHash['content_hash'] === $hash) {
          $stillThere = (bool) $this->db->select('node_field_data', 'n')
            ->condition('nid', (int) $existingHash['nid'])
            ->countQuery()
            ->execute()
            ->fetchField();
          if ($stillThere) {
            $stats['unchanged']++;
            continue;
          }
        }

        // Look up existing node by machine name field.
        $node = NULL;
        if ($existingHash) {
          $loaded = $storage->load((int) $existingHash['nid']);
          if ($loaded instanceof NodeInterface && $loaded->bundle() === $bundle) {
            $node = $loaded;
          }
        }
        if (!$node) {
          $ids = $storage->getQuery()
            ->accessCheck(FALSE)
            ->condition('type', $bundle)
            ->condition($mnField, $mn)
            ->range(0, 1)
            ->execute();
          if ($ids) {
            $node = $storage->load((int) reset($ids));
          }
        }

        $isNew = !$node instanceof NodeInterface;
        $values = $this->mapValues($bundle, $item, $layerNidCache);
        if ($isNew) {
          $node = $storage->create(['type' => $bundle, 'status' => 1] + $values);
        }
        else {
          $node->setTitle($values['title']);
          foreach ($values as $k => $v) {
            if ($k === 'title' || !$node->hasField($k)) {
              continue;
            }
            $node->set($k, $v);
          }
          $node->setPublished();
        }
        $node->save();

        $this->db->merge('gs_search_import_hash')
          ->keys(['machine_name' => $mnKey])
          ->fields([
            'bundle' => $bundle,
            'nid' => (int) $node->id(),
            'content_hash' => $hash,
            'updated' => time(),
          ])
          ->execute();

        if ($isNew) {
          $stats['created']++;
        }
        else {
          $stats['updated']++;
        }
      }
      $storage->resetCache();
    }

    return $stats;
  }

  /**
   * @param array<string, mixed> $item
   * @param array<string, int|null> $layerCache
   *
   * @return array<string, mixed>
   */
  private function mapValues(string $bundle, array $item, array &$layerCache): array {
    $title = mb_substr(trim((string) ($item['title'] ?? '')), 0, 250);
    if ($bundle === 'gs_bible_scene') {
      return [
        'title' => $title,
        'body' => ['value' => (string) ($item['body'] ?? ''), 'format' => 'plain_text'],
        'field_search_machine_name' => mb_substr((string) $item['machine_name'], 0, 255),
        'field_search_domain' => (string) ($item['domain'] ?? 'globalbiblehistory.app'),
        'field_search_layer' => mb_substr((string) ($item['layer'] ?? ''), 0, 128),
        'field_search_scripture' => mb_substr((string) ($item['scripture_ref'] ?? ''), 0, 255),
        'field_search_image' => mb_substr((string) ($item['image_path'] ?? ''), 0, 512),
        'field_search_source' => mb_substr((string) ($item['source'] ?? ''), 0, 512),
        'field_search_map_link' => mb_substr((string) ($item['map_link'] ?? ''), 0, 1024),
        'field_search_access_tier' => (string) ($item['access_tier'] ?? 'public'),
        'field_search_sensitivity' => (string) ($item['sensitivity'] ?? 'standard'),
        'field_search_pin_keys' => implode(',', array_map('strval', (array) ($item['pin_keys'] ?? []))),
      ];
    }
    if ($bundle === 'gs_site_page') {
      return [
        'title' => $title,
        'body' => ['value' => (string) ($item['body'] ?? ''), 'format' => 'plain_text'],
        'field_search_machine_name' => mb_substr((string) $item['machine_name'], 0, 255),
        'field_search_domain' => (string) ($item['domain'] ?? 'globalstatus.app'),
        'field_search_page_kind' => mb_substr((string) ($item['page_kind'] ?? 'landing'), 0, 64),
        'field_search_summary' => (string) ($item['summary'] ?? ''),
        'field_search_url' => mb_substr((string) ($item['url'] ?? ''), 0, 1024),
        'field_search_map_link' => mb_substr((string) ($item['map_link'] ?? ''), 0, 1024),
        'field_search_source' => mb_substr((string) ($item['source'] ?? ''), 0, 512),
        'field_search_access_tier' => (string) ($item['access_tier'] ?? 'public'),
      ];
    }

    // gs_pin mapping (reuses existing gs_pin fields).
    $vals = [
      'title' => $title,
      'field_machine_name' => mb_substr((string) $item['machine_name'], 0, 255),
      'field_summary' => mb_substr((string) ($item['summary'] ?? $title), 0, 1000),
      'field_details' => (string) ($item['details'] ?? ''),
      'field_origin' => mb_substr((string) ($item['origin'] ?? ''), 0, 255),
      'field_pin_type' => mb_substr((string) ($item['pin_type'] ?? 'pin'), 0, 128),
      'field_place' => mb_substr((string) ($item['place'] ?? ''), 0, 255),
      'field_date_label' => mb_substr((string) ($item['date_label'] ?? ''), 0, 255),
    ];
    if (isset($item['year_start']) && is_numeric($item['year_start'])) {
      $vals['field_year_start'] = (int) $item['year_start'];
    }
    if (isset($item['year_end']) && is_numeric($item['year_end'])) {
      $vals['field_year_end'] = (int) $item['year_end'];
    }
    if (isset($item['lat'], $item['lon']) && is_numeric($item['lat']) && is_numeric($item['lon'])) {
      $lat = (float) $item['lat'];
      $lon = (float) $item['lon'];
      if (abs($lat) <= 90 && abs($lon) <= 180) {
        $vals['field_geo'] = [
          'value' => sprintf('POINT (%F %F)', $lon, $lat),
        ];
      }
    }
    $layerKey = (string) ($item['layer'] ?? '');
    if ($layerKey !== '') {
      if (!array_key_exists($layerKey, $layerCache)) {
        $lids = $this->etm->getStorage('node')->getQuery()
          ->accessCheck(FALSE)
          ->condition('type', 'gs_layer')
          ->condition('field_machine_name', $layerKey)
          ->range(0, 1)
          ->execute();
        $layerCache[$layerKey] = $lids ? (int) reset($lids) : NULL;
      }
      if (!empty($layerCache[$layerKey])) {
        $vals['field_layers'] = [['target_id' => $layerCache[$layerKey]]];
      }
    }
    return $vals;
  }

}
