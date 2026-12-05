<?php

declare(strict_types=1);

namespace Drupal\gs_persona\Drush\Commands;

use Drupal\gs_persona\Coverage;
use Drupal\gs_persona\Seeder;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * drush gs:persona:seed, gs:persona:coverage.
 */
final class GsPersonaCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    #[Autowire(service: 'gs_persona.seeder')]
    private readonly Seeder $seeder,
    #[Autowire(service: 'gs_persona.coverage')]
    private readonly Coverage $coverage,
  ) {
    parent::__construct();
  }

  #[CLI\Command(name: 'gs:persona:seed', aliases: ['gs-persona-seed'])]
  #[CLI\Option(name: 'relink', description: 'Also add seed layers and landings that existing personas are missing (adds only).')]
  #[CLI\Usage(name: 'drush gs:persona:seed', description: 'Create missing hypothesis personas and tag content. Add-only: never overwrites edits.')]
  public function seed(array $options = ['relink' => FALSE]): void {
    $this->output()->writeln(json_encode($this->seeder->seed((bool) $options['relink'])));
  }

  #[CLI\Command(name: 'gs:persona:coverage', aliases: ['gs-persona-coverage'])]
  #[CLI\Usage(name: 'drush gs:persona:coverage', description: 'Tagged content per persona, fewest first, with gaps.')]
  public function coverage(): void {
    foreach ($this->coverage->report() as $r) {
      $this->output()->writeln(sprintf('%-22s content %-3d %s', $r['title'], $r['content_total'], $r['is_gap'] ? 'GAP: ' . implode('; ', $r['gaps']) : 'covered'));
    }
  }

}
