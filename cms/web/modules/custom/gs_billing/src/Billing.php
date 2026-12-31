<?php

declare(strict_types=1);

namespace Drupal\gs_billing;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Site\Settings;
use Drupal\Core\Url;
use Drupal\gs_billing\Gateway\GatewayInterface;
use Drupal\gs_billing\Gateway\ManualGateway;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\gs_billing\Gateway\TestGateway;
use Drupal\gs_crm\Crm;
use Drupal\node\NodeInterface;
use Psr\Log\LoggerInterface;

/**
 * Subscriptions: sign-up, invoices, payments, renewals, plan tiers, revenue.
 *
 * Amounts are US cents. Dates are stored as UTC 'Y-m-d\TH:i:s' strings.
 */
final class Billing {

  /** Statuses that keep app access. */
  public const LIVE = ['trial', 'active', 'past_due'];

  /** Years billing records are kept (tax). */
  public const KEEP_YEARS = 7;

  private ?StripeGateway $stripe = NULL;

  /**
   * TRUE when the last subscriptionFromStripe() call matched a local
   * subscription but rejected it because the Stripe binding did not match.
   */
  private bool $stripeLookupRejected = FALSE;

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly TimeInterface $time,
    private readonly ConfigFactoryInterface $config,
    private readonly LoggerInterface $logger,
    private readonly Crm $crm,
  ) {}

  private function nodes() {
    return $this->etm->getStorage('node');
  }

  public static function iso(int $ts): string {
    return gmdate('Y-m-d\TH:i:s', $ts);
  }

  public static function ts(?string $iso): int {
    return $iso ? (int) strtotime($iso . ' UTC') : 0;
  }

  public static function addInterval(int $ts, string $interval): int {
    return (int) strtotime(gmdate('Y-m-d\TH:i:s', $ts) . ' UTC ' . ($interval === 'year' ? '+1 year' : '+1 month'));
  }

  public static function money(int|float $cents): string {
    return '$' . number_format($cents / 100, 2);
  }

  public static function cancelToken(int $nid, string $email): string {
    return substr(hash_hmac('sha256', $nid . '|' . Crm::normalizeEmail($email), Settings::getHashSalt() . 'gs_billing.cancel'), 0, 32);
  }

  public function setting(string $key): mixed {
    return $this->config->get('gs_billing.settings')->get($key);
  }

  public function setStripeGateway(StripeGateway $gateway): void {
    $this->stripe = $gateway;
  }

  public function stripeGateway(): StripeGateway {
    return $this->stripe ??= StripeGateway::fromEnvironment(\Drupal::httpClient());
  }

  public function gateway(string $id): GatewayInterface {
    return match ($id) {
      'manual' => new ManualGateway(),
      'test' => new TestGateway(),
      'stripe' => $this->stripeGateway(),
      default => throw new \InvalidArgumentException("Payment method '$id' is not connected."),
    };
  }

  public function plan(string $slug): ?NodeInterface {
    $p = $this->crm->findOne('gs_plan', 'field_machine_name', $slug);
    return $p && $p->isPublished() && ($p->get('field_status')->value ?: 'active') === 'active' ? $p : NULL;
  }

  /**
   * @return \Drupal\node\NodeInterface[]
   */
  public function activePlans(): array {
    if (!\Drupal::entityTypeManager()->getStorage('node_type')->load('gs_plan')) {
      return [];
    }
    $defs = \Drupal::service('entity_field.manager')->getFieldStorageDefinitions('node');
    $query = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_plan')->condition('status', 1);
    if (isset($defs['field_status'])) {
      $query->condition($query->orConditionGroup()->notExists('field_status')->condition('field_status', 'active'));
    }
    if (isset($defs['field_weight'])) {
      $query->sort('field_weight');
    }
    if (isset($defs['field_price_cents'])) {
      $query->sort('field_price_cents');
    }
    $ids = $query->execute();
    return $this->nodes()->loadMultiple($ids);
  }

  /**
   * A usable coupon for a plan, or NULL with the reason in $why.
   */
  public function coupon(string $code, NodeInterface $plan, ?string &$why = NULL, ?int $now = NULL): ?NodeInterface {
    $now ??= $this->time->getRequestTime();
    $c = $this->crm->findOne('gs_coupon', 'field_machine_name', mb_strtolower(trim($code)));
    $why = 'unknown';
    if (!$c || ($c->get('field_status')->value ?: 'active') !== 'active') {
      return NULL;
    }
    if (($end = self::ts($c->get('field_ends_on')->value)) && $end < $now) {
      $why = 'ended';
      return NULL;
    }
    $max = (int) $c->get('field_max_uses')->value;
    if ($max > 0 && (int) $c->get('field_uses')->value >= $max) {
      $why = 'used up';
      return NULL;
    }
    $plans = array_column($c->get('field_plans')->getValue(), 'target_id');
    if ($plans && !in_array((string) $plan->id(), array_map('strval', $plans), TRUE)) {
      $why = 'other plans';
      return NULL;
    }
    $why = '';
    return $c;
  }

  public static function priceFor(NodeInterface $plan, ?NodeInterface $coupon): int {
    $p = $plan->hasField('field_price_cents') ? (int) $plan->get('field_price_cents')->value : 0;
    if ($coupon) {
      $p = (int) round($p * (100 - min(100, max(0, (int) $coupon->get('field_percent_off')->value))) / 100);
      $p -= (int) $coupon->get('field_amount_off_cents')->value;
    }
    return max(0, $p);
  }

  /**
   * Signs someone up for a plan.
   *
   * @return array{subscription: NodeInterface, invoice: ?NodeInterface, result: string}
   *   result: trial, active, declined or pending.
   */
  public function subscribe(NodeInterface $plan, string $email, array $data = [], ?int $now = NULL): array {
    $now ??= $this->time->getRequestTime();
    $email = Crm::normalizeEmail($email);
    $contact = $this->crm->upsertContact($email, [
      'name' => $data['name'] ?? '',
      'organization' => $this->crm->organizationFor($email),
      'lifecycle' => 'lead',
      'consent' => !empty($data['consent']),
      'consent_source' => 'subscribe:' . $plan->get('field_machine_name')->value,
    ]);
    $coupon = $data['coupon'] ?? NULL;
    if ($coupon) {
      $coupon->set('field_uses', (int) $coupon->get('field_uses')->value + 1)->save();
    }
    $trial = (int) $plan->get('field_trial_days')->value;
    $sub = $this->nodes()->create([
      'type' => 'gs_subscription', 'uid' => 0, 'status' => 1,
      'title' => mb_substr($email . ' · ' . $plan->label(), 0, 255),
      'field_contact' => $contact, 'field_plan' => $plan, 'field_coupon' => $coupon,
      'field_account' => $data['account'] ?? NULL,
      'field_gateway' => $data['gateway'] ?? ($this->setting('gateway') ?: 'test'),
      'field_starts_on' => self::iso($now),
      'field_sub_status' => $trial > 0 ? 'trial' : 'incomplete',
      'field_trial_ends_on' => $trial > 0 ? self::iso($now + $trial * 86400) : NULL,
      'field_period_end' => self::iso($trial > 0 ? $now + $trial * 86400 : $now),
    ]);
    $sub->save();
    // Only an account given by the caller (SubscribeForm passes the signed-in
    // user) may replace other subscriptions. Recorded before collect(), which
    // can take the first payment at once.
    if ($buyer = (int) ($sub->get('field_account')->target_id ?? 0)) {
      $this->rememberVerifiedBuyer($sub, $buyer);
    }
    $utm = $data['utm'] ?? [];
    $this->crm->touch($trial > 0 ? 'trial' : 'signup', $contact, $utm, ['path' => '/subscribe/' . $plan->get('field_machine_name')->value, 'referer' => $data['referer'] ?? NULL, 'at' => $now]);
    if ($trial > 0) {
      return ['subscription' => $sub, 'invoice' => NULL, 'result' => 'trial'];
    }
    $invoice = $this->invoice($sub, $now, self::addInterval($now, (string) $plan->get('field_billing_interval')->value));
    $result = $this->collect($invoice, $now);
    return ['subscription' => $this->nodes()->load($sub->id()), 'invoice' => $this->nodes()->load($invoice->id()), 'result' => $result];
  }

  /**
   * Issues an invoice for one period. Free (0) invoices are paid at once.
   */
  public function invoice(NodeInterface $sub, int $from, int $to): NodeInterface {
    $plan = $sub->get('field_plan')->entity;
    $amount = self::priceFor($plan, $sub->get('field_coupon')->entity);
    $inv = $this->nodes()->create([
      'type' => 'gs_invoice', 'uid' => 0, 'status' => 1,
      'title' => mb_substr('Invoice · ' . $plan->label() . ' · ' . gmdate('Y-m-d', $from), 0, 255),
      'field_subscription' => $sub, 'field_contact' => $sub->get('field_contact')->target_id,
      'field_amount_cents' => $amount, 'field_invoice_status' => $amount === 0 ? 'paid' : 'open',
      'field_period_start' => self::iso($from), 'field_period_end' => self::iso($to), 'field_due_on' => self::iso($from),
      'field_paid_on' => $amount === 0 ? self::iso($from) : NULL,
    ]);
    $inv->save();
    if ($amount === 0) {
      $this->markPaid($sub, $inv, 0, $from);
    }
    return $inv;
  }

  /**
   * Charges an open invoice through the subscription's payment method.
   *
   * @return string
   *   active, declined or pending.
   */
  public function collect(NodeInterface $invoice, ?int $now = NULL): string {
    $now ??= $this->time->getRequestTime();
    if ($invoice->get('field_invoice_status')->value === 'paid') {
      return 'active';
    }
    $sub = $invoice->get('field_subscription')->entity;
    $email = (string) ($sub->get('field_contact')->entity?->get('field_email')->value ?? '');
    $gw = (string) $sub->get('field_gateway')->value ?: 'test';
    $r = $this->gateway($gw)->charge((int) $invoice->get('field_amount_cents')->value, $email, 'inv-' . $invoice->id());
    if ($r['status'] === 'pending') {
      $this->logger->notice('Invoice @id is open: record a payment when it arrives (staff would be notified; log-only).', ['@id' => $invoice->id()]);
      return 'pending';
    }
    $this->nodes()->create([
      'type' => 'gs_payment', 'uid' => 0, 'status' => 1,
      'title' => mb_substr(($r['status'] === 'completed' ? 'Payment' : 'Failed payment') . ' · ' . $invoice->label(), 0, 255),
      'field_invoice' => $invoice, 'field_amount_cents' => (int) $invoice->get('field_amount_cents')->value,
      'field_gateway' => $gw, 'field_payment_status' => $r['status'], 'field_gateway_ref' => $r['ref'],
      'field_occurred_on' => self::iso($now),
    ])->save();
    return $r['status'] === 'completed' ? 'active' : 'declined';
  }

  /**
   * Applies a saved payment: paid invoices renew the subscription.
   */
  public function applyPayment(NodeInterface $payment): void {
    $invoice = $payment->get('field_invoice')->entity;
    $sub = $invoice?->get('field_subscription')->entity;
    if (!$invoice || !$sub) {
      return;
    }
    $at = self::ts($payment->get('field_occurred_on')->value) ?: $this->time->getRequestTime();
    if ($payment->get('field_payment_status')->value === 'completed') {
      if ($invoice->get('field_invoice_status')->value !== 'paid') {
        $invoice->set('field_invoice_status', 'paid')->set('field_paid_on', self::iso($at))->save();
      }
      $this->markPaid($sub, $invoice, (int) $payment->get('field_amount_cents')->value, $at);
    }
    elseif ($payment->get('field_payment_status')->value === 'failed' && $invoice->get('field_invoice_status')->value === 'open' && in_array($sub->get('field_sub_status')->value, ['active', 'trial'], TRUE)) {
      $sub->set('field_sub_status', 'past_due')->save();
    }
  }

  private function markPaid(NodeInterface $sub, NodeInterface $invoice, int $amount, int $at): void {
    $end = self::ts($invoice->get('field_period_end')->value);
    if ($amount === 0 && $sub->get('field_sub_status')->value === 'trial') {
      // A $0 trial invoice must not start paid access or invent a later period.
      if ($end > 0 && $end !== self::ts($sub->get('field_period_end')->value)) {
        $sub->set('field_period_end', self::iso($end));
        $sub->set('field_trial_ends_on', self::iso($end));
      }
      $sub->save();
      return;
    }
    if ($end > self::ts($sub->get('field_period_end')->value)) {
      $sub->set('field_period_end', self::iso($end));
    }
    if (!in_array($sub->get('field_sub_status')->value, ['canceled', 'expired'], TRUE)) {
      $sub->set('field_sub_status', 'active');
      \Drupal::keyValue('gs_billing_failed_invoices')->delete((string) $sub->id());
    }
    $sub->save();
    if (($contact = $sub->get('field_contact')->entity) && $amount > 0) {
      $this->crm->upsertContact((string) $contact->get('field_email')->value, ['lifecycle' => 'customer']);
      $this->crm->touch('purchase', $this->nodes()->load($contact->id()), [], ['value_cents' => $amount, 'at' => $at, 'path' => '/subscribe']);
      $this->recordMaConversion((string) $contact->get('field_email')->value, 'subscription', $amount, '/subscribe', $at);
    }
    $this->supersedeReplacedPackages($sub, $invoice);
  }

  /**
   * The first paid invoice of a gs_billing /subscribe plan for a layer package
   * or Member replaces the account's overlapping package subscriptions
   * (Commerce or gs_billing), the same way a Commerce purchase does. Without
   * this, buying a package in Commerce and then again through /subscribe left
   * both Stripe subscriptions renewing. Replaced subscriptions end at once and
   * their unused paid time is credited toward the new plan (see
   * \Drupal\gs_commerce\PlanSwitch). Other plans (Supporter, Pro, Org) are
   * left alone.
   *
   * markPaid() also runs for every renewal payment, so this only acts on the
   * subscription's first paid (non-trial) invoice, and only once per
   * subscription. A renewal of an older subscription therefore never stops a
   * newer one, and neither does a replayed or re-saved first payment.
   * One-time purchases are created with cancel at period end and, like a
   * one-time Commerce purchase, do not replace anything.
   */
  private function supersedeReplacedPackages(NodeInterface $sub, NodeInterface $invoice): void {
    if (!\Drupal::hasService('gs_commerce.entitlements') || !\Drupal::moduleHandler()->moduleExists('gs_commerce')) {
      return;
    }
    $uid = (int) ($sub->get('field_account')->target_id ?? 0);
    if (!$uid || !in_array($sub->get('field_sub_status')->value, ['active', 'past_due'], TRUE)) {
      return;
    }
    if ($sub->get('field_cancel_at_period_end')->value) {
      return;
    }
    if (!$this->hasVerifiedBuyer($sub, $uid) || !$this->isFirstPaidInvoice($sub, $invoice)) {
      return;
    }
    $done = \Drupal::keyValue('gs_billing_supersede_done');
    if ($done->get((string) $sub->id())) {
      return;
    }
    // supersede() saves its list of targets before calling Stripe, and any
    // failure stays in that list for retries. Once that is saved, the full
    // scan never runs again, so a replay cannot hit a newer purchase.
    \Drupal::service('gs_commerce.entitlements')->supersede($uid, $sub);
    $done->set((string) $sub->id(), \Drupal::time()->getRequestTime());
  }

  private function replacementAvailable(): bool {
    return \Drupal::hasService('gs_commerce.entitlements') && \Drupal::moduleHandler()->moduleExists('gs_commerce');
  }

  /**
   * Records that $uid was signed in when this subscription was bought.
   *
   * An account linked later by email alone (payerAccount(), or the Commerce
   * email fallback) proves nothing about who paid. Only this record lets a
   * purchase stop the account's other subscriptions.
   */
  public function rememberVerifiedBuyer(NodeInterface $sub, int $uid): void {
    if ($uid > 0 && $this->replacementAvailable()) {
      \Drupal::keyValue('gs_billing_verified_buyer')->set((string) $sub->id(), $uid);
    }
  }

  public function hasVerifiedBuyer(NodeInterface $sub, int $uid): bool {
    return $uid > 0 && (int) \Drupal::keyValue('gs_billing_verified_buyer')->get((string) $sub->id(), 0) === $uid;
  }

  /**
   * TRUE when this signed-in buyer already pays for the same package plan.
   */
  public function alreadySubscribed(int $uid, string $plan): bool {
    return $uid > 0 && $this->replacementAvailable() && \Drupal::service('gs_commerce.entitlements')->planSwitch()->existing($uid, $plan) !== NULL;
  }

  private function planSwitch(): ?object {
    return $this->replacementAvailable() ? \Drupal::service('gs_commerce.entitlements')->planSwitch() : NULL;
  }

  /**
   * Switch credit taken off this subscription's first payment, in cents.
   */
  private function switchCredit(NodeInterface $sub, string $session = ''): int {
    if (!$this->replacementAvailable() || !$this->hasVerifiedBuyer($sub, (int) ($sub->get('field_account')->target_id ?? 0))) {
      return 0;
    }
    $q = $this->planSwitch()->quoteFor($sub, $session);
    return $q ? (int) $q['discount'] : 0;
  }

  /**
   * Retries replacements Stripe did not confirm. Never fails the caller.
   */
  public function retryReplacements(bool $fromWebhook = FALSE): int {
    if (!$this->replacementAvailable()) {
      return 0;
    }
    try {
      return (int) \Drupal::service('gs_commerce.entitlements')->retrySupersede($fromWebhook);
    }
    catch (\Throwable $e) {
      $this->logger->error('Retrying failed subscription replacements failed: @e', ['@e' => $e->getMessage()]);
      return 0;
    }
  }

  /**
   * TRUE when $invoice is the earliest paid invoice of $sub, ignoring $0
   * Stripe trial invoices (a trial conversion is the first real payment).
   */
  private function isFirstPaidInvoice(NodeInterface $sub, NodeInterface $invoice): bool {
    $ids = $this->nodes()->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_invoice')
      ->condition('field_subscription', $sub->id())
      ->condition('field_invoice_status', 'paid')
      ->sort('nid')
      ->execute();
    // loadMultiple() does not keep the query's nid order (cached entities come
    // first), so pick the lowest nid explicitly instead of trusting iteration.
    $first = NULL;
    foreach ($this->nodes()->loadMultiple($ids) as $paid) {
      if ((int) $paid->get('field_amount_cents')->value === 0 && str_starts_with((string) $paid->label(), 'Stripe trial invoice')) {
        continue;
      }
      if ($first === NULL || (int) $paid->id() < $first) {
        $first = (int) $paid->id();
      }
    }
    if ($first !== NULL) {
      return $first === (int) $invoice->id();
    }
    return FALSE;
  }

  /**
   * Renewals, cancellations at period end and expiry after the grace period.
   */
  public function renew(?int $now = NULL, int $limit = 200): array {
    $now ??= $this->time->getRequestTime();
    $out = ['renewed' => 0, 'declined' => 0, 'pending' => 0, 'canceled' => 0, 'expired' => 0];
    $q = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')
      ->condition('field_sub_status', ['trial', 'active'], 'IN')->condition('field_period_end', self::iso($now), '<=')->range(0, $limit);
    foreach ($this->nodes()->loadMultiple($q->execute()) as $sub) {
      $end = self::ts($sub->get('field_period_end')->value);
      if ($sub->get('field_cancel_at_period_end')->value) {
        $sub->set('field_sub_status', 'canceled')->set('field_ended_on', self::iso($end))->save();
        $out['canceled']++;
        continue;
      }
      $interval = (string) $sub->get('field_plan')->entity?->get('field_billing_interval')->value;
      $r = $this->collect($this->invoice($sub, $end, self::addInterval($end, $interval)), $now);
      if ($r === 'active') {
        $out['renewed']++;
        continue;
      }
      $sub = $this->nodes()->load($sub->id());
      if ($sub->get('field_sub_status')->value !== 'past_due') {
        $sub->set('field_sub_status', 'past_due')->save();
      }
      $out[$r]++;
    }
    $grace = (int) ($this->setting('grace_days') ?? 14);
    $q = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')
      ->condition('field_sub_status', ['past_due', 'incomplete'], 'IN')->condition('field_period_end', self::iso($now - $grace * 86400), '<=')->range(0, $limit);
    foreach ($this->nodes()->loadMultiple($q->execute()) as $sub) {
      $sub->set('field_sub_status', 'expired')->set('field_ended_on', self::iso($now))->save();
      $open = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_invoice')
        ->condition('field_subscription', $sub->id())->condition('field_invoice_status', 'open')->execute();
      foreach ($this->nodes()->loadMultiple($open) as $inv) {
        $inv->set('field_invoice_status', 'void')->save();
      }
      $out['expired']++;
    }
    return $out;
  }

  /**
   * Sets the linked account's plan tier from its live subscriptions.
   *
   * The highest tier among them wins, so a newer single-package plan cannot
   * lower the tier of another subscription that is still live (for example
   * one set to end at period end, or a plan switch still being retried).
   */
  public function syncTier(NodeInterface $sub): void {
    $account = $sub->get('field_account')->entity;
    if (!$account || !$account->hasField('field_plan_tier')) {
      return;
    }
    $tier = NULL;
    $best = -1;
    $ids = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')
      ->condition('field_account', $account->id())->condition('field_sub_status', self::LIVE, 'IN')->sort('changed', 'DESC')->execute();
    foreach ($this->nodes()->loadMultiple($ids) as $live) {
      $t = (int) ($live->get('field_plan')->entity?->get('field_min_tier')->target_id ?? 0);
      $term = $t && $t !== $tier ? $this->etm->getStorage('taxonomy_term')->load($t) : NULL;
      if (!$term) {
        continue;
      }
      $rank = self::tierRank((string) ($term->get('field_machine_name')->value ?? ''), $term->hasField('field_rank') ? (int) $term->get('field_rank')->value : 0);
      if ($rank > $best) {
        $tier = $t;
        $best = $rank;
      }
    }
    if ($tier === NULL) {
      $free = $this->etm->getStorage('taxonomy_term')->getQuery()->accessCheck(FALSE)->condition('vid', 'gs_plan_tier')
        ->condition('field_machine_name', 'free')->range(0, 1)->execute();
      $tier = $free ? (int) reset($free) : NULL;
    }
    $changed = FALSE;
    if ((int) $account->get('field_plan_tier')->target_id !== (int) $tier) {
      $account->set('field_plan_tier', $tier);
      $changed = TRUE;
    }
    // Member and Partner roles follow the tier (gs_auth creates the roles).
    $machine = $tier ? (string) ($this->etm->getStorage('taxonomy_term')->load($tier)?->get('field_machine_name')->value ?? '') : '';
    $want = match ($machine) {
      'partner' => ['gs_member', 'gs_partner'],
      'member' => ['gs_member'],
      default => [],
    };
    $roles = $this->etm->getStorage('user_role');
    foreach (['gs_member', 'gs_partner'] as $rid) {
      if (!$roles->load($rid) || !method_exists($account, 'hasRole')) {
        continue;
      }
      $should = in_array($rid, $want, TRUE);
      if ($account->hasRole($rid) !== $should) {
        $should ? $account->addRole($rid) : $account->removeRole($rid);
        $changed = TRUE;
      }
    }
    if ($changed) {
      $account->save();
    }
  }

  /**
   * Rank of a plan tier; the seeded ranks apply when field_rank is unset.
   */
  public static function tierRank(string $machine, int $rank): int {
    return $rank > 0 ? $rank : (['trial' => 1, 'member' => 2, 'partner' => 3][$machine] ?? 0);
  }

  /**
   * Monthly recurring revenue and the last 30 days.
   */
  public function report(?int $now = NULL): array {
    $now ??= $this->time->getRequestTime();
    $since = self::iso($now - 30 * 86400);
    $plans = [];
    $mrr = 0;
    $counts = array_fill_keys(['trial', 'active', 'past_due', 'incomplete', 'canceled', 'expired'], 0);
    $ids = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->execute();
    $new = $churn = 0;
    foreach (array_chunk($ids, 200) as $chunk) {
      foreach ($this->nodes()->loadMultiple($chunk) as $s) {
        $st = (string) $s->get('field_sub_status')->value;
        $counts[$st] = ($counts[$st] ?? 0) + 1;
        $plan = $s->get('field_plan')->entity;
        if (!$plan) {
          continue;
        }
        $pid = $plan->id();
        $plans[$pid] ??= ['plan' => $plan, 'live' => 0, 'trial' => 0, 'mrr' => 0];
        if (in_array($st, ['active', 'past_due'], TRUE)) {
          $m = self::priceFor($plan, $s->get('field_coupon')->entity);
          $m = $plan->get('field_billing_interval')->value === 'year' ? $m / 12 : $m;
          $plans[$pid]['live']++;
          $plans[$pid]['mrr'] += $m;
          $mrr += $m;
        }
        if ($st === 'trial') {
          $plans[$pid]['trial']++;
        }
        if ((string) $s->get('field_starts_on')->value >= $since) {
          $new++;
        }
        if (in_array($st, ['canceled', 'expired'], TRUE) && (string) $s->get('field_ended_on')->value >= $since) {
          $churn++;
        }
      }
    }
    $sum = function (string $bundle, array $conds): int {
      $q = $this->nodes()->getAggregateQuery()->accessCheck(FALSE)->condition('type', $bundle)->aggregate('field_amount_cents', 'SUM');
      foreach ($conds as [$f, $v, $op]) {
        $q->condition($f, $v, $op);
      }
      $r = $q->execute();
      return (int) ($r[0]['field_amount_cents_sum'] ?? 0);
    };
    return [
      'mrr' => (int) round($mrr), 'counts' => $counts, 'plans' => array_values($plans), 'new_30' => $new, 'churn_30' => $churn,
      'open_cents' => $sum('gs_invoice', [['field_invoice_status', 'open', '=']]),
      'paid_30_cents' => $sum('gs_payment', [['field_payment_status', 'completed', '='], ['field_occurred_on', $since, '>=']]),
    ];
  }


  /**
   * Starts Stripe Checkout for a subscription (test/sandbox only).
   *
   * @return array{url?: string, id?: string, error?: string}
   */
  public function startStripeCheckout(\Drupal\node\NodeInterface $sub, string $success_url, string $cancel_url): array {
    $plan = $sub->get('field_plan')->entity;
    $email = (string) ($sub->get('field_contact')->entity?->get('field_email')->value ?? '');
    $amount = self::priceFor($plan, $sub->get('field_coupon')->entity);
    $buyer = (int) ($sub->get('field_account')->target_id ?? 0);
    $quote = [];
    $switch = $this->hasVerifiedBuyer($sub, $buyer) ? $this->planSwitch() : NULL;
    $gw = $this->stripeGateway();
    if ($switch && ($gw->isConfigured() || $gw->isStub())) {
      $quote = $switch->quote($buyer, (string) $plan->get('field_machine_name')->value, $amount, (int) $plan->get('field_trial_days')->value);
      if (!empty($quote['error'])) {
        return ['error' => (string) $quote['error']];
      }
    }
    // Random per checkout. Lets an invoice that arrives before
    // checkout.session.completed prove it came from this site's checkout.
    $bind = bin2hex(random_bytes(16));
    \Drupal::keyValue('gs_billing_checkout_bind')->set($bind, ['nid' => (int) $sub->id(), 'uid' => $buyer]);
    // Require the binding from the moment a checkout starts, before Stripe
    // returns a session id, so an invoice with a colliding node id and no
    // gs_bind is never accepted as legacy while the request runs or if
    // session creation fails.
    \Drupal::keyValue('gs_billing_checkout_bound')->set((string) $sub->id(), TRUE);
    $session = $this->stripeGateway()->createCheckoutSession(($quote ? $switch::checkoutParams($quote) : []) + [
      'amount_cents' => $amount,
      'interval' => (string) ($plan->get('field_billing_interval')->value ?: 'month'),
      'email' => $email,
      'plan_name' => $plan->label() . ' (test)',
      'success_url' => $success_url,
      'cancel_url' => $cancel_url,
      'reference' => 'sub-' . $sub->id(),
      'trial_days' => (int) $plan->get('field_trial_days')->value,
      'metadata' => [
        'subscription_nid' => (string) $sub->id(),
        'plan' => (string) $plan->get('field_machine_name')->value,
        'drupal_uid' => (string) ($sub->get('field_account')->target_id ?? ''),
        'gs_bind' => $bind,
      ],
    ]);
    if ($quote) {
      $switch->bind($quote, (string) ($session['id'] ?? ''), (int) $sub->id());
    }
    if (!empty($session['id'])) {
      \Drupal::keyValue('gs_billing_checkout_sessions')->set($sub->id() . ':' . $session['id'], ['uid' => $buyer, 'bind' => $bind]);
      \Drupal::keyValue('gs_billing_checkout_bound')->set((string) $sub->id(), TRUE);
      $existing = (string) $sub->get('field_gateway_ref')->value;
      $parsed = StripeGateway::parseRef($existing);
      $sub->set('field_gateway', 'stripe')
        ->set('field_gateway_ref', StripeGateway::packRef($parsed['customer'], $parsed['subscription'], $session['id']))
        ->save();
    }
    return $session;
  }

  /**
   * Applies a verified Stripe webhook event. Idempotent on payment refs.
   *
   * @param array<string, mixed> $event
   */
  public function handleStripeEvent(array $event, ?int $now = NULL): string {
    $now ??= $this->time->getRequestTime();
    $type = (string) ($event['type'] ?? '');
    $obj = is_array($event['data']['object'] ?? NULL) ? $event['data']['object'] : [];
    // Retry earlier failures before this event is applied, so a failure in
    // this event waits for a later one. Refund handling is left untouched.
    if (!str_contains($type, 'refund')) {
      $this->retryReplacements(TRUE);
    }
    return match ($type) {
      'checkout.session.completed' => $this->stripeCheckoutCompleted($obj, $now),
      'invoice.paid', 'invoice.payment_succeeded' => $this->stripeInvoicePaid($obj, $now),
      'invoice.payment_failed' => $this->stripeInvoiceFailed($obj, $now),
      'customer.subscription.deleted' => $this->stripeSubscriptionCanceled($obj, $now),
      'customer.subscription.updated' => $this->stripeSubscriptionUpdated($obj, $now),
      'charge.succeeded', 'payment_intent.succeeded' => $this->stripeDonationRefs($obj),
      'charge.refunded', 'charge.refund.updated' => $this->stripeChargeRefunded($obj, $now),
      'refund.created', 'refund.updated' => $this->stripeRefundObject($obj, $now),
      default => 'ignored',
    };
  }

  /**
   * @param array<string, mixed> $obj
   */
  private function stripeCheckoutCompleted(array $obj, int $now): string {
    $meta = is_array($obj['metadata'] ?? NULL) ? $obj['metadata'] : [];
    if (($obj['mode'] ?? '') === 'payment' || (($meta['gs_kind'] ?? '') === 'donation')) {
      return $this->stripeDonationCompleted($obj, $now);
    }
    $sub = $this->subscriptionForCheckout($obj);
    if (!$sub) {
      $this->logger->warning('Stripe Checkout completed for an unknown subscription (metadata only).');
      return 'unknown';
    }
    $customer = (string) ($obj['customer'] ?? '');
    $stripe_sub = (string) ($obj['subscription'] ?? '');
    $session = (string) ($obj['id'] ?? '');
    $sub->set('field_gateway', 'stripe')
      ->set('field_gateway_ref', StripeGateway::packRef($customer, $stripe_sub, $session));
    // The stored account was empty when this checkout opened, so a uid in
    // metadata cannot be ours. Only the payer email may link an account.
    if (!$sub->get('field_account')->target_id && ($uid = $this->payerAccount(['metadata' => []] + $obj))) {
      $sub->set('field_account', $uid);
    }
    $sub->save();
    if ($this->subscriptionEnded($sub)) {
      return 'canceled';
    }
    $this->replayPendingInvoices($sub, $now);
    $amountTotal = array_key_exists('amount_total', $obj) ? (int) $obj['amount_total'] : NULL;
    // A first invoice fully covered by switch credit is a paid start, not a trial.
    $credit = $this->switchCredit($sub, $session);
    $trialCheckout = ($amountTotal === 0 && !$credit)
      || ((int) $sub->get('field_plan')->entity?->get('field_trial_days')->value > 0
        && $sub->get('field_sub_status')->value === 'trial'
        && ($amountTotal === NULL || $amountTotal === 0));
    if ($trialCheckout) {
      // A $0 Checkout starts the trial. Do not mark the plan price paid.
      if ($sub->get('field_sub_status')->value !== 'trial') {
        $sub->set('field_sub_status', 'trial')->save();
      }
      return 'trial';
    }
    $invoice = $this->openInvoice($sub);
    if ($invoice && $invoice->get('field_invoice_status')->value !== 'paid') {
      if (!$this->paymentWithRef($session ?: $stripe_sub)) {
        $this->nodes()->create([
          'type' => 'gs_payment', 'uid' => 0, 'status' => 1,
          'title' => mb_substr('Stripe test payment · ' . $invoice->label(), 0, 255),
          'field_invoice' => $invoice,
          'field_amount_cents' => max(0, (int) $invoice->get('field_amount_cents')->value - $credit),
          'field_gateway' => 'stripe',
          'field_payment_status' => 'completed',
          'field_gateway_ref' => $session ?: $stripe_sub,
          'field_occurred_on' => self::iso($now),
        ])->save();
        $this->rememberPaymentRefs($session ?: $stripe_sub, $obj);
      }
    }
    elseif ((int) $sub->get('field_plan')->entity?->get('field_trial_days')->value > 0
      && $sub->get('field_sub_status')->value === 'trial') {
      // Card collected for a trial; leave status as trial.
      return 'trial';
    }
    return 'completed';
  }

  /**
   * Records a one-time test donation. Does not create a subscription or change tiers.
   *
   * @param array<string, mixed> $obj
   */
  private function stripeDonationCompleted(array $obj, int $now): string {
    $session = (string) ($obj['id'] ?? '');
    $store = \Drupal::keyValue('gs_billing_donations');
    if ($session !== '' && $store->get($session)) {
      return 'duplicate';
    }
    $email = (string) ($obj['customer_email'] ?? $obj['customer_details']['email'] ?? '');
    $amount = (int) ($obj['amount_total'] ?? 0);
    $row = [
      'session' => $session,
      'email' => $email,
      'amount_cents' => $amount,
      'occurred' => self::iso($now),
      'livemode' => !empty($obj['livemode']),
    ];
    $intent = (string) ($obj['payment_intent'] ?? '');
    if (is_array($obj['payment_intent'] ?? NULL)) {
      $intent = (string) ($obj['payment_intent']['id'] ?? '');
    }
    $charge = (string) ($obj['charge'] ?? '');
    if (($intent === '' || $charge === '') && str_starts_with($session, 'cs_')) {
      $remote = $this->stripeGateway()->retrieve('/checkout/sessions/' . rawurlencode($session));
      if ($intent === '') {
        $intent = $this->stripeObjectId($remote['payment_intent'] ?? '');
      }
      if ($charge === '') {
        $charge = $this->stripeObjectId($remote['latest_charge'] ?? $remote['charge'] ?? '');
      }
    }
    if ($intent !== '') {
      $row['payment_intent'] = $intent;
    }
    if ($charge !== '') {
      $row['charge'] = $charge;
    }
    if ($session !== '') {
      $store->set($session, $row);
    }
    if ($intent !== '') {
      $store->set($intent, $row);
    }
    if ($charge !== '') {
      $store->set($charge, $row);
    }
    $this->applyUnmatchedRefunds(array_values(array_filter([$session, $intent, $charge])), $now);
    if ($email !== '') {
      try {
        $contact = $this->crm->upsertContact($email, ['source' => 'donation']);
        $this->crm->touch('purchase', $contact, ['utm_source' => 'donate', 'utm_medium' => 'stripe', 'utm_campaign' => 'donation'], [
          'path' => '/donate',
          'value_cents' => $amount,
        ]);
      }
      catch (\Throwable $e) {
        $this->logger->warning('Donation CRM touch failed: @m', ['@m' => $e->getMessage()]);
      }
      $this->recordMaConversion($email, 'donation', $amount, '/donate', $now);
    }
    $this->logger->notice('Recorded a Stripe test donation of @c cents.', ['@c' => $amount]);
    return 'donation';
  }

  private function recordMaConversion(string $email, string $kind, int $amount, string $path, int $at): void {
    if ($email === '' || !\Drupal::moduleHandler()->moduleExists('gs_ma') || !\Drupal\gs_ma\Engine\Flag::enabled()) {
      return;
    }
    try {
      \Drupal::service('gs_ma.engine')->convert([
        'email' => $email,
        'kind' => $kind,
        'value_cents' => $amount,
        'path' => $path,
      ], $at);
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_ma')->error('Conversion bridge failed: @m', ['@m' => $e->getMessage()]);
    }
  }

  /**
   * @param array<string, mixed> $obj
   */
  private function stripeInvoicePaid(array $obj, int $now): string {
    $sub = $this->subscriptionFromStripe($obj);
    if (!$sub) {
      // A foreign invoice that failed the binding check is dropped, not kept:
      // it would never link and would pile up in the pending collection.
      if ($this->stripeLookupRejected) {
        return 'ignored';
      }
      $this->storePendingInvoice($obj, $now);
      return 'pending_link';
    }
    if ($this->subscriptionEnded($sub)) {
      return 'canceled';
    }
    $ref = (string) ($obj['id'] ?? $obj['payment_intent'] ?? '');
    if ($ref !== '' && $this->paymentWithRef($ref)) {
      // A replayed paid invoice may clear a stale failure for that same
      // invoice, but an older paid invoice must not clear a newer failure.
      if ($sub->get('field_sub_status')->value === 'past_due' && $this->duplicateResolvesFailure($sub, $obj, $now)) {
        $sub->set('field_sub_status', 'active')->save();
        \Drupal::keyValue('gs_billing_failed_invoices')->delete((string) $sub->id());
      }
      return 'duplicate';
    }
    $amountPaid = array_key_exists('amount_paid', $obj) ? (int) $obj['amount_paid'] : NULL;
    $trialDays = (int) ($sub->get('field_plan')->entity?->get('field_trial_days')->value ?? 0);
    $switchStart = ($obj['billing_reason'] ?? '') === 'subscription_create' && $trialDays === 0 && $this->switchCredit($sub) > 0;
    if ($this->replacementAvailable() && $this->hasVerifiedBuyer($sub, (int) ($sub->get('field_account')->target_id ?? 0))) {
      // invoice.paid can arrive before Checkout links the Stripe ids, and a
      // plan switch needs them to settle credit.
      $known = StripeGateway::parseRef((string) $sub->get('field_gateway_ref')->value);
      $cus = $this->stripeObjectId($obj['customer'] ?? '');
      $sid = $this->stripeObjectId($obj['subscription'] ?? $obj['parent']['subscription_details']['subscription'] ?? '');
      if ($known['customer'] === '' && str_starts_with($cus, 'cus_') && str_starts_with($sid, 'sub_')) {
        \Drupal::keyValue('gs_billing_seen_refs')->set((string) $sub->id(), ['customer' => $cus, 'subscription' => $sid]);
      }
    }
    $zeroTrial = $amountPaid === 0 && !$switchStart && ($sub->get('field_sub_status')->value === 'trial' || $trialDays > 0 || (($obj['billing_reason'] ?? '') === 'subscription_create' && (int) ($obj['amount_due'] ?? 0) === 0));
    if ($zeroTrial) {
      return $this->stripeTrialInvoicePaid($sub, $obj, $now, $ref);
    }
    [$stripeStart, $stripeEnd] = $this->stripePeriod($obj, $now);
    $invoice = $this->openInvoice($sub);
    if (!$invoice) {
      $plan = $sub->get('field_plan')->entity;
      $from = $stripeStart > 0 ? $stripeStart : (self::ts($sub->get('field_period_end')->value) ?: $now);
      $to = $stripeEnd > $from ? $stripeEnd : self::addInterval($from, (string) ($plan->get('field_billing_interval')->value ?: 'month'));
      $invoice = $this->invoice($sub, $from, $to);
    }
    elseif ($stripeEnd > self::ts($invoice->get('field_period_end')->value)) {
      $invoice->set('field_period_end', self::iso($stripeEnd))->save();
    }
    if ($invoice->get('field_invoice_status')->value === 'paid') {
      return 'already_paid';
    }
    $amount = $amountPaid ?? (int) $invoice->get('field_amount_cents')->value;
    $this->nodes()->create([
      'type' => 'gs_payment', 'uid' => 0, 'status' => 1,
      'title' => mb_substr('Stripe test payment · ' . $invoice->label(), 0, 255),
      'field_invoice' => $invoice,
      'field_amount_cents' => $amount,
      'field_gateway' => 'stripe',
      'field_payment_status' => 'completed',
      'field_gateway_ref' => $ref ?: ('in_' . $invoice->id()),
      'field_occurred_on' => self::iso($now),
    ])->save();
    $this->rememberPaymentRefs($ref ?: ('in_' . $invoice->id()), $obj);
    return 'paid';
  }

  /**
   * A $0 trial invoice keeps the subscription in trial and records no revenue.
   *
   * @param array<string, mixed> $obj
   */
  private function stripeTrialInvoicePaid(\Drupal\node\NodeInterface $sub, array $obj, int $now, string $ref): string {
    [$start, $end] = $this->stripePeriod($obj, $now);
    if ($end > 0) {
      $sub->set('field_period_end', self::iso($end));
      $sub->set('field_trial_ends_on', self::iso($end));
    }
    $sub->set('field_sub_status', 'trial')->save();
    $invoice = $this->nodes()->create([
      'type' => 'gs_invoice', 'uid' => 0, 'status' => 1,
      'title' => mb_substr('Stripe trial invoice · ' . $sub->label(), 0, 255),
      'field_subscription' => $sub,
      'field_contact' => $sub->get('field_contact')->target_id,
      'field_amount_cents' => 0,
      'field_invoice_status' => 'paid',
      'field_period_start' => self::iso($start),
      'field_period_end' => self::iso($end ?: $now),
      'field_due_on' => self::iso($start),
      'field_paid_on' => self::iso($now),
    ]);
    $invoice->save();
    $this->nodes()->create([
      'type' => 'gs_payment', 'uid' => 0, 'status' => 1,
      'title' => mb_substr('Stripe trial · ' . $invoice->label(), 0, 255),
      'field_invoice' => $invoice,
      'field_amount_cents' => 0,
      'field_gateway' => 'stripe',
      'field_payment_status' => 'completed',
      'field_gateway_ref' => $ref ?: ('in_trial_' . $invoice->id()),
      'field_occurred_on' => self::iso($now),
    ])->save();
    $this->rememberPaymentRefs($ref ?: ('in_trial_' . $invoice->id()), $obj);
    return 'trial';
  }

  /**
   * Stripe invoice periods, including line-item periods on newer API versions.
   *
   * @param array<string, mixed> $obj
   *
   * @return array{0: int, 1: int}
   */
  private function stripePeriod(array $obj, int $now): array {
    if (($obj['billing_reason'] ?? '') === 'subscription_cycle') {
      // Renewal invoices may list pending items or prorations before the
      // recurring subscription line. Only that line defines the new period.
      $cycleStart = 0;
      $cycleEnd = 0;
      foreach ((array) ($obj['lines']['data'] ?? []) as $candidate) {
        if (!is_array($candidate) || !is_array($candidate['period'] ?? NULL)) {
          continue;
        }
        $parent = is_array($candidate['parent'] ?? NULL) ? $candidate['parent'] : [];
        $isSubscription = ($candidate['type'] ?? '') === 'subscription'
          || ($parent['type'] ?? '') === 'subscription_item_details';
        $proration = !empty($candidate['proration'])
          || !empty($parent['subscription_item_details']['proration']);
        $a = (int) ($candidate['period']['start'] ?? 0);
        $b = (int) ($candidate['period']['end'] ?? 0);
        if ($isSubscription && !$proration && $a > 0 && $b > $a && $b > $cycleEnd) {
          $cycleStart = $a;
          $cycleEnd = $b;
        }
      }
      if ($cycleEnd > 0) {
        return [$cycleStart, $cycleEnd];
      }
    }
    $line = $obj['lines']['data'][0]['period'] ?? [];
    $lineStart = (int) ($line['start'] ?? 0);
    $lineEnd = (int) ($line['end'] ?? 0);
    $topStart = (int) ($obj['period_start'] ?? 0);
    $topEnd = (int) ($obj['period_end'] ?? 0);
    $created = (int) ($obj['created'] ?? 0);
    $trialEnd = (int) ($obj['trial_end'] ?? $obj['parent']['subscription_details']['trial_end'] ?? $obj['subscription_details']['trial_end'] ?? 0);
    // A real $0 trial invoice sets top-level period_start and period_end to
    // created. The line period, or trial_end, holds the actual trial end.
    $collapsed = $topEnd > 0 && ($topEnd === $topStart || ($created > 0 && $topEnd === $created));
    $start = $lineStart > 0 ? $lineStart : ($topStart > 0 ? $topStart : $now);
    if ($collapsed && $lineEnd > $topEnd) {
      $end = $lineEnd;
    }
    elseif ($collapsed && $trialEnd > $topEnd) {
      $end = $trialEnd;
    }
    elseif ($topEnd > 0 && !$collapsed) {
      $end = $topEnd;
    }
    else {
      $end = $lineEnd > 0 ? $lineEnd : $trialEnd;
    }
    return [$start > 0 ? $start : $now, $end];
  }

  /**
   * @param array<string, mixed> $obj
   */
  private function stripeInvoiceFailed(array $obj, int $now): string {
    $sub = $this->subscriptionFromStripe($obj);
    if (!$sub) {
      return 'unknown';
    }
    if ($this->subscriptionEnded($sub)) {
      return 'canceled';
    }
    // 3-D Secure can fail first and succeed later. A replayed or delayed
    // failure for an invoice that was paid must not downgrade the subscription.
    $invoiceId = (string) ($obj['id'] ?? '');
    $intent = $this->stripeObjectId($obj['payment_intent'] ?? '');
    if (($invoiceId !== '' && $this->paymentWithRef($invoiceId)) || ($intent !== '' && $this->paymentWithRef($intent))) {
      return 'already_paid';
    }
    if (in_array($sub->get('field_sub_status')->value, ['active', 'trial', 'past_due'], TRUE)) {
      $refs = array_values(array_filter([$invoiceId, $intent], static fn ($v) => $v !== ''));
      \Drupal::keyValue('gs_billing_failed_invoices')->set((string) $sub->id(), ['refs' => $refs]);
    }
    if (in_array($sub->get('field_sub_status')->value, ['active', 'trial'], TRUE)) {
      $sub->set('field_sub_status', 'past_due')->save();
    }
    return 'past_due';
  }

  /**
   * Whether a previously recorded paid invoice resolves the current failure.
   */
  private function duplicateResolvesFailure(NodeInterface $sub, array $obj, int $now): bool {
    $failure = \Drupal::keyValue('gs_billing_failed_invoices')->get((string) $sub->id());
    if (is_array($failure) && !empty($failure['refs'])) {
      $incoming = array_filter([
        (string) ($obj['id'] ?? ''),
        $this->stripeObjectId($obj['payment_intent'] ?? ''),
      ], static fn ($v) => $v !== '');
      return (bool) array_intersect($failure['refs'], $incoming);
    }
    // Failures recorded before this tracking existed: only a paid invoice
    // covering the subscription's current period can clear the failure.
    [, $end] = $this->stripePeriod($obj, $now);
    $current = self::ts($sub->get('field_period_end')->value);
    return $current > 0 && $end >= $current - 300;
  }

  /**
   * @param array<string, mixed> $obj
   */
  private function stripeSubscriptionCanceled(array $obj, int $now): string {
    $sub = $this->subscriptionFromStripe($obj);
    if (!$sub) {
      return 'unknown';
    }
    if (!in_array($sub->get('field_sub_status')->value, ['canceled', 'expired'], TRUE)) {
      $sub->set('field_sub_status', 'canceled')->set('field_ended_on', self::iso($now))->save();
    }
    return 'canceled';
  }

  /**
   * @param array<string, mixed> $obj
   */
  private function stripeSubscriptionUpdated(array $obj, int $now): string {
    $sub = $this->subscriptionFromStripe($obj);
    if (!$sub) {
      return 'unknown';
    }
    if ($this->subscriptionEnded($sub)) {
      return 'canceled';
    }
    if (!empty($obj['cancel_at_period_end']) && !$sub->get('field_cancel_at_period_end')->value) {
      $sub->set('field_cancel_at_period_end', TRUE)->save();
      return 'cancel_at_period_end';
    }
    // Plan switch (portal upgrade/downgrade): the price carries our plan machine name.
    $planName = (string) ($obj['items']['data'][0]['price']['metadata']['gs_plan'] ?? $obj['metadata']['plan'] ?? '');
    $periodEnd = (int) ($obj['current_period_end'] ?? $obj['items']['data'][0]['current_period_end'] ?? 0);
    if ($planName !== '' && ($plan = $this->plan($planName)) && (int) $plan->id() !== (int) $sub->get('field_plan')->target_id) {
      $sub->set('field_plan', $plan);
      if ($periodEnd > 0) {
        $sub->set('field_period_end', self::iso($periodEnd));
      }
      $sub->save();
      return 'plan_changed';
    }
    if ($periodEnd > 0 && $periodEnd !== self::ts($sub->get('field_period_end')->value) && ($obj['status'] ?? '') !== 'trialing') {
      $sub->set('field_period_end', self::iso($periodEnd))->save();
    }
    $status = (string) ($obj['status'] ?? '');
    if ($status === 'trialing') {
      $end = (int) ($obj['trial_end'] ?? $obj['current_period_end'] ?? 0);
      if ($end > 0) {
        $sub->set('field_period_end', self::iso($end))->set('field_trial_ends_on', self::iso($end));
      }
      $sub->set('field_sub_status', 'trial')->save();
      return 'trial';
    }
    if ($status === 'past_due' && $sub->get('field_sub_status')->value !== 'past_due') {
      $latest = $this->stripeObjectId($obj['latest_invoice'] ?? '');
      if ($latest !== '' && $this->paymentWithRef($latest)) {
        return 'already_paid';
      }
      \Drupal::keyValue('gs_billing_failed_invoices')->set((string) $sub->id(), ['refs' => $latest !== '' ? [$latest] : []]);
      $sub->set('field_sub_status', 'past_due')->save();
      return 'past_due';
    }
    return 'updated';
  }

  /**
   * Stripe refund objects point at a charge or payment intent.
   *
   * @param array<string, mixed> $obj
   */
  private function stripeRefundObject(array $obj, int $now): string {
    // A failed or canceled refund moved no money.
    if (in_array((string) ($obj['status'] ?? ''), ['failed', 'canceled'], TRUE)) {
      return 'ignored';
    }
    $charge = [
      'id' => (string) ($obj['charge'] ?? ''),
      'payment_intent' => (string) ($obj['payment_intent'] ?? ''),
      'invoice' => (string) ($obj['invoice'] ?? ''),
      'metadata' => is_array($obj['metadata'] ?? NULL) ? $obj['metadata'] : [],
      'refund_amount' => (int) ($obj['amount'] ?? 0),
      // Keep the refund id so a replay of the same refund is counted once.
      'refund_id' => (string) ($obj['id'] ?? ''),
      'refund_object' => TRUE,
    ];
    return $this->stripeChargeRefunded($charge, $now);
  }

  /**
   * Applies a Stripe refund to the matching payment.
   *
   * A full refund marks the payment and invoice refunded, ends the linked
   * subscription in Drupal, and cancels it in Stripe.
   *
   * A partial refund keeps the subscription and the customer's access active,
   * leaves the payment and invoice as they are, and records the refunded
   * amount. When later partial refunds add up to the full charge, the refund
   * is treated as a full refund.
   *
   * Safe to run twice: the refunded amount is a cumulative total (or a sum of
   * distinct refund ids), so a replayed event does not count twice.
   *
   * @param array<string, mixed> $obj
   */
  private function stripeChargeRefunded(array $obj, int $now): string {
    // charge.refund.updated carries a Refund object, not a Charge: its amount
    // is one refund's amount, so read it the same way as refund.created.
    if (self::isRefundObject($obj)) {
      return $this->stripeRefundObject($obj, $now);
    }
    $obj = $this->enrichRefundObject($obj);
    $refs = $this->stripeRefundRefs($obj);
    $refundKey = (string) ($obj['id'] ?? $obj['payment_intent'] ?? '');
    if ($refundKey !== '') {
      \Drupal::keyValue('gs_billing_refunds')->set($refundKey, ['at' => $now]);
    }
    $payment = $this->paymentForRefund($refs);
    $state = $this->recordRefundProgress($obj, $payment, $refs, $now);
    $full = $state['full'];
    if (!$full) {
      if (!$payment && !$this->subscriptionFromRefund($obj) && !$this->donationForRefundLookup($refs)) {
        $this->rememberUnmatchedRefund($obj, $refs, $now);
        return 'unknown';
      }
      return 'partially_refunded';
    }
    if ($payment && $payment->get('field_payment_status')->value !== 'refunded') {
      $payment->set('field_payment_status', 'refunded')->save();
    }
    // Cancel only the subscription attached to this payment. A customer id
    // alone can match a different subscription on the same Stripe customer.
    $sub = NULL;
    $invoice = NULL;
    if ($payment) {
      $invoice = $payment->get('field_invoice')->entity;
      $sub = $invoice?->get('field_subscription')->entity;
    }
    if (!$sub) {
      $sub = $this->subscriptionFromRefund($obj);
    }
    if ($invoice && $invoice->get('field_invoice_status')->value !== 'refunded') {
      $invoice->set('field_invoice_status', 'refunded')->save();
    }
    if ($sub && !in_array($sub->get('field_sub_status')->value, ['canceled', 'expired'], TRUE)) {
      $sub->set('field_sub_status', 'canceled')->set('field_ended_on', self::iso($now))->save();
      $this->cancelStripeSubscription($sub);
      return 'refunded';
    }
    if ($sub) {
      $this->cancelStripeSubscription($sub);
      return 'already_refunded';
    }
    $donation = $this->donationForRefund($refs) ?? $this->donationFromRetrievedSession($refs);
    if ($donation) {
      return 'donation_refunded';
    }
    if (!$payment) {
      $this->rememberUnmatchedRefund($obj, $refs, $now);
    }
    return $payment ? 'refunded' : 'unknown';
  }

  /**
   * Whether a refund webhook fully refunds its charge.
   *
   * Records the refunded amount the same way refund handling does, so callers
   * (gs_commerce) can keep a partially refunded subscription active. A failed
   * or canceled refund object is not a refund.
   *
   * @param array<string, mixed> $obj
   */
  public function stripeRefundIsFull(array $obj, bool $refundObject = FALSE, ?int $now = NULL): bool {
    $now ??= $this->time->getRequestTime();
    if ($refundObject || self::isRefundObject($obj)) {
      if (in_array((string) ($obj['status'] ?? ''), ['failed', 'canceled'], TRUE)) {
        return FALSE;
      }
      $obj = [
        'id' => (string) ($obj['charge'] ?? ''),
        'payment_intent' => (string) ($obj['payment_intent'] ?? ''),
        'invoice' => (string) ($obj['invoice'] ?? ''),
        'metadata' => is_array($obj['metadata'] ?? NULL) ? $obj['metadata'] : [],
        'refund_amount' => (int) ($obj['amount'] ?? 0),
        'refund_id' => (string) ($obj['id'] ?? ''),
        'refund_object' => TRUE,
      ];
    }
    $obj = $this->enrichRefundObject($obj);
    $refs = $this->stripeRefundRefs($obj);
    $payment = $this->paymentForRefund($refs);
    return $this->recordRefundProgress($obj, $payment, $refs, $now)['full'];
  }

  /**
   * Refunded amount in cents recorded for a payment, or 0.
   */
  public function refundedCentsForPayment(int $paymentId): int {
    $row = \Drupal::keyValue('gs_billing_refund_totals')->get('payment:' . $paymentId);
    return is_array($row) ? (int) ($row['refunded_cents'] ?? 0) : 0;
  }

  /**
   * Records how much of a charge has been refunded and whether that is full.
   *
   * Charge events carry the cumulative amount_refunded, which is stored as the
   * highest value seen, so replays and out-of-order deliveries cannot lower or
   * double it. Refund objects carry one refund's amount and are summed by
   * refund id. The state is stored under the payment and under every Stripe
   * ref, so events that arrive before the payment is linked still add up.
   *
   * @param array<string, mixed> $obj
   * @param string[] $refs
   *
   * @return array{full: bool, refunded_cents: int, amount_cents: int}
   */
  private function recordRefundProgress(array $obj, ?\Drupal\node\NodeInterface $payment, array $refs, int $now): array {
    $store = \Drupal::keyValue('gs_billing_refund_totals');
    $keys = [];
    if ($payment) {
      $keys[] = 'payment:' . $payment->id();
    }
    foreach ($refs as $ref) {
      if (preg_match('/^(ch|pi|cs|in)_/', $ref)) {
        $keys[] = 'ref:' . $ref;
      }
    }
    $keys = array_values(array_unique($keys));
    $state = ['amount_cents' => 0, 'cumulative' => 0, 'refunds' => [], 'full' => FALSE, 'charge_known' => FALSE];
    foreach ($keys as $key) {
      $row = $store->get($key);
      if (!is_array($row)) {
        continue;
      }
      $state['amount_cents'] = max($state['amount_cents'], (int) ($row['amount_cents'] ?? 0));
      $state['cumulative'] = max($state['cumulative'], (int) ($row['cumulative'] ?? 0));
      $state['full'] = $state['full'] || !empty($row['full']);
      $state['charge_known'] = $state['charge_known'] || !empty($row['charge_known']);
      foreach ((array) ($row['refunds'] ?? []) as $rid => $cents) {
        $state['refunds'][(string) $rid] = (int) $cents;
      }
    }

    $isRefundObject = !empty($obj['refund_object']);
    $chargeAmount = 0;
    if (isset($obj['charge_amount'])) {
      $chargeAmount = (int) $obj['charge_amount'];
    }
    elseif (!$isRefundObject && isset($obj['amount'])) {
      $chargeAmount = (int) $obj['amount'];
    }
    if ($chargeAmount > 0) {
      $state['amount_cents'] = $chargeAmount;
      $state['charge_known'] = TRUE;
    }
    if ($state['amount_cents'] <= 0 && $payment) {
      $state['amount_cents'] = (int) $payment->get('field_amount_cents')->value;
    }

    if (isset($obj['amount_refunded'])) {
      $state['cumulative'] = max($state['cumulative'], (int) $obj['amount_refunded']);
      $state['charge_known'] = TRUE;
    }
    if (array_key_exists('refunded', $obj)) {
      $state['charge_known'] = TRUE;
      if (!empty($obj['refunded'])) {
        $state['full'] = TRUE;
      }
    }
    foreach ((array) ($obj['refunds']['data'] ?? []) as $refund) {
      if (is_array($refund) && !empty($refund['id']) && !in_array((string) ($refund['status'] ?? ''), ['failed', 'canceled'], TRUE)) {
        $state['refunds'][(string) $refund['id']] = (int) ($refund['amount'] ?? 0);
      }
    }
    $refundId = (string) ($obj['refund_id'] ?? '');
    if ($isRefundObject && $refundId !== '') {
      $state['refunds'][$refundId] = (int) ($obj['refund_amount'] ?? 0);
    }

    $refunded = max($state['cumulative'], array_sum($state['refunds']));
    if ($state['amount_cents'] > 0 && $refunded >= $state['amount_cents']) {
      $state['full'] = TRUE;
    }
    // Older refund events carry no amounts and no refunded flag. Keep the
    // previous behavior for those and treat them as full refunds, unless the
    // charge was read and says otherwise.
    $hasAmounts = isset($obj['amount_refunded']) || isset($obj['refund_amount']) || (!$isRefundObject && isset($obj['amount']));
    if (!$state['full'] && !array_key_exists('refunded', $obj) && !$hasAmounts && !$state['charge_known'] && $refunded === 0) {
      $state['full'] = TRUE;
    }
    if ($state['full'] && $refunded === 0 && $state['amount_cents'] > 0) {
      $refunded = $state['amount_cents'];
      $state['cumulative'] = $refunded;
    }

    $saved = [
      'amount_cents' => $state['amount_cents'],
      'cumulative' => $state['cumulative'],
      'refunded_cents' => $refunded,
      'refunds' => $state['refunds'],
      'full' => $state['full'],
      'charge_known' => $state['charge_known'],
      'at' => $now,
    ];
    foreach ($keys as $key) {
      $store->set($key, $saved);
    }
    if ($payment) {
      $this->noteRefundedAmount($payment, $refunded, $state['amount_cents'], $state['full']);
    }
    return ['full' => $state['full'], 'refunded_cents' => $refunded, 'amount_cents' => $state['amount_cents']];
  }

  /**
   * Writes the refunded amount on the payment notes, replacing the earlier line.
   */
  private function noteRefundedAmount(\Drupal\node\NodeInterface $payment, int $refunded, int $amount, bool $full): void {
    if (!$payment->hasField('field_notes') || $refunded <= 0) {
      return;
    }
    $line = sprintf('Stripe refunded %d of %d cents%s.', $refunded, $amount, $full ? ' (full refund)' : ' (partial refund)');
    $old = (string) ($payment->get('field_notes')->value ?? '');
    $pattern = '/^Stripe refunded \d+ of \d+ cents( \((full|partial) refund\))?\.$/m';
    $new = preg_match($pattern, $old) ? (string) preg_replace($pattern, $line, $old) : trim($old . "\n" . $line);
    if ($new !== $old) {
      $format = $payment->get('field_notes')->format;
      $payment->set('field_notes', ['value' => $new, 'format' => $format])->save();
    }
  }

  /**
   * Finds a donation for these refs without changing it.
   *
   * @param string[] $refs
   */
  private function donationForRefundLookup(array $refs): bool {
    $donations = \Drupal::keyValue('gs_billing_donations');
    foreach ($refs as $ref) {
      if (is_array($donations->get($ref))) {
        return TRUE;
      }
      foreach ($donations->getAll() as $stored) {
        if (is_array($stored) && in_array($ref, [(string) ($stored['session'] ?? ''), (string) ($stored['payment_intent'] ?? ''), (string) ($stored['charge'] ?? '')], TRUE)) {
          return TRUE;
        }
      }
    }
    return FALSE;
  }

  /**
   * Fill missing payment intent, charge, session, and invoice ids from Stripe.
   *
   * @param array<string, mixed> $obj
   *
   * @return array<string, mixed>
   */
  private function enrichRefundObject(array $obj): array {
    $chargeId = $this->stripeObjectId($obj['charge'] ?? '');
    if ($chargeId === '' && str_starts_with((string) ($obj['id'] ?? ''), 'ch_')) {
      $chargeId = (string) $obj['id'];
    }
    $needsTotals = !empty($obj['refund_object']) && (!isset($obj['amount_refunded']) || !array_key_exists('refunded', $obj));
    if ($chargeId !== '' && ($needsTotals || $this->stripeObjectId($obj['payment_intent'] ?? '') === '' || empty($obj['metadata']))) {
      $charge = $this->stripeGateway()->retrieve('/charges/' . rawurlencode($chargeId));
      if ($charge) {
        $obj['charge'] = $chargeId;
        if ($this->stripeObjectId($obj['payment_intent'] ?? '') === '') {
          $obj['payment_intent'] = $this->stripeObjectId($charge['payment_intent'] ?? '');
        }
        if (empty($obj['invoice'])) {
          $obj['invoice'] = $this->stripeObjectId($charge['invoice'] ?? '');
        }
        if (empty($obj['metadata']) && is_array($charge['metadata'] ?? NULL)) {
          $obj['metadata'] = $charge['metadata'];
        }
        if (!array_key_exists('amount', $obj) && isset($charge['amount'])) {
          $obj['amount'] = (int) $charge['amount'];
        }
        if (isset($charge['amount'])) {
          $obj['charge_amount'] = (int) $charge['amount'];
        }
        if (!array_key_exists('amount_refunded', $obj) && isset($charge['amount_refunded'])) {
          $obj['amount_refunded'] = (int) $charge['amount_refunded'];
        }
        if (!array_key_exists('refunded', $obj) && array_key_exists('refunded', $charge)) {
          $obj['refunded'] = !empty($charge['refunded']);
        }
      }
    }
    $intent = $this->stripeObjectId($obj['payment_intent'] ?? '');
    if ($intent !== '' && empty($obj['metadata']['checkout_session'])) {
      $remote = $this->stripeGateway()->retrieve('/payment_intents/' . rawurlencode($intent));
      if (is_array($remote['metadata'] ?? NULL)) {
        $obj['metadata'] = ($obj['metadata'] ?? []) + $remote['metadata'];
      }
    }
    $session = (string) (($obj['metadata']['checkout_session'] ?? '') ?: ($obj['metadata']['session'] ?? ''));
    if (str_starts_with($session, 'cs_')) {
      $obj['checkout_session'] = $session;
    }
    return $obj;
  }

  /**
   * Whether a webhook object is a Stripe Refund (re_...) rather than a Charge.
   *
   * @param array<string, mixed> $obj
   */
  private static function isRefundObject(array $obj): bool {
    return ($obj['object'] ?? '') === 'refund' || str_starts_with((string) ($obj['id'] ?? ''), 're_');
  }

  private function subscriptionEnded(NodeInterface $sub): bool {
    return in_array($sub->get('field_sub_status')->value, ['canceled', 'expired'], TRUE);
  }

  /**
   * Cancels the Stripe subscription linked to a Drupal subscription.
   * A missing Stripe id is left alone. A Stripe error fails the webhook so
   * Stripe retries; a second cancel is treated as success.
   */
  private function cancelStripeSubscription(NodeInterface $sub): void {
    $stripeId = StripeGateway::parseRef((string) $sub->get('field_gateway_ref')->value)['subscription'];
    if ($stripeId === '') {
      return;
    }
    $result = $this->stripeGateway()->cancelSubscription($stripeId);
    if (!empty($result['error'])) {
      throw new \RuntimeException('stripe_cancel_failed');
    }
  }

  /**
   * @param array<string, mixed> $value
   */
  private function stripeObjectId(mixed $value): string {
    if (is_array($value)) {
      return (string) ($value['id'] ?? '');
    }
    return is_string($value) ? $value : '';
  }

  /**
   * @param array<string, mixed> $obj
   * @param string[] $refs
   */
  private function rememberUnmatchedRefund(array $obj, array $refs, int $now): void {
    $key = (string) ($obj['id'] ?? $obj['payment_intent'] ?? '');
    if ($key === '') {
      return;
    }
    \Drupal::keyValue('gs_billing_unmatched_refunds')->set($key, [
      'object' => $obj,
      'refs' => $refs,
      'at' => $now,
      'review' => TRUE,
    ]);
    \Drupal::logger('gs_billing')->warning('Unmatched Stripe refund @id needs review.', ['@id' => $key]);
  }

  /**
   * @param string[] $refs
   */
  private function applyUnmatchedRefunds(array $refs, int $now): void {
    $refs = array_values(array_filter($refs));
    if ($refs === []) {
      return;
    }
    $store = \Drupal::keyValue('gs_billing_unmatched_refunds');
    foreach ($store->getAll() as $key => $row) {
      if (!is_array($row)) {
        continue;
      }
      $known = array_map('strval', $row['refs'] ?? []);
      if (!array_intersect($refs, $known)) {
        continue;
      }
      $store->delete((string) $key);
      $this->stripeChargeRefunded(is_array($row['object'] ?? NULL) ? $row['object'] : [], $now);
    }
  }

  /**
   * @param array<string, mixed> $obj
   *
   * @return string[]
   */
  private function stripeRefundRefs(array $obj): array {
    $refs = [];
    foreach (['payment_intent', 'id', 'invoice', 'charge', 'latest_charge', 'checkout_session'] as $key) {
      $val = $obj[$key] ?? '';
      if (is_array($val)) {
        $val = (string) ($val['id'] ?? '');
      }
      $val = (string) $val;
      if ($val !== '') {
        $refs[] = $val;
      }
    }
    // Newer Stripe invoices leave payment_intent off the invoice and put it
    // on payments.data[].payment.payment_intent.
    foreach ($obj['payments']['data'] ?? [] as $payment) {
      if (!is_array($payment)) {
        continue;
      }
      $inner = $payment['payment'] ?? $payment;
      if (!is_array($inner)) {
        continue;
      }
      foreach (['payment_intent', 'charge'] as $key) {
        $val = $inner[$key] ?? '';
        if (is_array($val)) {
          $val = (string) ($val['id'] ?? '');
        }
        $val = (string) $val;
        if ($val !== '') {
          $refs[] = $val;
        }
      }
    }
    foreach ($obj['charges']['data'] ?? [] as $charge) {
      $val = is_array($charge) ? (string) ($charge['id'] ?? '') : (string) $charge;
      if ($val !== '') {
        $refs[] = $val;
      }
    }
    $invoiceId = (string) ($obj['id'] ?? '');
    if (str_starts_with($invoiceId, 'in_') && !$this->refsHavePaymentIntent($refs)) {
      foreach ($this->stripeInvoicePaymentRefs($invoiceId) as $ref) {
        $refs[] = $ref;
      }
    }
    return array_values(array_unique($refs));
  }

  /**
   * @param string[] $refs
   */
  private function refsHavePaymentIntent(array $refs): bool {
    foreach ($refs as $ref) {
      if (str_starts_with($ref, 'pi_') || str_starts_with($ref, 'ch_')) {
        return TRUE;
      }
    }
    return FALSE;
  }

  /**
   * Look up invoice payments when the webhook omitted payment_intent.
   *
   * @return string[]
   */
  private function stripeInvoicePaymentRefs(string $invoiceId): array {
    try {
      $gateway = $this->stripeGateway();
      if (!$gateway->isConfigured() || $gateway->isStub()) {
        return [];
      }
      return $gateway->invoicePaymentRefs($invoiceId);
    }
    catch (\Throwable) {
      return [];
    }
  }

  /**
   * @param string[] $refs
   */
  private function paymentForRefund(array $refs): ?\Drupal\node\NodeInterface {
    $map = \Drupal::keyValue('gs_billing_payment_refs');
    foreach ($refs as $ref) {
      $ids = $this->nodes()->getQuery()->accessCheck(FALSE)
        ->condition('type', 'gs_payment')
        ->condition('field_gateway_ref', $ref)
        ->range(0, 1)->execute();
      if ($ids) {
        return $this->nodes()->load((int) reset($ids));
      }
      $nid = (int) ($map->get($ref) ?: 0);
      if ($nid && ($node = $this->nodes()->load($nid)) && $node->bundle() === 'gs_payment') {
        return $node;
      }
    }
    return NULL;
  }

  /**
   * @param array<string, mixed> $obj
   */
  private function subscriptionFromRefund(array $obj): ?\Drupal\node\NodeInterface {
    $meta = $this->stripeMetadata($obj);
    $nid = (int) ($meta['subscription_nid'] ?? 0);
    if ($nid && ($node = $this->nodes()->load($nid)) && $node->bundle() === 'gs_subscription') {
      return $node;
    }
    foreach (['subscription', 'invoice'] as $key) {
      $val = $obj[$key] ?? '';
      if (is_array($val)) {
        $val = (string) ($val['id'] ?? '');
      }
      $val = (string) $val;
      if ($val === '') {
        continue;
      }
      $found = $this->nodes()->getQuery()->accessCheck(FALSE)
        ->condition('type', 'gs_subscription')
        ->condition('field_gateway_ref', $val, 'CONTAINS')
        ->range(0, 1)->execute();
      if ($found) {
        return $this->nodes()->load((int) reset($found));
      }
    }
    return NULL;
  }

  /**
   * Attach a later payment intent or charge to a donation whose Checkout
   * session did not include those ids yet.
   *
   * @param array<string, mixed> $obj
   */
  private function stripeDonationRefs(array $obj): string {
    $obj = $this->enrichRefundObject($obj);
    $intent = $this->stripeObjectId($obj['payment_intent'] ?? '');
    if ($intent === '' && str_starts_with((string) ($obj['id'] ?? ''), 'pi_')) {
      $intent = (string) $obj['id'];
    }
    $charge = str_starts_with((string) ($obj['id'] ?? ''), 'ch_') ? (string) $obj['id'] : $this->stripeObjectId($obj['latest_charge'] ?? $obj['charge'] ?? '');
    $session = (string) ($obj['checkout_session'] ?? $obj['metadata']['checkout_session'] ?? $obj['metadata']['session'] ?? '');
    if ($session === '' && str_starts_with((string) ($obj['id'] ?? ''), 'cs_')) {
      $session = (string) $obj['id'];
    }
    $refs = array_values(array_filter([$session, $intent, $charge]));
    if ($refs === []) {
      return 'ignored';
    }
    $donations = \Drupal::keyValue('gs_billing_donations');
    $matches = [];
    foreach ($refs as $ref) {
      $row = $donations->get($ref);
      if (is_array($row)) {
        $matches[(string) ($row['session'] ?? $ref)] = $row;
      }
    }
    if (count($matches) !== 1) {
      if (count($matches) > 1) {
        \Drupal::keyValue('gs_billing_review')->set('donation:' . ($charge ?: $intent ?: $session), ['refs' => $refs, 'reason' => 'ambiguous']);
      }
      return 'ignored';
    }
    $row = reset($matches);
    $existingIntent = (string) ($row['payment_intent'] ?? '');
    if ($existingIntent !== '' && $intent !== '' && $existingIntent !== $intent) {
      \Drupal::keyValue('gs_billing_review')->set('donation:' . ($row['session'] ?? $intent), ['reason' => 'payment_intent_mismatch', 'existing' => $existingIntent, 'incoming' => $intent]);
      return 'ignored';
    }
    if ($intent !== '' && $existingIntent === '') {
      $row['payment_intent'] = $intent;
    }
    if ($charge !== '' && empty($row['charge'])) {
      $row['charge'] = $charge;
    }
    $sessionKey = (string) ($row['session'] ?? $session);
    if ($sessionKey !== '') {
      $donations->set($sessionKey, $row);
    }
    if (!empty($row['payment_intent'])) {
      $donations->set((string) $row['payment_intent'], $row);
    }
    if (!empty($row['charge'])) {
      $donations->set((string) $row['charge'], $row);
    }
    $this->applyUnmatchedRefunds(array_values(array_filter([$sessionKey, (string) ($row['payment_intent'] ?? ''), (string) ($row['charge'] ?? '')])), \Drupal::time()->getRequestTime());
    return 'donation_linked';
  }

  /**
   * Match a donation whose checkout stored no payment intent by retrieving
   * that Checkout Session from Stripe and comparing the returned ids.
   *
   * @param string[] $refs
   *
   * @return array<string, mixed>|null
   */
  private function donationFromRetrievedSession(array $refs): ?array {
    $donations = \Drupal::keyValue('gs_billing_donations');
    $hits = [];
    $seen = [];
    foreach ($donations->getAll() as $row) {
      if (!is_array($row)) {
        continue;
      }
      $session = (string) ($row['session'] ?? '');
      if ($session === '' || isset($seen[$session]) || !str_starts_with($session, 'cs_')) {
        continue;
      }
      $seen[$session] = TRUE;
      if (!empty($row['payment_intent']) && !empty($row['charge'])) {
        continue;
      }
      $remote = $this->stripeGateway()->retrieve('/checkout/sessions/' . rawurlencode($session));
      if ($remote === []) {
        continue;
      }
      $intent = $this->stripeObjectId($remote['payment_intent'] ?? '');
      $charge = $this->stripeObjectId($remote['latest_charge'] ?? $remote['charge'] ?? '');
      if ($charge === '' && is_array($remote['payment_intent'] ?? NULL)) {
        $charge = $this->stripeObjectId($remote['payment_intent']['latest_charge'] ?? '');
      }
      $ids = array_values(array_filter([$session, $intent, $charge]));
      if (!array_intersect($refs, $ids)) {
        continue;
      }
      if ($intent !== '' && empty($row['payment_intent'])) {
        $row['payment_intent'] = $intent;
      }
      if ($charge !== '' && empty($row['charge'])) {
        $row['charge'] = $charge;
      }
      $hits[$session] = $row;
    }
    if (count($hits) !== 1) {
      if (count($hits) > 1) {
        \Drupal::keyValue('gs_billing_review')->set('refund:' . implode(',', $refs), ['reason' => 'ambiguous_donation', 'refs' => $refs]);
      }
      return NULL;
    }
    $row = reset($hits);
    $row['status'] = 'refunded';
    $session = (string) $row['session'];
    $donations->set($session, $row);
    if (!empty($row['payment_intent'])) {
      $donations->set((string) $row['payment_intent'], $row);
    }
    if (!empty($row['charge'])) {
      $donations->set((string) $row['charge'], $row);
    }
    return $row;
  }

  /**
   * @param string[] $refs
   *
   * @return array<string, mixed>|null
   */
  private function donationForRefund(array $refs): ?array {
    $donations = \Drupal::keyValue('gs_billing_donations');
    foreach ($refs as $ref) {
      $row = $donations->get($ref);
      if (!is_array($row)) {
        // Checkout can finish before Stripe attaches a payment intent. The
        // donation is then stored only under the session id.
        foreach ($donations->getAll() as $stored) {
          if (!is_array($stored)) {
            continue;
          }
          $known = [
            (string) ($stored['session'] ?? ''),
            (string) ($stored['payment_intent'] ?? ''),
            (string) ($stored['charge'] ?? ''),
          ];
          if (in_array($ref, $known, TRUE)) {
            $row = $stored;
            break;
          }
        }
      }
      if (!is_array($row)) {
        continue;
      }
      $row['status'] = 'refunded';
      $session = (string) ($row['session'] ?? $ref);
      $donations->set($session, $row);
      if (!empty($row['payment_intent'])) {
        $donations->set((string) $row['payment_intent'], $row);
      }
      if (!empty($row['charge'])) {
        $donations->set((string) $row['charge'], $row);
      }
      return $row;
    }
    return NULL;
  }

  /**
   * Remember payment_intent and charge ids so a later refund can find the payment.
   *
   * @param array<string, mixed> $obj
   */
  private function rememberPaymentRefs(string $primary, array $obj): void {
    if ($primary === '') {
      return;
    }
    $ids = $this->nodes()->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_payment')
      ->condition('field_gateway_ref', $primary)
      ->range(0, 1)->execute();
    if (!$ids) {
      return;
    }
    $nid = (int) reset($ids);
    $map = \Drupal::keyValue('gs_billing_payment_refs');
    $map->set($primary, $nid);
    $refs = $this->stripeRefundRefs($obj);
    foreach ($refs as $ref) {
      $map->set($ref, $nid);
    }
    $this->applyUnmatchedRefunds(array_merge([$primary], $refs), \Drupal::time()->getRequestTime());
  }

  /**
   * The subscription this site opened the given Checkout session for.
   *
   * @param array<string, mixed> $obj
   */
  private function subscriptionForCheckout(array $obj): ?\Drupal\node\NodeInterface {
    $session = is_string($obj['id'] ?? NULL) ? $obj['id'] : '';
    if ($session === '') {
      return NULL;
    }
    $meta = $this->stripeMetadata($obj);
    $nid = (int) ($meta['subscription_nid'] ?? 0);
    $reference = is_string($obj['client_reference_id'] ?? NULL) ? $obj['client_reference_id'] : '';
    if ($reference !== '') {
      if (!preg_match('/^sub-(\d+)$/', $reference, $m) || ($nid && $nid !== (int) $m[1])) {
        return NULL;
      }
      $nid = (int) $m[1];
    }
    $node = NULL;
    if ($nid) {
      $node = $this->nodes()->load($nid);
    }
    elseif (str_starts_with($session, 'cs_')) {
      $found = $this->nodes()->getQuery()->accessCheck(FALSE)
        ->condition('type', 'gs_subscription')
        ->condition('field_gateway_ref', $session, 'CONTAINS')->execute();
      foreach ($this->nodes()->loadMultiple($found) as $candidate) {
        if (StripeGateway::parseRef((string) $candidate->get('field_gateway_ref')->value)['session'] === $session) {
          $node = $candidate;
          break;
        }
      }
    }
    if (!$node || $node->bundle() !== 'gs_subscription') {
      return NULL;
    }
    $issued = \Drupal::keyValue('gs_billing_checkout_sessions')->get($node->id() . ':' . $session);
    $stored = StripeGateway::parseRef((string) $node->get('field_gateway_ref')->value)['session'];
    if (!is_array($issued) && ($stored === '' || !hash_equals($stored, $session))) {
      return NULL;
    }
    $claimed = (int) ($meta['drupal_uid'] ?? 0);
    $account = (int) ($node->get('field_account')->target_id ?? 0);
    if (is_array($issued)) {
      if ($claimed !== (int) $issued['uid']) {
        return NULL;
      }
    }
    elseif ($claimed > 0 && $claimed !== $account) {
      return NULL;
    }
    return $node;
  }

  /**
   * Whether an invoice or subscription event may use its metadata node id.
   *
   * @param array<string, mixed> $obj
   * @param array<string, string> $meta
   */
  private function metadataMatches(\Drupal\node\NodeInterface $node, array $obj, array $meta): bool {
    $known = StripeGateway::parseRef((string) $node->get('field_gateway_ref')->value);
    $id = is_string($obj['id'] ?? NULL) ? $obj['id'] : '';
    $sid = str_starts_with($id, 'sub_') ? $id : $this->stripeObjectId($obj['subscription'] ?? $obj['subscription_details']['subscription'] ?? $obj['parent']['subscription_details']['subscription'] ?? '');
    if ($known['subscription'] !== '' && $sid !== '') {
      return $known['subscription'] === $sid;
    }
    $bind = (string) ($meta['gs_bind'] ?? '');
    if ($bind !== '') {
      $row = \Drupal::keyValue('gs_billing_checkout_bind')->get($bind);
      return is_array($row) && (int) $row['nid'] === (int) $node->id();
    }
    // Checkouts opened since binding was added always carry gs_bind. An
    // invoice without it waits until checkout.session.completed links it.
    return !\Drupal::keyValue('gs_billing_checkout_bound')->has((string) $node->id());
  }

  /**
   * @param array<string, mixed> $obj
   */
  private function subscriptionFromStripe(array $obj): ?\Drupal\node\NodeInterface {
    $this->stripeLookupRejected = FALSE;
    $meta = $this->stripeMetadata($obj);
    $nid = (int) ($meta['subscription_nid'] ?? 0);
    if (!$nid && is_string($obj['client_reference_id'] ?? NULL) && preg_match('/^sub-(\d+)$/', $obj['client_reference_id'], $m)) {
      $nid = (int) $m[1];
    }
    if ($nid) {
      $node = $this->nodes()->load($nid);
      if ($node && $node->bundle() === 'gs_subscription') {
        if ($this->metadataMatches($node, $obj, $meta)) {
          return $node;
        }
        $this->stripeLookupRejected = TRUE;
        return NULL;
      }
    }
    // Most specific id first. One Stripe customer can hold several
    // subscriptions (two Commerce packages, or a package and Member), so the
    // customer id is only a last resort.
    $ids = [];
    $objectId = (string) (is_string($obj['id'] ?? NULL) ? $obj['id'] : '');
    if (str_starts_with($objectId, 'sub_')) {
      $ids[] = $objectId;
    }
    // Older invoices keep subscription on the object. Newer APIs nest it.
    foreach ([
      $obj['subscription'] ?? NULL,
      $obj['subscription_details']['subscription'] ?? NULL,
      $obj['parent']['subscription_details']['subscription'] ?? NULL,
    ] as $nested) {
      if (is_string($nested) && $nested !== '') {
        $ids[] = $nested;
      }
      elseif (is_array($nested) && !empty($nested['id'])) {
        $ids[] = (string) $nested['id'];
      }
    }
    if (str_starts_with($objectId, 'cs_')) {
      $ids[] = $objectId;
    }
    $customer = $obj['customer'] ?? '';
    if (is_array($customer)) {
      $customer = (string) ($customer['id'] ?? '');
    }
    if (is_string($customer) && str_starts_with($customer, 'cus_')) {
      $ids[] = $customer;
    }
    $ids = array_values(array_unique(array_filter($ids, static fn ($v) => $v !== '')));
    foreach ($ids as $ref) {
      $found = $this->nodes()->getQuery()->accessCheck(FALSE)
        ->condition('type', 'gs_subscription')
        ->condition('field_gateway_ref', $ref, 'CONTAINS')
        ->range(0, 1)->execute();
      if ($found) {
        $candidate = $this->nodes()->load(reset($found));
        // Fallback matches (subscription, session or customer id) must pass the
        // same binding check, so a metadata-free event for another Stripe
        // subscription that shares this customer cannot act on the local one.
        if ($candidate && $this->metadataMatches($candidate, $obj, $meta)) {
          return $candidate;
        }
        // A customer-only match is ambiguous: one Stripe customer can hold
        // several subscriptions, and a legitimate metadata-free invoice for a
        // checkout that is not linked yet can land on a sibling subscription.
        // Leave those pending for replay. Only a failed match on the specific
        // subscription or session id counts as a rejected foreign event.
        if (!str_starts_with($ref, 'cus_')) {
          $this->stripeLookupRejected = TRUE;
        }
      }
    }
    return NULL;
  }

  /**
   * Collect Checkout / subscription metadata from current and older invoice shapes.
   *
   * @param array<string, mixed> $obj
   *
   * @return array<string, string>
   */
  private function stripeMetadata(array $obj): array {
    $bags = [];
    foreach ([
      $obj['metadata'] ?? NULL,
      $obj['subscription_details']['metadata'] ?? NULL,
      $obj['parent']['subscription_details']['metadata'] ?? NULL,
    ] as $bag) {
      if (is_array($bag)) {
        $bags[] = $bag;
      }
    }
    $out = [];
    foreach ($bags as $bag) {
      foreach ($bag as $key => $value) {
        if (!isset($out[$key]) && is_scalar($value) && (string) $value !== '') {
          $out[(string) $key] = (string) $value;
        }
      }
    }
    return $out;
  }

  /**
   * Keep an invoice that arrived before Checkout linked the Stripe subscription.
   *
   * @param array<string, mixed> $obj
   */
  private function storePendingInvoice(array $obj, int $now): void {
    $id = (string) ($obj['id'] ?? '');
    if ($id === '') {
      return;
    }
    \Drupal::keyValue('gs_billing_pending_invoices')->set($id, ['obj' => $obj, 'at' => $now]);
  }

  /**
   * Apply invoices that were stored before the subscription refs existed.
   */
  private function replayPendingInvoices(\Drupal\node\NodeInterface $sub, int $now): void {
    $store = \Drupal::keyValue('gs_billing_pending_invoices');
    foreach ($store->getAll() as $id => $row) {
      $obj = is_array($row['obj'] ?? NULL) ? $row['obj'] : [];
      $found = $this->subscriptionFromStripe($obj);
      if ($found && (int) $found->id() === (int) $sub->id()) {
        $this->stripeInvoicePaid($obj, (int) ($row['at'] ?? $now));
        $store->delete((string) $id);
      }
    }
  }

  /**
   * The Drupal account that paid a Stripe test Checkout: metadata uid, else the payer email.
   *
   * @param array<string, mixed> $obj
   */
  public function payerAccount(array $obj): ?int {
    $meta = is_array($obj['metadata'] ?? NULL) ? $obj['metadata'] : [];
    $users = $this->etm->getStorage('user');
    if (($uid = (int) ($meta['drupal_uid'] ?? 0)) > 0 && $users->load($uid)) {
      return $uid;
    }
    $email = (string) ($obj['customer_details']['email'] ?? $obj['customer_email'] ?? '');
    if ($email !== '') {
      $found = $users->getQuery()->accessCheck(FALSE)->condition('mail', $email)->condition('status', 1)->range(0, 1)->execute();
      if ($found) {
        return (int) reset($found);
      }
    }
    return NULL;
  }

  private function openInvoice(\Drupal\node\NodeInterface $sub): ?\Drupal\node\NodeInterface {
    $ids = $this->nodes()->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_invoice')
      ->condition('field_subscription', $sub->id())
      ->condition('field_invoice_status', 'open')
      ->sort('nid', 'DESC')->range(0, 1)->execute();
    return $ids ? $this->nodes()->load(reset($ids)) : NULL;
  }

  private function paymentWithRef(string $ref): bool {
    if ($ref === '') {
      return FALSE;
    }
    $ids = $this->nodes()->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_payment')
      ->condition('field_gateway_ref', $ref)
      ->range(0, 1)->execute();
    if ($ids) {
      return TRUE;
    }
    // A Checkout payment is stored under its cs_ id. Its first invoice (in_)
    // and payment intent are remembered in the ref map, so the first
    // invoice.paid after checkout.session.completed is not a second payment.
    $nid = (int) \Drupal::keyValue('gs_billing_payment_refs')->get($ref, 0);
    if ($nid > 0) {
      $node = $this->nodes()->load($nid);
      return $node !== NULL && $node->bundle() === 'gs_payment';
    }
    return FALSE;
  }

  /**
   * Remembers extra Stripe ids (invoice, payment intent) for a recorded payment.
   *
   * @param array<string, mixed> $obj
   */
  public function linkPaymentRefs(string $primary, array $obj): void {
    $this->rememberPaymentRefs($primary, $obj);
  }

  /**
   * Fills in Stripe customer and subscription ids from the Checkout session.
   *
   * Commerce subscriptions created before this fix stored only the cs_ id,
   * so the cancel form and billing portal could not reach Stripe. Safe to
   * call more than once; does nothing without a test key.
   */
  public function ensureStripeRefs(NodeInterface $sub): string {
    $ref = (string) $sub->get('field_gateway_ref')->value;
    if ($sub->get('field_gateway')->value !== 'stripe') {
      return $ref;
    }
    $parsed = StripeGateway::parseRef($ref);
    if (($parsed['subscription'] !== '' && $parsed['customer'] !== '') || $parsed['session'] === '') {
      return $ref;
    }
    $gw = $this->stripeGateway();
    if ($gw->isStub() || $gw->blockedLiveKey()) {
      return $ref;
    }
    $remote = $gw->retrieve('/checkout/sessions/' . rawurlencode($parsed['session']));
    if (!empty($remote['livemode'])) {
      return $ref;
    }
    $customer = is_array($remote['customer'] ?? NULL) ? (string) ($remote['customer']['id'] ?? '') : (string) ($remote['customer'] ?? '');
    $stripeSub = is_array($remote['subscription'] ?? NULL) ? (string) ($remote['subscription']['id'] ?? '') : (string) ($remote['subscription'] ?? '');
    $packed = StripeGateway::packRef(
      $parsed['customer'] ?: (str_starts_with($customer, 'cus_') ? $customer : ''),
      $parsed['subscription'] ?: (str_starts_with($stripeSub, 'sub_') ? $stripeSub : ''),
      $parsed['session'],
    );
    if ($packed !== $ref) {
      $sub->set('field_gateway_ref', $packed)->save();
      $this->logger->notice('Subscription @id: Stripe customer and subscription ids filled in from its Checkout session.', ['@id' => $sub->id()]);
    }
    return $packed;
  }

  /**
   * TRUE when a paid subscription still has only a cs_ ref after backfill.
   *
   * Stripe may still be billing it, so it must not be marked ended locally.
   * Trials are left out: an abandoned /subscribe trial also holds only cs_.
   */
  public function stripeRefUnresolved(NodeInterface $sub): bool {
    if ($sub->get('field_gateway')->value !== 'stripe' || !in_array($sub->get('field_sub_status')->value, ['active', 'past_due'], TRUE)) {
      return FALSE;
    }
    $parsed = StripeGateway::parseRef((string) $sub->get('field_gateway_ref')->value);
    return $parsed['subscription'] === '' && $parsed['session'] !== '' && !$this->stripeGateway()->isStub();
  }

  /**
   * Stops renewal of a subscription at the end of its paid period.
   *
   * Kept only for replacement lists saved before prorated plan switches;
   * new switches end the replaced subscription at once. Access is kept
   * until the period ends, and Stripe stops charging it. Returns 'scheduled',
   * 'already', or 'error'.
   */
  public function scheduleEndAtPeriodEnd(NodeInterface $sub): string {
    if (in_array($sub->get('field_sub_status')->value, ['canceled', 'expired'], TRUE) || $sub->get('field_cancel_at_period_end')->value) {
      return 'already';
    }
    if ($sub->get('field_gateway')->value === 'stripe') {
      $stripeId = StripeGateway::parseRef($this->ensureStripeRefs($sub))['subscription'];
      if ($stripeId === '' && $this->stripeRefUnresolved($sub)) {
        $this->logger->error('Subscription @id could not be set to end at period end: its Stripe subscription id could not be found from its Checkout session.', ['@id' => $sub->id()]);
        return 'error';
      }
      if ($stripeId !== '') {
        $result = $this->stripeGateway()->cancelAtPeriodEnd($stripeId);
        if (!empty($result['error']) || (empty($result['cancel_at_period_end']) && ($result['status'] ?? '') !== 'canceled')) {
          $this->logger->error('Subscription @id could not be set to end at period end in Stripe: @e', ['@id' => $sub->id(), '@e' => (string) ($result['error'] ?? 'not_confirmed')]);
          return 'error';
        }
      }
    }
    $sub->set('field_cancel_at_period_end', TRUE)->save();
    return 'scheduled';
  }

  /**
   * Deletes billing records older than the tax-retention period.
   */
  public function purge(int $now): array {
    $cut = self::iso($now - self::KEEP_YEARS * 366 * 86400);
    $out = ['payments deleted' => 0, 'invoices deleted' => 0, 'subscriptions deleted' => 0];
    foreach ([['gs_payment', 'field_occurred_on', 'payments deleted'], ['gs_invoice', 'field_period_end', 'invoices deleted'], ['gs_subscription', 'field_ended_on', 'subscriptions deleted']] as [$b, $f, $k]) {
      $ids = $this->nodes()->getQuery()->accessCheck(FALSE)->condition('type', $b)->condition($f, $cut, '<')->range(0, 500)->execute();
      if ($ids) {
        $this->nodes()->delete($this->nodes()->loadMultiple($ids));
        $out[$k] = count($ids);
      }
    }
    return $out;
  }


  /**
   * Emails the customer about a status change through Resend (no-op without a key).
   */
  public function notifyStatus(NodeInterface $sub): array {
    $email = (string) ($sub->get('field_contact')->entity?->get('field_email')->value ?? '');
    $status = (string) $sub->get('field_sub_status')->value;
    $plan = (string) ($sub->get('field_plan')->entity?->label() ?? 'your plan');
    if ($email === '') {
      return ['status' => 'failed', 'id' => '', 'error' => 'no_email'];
    }
    $end = $sub->get('field_period_end')->isEmpty() ? '' : gmdate('j M Y', self::ts($sub->get('field_period_end')->value));
    $subject = match ($status) {
      'trial' => 'Your Global Status trial has started (test)',
      'active' => 'Your Global Status subscription is active (test)',
      'past_due' => 'Payment due for your Global Status subscription (test)',
      'canceled' => 'Your Global Status subscription is canceled (test)',
      'expired' => 'Your Global Status subscription has ended (test)',
      default => 'Your Global Status subscription (test)',
    };
    $lines = [
      'This is a test-mode message from Global Status. No live charge is taken unless a Stripe test key is configured.',
      'Plan: ' . $plan,
      'Status: ' . $status,
    ];
    if ($end !== '') {
      $lines[] = 'Access through: ' . $end;
    }
    if (in_array($status, ['trial', 'active', 'past_due'], TRUE)) {
      $token = self::cancelToken((int) $sub->id(), $email);
      $lines[] = 'Cancel or manage: ' . Url::fromRoute('gs_billing.cancel', ['nid' => $sub->id(), 'token' => $token], ['absolute' => TRUE])->toString();
      if ((string) $sub->get('field_gateway')->value === 'stripe') {
        $lines[] = 'Billing portal: ' . Url::fromRoute('gs_billing.stripe_portal', ['nid' => $sub->id(), 'token' => $token], ['absolute' => TRUE])->toString();
      }
    }
    $result = \Drupal::service('gs_core.mail')->send($email, $subject, implode("\n", $lines));
    $this->logger->notice('Subscription @id is now @s (mail: @r).', ['@id' => $sub->id(), '@s' => $status, '@r' => $result['status']]);
    return $result;
  }

}
