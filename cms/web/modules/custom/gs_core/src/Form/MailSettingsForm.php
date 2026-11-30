<?php

declare(strict_types=1);

namespace Drupal\gs_core\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_core\Mail\ResendMailer;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * From-address for Resend. The API key is never stored here.
 */
final class MailSettingsForm extends ConfigFormBase {

  public function __construct(
    $config_factory,
    $typed_config,
    private readonly ResendMailer $mailer,
  ) {
    parent::__construct($config_factory, $typed_config);
  }

  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('config.factory'),
      $container->get('config.typed'),
      $container->get('gs_core.mail'),
    );
  }

  public function getFormId(): string {
    return 'gs_core_mail_settings';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_core.mail'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_core.mail');
    $form['intro'] = ['#markup' => '<p class="gs-form-intro">' . $this->t('Transactional mail (receipts, cancel links, CRM and marketing) goes out through Resend.com. The API key is read from the RESEND_API_KEY environment variable or Fly secret only; it is never stored in Drupal. With no key, mail is logged and not sent.') . '</p>'];
    $form['status'] = [
      '#type' => 'item',
      '#title' => $this->t('Resend'),
      '#markup' => $this->mailer->isConfigured()
        ? $this->t('API key: present (RESEND_API_KEY). Sends are enabled.')
        : $this->t('API key: not set. Mail is disabled (logged only) until a key is added as the Fly secret RESEND_API_KEY. Do not create a key in chat. Lee already has a Resend account; add a key and verify the sending domain when going live.'),
    ];
    $form['from_name'] = ['#type' => 'textfield', '#title' => $this->t('From name'), '#default_value' => $c->get('from_name') ?: 'Global Status', '#maxlength' => 80, '#required' => TRUE];
    $form['from_email'] = ['#type' => 'email', '#title' => $this->t('From email'), '#default_value' => $c->get('from_email') ?: 'noreply@globalstatus.app', '#required' => TRUE,
      '#description' => $this->t('Must be on a domain verified in Resend before real mail will go out (for example the jimquessenberry or globalstatus sending domain). Until then, keep the key unset so nothing is sent.')];
    return parent::buildForm($form, $form_state);
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    $email = (string) $form_state->getValue('from_email');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
      $form_state->setErrorByName('from_email', $this->t('Enter a valid from email.'));
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->config('gs_core.mail')
      ->set('from_name', trim((string) $form_state->getValue('from_name')))
      ->set('from_email', trim((string) $form_state->getValue('from_email')))
      ->save();
    parent::submitForm($form, $form_state);
  }

}
