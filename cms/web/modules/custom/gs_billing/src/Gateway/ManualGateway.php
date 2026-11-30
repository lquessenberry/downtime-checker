<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Gateway;

/**
 * Bank transfer, cheque or invoice: nothing happens until staff record a Payment.
 */
final class ManualGateway implements GatewayInterface {

  public function charge(int $amount_cents, string $email, string $reference): array {
    return ['status' => 'pending', 'ref' => ''];
  }

}
