<?php

declare(strict_types=1);

namespace Drupal\gs_commerce;

use Drupal\gs_billing\Gateway\StripeGateway;

/**
 * Stripe test-mode only. Live keys and livemode events are refused.
 */
final class StripeGuard {

  public function secret(): string {
    return (string) (getenv('STRIPE_SECRET_KEY') ?: '');
  }

  public function publishable(): string {
    return (string) (getenv('STRIPE_PUBLISHABLE_KEY') ?: '');
  }

  public function webhookSecret(): string {
    return (string) (getenv('STRIPE_WEBHOOK_SECRET') ?: '');
  }

  public function liveKeyPresent(): bool {
    foreach ([$this->secret(), $this->publishable(), $this->webhookSecret()] as $key) {
      if (str_starts_with($key, 'sk_live_') || str_starts_with($key, 'pk_live_') || str_starts_with($key, 'rk_live_')) {
        return TRUE;
      }
    }
    return FALSE;
  }

  public function testSecretReady(): bool {
    return str_starts_with($this->secret(), 'sk_test_') && strlen($this->secret()) >= 20;
  }

  public function testPublishableReady(): bool {
    return str_starts_with($this->publishable(), 'pk_test_') && strlen($this->publishable()) >= 20;
  }

  /**
   * @param array<string, mixed> $event
   */
  public function refuseLiveEvent(array $event): bool {
    if (!array_key_exists('livemode', $event)) {
      return TRUE;
    }
    $liveEvent = (bool) $event['livemode'];
    $liveKey = str_starts_with($this->secret(), 'sk_live_');
    return $liveEvent !== $liveKey;
  }

  public function gateway(): StripeGateway {
    return StripeGateway::fromEnvironment(\Drupal::hasService('http_client') ? \Drupal::httpClient() : NULL);
  }

  public function modeLabel(): string {
    if ($this->liveKeyPresent()) {
      return 'blocked';
    }
    $gw = $this->gateway();
    if ($gw->isStub()) {
      return 'stub';
    }
    return $gw->isConfigured() ? 'test' : 'disabled';
  }

}
