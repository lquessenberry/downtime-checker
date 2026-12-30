<?php

declare(strict_types=1);

namespace Drupal\gs_support\Form;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Flood\FloodInterface;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Site\Settings;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Public "Contact support" form: creates a private gs_ticket.
 *
 * No IP address is stored: flood control uses a salted, daily-rotating hash
 * of it, and the ticket keeps only what the visitor typed.
 */
final class SupportRequestForm extends FormBase {

  public const FLOOD = 'gs_support.request';

  public const LIMIT = 5;

  public function __construct(
    private readonly FloodInterface $flood,
    private readonly EntityTypeManagerInterface $entityTypeManager,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('flood'), $container->get('entity_type.manager'));
  }

  public function getFormId(): string {
    return 'gs_support_request';
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $form['#attributes']['class'][] = 'gs-portal-form';
    $form['#attached']['library'][] = 'gs_support/portal';
    $form['intro'] = ['#markup' => '<p>' . $this->t('Tell us what happened. A person reads every request, usually within one working day.') . '</p>'];
    $form['name'] = ['#type' => 'textfield', '#title' => $this->t('Your name'), '#maxlength' => 120, '#required' => TRUE];
    $form['email'] = ['#type' => 'email', '#title' => $this->t('Email'), '#maxlength' => 254, '#required' => TRUE,
      '#description' => $this->t('Only used to answer this request.')];
    $form['subject'] = ['#type' => 'textfield', '#title' => $this->t('Subject'), '#maxlength' => 200, '#required' => TRUE];
    $form['message'] = ['#type' => 'textarea', '#title' => $this->t('What do you need?'), '#required' => TRUE, '#rows' => 6,
      '#maxlength' => 8000];
    $form['consent'] = ['#type' => 'checkbox', '#title' => $this->t('You may email me about this request.'),
      '#description' => $this->t('We keep your name and email for one year after the request closes, then wipe them.')];
    // Honeypot: real visitors never see or fill it.
    $form['website'] = ['#type' => 'textfield', '#title' => $this->t('Leave this empty'), '#attributes' => ['autocomplete' => 'off', 'tabindex' => '-1'],
      '#wrapper_attributes' => ['class' => ['visually-hidden'], 'aria-hidden' => 'true']];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $this->t('Send request')]];
    return $form;
  }

  public static function floodId(?string $ip): string {
    $salt = Settings::getHashSalt() . gmdate('Y-m-d');
    return 'h:' . substr(hash('sha256', $salt . '|' . (string) $ip), 0, 32);
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    if (trim((string) $form_state->getValue('website')) !== '') {
      $form_state->setErrorByName('website', $this->t('Your request could not be sent.'));
      return;
    }
    $id = self::floodId($this->getRequest()->getClientIp());
    if (!$this->flood->isAllowed(self::FLOOD, self::LIMIT, 3600, $id)) {
      $form_state->setErrorByName('', $this->t('Too many requests from here in the last hour. Please try again later.'));
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->flood->register(self::FLOOD, 3600, self::floodId($this->getRequest()->getClientIp()));
    $v = $form_state->getValues();
    $node = $this->entityTypeManager->getStorage('node')->create([
      'type' => 'gs_ticket',
      'title' => mb_substr(trim((string) $v['subject']), 0, 200),
      'uid' => 0,
      'status' => 1,
      'field_ticket_status' => 'new',
      'field_ticket_priority' => 'normal',
      'field_ticket_channel' => 'web',
      'field_requester_name' => mb_substr(trim((string) $v['name']), 0, 120),
      'field_requester_email' => mb_substr(trim((string) $v['email']), 0, 254),
      'field_consent_contact' => (bool) $v['consent'],
      'field_body_md' => (string) $v['message'],
    ]);
    $node->save();
    $this->messenger()->addStatus($this->t('Thanks. Your request is number @n; we will answer soon.', ['@n' => $node->id()]));
    $form_state->setRedirect('gs_support.help');
  }

}
