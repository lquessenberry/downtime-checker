<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Form;

use Drupal\Core\Form\FormBase;
use Drupal\Core\Url;
use Drupal\gs_billing\Gateway\StripeGateway;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_billing\Billing;
use Drupal\node\NodeInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Signed self-service cancel link: stops renewal at the end of the paid period.
 */
final class CancelForm extends FormBase {

  public function getFormId(): string {
    return 'gs_billing_cancel';
  }

  private function subscription(int $nid, string $token): NodeInterface {
    $s = \Drupal::entityTypeManager()->getStorage('node')->load($nid);
    $email = $s && $s->bundle() === 'gs_subscription' ? (string) ($s->get('field_contact')->entity?->get('field_email')->value ?? '') : '';
    if ($email === '' || !hash_equals(Billing::cancelToken($nid, $email), $token)) {
      throw new NotFoundHttpException();
    }
    return $s;
  }

  public function buildForm(array $form, FormStateInterface $form_state, int $nid = 0, string $token = ''): array {
    $s = $this->subscription((int) $nid, (string) $token);
    // Anonymous cancel errors are stored in the session. Drupal drops a
    // session that has no stored value, so the message never survives redirect.
    \Drupal\gs_billing\DonateSession::keep($this->getRequest());
    $form_state->set('sid', $s->id());
    $form['#attributes']['class'][] = 'gs-portal-form';
    $form['#attached']['library'][] = 'gs_billing/pricing';
    $form['#cache']['max-age'] = 0;
    $end = gmdate('j M Y', Billing::ts($s->get('field_period_end')->value));
    $status = (string) $s->get('field_sub_status')->value;
    if (in_array($status, ['canceled', 'expired'], TRUE) || $s->get('field_cancel_at_period_end')->value) {
      $form['done'] = ['#markup' => '<p>' . $this->t('This subscription is already canceled. Access ends on @d.', ['@d' => $end]) . '</p>'];
      return $form;
    }
    $form['what'] = ['#markup' => '<p>' . $this->t('Plan: %plan. You keep access until @d, and you will not be charged again.', ['%plan' => $s->get('field_plan')->entity?->label() ?? '', '@d' => $end]) . '</p>'];
    $customer = StripeGateway::parseRef(\Drupal::service('gs_billing.billing')->ensureStripeRefs($s))['customer'];
    if ($s->get('field_gateway')->value === 'stripe' && $customer !== '') {
      $form['portal'] = ['#markup' => '<p>' . $this->t('<a href=":url">Manage your payment method</a> in the Stripe customer portal (test mode).', [
        ':url' => Url::fromRoute('gs_billing.stripe_portal', ['nid' => $s->id(), 'token' => $token])->toString(),
      ]) . '</p>'];
    }
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $this->t('Cancel my subscription')]];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $s = \Drupal::entityTypeManager()->getStorage('node')->load($form_state->get('sid'));
    if (!$s || $s->bundle() !== 'gs_subscription') {
      throw new NotFoundHttpException();
    }
    \Drupal::service('gs_billing.billing')->ensureStripeRefs($s);
    $status = (string) $s->get('field_sub_status')->value;
    $trial = $status === 'trial';
    $stripeId = StripeGateway::parseRef((string) $s->get('field_gateway_ref')->value)['subscription'];
    if ($stripeId === '' && \Drupal::service('gs_billing.billing')->stripeRefUnresolved($s)) {
      \Drupal::logger('gs_billing')->error('Subscription @id could not be canceled: its Stripe subscription id could not be found.', ['@id' => $s->id()]);
      \Drupal\gs_billing\DonateSession::keep($this->getRequest());
      $this->messenger()->addError($this->t('The subscription could not be canceled with Stripe. It is still active. Please try again.'));
      return;
    }
    if ($s->get('field_gateway')->value === 'stripe' && $stripeId !== '') {
      $gateway = \Drupal::service('gs_billing.billing')->stripeGateway();
      // A trial must be canceled before Stripe charges it. A paid period
      // stays available until it ends.
      $result = $trial ? $gateway->cancelSubscription($stripeId) : $gateway->cancelAtPeriodEnd($stripeId);
      $confirmed = $trial
        ? (($result['status'] ?? '') === 'canceled')
        : (!empty($result['cancel_at_period_end']) || ($result['status'] ?? '') === 'canceled');
      if (!empty($result['error']) || !$confirmed) {
        \Drupal\gs_billing\DonateSession::keep($this->getRequest());
        $this->messenger()->addError($this->t('The subscription could not be canceled with Stripe. It is still active. Please try again.'));
        return;
      }
    }
    // Stripe has confirmed. Keep access until the trial or paid period ends.
    if (!$s->get('field_cancel_at_period_end')->value) {
      $s->set('field_cancel_at_period_end', TRUE)->save();
    }
    if ($trial) {
      \Drupal::logger('gs_billing')->notice('Trial subscription @id canceled by its link before the first charge.', ['@id' => $s->id()]);
    }
    \Drupal::logger('gs_billing')->notice('Subscription @id canceled by its link (ends at period end).', ['@id' => $s->id()]);
    $this->messenger()->addStatus($this->t('Canceled. You keep access until the end of the period you paid for.'));
  }

}
