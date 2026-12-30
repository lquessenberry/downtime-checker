<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

/**
 * Rescans known roots and imports new checksums without duplicating existing ones.
 */
final class DamScanner {

  public function __construct(
    private readonly DamImporter $importer,
    private readonly string $repoRoot = '',
    private readonly string $catalogDir = '',
  ) {}

  private function repo(): string {
    return $this->repoRoot !== '' ? $this->repoRoot : \Drupal\gs_dam\StreamWrapper\DamStreamWrapper::repoRoot();
  }

  private function catalog(): string {
    return $this->catalogDir !== '' ? $this->catalogDir : DamPaths::catalogDir();
  }

  /**
   * @return array<string, mixed>
   */
  public function rescan(bool $rebuildCatalog = TRUE): array {
    if ($rebuildCatalog) {
      $script = $this->repo() . '/cms/scripts/dam_catalog.py';
      if (!is_file($script)) {
        $script = DamPaths::cmsRoot() . '/scripts/dam_catalog.py';
      }
      if (is_file($script)) {
        $previous = $this->readCatalogAssets($this->catalog());
        $cmd = 'python3 ' . escapeshellarg($script)
          . ' --root ' . escapeshellarg($this->repo())
          . ' --out ' . escapeshellarg($this->catalog());
        exec($cmd, $output, $code);
        if ($code !== 0) {
          throw new \RuntimeException('Catalog rescan failed.');
        }
        $this->restoreMissingCatalogAssets($this->catalog(), $previous);
      }
    }
    if (!is_file($this->catalog() . '/manifest.json')) {
      throw new \RuntimeException('No DAM catalog manifest at ' . $this->catalog());
    }
    return $this->importer->importDirectory($this->catalog());
  }

  /**
   * @return list<array<string, mixed>>
   */
  private function readCatalogAssets(string $dir): array {
    $manifestFile = rtrim($dir, '/') . '/manifest.json';
    if (!is_file($manifestFile)) {
      return [];
    }
    $assets = [];
    $manifest = json_decode((string) file_get_contents($manifestFile), TRUE);
    foreach (($manifest['batches'] ?? []) as $batch) {
      $file = rtrim($dir, '/') . '/' . $batch;
      if (!is_file($file)) {
        continue;
      }
      $payload = json_decode((string) file_get_contents($file), TRUE);
      foreach (($payload['assets'] ?? []) as $asset) {
        if (is_array($asset) && !empty($asset['sha256'])) {
          $assets[] = $asset;
        }
      }
    }
    return $assets;
  }

  /**
   * Keep catalog rows the new scan missed when the file or remote asset remains.
   *
   * @param list<array<string, mixed>> $previous
   */
  private function restoreMissingCatalogAssets(string $dir, array $previous): void {
    if ($previous === []) {
      return;
    }
    $current = $this->readCatalogAssets($dir);
    $seen = [];
    foreach ($current as $asset) {
      $seen[(string) $asset['sha256']] = TRUE;
    }
    $restored = [];
    foreach ($previous as $asset) {
      $sha = (string) ($asset['sha256'] ?? '');
      if ($sha === '' || isset($seen[$sha])) {
        continue;
      }
      $path = (string) ($asset['path'] ?? '');
      $remote = (string) ($asset['remote_url'] ?? '');
      $local = $path !== '' ? $this->repo() . '/' . $path : '';
      if (($local !== '' && is_file($local)) || $remote !== '') {
        $restored[] = $asset;
        $seen[$sha] = TRUE;
      }
    }
    if ($restored === []) {
      return;
    }
    $merged = array_merge($current, $restored);
    $batchSize = 80;
    foreach (glob(rtrim($dir, '/') . '/batch-*.json') ?: [] as $old) {
      unlink($old);
    }
    $batches = [];
    $total = count($merged);
    $batchCount = (int) max(1, (int) ceil($total / $batchSize));
    for ($i = 0; $i < $total; $i += $batchSize) {
      $chunk = array_slice($merged, $i, $batchSize);
      $index = (int) ($i / $batchSize) + 1;
      $name = sprintf('batch-%03d.json', $index);
      file_put_contents(rtrim($dir, '/') . '/' . $name, json_encode([
        'format' => 'gs-dam-catalog-v1',
        'batch' => ['index' => $index, 'size' => count($chunk), 'total_batches' => $batchCount, 'total_assets' => $total],
        'assets' => $chunk,
      ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
      $batches[] = $name;
    }
    $manifestFile = rtrim($dir, '/') . '/manifest.json';
    $manifest = is_file($manifestFile) ? (json_decode((string) file_get_contents($manifestFile), TRUE) ?: []) : [];
    $manifest['total_assets'] = $total;
    $manifest['batches'] = $batches;
    file_put_contents($manifestFile, json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n");
  }

}
