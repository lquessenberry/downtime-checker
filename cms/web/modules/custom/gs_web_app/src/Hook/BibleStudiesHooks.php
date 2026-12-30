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
      $help = static function (string $k, $text) use (&$form): void {
        $f = BibleStudies::FIELDS[$k];
        if (isset($form[$f]['widget'][0]['value'])) {
          $form[$f]['widget'][0]['value']['#description'] = $text;
        }
      };
      if ($node->hasField('field_wvb_timeline') && preg_match('/^\s*visual\s*:/i', (string) $node->get('field_wvb_timeline')->value)) {
        $help('timeline', t('Step-through study. The first line, visual:, names the step-through. Before the first step you may add hint:, left: and right: (column titles), first: and second: (reading titles), readings:, filter:, basemap: (dark, aerial, topo, street), zoom:, map: off, and related: study-id | label. Start each step with ## date | title | place | latitude | longitude. Then one item per line: ref:, verse:, also: Reference | words, scripture:, ntref:, ntverse:, nt: Reference | words, history:, phase:, kind:, first:, second:, source:, zoom:, layer:, link: study-id#entry | label, image: file | caption | credit, word: term | meaning, path: lat,lon; lat,lon | #color | name, diagram:, bar: name | value | text | #color, branch: name | kind | Reference | words. The words of Jesus are shown in red automatically. Shared wording is in the gsp_ lines of the shared wording item.'));
        $help('places', t('Extra map points, one per line: name | latitude | longitude | note | map layer.'));
        if ($node->get('field_wvb_category')->value === 'study-guide') {
          $help('group', t('The id of the existing study that uses this guided presentation.'));
        }
      }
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
