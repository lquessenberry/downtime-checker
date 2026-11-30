<?php

declare(strict_types=1);

namespace Drupal\gs_preview\Hook;

use Drupal\Core\Entity\ContentEntityFormInterface;
use Drupal\Core\Entity\ContentEntityInterface;
use Drupal\Core\Entity\EntityInterface;
use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Hook\Attribute\Hook;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\StringTranslation\StringTranslationTrait;
use Drupal\gs_preview\Controller\PreviewController;
use Drupal\gs_preview\PreviewContext;
use Drupal\gs_preview\PreviewToken;

/**
 * Preview pane on app edit forms; save counter on catalog saves.
 */
final class PreviewHooks {

  use StringTranslationTrait;

  /** Config forms that edit app data (pane without an entity). */
  private const CONFIG_FORMS = ['gs_app_data_nuke_settings'];

  public function __construct(
    private readonly PreviewContext $context,
    private readonly AccountInterface $currentUser,
  ) {}

  #[Hook('theme')]
  public function theme(): array {
    return [
      'gs_preview_pane' => [
        'variables' => ['mode' => 'form', 'app_url' => '', 'entity_label' => ''],
      ],
    ];
  }

  #[Hook('form_alter')]
  public function formAlter(array &$form, FormStateInterface $form_state, string $form_id): void {
    if (!$this->currentUser->hasPermission(PreviewToken::PERMISSION)) {
      return;
    }
    $entity = NULL;
    $object = $form_state->getFormObject();
    if ($object instanceof ContentEntityFormInterface) {
      $e = $object->getEntity();
      if (!in_array($e->getEntityTypeId(), ['node', 'taxonomy_term'], TRUE) || !$this->context->isAppBundle($e->getEntityTypeId(), $e->bundle())) {
        return;
      }
      if (str_ends_with($form_id, '_delete_form')) {
        return;
      }
      $entity = self::describe($e);
    }
    elseif (!in_array($form_id, self::CONFIG_FORMS, TRUE)) {
      return;
    }
    else {
      $entity = ['type' => 'config', 'bundle' => $form_id, 'id' => NULL, 'key' => NULL, 'label' => (string) ($form['#title'] ?? '')];
    }

    $form['actions']['gs_preview_toggle'] = [
      '#type' => 'html_tag',
      '#tag' => 'button',
      '#value' => $this->t('App preview'),
      '#weight' => 90,
      '#attributes' => [
        'type' => 'button',
        'class' => ['button', 'gs-preview-toggle'],
        'data-gs-preview-toggle' => '',
        'aria-controls' => 'gs-preview-pane',
        'aria-expanded' => 'false',
        'title' => $this->t('Show the app next to this form (Alt+P)'),
      ],
    ];
    $form['gs_preview_pane'] = [
      '#theme' => 'gs_preview_pane',
      '#mode' => 'form',
      '#app_url' => $this->context->appUrl(),
      '#entity_label' => $entity['label'] ?? '',
      '#weight' => 1000,
    ];
    /** @var \Drupal\gs_preview\Controller\PreviewController $controller */
    $controller = \Drupal::classResolver()->getInstanceFromDefinition(PreviewController::class);
    $form['#attached']['library'][] = 'gs_preview/pane';
    $form['#attached']['drupalSettings']['gsPreview'] = $controller->settings($entity);
    $form['#cache']['max-age'] = 0;
  }

  /**
   * Type, bundle, id, machine name and label of the edited entity.
   */
  public static function describe(ContentEntityInterface $e): array {
    $key = $e->hasField('field_machine_name') && !$e->get('field_machine_name')->isEmpty() ? (string) $e->get('field_machine_name')->value : NULL;
    return [
      'type' => $e->getEntityTypeId(),
      'bundle' => $e->bundle(),
      'id' => $e->isNew() ? NULL : (int) $e->id(),
      'key' => $key,
      'label' => (string) $e->label(),
    ];
  }

  #[Hook('entity_insert')]
  public function entityInsert(EntityInterface $entity): void {
    $this->touch($entity);
  }

  #[Hook('entity_update')]
  public function entityUpdate(EntityInterface $entity): void {
    $this->touch($entity);
  }

  #[Hook('entity_delete')]
  public function entityDelete(EntityInterface $entity): void {
    $this->touch($entity);
  }

  private function touch(EntityInterface $entity): void {
    if (in_array($entity->getEntityTypeId(), ['node', 'taxonomy_term', 'media'], TRUE)) {
      $this->context->bump();
    }
  }

}
