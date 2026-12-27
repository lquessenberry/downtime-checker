<?php

declare(strict_types=1);

namespace Drupal\gs_explore\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_explore\ContentStore;
use Drupal\gs_explore\Guardrails;

/**
 * Polished admin UI for campaign copy and the staging flag override.
 */
final class ExploreAdminForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_explore_admin';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_explore.settings', 'gs_explore.content'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $form['#attached']['library'][] = 'gs_explore/admin';
    $store = new ContentStore($this->configFactory, \Drupal::service('extension.list.module'));
    $data = $store->all();
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $flag = getenv('GS_EXPLORE_ENABLED') ?: '(unset)';
    $form['status'] = [
      '#type' => 'markup',
      '#markup' => '<div class="gsx-admin-hero"><h2>Explore campaigns</h2><p>Public pages stay off until <code>GS_EXPLORE_ENABLED=1</code>. Current env: <strong>' . htmlspecialchars((string) $flag, ENT_QUOTES) . '</strong>. Live brand hosts stay unchanged while this flag is off.</p></div>',
    ];
    $form['enabled_override'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Force campaign pages on for this CMS (staging review)'),
      '#default_value' => (bool) $this->config('gs_explore.settings')->get('enabled_override'),
      '#description' => $this->t('Leave off on live domains. Staging can also set GS_EXPLORE_ENABLED=1.'),
    ];
    $hub = (array) ($data['hub'] ?? []);
    $form['hub'] = [
      '#type' => 'details',
      '#title' => $this->t('Hub'),
      '#open' => TRUE,
      '#tree' => TRUE,
    ];
    foreach (['headline', 'subhead', 'seo_title', 'meta', 'cta_primary', 'cta_secondary'] as $key) {
      $form['hub'][$key] = [
        '#type' => $key === 'subhead' || $key === 'meta' ? 'textarea' : 'textfield',
        '#title' => $key,
        '#default_value' => (string) ($hub[$key] ?? ''),
      ];
    }
    $form['json'] = [
      '#type' => 'textarea',
      '#title' => $this->t('Full campaign JSON (tours, quiz, articles, QuietEarth)'),
      '#default_value' => $json,
      '#rows' => 28,
      '#description' => $this->t('Editors can change any visitor-facing string here. Saving writes Drupal config; Reset restores the seed.'),
    ];
    $form['reset'] = [
      '#type' => 'checkbox',
      '#title' => $this->t('Reset copy to the shipped seed'),
    ];
    $form['links'] = [
      '#markup' => '<p class="gsx-admin-links"><a href="/explore">Hub</a> · <a href="/explore/quiz">Quiz</a> · <a href="/terminal">QuietEarth terminal</a> · <a href="/articles">Articles</a></p>',
    ];
    return parent::buildForm($form, $form_state);
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    if ($form_state->getValue('reset')) {
      return;
    }
    $json = (string) $form_state->getValue('json');
    $data = json_decode($json, TRUE);
    if (!is_array($data)) {
      $form_state->setErrorByName('json', $this->t('Campaign JSON must be valid.'));
      return;
    }
    $issues = Guardrails::issues($json);
    if ($issues) {
      $form_state->setErrorByName('json', $this->t('Copy failed a campaign guardrail: @i', ['@i' => implode(', ', $issues)]));
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->config('gs_explore.settings')->set('enabled_override', (bool) $form_state->getValue('enabled_override'))->save();
    $store = new ContentStore($this->configFactory, \Drupal::service('extension.list.module'));
    if ($form_state->getValue('reset')) {
      $store->resetToSeed();
    }
    else {
      $data = json_decode((string) $form_state->getValue('json'), TRUE);
      $hub = (array) $form_state->getValue('hub');
      $data['hub'] = array_merge((array) ($data['hub'] ?? []), $hub);
      $store->saveJson(json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?: '{}');
    }
    parent::submitForm($form, $form_state);
  }

}
