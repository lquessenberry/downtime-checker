<?php

declare(strict_types=1);

namespace Drupal\gs_core\Plugin\Validation\Constraint;

use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\Core\Validation\Attribute\Constraint;
use Symfony\Component\Validator\Constraint as SymfonyConstraint;

/**
 * Machine names are unique inside one bundle or vocabulary, not across all of them.
 */
#[Constraint(
  id: 'GsUniqueMachineName',
  label: new TranslatableMarkup('Unique machine name in this bundle', [], ['context' => 'Validation']),
)]
final class GsUniqueMachineNameConstraint extends SymfonyConstraint {

  public string $message = 'A @entity_type with machine name %value already exists in this group.';

}
