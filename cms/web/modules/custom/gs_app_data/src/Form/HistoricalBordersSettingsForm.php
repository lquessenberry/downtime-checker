<?php

declare(strict_types=1);

namespace Drupal\gs_app_data\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Url;

/**
 * Historical borders year slider: snapshots, labels and first year.
 *
 * Data: aourednik/historical-basemaps (GPL-3.0). The data source is marked
 * free tier only and is listed on the licence acknowledgement form.
 * Exported in historical-borders.json.
 */
final class HistoricalBordersSettingsForm extends ConfigFormBase {

  public function getFormId(): string {
    return 'gs_app_data_historical_borders';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_app_data.historical_borders'];
  }

  /**
   * Snapshot rows as "year | label | file" lines.
   */
  public static function toLines(array $snapshots): string {
    return implode("\n", array_map(static fn (array $s): string => $s['year'] . ' | ' . $s['label'] . ' | ' . $s['file'], $snapshots));
  }

  /**
   * Parses "year | label | file" lines; returns [rows, errors].
   *
   * @return array{0: list<array{year:int,label:string,file:string}>, 1: list<string>}
   */
  public static function parseLines(string $text): array {
    $rows = [];
    $errors = [];
    foreach (preg_split('/\R/', $text) as $i => $line) {
      $line = trim($line);
      if ($line === '') {
        continue;
      }
      $parts = array_map('trim', explode('|', $line));
      $year = $parts[0] ?? '';
      $file = $parts[2] ?? '';
      if (!preg_match('/^-?\d{1,6}$/', $year)) {
        $errors[] = 'Line ' . ($i + 1) . ': the year must be a whole number (use a minus sign for BC).';
        continue;
      }
      if (!preg_match('/^[a-z0-9_.-]+\.geojson$/i', $file)) {
        $errors[] = 'Line ' . ($i + 1) . ': the file must be a plain .geojson file name, for example world_1914.geojson.';
        continue;
      }
      $rows[(int) $year] = ['year' => (int) $year, 'label' => trim(strip_tags($parts[1] ?? '')) ?: (string) $year, 'file' => $file];
    }
    ksort($rows);
    return [array_values($rows), $errors];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_app_data.historical_borders');
    $form['#attributes']['class'][] = 'gs-historical-borders-settings';
    $form['intro'] = ['#markup' => '<p class="gs-form-intro">' . $this->t('A year slider that redraws country borders as they were, from World War I to today. The borders come from <a href=":repo" rel="noreferrer" target="_blank">historical-basemaps</a> by A. Ourednik (GNU GPL 3.0). Because of that licence the layer is <strong>free tier only</strong>: it is never offered in paid plans, and it is credited on the <a href=":ack">licence acknowledgement</a>. The source and its licence are edited on the <a href=":src">data source</a>. Changes ship in historical-borders.json with the next export.', [
      ':repo' => 'https://github.com/aourednik/historical-basemaps',
      ':ack' => Url::fromRoute('gs_core.licence_acknowledge')->toString(),
      ':src' => Url::fromUserInput('/admin/content', ['query' => ['type' => 'gs_data_source', 'title' => 'Historical']])->toString(),
    ]) . '</p>'];
    $form['enabled'] = ['#type' => 'checkbox', '#title' => $this->t('Offer the year slider'), '#default_value' => (bool) ($c->get('enabled') ?? TRUE),
      '#description' => $this->t('Untick to hide the slider everywhere.')];
    $form['label'] = ['#type' => 'textfield', '#title' => $this->t('Label'), '#maxlength' => 64, '#default_value' => $c->get('label') ?? 'Historical borders',
      '#description' => $this->t('The name in the layer panel.')];
    $form['default_year'] = ['#type' => 'number', '#title' => $this->t('Year shown first'), '#default_value' => (int) ($c->get('default_year') ?? 1914),
      '#description' => $this->t('Must be one of the snapshot years below.')];
    $form['include_present'] = ['#type' => 'checkbox', '#title' => $this->t("End the slider at today's borders"), '#default_value' => (bool) ($c->get('include_present') ?? TRUE),
      '#description' => $this->t("Adds a last stop, \"Today\", that shows the app's current country borders.")];
    $form['snapshots'] = ['#type' => 'textarea', '#title' => $this->t('Snapshots'), '#rows' => 10, '#required' => TRUE,
      '#default_value' => self::toLines($c->get('snapshots') ?? []),
      '#description' => $this->t('One stop per line: <code>year | label | file</code>, for example <code>1914 | Eve of World War I | world_1914.geojson</code>. Files are the GeoJSON names from the dataset, served by the app from @path.', ['@path' => $c->get('base_path') ?? '/data/historical-borders/'])];
    return parent::buildForm($form, $form_state);
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    [$rows, $errors] = self::parseLines((string) $form_state->getValue('snapshots'));
    foreach ($errors as $e) {
      $form_state->setErrorByName('snapshots', $e);
    }
    if (!$errors && !$rows) {
      $form_state->setErrorByName('snapshots', $this->t('Add at least one snapshot.'));
    }
    if ($rows && !in_array((int) $form_state->getValue('default_year'), array_column($rows, 'year'), TRUE)) {
      $form_state->setErrorByName('default_year', $this->t('Pick one of the snapshot years: @y.', ['@y' => implode(', ', array_column($rows, 'year'))]));
    }
    if (preg_match('/osint/i', (string) $form_state->getValue('label'))) {
      $form_state->setErrorByName('label', $this->t('Use plain words, not intelligence-agency jargon.'));
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    [$rows] = self::parseLines((string) $form_state->getValue('snapshots'));
    $this->config('gs_app_data.historical_borders')
      ->set('enabled', (bool) $form_state->getValue('enabled'))
      ->set('label', trim(strip_tags((string) $form_state->getValue('label'))) ?: 'Historical borders')
      ->set('default_year', (int) $form_state->getValue('default_year'))
      ->set('include_present', (bool) $form_state->getValue('include_present'))
      ->set('snapshots', $rows)
      ->save();
    \Drupal::service('gs_core.export_scheduler')->markDirty();
    parent::submitForm($form, $form_state);
  }

}
