<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;

/**
 * Domains, competitors, properties and switches. No credentials here: those
 * live in environment variables or settings.php.
 */
final class SettingsForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_seo_settings';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_seo.settings'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_seo.settings');
    $lines = static fn ($v) => implode("\n", (array) $v);
    $form['own_domains'] = ['#type' => 'textarea', '#title' => $this->t('Our domains'), '#description' => $this->t('One host per line, e.g. globalstatus.app. The crawler only audits these.'), '#default_value' => $lines($c->get('own_domains'))];
    $form['competitors'] = ['#type' => 'textarea', '#title' => $this->t('Competitor domains'), '#default_value' => $lines($c->get('competitors'))];
    $form['gsc_sites'] = ['#type' => 'textarea', '#title' => $this->t('Search Console properties'), '#description' => $this->t('sc-domain:globalstatus.app for domain properties.'), '#default_value' => $lines($c->get('gsc_sites'))];
    $form['bing_sites'] = ['#type' => 'textarea', '#title' => $this->t('Bing Webmaster sites'), '#description' => $this->t('https://globalstatus.app/'), '#default_value' => $lines($c->get('bing_sites'))];
    $form['cron_enabled'] = ['#type' => 'checkbox', '#title' => $this->t('Daily rank sync and metrics snapshot on cron'), '#default_value' => (bool) $c->get('cron_enabled')];
    $form['first_party_analytics'] = ['#type' => 'checkbox', '#title' => $this->t('Cookieless first-party pageview counter'), '#description' => $this->t('Stores day, path, referrer host and utm_source only. No IPs, cookies or IDs.'), '#default_value' => (bool) $c->get('first_party_analytics')];
    $form['crawl_delay'] = ['#type' => 'number', '#step' => 0.1, '#min' => 0.2, '#title' => $this->t('Seconds between requests to one host'), '#default_value' => $c->get('crawl_delay')];
    $form['max_pages'] = ['#type' => 'number', '#min' => 1, '#max' => 5000, '#title' => $this->t('Audit page cap'), '#default_value' => $c->get('max_pages')];
    $form['autocomplete_engines'] = ['#type' => 'checkboxes', '#title' => $this->t('Autocomplete engines'), '#options' => array_combine($o = ['google', 'bing', 'youtube', 'duckduckgo', 'wikipedia', 'amazon'], $o), '#default_value' => (array) $c->get('autocomplete_engines')];
    $form['contact_url'] = ['#type' => 'url', '#title' => $this->t('Contact URL in the crawler user agent'), '#default_value' => $c->get('contact_url')];
    return parent::buildForm($form, $form_state);
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $split = static fn ($v) => array_values(array_filter(array_map(static fn ($l) => trim(mb_strtolower((string) $l)), preg_split('/[\r\n,]+/', (string) $v) ?: [])));
    $this->config('gs_seo.settings')
      ->set('own_domains', array_map(static fn ($d) => preg_replace('#^https?://|/.*$#', '', $d), $split($form_state->getValue('own_domains'))))
      ->set('competitors', array_map(static fn ($d) => preg_replace('#^https?://|/.*$#', '', $d), $split($form_state->getValue('competitors'))))
      ->set('gsc_sites', $split($form_state->getValue('gsc_sites')))
      ->set('bing_sites', $split($form_state->getValue('bing_sites')))
      ->set('cron_enabled', (bool) $form_state->getValue('cron_enabled'))
      ->set('first_party_analytics', (bool) $form_state->getValue('first_party_analytics'))
      ->set('crawl_delay', (float) $form_state->getValue('crawl_delay'))
      ->set('max_pages', (int) $form_state->getValue('max_pages'))
      ->set('autocomplete_engines', array_values(array_filter((array) $form_state->getValue('autocomplete_engines'))))
      ->set('contact_url', (string) $form_state->getValue('contact_url'))
      ->save();
    parent::submitForm($form, $form_state);
  }

}
