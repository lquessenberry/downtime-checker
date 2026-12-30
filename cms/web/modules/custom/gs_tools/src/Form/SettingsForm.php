<?php

declare(strict_types=1);

namespace Drupal\gs_tools\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;

/**
 * Index text, public hosts, AI crawlers and ad slots.
 */
final class SettingsForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_tools_settings';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_tools.settings'];
  }

  /**
   * @return list<string>
   */
  private static function split(string $text): array {
    return array_values(array_filter(array_map('trim', preg_split('/\R/', $text) ?: [])));
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_tools.settings');
    $form['index_title'] = ['#type' => 'textfield', '#title' => $this->t('Tools page heading'), '#default_value' => $c->get('index_title'), '#required' => TRUE, '#maxlength' => 120];
    $form['index_intro'] = ['#type' => 'textarea', '#title' => $this->t('Tools page introduction'), '#default_value' => $c->get('index_intro'), '#rows' => 3];
    $form['index_seo_title'] = ['#type' => 'textfield', '#title' => $this->t('Tools page search title'), '#default_value' => $c->get('index_seo_title'), '#maxlength' => 120];
    $form['index_seo_description'] = ['#type' => 'textfield', '#title' => $this->t('Tools page search description'), '#default_value' => $c->get('index_seo_description'), '#maxlength' => 160, '#description' => $this->t('Under 160 characters.')];
    $form['public_hosts'] = [
      '#type' => 'textarea', '#title' => $this->t('Public site hosts'), '#rows' => 3,
      '#default_value' => implode("\n", (array) $c->get('public_hosts')),
      '#description' => $this->t('One host per line. Only these hosts get an open robots.txt; every other host (staging, previews) tells crawlers to stay out.'),
    ];
    $form['ai_crawlers'] = [
      '#type' => 'textarea', '#title' => $this->t('AI search crawlers to welcome'), '#rows' => 6,
      '#default_value' => implode("\n", (array) $c->get('ai_crawlers')),
      '#description' => $this->t('One user-agent name per line. They are allowed on the public pages in robots.txt. Remove a name to stop naming it (the general rule for all crawlers still applies).'),
    ];
    $form['ads_enabled'] = ['#type' => 'checkbox', '#title' => $this->t('Show ad slots'), '#default_value' => $c->get('ads_enabled'), '#description' => $this->t('Legacy switch. With the gs_ads module on, ads are decided only at /admin/config/system/gs-ads (off by default) and this setting is ignored.')];
    $form['ad_client'] = ['#type' => 'textfield', '#title' => $this->t('Ad network publisher id'), '#default_value' => $c->get('ad_client'), '#maxlength' => 80];
    return parent::buildForm($form, $form_state);
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $this->config('gs_tools.settings')
      ->set('index_title', trim((string) $form_state->getValue('index_title')))
      ->set('index_intro', trim((string) $form_state->getValue('index_intro')))
      ->set('index_seo_title', trim((string) $form_state->getValue('index_seo_title')))
      ->set('index_seo_description', trim((string) $form_state->getValue('index_seo_description')))
      ->set('public_hosts', self::split((string) $form_state->getValue('public_hosts')))
      ->set('ai_crawlers', self::split((string) $form_state->getValue('ai_crawlers')))
      ->set('ads_enabled', (bool) $form_state->getValue('ads_enabled'))
      ->set('ad_client', trim((string) $form_state->getValue('ad_client')))
      ->save();
    parent::submitForm($form, $form_state);
  }

}
