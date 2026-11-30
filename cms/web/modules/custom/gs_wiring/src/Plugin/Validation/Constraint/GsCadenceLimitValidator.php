<?php

declare(strict_types=1);

namespace Drupal\gs_wiring\Plugin\Validation\Constraint;

use Symfony\Component\Validator\Constraint;
use Symfony\Component\Validator\ConstraintValidator;

/**
 * Validates GsCadenceLimit.
 *
 * Minimums: 300 s for every job, 180 s for civilian aircraft (adsb.lol, kept
 * within its daily budget), 900 s for military aircraft and GPS jamming (by
 * machine name) and for news feeds, or the job's own higher minimum.
 * Budget: cadence must keep requests/day within field_request_budget.
 */
final class GsCadenceLimitValidator extends ConstraintValidator {

  public const MIN = 300;
  public const MIN_SLOW = 900;
  public const SLOW_KEYS = ['poll-mil', 'poll-jamming', 'mil', 'jamming'];
  public const MIN_AIRCRAFT = 180;
  public const AIRCRAFT_KEYS = ['poll-aircraft', 'aircraft'];

  /**
   * Smallest allowed cadence for a job or feed entity.
   */
  public static function minimumFor($entity): int {
    $min = self::MIN;
    $key = (string) ($entity->hasField('field_machine_name') ? $entity->get('field_machine_name')->value : '');
    if (in_array($key, self::SLOW_KEYS, TRUE) || $entity->bundle() === 'gs_feed') {
      $min = self::MIN_SLOW;
    }
    elseif (in_array($key, self::AIRCRAFT_KEYS, TRUE) && $entity->bundle() === 'gs_job') {
      $min = self::MIN_AIRCRAFT;
    }
    if ($entity->hasField('field_min_cadence_seconds') && (int) $entity->get('field_min_cadence_seconds')->value > $min) {
      $min = (int) $entity->get('field_min_cadence_seconds')->value;
    }
    return $min;
  }

  public function validate(mixed $items, Constraint $constraint): void {
    if (!$items || $items->isEmpty()) {
      return;
    }
    $cadence = (int) $items->first()->value;
    if ($cadence <= 0) {
      return;
    }
    $entity = $items->getEntity();
    $name = $entity->label() ?? '';
    $min = self::minimumFor($entity);
    if ($cadence < $min) {
      $this->context->addViolation($constraint->tooFast, ['@min' => $min, '%name' => $name]);
      return;
    }
    if ($entity->hasField('field_request_budget') && (int) $entity->get('field_request_budget')->value > 0) {
      $budget = (int) $entity->get('field_request_budget')->value;
      $per_day = (int) ceil(86400 / $cadence);
      if ($per_day > $budget) {
        $this->context->addViolation($constraint->overBudget, ['@n' => $per_day, '@budget' => $budget, '%name' => $name]);
      }
    }
  }

}
