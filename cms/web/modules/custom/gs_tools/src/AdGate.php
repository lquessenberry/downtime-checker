<?php

declare(strict_types=1);

namespace Drupal\gs_tools;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Session\AccountInterface;

/**
 * Who sees ad-slot containers on the public tool pages.
 *
 * Visitors and free accounts see the containers. A signed-in account whose plan
 * tier is anything other than "free" (a paying Member) gets no ad markup at
 * all. No ad network script is loaded here: the containers are reserved space
 * until an ad network is switched on in the settings.
 */
final class AdGate {

  public function __construct(
    private readonly AccountInterface $current,
    private readonly EntityTypeManagerInterface $etm,
    private readonly ConfigFactoryInterface $configFactory,
  ) {}

  /** Slot names in page order. */
  public const SLOTS = ['top', 'middle', 'bottom'];

  public function isAdFree(?AccountInterface $account = NULL): bool {
    $account ??= $this->current;
    if ($account->isAnonymous()) {
      return FALSE;
    }
    $user = $this->etm->getStorage('user')->load($account->id());
    if (!$user || !$user->hasField('field_plan_tier') || $user->get('field_plan_tier')->isEmpty()) {
      return FALSE;
    }
    $term = $user->get('field_plan_tier')->entity;
    if (!$term || !$term->hasField('field_machine_name')) {
      return FALSE;
    }
    $tier = (string) $term->get('field_machine_name')->value;
    return $tier !== '' && $tier !== 'free';
  }

  /**
   * Slot containers for a page, or none for an ad-free Member.
   *
   * @return list<array{id: string, name: string, live: bool, client: string}>
   */
  public function slots(string $page): array {
    // With gs_ads on, its gate is the single decider (allowlist, exclusions,
    // env switch, publisher id, consent). This class keeps the Member check.
    if (\Drupal::hasService('gs_ads.gate')) {
      return \Drupal::service('gs_ads.gate')->slots($page);
    }
    if ($this->isAdFree()) {
      return [];
    }
    $cfg = $this->configFactory->get('gs_tools.settings');
    $client = trim((string) $cfg->get('ad_client'));
    $live = (bool) $cfg->get('ads_enabled') && $client !== '';
    $out = [];
    foreach (self::SLOTS as $name) {
      $out[] = ['id' => 'gs-ad-' . $page . '-' . $name, 'name' => $name, 'live' => $live, 'client' => $live ? $client : ''];
    }
    return $out;
  }

}
