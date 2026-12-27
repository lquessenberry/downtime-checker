<?php

declare(strict_types=1);

namespace Drupal\gs_core\Hook;

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Access\AccessResultInterface;
use Drupal\Core\Entity\ContentEntityFormInterface;
use Drupal\Core\Entity\ContentEntityInterface;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Field\FieldDefinitionInterface;
use Drupal\Core\Field\FieldFilteredMarkup;
use Drupal\Core\Field\FieldItemListInterface;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Hook\Attribute\Hook;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\StringTranslation\StringTranslationTrait;
use Drupal\Core\Url;
use Drupal\gs_core\EditorContext;
use Drupal\gs_core\HelpCatalog;

/**
 * Plain-language help and contextual prefills on Global Status edit forms.
 */
final class EditorFormHooks {

  use StringTranslationTrait;

  /**
   * "Add ... from this" links: host bundle => [[new bundle, query param, label]].
   */
  private const LINKS = [
    'node' => [
      'gs_layer' => [['gs_pin', 'layer', 'Add pin to this layer']],
      'gs_data_source' => [['gs_layer', 'source', 'Add layer from this source']],
      'gs_provider' => [['gs_data_source', 'provider', 'Add data source from this provider'], ['gs_pin', 'provider', 'Add designation pin']],
      'gs_simulator' => [['gs_pin', 'simulator', 'Add history pin for this simulator']],
    ],
    'taxonomy_term' => [
      'gs_layer_group' => [['gs_layer', 'group', 'Add layer to this group']],
    ],
  ];

  /**
   * Reference fields that show a summary card (and fill empty fields).
   */
  public const SUMMARY_FIELDS = [
    'gs_data_source' => ['field_provider', 'field_license'],
    'gs_provider' => ['field_license'],
    'gs_layer' => ['field_layer_group', 'field_sources', 'field_min_tier'],
    'gs_pin' => ['field_layers', 'field_provider', 'field_simulators'],
    'gs_simulator' => ['field_min_tier', 'field_history', 'field_sources'],
  ];

  /**
   * Minimum poll cadence in seconds (the poller runs every 5 minutes).
   */
  public const MIN_CADENCE = 300;

  public function __construct(
    private readonly HelpCatalog $help,
    private readonly EditorContext $context,
  ) {}

  /**
   * Whether an entity is one of ours.
   */
  public static function isGs(EntityInterface $entity): bool {
    return in_array($entity->getEntityTypeId(), ['node', 'taxonomy_term', 'media'], TRUE)
      && str_starts_with($entity->bundle(), 'gs_');
  }

  /**
   * Implements hook_entity_prepare_form().
   */
  #[Hook('entity_prepare_form')]
  public function prepareForm(EntityInterface $entity, string $operation, FormStateInterface $form_state): void {
    if ($entity instanceof ContentEntityInterface && $entity->getEntityTypeId() === 'node' && $entity->isNew() && self::isGs($entity)) {
      $form_state->set('gs_prefill_notes', $this->context->prefill($entity));
    }
  }

  /**
   * Implements hook_form_alter().
   */
  #[Hook('form_alter')]
  public function formAlter(array &$form, FormStateInterface $form_state, string $form_id): void {
    $object = $form_state->getFormObject();
    if (!$object instanceof ContentEntityFormInterface || !in_array($object->getOperation(), ['default', 'edit', 'add'], TRUE)) {
      return;
    }
    $entity = $object->getEntity();
    if (!self::isGs($entity)) {
      return;
    }
    $type = $entity->getEntityTypeId();
    $bundle = $entity->bundle();
    $spec = $this->help->form($type, $bundle);

    // Base fields (title, author, published ...) get their help from the catalog.
    foreach (HelpCatalog::BASE_FIELDS[$type] ?? [] as $field) {
      if (isset($form[$field]['widget']) && ($e = $this->help->field($type, $bundle, $field))) {
        self::setDescription($form[$field]['widget'], HelpCatalog::render($e));
      }
    }

    $this->addIntro($form, $form_state, $entity, $spec);
    $form['#gs_section_help'] = $spec['sections'] ?? [];
    $form['#attached']['library'][] = 'gs_core/editor';

    if ($type === 'node' || $type === 'taxonomy_term') {
      if ($type === 'node') {
        $this->addStates($form, $entity);
        $this->addSummaries($form, $entity);
        $form['#entity_builders'][] = [self::class, 'deriveOnSubmit'];
      }
      $form['#validate'][] = [self::class, 'validate'];
      foreach (['submit', 'publish', 'unpublish'] as $action) {
        if (isset($form['actions'][$action])) {
          $form['actions'][$action]['#submit'][] = [self::class, 'afterSave'];
        }
      }
    }
  }

  /**
   * Intro card: what this is, a checklist, what was pre-filled, quick links.
   */
  private function addIntro(array &$form, FormStateInterface $form_state, ContentEntityInterface $entity, array $spec): void {
    if (empty($spec['intro'])) {
      return;
    }
    $form['gs_intro'] = [
      '#type' => 'details',
      '#title' => $this->t('About this @type', ['@type' => mb_strtolower((string) $spec['label'])]),
      '#open' => $entity->isNew(),
      '#weight' => -1000,
      '#attributes' => ['class' => ['gs-form-intro'], 'data-gs-intro' => $entity->bundle()],
      'text' => ['#markup' => '<p>' . htmlspecialchars((string) $spec['intro'], ENT_QUOTES) . '</p>'],
    ];
    if (!empty($spec['checklist'])) {
      $form['gs_intro']['checklist'] = [
        '#theme' => 'item_list',
        '#title' => $this->t('Before you save'),
        '#items' => $spec['checklist'],
        '#attributes' => ['class' => ['gs-form-checklist']],
      ];
    }
    $notes = $form_state->get('gs_prefill_notes') ?: [];
    if ($notes) {
      $form['gs_prefill'] = [
        '#type' => 'container',
        // Above the intro: on a phone it is the first thing to check.
        '#weight' => -1001,
        '#attributes' => ['class' => ['gs-prefill-note', 'messages', 'messages--status'], 'role' => 'status', 'data-gs-prefill' => ''],
        'title' => ['#markup' => '<p><strong>' . $this->t('Filled in for you. Check them before saving:') . '</strong></p>'],
        'list' => ['#theme' => 'item_list', '#items' => array_map('strval', $notes)],
      ];
    }
    if (!$entity->isNew()) {
      $links = [];
      foreach (self::LINKS[$entity->getEntityTypeId()][$entity->bundle()] ?? [] as [$new, $param, $label]) {
        $url = Url::fromRoute('node.add', ['node_type' => $new], ['query' => [$param => $entity->id()]]);
        if ($url->access()) {
          $links[$param . $new] = [
            '#type' => 'link',
            '#title' => $this->t($label),
            '#url' => $url,
            '#attributes' => ['class' => ['button', 'button--small', 'gs-context-link']],
          ];
        }
      }
      if ($links) {
        $form['gs_context_links'] = [
          '#type' => 'container',
          '#weight' => -998,
          '#attributes' => ['class' => ['gs-context-links'], 'aria-label' => $this->t('Add related content')],
        ] + $links;
      }
    }
  }

  /**
   * Hides fields that don't apply. A field that already has a value always shows.
   */
  private function addStates(array &$form, ContentEntityInterface $entity): void {
    $show_when = function (string $field, array $states) use (&$form, $entity): void {
      if (isset($form[$field]) && $entity->hasField($field) && $entity->get($field)->isEmpty()) {
        $form[$field]['#states'] = $states;
      }
    };
    $free = $this->context->termByMachineName('gs_plan_tier', 'free');
    switch ($entity->bundle()) {
      case 'gs_data_source':
        $polled = ['visible' => [':input[name="field_access_mode"]' => ['value' => 'server_poll']]];
        foreach (['field_cadence_seconds', 'field_request_budget', 'field_storage_path'] as $f) {
          $show_when($f, $polled);
        }
        $show_when('field_secret_ref', ['invisible' => [
          [':input[name="field_auth"]' => ['value' => 'none']], 'or',
          [':input[name="field_auth"]' => ['value' => '_none']],
        ]]);
        break;

      case 'gs_simulator':
        $hide = [[':input[name="field_min_tier"]' => ['value' => '_none']]];
        if ($free) {
          $hide[] = 'or';
          $hide[] = [':input[name="field_min_tier"]' => ['value' => (string) $free]];
        }
        // Trial runs only matter when the simulator is above Free.
        if (isset($form['field_trial_runs'])) {
          $form['field_trial_runs']['#states'] = ['invisible' => $hide];
        }
        break;

      case 'gs_layer':
        $show_when('field_language', ['visible' => [':input[name="field_layer_kind"]' => ['value' => 'news']]]);
        $show_when('field_caveat', ['visible' => [
          [':input[name="field_opt_in[value]"]' => ['checked' => TRUE]], 'or',
          [':input[name="field_sensitivity"]' => ['!value' => 'none']],
        ]]);
        break;

      case 'gs_provider':
        $show_when('field_legal_status', ['visible' => [':input[name="field_is_designator[value]"]' => ['checked' => TRUE]]]);
        break;

      case 'gs_pin':
        $show_when('field_year_end', ['visible' => [':input[name="field_year_start[0][value]"]' => ['filled' => TRUE]]]);
        break;
    }
  }

  /**
   * Marks reference fields that get a live summary card.
   */
  private function addSummaries(array &$form, ContentEntityInterface $entity): void {
    foreach (self::SUMMARY_FIELDS[$entity->bundle()] ?? [] as $field) {
      if (isset($form[$field]) && $entity->hasField($field)) {
        $form[$field]['#attributes']['data-gs-ref'] = $field;
        $form[$field]['#attributes']['data-gs-ref-type'] = $entity->getFieldDefinition($field)->getSetting('target_type');
      }
    }
    $form['#attributes']['data-gs-host'] = 'node.' . $entity->bundle();
  }

  /**
   * Entity builder: fill derived fields the editor left empty.
   */
  public static function deriveOnSubmit(string $entity_type, ContentEntityInterface $entity, array &$form, FormStateInterface $form_state): void {
    if ($form_state->isSubmitted() && !$form_state->hasAnyErrors()) {
      $notes = \Drupal::service('gs_core.editor_context')->derive($entity);
      $form_state->set('gs_derived_notes', $notes);
    }
  }

  /**
   * Validates cadence, JSON settings and colors.
   */
  public static function validate(array &$form, FormStateInterface $form_state): void {
    $entity = $form_state->getFormObject()->getEntity();
    $value = static function (string $field) use ($form_state) {
      $v = $form_state->getValue($field);
      if (is_array($v)) {
        $v = $v[0]['value'] ?? $v[0]['target_id'] ?? $v['value'] ?? NULL;
      }
      return $v;
    };
    if ($entity->bundle() === 'gs_data_source' && $value('field_access_mode') === 'server_poll') {
      $cadence = $value('field_cadence_seconds');
      $original = $entity->isNew() ? NULL : $entity->get('field_cadence_seconds')->value;
      if ($cadence !== NULL && $cadence !== '' && (int) $cadence > 0 && (int) $cadence < self::MIN_CADENCE) {
        if ((string) $original === (string) $cadence) {
          \Drupal::messenger()->addWarning(t('This source polls every @s seconds, faster than the 5-minute minimum. It was imported that way; set 300 or more when you can.', ['@s' => $cadence]));
        }
        else {
          $form_state->setErrorByName('field_cadence_seconds][0][value', t('Poll cadence must be at least @min seconds (5 minutes). The poller runs every 5 minutes and providers rate-limit us.', ['@min' => self::MIN_CADENCE]));
        }
      }
    }
    foreach (['field_render_config' => 'Render settings', 'field_parameters' => 'Parameters'] as $field => $label) {
      $json = $entity->hasField($field) ? $value($field) : NULL;
      if (is_string($json) && trim($json) !== '') {
        $decoded = json_decode($json, TRUE);
        if (!is_array($decoded) || array_is_list($decoded) && $decoded !== []) {
          $form_state->setErrorByName($field . '][0][value', t('@label must be one JSON object, like {"layer": "MODIS_Terra_CorrectedReflectance_TrueColor"}.', ['@label' => $entity->getFieldDefinition($field)->getLabel()]));
        }
      }
    }
    // List-shaped JSON fields: legend entries and history sections.
    foreach (['field_legend' => 'Legend', 'field_sections' => 'History sections'] as $field => $label) {
      $json = $entity->hasField($field) ? $value($field) : NULL;
      if (is_string($json) && trim($json) !== '') {
        $decoded = json_decode($json, TRUE);
        if (!is_array($decoded) || !array_is_list($decoded)) {
          $form_state->setErrorByName($field . '][0][value', t('@label must be a JSON list, like [{"value": "L", "label": "LARGE AIRPORT", "color": "#ffffff"}].', ['@label' => $label]));
        }
      }
    }
    foreach (['field_overview_bbox', 'field_view_bbox', 'field_view_bbox_phone'] as $field) {
      $bbox = $entity->hasField($field) ? $value($field) : NULL;
      if (is_string($bbox) && trim($bbox) !== '' && !self::validBbox($bbox)) {
        $form_state->setErrorByName($field . '][0][value', t('Use four numbers: west,south,east,north in degrees, like -127,22,-65,51.'));
      }
    }
    if ($entity->hasField('field_machine_name')) {
      $machine = $value('field_machine_name');
      if (is_string($machine) && $machine !== '' && !preg_match('/^[a-z0-9][a-z0-9_-]{0,127}$/', $machine)) {
        $form_state->setErrorByName('field_machine_name][0][value', t('Use a machine name of lowercase letters, numbers, hyphens, or underscores, like weather or aircraft.'));
      }
    }
    if ($entity->hasField('field_color')) {
      $color = $value('field_color');
      $original = $entity->isNew() ? NULL : $entity->get('field_color')->value;
      if (is_string($color) && $color !== '' && $color !== $original && !preg_match('/^#([0-9a-f]{3}|[0-9a-f]{6})$/i', $color)) {
        $form_state->setErrorByName('field_color][0][value', t('Color must be a hex code like #d8b27a.'));
      }
    }
  }

  /**
   * After save: tell the editor what was derived, remember choices, warn on licensing.
   */
  public static function afterSave(array &$form, FormStateInterface $form_state): void {
    $entity = $form_state->getFormObject()->getEntity();
    $messenger = \Drupal::messenger();
    if ($notes = $form_state->get('gs_derived_notes')) {
      $messenger->addStatus(t('Filled in for you: @list.', ['@list' => implode('; ', array_map('strval', $notes))]));
    }
    \Drupal::service('gs_core.editor_context')->remember($entity);
    if ($entity->bundle() === 'gs_layer') {
      $tier = $entity->get('field_min_tier')->entity;
      $is_free = !$tier || (int) $tier->get('field_rank')->value === 0;
      if ($is_free) {
        foreach ($entity->get('field_sources')->referencedEntities() as $source) {
          $license = $source->get('field_license')->entity;
          if ($license && !$license->get('field_commercial_use')->isEmpty() && !$license->get('field_commercial_use')->value) {
            $messenger->addWarning(t('“@layer” is on the free, ad-supported plan, but its source “@source” uses @license, which does not allow commercial use. Set a paid minimum plan or use another source.', [
              '@layer' => $entity->label(),
              '@source' => $source->label(),
              '@license' => $license->label(),
            ]));
          }
        }
      }
    }
  }

  /**
   * Implements hook_ENTITY_TYPE_presave() for taxonomy terms.
   *
   * Terms with no description get the catalog's (layer groups ...).
   */
  #[Hook('taxonomy_term_presave')]
  public function termPresave(EntityInterface $term): void {
    if ($term instanceof ContentEntityInterface && $term->hasField('field_machine_name') && $term->get('description')->isEmpty()
      && ($text = $this->help->term($term->bundle(), (string) $term->get('field_machine_name')->value))) {
      $term->set('description', ['value' => $text, 'format' => 'plain_text']);
    }
  }

  /**
   * Implements hook_entity_field_access().
   *
   * Only user admins may change an account's plan; people can't upgrade themselves.
   */
  #[Hook('entity_field_access')]
  public function fieldAccess(string $operation, FieldDefinitionInterface $field_definition, AccountInterface $account, ?FieldItemListInterface $items = NULL): AccessResultInterface {
    if ($operation === 'edit' && $field_definition->getName() === 'field_plan_tier' && $field_definition->getTargetEntityTypeId() === 'user') {
      return AccessResult::forbiddenIf(!$account->hasPermission('administer users'))->cachePerPermissions();
    }
    return AccessResult::neutral();
  }

  /**
   * TRUE for "west,south,east,north" degrees with south < north.
   */
  public static function validBbox(string $bbox): bool {
    $p = array_map('trim', explode(',', $bbox));
    if (count($p) !== 4 || array_filter($p, static fn ($v) => !is_numeric($v))) {
      return FALSE;
    }
    [$w, $s, $e, $n] = array_map('floatval', $p);
    return $w >= -180 && $w <= 180 && $e >= -180 && $e <= 180 && $s >= -90 && $n <= 90 && $s < $n;
  }

  /**
   * Puts a description on the right element of a core field widget.
   */
  public static function setDescription(array &$widget, string $html): void {
    $markup = FieldFilteredMarkup::create($html);
    if (isset($widget[0]['value']) && is_array($widget[0]['value'])) {
      $widget[0]['value']['#description'] = $markup;
    }
    elseif (isset($widget[0]['target_id'])) {
      $widget[0]['target_id']['#description'] = $markup;
    }
    elseif (isset($widget['value']) && is_array($widget['value'])) {
      $widget['value']['#description'] = $markup;
    }
    elseif (isset($widget[0]) && is_array($widget[0])) {
      $widget[0]['#description'] = $markup;
    }
    else {
      $widget['#description'] = $markup;
    }
  }

}
