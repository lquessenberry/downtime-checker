<?php

declare(strict_types=1);

namespace Drupal\gs_app_data\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Url;

/**
 * Layer panel: counts, online/offline tallies and the published update schedule.
 *
 * Per-layer settings (live or static, count source, count when off) are on
 * each layer's form and in bulk from the Layers list. Exported in layer-status.json.
 */
final class LayerPanelSettingsForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_app_data_layer_panel';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_app_data.layer_panel'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_app_data.layer_panel');
    $form['#attributes']['class'][] = 'gs-layer-panel-settings';
    $form['intro'] = ['#markup' => '<p class="gs-form-intro">' . $this->t('How the layer panel shows counts and how often live feeds say they update. Each layer has its own Live or static, count and schedule fields; change many at once from the <a href=":layers">Layers</a> list (tick layers, then "Layers: move to a group…"). Changes ship in layer-status.json with the next export.', [
      ':layers' => Url::fromUserInput('/admin/content/layers')->toString(),
    ]) . '</p>'];
    $form['counts'] = ['#type' => 'details', '#title' => $this->t('Counts'), '#open' => TRUE];
    $form['counts']['show_counts'] = ['#type' => 'checkbox', '#title' => $this->t('Show a count next to each layer'), '#default_value' => (bool) ($c->get('show_counts') ?? TRUE),
      '#description' => $this->t('Turns every count in the panel on or off.')];
    $form['counts']['count_when_off_default'] = ['#type' => 'checkbox', '#title' => $this->t('Keep counts visible when a layer is off'), '#default_value' => (bool) ($c->get('count_when_off_default') ?? TRUE),
      '#description' => $this->t('Used for layers that do not set "Show count when off" themselves.')];
    $form['counts']['default_count_label'] = ['#type' => 'textfield', '#title' => $this->t('Default count label'), '#maxlength' => 32, '#default_value' => $c->get('default_count_label') ?? 'items',
      '#description' => $this->t('Word after the number when a layer has no label of its own.')];
    $form['counts']['tally_online_label'] = ['#type' => 'textfield', '#title' => $this->t('Online label'), '#maxlength' => 32, '#default_value' => $c->get('tally_online_label') ?? 'online',
      '#description' => $this->t('Shown with the number of items reporting now, on layers with the online / offline tally.')];
    $form['counts']['tally_offline_label'] = ['#type' => 'textfield', '#title' => $this->t('Offline label'), '#maxlength' => 32, '#default_value' => $c->get('tally_offline_label') ?? 'offline',
      '#description' => $this->t('Shown with the number of items not reporting.')];

    $rows = $form_state->get('rows');
    $schedule = array_values((array) ($c->get('schedule') ?? []));
    if ($rows === NULL) {
      $rows = count($schedule) + 1;
      $form_state->set('rows', $rows);
    }
    $form['schedule'] = ['#type' => 'details', '#title' => $this->t('Update schedule'), '#open' => TRUE,
      '#description' => $this->t('What visitors are told about how fresh each live feed is ("updated every 3 min"). This does not change the server jobs: those are on <a href=":jobs">Wiring</a> and can never poll faster than every 5 minutes.', [
        ':jobs' => Url::fromUserInput('/admin/content/wiring')->toString(),
      ])];
    $form['schedule']['rows'] = ['#type' => 'table', '#tree' => TRUE, '#header' => [$this->t('Key'), $this->t('Name'), $this->t('Every (seconds)'), $this->t('Layers (keys, comma separated)'), $this->t('Note')],
      '#attributes' => ['class' => ['gs-schedule-table']]];
    for ($i = 0; $i < $rows; $i++) {
      $r = $schedule[$i] ?? [];
      $form['schedule']['rows'][$i] = [
        'key' => ['#type' => 'textfield', '#title' => $this->t('Key'), '#title_display' => 'invisible', '#size' => 16, '#maxlength' => 64, '#default_value' => $r['key'] ?? ''],
        'label' => ['#type' => 'textfield', '#title' => $this->t('Name'), '#title_display' => 'invisible', '#size' => 24, '#maxlength' => 80, '#default_value' => $r['label'] ?? ''],
        'seconds' => ['#type' => 'number', '#title' => $this->t('Every (seconds)'), '#title_display' => 'invisible', '#min' => 1, '#max' => 604800, '#default_value' => $r['seconds'] ?? ''],
        'layers' => ['#type' => 'textfield', '#title' => $this->t('Layers'), '#title_display' => 'invisible', '#size' => 24, '#maxlength' => 1024, '#default_value' => implode(', ', (array) ($r['layers'] ?? []))],
        'note' => ['#type' => 'textfield', '#title' => $this->t('Note'), '#title_display' => 'invisible', '#size' => 32, '#maxlength' => 255, '#default_value' => $r['note'] ?? ''],
      ];
    }
    $form['schedule']['add'] = ['#type' => 'submit', '#value' => $this->t('Add a row'), '#submit' => ['::addRow'], '#limit_validation_errors' => []];
    $form['schedule']['help'] = ['#markup' => '<p class="description">' . $this->t('Empty rows are dropped on save. 180 = 3 minutes, 600 = 10 minutes, 900 = 15 minutes.') . '</p>'];
    return parent::buildForm($form, $form_state);
  }

  public function addRow(array &$form, FormStateInterface $form_state): void {
    $form_state->set('rows', (int) $form_state->get('rows') + 1);
    $form_state->setRebuild();
  }

  /** @return string[] */
  private static function layerKeys(): array {
    return array_map('strval', \Drupal::database()->select('node__field_machine_name', 'm')->fields('m', ['field_machine_name_value'])
      ->condition('m.bundle', 'gs_layer')->execute()->fetchCol());
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    $known = array_flip(self::layerKeys());
    $seen = [];
    foreach ((array) $form_state->getValue('rows') as $i => $r) {
      $key = trim((string) $r['key']);
      if ($key === '' && trim((string) $r['label']) === '') {
        continue;
      }
      if (!preg_match('/^[a-z0-9][a-z0-9_-]{0,63}$/', $key)) {
        $form_state->setErrorByName("rows][$i][key", $this->t('Row @n: the key uses lowercase letters, numbers and dashes.', ['@n' => $i + 1]));
      }
      elseif (isset($seen[$key])) {
        $form_state->setErrorByName("rows][$i][key", $this->t('Row @n: the key "@k" is used twice.', ['@n' => $i + 1, '@k' => $key]));
      }
      $seen[$key] = TRUE;
      if ((int) $r['seconds'] < 1) {
        $form_state->setErrorByName("rows][$i][seconds", $this->t('Row @n: give the number of seconds.', ['@n' => $i + 1]));
      }
      foreach (array_filter(array_map('trim', explode(',', (string) $r['layers']))) as $l) {
        if (!isset($known[$l])) {
          $form_state->setErrorByName("rows][$i][layers", $this->t('Row @n: there is no layer with the key "@l".', ['@n' => $i + 1, '@l' => $l]));
        }
      }
      foreach (['label', 'note'] as $f) {
        if (preg_match('/osint/i', (string) $r[$f])) {
          $form_state->setErrorByName("rows][$i][$f", $this->t('Use plain words, not intelligence-agency jargon.'));
        }
      }
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $schedule = [];
    foreach ((array) $form_state->getValue('rows') as $r) {
      $key = trim((string) $r['key']);
      if ($key === '') {
        continue;
      }
      $schedule[] = ['key' => $key, 'label' => trim(strip_tags((string) $r['label'])), 'seconds' => (int) $r['seconds'],
        'layers' => array_values(array_filter(array_map('trim', explode(',', (string) $r['layers'])))), 'note' => trim(strip_tags((string) $r['note']))];
    }
    $clean = static fn ($v): string => trim(strip_tags((string) $v));
    $this->config('gs_app_data.layer_panel')
      ->set('show_counts', (bool) $form_state->getValue('show_counts'))
      ->set('count_when_off_default', (bool) $form_state->getValue('count_when_off_default'))
      ->set('default_count_label', $clean($form_state->getValue('default_count_label')) ?: 'items')
      ->set('tally_online_label', $clean($form_state->getValue('tally_online_label')) ?: 'online')
      ->set('tally_offline_label', $clean($form_state->getValue('tally_offline_label')) ?: 'offline')
      ->set('schedule', $schedule)
      ->save();
    \Drupal::service('gs_core.export_scheduler')->markDirty();
    parent::submitForm($form, $form_state);
  }

}
