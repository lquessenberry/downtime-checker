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
        $cmd = 'python3 ' . escapeshellarg($script)
          . ' --root ' . escapeshellarg($this->repo())
          . ' --out ' . escapeshellarg($this->catalog());
        exec($cmd, $output, $code);
        if ($code !== 0) {
          throw new \RuntimeException('Catalog rescan failed.');
        }
      }
    }
    if (!is_file($this->catalog() . '/manifest.json')) {
      throw new \RuntimeException('No DAM catalog manifest at ' . $this->catalog());
    }
    return $this->importer->importDirectory($this->catalog());
  }

}
