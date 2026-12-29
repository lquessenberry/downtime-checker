<?php

declare(strict_types=1);

namespace Drupal\gs_commerce\Form;

use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_commerce\Catalog;
use Drupal\gs_commerce\Checkout;
use Drupal\gs_commerce\Flag;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Subscription or one-time checkout for an existing plan SKU.
 */
final class BuyForm extends FormBase {

  public function __construct(
    private readonly Checkout $checkout,
    private readonly Catalog $catalog,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_commerce.checkout'), $container->get('gs_commerce.catalog'));
  }

  public function getFormId(): string {
    return 'gs_commerce_buy';
  }

  public function buildForm(array $form, FormStateInterface $form_state, string $sku = ''): array {
    if (!Flag::enabled()) {
      throw new NotFoundHttpException();
    }
    $kind = (string) $this->getRequest()->query->get('kind', 'subscription');
    if (!in_array($kind, ['subscription', 'one_time', 'package'], TRUE)) {
      $kind = 'subscription';
    }
    $plan = $kind === 'one_time' ? $this->catalog->oneTimeOffer($sku) : $this->catalog->plan($sku);
    if (!$plan) {
      throw new NotFoundHttpException();
    }
    $form_state->set('sku', $sku);
    $form_state->set('kind', $kind === 'package' ? 'subscription' : $kind);
    $form['#attached']['library'][] = 'gs_commerce/store';
    $form['intro'] = ['#markup' => '<div class="gs-store"><p class="gs-store__notice"><strong>' . $this->t('Test mode:') . '</strong> ' . $this->t('Stripe Checkout is running in test/sandbox mode. No live charges are taken.') . '</p><h2>' . htmlspecialchars($plan['label'], ENT_QUOTES) . '</h2></div>'];
    $form['email'] = ['#type' => 'email', '#title' => $this->t('Email'), '#required' => TRUE, '#default_value' => $this->currentUser()->getEmail()];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $kind === 'one_time' ? $this->t('Buy one period') : $this->t('Subscribe'), '#button_type' => 'primary']];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $result = $this->checkout->start(
      (string) $form_state->get('sku'),
      (string) $form_state->getValue('email'),
      (string) $form_state->get('kind'),
      0,
      (int) $this->currentUser()->id(),
    );
    if (($result['error'] ?? '') === 'already_subscribed') {
      $this->messenger()->addWarning($this->t('You already subscribe to this plan. You have not been charged.'));
      $form_state->setRedirect('gs_auth.account');
      return;
    }
    if (!empty($result['url']) && \Drupal\gs_billing\StripeRedirect::allowed((string) $result['url'])) {
      $form_state->setResponse(\Drupal\gs_billing\StripeRedirect::response((string) $result['url']));
      return;
    }
    if (!empty($result['url']) && \Drupal\gs_commerce\SameSitePath::allowed((string) $result['url'])) {
      $form_state->setResponse(new RedirectResponse((string) $result['url']));
      return;
    }
    $this->messenger()->addError($this->t('Checkout could not be started. You have not been charged.'));
  }

}
