<?php

declare(strict_types=1);

namespace Drupal\gs_app_data\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Url;

/**
 * Bottom ticker: on/off, label, speed and what the app adds by itself.
 *
 * The messages are Ticker message items on App data. Exported in ticker.json.
 */
final class TickerSettingsForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_app_data_ticker';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_app_data.ticker'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_app_data.ticker');
    $form['#attributes']['class'][] = 'gs-ticker-settings';
    $form['intro'] = ['#markup' => '<p class="gs-form-intro">' . $this->t('The ticker that scrolls along the bottom of the map. Write messages on <a href=":list">App data</a> (type Ticker message); set here whether the ticker shows, how fast it moves and what the app adds on its own. Changes ship in ticker.json with the next export.', [
      ':list' => Url::fromUserInput('/admin/content/app-data', ['query' => ['type' => 'gs_ticker_item']])->toString(),
    ]) . '</p>'];
    $form['enabled'] = ['#type' => 'checkbox', '#title' => $this->t('Show the ticker'), '#default_value' => (bool) ($c->get('enabled') ?? TRUE),
      '#description' => $this->t('Untick to hide the ticker everywhere without deleting any messages.')];
    $form['label'] = ['#type' => 'textfield', '#title' => $this->t('Label'), '#maxlength' => 16, '#default_value' => $c->get('label') ?? 'LIVE',
      '#description' => $this->t('Short tag at the left end of the ticker.')];
    $form['speed'] = ['#type' => 'number', '#title' => $this->t('Speed (pixels per second)'), '#min' => 10, '#max' => 400, '#default_value' => (int) ($c->get('speed') ?? 60),
      '#description' => $this->t('How fast the text moves. 60 is easy to read on a phone.')];
    $form['max_items'] = ['#type' => 'number', '#title' => $this->t('Most messages at once'), '#min' => 1, '#max' => 50, '#default_value' => (int) ($c->get('max_items') ?? 12),
      '#description' => $this->t('Written messages come first (by Order), then what the app adds.')];
    $form['separator'] = ['#type' => 'textfield', '#title' => $this->t('Separator'), '#maxlength' => 8, '#size' => 8, '#default_value' => $c->get('separator') ?? ' • ',
      '#description' => $this->t('Shown between messages.')];
    $form['auto'] = ['#type' => 'details', '#title' => $this->t('Added by the app'), '#open' => TRUE,
      '#description' => $this->t('Messages the app writes from live data. They use the layer names and counts from the Layer panel settings.')];
    $form['auto']['auto_offline_feeds'] = ['#type' => 'checkbox', '#title' => $this->t('Feeds that are offline'), '#default_value' => (bool) ($c->get('auto_offline_feeds') ?? TRUE),
      '#description' => $this->t('For example "US WEATHER ALERTS offline, retrying".')];
    $form['auto']['auto_counts'] = ['#type' => 'checkbox', '#title' => $this->t('Online / offline tallies'), '#default_value' => (bool) ($c->get('auto_counts') ?? TRUE),
      '#description' => $this->t('For example "Mesh nodes: 812 online, 140 offline".')];
    $form['auto']['auto_alerts'] = ['#type' => 'checkbox', '#title' => $this->t('New alerts'), '#default_value' => (bool) ($c->get('auto_alerts') ?? TRUE),
      '#description' => $this->t('New items in alert categories that are on by default.')];
    return parent::buildForm($form, $form_state);
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    if (preg_match('/osint/i', (string) $form_state->getValue('label'))) {
      $form_state->setErrorByName('label', $this->t('Use plain words, not intelligence-agency jargon.'));
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $clean = static fn ($v): string => trim(strip_tags((string) $v));
    $this->config('gs_app_data.ticker')
      ->set('enabled', (bool) $form_state->getValue('enabled'))
      ->set('label', $clean($form_state->getValue('label')))
      ->set('speed', max(10, min(400, (int) $form_state->getValue('speed'))))
      ->set('max_items', max(1, min(50, (int) $form_state->getValue('max_items'))))
      ->set('separator', strip_tags((string) $form_state->getValue('separator')) ?: ' • ')
      ->set('auto_offline_feeds', (bool) $form_state->getValue('auto_offline_feeds'))
      ->set('auto_counts', (bool) $form_state->getValue('auto_counts'))
      ->set('auto_alerts', (bool) $form_state->getValue('auto_alerts'))
      ->save();
    \Drupal::service('gs_core.export_scheduler')->markDirty();
    parent::submitForm($form, $form_state);
  }

}
