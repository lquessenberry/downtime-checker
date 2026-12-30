<?php

declare(strict_types=1);

namespace Drupal\gs_core\Export;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Lock\LockBackendInterface;
use Drupal\Core\Queue\QueueFactory;
use Drupal\Core\State\StateInterface;
use Drupal\Component\Datetime\TimeInterface;

/**
 * Queued, debounced export: many saves in a row produce one export.
 *
 * A save marks the export dirty and enqueues one item (only if none is
 * pending). The item runs once no save has happened for debounce_seconds,
 * from cron or right after a response has been sent (kernel.terminate), so an
 * editor never waits on it. A lock keeps two workers from exporting at once.
 */
final class ExportScheduler {

  public const QUEUE = 'gs_core_app_export';
  private const STATE_DIRTY = 'gs_core.export_dirty_at';
  private const STATE_QUEUED = 'gs_core.export_queued';

  public function __construct(
    private readonly StateInterface $state,
    private readonly QueueFactory $queues,
    private readonly ConfigFactoryInterface $configFactory,
    private readonly TimeInterface $time,
    private readonly LockBackendInterface $lock,
    private readonly AppExporter $exporter,
  ) {}

  public function markDirty(): void {
    $now = $this->time->getCurrentTime();
    // Bulk saves (imports) write state at most once a second.
    if ($this->state->get(self::STATE_DIRTY) === $now && $this->state->get(self::STATE_QUEUED)) {
      return;
    }
    $this->state->set(self::STATE_DIRTY, $now);
    if (!$this->state->get(self::STATE_QUEUED)) {
      $this->queues->get(self::QUEUE)->createItem(['at' => $this->time->getCurrentTime()]);
      $this->state->set(self::STATE_QUEUED, TRUE);
    }
  }

  public function debounce(): int {
    return max(0, (int) ($this->configFactory->get('gs_core.settings')->get('export.debounce_seconds') ?? 30));
  }

  /**
   * Seconds left before the export may run; 0 when due, NULL when clean.
   */
  public function dueIn(): ?int {
    $dirty = $this->state->get(self::STATE_DIRTY);
    if (!$dirty) {
      return NULL;
    }
    return max(0, ($dirty + $this->debounce()) - $this->time->getCurrentTime());
  }

  /**
   * Exports now if due (or forced). Returns stats, or NULL when nothing ran.
   */
  public function runIfDue(bool $force = FALSE): ?array {
    $due = $this->dueIn();
    if (!$force && ($due === NULL || $due > 0)) {
      return NULL;
    }
    if (!$this->lock->acquire('gs_core_app_export', 300)) {
      return NULL;
    }
    try {
      $startedDirty = $this->state->get(self::STATE_DIRTY);
      $stats = $this->exporter->export();
      // A save that landed during the export keeps the flag set for the next run.
      if ($this->state->get(self::STATE_DIRTY) === $startedDirty) {
        $this->state->delete(self::STATE_DIRTY);
      }
      return $stats;
    }
    finally {
      $this->lock->release('gs_core_app_export');
    }
  }

  public function clearQueued(): void {
    $this->state->delete(self::STATE_QUEUED);
  }

  /**
   * Processes the pending queue item if its debounce has passed.
   */
  public function processQueue(): ?array {
    $queue = $this->queues->get(self::QUEUE);
    $due = $this->dueIn();
    if (!$queue->numberOfItems() || ($due ?? 0) > 0) {
      return NULL;
    }
    $item = $queue->claimItem(300);
    if (!$item) {
      return NULL;
    }
    $queue->deleteItem($item);
    $this->clearQueued();
    // Already exported (drush gs:export ran meanwhile): just drop the item.
    if ($due === NULL) {
      return NULL;
    }
    $stats = $this->runIfDue(TRUE);
    // Saves during the export: queue one more pass.
    if ($this->dueIn() !== NULL) {
      $this->markDirty();
    }
    return $stats;
  }

}
