<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Form;

use Drupal\Component\Utility\Html;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Url;
use Drupal\gs_billing\Billing;
use Drupal\gs_billing\StripeStub;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Stub hosted checkout: no card fields, just Pay, Simulate decline or Cancel.
 */
final class StubCheckoutForm extends FormBase {

  public function getFormId(): string {
    return 'gs_billing_stub_checkout';
  }

  public function buildForm(array $form, FormStateInterface $form_state, string $session = ''): array {
    $stub = StripeStub::create();
    $s = $stub->active() ? $stub->session($session) : NULL;
    if (!$s) {
      throw new NotFoundHttpException();
    }
    $form_state->set('session', $session);
    $form['#attached']['library'][] = 'gs_billing/pricing';
    $form['#attributes']['class'][] = 'gs-portal-form';
    $per = ($s['interval'] ?? 'month') === 'year' ? $this->t('per year') : $this->t('per month');
    $trial = (int) ($s['trial_days'] ?? 0);
    $form['banner'] = ['#markup' => '<div class="gs-portal" role="note" style="border:3px dashed #c0392b;padding:12px 16px;margin-bottom:12px"><strong style="color:#c0392b;font-size:1.2em">' . $this->t('TEST CHECKOUT, no real payment') . '</strong><br>' . $this->t('This is the Stripe stub. No card is asked for and nothing is charged.') . '</div>'];
    $form['summary'] = ['#markup' => '<div class="gs-portal"><p><strong>' . Html::escape((string) ($s['plan_name'] ?? '')) . '</strong><br>' . Billing::money((int) ($s['amount_cents'] ?? 0)) . ' ' . $per . ($trial ? ' · ' . $this->t('@d-day free trial', ['@d' => $trial]) : '') . '</p><p>' . $this->t('Billed to: @e', ['@e' => (string) ($s['email'] ?? '')]) . '</p></div>'];
    if ($s['status'] !== 'open') {
      $form['done'] = ['#markup' => '<p>' . $this->t('This test checkout is already @s.', ['@s' => $s['status']]) . ' <a href="/account">' . $this->t('Your account') . '</a></p>'];
      return $form;
    }
    $form['actions'] = ['#type' => 'actions'];
    $form['actions']['pay'] = ['#type' => 'submit', '#value' => $this->t('Pay (test)'), '#name' => 'pay', '#button_type' => 'primary'];
    $form['actions']['decline'] = ['#type' => 'submit', '#value' => $this->t('Simulate a declined payment'), '#name' => 'decline'];
    $form['actions']['cancel'] = ['#type' => 'submit', '#value' => $this->t('Cancel'), '#name' => 'cancel'];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $stub = StripeStub::create();
    $id = (string) $form_state->get('session');
    $s = $stub->session($id) ?? [];
    $op = (string) ($form_state->getTriggeringElement()['#name'] ?? '');
    if ($op === 'pay') {
      $r = $stub->complete($id);
      if ($r['code'] !== 200) {
        $this->messenger()->addError($this->t('The test payment could not be recorded (@c).', ['@c' => $r['code']]));
        return;
      }
      $this->messenger()->addStatus($this->t('Test payment complete. No real money moved.'));
      $form_state->setResponse(new RedirectResponse(str_replace('{CHECKOUT_SESSION_ID}', $id, (string) ($s['success_url'] ?? '/account'))));
      return;
    }
    if ($op === 'decline') {
      $stub->decline($id);
      $this->messenger()->addError($this->t('Your card was declined (simulated). You have not been charged. Try again or cancel.'));
      $form_state->setRedirect('gs_billing.stub_checkout', ['session' => $id]);
      return;
    }
    $stub->cancelSession($id);
    $form_state->setResponse(new RedirectResponse((string) ($s['cancel_url'] ?? Url::fromRoute('gs_billing.pricing')->toString())));
  }

}
