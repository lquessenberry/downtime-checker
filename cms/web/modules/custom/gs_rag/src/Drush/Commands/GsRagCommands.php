<?php

declare(strict_types=1);

namespace Drupal\gs_rag\Drush\Commands;

use Drupal\Core\Database\Connection;
use Drupal\gs_rag\RagExport;
use Drupal\gs_rag\RagIndexer;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * drush gs:rag:build, gs:rag:status, gs:rag:import-vectors.
 */
final class GsRagCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    #[Autowire(service: 'gs_rag.indexer')]
    private readonly RagIndexer $indexer,
    #[Autowire(service: 'database')]
    private readonly Connection $db,
  ) {
    parent::__construct();
  }

  #[CLI\Command(name: 'gs:rag:build', aliases: ['gs-rag-build'])]
  #[CLI\Usage(name: 'drush gs:rag:build', description: 'Rebuild the chunks and decisions now (then run gs:export to publish).')]
  public function build(): void {
    $s = $this->indexer->build();
    $this->output()->writeln(json_encode($s));
  }

  #[CLI\Command(name: 'gs:rag:status', aliases: ['gs-rag-status'])]
  #[CLI\Usage(name: 'drush gs:rag:status', description: 'Chunk, decision and vector counts.')]
  public function status(): void {
    $chunks = (int) $this->db->query('SELECT COUNT(*) FROM {gs_rag_chunk}')->fetchField();
    $missing = (int) $this->db->query('SELECT COUNT(DISTINCT c.hash) FROM {gs_rag_chunk} c LEFT JOIN {gs_rag_vector} v ON v.hash = c.hash AND v.model = :m WHERE v.hash IS NULL', [':m' => RagExport::MODEL])->fetchField();
    $byReason = $this->db->query('SELECT decision, reason, COUNT(*) AS n FROM {gs_rag_decision} GROUP BY decision, reason ORDER BY decision, n DESC')->fetchAll();
    $this->output()->writeln(sprintf('chunks %d, missing vectors %d, pending rebuild %s', $chunks, $missing, $this->indexer->isPending() ? 'yes' : 'no'));
    foreach ($byReason as $r) {
      $this->output()->writeln(sprintf('  %-8s %-28s %d', $r->decision, $r->reason, $r->n));
    }
  }

  #[CLI\Command(name: 'gs:rag:import-vectors', aliases: ['gs-rag-import'])]
  #[CLI\Argument(name: 'file', description: 'JSON file {"model":..., "vectors": {hash: base64 int8}}.')]
  #[CLI\Usage(name: 'drush gs:rag:import-vectors /tmp/v.json', description: 'Store vectors made by the box-side embedder (hashes not in the index are ignored).')]
  public function importVectors(string $file): void {
    $d = json_decode((string) file_get_contents($file), TRUE, 512, JSON_THROW_ON_ERROR);
    if (($d['model'] ?? '') !== RagExport::MODEL) {
      throw new \RuntimeException('Model mismatch: expected ' . RagExport::MODEL);
    }
    $valid = array_flip($this->db->query('SELECT DISTINCT hash FROM {gs_rag_chunk}')->fetchCol());
    $n = 0;
    $skipped = 0;
    foreach ($d['vectors'] ?? [] as $hash => $b64) {
      if (!isset($valid[$hash]) || strlen((string) base64_decode($b64, TRUE)) !== RagExport::DIMS) {
        $skipped++;
        continue;
      }
      $this->db->merge('gs_rag_vector')->keys(['hash' => $hash, 'model' => RagExport::MODEL])->fields(['vec' => $b64])->execute();
      $n++;
    }
    $this->output()->writeln("imported $n, skipped $skipped");
  }

}
