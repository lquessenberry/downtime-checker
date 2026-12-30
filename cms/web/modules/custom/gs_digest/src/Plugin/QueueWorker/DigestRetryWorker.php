<?php

declare(strict_types=1);

namespace Drupal\gs_digest\Plugin\QueueWorker;

use Drupal\Core\Plugin\ContainerFactoryPluginInterface;
use Drupal\Core\Queue\QueueWorkerBase;
use Drupal\gs_digest\DigestCronService;
use Drupal\gs_digest\DigestStore;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Retries failed digest deliveries and queued feature-drop reconciliations.
 *
 * @QueueWorker(
 *   id = "gs_digest_ingest_retry",
 *   title = @Translation("Retry failed gs_digest deliveries"),
 *   cron = {"time" = 30}
 * )
 */
final class DigestRetryWorker extends QueueWorkerBase implements ContainerFactoryPluginInterface {

  private const MAX_ATTEMPTS = 5;

  public function __construct(
    array $configuration,
    $plugin_id,
    $plugin_definition,
    private readonly DigestStore $store,
    private readonly DigestCronService $cron,
  ) {
    parent::__construct($configuration, $plugin_id, $plugin_definition);
  }

  public static function create(ContainerInterface $container, array $configuration, $plugin_id, $plugin_definition): static {
    return new static(
      $configuration,
      $plugin_id,
      $plugin_definition,
      $container->get('gs_digest.store'),
      $container->get('gs_digest.cron'),
    );
  }

  public function processItem($data): void {
    if (!is_array($data)) {
      return;
    }
    $attempts = (int) ($data['attempts'] ?? 0) + 1;
    try {
      if (($data['kind'] ?? 'payload') === 'reconcile_signal') {
        $this->cron->reconcileSingleSignal((string) ($data['signal_id'] ?? ''));
      }
      elseif (is_array($data['payload'] ?? NULL)) {
        $this->store->ingestUpdate($data['payload']);
      }
    }
    catch (\Throwable $e) {
      if ($attempts < self::MAX_ATTEMPTS) {
        $data['attempts'] = $attempts;
        $data['last_error'] = $e->getMessage();
        $this->cron->enqueueRaw($data);
      }
      else {
        $this->cron->recordDeadLetter($data, $e->getMessage());
      }
    }
  }

}
