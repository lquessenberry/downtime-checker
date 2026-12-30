<?php

declare(strict_types=1);

namespace Drupal\gs_crm\Form;

use Drupal\Core\Flood\FloodInterface;
use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_crm\Crm;
use Drupal\gs_support\Form\SupportRequestForm;
use Drupal\gs_support\Markdown;
use Drupal\node\NodeInterface;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Public inbound form at /go/{slug}, defined by a gs_inbound_form node.
 */
final class InboundForm extends FormBase {

  public const FLOOD = 'gs_crm.inbound';

  public function __construct(
    private readonly Crm $crm,
    private readonly FloodInterface $flood,
    private readonly Markdown $markdown,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_crm.crm'), $container->get('flood'), $container->get('gs_support.markdown'));
  }

  public function getFormId(): string {
    return 'gs_crm_inbound';
  }

  public static function definition(string $slug): NodeInterface {
    $n = \Drupal::service('gs_crm.crm')->findOne('gs_inbound_form', 'field_machine_name', $slug);
    if (!$n || !$n->isPublished() || ($n->get('field_status')->value ?: 'active') !== 'active') {
      throw new NotFoundHttpException();
    }
    return $n;
  }

  public static function title(string $slug): string {
    return self::definition($slug)->label();
  }

  public function buildForm(array $form, FormStateInterface $form_state, string $slug = ''): array {
    $def = self::definition($slug);
    $form_state->set('definition', $def->id());
    $req = $this->getRequest();
    $form['#attributes']['class'][] = 'gs-portal-form';
    $form['#attached']['library'][] = 'gs_support/portal';
    $form['#cache']['max-age'] = 0;
    if (!$def->get('field_body_md')->isEmpty()) {
      $form['intro'] = ['#markup' => $this->markdown->toHtml((string) $def->get('field_body_md')->value)];
    }
    $form['email'] = ['#type' => 'email', '#title' => $this->t('Email'), '#required' => TRUE, '#maxlength' => 254];
    $form['name'] = ['#type' => 'textfield', '#title' => $this->t('Name'), '#maxlength' => 120];
    if ($def->get('field_ask_company')->value) {
      $form['company'] = ['#type' => 'textfield', '#title' => $this->t('Organization'), '#maxlength' => 200];
    }
    $form['consent'] = ['#type' => 'checkbox', '#title' => (string) $def->get('field_consent_text')->value];
    $form['website'] = ['#type' => 'textfield', '#title' => $this->t('Leave this empty'), '#attributes' => ['autocomplete' => 'off', 'tabindex' => '-1'],
      '#wrapper_attributes' => ['class' => ['visually-hidden'], 'aria-hidden' => 'true']];
    // UTM tags and the referring host ride along in the form (no IP, no full URL).
    foreach (Crm::UTM as $k) {
      $form[$k] = ['#type' => 'hidden', '#value' => (string) $req->query->get($k, $form_state->getUserInput()[$k] ?? '')];
    }
    $form['ref_host'] = ['#type' => 'hidden', '#value' => Crm::referrerHost($req->headers->get('referer')) ?: ($form_state->getUserInput()['ref_host'] ?? '')];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $this->t('Send')]];
    return $form;
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    if (trim((string) $form_state->getValue('website')) !== '') {
      $form_state->setErrorByName('website', $this->t('Your request could not be sent.'));
      return;
    }
    if (!$this->flood->isAllowed(self::FLOOD, 10, 3600, SupportRequestForm::floodId($this->getRequest()->getClientIp()))) {
      $form_state->setErrorByName('', $this->t('Too many sign-ups from here in the last hour. Please try again later.'));
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->flood->register(self::FLOOD, 3600, SupportRequestForm::floodId($this->getRequest()->getClientIp()));
    $def = $this->entityTypeManagerService()->getStorage('node')->load($form_state->get('definition'));
    $v = $form_state->getValues();
    $email = Crm::normalizeEmail((string) $v['email']);
    $org = $this->crm->organizationFor($email, trim((string) ($v['company'] ?? '')));
    $contact = $this->crm->upsertContact($email, [
      'name' => trim((string) ($v['name'] ?? '')),
      'organization' => $org,
      'lifecycle' => (string) ($def->get('field_lifecycle')->value ?: 'subscriber'),
      'consent' => !empty($v['consent']),
      'consent_source' => 'form:' . $def->get('field_machine_name')->value . ' "' . mb_substr((string) $def->get('field_consent_text')->value, 0, 180) . '"',
    ]);
    $utm = [];
    foreach (Crm::UTM as $k) {
      $utm[$k] = (string) $form_state->getValue($k, '');
    }
    $campaign = $def->get('field_campaign')->entity;
    $this->crm->touch('form', $contact, $utm, [
      'campaign' => $campaign,
      'path' => '/go/' . $def->get('field_machine_name')->value,
      'referer' => ($h = (string) $form_state->getValue('ref_host', '')) !== '' ? 'https://' . $h . '/' : NULL,
    ]);
    $thanks = (string) $def->get('field_thanks_md')->value;
    $this->messenger()->addStatus($thanks !== '' ? $this->markdown->toHtml($thanks) : $this->t('Thanks!'));
    $form_state->setRedirect('gs_crm.inbound', ['slug' => $def->get('field_machine_name')->value]);
  }

  private function entityTypeManagerService() {
    return \Drupal::entityTypeManager();
  }

}
