<?php

declare(strict_types=1);

namespace Drupal\gs_commerce;

/**
 * Keeps Stripe secrets out of stored Drupal config.
 *
 * docker/env/settings.env.php supplies them at runtime as config overrides.
 * Everything here reads and writes raw storage, which never has overrides.
 */
final class GatewaySecrets {

  public const GATEWAY = 'gs_stripe_test';
  public const CONFIG = 'commerce_payment.commerce_payment_gateway.gs_stripe_test';
  public const KEYS = ['secret_key', 'webhook_signing_secret', 'access_token'];

  /**
   * @param array<string, mixed> $configuration
   *
   * @return array<string, mixed>
   */
  public static function strip(array $configuration): array {
    foreach (self::KEYS as $key) {
      if (array_key_exists($key, $configuration)) {
        $configuration[$key] = '';
      }
    }
    return $configuration;
  }

  /**
   * Clears stored secrets from the gateway config. Safe to rerun.
   *
   * @return bool
   *   TRUE when stored secrets were removed.
   */
  public static function scrub(): bool {
    $storage = \Drupal::service('config.storage');
    $cleared = FALSE;
    $stores = [$storage];
    foreach ($storage->getAllCollectionNames() as $collection) {
      $stores[] = $storage->createCollection($collection);
    }
    foreach ($stores as $store) {
      $data = $store->read(self::CONFIG);
      if (!is_array($data) || !is_array($data['configuration'] ?? NULL)) {
        continue;
      }
      $clean = self::strip($data['configuration']);
      if ($clean !== $data['configuration']) {
        $data['configuration'] = $clean;
        $store->write(self::CONFIG, $data);
        $cleared = TRUE;
      }
    }
    if ($cleared) {
      \Drupal::configFactory()->reset(self::CONFIG);
      if (\Drupal::entityTypeManager()->hasDefinition('commerce_payment_gateway')) {
        \Drupal::entityTypeManager()->getStorage('commerce_payment_gateway')->resetCache([self::GATEWAY]);
      }
      // Overwrite freed SQLite pages so the old values do not linger.
      $db = \Drupal::database();
      if ($db->driver() === 'sqlite') {
        try {
          $db->query('VACUUM');
          $db->query('PRAGMA wal_checkpoint(TRUNCATE)');
        }
        catch (\Throwable) {
          \Drupal::logger('gs_commerce')->notice('Could not compact the database after clearing stored gateway secrets.');
        }
      }
    }
    return $cleared;
  }

}
