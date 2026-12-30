<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Gateway;

/**
 * A way of taking money. Only test and manual exist: no card processor is connected.
 */
interface GatewayInterface {

  /**
   * Tries to collect an amount.
   *
   * @return array{status: string, ref: string}
   *   status is 'completed', 'failed' or 'pending' (staff record it later).
   */
  public function charge(int $amount_cents, string $email, string $reference): array;

}
