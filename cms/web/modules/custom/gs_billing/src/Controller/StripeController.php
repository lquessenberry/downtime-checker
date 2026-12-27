<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Url;
use Drupal\gs_billing\Billing;
use Drupal\gs_billing\Gateway\StripeGateway;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Stripe webhook, Checkout return, and customer portal redirect.
 *
 * The webhook verifies the Stripe-Signature header and never logs secrets.
 */
final class StripeController extends ControllerBase {

  public function __construct(private readonly Billing $billing) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_billing.billing'));
  }

  public function webhook(Request $request): Response {
    $payload = $request->getContent();
    $sig = (string) $request->headers->get('Stripe-Signature', '');
    try {
      $event = $this->billing->stripeGateway()->constructEvent($payload, $sig);
    }
    catch (\RuntimeException $e) {
      return new Response('{"error":"invalid"}', 400, ['Content-Type' => 'application/json']);
    }
    if (!$this->billing->stripeGateway()->eventModeMatches($event)) {
      return new Response('{"error":"livemode"}', 400, ['Content-Type' => 'application/json']);
    }
    $this->billing->handleStripeEvent($event);
    return new Response('{"received":true}', 200, ['Content-Type' => 'application/json']);
  }

  public function success(Request $request): array {
    return [
      '#cache' => ['max-age' => 0],
      'notice' => [
        '#markup' => '<div class="gs-portal"><p>' . $this->t('Thanks. If the payment went through, your plan will show as active in a moment (Stripe test mode). If you canceled Checkout, you have not been charged.') . '</p><p><a href="' . Url::fromRoute('gs_billing.pricing')->toString() . '">' . $this->t('Back to plans') . '</a></p></div>',
        '#attached' => ['library' => ['gs_billing/pricing']],
      ],
    ];
  }

  /**
   * Redirects a signed cancel-style token to the Stripe customer portal.
   */
  public function portal(int $nid, string $token): RedirectResponse {
    $node = $this->entityTypeManager()->getStorage('node')->load($nid);
    if (!$node || $node->bundle() !== 'gs_subscription') {
      throw new NotFoundHttpException();
    }
    $email = (string) ($node->get('field_contact')->entity?->get('field_email')->value ?? '');
    if ($token !== Billing::cancelToken($nid, $email)) {
      throw new NotFoundHttpException();
    }
    if ($this->billing->stripeGateway()->isStub()) {
      return new RedirectResponse(Url::fromRoute('gs_billing.stub_portal', ['nid' => $nid, 'token' => $token])->toString());
    }
    $customer = StripeGateway::parseRef((string) $node->get('field_gateway_ref')->value)['customer'];
    $return = \Drupal\gs_billing\StripeRedirect::route('gs_billing.pricing');
    $session = $this->billing->stripeGateway()->createPortalSession($customer, $return);
    if (empty($session['url']) || !\Drupal\gs_billing\StripeRedirect::allowed((string) $session['url'])) {
      $this->messenger()->addError($this->t('The billing portal is not available right now (Stripe is not configured or this subscription has no Stripe customer).'));
      return new RedirectResponse(Url::fromRoute('gs_billing.pricing')->toString());
    }
    return \Drupal\gs_billing\StripeRedirect::response((string) $session['url']);
  }

}
