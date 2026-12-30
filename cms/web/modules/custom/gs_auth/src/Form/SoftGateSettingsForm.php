<?php

declare(strict_types=1);

namespace Drupal\gs_auth\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_auth\SoftGateEvaluator;
use Drupal\user\Entity\Role;

/**
 * Drupal admin form for wiki map-link soft-gate settings.
 */
final class SoftGateSettingsForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_auth_soft_gate_settings_form';
  }

  protected function getEditableConfigNames(): array {
    return [SoftGateEvaluator::CONFIG_NAME];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $raw = $this->config(SoftGateEvaluator::CONFIG_NAME)->getRawData();
    $cfg = is_array($raw) ? array_replace(SoftGateEvaluator::DEFAULTS, $raw) : SoftGateEvaluator::DEFAULTS;

    $form['intro'] = [
      '#markup' => '<p>Controls the dismissible Donate / Sign up prompt shown after a short delay when visitors follow wrapped wiki map links (<code>/go/wiki/{slug}</code> and <code>/go/map</code>). '
        . 'Manage per-role and per-account rules for individual layers at <a href="/admin/config/system/gs-soft-gate/layers">Layer access rules</a>.</p>',
    ];

    $form['enabled'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Enable soft gate on wiki map links'),
      '#default_value' => !empty($cfg['enabled']),
    ];

    $form['default_gate_anonymous'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Show soft gate to anonymous visitors on wrapped wiki links even for free layers'),
      '#default_value' => !empty($cfg['default_gate_anonymous']),
      '#description' => $this->t('Signed-in visitors are only prompted if a layer rule, gs_layer field_min_tier, or locked package denies them.'),
    ];

    $form['gate_all_globe_visits'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Also evaluate soft gate on direct /globe visits'),
      '#default_value' => !empty($cfg['gate_all_globe_visits']),
      '#description' => $this->t('Keep unchecked so landing-page and embedded visits stay prompt-free.'),
    ];

    $form['staging_proxy_all_domains'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Keep all 9 domain wiki links on staging CMS /globe'),
      '#default_value' => !empty($cfg['staging_proxy_all_domains']),
      '#description' => $this->t('On fly.dev staging hosts, redirects all 9 domain links to same-origin /globe with brand_preview so they pass through Drupal.'),
    ];

    $form['timing'] = ['#type' => 'fieldset', '#title' => $this->t('Timing & suppression')];
    $form['timing']['delay_seconds'] = [
      '#type' => 'number',
      '#title' => $this->t('Delay before showing modal (seconds)'),
      '#default_value' => (int) ($cfg['delay_seconds'] ?? 3),
      '#min' => 0,
      '#max' => 120,
      '#required' => TRUE,
    ];
    $form['timing']['cooldown_hours'] = [
      '#type' => 'number',
      '#title' => $this->t('Suppress repeat prompts after dismissal (hours)'),
      '#default_value' => (int) ($cfg['cooldown_hours'] ?? 24),
      '#min' => 0,
      '#max' => 720,
      '#required' => TRUE,
      '#description' => $this->t('0 means show again on each new wrapped wiki link visit.'),
    ];

    $form['copy'] = ['#type' => 'fieldset', '#title' => $this->t('Modal copy & links')];
    $form['copy']['heading'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Heading'),
      '#default_value' => (string) ($cfg['heading'] ?? ''),
      '#maxlength' => 200,
    ];
    $form['copy']['body'] = [
      '#type' => 'textarea',
      '#title' => $this->t('Body text'),
      '#default_value' => (string) ($cfg['body'] ?? ''),
      '#rows' => 3,
    ];
    $form['copy']['donate_label'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Donate button label'),
      '#default_value' => (string) ($cfg['donate_label'] ?? 'Donate'),
    ];
    $form['copy']['donate_url'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Donate URL'),
      '#default_value' => (string) ($cfg['donate_url'] ?? ''),
      '#description' => $this->t('Leave blank to hide Donate (no default donation destination is configured). Accepts an https:// URL or a relative /path.'),
    ];
    $form['copy']['signup_label'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Sign up button label'),
      '#default_value' => (string) ($cfg['signup_label'] ?? 'Sign up free'),
    ];
    $form['copy']['signup_url'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Sign up URL'),
      '#default_value' => (string) ($cfg['signup_url'] ?? '/user/register'),
    ];
    $form['copy']['signin_label'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Sign in button label'),
      '#default_value' => (string) ($cfg['signin_label'] ?? 'Sign in'),
    ];
    $form['copy']['signin_url'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Sign in URL'),
      '#default_value' => (string) ($cfg['signin_url'] ?? '/user/login'),
    ];
    $form['copy']['pricing_label'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Plans button label (shown when Donate URL is blank)'),
      '#default_value' => (string) ($cfg['pricing_label'] ?? 'See plans'),
    ];
    $form['copy']['pricing_url'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Plans URL'),
      '#default_value' => (string) ($cfg['pricing_url'] ?? '/pricing'),
    ];
    $form['copy']['dismiss_label'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Dismiss button label'),
      '#default_value' => (string) ($cfg['dismiss_label'] ?? 'Keep using map'),
    ];

    $roleOptions = [];
    foreach (Role::loadMultiple() as $rid => $role) {
      if ($rid !== 'anonymous') {
        $roleOptions[$rid] = $role->label() . ' (' . $rid . ')';
      }
    }
    $domainOptions = array_combine(SoftGateEvaluator::ALL_DOMAINS, SoftGateEvaluator::ALL_DOMAINS);

    $form['exemptions'] = ['#type' => 'fieldset', '#title' => $this->t('Exemptions')];
    $form['exemptions']['exempt_roles'] = [
      '#type' => 'checkboxes',
      '#title' => $this->t('Exempt roles'),
      '#options' => $roleOptions,
      '#default_value' => (array) ($cfg['exempt_roles'] ?? ['gs_member', 'gs_partner', 'administrator']),
      '#description' => $this->t('Visitors with any checked role skip the soft gate unless an explicit per-layer deny rule applies.'),
    ];
    $form['exemptions']['exempt_uids'] = [
      '#type' => 'textfield',
      '#title' => $this->t('Exempt account UIDs'),
      '#default_value' => implode(', ', array_map('intval', (array) ($cfg['exempt_uids'] ?? []))),
      '#description' => $this->t('Comma-separated Drupal user IDs that always skip the soft gate.'),
    ];
    $form['exemptions']['exempt_domains'] = [
      '#type' => 'checkboxes',
      '#title' => $this->t('Exempt domains'),
      '#options' => $domainOptions,
      '#default_value' => (array) ($cfg['exempt_domains'] ?? []),
    ];
    $form['exemptions']['exempt_layers'] = [
      '#type' => 'textarea',
      '#title' => $this->t('Exempt layer keys (one per line, trailing * supported)'),
      '#default_value' => implode("\n", (array) ($cfg['exempt_layers'] ?? [])),
      '#rows' => 4,
    ];

    return parent::buildForm($form, $form_state);
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    foreach (['donate_url', 'signup_url', 'signin_url', 'pricing_url'] as $field) {
      $val = trim((string) $form_state->getValue($field));
      if ($val !== '' && SoftGateEvaluator::safeCtaUrl($val) === '') {
        $form_state->setErrorByName($field, $this->t('URL must be empty, a relative /path, or an https:// URL.'));
      }
    }
    parent::validateForm($form, $form_state);
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $uids = [];
    foreach (preg_split('/[\s,]+/', trim((string) $form_state->getValue('exempt_uids'))) ?: [] as $part) {
      if (ctype_digit($part) && (int) $part > 0) {
        $uids[(int) $part] = (int) $part;
      }
    }
    $layers = [];
    foreach (preg_split('/\r?\n/', (string) $form_state->getValue('exempt_layers')) ?: [] as $line) {
      $line = trim($line);
      if ($line !== '' && preg_match('/^[a-z0-9:._\-*]{1,100}$/i', $line)) {
        $layers[$line] = $line;
      }
    }
    $exemptRoles = array_values(array_filter((array) $form_state->getValue('exempt_roles')));
    $exemptDomains = array_values(array_filter((array) $form_state->getValue('exempt_domains')));

    $this->config(SoftGateEvaluator::CONFIG_NAME)
      ->set('enabled', (bool) $form_state->getValue('enabled'))
      ->set('default_gate_anonymous', (bool) $form_state->getValue('default_gate_anonymous'))
      ->set('gate_all_globe_visits', (bool) $form_state->getValue('gate_all_globe_visits'))
      ->set('staging_proxy_all_domains', (bool) $form_state->getValue('staging_proxy_all_domains'))
      ->set('delay_seconds', max(0, min(120, (int) $form_state->getValue('delay_seconds'))))
      ->set('cooldown_hours', max(0, min(720, (int) $form_state->getValue('cooldown_hours'))))
      ->set('heading', trim((string) $form_state->getValue('heading')))
      ->set('body', trim((string) $form_state->getValue('body')))
      ->set('donate_label', trim((string) $form_state->getValue('donate_label')))
      ->set('donate_url', trim((string) $form_state->getValue('donate_url')))
      ->set('signup_label', trim((string) $form_state->getValue('signup_label')))
      ->set('signup_url', trim((string) $form_state->getValue('signup_url')))
      ->set('signin_label', trim((string) $form_state->getValue('signin_label')))
      ->set('signin_url', trim((string) $form_state->getValue('signin_url')))
      ->set('pricing_label', trim((string) $form_state->getValue('pricing_label')))
      ->set('pricing_url', trim((string) $form_state->getValue('pricing_url')))
      ->set('dismiss_label', trim((string) $form_state->getValue('dismiss_label')))
      ->set('exempt_roles', $exemptRoles)
      ->set('exempt_uids', array_values($uids))
      ->set('exempt_domains', $exemptDomains)
      ->set('exempt_layers', array_values($layers))
      ->save();

    parent::submitForm($form, $form_state);
  }

}
