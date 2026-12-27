<?php

declare(strict_types=1);

namespace Drupal\gs_core\Plugin\Validation\Constraint;

use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\ConstraintValidator;

/**
 * Checks field_machine_name uniqueness within the entity bundle or vocabulary.
 */
final class GsUniqueMachineNameConstraintValidator extends ConstraintValidator {

  /**
   * {@inheritdoc}
   */
  public function validate(mixed $items, Constraint $constraint): void {
    if (!$items || !$items->first()) {
      return;
    }
    $entity = $items->getEntity();
    $value = trim((string) $items->value);
    if ($value === '') {
      return;
    }
    if (!preg_match('/^[a-z0-9][a-z0-9_-]{0,127}$/', $value)) {
      $this->context->addViolation('Use a machine name of lowercase letters, numbers, hyphens, or underscores, like weather or aircraft.');
      return;
    }
    $entityType = $entity->getEntityTypeId();
    $query = \Drupal::entityTypeManager()->getStorage($entityType)->getQuery()
      ->accessCheck(FALSE)
      ->condition('field_machine_name', $value)
      ->range(0, 1);
    if ($entityType === 'taxonomy_term') {
      // Machine names are unique inside one vocabulary. A topic named weather
      // must not block a layer group named weather.
      $vid = method_exists($entity, 'bundle') ? (string) $entity->bundle() : '';
      if ($entity->hasField('vid') && !$entity->get('vid')->isEmpty()) {
        $vid = (string) $entity->get('vid')->target_id;
      }
      $query->condition('vid', $vid);
    }
    else {
      $query->condition($entity->getEntityType()->getKey('bundle'), $entity->bundle());
    }
    if (!$entity->isNew()) {
      $query->condition($entity->getEntityType()->getKey('id'), $entity->id(), '<>');
    }
    if ($query->execute()) {
      $this->context->addViolation($constraint->message, [
        '@entity_type' => (string) $entity->getEntityType()->getSingularLabel(),
        '%value' => $value,
      ]);
    }
  }

}
