<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Form;

use Drupal\Core\Flood\FloodInterface;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Url;
use Drupal\gs_billing\Billing;
use Drupal\gs_crm\Crm;
use Drupal\gs_support\Form\SupportRequestForm;
use Drupal\gs_support\Markdown;
use Drupal\node\NodeInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Public sign-up for a plan at /subscribe/{slug}.
 */
final class SubscribeForm extends FormBase {

  public const FLOOD = 'gs_billing.subscribe';

  public function __construct(
    private readonly Billing $billing,
    private readonly FloodInterface $flood,
    private readonly Markdown $markdown,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_billing.billing'), $container->get('flood'), $container->get('gs_support.markdown'));
  }

  public function getFormId(): string {
    return 'gs_billing_subscribe';
  }

  public static function definition(string $slug): NodeInterface {
    $p = \Drupal::service('gs_billing.billing')->plan($slug);
    if (!$p) {
      throw new NotFoundHttpException();
    }
    return $p;
  }

  public static function title(string $slug): string {
    return (string) t('Subscribe: @plan', ['@plan' => self::definition($slug)->label()]);
  }

  public static function priceLine(NodeInterface $plan): string {
    $cents = $plan->hasField('field_price_cents') ? (int) $plan->get('field_price_cents')->value : 0;
    if ($cents === 0) {
      return (string) t('Free');
    }
    $per = $plan->get('field_billing_interval')->value === 'year' ? t('per year') : t('per month');
    $line = Billing::money($cents) . ' ' . $per;
    if (($d = (int) $plan->get('field_trial_days')->value) > 0) {
      $line .= ' · ' . t('@d-day free trial', ['@d' => $d]);
    }
    return $line;
  }

  public function buildForm(array $form, FormStateInterface $form_state, string $slug = ''): array {
    $plan = self::definition($slug);
    $form_state->set('plan', $plan->id());
    $req = $this->getRequest();
    $form['#attributes']['class'][] = 'gs-portal-form';
    $form['#attached']['library'][] = 'gs_billing/pricing';
    $form['#cache']['max-age'] = 0;
    $gw = (string) ($this->billing->setting('gateway') ?: 'test');
    if ($gw === 'test') {
      $form['mode'] = ['#markup' => '<p class="gs-portal__notice" role="note"><strong>' . $this->t('Test mode:') . '</strong> ' . $this->t('no card is taken and no money moves.') . '</p>'];
    }
    elseif ($gw === 'stripe') {
      $form['mode'] = ['#markup' => '<p class="gs-portal__notice" role="note"><strong>' . $this->t('Test mode:') . '</strong> ' . $this->t('Stripe Checkout is running in test/sandbox mode. No live charges are taken.') . '</p>'];
    }
    if ((string) $this->getRequest()->query->get('canceled') === '1') {
      $form['canceled'] = ['#markup' => '<p class="gs-portal__notice" role="status">' . $this->t('Checkout was canceled. You have not been charged.') . '</p>'];
    }
    $form['price'] = ['#markup' => '<p class="gs-portal__price">' . self::priceLine($plan) . '</p>'];
    if (!$plan->get('field_body_md')->isEmpty()) {
      $form['intro'] = ['#markup' => $this->markdown->toHtml((string) $plan->get('field_body_md')->value)];
    }
    $form['email'] = ['#type' => 'email', '#title' => $this->t('Email'), '#required' => TRUE, '#maxlength' => 254,
      '#description' => $this->t('Receipts and the cancel link go here.')];
    if ($this->currentUser()->isAuthenticated() && empty($form['email']['#default_value'])) {
      $form['email']['#default_value'] = $this->currentUser()->getEmail();
    }
    $form['name'] = ['#type' => 'textfield', '#title' => $this->t('Name'), '#maxlength' => 120];
    $form['coupon'] = ['#type' => 'textfield', '#title' => $this->t('Coupon code'), '#maxlength' => 64,
      '#default_value' => (string) $req->query->get('coupon', '')];
    $form['consent'] = ['#type' => 'checkbox', '#title' => $this->t('Email me product news. Unsubscribe any time.')];
    $form['website'] = ['#type' => 'textfield', '#title' => $this->t('Leave this empty'), '#attributes' => ['autocomplete' => 'off', 'tabindex' => '-1'],
      '#wrapper_attributes' => ['class' => ['visually-hidden'], 'aria-hidden' => 'true']];
    foreach (Crm::UTM as $k) {
      $form[$k] = ['#type' => 'hidden', '#value' => (string) $req->query->get($k, $form_state->getUserInput()[$k] ?? '')];
    }
    $form['ref_host'] = ['#type' => 'hidden', '#value' => Crm::referrerHost($req->headers->get('referer')) ?: ($form_state->getUserInput()['ref_host'] ?? '')];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit',
      '#value' => (int) $plan->get('field_trial_days')->value > 0 ? $this->t('Start free trial') : $this->t('Subscribe')]];
    return $form;
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    if (trim((string) $form_state->getValue('website')) !== '') {
      $form_state->setErrorByName('website', $this->t('Your request could not be sent.'));
      return;
    }
    if (!$this->flood->isAllowed(self::FLOOD, 5, 3600, SupportRequestForm::floodId($this->getRequest()->getClientIp()))) {
      $form_state->setErrorByName('', $this->t('Too many sign-ups from here in the last hour. Please try again later.'));
      return;
    }
    $code = trim((string) $form_state->getValue('coupon'));
    if ($code !== '') {
      $plan = \Drupal::entityTypeManager()->getStorage('node')->load($form_state->get('plan'));
      $why = '';
      if (!($c = $this->billing->coupon($code, $plan, $why))) {
        $form_state->setErrorByName('coupon', match ($why) {
          'ended' => $this->t('That coupon has ended.'),
          'used up' => $this->t('That coupon has been used up.'),
          'other plans' => $this->t('That coupon is for a different plan.'),
          default => $this->t('That coupon code was not found.'),
        });
      }
      else {
        $form_state->set('coupon', $c->id());
      }
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->flood->register(self::FLOOD, 3600, SupportRequestForm::floodId($this->getRequest()->getClientIp()));
    $storage = \Drupal::entityTypeManager()->getStorage('node');
    $plan = $storage->load($form_state->get('plan'));
    $utm = [];
    foreach (Crm::UTM as $k) {
      $utm[$k] = (string) $form_state->getValue($k, '');
    }
    $h = (string) $form_state->getValue('ref_host', '');
    if ($this->currentUser()->isAuthenticated() && $this->billing->alreadySubscribed((int) $this->currentUser()->id(), (string) $plan->get('field_machine_name')->value)) {
      $this->messenger()->addWarning($this->t('You already subscribe to this plan. You have not been charged.'));
      $form_state->setRedirect('gs_auth.account');
      return;
    }
    $r = $this->billing->subscribe($plan, (string) $form_state->getValue('email'), [
      'name' => trim((string) $form_state->getValue('name')),
      'consent' => !empty($form_state->getValue('consent')),
      'coupon' => $form_state->get('coupon') ? $storage->load($form_state->get('coupon')) : NULL,
      'utm' => $utm,
      'referer' => $h !== '' ? 'https://' . $h . '/' : NULL,
      // Link the payer to the signed-in Drupal account (gs_auth packages and roles).
      'account' => $this->currentUser()->isAuthenticated() ? $this->currentUser()->id() : NULL,
    ]);
    $form_state->set('result', $r['result']);
    $form_state->set('subscription', $r['subscription']->id());
    $gw = (string) ($r['subscription']->get('field_gateway')->value ?: 'test');
    $price = Billing::priceFor($plan, $r['subscription']->get('field_coupon')->entity);
    if ($gw === 'stripe' && $price > 0) {
      // Stripe replaces {CHECKOUT_SESSION_ID}; Drupal would encode the braces.
      $success = \Drupal\gs_billing\StripeRedirect::route('gs_billing.stripe_success') . '?session_id={CHECKOUT_SESSION_ID}';
      $cancel = \Drupal\gs_billing\StripeRedirect::route('gs_billing.subscribe', ['slug' => $plan->get('field_machine_name')->value], ['query' => ['canceled' => '1']]);
      $session = $this->billing->startStripeCheckout($r['subscription'], $success, $cancel);
      if (!empty($session['url']) && \Drupal\gs_billing\StripeRedirect::allowed((string) $session['url'])) {
        $form_state->set('result', 'checkout');
        $form_state->setResponse(\Drupal\gs_billing\StripeRedirect::response((string) $session['url']));
        return;
      }
      if (($session['error'] ?? '') === 'not_configured') {
        $this->messenger()->addError($this->t('Stripe is not configured (no test key). You have not been charged. A staff member can switch the payment method back to Test until a key is added.'));
        $form_state->setRedirect('gs_billing.pricing');
        return;
      }
      if (($session['error'] ?? '') === 'live_key_blocked') {
        $this->messenger()->addError($this->t('Stripe live keys are blocked on this site. You have not been charged.'));
        $form_state->setRedirect('gs_billing.pricing');
        return;
      }
      $this->messenger()->addError($this->t('Stripe Checkout could not be started. You have not been charged. Please try again.'));
      $form_state->setRedirect('gs_billing.pricing');
      return;
    }
    match ($r['result']) {
      'trial' => $this->messenger()->addStatus($this->t('Your free trial has started.')),
      'active' => $this->messenger()->addStatus($this->t('You are subscribed. Thank you!')),
      'pending' => $this->messenger()->addStatus($this->t('Thanks! We will send an invoice; your plan starts when it is paid.')),
      default => $this->messenger()->addError($this->t('The payment did not go through, so you have not been charged. Please try again.')),
    };
    $form_state->setRedirect('gs_billing.pricing');
  }

}
