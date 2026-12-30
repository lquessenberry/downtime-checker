<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

/**
 * Idempotent catalog import. Re-running a batch updates metadata and aliases
 * without creating a second media item for the same checksum.
 */
final class DamImporter {

  public function __construct(
    private readonly DamStore $store,
    private readonly MediaFactory $media,
    private readonly LocalStorageBackend $local,
    private readonly SearchBridge $search,
    private readonly VariantBuilder $variants,
  ) {}

  /**
   * @return array<string, int>
   */
  public function importDirectory(string $dir, int $limitBatches = 0): array {
    $manifest = Catalog::readJson(rtrim($dir, '/') . '/manifest.json');
    $files = Catalog::batchFiles($manifest, $dir);
    if ($limitBatches > 0) {
      $files = array_slice($files, 0, $limitBatches);
    }
    $stats = ['created' => 0, 'updated' => 0, 'skipped' => 0, 'media' => 0, 'batches' => 0];
    foreach ($files as $file) {
      $batchStats = $this->importBatchFile($file);
      foreach ($batchStats as $k => $n) {
        $stats[$k] = ($stats[$k] ?? 0) + $n;
      }
      $stats['batches']++;
    }
    return $stats;
  }

  /**
   * @return array<string, int>
   */
  public function importBatchFile(string $file): array {
    $batch = Catalog::readJson($file);
    return $this->importAssets(Catalog::assets($batch));
  }

  /**
   * @param list<array<string, mixed>> $assets
   * @return array<string, int>
   */
  public function importAssets(array $assets): array {
    $stats = ['created' => 0, 'updated' => 0, 'skipped' => 0, 'media' => 0];
    foreach ($assets as $asset) {
      $result = $this->store->upsert($asset);
      $stats[$result['result'] === 'created' ? 'created' : 'updated']++;
      $row = $this->store->load($result['id']);
      if (!$row) {
        $stats['skipped']++;
        continue;
      }
      try {
        $local = $this->local->resolve($row);
        $ids = $this->media->ensure($row, $local);
        $this->store->setMedia($result['id'], $ids['media_id'], $ids['file_id']);
        $stats['media']++;
      }
      catch (\Throwable $e) {
        // Keep the DAM row even if Drupal media creation is unavailable.
      }
      $this->search->indexAsset($row);
      if (($row['visibility'] ?? '') !== 'public') {
        $this->variants->invalidate((string) $row['sha256']);
      }
    }
    return $stats;
  }

}
