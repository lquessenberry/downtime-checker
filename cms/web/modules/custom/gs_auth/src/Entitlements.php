<?php

declare(strict_types=1);

namespace Drupal\gs_auth;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\gs_billing\Billing;

/**
 * Which packages an account owns: roles, live subscriptions and free-with-sign-in.
 */
final class Entitlements {

  public const ALL_ROLES = ['gs_member', 'gs_partner', 'administrator'];

  public function __construct(private readonly EntityTypeManagerInterface $etm) {}

  /**
   * @return string[]
   *   Package keys, in catalog order.
   */
  public function packages(AccountInterface $account): array {
    if ($account->isAnonymous()) {
      return [];
    }
    $catalog = Packages::all();
    if (array_intersect($account->getRoles(), self::ALL_ROLES)) {
      return array_keys($catalog);
    }
    $own = [];
    foreach ($catalog as $key => $p) {
      if (!empty($p['free_with_signin'])) {
        $own[$key] = TRUE;
      }
    }
    $byPlan = [];
    foreach ($catalog as $key => $p) {
      if ($p['plan']) {
        $byPlan[$p['plan']] = $key;
      }
    }
    $nodes = $this->etm->getStorage('node');
    try {
      if (!$this->etm->getStorage('node_type')->load('gs_subscription')) {
        return array_values(array_filter(array_keys($catalog), fn ($k) => isset($own[$k])));
      }
      $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')
        ->condition('field_account', $account->id())->condition('field_sub_status', Billing::LIVE, 'IN')->execute();
    }
    catch (\Throwable) {
      return array_values(array_filter(array_keys($catalog), fn ($k) => isset($own[$k])));
    }
    foreach ($nodes->loadMultiple($ids) as $sub) {
      $plan = $sub->get('field_plan')->entity;
      $m = (string) ($plan?->get('field_machine_name')->value ?? '');
      if ($m === Packages::ALL_PLAN) {
        return array_keys($catalog);
      }
      if (isset($byPlan[$m])) {
        $own[$byPlan[$m]] = TRUE;
      }
    }
    if (\Drupal::moduleHandler()->moduleExists('gs_commerce') && class_exists('\Drupal\gs_commerce\Flag') && \Drupal\gs_commerce\Flag::enabled()) {
      foreach (\Drupal::service('gs_commerce.entitlements')->bonusPackages($account) as $key) {
        if (isset($catalog[$key])) {
          $own[$key] = TRUE;
        }
      }
    }
    return array_values(array_filter(array_keys($catalog), fn ($k) => isset($own[$k])));
  }

  /**
   * Roles that follow a plan tier machine name (kept in step by Billing::syncTier).
   */
  public static function rolesForTier(?string $tier): array {
    return match ($tier) {
      'partner' => ['gs_member', 'gs_partner'],
      'member' => ['gs_member'],
      default => [],
    };
  }

}
