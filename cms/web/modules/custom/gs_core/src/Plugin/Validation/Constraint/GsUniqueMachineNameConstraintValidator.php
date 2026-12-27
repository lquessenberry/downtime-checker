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
    $entityType = $entity->getEntityTypeId();
    $query = \Drupal::entityTypeManager()->getStorage($entityType)->getQuery()
      ->accessCheck(FALSE)
      ->condition('field_machine_name', $value)
      ->range(0, 1);
    if ($entityType === 'taxonomy_term') {
      $query->condition('vid', $entity->bundle());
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
