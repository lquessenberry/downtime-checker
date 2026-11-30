<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;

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
    $form['intro'] = ['#markup' => '<p class="gs-form-intro">' . $this->t('No card processor is connected. Test signs people up without taking money; Manual issues invoices that staff mark paid by recording a Payment.') . '</p>'];
    $form['gateway'] = ['#type' => 'radios', '#title' => $this->t('Payment method for new sign-ups'), '#required' => TRUE,
      '#options' => ['test' => $this->t('Test (no money moves)'), 'manual' => $this->t('Manual (bank transfer, cheque, invoice)')],
      '#default_value' => $c->get('gateway') ?: 'test',
      '#description' => $this->t('Existing subscriptions keep the method they signed up with (change it on the subscription).')];
    $form['grace_days'] = ['#type' => 'number', '#title' => $this->t('Grace period (days)'), '#min' => 0, '#max' => 90, '#required' => TRUE,
      '#default_value' => $c->get('grace_days') ?? 14,
      '#description' => $this->t('How long an unpaid subscription keeps access before it expires and its open invoices are voided.')];
    return parent::buildForm($form, $form_state);
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->config('gs_billing.settings')
      ->set('gateway', (string) $form_state->getValue('gateway'))
      ->set('grace_days', (int) $form_state->getValue('grace_days'))
      ->save();
    parent::submitForm($form, $form_state);
  }

}
