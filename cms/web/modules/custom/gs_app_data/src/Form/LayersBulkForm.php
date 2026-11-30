<?php

declare(strict_types=1);

namespace Drupal\gs_app_data\Form;

use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Url;
use Drupal\gs_app_data\Plugin\Action\BulkEditLayers;

/**
 * Applies one change to many layers at once (from the Layers list bulk action).
 */
final class LayersBulkForm extends FormBase {

  private const KEEP = '_keep';

  public function getFormId(): string {
    return 'gs_app_data_layers_bulk';
  }

  /** @return int[] */
  private function ids(): array {
    return (array) (\Drupal::service('tempstore.private')->get(BulkEditLayers::STORE)->get((string) $this->currentUser()->id()) ?? []);
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $ids = $this->ids();
    $form['#attributes']['class'][] = 'gs-layers-bulk';
    if (!$ids) {
      $form['intro'] = ['#markup' => '<p class="gs-form-intro">' . $this->t('No layers chosen. Tick layers on the <a href=":url">Layers</a> list, then pick "Layers: move to a group or change live/static, counts, order" and Apply.', [
        ':url' => Url::fromUserInput('/admin/content/layers')->toString(),
      ]) . '</p>'];
      return $form;
    }
    $nodes = \Drupal::entityTypeManager()->getStorage('node')->loadMultiple($ids);
    $names = array_map(static fn ($n) => $n->label(), array_values($nodes));
    $form['intro'] = ['#markup' => '<p class="gs-form-intro">' . $this->formatPlural(count($names), 'Change 1 layer. Anything left on "Keep as is" is not touched.', 'Change @count layers. Anything left on "Keep as is" is not touched.') . '</p>'];
    $form['chosen'] = ['#type' => 'details', '#title' => $this->t('Chosen layers'), '#open' => count($names) <= 10,
      'list' => ['#theme' => 'item_list', '#items' => array_slice($names, 0, 50) + (count($names) > 50 ? [50 => $this->t('… and @n more', ['@n' => count($names) - 50])] : [])]];
    $groups = [];
    foreach (\Drupal::entityTypeManager()->getStorage('taxonomy_term')->loadTree('gs_layer_group', 0, NULL, FALSE) as $t) {
      $groups[$t->tid] = str_repeat('- ', (int) $t->depth) . $t->name . ((int) $t->status ? '' : ' ' . $this->t('(hidden)'));
    }
    $keep = [self::KEEP => $this->t('Keep as is')];
    $form['group'] = ['#type' => 'select', '#title' => $this->t('Move to group'), '#options' => $keep + $groups, '#default_value' => self::KEEP,
      '#description' => $this->t('The layer panel category. Reorder the groups themselves on <a href=":url">Layer groups</a> (drag and drop).', [
        ':url' => Url::fromUserInput('/admin/structure/taxonomy/manage/gs_layer_group/overview')->toString(),
      ])];
    $form['mode'] = ['#type' => 'select', '#title' => $this->t('Live or static'), '#options' => $keep + ['live' => $this->t('Live'), 'static' => $this->t('Static')], '#default_value' => self::KEEP,
      '#description' => $this->t('Live layers update on a schedule and show online/offline. Static layers show saved data.')];
    $form['cadence'] = ['#type' => 'number', '#title' => $this->t('Updates every (seconds)'), '#min' => 0, '#max' => 604800,
      '#description' => $this->t('Leave empty to keep each layer\'s own value. 180 = 3 minutes, 600 = 10 minutes, 900 = 15 minutes.')];
    $form['count_when_off'] = ['#type' => 'select', '#title' => $this->t('Show count when off'), '#options' => $keep + ['1' => $this->t('Yes'), '0' => $this->t('No')], '#default_value' => self::KEEP,
      '#description' => $this->t('Keep the number next to the layer visible even when it is switched off.')];
    $form['weight'] = ['#type' => 'number', '#title' => $this->t('Renumber Order from'), '#min' => -10000, '#max' => 100000,
      '#description' => $this->t('Leave empty to keep the order. Otherwise the chosen layers get this number, then +10 each, in the order listed above.')];
    $form['actions'] = ['#type' => 'actions', 'submit' => ['#type' => 'submit', '#value' => $this->t('Apply to @n layers', ['@n' => count($names)]), '#button_type' => 'primary'],
      'cancel' => ['#type' => 'link', '#title' => $this->t('Cancel'), '#url' => Url::fromUserInput('/admin/content/layers'), '#attributes' => ['class' => ['button']]]];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $ids = $this->ids();
    $v = $form_state->getValues();
    $nodes = \Drupal::entityTypeManager()->getStorage('node')->loadMultiple($ids);
    $done = 0;
    $w = ($v['weight'] ?? '') === '' ? NULL : (int) $v['weight'];
    foreach ($nodes as $n) {
      if (!$n->access('update')) {
        continue;
      }
      $changes = [];
      if ($v['group'] !== self::KEEP && (int) $n->get('field_layer_group')->target_id !== (int) $v['group']) {
        $n->set('field_layer_group', (int) $v['group']);
        $changes[] = 'group';
      }
      if ($v['mode'] !== self::KEEP && $n->hasField('field_data_mode') && $n->get('field_data_mode')->value !== $v['mode']) {
        $n->set('field_data_mode', $v['mode']);
        $changes[] = 'live/static';
      }
      if (($v['cadence'] ?? '') !== '' && $n->hasField('field_update_cadence')) {
        $n->set('field_update_cadence', (int) $v['cadence']);
        $changes[] = 'cadence';
      }
      if ($v['count_when_off'] !== self::KEEP && $n->hasField('field_count_when_off')) {
        $n->set('field_count_when_off', (bool) $v['count_when_off']);
        $changes[] = 'count when off';
      }
      if ($w !== NULL) {
        $n->set('field_weight', $w);
        $w += 10;
        $changes[] = 'order';
      }
      if ($changes) {
        $n->setNewRevision(TRUE);
        $n->setRevisionUserId((int) $this->currentUser()->id());
        $n->setRevisionLogMessage('Bulk edit: ' . implode(', ', $changes) . '.');
        $n->save();
        $done++;
      }
    }
    \Drupal::service('tempstore.private')->get(BulkEditLayers::STORE)->delete((string) $this->currentUser()->id());
    $this->messenger()->addStatus($this->formatPlural($done, 'Updated 1 layer.', 'Updated @count layers.'));
    $form_state->setRedirectUrl(Url::fromUserInput('/admin/content/layers'));
  }

}
