<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Form;

use Drupal\Core\Flood\FloodInterface;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Url;
use Drupal\gs_billing\Billing;
use Drupal\gs_support\Form\SupportRequestForm;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;

/**
 * One-time donation through Stripe Checkout in test mode.
 *
 * The visitor types the amount. This form does not invent suggested prices.
 */
final class DonateForm extends FormBase {

  public const FLOOD = 'gs_billing.donate';

  public function __construct(
    private readonly Billing $billing,
    private readonly FloodInterface $flood,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_billing.billing'), $container->get('flood'));
  }

  public function getFormId(): string {
    return 'gs_billing_donate';
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    // Drupal adds a CSRF token only for signed-in users. Donations need one
    // for anonymous visitors too, so start a session and require the token.
    if ($this->currentUser()->isAnonymous()) {
      $session = $this->getRequest()->getSession();
      if (!$session->isStarted()) {
        $session->start();
      }
      $form['#token'] = $this->getFormId();
      $form['form_token'] = [
        '#type' => 'hidden',
        '#value' => \Drupal::csrfToken()->get($this->getFormId()),
        '#parents' => ['form_token'],
      ];
    }
    $form['#cache']['max-age'] = 0;
    $form['#attached']['library'][] = 'gs_billing/pricing';
    $form['#attributes']['class'][] = 'gs-portal-form';
    $gw = $this->billing->stripeGateway();
    $form['mode'] = ['#markup' => '<p class="gs-portal__notice" role="note"><strong>' . $this->t('Test mode:') . '</strong> ' . $this->t('Stripe Checkout is running in test/sandbox mode. No live charges are taken.') . '</p>'];
    if ($gw->blockedLiveKey()) {
      $form['blocked'] = ['#markup' => '<p>' . $this->t('Stripe live keys are blocked on this site.') . '</p>'];
    }
    if ((string) $this->getRequest()->query->get('canceled') === '1') {
      $form['canceled'] = ['#markup' => '<p class="gs-portal__notice" role="status">' . $this->t('Checkout was canceled. You have not been charged.') . '</p>'];
    }
    $form['email'] = ['#type' => 'email', '#title' => $this->t('Email'), '#required' => TRUE, '#maxlength' => 254];
    $form['name'] = ['#type' => 'textfield', '#title' => $this->t('Name'), '#maxlength' => 120];
    $form['amount'] = [
      '#type' => 'number',
      '#title' => $this->t('Amount in US dollars'),
      '#required' => TRUE,
      '#min' => 1,
      '#max' => 10000,
      '#step' => 0.01,
      '#description' => $this->t('Enter the amount you want to give. Stripe Checkout collects the card.'),
    ];
    $form['website'] = ['#type' => 'textfield', '#title' => $this->t('Leave this empty'), '#attributes' => ['autocomplete' => 'off', 'tabindex' => '-1'],
      '#wrapper_attributes' => ['class' => ['visually-hidden'], 'aria-hidden' => 'true']];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $this->t('Donate'), '#button_type' => 'primary']];
    return $form;
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    if (trim((string) $form_state->getValue('website')) !== '') {
      $form_state->setErrorByName('website', $this->t('Your request could not be sent.'));
      return;
    }
    if (!$this->flood->isAllowed(self::FLOOD, 5, 3600, SupportRequestForm::floodId($this->getRequest()->getClientIp()))) {
      $form_state->setErrorByName('', $this->t('Too many donation attempts from here in the last hour. Please try again later.'));
      return;
    }
    $amount = (float) $form_state->getValue('amount');
    if ($amount < 1 || $amount > 10000) {
      $form_state->setErrorByName('amount', $this->t('Enter an amount of at least one dollar.'));
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->flood->register(self::FLOOD, 3600, SupportRequestForm::floodId($this->getRequest()->getClientIp()));
    $cents = (int) round(((float) $form_state->getValue('amount')) * 100);
    $success = \Drupal\gs_billing\StripeRedirect::route('gs_billing.donate_thanks') . '?session_id={CHECKOUT_SESSION_ID}';
    $cancel = \Drupal\gs_billing\StripeRedirect::route('gs_billing.donate', [], ['query' => ['canceled' => '1']]);
    $session = $this->billing->stripeGateway()->createDonationSession([
      'amount_cents' => $cents,
      'email' => (string) $form_state->getValue('email'),
      'name' => trim((string) $form_state->getValue('name')),
      'success_url' => $success,
      'cancel_url' => $cancel,
      'reference' => 'donate-' . bin2hex(random_bytes(8)),
      'metadata' => ['gs_kind' => 'donation'],
    ]);
    if (!empty($session['url']) && \Drupal\gs_billing\StripeRedirect::allowed((string) $session['url'])) {
      $form_state->setResponse(\Drupal\gs_billing\StripeRedirect::response((string) $session['url']));
      return;
    }
    if (($session['error'] ?? '') === 'live_key_blocked') {
      $this->messenger()->addError($this->t('Stripe live keys are blocked on this site. You have not been charged.'));
    }
    elseif (($session['error'] ?? '') === 'not_configured') {
      $this->messenger()->addError($this->t('Stripe is not configured (no test key). You have not been charged.'));
    }
    else {
      $this->messenger()->addError($this->t('Stripe Checkout could not be started. You have not been charged. Please try again.'));
    }
    $form_state->setRedirect('gs_billing.donate');
  }

}
