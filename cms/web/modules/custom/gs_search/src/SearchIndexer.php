<?php

declare(strict_types=1);

namespace Drupal\gs_search;

use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\State\StateInterface;
use Drupal\node\NodeInterface;
use Psr\Log\LoggerInterface;

/**
 * Coordinates Meilisearch index configuration, batch indexing, queue sync,
 * and Drupal-vs-Meilisearch verification.
 */
final class SearchIndexer {

  public const INDEX_CONTENT = 'gs_content';
  public const INDEX_SITE_PAGES = 'gs_site_pages';
  public const STATE_LAST_REINDEX = 'gs_search.last_reindex';

  private readonly LoggerInterface $log;

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly Connection $db,
    private readonly MeiliClient $client,
    private readonly SearchDocumentBuilder $builder,
    private readonly StateInterface $state,
    $loggerFactory,
  ) {
    $this->log = $loggerFactory->get('gs_search');
  }

  public function isConfigured(): bool {
    return $this->client->isConfigured();
  }

  /**
   * Ensures both Meilisearch indexes exist with filterable/searchable/geo settings.
   *
   * @return array<string, mixed>
   */
  public function setupIndexes(): array {
    $out = [];
    foreach ([self::INDEX_CONTENT, self::INDEX_SITE_PAGES] as $uid) {
      $r = $this->client->ensureIndex($uid, 'id');
      $settings = [
        'searchableAttributes' => [
          'title',
          'scripture_ref',
          'summary',
          'place',
          'body',
          'layer',
          'date_label',
          'source',
          'domains',
        ],
        'filterableAttributes' => [
          'domains',
          'primary_domain',
          'type',
          'layer',
          'page_kind',
          'access_tier',
          'is_public',
          'published',
          'sensitivity',
          'has_geo',
          'source',
          '_geo',
        ],
        'sortableAttributes' => [
          'year_start',
          'year_end',
          'updated_at',
          '_geo',
        ],
        'rankingRules' => [
          'words',
          'typo',
          'proximity',
          'attribute',
          'sort',
          'exactness',
        ],
      ];
      $s = $this->client->updateSettings($uid, $settings);
      if (!empty($s['data']['taskUid'])) {
        $this->client->waitForTask((int) $s['data']['taskUid'], 30);
      }
      $out[$uid] = ['ensure' => $r['ok'], 'settings' => $s['ok']];
    }
    return $out;
  }

  /**
   * Batch reindexes indexable Drupal nodes into Meilisearch.
   *
   * @param string|null $bundleFilter
   *   Specific bundle or NULL/'all' for all indexable bundles.
   *
   * @return array<string, mixed>
   */
  public function reindex(?string $bundleFilter = NULL, int $batchSize = 200): array {
    $t0 = microtime(TRUE);
    $bundles = ($bundleFilter && $bundleFilter !== 'all')
      ? [$bundleFilter]
      : SearchDocumentBuilder::INDEXABLE_BUNDLES;

    $storage = $this->etm->getStorage('node');
    $this->builder->resetCaches();
    $stats = [
      'bundles' => [],
      'indexed' => 0,
      'site_pages_indexed' => 0,
      'errors' => 0,
      'tasks' => 0,
    ];

    foreach ($bundles as $bundle) {
      $nids = $storage->getQuery()
        ->accessCheck(FALSE)
        ->condition('type', $bundle)
        ->sort('nid', 'ASC')
        ->execute();
      $count = 0;
      foreach (array_chunk(array_values($nids), max(25, $batchSize)) as $chunk) {
        $docs = [];
        $siteDocs = [];
        $nodes = $storage->loadMultiple($chunk);
        foreach ($nodes as $node) {
          if (!$node instanceof NodeInterface) {
            continue;
          }
          $doc = $this->builder->build($node);
          if ($doc === NULL) {
            continue;
          }
          $docs[] = $doc;
          if ($bundle === 'gs_site_page') {
            $siteDocs[] = $doc;
          }
        }
        $storage->resetCache();

        if ($docs) {
          $res = $this->client->addDocuments(self::INDEX_CONTENT, $docs);
          if ($res['ok']) {
            $count += count($docs);
            $stats['indexed'] += count($docs);
            if (!empty($res['data']['taskUid'])) {
              $this->client->waitForTask((int) $res['data']['taskUid'], 60);
              $stats['tasks']++;
            }
          }
          else {
            $stats['errors']++;
            $this->log->error('Meili batch error for @b: @e', ['@b' => $bundle, '@e' => $res['error'] ?? 'unknown']);
          }
        }
        if ($siteDocs) {
          $res2 = $this->client->addDocuments(self::INDEX_SITE_PAGES, $siteDocs);
          if ($res2['ok']) {
            $stats['site_pages_indexed'] += count($siteDocs);
            if (!empty($res2['data']['taskUid'])) {
              $this->client->waitForTask((int) $res2['data']['taskUid'], 60);
            }
          }
        }
      }
      $stats['bundles'][$bundle] = $count;
    }

    $stats['seconds'] = round(microtime(TRUE) - $t0, 2);
    $this->state->set(self::STATE_LAST_REINDEX, $stats);
    return $stats;
  }

  /**
   * Processes queued insert/update/delete operations from Drupal hooks.
   *
   * @return array{processed: int, upserted: int, deleted: int, errors: int}
   */
  public function processQueue(int $limit = 200): array {
    $rows = $this->db->select('gs_search_queue', 'q')
      ->fields('q', ['nid', 'bundle', 'op'])
      ->orderBy('changed', 'ASC')
      ->range(0, $limit)
      ->execute()
      ->fetchAll();

    $out = ['processed' => 0, 'upserted' => 0, 'deleted' => 0, 'errors' => 0];
    if (!$rows) {
      return $out;
    }

    $storage = $this->etm->getStorage('node');
    $upsertDocs = [];
    $siteUpserts = [];
    $deleteIds = [];
    $siteDeletes = [];
    $doneNids = [];

    foreach ($rows as $row) {
      $nid = (int) $row->nid;
      $bundle = (string) $row->bundle;
      $docId = $bundle . '__' . $nid;
      $doneNids[] = $nid;
      if ($row->op === 'delete') {
        $deleteIds[] = $docId;
        if ($bundle === 'gs_site_page') {
          $siteDeletes[] = $docId;
        }
        continue;
      }
      $node = $storage->load($nid);
      if (!$node instanceof NodeInterface) {
        $deleteIds[] = $docId;
        if ($bundle === 'gs_site_page') {
          $siteDeletes[] = $docId;
        }
        continue;
      }
      $doc = $this->builder->build($node);
      if ($doc !== NULL) {
        $upsertDocs[] = $doc;
        if ($bundle === 'gs_site_page') {
          $siteUpserts[] = $doc;
        }
      }
    }
    $storage->resetCache();

    $ok = TRUE;
    if ($upsertDocs) {
      $r = $this->client->addDocuments(self::INDEX_CONTENT, $upsertDocs);
      $ok = $ok && $r['ok'];
      $out['upserted'] = count($upsertDocs);
    }
    if ($siteUpserts) {
      $this->client->addDocuments(self::INDEX_SITE_PAGES, $siteUpserts);
    }
    if ($deleteIds) {
      $r = $this->client->deleteDocuments(self::INDEX_CONTENT, $deleteIds);
      $ok = $ok && $r['ok'];
      $out['deleted'] = count($deleteIds);
    }
    if ($siteDeletes) {
      $this->client->deleteDocuments(self::INDEX_SITE_PAGES, $siteDeletes);
    }

    if ($ok && $doneNids) {
      $this->db->delete('gs_search_queue')->condition('nid', $doneNids, 'IN')->execute();
      $out['processed'] = count($doneNids);
    }
    else {
      $out['errors']++;
    }
    return $out;
  }

  /**
   * Computes Drupal vs Meilisearch counts for verification.
   *
   * @return array<string, mixed>
   */
  public function verify(): array {
    $drupalCounts = [];
    $drupalTotal = 0;
    foreach (SearchDocumentBuilder::INDEXABLE_BUNDLES as $bundle) {
      $c = (int) $this->db->select('node_field_data', 'n')
        ->condition('n.type', $bundle)
        ->countQuery()
        ->execute()
        ->fetchField();
      if ($c > 0) {
        $drupalCounts[$bundle] = $c;
        $drupalTotal += $c;
      }
    }

    $meiliStats = $this->client->stats(self::INDEX_CONTENT);
    $meiliSitesStats = $this->client->stats(self::INDEX_SITE_PAGES);

    $facetRes = $this->client->search(self::INDEX_CONTENT, [
      'q' => '',
      'limit' => 0,
      'facets' => ['type', 'domains', 'access_tier', 'sensitivity'],
    ]);

    return [
      'health' => $this->client->health()['data'] ?? NULL,
      'drupal_total' => $drupalTotal,
      'drupal_by_type' => $drupalCounts,
      'meili_total' => $meiliStats['data']['numberOfDocuments'] ?? NULL,
      'meili_site_pages' => $meiliSitesStats['data']['numberOfDocuments'] ?? NULL,
      'meili_facets' => $facetRes['data']['facetDistribution'] ?? [],
      'queue_pending' => (int) $this->db->select('gs_search_queue', 'q')->countQuery()->execute()->fetchField(),
    ];
  }

}
