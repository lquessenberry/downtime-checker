<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Gateway;

/**
 * Moves no money. An email containing "decline" fails, so staff can practise.
 */
final class TestGateway implements GatewayInterface {

  public function charge(int $amount_cents, string $email, string $reference): array {
    $ref = 'TEST-' . substr(hash('sha256', $reference . '|' . $amount_cents), 0, 10);
    return str_contains(mb_strtolower($email), 'decline')
      ? ['status' => 'failed', 'ref' => $ref . '-DECLINED']
      : ['status' => 'completed', 'ref' => $ref];
  }

}
