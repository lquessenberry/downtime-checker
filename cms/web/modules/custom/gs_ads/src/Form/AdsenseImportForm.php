<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Form;

use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\gs_ads\AdRules;

/**
 * Paste or upload an AdSense report CSV (no AdSense API key yet). Rows are
 * matched to domain entries by host; unmatched rows are skipped and counted.
 */
final class AdsenseImportForm extends FormBase {

  public function getFormId(): string {
    return 'gs_ads_adsense_import';
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $form['help'] = ['#markup' => '<p>' . $this->t('In AdSense open Reports, break down by Date and Site, and export CSV. Needed columns: Date, Site (or Domain), Estimated earnings; Impressions and Clicks are read when present. Importing the same day again replaces it.') . '</p>'];
    $form['csv_file'] = ['#type' => 'file', '#title' => $this->t('CSV file')];
    $form['csv'] = ['#type' => 'textarea', '#title' => $this->t('Or paste the CSV'), '#rows' => 8];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $this->t('Import')]];
    return $form;
  }

  private function text(FormStateInterface $fs): string {
    $files = \Drupal::request()->files->get('files', []);
    $f = $files['csv_file'] ?? NULL;
    if ($f && $f->isValid() && $f->getSize() < 5_000_000) {
      return (string) file_get_contents($f->getRealPath());
    }
    return (string) $fs->getValue('csv');
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    $parsed = AdRules::parseAdsenseCsv($this->text($form_state));
    if ($parsed['error'] !== '') {
      $form_state->setErrorByName('csv', $parsed['error']);
    }
    $form_state->set('parsed', $parsed['rows']);
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $n = self::import((array) $form_state->get('parsed'));
    $this->messenger()->addStatus($this->t('Imported @i rows; skipped @s rows whose site matches no GlobalStatus domain entry.', ['@i' => $n['imported'], '@s' => $n['skipped']]));
    $form_state->setRedirect('gs_ads.report');
  }

  /** @return array{imported: int, skipped: int} */
  public static function import(array $rows): array {
    $domains = \Drupal::service('gs_ads.domains');
    $stats = \Drupal::service('gs_ads.stats');
    $imported = $skipped = 0;
    foreach ($rows as $r) {
      $e = $domains->forHost($r['site']);
      if ($e === NULL || ($e['brand'] ?? '') !== 'globalstatus') {
        $skipped++;
        continue;
      }
      $stats->upsert('adsense', $e['id'], (string) ($e['vertical'] ?? 'general'), '', $r, 'csv');
      $imported++;
    }
    return ['imported' => $imported, 'skipped' => $skipped];
  }

}
