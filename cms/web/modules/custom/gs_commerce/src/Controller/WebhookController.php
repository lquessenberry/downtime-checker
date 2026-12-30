<?php

declare(strict_types=1);

namespace Drupal\gs_commerce\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\gs_commerce\Checkout;
use Drupal\gs_commerce\Flag;
use Drupal\gs_commerce\StripeGuard;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Verifies Stripe-Signature and applies Commerce entitlement changes.
 */
final class WebhookController extends ControllerBase {

  public function __construct(
    private readonly Checkout $checkout,
    private readonly StripeGuard $stripe,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_commerce.checkout'), $container->get('gs_commerce.stripe_guard'));
  }

  public function webhook(Request $request): Response {
    if (!Flag::enabled()) {
      throw new NotFoundHttpException();
    }
    if ($this->stripe->liveKeyPresent()) {
      return new Response('{"error":"live_key_blocked"}', 400, ['Content-Type' => 'application/json']);
    }
    $payload = $request->getContent();
    $sig = (string) $request->headers->get('Stripe-Signature', '');
    try {
      $event = $this->stripe->gateway()->constructEvent($payload, $sig);
    }
    catch (\RuntimeException $e) {
      return new Response('{"error":"invalid"}', 400, ['Content-Type' => 'application/json']);
    }
    if ($this->stripe->refuseLiveEvent($event)) {
      return new Response('{"error":"livemode"}', 400, ['Content-Type' => 'application/json']);
    }
    $this->checkout->handleStripeEvent($event);
    return new Response('{"received":true}', 200, ['Content-Type' => 'application/json']);
  }

}
