<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_billing\Gateway\StripeGateway;

/**
 * Payment method for new sign-ups and the unpaid grace period.
 */
final class SettingsForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_billing_settings';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_billing.settings'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_billing.settings');
    $stripe = StripeGateway::fromEnvironment();
    $form['intro'] = ['#markup' => '<p class="gs-form-intro">' . $this->t('Test signs people up without taking money. Manual issues invoices that staff mark paid by recording a Payment. Stripe uses hosted Checkout and Billing in test/sandbox mode only (no live keys, no card data is stored here).') . '</p>'];
    $form['gateway'] = ['#type' => 'radios', '#title' => $this->t('Payment method for new sign-ups'), '#required' => TRUE,
      '#options' => [
        'test' => $this->t('Test (no money moves)'),
        'manual' => $this->t('Manual (bank transfer, cheque, invoice)'),
        'stripe' => $this->t('Stripe (test/sandbox Checkout)'),
      ],
      '#default_value' => $c->get('gateway') ?: 'test',
      '#description' => $this->t('Existing subscriptions keep the method they signed up with (change it on the subscription).')];
    $form['stripe_status'] = [
      '#type' => 'item',
      '#title' => $this->t('Stripe test keys'),
      '#markup' => $this->stripeStatus($stripe),
    ];
    $form['grace_days'] = ['#type' => 'number', '#title' => $this->t('Grace period (days)'), '#min' => 0, '#max' => 90, '#required' => TRUE,
      '#default_value' => $c->get('grace_days') ?? 14,
      '#description' => $this->t('How long an unpaid subscription keeps access before it expires and its open invoices are voided.')];
    return parent::buildForm($form, $form_state);
  }

  private function stripeStatus(StripeGateway $stripe): string {
    if ($stripe->blockedLiveKey()) {
      return (string) $this->t('A live Stripe key was found in STRIPE_SECRET_KEY and is <strong>blocked</strong>. This site only accepts test keys (sk_test_…). Remove the live key; do not put live keys on staging.');
    }
    $secret = $stripe->isConfigured()
      ? $this->t('Secret key: test key present (STRIPE_SECRET_KEY).')
      : $this->t('Secret key: not set. Checkout stays disabled until a test key is added as the Fly secret STRIPE_SECRET_KEY.');
    $wh = $stripe->hasWebhookSecret()
      ? $this->t('Webhook secret: present (STRIPE_WEBHOOK_SECRET).')
      : $this->t('Webhook secret: not set. Signed webhooks will be refused until STRIPE_WEBHOOK_SECRET is added.');
    $url = '/billing/stripe/webhook';
    $later = $this->t('To go live later: create a Stripe account (or use the existing one), add a restricted test key and a webhook endpoint pointing at this path (@path) for checkout.session.completed, invoice.paid, invoice.payment_failed, customer.subscription.updated and customer.subscription.deleted, then set the two Fly secrets and switch this setting to Stripe. Live keys and a live webhook come last, and only after a yes to spend and to promote to prod.', ['@path' => $url]);
    return '<p>' . $secret . ' ' . $wh . '</p><p>' . $later . '</p>';
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->config('gs_billing.settings')
      ->set('gateway', (string) $form_state->getValue('gateway'))
      ->set('grace_days', (int) $form_state->getValue('grace_days'))
      ->save();
    parent::submitForm($form, $form_state);
  }

}
