<?php

declare(strict_types=1);

namespace Drupal\gs_app_data\Form;

use Drupal\Core\Form\ConfigFormBase;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Url;

/**
 * Nuke Simulator settings and panel labels (exported in nuke.json).
 *
 * The simulator's own maths stays in the app. This form only holds what an
 * editor should be able to change without a code release.
 */
final class NukeSettingsForm extends ConfigFormBase {

  /** Panel labels: key => [title, help]. */
  public const LABELS = [
    'panel_title' => ['Panel title', 'Heading of the simulator panel.'],
    'click_map' => ['Map prompt', 'Shown before ground zero is chosen.'],
    'choose_weapon' => ['Weapon picker', 'Label above the weapon list.'],
    'historic' => ['Historic weapons heading', 'Group heading for real weapons and tests.'],
    'hypothetical' => ['Hypothetical heading', 'Group heading for the round-number presets.'],
    'yield' => ['Yield', 'Label of the yield box.'],
    'burst_type' => ['Burst type', 'Label of the airburst / ground burst switch.'],
    'airburst' => ['Airburst', 'Option name.'],
    'surface' => ['Ground burst', 'Option name.'],
    'burst_height' => ['Burst height', 'Label of the burst height box.'],
    'detonate' => ['Detonate button', 'The button that runs the simulation.'],
    'clear' => ['Clear button', 'Removes the rings and the pin.'],
    'deaths_by_distance' => ['Casualty heading', 'Heading over the killed/injured share for each ring.'],
    'defcon' => ['DEFCON badge', 'Text of the WOPR-style status badge.'],
  ];

  public function getFormId(): string {
    return 'gs_app_data_nuke_settings';
  }

  protected function getEditableConfigNames(): array {
    return ['gs_app_data.nuke'];
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $c = $this->config('gs_app_data.nuke');
    $form['#attributes']['class'][] = 'gs-nuke-settings';
    $form['intro'] = ['#markup' => '<p class="gs-form-intro">' . $this->t('How the Nuke Simulator looks and what its panel says. Weapons live on the <a href=":sims">Simulators</a> list (mode Nuclear); damage rings and hypothetical yields are on <a href=":data">App data</a>. Changes ship in nuke.json with the next export. The blast maths stays in the app.', [
      ':sims' => Url::fromUserInput('/admin/content/simulators')->toString(),
      ':data' => Url::fromUserInput('/admin/content/app-data')->toString(),
    ]) . '</p>'];
    $form['layer_label'] = ['#type' => 'textfield', '#title' => $this->t('Layer name'), '#default_value' => $c->get('layer_label') ?: 'Nuke Simulator', '#maxlength' => 60, '#required' => TRUE,
      '#description' => $this->t('The name in the sidebar and on the welcome screen. Will asked for exactly "Nuke Simulator".')];
    $form['theme'] = ['#type' => 'select', '#title' => $this->t('Look'), '#options' => ['wopr' => $this->t('WOPR / DEFCON (green on black)'), 'plain' => $this->t('Plain (matches the rest of the app)')],
      '#default_value' => $c->get('theme') ?: 'wopr', '#description' => $this->t('The panel style. WOPR is the WarGames-style terminal look.')];
    $weapons = [];
    $storage = \Drupal::entityTypeManager()->getStorage('node');
    foreach ($storage->loadByProperties(['type' => 'gs_simulator', 'field_hazard_mode' => 'nuclear']) as $n) {
      $weapons[(string) $n->get('field_machine_name')->value] = $n->label();
    }
    foreach ($storage->loadByProperties(['type' => 'gs_nuke_preset']) as $n) {
      $weapons[(string) $n->get('field_machine_name')->value] = $n->label();
    }
    asort($weapons, SORT_NATURAL | SORT_FLAG_CASE);
    $form['default_weapon'] = ['#type' => 'select', '#title' => $this->t('Default weapon'), '#options' => $weapons, '#empty_option' => $this->t('- None (visitor chooses) -'),
      '#default_value' => $c->get('default_weapon') ?? '', '#description' => $this->t('Pre-selected when the panel opens.')];
    $form['default_burst'] = ['#type' => 'radios', '#title' => $this->t('Default burst type'), '#options' => ['air' => $this->t('Airburst'), 'surface' => $this->t('Ground burst')],
      '#default_value' => $c->get('default_burst') ?: 'air', '#description' => $this->t('Used when a weapon has no burst type of its own.')];
    $form['show_mushroom_pin'] = ['#type' => 'checkbox', '#title' => $this->t('Drop a mushroom-cloud pin at ground zero'), '#default_value' => (bool) ($c->get('show_mushroom_pin') ?? TRUE),
      '#description' => $this->t('The pin marks the detonation point after Detonate.')];
    $form['pin_icon_key'] = ['#type' => 'textfield', '#title' => $this->t('Pin icon key'), '#default_value' => $c->get('pin_icon_key') ?? 'mushroom-cloud', '#maxlength' => 64,
      '#description' => $this->t('Icon name from the app icon set.')];
    $form['show_radius_rings'] = ['#type' => 'checkbox', '#title' => $this->t('Label each ring with its radius'), '#default_value' => (bool) ($c->get('show_radius_rings') ?? TRUE),
      '#description' => $this->t('Pins the distance (km and miles) on every ring for the chosen yield.')];
    $form['max_concurrent'] = ['#type' => 'number', '#title' => $this->t('Detonations on the map at once'), '#min' => 1, '#max' => 10, '#default_value' => (int) ($c->get('max_concurrent') ?? 3),
      '#description' => $this->t('How many blasts can stay on the globe together. Clicking past the limit clears the oldest. Will set 3.')];
    $form['start_at_user_location'] = ['#type' => 'checkbox', '#title' => $this->t("Start at the visitor's location"), '#default_value' => (bool) ($c->get('start_at_user_location') ?? TRUE),
      '#description' => $this->t('Ground zero starts where the visitor is (approximate, from their IP or with their permission) until they click the map.')];
    $form['pin_historic_places'] = ['#type' => 'checkbox', '#title' => $this->t('Pin historic places while the simulator is open'), '#default_value' => (bool) ($c->get('pin_historic_places') ?? TRUE),
      '#description' => $this->t("Shows each weapon's test sites and history pins, and hides them when the simulator closes.")];
    $form['casualty_note'] = ['#type' => 'item', '#title' => $this->t('Casualties'), '#markup' => $this->t('Always shown as the share killed and injured inside each ring (by distance), never as a total. Edit the percentages on each ring.')];
    $form['labels'] = ['#type' => 'details', '#title' => $this->t('Panel labels'), '#open' => FALSE, '#tree' => TRUE,
      '#description' => $this->t('Every piece of text in the simulator panel. Keep them short so they fit on a phone.')];
    $labels = (array) ($c->get('labels') ?? []);
    foreach (self::LABELS as $key => [$title, $help]) {
      $form['labels'][$key] = ['#type' => 'textfield', '#title' => $this->t($title), '#default_value' => $labels[$key] ?? '', '#maxlength' => 60, '#description' => $this->t($help)];
    }
    $form['disclaimer'] = ['#type' => 'textarea', '#title' => $this->t('Disclaimer'), '#rows' => 3, '#default_value' => $c->get('disclaimer') ?? '',
      '#description' => $this->t('Shown under the results. Plain text.')];
    return parent::buildForm($form, $form_state);
  }

  public function validateForm(array &$form, FormStateInterface $form_state): void {
    if (!preg_match('/^[a-z0-9][a-z0-9_-]{0,63}$/', (string) $form_state->getValue('pin_icon_key'))) {
      $form_state->setErrorByName('pin_icon_key', $this->t('Use lowercase letters, numbers, dashes or underscores.'));
    }
    foreach ((array) $form_state->getValue('labels') as $key => $v) {
      if (preg_match('/osint/i', (string) $v)) {
        $form_state->setErrorByName("labels][$key", $this->t('Use plain words, not intelligence-agency jargon.'));
      }
    }
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {
    $labels = [];
    foreach (array_keys(self::LABELS) as $key) {
      $labels[$key] = trim(strip_tags((string) $form_state->getValue(['labels', $key])));
    }
    $this->config('gs_app_data.nuke')
      ->set('layer_label', trim(strip_tags((string) $form_state->getValue('layer_label'))))
      ->set('theme', (string) $form_state->getValue('theme'))
      ->set('default_weapon', (string) $form_state->getValue('default_weapon'))
      ->set('default_burst', (string) $form_state->getValue('default_burst'))
      ->set('show_mushroom_pin', (bool) $form_state->getValue('show_mushroom_pin'))
      ->set('pin_icon_key', (string) $form_state->getValue('pin_icon_key'))
      ->set('show_radius_rings', (bool) $form_state->getValue('show_radius_rings'))
      ->set('max_concurrent', max(1, min(10, (int) $form_state->getValue('max_concurrent'))))
      ->set('start_at_user_location', (bool) $form_state->getValue('start_at_user_location'))
      ->set('pin_historic_places', (bool) $form_state->getValue('pin_historic_places'))
      ->set('casualty_display', 'percent_by_distance')
      ->set('labels', $labels)
      ->set('disclaimer', trim(strip_tags((string) $form_state->getValue('disclaimer'))))
      ->save();
    \Drupal::service('gs_core.export_scheduler')->markDirty();
    parent::submitForm($form, $form_state);
  }

}
