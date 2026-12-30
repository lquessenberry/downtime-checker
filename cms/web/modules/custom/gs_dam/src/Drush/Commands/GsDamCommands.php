<?php

declare(strict_types=1);

namespace Drupal\gs_dam\Drush\Commands;

use Drupal\gs_dam\DamImporter;
use Drupal\gs_dam\DamScanner;
use Drupal\gs_dam\DamStore;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * DAM import, rescan, and status commands.
 */
final class GsDamCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    #[Autowire(service: 'gs_dam.importer')]
    private readonly DamImporter $importer,
    #[Autowire(service: 'gs_dam.scanner')]
    private readonly DamScanner $scanner,
    #[Autowire(service: 'gs_dam.store')]
    private readonly DamStore $store,
  ) {
    parent::__construct();
  }

  #[CLI\Command(name: 'gs:dam-import', aliases: ['gs-dam-import'])]
  #[CLI\Argument(name: 'path', description: 'Catalog directory or a single batch-NNN.json file.')]
  #[CLI\Usage(name: 'drush gs:dam-import data/dam-catalog', description: 'Import every catalog batch. Safe to re-run.')]
  #[CLI\Usage(name: 'drush gs:dam-import data/dam-catalog/batch-001.json', description: 'Import one batch from a later screenshot capture.')]
  public function import(?string $path = NULL): void {
    $path = $path ?: (dirname(DRUPAL_ROOT) . '/data/dam-catalog');
    if (is_file($path)) {
      $stats = $this->importer->importBatchFile($path);
    }
    else {
      $stats = $this->importer->importDirectory($path);
    }
    $this->output()->writeln(json_encode($stats));
  }

  #[CLI\Command(name: 'gs:dam-rescan', aliases: ['gs-dam-rescan'])]
  #[CLI\Usage(name: 'drush gs:dam-rescan', description: 'Rebuild the catalog from disk and import new checksums only.')]
  public function rescan(): void {
    $stats = $this->scanner->rescan(TRUE);
    $this->output()->writeln(json_encode($stats));
  }

  #[CLI\Command(name: 'gs:dam-status', aliases: ['gs-dam-status'])]
  public function status(): void {
    $this->output()->writeln(json_encode($this->store->stats()));
  }

}
