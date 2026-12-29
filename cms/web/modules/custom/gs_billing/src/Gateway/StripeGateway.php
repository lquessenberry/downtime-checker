<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Gateway;

use GuzzleHttp\ClientInterface;
use GuzzleHttp\Exception\GuzzleException;

/**
 * Stripe Checkout and Billing in test/sandbox mode only.
 *
 * Live keys (sk_live_) are refused. With no STRIPE_SECRET_KEY the gateway is
 * disabled: charge() leaves invoices pending and checkout returns an error
 * rather than calling Stripe. The CMS never sees card data (hosted Checkout).
 */
final class StripeGateway implements GatewayInterface {

  public const API = 'https://api.stripe.com/v1';

  /**
   * @param callable|null $transport
   *   Test stub: fn(string $method, string $path, array $fields): array.
   *   When NULL, Drupal's HTTP client or $http is used.
   */
  public function __construct(
    private readonly string $secret,
    private readonly string $webhookSecret,
    private readonly ?ClientInterface $http = NULL,
    private mixed $transport = NULL,
    private readonly bool $stub = FALSE,
  ) {}

  public static function fromEnvironment(?ClientInterface $http = NULL): self {
    $secret = (string) (getenv('STRIPE_SECRET_KEY') ?: '');
    // Local HTTP tests can mock Checkout without calling Stripe. Never on staging.
    if (self::stubEnvironmentAllowed() && in_array(strtolower(trim((string) (getenv('GS_STRIPE_MOCK') ?: ''))), ['1', 'true', 'yes', 'on'], TRUE)) {
      $mock = static function (string $method, string $path, array $fields): array {
        if (in_array(strtolower(trim((string) (getenv('GS_STRIPE_MOCK_CANCEL_FAIL') ?: ''))), ['1', 'true', 'yes', 'on'], TRUE) && str_starts_with($path, '/subscriptions/')) {
          return ['_error' => 'stripe_down'];
        }
        if ($method === 'DELETE' && str_starts_with($path, '/subscriptions/')) {
          return ['id' => basename($path), 'status' => 'canceled'];
        }
        if ($method === 'POST' && str_starts_with($path, '/subscriptions/')) {
          return ['id' => basename($path), 'status' => 'active', 'cancel_at_period_end' => TRUE];
        }
        return ['id' => 'cs_test_mock', 'url' => 'https://checkout.stripe.com/c/pay/cs_test_mock'];
      };
      return new self('sk_test_mock_local_only_key', self::stubWebhookSecret(), $http, $mock, FALSE);
    }
    $stub = self::stubWanted($secret, (string) (getenv('GS_STRIPE_STUB') ?: ''));
    return new self(
      $secret,
      $stub ? self::stubWebhookSecret() : (string) (getenv('STRIPE_WEBHOOK_SECRET') ?: ''),
      $http,
      NULL,
      $stub,
    );
  }

  /**
   * Simulated checkout may grant access only in an explicit local or test
   * environment. Staging, production, and any public deploy fail closed.
   */
  public static function stubEnvironmentAllowed(?string $env = NULL): bool {
    $env = strtolower(trim($env ?? (string) (getenv('DRUPAL_ENV') ?: '')));
    return in_array($env, ['local', 'test', 'dev'], TRUE);
  }

  /**
   * The Stripe stub (local test checkout, no Stripe account) runs only when
   * DRUPAL_ENV is local, test, or dev. With a real test key it also needs
   * GS_STRIPE_STUB=force. GS_STRIPE_STUB=0 turns it off. Never with sk_live_.
   * On staging or any other deployed environment the stub stays off, even
   * when no Stripe key is set.
   */
  public static function stubWanted(string $secret, string $flag, ?string $env = NULL): bool {
    $flag = strtolower(trim($flag));
    if (!self::stubEnvironmentAllowed($env) || str_starts_with($secret, 'sk_live_') || in_array($flag, ['0', 'false', 'no', 'off'], TRUE)) {
      return FALSE;
    }
    $hasKey = str_starts_with($secret, 'sk_test_') && strlen($secret) >= 20;
    return $hasKey ? $flag === 'force' : TRUE;
  }

  /**
   * Per-site signing secret for stub webhook events (never a real Stripe secret).
   */
  public static function stubWebhookSecret(): string {
    $salt = class_exists('\\Drupal\\Core\\Site\\Settings') ? (string) \Drupal\Core\Site\Settings::getHashSalt() : 'gs';
    return 'whsec_stub_' . substr(hash('sha256', $salt . '|gs-stripe-stub'), 0, 32);
  }

  public function isStub(): bool {
    return $this->stub;
  }

  public function isConfigured(): bool {
    return str_starts_with($this->secret, 'sk_test_') && strlen($this->secret) >= 20;
  }

  public function blockedLiveKey(): bool {
    return str_starts_with($this->secret, 'sk_live_');
  }

  /**
   * Live mode only when the configured secret is a live key.
   * Test keys, stub mode, and a missing key are test mode.
   */
  public function expectsLiveMode(): bool {
    return $this->blockedLiveKey();
  }

  /**
   * A webhook event must carry the same livemode as the configured key.
   *
   * @param array<string, mixed> $event
   */
  public function eventModeMatches(array $event): bool {
    if (!array_key_exists('livemode', $event)) {
      return FALSE;
    }
    return ((bool) $event['livemode']) === $this->expectsLiveMode();
  }

  /**
   * Cancels a Stripe subscription immediately. Safe to call twice.
   *
   * @return array{status?: string, id?: string, error?: string}
   */
  public function cancelSubscription(string $subscriptionId): array {
    if (!str_starts_with($subscriptionId, 'sub_')) {
      return ['error' => 'missing_subscription'];
    }
    if ($this->stub) {
      return ['status' => 'canceled', 'id' => $subscriptionId];
    }
    if (!$this->transport && !$this->isConfigured()) {
      return ['error' => $this->blockedLiveKey() ? 'live_key_blocked' : 'not_configured'];
    }
    try {
      $res = $this->request('DELETE', '/subscriptions/' . rawurlencode($subscriptionId), []);
    }
    catch (\RuntimeException $e) {
      $msg = strtolower($e->getMessage());
      if (str_contains($msg, 'canceled') || str_contains($msg, 'no such subscription')) {
        return ['status' => 'canceled', 'id' => $subscriptionId];
      }
      return ['error' => $e->getMessage()];
    }
    $status = (string) ($res['status'] ?? '');
    if ($status === '' || $status === 'canceled') {
      return ['status' => 'canceled', 'id' => $subscriptionId];
    }
    return ['status' => $status, 'id' => $subscriptionId];
  }

  /**
   * Stops renewal at the end of the current period. Safe to call twice.
   *
   * @return array{status?: string, cancel_at_period_end?: bool, id?: string, error?: string}
   */
  public function cancelAtPeriodEnd(string $subscriptionId): array {
    if (!str_starts_with($subscriptionId, 'sub_')) {
      return ['error' => 'missing_subscription'];
    }
    if ($this->stub) {
      return ['status' => 'active', 'cancel_at_period_end' => TRUE, 'id' => $subscriptionId];
    }
    if (!$this->transport && !$this->isConfigured()) {
      return ['error' => $this->blockedLiveKey() ? 'live_key_blocked' : 'not_configured'];
    }
    try {
      $res = $this->request('POST', '/subscriptions/' . rawurlencode($subscriptionId), [
        'cancel_at_period_end' => 'true',
      ]);
    }
    catch (\RuntimeException $e) {
      $msg = strtolower($e->getMessage());
      if (str_contains($msg, 'canceled') || str_contains($msg, 'no such subscription')) {
        return ['status' => 'canceled', 'cancel_at_period_end' => TRUE, 'id' => $subscriptionId];
      }
      return ['error' => $e->getMessage()];
    }
    $status = (string) ($res['status'] ?? '');
    if ($status === 'canceled' || !empty($res['cancel_at_period_end'])) {
      return ['status' => $status !== '' ? $status : 'active', 'cancel_at_period_end' => TRUE, 'id' => $subscriptionId];
    }
    return ['error' => 'not_confirmed'];
  }

  /**
   * One Stripe call for plan-switch proration. Test keys only.
   *
   * @return array{ok: bool, body?: array<string, mixed>, error?: string, missing?: bool}
   */
  public function call(string $method, string $path, array $fields = [], string $idempotencyKey = ''): array {
    if ($this->blockedLiveKey()) {
      return ['ok' => FALSE, 'error' => 'live_key_blocked'];
    }
    if ($this->stub || (!$this->transport && !$this->isConfigured())) {
      return ['ok' => FALSE, 'error' => 'not_configured'];
    }
    try {
      $res = $this->request($method, $path, $fields, $idempotencyKey);
    }
    catch (\RuntimeException $e) {
      return ['ok' => FALSE, 'error' => $e->getMessage(), 'missing' => str_starts_with(strtolower($e->getMessage()), 'no such ')];
    }
    if (!empty($res['livemode'])) {
      return ['ok' => FALSE, 'error' => 'live_object_blocked'];
    }
    if (!$res) {
      return ['ok' => FALSE, 'error' => 'empty_response'];
    }
    return ['ok' => TRUE, 'body' => $res];
  }

  /**
   * Single-use, fixed-amount coupon that only touches the first invoice.
   *
   * @return array{id?: string, error?: string}
   */
  public function createSwitchCoupon(int $cents, string $key, int $redeemBy): array {
    if ($cents <= 0) {
      return ['error' => 'no_credit'];
    }
    $r = $this->call('POST', '/coupons', [
      'amount_off' => $cents,
      'currency' => 'usd',
      'duration' => 'once',
      'max_redemptions' => 1,
      'redeem_by' => $redeemBy,
      'name' => 'Prorated plan credit',
      'metadata' => ['gs_test' => '1', 'gs_switch' => $key],
    ], 'gs-switch-coupon-' . $key);
    if (!$r['ok']) {
      return ['error' => (string) $r['error']];
    }
    $id = (string) ($r['body']['id'] ?? '');
    return $id !== '' ? ['id' => $id] : ['error' => 'no_coupon'];
  }

  /**
   * Expires an unpaid Checkout Session.
   *
   * @return string
   *   expired, complete or error.
   */
  public function expireCheckoutSession(string $sessionId): string {
    if (!str_starts_with($sessionId, 'cs_')) {
      return 'error';
    }
    if ($this->stub) {
      $stub = \Drupal\gs_billing\StripeStub::create();
      $s = $stub->session($sessionId);
      if (($s['status'] ?? '') === 'complete') {
        return 'complete';
      }
      $stub->cancelSession($sessionId);
      return 'expired';
    }
    $path = '/checkout/sessions/' . rawurlencode($sessionId);
    $r = $this->call('POST', $path . '/expire');
    if (!$r['ok']) {
      $r = $this->call('GET', $path);
      if (!empty($r['missing'])) {
        return 'expired';
      }
    }
    $status = (string) ($r['body']['status'] ?? '');
    return in_array($status, ['expired', 'complete'], TRUE) ? $status : 'error';
  }

  /**
   * Adjusts a customer's Stripe balance once per $key.
   *
   * Positive $credit adds credit for future invoices; negative collects it
   * back on the next one. The key is also kept in metadata because Stripe
   * forgets idempotency keys after a day.
   *
   * @return array{id?: string, error?: string}
   */
  public function adjustCredit(string $customer, int $credit, string $key): array {
    if (!str_starts_with($customer, 'cus_') || $credit === 0 || $key === '') {
      return ['error' => 'bad_adjustment'];
    }
    $path = '/customers/' . rawurlencode($customer) . '/balance_transactions';
    $after = '';
    for ($page = 0; $page < 20; $page++) {
      $list = $this->call('GET', $path . '?limit=100' . ($after !== '' ? '&starting_after=' . rawurlencode($after) : ''));
      if (!$list['ok'] || !is_array($list['body']['data'] ?? NULL)) {
        return ['error' => (string) ($list['error'] ?? 'bad_list')];
      }
      $after = '';
      foreach ($list['body']['data'] as $tx) {
        $after = (string) ($tx['id'] ?? '');
        if (($tx['metadata']['gs_switch'] ?? '') === $key) {
          return ['id' => $after];
        }
      }
      if (empty($list['body']['has_more']) || $after === '') {
        break;
      }
    }
    // In Stripe a negative balance is credit owed to the customer.
    $r = $this->call('POST', $path, [
      'amount' => -$credit,
      'currency' => 'usd',
      'description' => 'Prorated plan credit',
      'metadata' => ['gs_test' => '1', 'gs_switch' => $key],
    ], 'gs-switch-' . $key);
    if (!$r['ok']) {
      return ['error' => (string) $r['error']];
    }
    $id = (string) ($r['body']['id'] ?? '');
    return $id !== '' ? ['id' => $id] : ['error' => 'no_transaction'];
  }

  public function hasWebhookSecret(): bool {
    return str_starts_with($this->webhookSecret, 'whsec_') && strlen($this->webhookSecret) >= 16;
  }

  public function modeLabel(): string {
    if ($this->blockedLiveKey()) {
      return 'blocked';
    }
    if ($this->stub) {
      return 'stub';
    }
    return $this->isConfigured() ? 'test' : 'disabled';
  }

  /**
   * Hosted Checkout collects the card. This method never charges a card;
   * invoices stay pending until a webhook or Checkout completion arrives.
   */
  public function charge(int $amount_cents, string $email, string $reference): array {
    return ['status' => 'pending', 'ref' => 'stripe-pending-' . $reference];
  }

  /**
   * @param array{
   *   amount_cents: int,
   *   interval: string,
   *   email: string,
   *   name?: string,
   *   plan_name: string,
   *   success_url: string,
   *   cancel_url: string,
   *   reference: string,
   *   trial_days?: int,
   *   switch_coupon?: string,
   *   switch_credit?: int,
   *   expires_at?: int,
   *   metadata?: array<string, string>
   * } $params
   *
   * @return array{url?: string, id?: string, error?: string}
   */
  public function createCheckoutSession(array $params): array {
    if ($this->blockedLiveKey()) {
      return ['error' => 'live_key_blocked'];
    }
    if ($this->stub) {
      return \Drupal\gs_billing\StripeStub::create()->openSession($params);
    }
    if (!$this->isConfigured()) {
      return ['error' => 'not_configured'];
    }
    $interval = ($params['interval'] ?? 'month') === 'year' ? 'year' : 'month';
    $fields = [
      'mode' => 'subscription',
      'success_url' => $params['success_url'],
      'cancel_url' => $params['cancel_url'],
      'client_reference_id' => $params['reference'],
      'customer_email' => $params['email'],
      'line_items' => [[
        'quantity' => 1,
        'price_data' => [
          'currency' => 'usd',
          'unit_amount' => max(0, (int) $params['amount_cents']),
          'recurring' => ['interval' => $interval],
          'product_data' => [
            'name' => $params['plan_name'],
            'metadata' => ['gs_test' => '1'],
          ],
        ],
      ]],
      'metadata' => array_merge(['gs_test' => '1'], $params['metadata'] ?? []),
    ];
    $trial = (int) ($params['trial_days'] ?? 0);
    $fields['subscription_data'] = [
      'metadata' => array_merge(['gs_test' => '1'], $params['metadata'] ?? []),
    ];
    if ($trial > 0) {
      $fields['subscription_data']['trial_period_days'] = $trial;
    }
    elseif (!empty($params['switch_coupon'])) {
      // Plan-switch credit comes off the first invoice only. A card is still
      // collected when nothing is due, so the renewal can be charged.
      $fields['discounts'] = [['coupon' => (string) $params['switch_coupon']]];
      $fields['payment_method_collection'] = 'always';
      if (!empty($params['expires_at'])) {
        $fields['expires_at'] = (int) $params['expires_at'];
      }
    }
    try {
      $res = $this->request('POST', '/checkout/sessions', $fields);
    }
    catch (\RuntimeException $e) {
      return ['error' => $e->getMessage()];
    }
    $url = (string) ($res['url'] ?? '');
    $id = (string) ($res['id'] ?? '');
    if ($url === '' || $id === '') {
      return ['error' => 'no_session'];
    }
    return ['url' => $url, 'id' => $id];
  }

  /**
   * One-time Checkout in test mode. Live keys stay refused.
   *
   * @param array{
   *   amount_cents: int,
   *   email: string,
   *   name?: string,
   *   success_url: string,
   *   cancel_url: string,
   *   reference: string,
   *   metadata?: array<string, string>
   * } $params
   *
   * @return array{url?: string, id?: string, error?: string}
   */
  public function createDonationSession(array $params): array {
    if ($this->blockedLiveKey()) {
      return ['error' => 'live_key_blocked'];
    }
    $params['mode'] = 'payment';
    $params['plan_name'] = 'Donation';
    $params['interval'] = 'month';
    if ($this->stub) {
      return \Drupal\gs_billing\StripeStub::create()->openSession($params);
    }
    if (!$this->isConfigured()) {
      return ['error' => 'not_configured'];
    }
    $fields = [
      'mode' => 'payment',
      'success_url' => $params['success_url'],
      'cancel_url' => $params['cancel_url'],
      'client_reference_id' => $params['reference'],
      'customer_email' => $params['email'],
      'line_items' => [[
        'quantity' => 1,
        'price_data' => [
          'currency' => 'usd',
          'unit_amount' => max(0, (int) $params['amount_cents']),
          'product_data' => [
            'name' => 'Donation',
            'metadata' => ['gs_test' => '1', 'gs_kind' => 'donation'],
          ],
        ],
      ]],
      'metadata' => array_merge(['gs_test' => '1', 'gs_kind' => 'donation'], $params['metadata'] ?? []),
    ];
    try {
      $res = $this->request('POST', '/checkout/sessions', $fields);
    }
    catch (\RuntimeException $e) {
      return ['error' => $e->getMessage()];
    }
    $url = (string) ($res['url'] ?? '');
    $id = (string) ($res['id'] ?? '');
    if ($url === '' || $id === '') {
      return ['error' => 'no_session'];
    }
    return ['url' => $url, 'id' => $id];
  }

  /**
   * @return array{url?: string, id?: string, error?: string}
   */
  /**
   * Payment intent and charge ids for an invoice, including newer payment lists.
   *
   * @return string[]
   */
  /**
   * @return array<string, mixed>
   */
  public function retrieve(string $path): array {
    if ($path === '' || (!$this->transport && !$this->isConfigured())) {
      return [];
    }
    try {
      return $this->request('GET', $path, []);
    }
    catch (\Throwable) {
      return [];
    }
  }

  public function invoicePaymentRefs(string $invoiceId): array {
    if ($invoiceId === '' || !$this->isConfigured()) {
      return [];
    }
    $invoice = $this->request('GET', '/invoices/' . rawurlencode($invoiceId), []);
    $refs = [];
    foreach (['payment_intent', 'charge'] as $key) {
      $val = $invoice[$key] ?? '';
      if (is_array($val)) {
        $val = (string) ($val['id'] ?? '');
      }
      if (is_string($val) && $val !== '') {
        $refs[] = $val;
      }
    }
    foreach ($invoice['payments']['data'] ?? [] as $payment) {
      $inner = is_array($payment) ? ($payment['payment'] ?? $payment) : [];
      if (!is_array($inner)) {
        continue;
      }
      foreach (['payment_intent', 'charge'] as $key) {
        $val = $inner[$key] ?? '';
        if (is_array($val)) {
          $val = (string) ($val['id'] ?? '');
        }
        if (is_string($val) && $val !== '') {
          $refs[] = $val;
        }
      }
    }
    return array_values(array_unique($refs));
  }

  public function createPortalSession(string $customer_id, string $return_url): array {
    if ($this->blockedLiveKey()) {
      return ['error' => 'live_key_blocked'];
    }
    if (!$this->isConfigured()) {
      return ['error' => 'not_configured'];
    }
    if (!str_starts_with($customer_id, 'cus_')) {
      return ['error' => 'no_customer'];
    }
    try {
      $res = $this->request('POST', '/billing_portal/sessions', [
        'customer' => $customer_id,
        'return_url' => $return_url,
      ]);
    }
    catch (\RuntimeException $e) {
      return ['error' => $e->getMessage()];
    }
    $url = (string) ($res['url'] ?? '');
    $id = (string) ($res['id'] ?? '');
    if ($url === '' || $id === '') {
      return ['error' => 'no_session'];
    }
    return ['url' => $url, 'id' => $id];
  }

  /**
   * Verifies a Stripe-Signature header and returns the event payload.
   *
   * @return array<string, mixed>
   *
   * @throws \RuntimeException
   */
  public function constructEvent(string $payload, string $sig_header, int $now = 0, int $tolerance = 300): array {
    if (!$this->hasWebhookSecret()) {
      throw new \RuntimeException('not_configured');
    }
    $now = $now ?: time();
    $ts = 0;
    $sigs = [];
    foreach (explode(',', $sig_header) as $part) {
      [$k, $v] = array_map('trim', explode('=', $part, 2) + [1 => '']);
      if ($k === 't') {
        $ts = (int) $v;
      }
      elseif ($k === 'v1' && $v !== '') {
        $sigs[] = $v;
      }
    }
    if ($ts <= 0 || abs($now - $ts) > $tolerance) {
      throw new \RuntimeException('timestamp');
    }
    $expected = hash_hmac('sha256', $ts . '.' . $payload, $this->webhookSecret);
    $ok = FALSE;
    foreach ($sigs as $sig) {
      if (hash_equals($expected, $sig)) {
        $ok = TRUE;
      }
    }
    if (!$ok) {
      throw new \RuntimeException('signature');
    }
    $event = json_decode($payload, TRUE);
    if (!is_array($event) || empty($event['type']) || !is_string($event['type'])) {
      throw new \RuntimeException('payload');
    }
    return $event;
  }

  /**
   * Builds a test Stripe-Signature header for the given payload (unit tests).
   */
  public function sign(string $payload, int $ts): string {
    return 't=' . $ts . ',v1=' . hash_hmac('sha256', $ts . '.' . $payload, $this->webhookSecret);
  }

  /**
   * @return array{customer: string, subscription: string, session: string}
   */
  public static function parseRef(?string $ref): array {
    $out = ['customer' => '', 'subscription' => '', 'session' => ''];
    if (!$ref) {
      return $out;
    }
    foreach (explode('|', $ref) as $part) {
      $part = trim($part);
      if (str_starts_with($part, 'cus_')) {
        $out['customer'] = $part;
      }
      elseif (str_starts_with($part, 'sub_')) {
        $out['subscription'] = $part;
      }
      elseif (str_starts_with($part, 'cs_')) {
        $out['session'] = $part;
      }
    }
    return $out;
  }

  public static function packRef(string $customer = '', string $subscription = '', string $session = ''): string {
    return implode('|', array_filter([$customer, $subscription, $session], static fn ($v) => $v !== ''));
  }

  /**
   * @param array<string, mixed> $fields
   *
   * @return array<string, mixed>
   */
  private function request(string $method, string $path, array $fields, string $idempotencyKey = ''): array {
    if (is_callable($this->transport)) {
      $res = ($this->transport)($method, $path, $fields);
      if (!is_array($res)) {
        throw new \RuntimeException('bad_stub');
      }
      if (!empty($res['_error'])) {
        throw new \RuntimeException((string) $res['_error']);
      }
      return $res;
    }
    if (!$this->http) {
      throw new \RuntimeException('no_http');
    }
    try {
      $response = $this->http->request($method, self::API . $path, [
        'auth' => [$this->secret, ''],
        'form_params' => $fields,
        'headers' => [
          'Stripe-Version' => '2024-11-20.acacia',
          'User-Agent' => 'globalstatus-cms-stripe/test',
        ] + ($idempotencyKey !== '' && $method === 'POST' ? ['Idempotency-Key' => $idempotencyKey] : []),
        'http_errors' => FALSE,
        'timeout' => 20,
      ]);
    }
    catch (GuzzleException $e) {
      throw new \RuntimeException('http');
    }
    $code = $response->getStatusCode();
    $body = json_decode((string) $response->getBody(), TRUE);
    if ($code >= 400 || !is_array($body)) {
      $msg = is_array($body) ? (string) ($body['error']['message'] ?? 'stripe_http') : 'stripe_http';
      throw new \RuntimeException($msg);
    }
    return $body;
  }

}
