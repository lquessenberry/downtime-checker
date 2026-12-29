<?php

declare(strict_types=1);

namespace Drupal\gs_commerce;

use Drupal\commerce_order\Entity\Order;
use Drupal\commerce_order\Entity\OrderItem;
use Drupal\commerce_price\Price;
use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Url;
use Drupal\gs_billing\Billing;

/**
 * Creates Commerce orders and starts Stripe Checkout in test mode.
 */
final class Checkout {

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly Billing $billing,
    private readonly Catalog $catalog,
    private readonly EntitlementBridge $entitlements,
    private readonly StripeGuard $stripe,
    private readonly Installer $installer,
    private readonly TimeInterface $time,
  ) {}

  /**
   * @return array{url?: string, id?: string, error?: string, order_id?: int, granted?: string}
   */
  public function start(string $sku, string $email, string $kind, int $amount_cents = 0, int $uid = 0): array {
    if (!Flag::enabled()) {
      return ['error' => 'disabled'];
    }
    if ($this->stripe->liveKeyPresent()) {
      return ['error' => 'live_key_blocked'];
    }
    $this->installer->enableStack();
    $offer = $this->resolveOffer($sku, $kind, $amount_cents);
    if (!$offer) {
      return ['error' => 'unknown_sku'];
    }
    // $uid is the signed-in buyer (0 when signed out); never an email match.
    $switch = $this->entitlements->planSwitch();
    $quote = [];
    if ($uid > 0 && in_array($offer['kind'] ?? '', ['subscription', 'package'], TRUE)
      && ($this->billing->stripeGateway()->isConfigured() || ($this->billing->stripeGateway()->isStub() && \Drupal\gs_billing\Gateway\StripeGateway::stubEnvironmentAllowed()))) {
      $quote = $switch->quote($uid, (string) ($offer['source_sku'] ?? $offer['sku']), (int) $offer['price_cents'], (int) ($offer['trial_days'] ?? 0));
      if (!empty($quote['error'])) {
        return ['error' => $quote['error']];
      }
    }
    $order = $this->createOrder($offer, $email, $uid);
    $success = \Drupal\gs_billing\StripeRedirect::route('gs_commerce.thanks') . '?session_id={CHECKOUT_SESSION_ID}';
    $cancel = \Drupal\gs_billing\StripeRedirect::route('gs_commerce.store', [], ['query' => ['canceled' => '1']]);
    $gw = $this->billing->stripeGateway();
    if ($gw->blockedLiveKey()) {
      return ['error' => 'live_key_blocked'];
    }
    if ($gw->isStub()) {
      if (!\Drupal\gs_billing\Gateway\StripeGateway::stubEnvironmentAllowed()) {
        return ['error' => 'not_configured'];
      }
      $ref = 'stub-' . $order->id() . '-' . bin2hex(random_bytes(4));
      if ($quote) {
        $switch->bind($quote, $ref);
      }
      $granted = $this->completePaid($order, $ref, $offer, $email, $uid, $quote ? ['switch_quote' => $quote['id'], 'switch_credit' => (int) $quote['discount']] : []);
      return ['id' => $ref, 'order_id' => (int) $order->id(), 'granted' => $granted, 'url' => Url::fromRoute('gs_commerce.thanks')->toString()];
    }
    if (!$gw->isConfigured()) {
      return ['error' => 'not_configured'];
    }
    $meta = [
      'commerce_order_id' => (string) $order->id(),
      'gs_kind' => (string) $offer['kind'],
      'gs_sku' => (string) $offer['sku'],
      'drupal_uid' => (string) $uid,
    ];
    if (($offer['kind'] ?? '') === 'subscription' || ($offer['kind'] ?? '') === 'package') {
      $session = $gw->createCheckoutSession([
        'amount_cents' => (int) $offer['price_cents'],
        'interval' => (string) ($offer['interval'] ?? 'month'),
        'email' => $email,
        'plan_name' => (string) $offer['label'],
        'success_url' => $success,
        'cancel_url' => $cancel,
        'reference' => 'commerce-' . $order->id(),
        'trial_days' => (int) ($offer['trial_days'] ?? 0),
        'metadata' => $meta,
      ] + PlanSwitch::checkoutParams($quote));
      $switch->bind($quote, (string) ($session['id'] ?? ''));
    }
    else {
      $session = $gw->createDonationSession([
        'amount_cents' => (int) $offer['price_cents'],
        'email' => $email,
        'success_url' => $success,
        'cancel_url' => $kind === 'donation' ? \Drupal\gs_billing\StripeRedirect::route('gs_commerce.donate') : $cancel,
        'reference' => 'commerce-' . $order->id(),
        'metadata' => $meta,
      ]);
    }
    if (!empty($session['id'])) {
      $order->set('data', ['stripe_session' => $session['id'], 'offer' => $offer, 'email' => $email, 'uid' => $uid]);
      $order->save();
    }
    $session['order_id'] = (int) $order->id();
    return $session;
  }

  /**
   * Completes a paid Commerce order and grants entitlements.
   *
   * @param array<string, mixed> $offer
   */
  public function completePaid(object $order, string $ref, array $offer, string $email, int $uid, array $stripe = []): string {
    if (method_exists($order, 'set')) {
      $order->set('state', 'completed');
      $order->save();
    }
    return $this->entitlements->grantPaid([
      'sku' => (string) ($offer['sku'] ?? ''),
      'source_sku' => (string) ($offer['source_sku'] ?? $offer['sku'] ?? ''),
      'email' => $email,
      'uid' => $uid,
      'amount_cents' => max(0, (int) ($offer['price_cents'] ?? 0) - (int) ($stripe['switch_credit'] ?? 0)),
      'kind' => (string) ($offer['kind'] ?? 'subscription'),
      'gateway_ref' => $ref,
      'interval' => (string) ($offer['interval'] ?? 'month'),
      'switch_quote' => (string) ($stripe['switch_quote'] ?? ''),
    ] + $stripe);
  }

  /**
   * @param array<string, mixed> $event
   */
  public function handleStripeEvent(array $event): string {
    if ($this->stripe->refuseLiveEvent($event) || $this->stripe->liveKeyPresent()) {
      return 'live_blocked';
    }
    $type = (string) ($event['type'] ?? '');
    $obj = is_array($event['data']['object'] ?? NULL) ? $event['data']['object'] : [];
    if ($type === 'checkout.session.completed') {
      // Other event types reach the same retry in Billing::handleStripeEvent().
      $this->billing->retryReplacements(TRUE);
      return $this->sessionCompleted($obj);
    }
    if (in_array($type, ['charge.refunded', 'charge.refund.updated', 'refund.created', 'refund.updated'], TRUE)) {
      // refund.* events and charge.refund.updated carry a Refund object.
      $refundObject = str_starts_with($type, 'refund.') || ($obj['object'] ?? '') === 'refund' || str_starts_with((string) ($obj['id'] ?? ''), 're_');
      if ($refundObject && in_array((string) ($obj['status'] ?? ''), ['failed', 'canceled'], TRUE)) {
        return 'ignored';
      }
      // A partial refund keeps the Commerce subscription and access active.
      // Only a full refund, or partial refunds that add up to the full charge,
      // revokes it.
      $full = $this->billing->stripeRefundIsFull($obj, $refundObject);
      $commerce = 'unknown';
      foreach ($this->refundRefs($obj) as $ref) {
        $commerce = $this->entitlements->refundByRef($ref, $full);
        if ($commerce !== 'unknown') {
          break;
        }
      }
      $billing = $this->billing->handleStripeEvent($event);
      if (in_array($commerce, ['refunded', 'already_refunded'], TRUE) || in_array($billing, ['refunded', 'already_refunded', 'donation_refunded'], TRUE)) {
        return 'refunded';
      }
      if ($commerce === 'partially_refunded' || $billing === 'partially_refunded') {
        return 'partially_refunded';
      }
      return $commerce !== 'unknown' ? $commerce : $billing;
    }
    if (in_array($type, ['customer.subscription.deleted', 'customer.subscription.updated', 'invoice.paid', 'invoice.payment_failed'], TRUE)) {
      return $this->billing->handleStripeEvent($event);
    }
    return 'ignored';
  }

  /**
   * @param array<string, mixed> $obj
   */
  private function sessionCompleted(array $obj): string {
    $meta = is_array($obj['metadata'] ?? NULL) ? $obj['metadata'] : [];
    $ref = is_string($obj['id'] ?? NULL) ? $obj['id'] : '';
    $order_id = self::metaInt($meta['commerce_order_id'] ?? NULL);
    $order = ($ref !== '' && $order_id) ? $this->etm->getStorage('commerce_order')->load($order_id) : NULL;
    if (!$order) {
      return $this->rejectSession('unknown_order');
    }
    // Only a session this site opened for this order may complete it. Other
    // environments can share the Stripe test account and reuse these ids.
    $stored = $order->getData('stripe_session');
    if (!is_string($stored) || $stored === '' || !hash_equals($stored, $ref)) {
      return $this->rejectSession('session_mismatch');
    }
    $offer = $order->getData('offer');
    $buyer = self::metaInt($order->getData('uid'));
    if (!is_array($offer) || $buyer === NULL) {
      return $this->rejectSession('incomplete_order');
    }
    if (self::metaInt($meta['drupal_uid'] ?? NULL) !== $buyer || (int) $order->getCustomerId() !== $buyer) {
      return $this->rejectSession('user_mismatch');
    }
    $reference = $obj['client_reference_id'] ?? NULL;
    if (($reference !== NULL && $reference !== '' && $reference !== 'commerce-' . $order_id)
      || (isset($meta['gs_sku']) && $meta['gs_sku'] !== (string) ($offer['sku'] ?? ''))
      || (isset($meta['gs_kind']) && $meta['gs_kind'] !== (string) ($offer['kind'] ?? ''))) {
      return $this->rejectSession('order_mismatch');
    }
    $email = (string) ($order->getData('email') ?? '');
    // start() stores the signed-in buyer's id (0 when signed out). Only that
    // id may replace subscriptions; an email match only receives access.
    $uid = $buyer;
    if (!$uid && $email !== '') {
      $found = $this->etm->getStorage('user')->getQuery()->accessCheck(FALSE)->condition('mail', $email)->range(0, 1)->execute();
      $uid = $found ? (int) reset($found) : 0;
    }
    $stripe = self::stripeRefs($obj) + ['buyer_uid' => $buyer];
    if ($buyer > 0) {
      $qid = \Drupal::keyValue(PlanSwitch::INDEX)->get('cs:' . $ref);
      if ($qid && ($quote = $this->entitlements->planSwitch()->quoteById((string) $qid, $buyer))) {
        $stripe += ['switch_quote' => $quote['id'], 'switch_credit' => (int) $quote['discount']];
      }
    }
    return $this->completePaid($order, $ref, $offer, $email, $uid, $stripe);
  }

  /**
   * A non-negative id from metadata or order data, or NULL when malformed.
   */
  private static function metaInt(mixed $v): ?int {
    if (is_int($v)) {
      return $v >= 0 ? $v : NULL;
    }
    return is_string($v) && preg_match('/^(0|[1-9][0-9]{0,17})$/D', $v) ? (int) $v : NULL;
  }

  /**
   * Ignores a completed session that does not belong to a local order.
   *
   * The webhook still answers 200, so Stripe does not keep retrying events
   * from another environment on the same account.
   */
  private function rejectSession(string $reason): string {
    \Drupal::logger('gs_commerce')->warning('Ignored a completed Stripe Checkout session: @r.', ['@r' => $reason]);
    return 'rejected';
  }

  /**
   * Stripe ids from a completed Checkout Session.
   *
   * The Stripe customer and subscription ids are what the existing cancel
   * form, billing portal and gs_billing webhooks look up, so a Commerce
   * subscription must keep them next to the session id.
   *
   * @param array<string, mixed> $obj
   *
   * @return array{stripe_customer: string, stripe_subscription: string, stripe_invoice: string, stripe_payment_intent: string}
   */
  public static function stripeRefs(array $obj): array {
    $id = static function (mixed $v): string {
      if (is_array($v)) {
        $v = $v['id'] ?? '';
      }
      return is_string($v) ? $v : '';
    };
    $customer = $id($obj['customer'] ?? '');
    $subscription = $id($obj['subscription'] ?? '');
    $invoice = $id($obj['invoice'] ?? '');
    $intent = $id($obj['payment_intent'] ?? '');
    return [
      'stripe_customer' => str_starts_with($customer, 'cus_') ? $customer : '',
      'stripe_subscription' => str_starts_with($subscription, 'sub_') ? $subscription : '',
      'stripe_invoice' => str_starts_with($invoice, 'in_') ? $invoice : '',
      'stripe_payment_intent' => str_starts_with($intent, 'pi_') ? $intent : '',
    ];
  }

  /**
   * @return array<string, mixed>|null
   */
  private function resolveOffer(string $sku, string $kind, int $amount_cents): ?array {
    if ($kind === 'donation') {
      if ($amount_cents < 100) {
        return NULL;
      }
      return [
        'sku' => 'donation',
        'label' => 'Donation',
        'price_cents' => $amount_cents,
        'kind' => 'donation',
        'interval' => 'month',
      ];
    }
    if ($kind === 'one_time') {
      $base = str_ends_with($sku, '-once') ? substr($sku, 0, -5) : $sku;
      return $this->catalog->oneTimeOffer($base);
    }
    $plan = $this->catalog->plan($sku);
    if (!$plan) {
      return NULL;
    }
    $plan['kind'] = $plan['kind'] === 'package' ? 'package' : 'subscription';
    return $plan;
  }

  /**
   * @param array<string, mixed> $offer
   */
  private function createOrder(array $offer, string $email, int $uid): object {
    $store = $this->etm->getStorage('commerce_store')->loadMultiple();
    $store = $store ? reset($store) : NULL;
    $variations = $this->etm->getStorage('commerce_product_variation')->loadByProperties(['sku' => $offer['sku']]);
    $variation = $variations ? reset($variations) : NULL;
    $price = new Price(number_format(((int) $offer['price_cents']) / 100, 2, '.', ''), 'USD');
    $item = OrderItem::create([
      'type' => !empty($variation) && method_exists($variation, 'get') && $variation->hasField('billing_schedule') && !$variation->get('billing_schedule')->isEmpty()
        ? 'recurring_product_variation'
        : 'default',
      'purchased_entity' => $variation,
      'quantity' => 1,
      'unit_price' => $price,
      'title' => (string) $offer['label'],
    ]);
    $item->save();
    $order = Order::create([
      'type' => ($item->bundle() === 'recurring_product_variation') ? 'recurring' : 'default',
      'store_id' => $store?->id(),
      'uid' => $uid ?: 0,
      'mail' => $email,
      'order_items' => [$item],
      'state' => 'draft',
    ]);
    $order->setData('offer', $offer);
    $order->setData('email', $email);
    $order->setData('uid', $uid);
    $order->save();
    return $order;
  }


  /**
   * Stripe refs a refund event can be matched by, most specific first.
   *
   * Commerce grants are stored under the Checkout session id, which a refund
   * event carries only in metadata.
   *
   * @param array<string, mixed> $obj
   *
   * @return string[]
   */
  private function refundRefs(array $obj): array {
    $refs = [];
    $meta = is_array($obj['metadata'] ?? NULL) ? $obj['metadata'] : [];
    foreach ([$obj['payment_intent'] ?? '', $obj['charge'] ?? '', $obj['id'] ?? '', $meta['checkout_session'] ?? '', $meta['session'] ?? ''] as $val) {
      if (is_array($val)) {
        $val = (string) ($val['id'] ?? '');
      }
      $val = (string) $val;
      if ($val !== '' && !in_array($val, $refs, TRUE)) {
        $refs[] = $val;
      }
    }
    return $refs;
  }

}
