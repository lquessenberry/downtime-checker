<?php

declare(strict_types=1);

namespace Drupal\gs_rag;

use Drupal\Core\Database\Connection;
use Drupal\Core\State\StateInterface;

/**
 * Builds the two public export files (rag, rag-vectors) from the chunk tables.
 *
 * Read-only apart from the rebuild when content changed. Output is
 * deterministic (sorted, no timestamps) so unchanged content keeps its hash.
 */
final class RagExport {

  public const MODEL = 'bge-small-en-v1.5-int8';
  public const DIMS = 384;

  public function __construct(
    private readonly Connection $db,
    private readonly StateInterface $state,
    private readonly RagIndexer $indexer,
  ) {}

  /**
   * @return array{rag: array, 'rag-vectors': array}
   */
  public function files(bool $preview): array {
    if (!$preview && $this->indexer->isPending()) {
      $this->indexer->build();
    }
    $items = [];
    foreach ($this->db->query('SELECT data FROM {gs_rag_chunk} ORDER BY id') as $r) {
      $items[] = json_decode((string) $r->data, TRUE);
    }
    $vecs = $this->db->query('SELECT hash, vec FROM {gs_rag_vector} WHERE model = :m', [':m' => self::MODEL])->fetchAllKeyed();
    $hashes = [];
    $bin = '';
    foreach ($items as $it) {
      $h = $it['hash'];
      if (isset($vecs[$h]) && !isset($hashes[$h])) {
        $hashes[$h] = TRUE;
        $bin .= base64_decode($vecs[$h]);
      }
    }
    $layers = $this->state->get('gs_rag.layer_map', []);
    ksort($layers);
    return [
      'rag' => [
        '$schema' => 'schema/rag.schema.json', 'schema_version' => 1,
        'model' => self::MODEL, 'chunker' => Chunker::VERSION, 'dims' => self::DIMS,
        'layers' => (object) $layers, 'items' => $items,
      ],
      'rag-vectors' => [
        '$schema' => 'schema/rag-vectors.schema.json', 'schema_version' => 1,
        'model' => self::MODEL, 'dims' => self::DIMS, 'quant' => 'int8',
        'hashes' => array_keys($hashes), 'data' => base64_encode($bin),
      ],
    ];
  }

}
