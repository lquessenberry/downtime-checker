<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Drush\Commands;

use Drupal\gs_ma\Engine\Flag;
use Drush\Commands\DrushCommands;

/**
 * Status and a dry-run cron pass. Never sends mail while dry run is on.
 */
final class MaCommands extends DrushCommands {

  /**
   * Show flag, dry-run mode and list counts. Never prints emails.
   *
   * @command gs:ma-status
   */
  public function status(): void {
    $engine = \Drupal::service('gs_ma.engine');
    $report = $engine->report();
    $this->output()->writeln('enabled=' . (Flag::enabled() ? '1' : '0'));
    $this->output()->writeln('resend_dry_run=' . (Flag::resendDryRun() ? '1' : '0'));
    $this->output()->writeln('push_dry_run=' . (Flag::pushDryRun() ? '1' : '0'));
    $this->output()->writeln('list_globalstatus=' . (int) $report['lists']['globalstatus']);
    $this->output()->writeln('list_quietearth=' . (int) $report['lists']['quietearth']);
  }

  /**
   * Run one automation pass. Dry run logs only.
   *
   * @command gs:ma-run
   */
  public function run(): void {
    if (!Flag::enabled()) {
      $this->output()->writeln('GS_MA_ENABLED is off; nothing ran.');
      return;
    }
    $engine = \Drupal::service('gs_ma.engine');
    $now = \Drupal::time()->getRequestTime();
    $engine->rebuildSegments($now);
    $engine->enrollFromTriggers($now);
    $counts = $engine->runDue($now, 40);
    $this->output()->writeln(json_encode($counts));
  }

}
