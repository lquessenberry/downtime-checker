<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_ads\AdsGate;

/**
 * Ad gate, publisher id, slots, consent, exclusions and owner details.
 */
final class SettingsForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_ads_settings';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_ads.settings'];
  }

  /** @return list<string> */
  private static function lines(string $text): array {
    return array_values(array_filter(array_map('trim', preg_split('/\R/', $text) ?: [])));
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_ads.settings');
    $gate = \Drupal::service('gs_ads.gate');
    $env = getenv(AdsGate::ENV_ENABLED);
    $form['status'] = ['#type' => 'item', '#title' => $this->t('Current state'), '#markup' => $this->t('Ads are <strong>@s</strong>. GS_ADS_ENABLED is "@e" (must be "1"). Publisher id in use: @p. Consent gate: @c.', [
      '@s' => $gate->enabled() ? 'ON' : 'OFF', '@e' => $env === FALSE ? 'unset' : $env, '@p' => $gate->publisherId() ?: 'none', '@c' => $gate->consentReady('/tools') ? 'ready' : 'not ready, so no ad script loads',
    ])];
    $form['todo'] = ['#type' => 'details', '#title' => $this->t('Owner to-dos'), '#open' => TRUE];
    $form['todo']['list'] = ['#theme' => 'item_list', '#items' => (array) $c->get('todo')];
    $form['todo']['todo_text'] = ['#type' => 'textarea', '#title' => $this->t('To-dos (admin only, never shown publicly)'), '#default_value' => implode("\n", (array) $c->get('todo')), '#rows' => 5];
    $form['ads_enabled'] = ['#type' => 'checkbox', '#title' => $this->t('Show ads'), '#default_value' => $c->get('ads_enabled'), '#description' => $this->t('Also needs the environment variable GS_ADS_ENABLED=1, a publisher id, slot ids and a ready consent message. Paying Members never see ads.')];
    $form['publisher_id'] = ['#type' => 'textfield', '#title' => $this->t('AdSense publisher id'), '#default_value' => $c->get('publisher_id'), '#maxlength' => 40, '#description' => $this->t('Like pub-1234567890123456. GS_ADSENSE_PUBLISHER_ID overrides it. Also drives /ads.txt.')];
    $form['consent_mode'] = ['#type' => 'select', '#title' => $this->t('Consent'), '#options' => ['none' => $this->t('Not set up: never load ads'), 'google_cmp' => $this->t('Google certified CMP published in AdSense Privacy & messaging (TCF v2.3 + US states)'), 'custom_cmp' => $this->t('Another certified CMP (a module must implement hook_gs_ads_consent_alter)')], '#default_value' => $c->get('consent_mode') ?: 'none'];
    $form['slots'] = ['#type' => 'details', '#title' => $this->t('Manual ad slots (fixed height, no Auto ads)'), '#open' => TRUE, '#tree' => TRUE];
    $slots = (array) $c->get('slots');
    foreach (AdsGate::SLOTS as $s) {
      $form['slots'][$s]['slot_id'] = ['#type' => 'textfield', '#title' => $this->t('@s slot id', ['@s' => ucfirst($s)]), '#default_value' => $slots[$s]['slot_id'] ?? '', '#size' => 20];
      $form['slots'][$s]['height'] = ['#type' => 'number', '#title' => $this->t('@s reserved height (px)', ['@s' => ucfirst($s)]), '#default_value' => $slots[$s]['height'] ?? 250, '#min' => 50, '#max' => 600];
    }
    $form['allow_history_demos'] = ['#type' => 'checkbox', '#title' => $this->t('Allow ads on /demo/history-* pages'), '#default_value' => $c->get('allow_history_demos'), '#description' => $this->t('Off by default: casualty-heavy history. Nuclear and memorial pages stay excluded regardless.')];
    $form['allow_paths'] = ['#type' => 'textarea', '#title' => $this->t('Allowed paths'), '#default_value' => implode("\n", (array) $c->get('allow_paths')), '#rows' => 4];
    $form['exclude_paths'] = ['#type' => 'textarea', '#title' => $this->t('Excluded paths'), '#default_value' => implode("\n", (array) $c->get('exclude_paths')), '#rows' => 8];
    $form['sensitive_words'] = ['#type' => 'textarea', '#title' => $this->t('Sensitive words'), '#default_value' => implode("\n", (array) $c->get('sensitive_words')), '#rows' => 6, '#description' => $this->t('A page whose path contains one of these words never shows ads.')];
    $form['owner'] = ['#type' => 'details', '#title' => $this->t('Who runs the site (used on legal pages)'), '#open' => TRUE];
    $form['owner']['site_name'] = ['#type' => 'textfield', '#title' => $this->t('Site name'), '#default_value' => $c->get('site_name')];
    $form['owner']['contact_email'] = ['#type' => 'email', '#title' => $this->t('Public contact email'), '#default_value' => $c->get('contact_email')];
    $form['owner']['contact_email_confirmed'] = ['#type' => 'checkbox', '#title' => $this->t('This email is real and monitored'), '#default_value' => $c->get('contact_email_confirmed')];
    $form['owner']['legal_entity_name'] = ['#type' => 'textfield', '#title' => $this->t('Legal entity name'), '#default_value' => $c->get('legal_entity_name'), '#description' => $this->t('Blank: pages use the site name.')];
    $form['owner']['postal_address'] = ['#type' => 'textfield', '#title' => $this->t('Postal address (optional)'), '#default_value' => $c->get('postal_address'), '#description' => $this->t('Blank: no address is shown. Never a home address unless you want it public.')];
    return parent::buildForm($form, $form_state);
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    $p = trim((string) $form_state->getValue('publisher_id'));
    if ($p !== '' && AdsGate::normalizePublisher($p) === '') {
      $form_state->setErrorByName('publisher_id', $this->t('A publisher id looks like pub-1234567890123456.'));
    }
    parent::validateForm($form, $form_state);
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $slots = [];
    foreach (AdsGate::SLOTS as $s) {
      $slots[$s] = ['slot_id' => preg_replace('/\D/', '', (string) $form_state->getValue(['slots', $s, 'slot_id'])), 'height' => (int) $form_state->getValue(['slots', $s, 'height'])];
    }
    $this->config('gs_ads.settings')
      ->set('ads_enabled', (bool) $form_state->getValue('ads_enabled'))
      ->set('publisher_id', AdsGate::normalizePublisher((string) $form_state->getValue('publisher_id')))
      ->set('consent_mode', (string) $form_state->getValue('consent_mode'))
      ->set('slots', $slots)
      ->set('allow_history_demos', (bool) $form_state->getValue('allow_history_demos'))
      ->set('allow_paths', self::lines((string) $form_state->getValue('allow_paths')))
      ->set('exclude_paths', self::lines((string) $form_state->getValue('exclude_paths')))
      ->set('sensitive_words', array_map('strtolower', self::lines((string) $form_state->getValue('sensitive_words'))))
      ->set('site_name', trim((string) $form_state->getValue('site_name')))
      ->set('contact_email', trim((string) $form_state->getValue('contact_email')))
      ->set('contact_email_confirmed', (bool) $form_state->getValue('contact_email_confirmed'))
      ->set('legal_entity_name', trim((string) $form_state->getValue('legal_entity_name')))
      ->set('postal_address', trim((string) $form_state->getValue('postal_address')))
      ->set('todo', self::lines((string) $form_state->getValue('todo_text')))
      ->save();
    parent::submitForm($form, $form_state);
  }

}
