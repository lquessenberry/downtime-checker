<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Form;

use Drupal\Component\Utility\Html;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_billing\Billing;
use Drupal\gs_billing\StripeStub;

/**
 * Admin console for the Stripe stub: fire lifecycle events for a user, reset test subscriptions.
 */
final class StubConsoleForm extends FormBase {

  public function getFormId(): string {
    return 'gs_billing_stub_console';
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $stub = StripeStub::create();
    $billing = \Drupal::service('gs_billing.billing');
    $form['mode'] = ['#markup' => '<p><strong>' . $this->t('Stripe mode: @m', ['@m' => $billing->stripeGateway()->modeLabel()]) . '</strong> · ' . $this->t('Sign-ups use: @g', ['@g' => $billing->setting('gateway') ?: 'test']) . '</p>'];
    if (!$stub->active()) {
      $form['off'] = ['#markup' => '<p>' . $this->t('The stub is off (a Stripe test key is set, or GS_STRIPE_STUB=0). Set GS_STRIPE_STUB=force to use it anyway.') . '</p>'];
      return $form;
    }
    $plans = [];
    foreach ($billing->activePlans() as $p) {
      if ((int) $p->get('field_price_cents')->value > 0) {
        $plans[$p->get('field_machine_name')->value] = $p->label();
      }
    }
    $form['user'] = ['#type' => 'textfield', '#title' => $this->t('Username or email'), '#required' => TRUE, '#default_value' => $form_state->getValue('user', '')];
    $form['plan'] = ['#type' => 'select', '#title' => $this->t('Plan or package'), '#options' => $plans];
    $form['actions'] = ['#type' => 'actions'];
    foreach (['purchase' => $this->t('Purchase (Pay)'), 'decline' => $this->t('Purchase, declined'), 'switch' => $this->t('Switch latest to plan'), 'renew' => $this->t('Renew latest'), 'fail' => $this->t('Fail payment on latest'), 'cancel' => $this->t('Cancel latest'), 'reset' => $this->t('Reset test subscriptions')] as $k => $label) {
      $form['actions'][$k] = ['#type' => 'submit', '#value' => $label, '#name' => $k];
    }
    $rows = '';
    foreach (array_slice($stub->recent(), 0, 20) as $e) {
      $rows .= '<tr><td>' . date('Y-m-d H:i', (int) $e['at']) . '</td><td>' . Html::escape((string) $e['type']) . '</td><td>' . (int) $e['sub'] . '</td><td>' . (int) $e['code'] . '</td></tr>';
    }
    $form['log'] = ['#markup' => '<h2>' . $this->t('Recent stub events') . '</h2><table><thead><tr><th>' . $this->t('When (UTC)') . '</th><th>' . $this->t('Event') . '</th><th>' . $this->t('Subscription') . '</th><th>' . $this->t('Webhook') . '</th></tr></thead><tbody>' . $rows . '</tbody></table>'];
    return $form;
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    $v = trim((string) $form_state->getValue('user'));
    $users = \Drupal::entityTypeManager()->getStorage('user');
    $u = current($users->loadByProperties(['name' => $v])) ?: current($users->loadByProperties(['mail' => $v]));
    if (!$u) {
      $form_state->setErrorByName('user', $this->t('No such user.'));
      return;
    }
    $form_state->set('uid', (int) $u->id());
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $stub = StripeStub::create();
    $billing = \Drupal::service('gs_billing.billing');
    $uid = (int) $form_state->get('uid');
    $op = (string) ($form_state->getTriggeringElement()['#name'] ?? '');
    $plan = $billing->plan((string) $form_state->getValue('plan'));
    $latest = $stub->latest($uid);
    $msg = match (TRUE) {
      $op === 'purchase' && $plan !== NULL => 'purchase: ' . ($stub->purchase($uid, $plan)['subscription']?->get('field_sub_status')->value ?? 'error'),
      $op === 'decline' && $plan !== NULL => 'declined: ' . ($stub->purchase($uid, $plan, TRUE)['subscription']?->get('field_sub_status')->value ?? 'error'),
      $op === 'reset' => 'reset: ' . $stub->reset($uid) . ' subscription(s) removed',
      $latest === NULL => 'no subscription for this user',
      $op === 'switch' && $plan !== NULL => 'switch: webhook ' . $stub->switchPlan($latest, $plan)['code'],
      $op === 'renew' => 'renew: webhook ' . $stub->renew($latest)['code'],
      $op === 'fail' => 'failed payment: webhook ' . $stub->fail($latest)['code'],
      $op === 'cancel' => 'cancel: webhook ' . $stub->cancel($latest)['code'],
      default => 'nothing to do',
    };
    $this->messenger()->addStatus($msg);
    $form_state->setRebuild();
  }

}
