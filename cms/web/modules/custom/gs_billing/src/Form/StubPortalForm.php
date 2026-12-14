<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Form;

use Drupal\Component\Utility\Html;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_billing\Billing;
use Drupal\gs_billing\StripeStub;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Stub billing portal: cancel, switch plan, simulate renewal or a failed payment.
 */
final class StubPortalForm extends FormBase {

  public function getFormId(): string {
    return 'gs_billing_stub_portal';
  }

  public static function load(int $nid, string $token): \Drupal\node\NodeInterface {
    $node = \Drupal::entityTypeManager()->getStorage('node')->load($nid);
    if (!StripeStub::create()->active() || !$node || $node->bundle() !== 'gs_subscription') {
      throw new NotFoundHttpException();
    }
    $email = (string) ($node->get('field_contact')->entity?->get('field_email')->value ?? '');
    if (!hash_equals(Billing::cancelToken($nid, $email), $token)) {
      throw new NotFoundHttpException();
    }
    return $node;
  }

  public function buildForm(array $form, FormStateInterface $form_state, int $nid = 0, string $token = ''): array {
    $sub = self::load($nid, $token);
    $form_state->set('nid', $nid);
    $form_state->set('token', $token);
    $form['#attached']['library'][] = 'gs_billing/pricing';
    $form['#attributes']['class'][] = 'gs-portal-form';
    $plan = $sub->get('field_plan')->entity;
    $form['banner'] = ['#markup' => '<div class="gs-portal" role="note" style="border:3px dashed #c0392b;padding:12px 16px;margin-bottom:12px"><strong style="color:#c0392b">' . $this->t('TEST billing portal, no real payment') . '</strong></div>'];
    $form['summary'] = ['#markup' => '<div class="gs-portal"><p>' . $this->t('Plan: <strong>@p</strong>', ['@p' => $plan?->label()]) . '<br>' . $this->t('Status: @s', ['@s' => $sub->get('field_sub_status')->value]) . '<br>' . $this->t('Current period ends: @d', ['@d' => substr((string) $sub->get('field_period_end')->value, 0, 10)]) . '</p></div>'];
    $live = in_array($sub->get('field_sub_status')->value, Billing::LIVE, TRUE);
    if ($live) {
      $opts = [];
      foreach (\Drupal::service('gs_billing.billing')->activePlans() as $p) {
        if ((int) $p->get('field_price_cents')->value > 0 && (int) $p->id() !== (int) $sub->get('field_plan')->target_id) {
          $opts[$p->get('field_machine_name')->value] = $p->label() . ' · ' . Billing::money((int) $p->get('field_price_cents')->value);
        }
      }
      $form['plan'] = ['#type' => 'select', '#title' => $this->t('Switch to'), '#options' => $opts];
      $form['actions'] = ['#type' => 'actions'];
      $form['actions']['switch'] = ['#type' => 'submit', '#value' => $this->t('Switch plan'), '#name' => 'switch'];
      $form['actions']['renew'] = ['#type' => 'submit', '#value' => $this->t('Simulate renewal'), '#name' => 'renew'];
      $form['actions']['fail'] = ['#type' => 'submit', '#value' => $this->t('Simulate a failed payment'), '#name' => 'fail'];
      $form['actions']['cancel'] = ['#type' => 'submit', '#value' => $this->t('Cancel subscription'), '#name' => 'cancel', '#button_type' => 'danger'];
    }
    $form['back'] = ['#markup' => '<p><a href="/account">' . $this->t('Back to your account') . '</a> · <a href="/globe">' . $this->t('Open the globe') . '</a></p>'];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $sub = self::load((int) $form_state->get('nid'), (string) $form_state->get('token'));
    $stub = StripeStub::create();
    $op = (string) ($form_state->getTriggeringElement()['#name'] ?? '');
    $r = match ($op) {
      'switch' => ($p = \Drupal::service('gs_billing.billing')->plan((string) $form_state->getValue('plan'))) ? $stub->switchPlan($sub, $p) : ['code' => 400],
      'renew' => $stub->renew($sub),
      'fail' => $stub->fail($sub),
      'cancel' => $stub->cancel($sub),
      default => ['code' => 400],
    };
    if (($r['code'] ?? 0) === 200) {
      $this->messenger()->addStatus($this->t('Done (test event @op). Your packages update right away.', ['@op' => Html::escape($op)]));
    }
    else {
      $this->messenger()->addError($this->t('The test event failed (@c).', ['@c' => $r['code'] ?? 0]));
    }
    $form_state->setRedirect('gs_billing.stub_portal', ['nid' => $sub->id(), 'token' => $form_state->get('token')]);
  }

}
