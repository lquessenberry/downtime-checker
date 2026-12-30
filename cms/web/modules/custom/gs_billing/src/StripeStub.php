<?php

declare(strict_types=1);

namespace Drupal\gs_billing;

use Drupal\Core\Url;
use Drupal\gs_billing\Controller\StripeController;
use Drupal\node\NodeInterface;
use Symfony\Component\HttpFoundation\Request;

/**
 * Stripe stub: a local test checkout and Stripe-shaped webhook events with no Stripe account.
 *
 * Events are signed with the stub webhook secret and handed to the same
 * StripeController::webhook() the real Stripe would call, so signature checks,
 * payer linking, role sync, entitlements and gating all run the real code.
 */
final class StripeStub {

  public function __construct(private readonly Billing $billing) {}

  public static function create(): self {
    return new self(\Drupal::service('gs_billing.billing'));
  }

  public function active(): bool {
    return $this->billing->stripeGateway()->isStub();
  }

  private function kv() {
    return \Drupal::keyValue('gs_billing_stub');
  }

  private static function rid(string $prefix, int $len = 24): string {
    return $prefix . bin2hex(random_bytes(intdiv($len, 2)));
  }

  /**
   * Stands in for POST /v1/checkout/sessions. Returns the stub checkout URL.
   */
  public function openSession(array $params): array {
    $id = self::rid('cs_test_stub_');
    $params['status'] = 'open';
    $params['created'] = time();
    $this->kv()->set('session:' . $id, $params);
    $base = '';
    if (!empty($params['success_url']) && ($u = parse_url((string) $params['success_url'])) && !empty($u['host'])) {
      $base = ($u['scheme'] ?? 'https') . '://' . $u['host'] . (isset($u['port']) ? ':' . $u['port'] : '');
    }
    return ['id' => $id, 'url' => $base . Url::fromRoute('gs_billing.stub_checkout', ['session' => $id])->toString()];
  }

  public function session(string $id): ?array {
    $s = $this->kv()->get('session:' . $id);
    return is_array($s) ? $s : NULL;
  }

  private function setStatus(string $id, string $status): void {
    if ($s = $this->session($id)) {
      $s['status'] = $status;
      $this->kv()->set('session:' . $id, $s);
    }
  }

  public static function customerFor(int $uid, string $email): string {
    return 'cus_stub_' . substr(hash('sha256', $uid . '|' . strtolower($email)), 0, 14);
  }

  /**
   * "Pay": checkout.session.completed through the webhook.
   */
  public function complete(string $id): array {
    $s = $this->session($id);
    if (!$s || $s['status'] !== 'open') {
      return ['code' => 409, 'body' => 'session not open'];
    }
    $meta = (array) ($s['metadata'] ?? []);
    $obj = [
      'id' => $id,
      'object' => 'checkout.session',
      'mode' => (($s['mode'] ?? '') === 'payment') ? 'payment' : 'subscription',
      'status' => 'complete',
      'payment_status' => ((int) ($s['trial_days'] ?? 0)) > 0 ? 'no_payment_required' : 'paid',
      'livemode' => FALSE,
      'client_reference_id' => (string) ($s['reference'] ?? ''),
      'customer' => self::customerFor((int) ($meta['drupal_uid'] ?? 0), (string) ($s['email'] ?? '')),
      'customer_email' => (string) ($s['email'] ?? ''),
      'customer_details' => ['email' => (string) ($s['email'] ?? '')],
      'subscription' => self::rid('sub_stub_'),
      'amount_total' => max(0, (int) ($s['amount_cents'] ?? 0) - (int) ($s['switch_credit'] ?? 0)),
      'currency' => 'usd',
      'metadata' => $meta + ['gs_test' => '1', 'gs_stub' => '1'],
    ];
    $r = $this->dispatch('checkout.session.completed', $obj);
    if ($r['code'] === 200) {
      $this->setStatus($id, 'complete');
    }
    return $r;
  }

  /**
   * "Simulate decline": Stripe Checkout keeps the session open and sends no webhook.
   */
  public function decline(string $id): void {
    $this->log('checkout.declined (no webhook)', (int) (($this->session($id)['metadata']['subscription_nid'] ?? 0)), 0);
  }

  public function cancelSession(string $id): void {
    $this->setStatus($id, 'expired');
  }

  /**
   * A Stripe-shaped subscription object for a gs_subscription node.
   */
  public function subObject(NodeInterface $sub, array $extra = []): array {
    $ref = \Drupal\gs_billing\Gateway\StripeGateway::parseRef((string) $sub->get('field_gateway_ref')->value);
    $plan = $sub->get('field_plan')->entity;
    return array_replace_recursive([
      'id' => $ref['subscription'] ?: 'sub_stub_' . $sub->id(),
      'object' => 'subscription',
      'customer' => $ref['customer'],
      'status' => 'active',
      'livemode' => FALSE,
      'metadata' => ['subscription_nid' => (string) $sub->id(), 'plan' => (string) ($plan?->get('field_machine_name')->value ?? ''), 'gs_stub' => '1'],
      'items' => ['data' => [['price' => [
        'unit_amount' => (int) ($plan?->get('field_price_cents')->value ?? 0),
        'currency' => 'usd',
        'recurring' => ['interval' => (string) ($plan?->get('field_billing_interval')->value ?: 'month')],
        'metadata' => ['gs_plan' => (string) ($plan?->get('field_machine_name')->value ?? '')],
      ]]]],
    ], $extra);
  }

  private function invoiceObject(NodeInterface $sub, array $extra = []): array {
    $s = $this->subObject($sub);
    return $extra + [
      'id' => self::rid('in_stub_'),
      'object' => 'invoice',
      'subscription' => $s['id'],
      'customer' => $s['customer'],
      'amount_due' => $s['items']['data'][0]['price']['unit_amount'],
      'currency' => 'usd',
      'billing_reason' => 'subscription_cycle',
      'livemode' => FALSE,
      'metadata' => $s['metadata'],
    ];
  }

  public function renew(NodeInterface $sub): array {
    $nodes = \Drupal::entityTypeManager()->getStorage('node');
    $nodes->resetCache([$sub->id()]);
    $sub = $nodes->load($sub->id()) ?? $sub;
    $start = Billing::ts((string) $sub->get('field_period_end')->value) ?: time();
    $plan = $sub->get('field_plan')->entity;
    $interval = (string) ($plan?->get('field_billing_interval')->value ?: 'month');
    $end = Billing::addInterval($start, $interval);

    // Real Stripe renewal invoices put the previous cycle at the top level.
    // The subscription line item describes the next, newly paid period.
    $previousStart = Billing::ts((string) $sub->get('field_starts_on')->value);
    $ids = $nodes->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_invoice')
      ->condition('field_subscription', $sub->id())
      ->condition('field_invoice_status', 'paid')
      ->condition('field_period_end', Billing::iso($start))
      ->sort('nid', 'DESC')->range(0, 1)->execute();
    if ($ids && ($previous = $nodes->load(reset($ids)))) {
      $previousStart = Billing::ts((string) $previous->get('field_period_start')->value);
    }
    $inv = $this->invoiceObject($sub, [
      'created' => $start,
      'period_start' => $previousStart > 0 && $previousStart < $start ? $previousStart : $start,
      'period_end' => $start,
      'lines' => ['data' => [[
        'type' => 'subscription',
        'proration' => FALSE,
        'period' => ['start' => $start, 'end' => $end],
      ]]],
    ]);
    $inv['amount_paid'] = $inv['amount_due'];
    $inv['status'] = 'paid';
    return $this->dispatch('invoice.paid', $inv);
  }

  public function fail(NodeInterface $sub): array {
    $inv = $this->invoiceObject($sub, ['status' => 'open', 'attempt_count' => 1]);
    $r = $this->dispatch('invoice.payment_failed', $inv);
    $this->dispatch('customer.subscription.updated', $this->subObject($sub, ['status' => 'past_due']));
    return $r;
  }

  public function cancel(NodeInterface $sub): array {
    return $this->dispatch('customer.subscription.deleted', $this->subObject($sub, ['status' => 'canceled', 'canceled_at' => time()]));
  }

  public function switchPlan(NodeInterface $sub, NodeInterface $plan): array {
    $m = (string) $plan->get('field_machine_name')->value;
    return $this->dispatch('customer.subscription.updated', $this->subObject($sub, [
      'metadata' => ['plan' => $m],
      'items' => ['data' => [['price' => ['unit_amount' => (int) $plan->get('field_price_cents')->value, 'metadata' => ['gs_plan' => $m]]]]],
    ]));
  }

  /**
   * Signs a Stripe-shaped event and hands it to the real webhook controller.
   */
  public function dispatch(string $type, array $object): array {
    $gw = $this->billing->stripeGateway();
    $event = [
      'id' => self::rid('evt_stub_'),
      'object' => 'event',
      'api_version' => '2024-06-20',
      'type' => $type,
      'created' => time(),
      'livemode' => FALSE,
      'data' => ['object' => $object],
    ];
    $payload = json_encode($event, JSON_UNESCAPED_SLASHES);
    $request = Request::create('/billing/stripe/webhook', 'POST', [], [], [], [
      'CONTENT_TYPE' => 'application/json',
      'HTTP_STRIPE_SIGNATURE' => $gw->sign($payload, time()),
    ], $payload);
    $response = StripeController::create(\Drupal::getContainer())->webhook($request);
    $code = $response->getStatusCode();
    $this->log($type, (int) ($object['metadata']['subscription_nid'] ?? 0), $code);
    return ['code' => $code, 'body' => (string) $response->getContent(), 'event' => $event['id']];
  }

  /**
   * Full purchase as a signed-in buyer would do it: subscribe, open Checkout, then Pay or decline.
   */
  public function purchase(int $uid, NodeInterface $plan, bool $decline = FALSE): array {
    $account = \Drupal::entityTypeManager()->getStorage('user')->load($uid);
    $email = (string) $account?->getEmail();
    $r = $this->billing->subscribe($plan, $email, ['account' => $uid, 'gateway' => 'stripe']);
    $sub = $r['subscription'];
    $success = Url::fromRoute('gs_billing.stripe_success', [], ['absolute' => TRUE])->toString() . '?session_id={CHECKOUT_SESSION_ID}';
    $cancel = Url::fromRoute('gs_billing.pricing', [], ['absolute' => TRUE])->toString();
    $session = $this->billing->startStripeCheckout($sub, $success, $cancel);
    if (empty($session['id'])) {
      return ['subscription' => $sub, 'session' => NULL, 'error' => $session['error'] ?? 'no_session'];
    }
    if ($decline) {
      $this->decline($session['id']);
    }
    else {
      $this->complete($session['id']);
    }
    return ['subscription' => \Drupal::entityTypeManager()->getStorage('node')->load($sub->id()), 'session' => $session['id']];
  }

  public function latest(int $uid): ?NodeInterface {
    $nodes = \Drupal::entityTypeManager()->getStorage('node');
    $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->condition('field_account', $uid)->sort('nid', 'DESC')->range(0, 1)->execute();
    return $ids ? $nodes->load(reset($ids)) : NULL;
  }

  /**
   * Deletes a user's subscriptions, invoices and payments, then resyncs tier and roles.
   */
  public function reset(int $uid): int {
    $nodes = \Drupal::entityTypeManager()->getStorage('node');
    $subs = $nodes->loadMultiple($nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->condition('field_account', $uid)->execute());
    foreach ($subs as $sub) {
      $inv = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_invoice')->condition('field_subscription', $sub->id())->execute();
      if ($inv) {
        $pay = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_payment')->condition('field_invoice', $inv, 'IN')->execute();
        $nodes->delete($nodes->loadMultiple($pay));
        $nodes->delete($nodes->loadMultiple($inv));
      }
      $sub->delete();
      $this->billing->syncTier($sub);
    }
    $this->log('reset', 0, 200, $uid);
    return count($subs);
  }

  private function log(string $type, int $nid, int $code, int $uid = 0): void {
    $list = (array) $this->kv()->get('log', []);
    array_unshift($list, ['at' => time(), 'type' => $type, 'sub' => $nid, 'code' => $code, 'uid' => $uid]);
    $this->kv()->set('log', array_slice($list, 0, 40));
  }

  public function recent(): array {
    return (array) $this->kv()->get('log', []);
  }

}
