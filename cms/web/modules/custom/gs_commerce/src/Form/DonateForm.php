<?php

declare(strict_types=1);

namespace Drupal\gs_commerce\Form;

use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_commerce\Checkout;
use Drupal\gs_commerce\Flag;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * One-time donation. The visitor types the amount. No suggested prices.
 */
final class DonateForm extends FormBase {

  public function __construct(private readonly Checkout $checkout) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_commerce.checkout'));
  }

  public function getFormId(): string {
    return 'gs_commerce_donate';
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    if (!Flag::enabled()) {
      throw new NotFoundHttpException();
    }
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
    $form['#attached']['library'][] = 'gs_commerce/store';
    $form['mode'] = ['#markup' => '<p class="gs-store__notice" role="note"><strong>' . $this->t('Test mode:') . '</strong> ' . $this->t('Stripe Checkout is running in test/sandbox mode. No live charges are taken.') . '</p>'];
    $form['email'] = ['#type' => 'email', '#title' => $this->t('Email'), '#required' => TRUE];
    $form['amount'] = [
      '#type' => 'number',
      '#title' => $this->t('Amount in US dollars'),
      '#required' => TRUE,
      '#min' => 1,
      '#max' => 10000,
      '#step' => 0.01,
      '#description' => $this->t('Enter the amount you want to give. Stripe Checkout collects the card.'),
    ];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $this->t('Donate'), '#button_type' => 'primary']];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $cents = (int) round(((float) $form_state->getValue('amount')) * 100);
    $result = $this->checkout->start('donation', (string) $form_state->getValue('email'), 'donation', $cents, (int) $this->currentUser()->id());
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
