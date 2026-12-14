<?php

declare(strict_types=1);

namespace Drupal\gs_marketing\Drush\Commands;

use Drupal\gs_marketing\Autopilot\Drafter;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * drush gs:autopilot: draft content calendar items from site data into the approval queue.
 */
final class AutopilotCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    #[Autowire(service: 'gs_marketing.autopilot')]
    private readonly Drafter $drafter,
  ) {
    parent::__construct();
  }

  #[CLI\Command(name: 'gs:autopilot', aliases: ['gs-autopilot'])]
  #[CLI\Option(name: 'dry-run', description: 'List what would be drafted; write nothing.')]
  #[CLI\Usage(name: 'drush gs:autopilot --dry-run', description: 'Preview drafts. Nothing is ever posted or sent.')]
  public function autopilot(array $options = ['dry-run' => FALSE]): void {
    $r = $this->drafter->run(NULL, (bool) $options['dry-run']);
    $this->output()->writeln(sprintf('%s: %d queued for approval, %d blocked by rules, %d already drafted, %d created. Nothing was posted or sent.',
      $r['dry_run'] ? 'DRY RUN' : 'Autopilot', $r['queued'], $r['blocked'], $r['skipped'], $r['created']));
    foreach ($r['items'] as $line) {
      $this->output()->writeln('  ' . $line);
    }
  }

}
