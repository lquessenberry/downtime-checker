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
      $node = $form_state->getFormObject()->getEntity();
      if ($node->hasField('field_wvb_category') && $node->get('field_wvb_category')->value === 'guided-study') {
        if (isset($form['field_wvb_meaning']['widget'][0]['value'])) {
          $form['field_wvb_meaning']['widget'][0]['value']['#description'] = t('Guided study steps. Start each step with ## and its short name. Then one item per line: image: file | position (or focus 40% 50% to keep that point in view), caption:, kicker:, title:, answer:, text:, note:, verse: Reference | words, point: Title | words, how: Title (then - lines), prayer: line | reference, back:, stay: (a button that stays on the step), next:, opens: Book chapter. Wrap the words of Jesus in {{ }} to show them in red (the color is words_of_christ_color in the shared wording). The wording of the links to this study is in the shared wording item.');
        }
        if (isset($form['field_wvb_notes']['widget'][0]['value'])) {
          $form['field_wvb_notes']['widget'][0]['value']['#description'] = t('Leader notes, shown only when L is pressed. Start each group with ## and the step number.');
        }
      }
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
