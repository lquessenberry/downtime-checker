<?php

declare(strict_types=1);

namespace Drupal\gs_commerce;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\gs_auth\Addons;
use Drupal\gs_auth\Packages;
use Drupal\gs_billing\Billing;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\gs_crm\Crm;
use Drupal\node\NodeInterface;
use Drupal\user\UserInterface;
use Psr\Log\LoggerInterface;

/**
 * Grants entitlements on successful payment and revokes them on cancel, expiry, or refund.
 *
 * Writes through to existing gs_billing subscriptions so gs_auth gating stays unchanged.
 */
final class EntitlementBridge {

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly Billing $billing,
    private readonly Crm $crm,
    private readonly TimeInterface $time,
    private readonly ConfigFactoryInterface $config,
    private readonly LoggerInterface $logger,
  ) {}

  /**
   * @return string[]
   */
  public function bonusPackages(AccountInterface $account): array {
    if ($account->isAnonymous()) {
      return [];
    }
    $row = \Drupal::keyValue('gs_commerce_bonus')->get((string) $account->id(), []);
    return array_values(array_filter((array) ($row['packages'] ?? []), 'is_string'));
  }

  public function grantBonus(int $uid, array $packages, string $reason): void {
    $catalog = Packages::all();
    $keep = [];
    foreach ($packages as $key) {
      if (isset($catalog[$key])) {
        $keep[] = $key;
      }
    }
    \Drupal::keyValue('gs_commerce_bonus')->set((string) $uid, [
      'packages' => array_values(array_unique($keep)),
      'reason' => $reason,
      'at' => Billing::iso($this->time->getRequestTime()),
    ]);
  }

  public function revokeBonus(int $uid): void {
    \Drupal::keyValue('gs_commerce_bonus')->delete((string) $uid);
  }

  /**
   * @param array<string, mixed> $order
   *   sku, email, uid, amount_cents, kind, gateway_ref, interval, buyer_uid.
   *   buyer_uid is the account signed in at checkout, or 0 if there was none.
   */
  public function grantPaid(array $order): string {
    $kind = (string) ($order['kind'] ?? 'subscription');
    $email = Crm::normalizeEmail((string) ($order['email'] ?? ''));
    $uid = (int) ($order['uid'] ?? 0);
    $ref = (string) ($order['gateway_ref'] ?? '');
    if ($ref !== '' && $this->alreadyGranted($ref)) {
      return 'duplicate';
    }
    if ($kind === 'donation') {
      return $this->grantDonation($order, $email, $uid, $ref);
    }
    $sku = (string) ($order['source_sku'] ?? $order['sku'] ?? '');
    $sku = preg_replace('/-once$/', '', $sku) ?: $sku;
    $plan = $this->billing->plan($sku);
    if (!$plan) {
      $this->logger->warning('Commerce payment for unknown plan @sku.', ['@sku' => $sku]);
      return 'unknown_plan';
    }
    $now = $this->time->getRequestTime();
    $contact = $this->crm->upsertContact($email !== '' ? $email : ('uid-' . $uid . '@commerce.invalid'), [
      'lifecycle' => 'customer',
    ]);
    $interval = (string) ($plan->get('field_billing_interval')->value ?: 'month');
    $one_time = $kind === 'one_time';
    // Keep the Stripe customer and subscription ids next to the session id so
    // the cancel form, billing portal and gs_billing webhooks can find it.
    $subRef = $ref;
    if (str_starts_with($ref, 'cs_')) {
      $subRef = StripeGateway::packRef(
        (string) ($order['stripe_customer'] ?? ''),
        (string) ($order['stripe_subscription'] ?? ''),
        $ref,
      );
    }
    $sub = $this->etm->getStorage('node')->create([
      'type' => 'gs_subscription',
      'uid' => 0,
      'status' => 1,
      'title' => mb_substr(($email ?: 'commerce') . ' · ' . $plan->label(), 0, 255),
      'field_contact' => $contact,
      'field_plan' => $plan,
      'field_account' => $uid ?: NULL,
      'field_gateway' => 'stripe',
      'field_gateway_ref' => $subRef,
      'field_starts_on' => Billing::iso($now),
      'field_sub_status' => 'active',
      'field_period_end' => Billing::iso(Billing::addInterval($now, $interval)),
      'field_cancel_at_period_end' => $one_time,
    ]);
    $sub->save();
    // Before the invoice or payment is saved: both can trigger replacement.
    $buyer = (int) ($order['buyer_uid'] ?? $uid);
    if (!$one_time && $uid && $buyer === $uid) {
      $this->billing->rememberVerifiedBuyer($sub, $uid);
    }
    $invoice = $this->billing->invoice($sub, $now, Billing::addInterval($now, $interval));
    $this->etm->getStorage('node')->create([
      'type' => 'gs_payment',
      'uid' => 0,
      'status' => 1,
      'title' => mb_substr('Commerce test payment · ' . $invoice->label(), 0, 255),
      'field_invoice' => $invoice,
      'field_amount_cents' => (int) ($order['amount_cents'] ?? $invoice->get('field_amount_cents')->value),
      'field_gateway' => 'stripe',
      'field_payment_status' => 'completed',
      'field_gateway_ref' => $ref !== '' ? $ref : ('commerce-' . $sub->id()),
      'field_occurred_on' => Billing::iso($now),
    ])->save();
    if ($ref !== '') {
      $this->remember($ref, ['kind' => $kind, 'subscription' => (int) $sub->id(), 'uid' => $uid]);
      // The first Stripe invoice and payment intent belong to this payment.
      $this->billing->linkPaymentRefs($ref, array_filter([
        'invoice' => (string) ($order['stripe_invoice'] ?? ''),
        'payment_intent' => (string) ($order['stripe_payment_intent'] ?? ''),
      ]));
    }
    if (!$one_time && $uid) {
      $this->supersede($uid, $sub);
    }
    $this->billing->syncTier($sub);
    return 'granted';
  }

  /**
   * Ends earlier package subscriptions that the new one replaces.
   *
   * Rules (layer packages and Member only; other plans are left alone):
   * - Member bought while packages are live: each package stops renewing.
   * - A package bought while Member is live: Member stops renewing
   *   (downgrade). Member access lasts until its paid period ends.
   * - The same package bought again: the older one stops renewing.
   * Two different packages (for example Home and Roads) both stay.
   * Replaced subscriptions keep access until their paid period ends, and
   * Stripe stops charging them, so the customer is never billed twice for
   * the same layers in a later period.
   *
   * @return array<int, string>
   *   Replaced subscription id => scheduled | already | error | gone | pending.
   *   Does nothing unless $uid was the signed-in buyer, and runs once per new
   *   subscription. Failures are kept for retrySupersede().
   */
  public function supersede(int $uid, NodeInterface $new): array {
    $newPlan = (string) ($new->get('field_plan')->entity?->get('field_machine_name')->value ?? '');
    $newKind = self::packagePlanKind($newPlan);
    if ($newKind === '' || !$this->billing->hasVerifiedBuyer($new, $uid)) {
      return [];
    }
    $key = (string) $new->id();
    $done = \Drupal::keyValue('gs_billing_supersede_done');
    if ($done->get($key)) {
      return [];
    }
    $store = \Drupal::keyValue('gs_commerce_supersede_errors');
    // Fix the targets and save them before calling Stripe. A crash or a
    // failed call leaves this exact list for retries.
    $row = $store->get($key);
    if (!is_array($row)) {
      $out = [];
      $ids = $this->etm->getStorage('node')->getQuery()->accessCheck(FALSE)
        ->condition('type', 'gs_subscription')
        ->condition('field_account', $uid)
        ->condition('field_sub_status', Billing::LIVE, 'IN')
        ->condition('nid', (int) $new->id(), '<>')
        ->execute();
      foreach ($this->etm->getStorage('node')->loadMultiple($ids) as $old) {
        if ($old->get('field_cancel_at_period_end')->value) {
          continue;
        }
        $oldPlan = (string) ($old->get('field_plan')->entity?->get('field_machine_name')->value ?? '');
        $oldKind = self::packagePlanKind($oldPlan);
        if ($oldKind !== '' && ($oldPlan === $newPlan || $newKind === 'all' || $oldKind === 'all')) {
          $out[(int) $old->id()] = 'pending';
        }
      }
      if (!$out) {
        $done->set($key, $this->time->getRequestTime());
        return [];
      }
      $row = ['uid' => $uid, 'replaced' => $out, 'at' => Billing::iso($this->time->getRequestTime()), 'attempts' => 0, 'last' => 0];
      $store->set($key, $row);
    }
    $done->set($key, $this->time->getRequestTime());
    // If another process holds the account, the saved list waits for a retry.
    return $this->runReplacement($key, $uid) ?? (array) $row['replaced'];
  }

  /**
   * Replacements still waiting for Stripe, keyed by the replacing subscription.
   *
   * @return array<int|string, array<string, mixed>>
   */
  public function pendingReplacements(): array {
    return array_filter(\Drupal::keyValue('gs_commerce_supersede_errors')->getAll(), 'is_array');
  }

  /**
   * Retries replacements that Stripe did not confirm.
   *
   * Only the subscriptions chosen at purchase time are retried, and those
   * already ending or ended are skipped. A webhook retries at most three
   * entries with a backoff; cron retries all of them.
   *
   * @return int
   *   Number of entries resolved.
   */
  public function retrySupersede(bool $fromWebhook = FALSE): int {
    $store = \Drupal::keyValue('gs_commerce_supersede_errors');
    $now = $this->time->getRequestTime();
    $resolved = $tried = 0;
    foreach ($this->pendingReplacements() as $key => $row) {
      $attempts = (int) ($row['attempts'] ?? 1);
      if ($fromWebhook && ($tried >= 3 || $now < (int) ($row['last'] ?? 0) + min(3600, 30 << min(7, max(0, $attempts - 1))))) {
        continue;
      }
      $tried++;
      $result = $this->runReplacement((string) $key, (int) ($row['uid'] ?? 0));
      if ($result !== NULL && !$store->has((string) $key)) {
        $resolved++;
      }
    }
    return $resolved;
  }

  /**
   * @return array<int, string>|null
   *   NULL when another process is working on this account.
   */
  private function runReplacement(string $key, int $uid): ?array {
    $lock = \Drupal::lock();
    $name = 'gs_commerce_supersede:' . $uid;
    if (!$lock->acquire($name, 120.0)) {
      return NULL;
    }
    try {
      $store = \Drupal::keyValue('gs_commerce_supersede_errors');
      $row = $store->get($key);
      if (!is_array($row)) {
        return [];
      }
      $nodes = $this->etm->getStorage('node');
      $live = static fn ($n): bool => $n && in_array($n->get('field_sub_status')->value, Billing::LIVE, TRUE) && (int) ($n->get('field_account')->target_id ?? 0) === $uid;
      $new = $nodes->load((int) $key);
      // A failed replacement whose new subscription was since refunded or
      // canceled no longer replaces anything.
      if (($row['attempts'] ?? 1) > 0 && !$live($new)) {
        $store->delete($key);
        $this->logger->notice('Dropped pending replacement by subscription @new: it is no longer live on that account.', ['@new' => $key]);
        return [];
      }
      $out = (array) ($row['replaced'] ?? []);
      foreach ($out as $id => $state) {
        if (!in_array($state, ['pending', 'error'], TRUE)) {
          continue;
        }
        $old = $nodes->load((int) $id);
        if (!$live($old)) {
          $out[$id] = 'gone';
          continue;
        }
        $ctx = ['@old' => $id, '@op' => (string) ($old->get('field_plan')->entity?->get('field_machine_name')->value ?? ''), '@new' => $key, '@uid' => $uid];
        try {
          $out[$id] = $this->billing->scheduleEndAtPeriodEnd($old);
        }
        catch (\Throwable $e) {
          $out[$id] = 'error';
        }
        if ($out[$id] === 'error') {
          $this->logger->error('Subscription @old (@op) is still renewing in Stripe although @new replaced it for user @uid. It will be retried.', $ctx);
        }
        elseif ($out[$id] === 'scheduled') {
          $this->logger->notice('Subscription @old (@op) set to end at period end: replaced by @new for user @uid.', $ctx);
        }
      }
      if (in_array('error', $out, TRUE)) {
        $row['replaced'] = $out;
        $row['attempts'] = (int) ($row['attempts'] ?? 1) + 1;
        $row['last'] = $this->time->getRequestTime();
        $store->set($key, $row);
      }
      else {
        $store->delete($key);
      }
      return $out;
    }
    finally {
      $lock->release($name);
    }
  }

  /**
   * 'all' for Member, 'package' for one layer package, '' for any other plan.
   */
  public static function packagePlanKind(string $machine): string {
    if ($machine === Packages::ALL_PLAN) {
      return 'all';
    }
    foreach (Packages::all() as $p) {
      if (($p['plan'] ?? '') !== '' && $p['plan'] === $machine) {
        return 'package';
      }
    }
    return '';
  }

  public function revokeSubscription(NodeInterface $sub, string $status = 'canceled'): void {
    if (!in_array($sub->get('field_sub_status')->value, ['canceled', 'expired'], TRUE)) {
      $sub->set('field_sub_status', $status === 'expired' ? 'expired' : 'canceled')
        ->set('field_ended_on', Billing::iso($this->time->getRequestTime()))
        ->save();
    }
    $uid = (int) ($sub->get('field_account')->target_id ?? 0);
    if ($uid && !$this->accountHasLiveSubscription($uid)) {
      $this->revokeBonus($uid);
    }
  }

  /**
   * Revokes a Commerce grant after a full refund.
   *
   * A partial refund ($full = FALSE) keeps the subscription, access, and
   * payment as they are, and does not mark the grant refunded, so a later
   * partial refund that completes the full amount can still revoke it.
   */
  public function refundByRef(string $ref, bool $full = TRUE): string {
    $row = $this->lookup($ref);
    if (!$row) {
      return 'unknown';
    }
    if (!empty($row['refunded'])) {
      return 'already_refunded';
    }
    if (!$full) {
      if (empty($row['partially_refunded'])) {
        $row['partially_refunded'] = TRUE;
        $this->remember($ref, $row);
      }
      return 'partially_refunded';
    }
    if (!empty($row['subscription'])) {
      $sub = $this->etm->getStorage('node')->load((int) $row['subscription']);
      if ($sub && $sub->bundle() === 'gs_subscription') {
        $this->revokeSubscription($sub, 'canceled');
      }
    }
    if (($row['kind'] ?? '') === 'donation' && !empty($row['uid'])) {
      $this->revokeBonus((int) $row['uid']);
    }
    $ids = $this->etm->getStorage('node')->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_payment')->condition('field_gateway_ref', $ref)->range(0, 1)->execute();
    if ($ids) {
      $payment = $this->etm->getStorage('node')->load(reset($ids));
      $payment?->set('field_payment_status', 'refunded')->save();
    }
    $row['refunded'] = TRUE;
    $this->remember($ref, $row);
    return 'refunded';
  }

  public function expireDue(?int $now = NULL): int {
    $now ??= $this->time->getRequestTime();
    $n = 0;
    $ids = $this->etm->getStorage('node')->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_subscription')
      ->condition('field_sub_status', Billing::LIVE, 'IN')
      ->condition('field_cancel_at_period_end', 1)
      ->condition('field_period_end', Billing::iso($now), '<=')
      ->execute();
    foreach ($this->etm->getStorage('node')->loadMultiple($ids) as $sub) {
      $this->revokeSubscription($sub, 'expired');
      $n++;
    }
    return $n;
  }

  /**
   * Private add-ons stay hidden until the account is a paying subscriber.
   *
   * @return string[]
   */
  public function privateAddons(AccountInterface $account): array {
    if (!$this->config->get('gs_commerce.settings')->get('subscriber_bonus_addons')) {
      return [];
    }
    return Addons::entitled($account);
  }

  /**
   * @param array<string, mixed> $order
   */
  private function grantDonation(array $order, string $email, int $uid, string $ref): string {
    $amount = (int) ($order['amount_cents'] ?? 0);
    $store = \Drupal::keyValue('gs_billing_donations');
    if ($ref !== '' && $store->get($ref)) {
      return 'duplicate';
    }
    $row = [
      'session' => $ref,
      'email' => $email,
      'amount_cents' => $amount,
      'occurred' => Billing::iso($this->time->getRequestTime()),
      'livemode' => FALSE,
      'commerce' => TRUE,
    ];
    if ($ref !== '') {
      $store->set($ref, $row);
      $this->remember($ref, ['kind' => 'donation', 'uid' => $uid]);
    }
    $bonus = (array) ($this->config->get('gs_commerce.settings')->get('donor_bonus_packages') ?? []);
    if ($uid && $bonus) {
      $this->grantBonus($uid, $bonus, 'donation');
    }
    if ($email !== '') {
      try {
        $contact = $this->crm->upsertContact($email, ['source' => 'donation']);
        $this->crm->touch('purchase', $contact, ['utm_source' => 'donate', 'utm_medium' => 'commerce', 'utm_campaign' => 'donation'], [
          'path' => '/store/donate',
          'value_cents' => $amount,
        ]);
      }
      catch (\Throwable $e) {
        $this->logger->warning('Donation CRM touch failed: @m', ['@m' => $e->getMessage()]);
      }
    }
    return 'donation';
  }

  private function alreadyGranted(string $ref): bool {
    return (bool) $this->lookup($ref);
  }

  /**
   * @return array<string, mixed>|null
   */
  private function lookup(string $ref): ?array {
    $row = \Drupal::keyValue('gs_commerce_grants')->get($ref);
    return is_array($row) ? $row : NULL;
  }

  /**
   * @param array<string, mixed> $row
   */
  private function remember(string $ref, array $row): void {
    \Drupal::keyValue('gs_commerce_grants')->set($ref, $row);
  }

  private function accountHasLiveSubscription(int $uid): bool {
    $ids = $this->etm->getStorage('node')->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_subscription')
      ->condition('field_account', $uid)
      ->condition('field_sub_status', Billing::LIVE, 'IN')
      ->range(0, 1)->execute();
    return (bool) $ids;
  }

}
