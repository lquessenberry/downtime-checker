<?php

declare(strict_types=1);

namespace Drupal\gs_core\Drush\Commands;

use Drupal\gs_core\Export\AppExporter;
use Drupal\gs_core\Export\ExportScheduler;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * drush gs:export: regenerate the static app export now.
 */
final class GsExportCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    #[Autowire(service: 'gs_core.app_exporter')]
    private readonly AppExporter $exporter,
    #[Autowire(service: 'gs_core.export_scheduler')]
    private readonly ExportScheduler $scheduler,
  ) {
    parent::__construct();
  }

  #[CLI\Command(name: 'gs:export', aliases: ['gs-export'])]
  #[CLI\Option(name: 'dry-run', description: 'Build in memory and print sizes; write nothing.')]
  #[CLI\Option(name: 'json', description: 'Print the stats as JSON.')]
  #[CLI\Usage(name: 'drush gs:export', description: 'Write the hashed export and app-config.json.')]
  public function export(array $options = ['dry-run' => FALSE, 'json' => FALSE]): void {
    $stats = $options['dry-run'] ? $this->exporter->export(FALSE) : $this->scheduler->runIfDue(TRUE);
    if ($stats === NULL) {
      $this->logger()->warning('Another export is running; try again in a moment.');
      return;
    }
    if (!$options['dry-run']) {
      $this->scheduler->clearQueued();
    }
    if ($options['json']) {
      $this->output()->writeln(json_encode($stats, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
      return;
    }
    $this->output()->writeln(sprintf('revision %s: %d files, %.1f KB (%.1f KB gzip), build %.0f ms, total %.0f ms, %d written%s',
      $stats['revision'], $stats['files'], $stats['bytes'] / 1024, $stats['gz_bytes'] / 1024, $stats['build_ms'], $stats['ms'],
      $stats['written'], $options['dry-run'] ? ' (dry run)' : ''));
    foreach ($stats['entries'] as $name => $e) {
      $this->output()->writeln(sprintf('  %-22s %-44s %8.1f KB %7.1f KB gz  %s', $name, $e['path'], $e['bytes'] / 1024, $e['gz_bytes'] / 1024, $e['count'] ?? ''));
    }
  }

}
