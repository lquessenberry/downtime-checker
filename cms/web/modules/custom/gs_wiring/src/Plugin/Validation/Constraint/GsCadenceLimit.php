<?php

declare(strict_types=1);

namespace Drupal\gs_wiring\Plugin\Validation\Constraint;

use Drupal\Core\StringTranslation\TranslatableMarkup;
use Drupal\Core\Validation\Attribute\Constraint;
use Symfony\Component\Validator\Constraint as SymfonyConstraint;

/**
 * Poll cadence and request-budget limits for jobs and feeds.
 */
#[Constraint(
  id: 'GsCadenceLimit',
  label: new TranslatableMarkup('Global Status cadence limit', [], ['context' => 'Validation']),
)]
final class GsCadenceLimit extends SymfonyConstraint {

  public string $tooFast = 'Cadence must be at least @min seconds for %name. Providers rate-limit us, and the poller ticks every 5 minutes.';

  public string $overBudget = '%name would make about @n requests a day at this cadence, over its budget of @budget.';

}
