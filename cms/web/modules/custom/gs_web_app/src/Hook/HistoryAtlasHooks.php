<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Hook\Attribute\Hook;
use Drupal\gs_web_app\HistoryAtlas;

/**
 * Points the history views at their Drupal content and checks edits.
 */
final class HistoryAtlasHooks {

  #[Hook('page_attachments')]
  public function pageAttachments(array &$attachments): void {
    if (\Drupal::routeMatch()->getRouteName() !== 'gs_web_app.app') {
      return;
    }
    $brand = \Drupal::service('gs_brand_theme.catalog')->buildThemeContext(\Drupal::request(), \Drupal::currentUser());
    $site = \Drupal::service('gs_web_app.registry')->forDomain((string) $brand['domain']);
    $key = (string) ($site['key'] ?? '');
    if (!in_array($key, HistoryAtlas::SITES, TRUE)) {
      return;
    }
    $attachments['#cache']['contexts'] = array_merge($attachments['#cache']['contexts'] ?? [], ['url.site', 'url.query_args:brand_preview']);
    $attachments['#attached']['drupalSettings']['gsHistoryAtlas'] = ['site' => $key, 'url' => '/app/history-atlas.json?site=' . $key, 'globe' => '/app/history-atlas/globe'];
  }

  #[Hook('form_alter')]
  public function formAlter(array &$form, FormStateInterface $form_state, string $form_id): void {
    if (in_array($form_id, ['node_' . HistoryAtlas::BUNDLE . '_form', 'node_' . HistoryAtlas::BUNDLE . '_edit_form'], TRUE)) {
      $form['#validate'][] = [static::class, 'validate'];
    }
  }

  public static function validate(array &$form, FormStateInterface $form_state): void {
    $get = static fn (string $k): string => trim((string) $form_state->getValue([HistoryAtlas::FIELDS[$k], 0, 'value']));
    if (!in_array($get('site'), HistoryAtlas::SITES, TRUE)) {
      $form_state->setErrorByName(HistoryAtlas::FIELDS['site'], t('Use globalhistory or globalwarhistory.'));
    }
    if (!in_array($get('kind'), HistoryAtlas::KINDS, TRUE)) {
      $form_state->setErrorByName(HistoryAtlas::FIELDS['kind'], t('Use one of: @kinds.', ['@kinds' => implode(', ', HistoryAtlas::KINDS)]));
    }
    foreach (['id', 'parent'] as $k) {
      if ($get($k) !== '' && !HistoryAtlas::validId($get($k))) {
        $form_state->setErrorByName(HistoryAtlas::FIELDS[$k], t('Use lowercase letters, numbers and dashes, such as world-war-i.'));
      }
    }
    foreach (['start', 'end'] as $k) {
      if ($get($k) !== '' && !is_numeric($get($k))) {
        $form_state->setErrorByName(HistoryAtlas::FIELDS[$k], t('Enter a year as a number, such as 1775 or -336.'));
      }
    }
  }

}
