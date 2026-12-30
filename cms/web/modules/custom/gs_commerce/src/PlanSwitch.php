<?php

declare(strict_types=1);

namespace Drupal\gs_commerce;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\gs_billing\Billing;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\gs_billing\Proration;
use Drupal\node\NodeInterface;
use Psr\Log\LoggerInterface;

/**
 * Prorated plan switches for signed-in buyers.
 *
 * Before Checkout, the unused value of the subscriptions being replaced
 * becomes a one-time coupon on the new Checkout Session, so the customer is
 * charged only the difference. Nothing is changed on the old subscriptions
 * until the new one is paid. Then each old subscription is ended and any
 * difference between the credit owed and the credit already given is settled
 * on the new Stripe customer's balance.
 *
 * Callers pass only the uid of a verified signed-in buyer.
 */
final class PlanSwitch {

  public const QUOTES = 'gs_commerce_switch_quotes';
  public const INDEX = 'gs_commerce_switch_index';
  public const OPEN = 'gs_commerce_switch_open';
  public const SWITCHES = 'gs_commerce_switches';

  /** How long a quoted Checkout Session stays payable (Stripe minimum 30m). */
  private const QUOTE_TTL = 3600;

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly Billing $billing,
    private readonly TimeInterface $time,
    private readonly LoggerInterface $logger,
  ) {}

  private function nodes() {
    return $this->etm->getStorage('node');
  }

  private static function planOf(NodeInterface $sub): string {
    return (string) ($sub->get('field_plan')->entity?->get('field_machine_name')->value ?? '');
  }

  /**
   * Live, renewing subscriptions of $uid that buying $plan would replace.
   *
   * @return array<int, \Drupal\node\NodeInterface>
   */
  public function targets(int $uid, string $plan, int $except = 0): array {
    $kind = EntitlementBridge::packagePlanKind($plan);
    if ($uid <= 0 || $kind === '') {
      return [];
    }
    $ids = $this->nodes()->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_subscription')
      ->condition('field_account', $uid)
      ->condition('field_sub_status', Billing::LIVE, 'IN')
      ->condition('nid', $except, '<>')
      ->execute();
    $out = [];
    foreach ($this->nodes()->loadMultiple($ids) as $old) {
      if ($old->get('field_cancel_at_period_end')->value) {
        continue;
      }
      $oldPlan = self::planOf($old);
      $oldKind = EntitlementBridge::packagePlanKind($oldPlan);
      if ($oldKind !== '' && ($oldPlan === $plan || $kind === 'all' || $oldKind === 'all')) {
        $out[(int) $old->id()] = $old;
      }
    }
    return $out;
  }

  /**
   * A paid, renewing subscription to this exact plan, if the buyer has one.
   */
  public function existing(int $uid, string $plan): ?NodeInterface {
    foreach ($this->targets($uid, $plan) as $old) {
      if (self::planOf($old) === $plan && in_array($old->get('field_sub_status')->value, ['active', 'past_due'], TRUE)) {
        return $old;
      }
    }
    return NULL;
  }

  /**
   * Prepares the credit for a checkout before it is created.
   *
   * @return array<string, mixed>
   *   [] when this is no switch, ['error' => ...] or a quote.
   */
  public function quote(int $uid, string $plan, int $price, int $trialDays = 0): array {
    if ($uid <= 0 || EntitlementBridge::packagePlanKind($plan) === '') {
      return [];
    }
    if ($this->existing($uid, $plan)) {
      return ['error' => 'already_subscribed'];
    }
    $targets = $this->targets($uid, $plan);
    if (!$targets || $price <= 0 || $trialDays > 0) {
      return [];
    }
    $lock = \Drupal::lock();
    if (!$lock->acquire('gs_commerce_supersede:' . $uid, 60.0)) {
      return ['error' => 'switch_pending'];
    }
    try {
      // Credit is given up front once. While an earlier switch for this
      // buyer is unsettled, charge normally now and settle credit later.
      foreach (\Drupal::keyValue('gs_commerce_supersede_errors')->getAll() as $row) {
        if (is_array($row) && (int) ($row['uid'] ?? 0) === $uid) {
          return [];
        }
      }
      if (!$this->releaseOpenQuote($uid)) {
        return [];
      }
      $medium = $this->billing->stripeGateway()->isStub() ? 'local' : 'stripe';
      $now = $this->time->getRequestTime();
      $items = [];
      $seen = [];
      foreach ($targets as $id => $old) {
        $items[$id] = $this->value($old, $medium, $now, $seen);
        if ($items[$id]['customer'] !== '') {
          $seen[] = $items[$id]['customer'];
        }
      }
      $credit = array_sum(array_column($items, 'credit'));
      $discount = Proration::discount($credit, $price);
      if ($discount <= 0) {
        return [];
      }
      $qid = bin2hex(random_bytes(10));
      $expires = time() + self::QUOTE_TTL;
      $coupon = '';
      if ($medium === 'stripe') {
        $made = $this->billing->stripeGateway()->createSwitchCoupon($discount, $qid, $expires + 600);
        if (empty($made['id'])) {
          throw new \RuntimeException((string) ($made['error'] ?? 'no_coupon'));
        }
        $coupon = $made['id'];
      }
      $quote = ['id' => $qid, 'uid' => $uid, 'plan' => $plan, 'price' => $price, 'credit' => $credit, 'discount' => $discount,
        'items' => $items, 'coupon' => $coupon, 'expires' => $expires, 'medium' => $medium, 'state' => 'open', 'session' => ''];
      \Drupal::keyValue(self::QUOTES)->set($qid, $quote);
      \Drupal::keyValue(self::OPEN)->set((string) $uid, $qid);
      return $quote;
    }
    catch (\Throwable $e) {
      $this->logger->warning('Could not price a plan switch for user @uid: @e', ['@uid' => $uid, '@e' => $e->getMessage()]);
      // An old reference Stripe cannot resolve should not block buying;
      // settlement after payment retries it and credits what is owed.
      return $e->getMessage() === 'unresolved_stripe_ref' ? [] : ['error' => 'switch_unavailable'];
    }
    finally {
      $lock->release('gs_commerce_supersede:' . $uid);
    }
  }

  /**
   * Checkout parameters that apply a quote.
   */
  public static function checkoutParams(array $quote): array {
    if (empty($quote['discount'])) {
      return [];
    }
    return ['switch_coupon' => $quote['coupon'] ?: $quote['id'], 'switch_credit' => (int) $quote['discount'], 'expires_at' => (int) $quote['expires']];
  }

  /**
   * Ties a quote to the one Checkout Session (and /subscribe record) it funds.
   */
  public function bind(array $quote, string $session, int $nid = 0): void {
    if (empty($quote['id'])) {
      return;
    }
    if ($session === '') {
      $this->setState($quote['id'], 'void');
      return;
    }
    $quote['session'] = $session;
    \Drupal::keyValue(self::QUOTES)->set($quote['id'], $quote);
    \Drupal::keyValue(self::INDEX)->set('cs:' . $session, $quote['id']);
    if ($nid) {
      $this->bindNode($quote['id'], $nid);
    }
  }

  public function bindNode(string $qid, int $nid): void {
    \Drupal::keyValue(self::INDEX)->set('sub:' . $nid, $qid);
  }

  /**
   * The quote funding this subscription's first payment, if any.
   */
  public function quoteFor(NodeInterface $sub, string $session = ''): ?array {
    $index = \Drupal::keyValue(self::INDEX);
    $session = $session ?: StripeGateway::parseRef((string) $sub->get('field_gateway_ref')->value)['session'];
    $qid = $session !== '' ? $index->get('cs:' . $session) : $index->get('sub:' . $sub->id());
    $q = $qid ? \Drupal::keyValue(self::QUOTES)->get((string) $qid) : NULL;
    $uid = (int) ($sub->get('field_account')->target_id ?? 0);
    return is_array($q) && $uid > 0 && (int) $q['uid'] === $uid && $q['plan'] === self::planOf($sub) && $this->billing->hasVerifiedBuyer($sub, $uid) ? $q : NULL;
  }

  public function quoteById(string $qid, int $uid): ?array {
    $q = \Drupal::keyValue(self::QUOTES)->get($qid);
    return is_array($q) && (int) $q['uid'] === $uid ? $q : NULL;
  }

  private function setState(string $qid, string $state): void {
    $q = \Drupal::keyValue(self::QUOTES)->get($qid);
    if (!is_array($q)) {
      return;
    }
    $q['state'] = $state;
    \Drupal::keyValue(self::QUOTES)->set($qid, $q);
    if (\Drupal::keyValue(self::OPEN)->get((string) $q['uid']) === $qid) {
      \Drupal::keyValue(self::OPEN)->delete((string) $q['uid']);
    }
  }

  /**
   * Only one quoted checkout per buyer may be payable at a time.
   *
   * @return bool
   *   FALSE while an earlier quoted checkout is paid but not yet settled.
   */
  private function releaseOpenQuote(int $uid): bool {
    $qid = \Drupal::keyValue(self::OPEN)->get((string) $uid);
    $q = $qid ? $this->quoteById((string) $qid, $uid) : NULL;
    if (!$q || $q['state'] !== 'open') {
      return TRUE;
    }
    if ($q['session'] === '') {
      // Another request is creating its session right now.
      if ($q['expires'] - self::QUOTE_TTL > time() - 120) {
        return FALSE;
      }
      $this->setState($q['id'], 'void');
      return TRUE;
    }
    // An expired session can no longer be paid, so two checkouts can never
    // spend the same credit.
    if ($this->billing->stripeGateway()->expireCheckoutSession($q['session']) !== 'expired') {
      return FALSE;
    }
    $this->setState($q['id'], 'void');
    return TRUE;
  }

  private function stripe(string $path): ?array {
    $r = $this->billing->stripeGateway()->call('GET', $path);
    if (!empty($r['missing'])) {
      return NULL;
    }
    if (!$r['ok']) {
      throw new \RuntimeException((string) $r['error']);
    }
    return $r['body'];
  }

  /**
   * Stripe ids of a subscription, including those seen only on an invoice.
   *
   * @return array{customer: string, subscription: string, session: string}
   */
  private function refs(NodeInterface $sub): array {
    if ($sub->get('field_gateway')->value !== 'stripe') {
      return StripeGateway::parseRef('');
    }
    $ref = StripeGateway::parseRef($this->billing->ensureStripeRefs($sub));
    $seen = \Drupal::keyValue('gs_billing_seen_refs')->get((string) $sub->id());
    if (is_array($seen)) {
      $ref['customer'] = $ref['customer'] ?: (string) ($seen['customer'] ?? '');
      $ref['subscription'] = $ref['subscription'] ?: (string) ($seen['subscription'] ?? '');
    }
    return $ref;
  }

  private function latestPaid(NodeInterface $sub): ?NodeInterface {
    $ids = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_invoice')
      ->condition('field_subscription', $sub->id())->condition('field_invoice_status', 'paid')
      ->condition('field_amount_cents', 0, '>')->sort('nid', 'DESC')->range(0, 1)->execute();
    return $ids ? $this->nodes()->load(reset($ids)) : NULL;
  }

  /** @return array{count: int, refunded: int, paid: int} */
  private function payments(NodeInterface $invoice): array {
    $ids = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_payment')
      ->condition('field_invoice', $invoice->id())->condition('field_payment_status', 'completed')->execute();
    $refunded = $paid = 0;
    foreach ($this->nodes()->loadMultiple($ids) as $p) {
      $refunded += $this->billing->refundedCentsForPayment((int) $p->id());
      $paid = max($paid, (int) $p->get('field_amount_cents')->value);
    }
    return ['count' => count($ids), 'refunded' => $refunded, 'paid' => $paid];
  }

  /**
   * Credit owed for ending $old at $now.
   *
   * 'credit' is the unused share of the paid period. 'carried' is earlier
   * switch credit still waiting on its balance for future invoices.
   */
  private function value(NodeInterface $old, string $medium, int $now, array $seen = []): array {
    $item = ['credit' => 0, 'carried' => 0, 'base' => 0, 'end' => 0, 'sub' => '', 'customer' => ''];
    $prior = $this->record((int) $old->id());
    $local = $this->latestPaid($old);
    $pay = $local ? $this->payments($local) : ['count' => 0, 'refunded' => 0, 'paid' => 0];
    $gw = $this->billing->stripeGateway();

    $ref = $this->refs($old);
    if ($ref['subscription'] === '' && $this->billing->stripeRefUnresolved($old)) {
      throw new \RuntimeException('unresolved_stripe_ref');
    }
    if (!$gw->isStub() && $ref['subscription'] !== '') {
      $item['sub'] = $ref['subscription'];
      $s = $this->stripe('/subscriptions/' . rawurlencode($ref['subscription']) . '?expand[]=latest_invoice.charge');
      if (!$s || in_array($s['status'] ?? '', ['canceled', 'incomplete_expired'], TRUE)) {
        $item['sub'] = '';
        return $item;
      }
      $item['customer'] = Proration::id($s['customer'] ?? '') ?: $ref['customer'];
      if ($medium !== 'stripe') {
        return $item;
      }
      $inv = is_array($s['latest_invoice'] ?? NULL) ? $s['latest_invoice'] : [];
      if (($s['status'] ?? '') === 'active' && ($inv['currency'] ?? 'usd') === 'usd') {
        [$start, $end] = Proration::period($s);
        // Credit that funded this subscription's first invoice was paid money.
        $funded = $prior && ($inv['billing_reason'] ?? '') === 'subscription_create' ? (int) $prior['given'] : 0;
        $item['base'] = Proration::invoiceValue($inv, $funded, $pay['refunded']);
        $item['end'] = $end;
        $item['credit'] = Proration::unused($item['base'], $start, $end, $now);
      }
      // Move leftover credit we granted earlier. A debit we created moves
      // too, so switching again cannot escape it.
      if ($prior && (int) $prior['balance'] !== 0 && $prior['medium'] === 'stripe' && $item['customer'] !== '' && !in_array($item['customer'], $seen, TRUE)) {
        $c = $this->stripe('/customers/' . rawurlencode($item['customer']));
        $available = -(int) ($c['balance'] ?? 0);
        $mine = (int) $prior['balance'];
        $item['carried'] = $mine > 0 ? max(0, min($mine, $available)) : min(0, max($mine, $available));
      }
      return $item;
    }

    if ($medium !== 'local' || $old->get('field_sub_status')->value !== 'active' || !$local || !$pay['count']) {
      return $item;
    }
    $funded = 0;
    if ($prior) {
      $first = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_invoice')
        ->condition('field_subscription', $old->id())->condition('field_amount_cents', 0, '>')->sort('nid')->range(0, 1)->execute();
      $funded = (int) reset($first) === (int) $local->id() ? (int) $prior['given'] : 0;
      if ($prior['medium'] === 'local') {
        $item['carried'] = (int) $prior['balance'];
      }
    }
    $end = Billing::ts($old->get('field_period_end')->value);
    $from = Billing::ts($local->get('field_period_start')->value);
    $length = Billing::ts($local->get('field_period_end')->value) - $from;
    $item['base'] = max(0, min((int) $local->get('field_amount_cents')->value, $pay['paid'] + $funded) - $pay['refunded']);
    $item['end'] = $end;
    $item['credit'] = $length > 0 ? Proration::unused($item['base'], $end - $length, $end, $now) : 0;
    return $item;
  }

  /**
   * Settlement state saved with the replacement list before any Stripe call.
   */
  public function begin(NodeInterface $new): array {
    $q = $this->quoteFor($new);
    if ($q && !in_array($q['state'], ['open', 'used'], TRUE)) {
      $q = NULL;
    }
    return ['medium' => '', 'given' => 0, 'quote' => $q['id'] ?? '', 'items' => [], 'key' => bin2hex(random_bytes(8))];
  }

  /**
   * Resolve where credit settles. Called under the account lock.
   */
  public function prepare(NodeInterface $new, array $state): array {
    if ($state['medium'] !== '') {
      return $state;
    }
    $q = $state['quote'] !== '' ? \Drupal::keyValue(self::QUOTES)->get($state['quote']) : NULL;
    $ref = $this->refs($new);
    $gw = $this->billing->stripeGateway();
    $medium = 'local';
    if (!$gw->isStub() && $new->get('field_gateway')->value === 'stripe') {
      if ($ref['customer'] === '' && $ref['subscription'] !== '') {
        $ref['customer'] = Proration::id($this->stripe('/subscriptions/' . rawurlencode($ref['subscription']))['customer'] ?? '');
      }
      if ($ref['customer'] !== '') {
        $medium = 'stripe';
        $state['customer'] = $ref['customer'];
      }
      elseif ($q || $ref['subscription'] !== '' || ($this->billing->stripeRefUnresolved($new))) {
        throw new \RuntimeException('new_subscription_has_no_customer');
      }
    }
    $state['medium'] = $medium;
    if ($q) {
      $state['given'] = (int) $q['discount'];
      $state['quoted'] = $q['items'];
      $this->setState($q['id'], 'used');
    }
    return $state;
  }

  /**
   * Values one replaced subscription. Saved by the caller before retire().
   */
  public function plan(NodeInterface $old, array $state): array {
    $seen = array_values(array_filter(array_column($state['items'], 'customer')));
    $item = $this->value($old, $state['medium'], $this->time->getRequestTime(), $seen);
    $quoted = $state['quoted'][(int) $old->id()] ?? NULL;
    // Honor the amount shown at Checkout while nothing material changed.
    if ($quoted && $item['base'] > 0 && $quoted['end'] === $item['end'] && $quoted['base'] === $item['base'] && $quoted['sub'] === $item['sub']) {
      $item['credit'] = (int) $quoted['credit'];
    }
    return $item;
  }

  /**
   * Ends one replaced subscription now. Safe to repeat with the same item.
   */
  public function retire(NodeInterface $old, array $item, string $key): void {
    $gw = $this->billing->stripeGateway();
    if ($item['sub'] !== '') {
      $r = $gw->cancelSubscription($item['sub']);
      if (($r['status'] ?? '') !== 'canceled') {
        throw new \RuntimeException((string) ($r['error'] ?? 'cancel_not_confirmed'));
      }
    }
    if ($item['carried'] !== 0 && $item['customer'] !== '') {
      $r = $gw->adjustCredit($item['customer'], -$item['carried'], $key . '-carry-' . $old->id());
      if (isset($r['error'])) {
        throw new \RuntimeException($r['error']);
      }
    }
  }

  /**
   * Applies owed minus given to the new plan's balance and records it.
   */
  public function settle(int $nid, int $uid, array $state): array {
    $owed = array_sum(array_column($state['items'], 'credit')) + array_sum(array_column($state['items'], 'carried'));
    $balance = $owed - (int) $state['given'];
    $tx = '';
    if ($balance !== 0 && $state['medium'] === 'stripe') {
      $r = $this->billing->stripeGateway()->adjustCredit($state['customer'], $balance, $state['key'] . '-settle');
      if (isset($r['error'])) {
        throw new \RuntimeException($r['error']);
      }
      $tx = $r['id'];
    }
    $record = ['uid' => $uid, 'medium' => $state['medium'], 'owed' => $owed, 'given' => (int) $state['given'], 'balance' => $balance,
      'transaction' => $tx, 'replaced' => array_keys($state['items']), 'at' => Billing::iso($this->time->getRequestTime())];
    \Drupal::keyValue(self::SWITCHES)->set((string) $nid, $record);
    return $record;
  }

  /**
   * The settled switch that started subscription $nid, if any.
   */
  public function record(int $nid): ?array {
    $r = \Drupal::keyValue(self::SWITCHES)->get((string) $nid);
    return is_array($r) ? $r : NULL;
  }

}
