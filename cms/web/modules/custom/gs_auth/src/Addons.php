<?php

declare(strict_types=1);

namespace Drupal\gs_auth;

use Drupal\Core\Session\AccountInterface;
use Drupal\gs_billing\Billing;

/**
 * Subscriber add-ons (stub): private extras for current paying subscribers only.
 * Non-subscribers never see them listed; members learn about them after subscribing.
 * These are our own additions; Will's layers and features are not part of them.
 */
final class Addons {

  public static function all(): array {
    return [
      'qe-briefings' => ['label' => 'QuietEarth briefings', 'teaser' => 'A dry, darker weekly digest of what went quiet on the globe (stub).'],
      'qe-night-frame' => ['label' => 'Night frame', 'teaser' => 'A darker frame and palette around the globe on QuietEarth (stub).'],
      'qe-dossiers' => ['label' => 'Dossiers', 'teaser' => 'Longer satirical write-ups for subscribers (stub).'],
    ];
  }

  /**
   * A current subscriber: a live subscription on a paid plan.
   */
  public static function isSubscriber(AccountInterface $account): bool {
    if ($account->isAnonymous()) {
      return FALSE;
    }
    $nodes = \Drupal::entityTypeManager()->getStorage('node');
    try {
      if (!\Drupal::entityTypeManager()->getStorage('node_type')->load('gs_subscription')) {
        return FALSE;
      }
      $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')
        ->condition('field_account', $account->id())->condition('field_sub_status', Billing::LIVE, 'IN')->execute();
    }
    catch (\Throwable) {
      return FALSE;
    }
    foreach ($nodes->loadMultiple($ids) as $sub) {
      if ((int) ($sub->get('field_plan')->entity?->get('field_price_cents')->value ?? 0) > 0) {
        return TRUE;
      }
    }
    return FALSE;
  }

  /**
   * Add-on keys the account may use; [] for non-subscribers.
   */
  public static function entitled(AccountInterface $account): array {
    return self::isSubscriber($account) ? array_keys(self::all()) : [];
  }

}
