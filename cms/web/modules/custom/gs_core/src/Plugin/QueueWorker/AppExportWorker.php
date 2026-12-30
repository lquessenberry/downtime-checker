<?php

declare(strict_types=1);

namespace Drupal\gs_core\Plugin\QueueWorker;

use Drupal\Core\Plugin\ContainerFactoryPluginInterface;
use Drupal\Core\Queue\DelayedRequeueException;
use Drupal\Core\Queue\QueueWorkerBase;
use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\Core\Queue\Attribute\QueueWorker;
use Drupal\gs_core\Export\ExportScheduler;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Regenerates the static app export once saves have settled (cron path).
 */
#[QueueWorker(
  id: ExportScheduler::QUEUE,
  title: new TranslatableMarkup('Global Status app export'),
  cron: ['time' => 60],
)]
final class AppExportWorker extends QueueWorkerBase implements ContainerFactoryPluginInterface {

  public function __construct(array $configuration, $plugin_id, $plugin_definition, private readonly ExportScheduler $scheduler) {
    parent::__construct($configuration, $plugin_id, $plugin_definition);
  }

  public static function create(ContainerInterface $container, array $configuration, $plugin_id, $plugin_definition): static {
    return new static($configuration, $plugin_id, $plugin_definition, $container->get('gs_core.export_scheduler'));
  }

  public function processItem($data): void {
    $wait = $this->scheduler->dueIn();
    if ($wait === NULL) {
      // Already exported (drush gs:export or the terminate path).
      $this->scheduler->clearQueued();
      return;
    }
    if ($wait > 0) {
      // Still within the debounce window: try again after it.
      throw new DelayedRequeueException($wait);
    }
    $this->scheduler->clearQueued();
    $this->scheduler->runIfDue(TRUE);
  }

}
