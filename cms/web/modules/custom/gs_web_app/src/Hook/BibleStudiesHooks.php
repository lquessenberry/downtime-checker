<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Hook\Attribute\Hook;
use Drupal\gs_web_app\BibleStudies;

/**
 * Hands the Bible study cards from Drupal to the Bible view.
 */
final class BibleStudiesHooks {

  #[Hook('page_attachments')]
  public function pageAttachments(array &$attachments): void {
    if (\Drupal::routeMatch()->getRouteName() !== 'gs_web_app.app') {
      return;
    }
    $brand = \Drupal::service('gs_brand_theme.catalog')->buildThemeContext(\Drupal::request(), \Drupal::currentUser());
    $site = \Drupal::service('gs_web_app.registry')->forDomain((string) $brand['domain']);
    if (($site['key'] ?? '') !== 'globalbiblehistory') {
      return;
    }
    $attachments['#cache']['tags'] = array_merge($attachments['#cache']['tags'] ?? [], BibleStudies::tags());
    $attachments['#cache']['contexts'] = array_merge($attachments['#cache']['contexts'] ?? [], ['url.site', 'url.query_args:brand_preview']);
    $attachments['#attached']['drupalSettings']['gsBibleStudies'] = BibleStudies::cards(BibleStudies::build());
  }

  #[Hook('form_alter')]
  public function formAlter(array &$form, FormStateInterface $form_state, string $form_id): void {
    if (in_array($form_id, ['node_' . BibleStudies::BUNDLE . '_form', 'node_' . BibleStudies::BUNDLE . '_edit_form'], TRUE)) {
      $form['#validate'][] = [static::class, 'validate'];
    }
  }

  public static function validate(array &$form, FormStateInterface $form_state): void {
    foreach (['id', 'category'] as $k) {
      $f = BibleStudies::FIELDS[$k];
      $v = trim((string) $form_state->getValue([$f, 0, 'value']));
      if ($v !== '' && !BibleStudies::validId($v)) {
        $form_state->setErrorByName($f, t('Use lowercase letters, numbers and dashes, such as parable-sower.'));
      }
    }
  }

}
