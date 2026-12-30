<?php

declare(strict_types=1);

namespace Drupal\gs_commerce;

use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\gs_auth\Addons;
use Drupal\gs_auth\Packages;

/**
 * Existing approved plans, Will Casey layer packages, and subscriber add-ons.
 *
 * Prices and locked layers are read from gs_plan nodes and Packages/Addons.
 * This catalog does not invent prices or add-on features.
 */
final class Catalog {

  public const BRANDS = [
    'globalstatus.app' => 'Global Status',
    'quietearth.us' => 'QuietEarth',
    'sdr-mesh.app' => 'SDR Mesh',
    'globalsims.app' => 'Global Sims',
    'globalwarhistory.app' => 'Global War History',
    'globalbigfootsightings.app' => 'Global Bigfoot Sightings',
    'globalbiblehistory.app' => 'Global Bible History',
    'globalhistory.app' => 'Global History',
    'noglobe.app' => 'NoGlobe',
  ];

  public function __construct(private readonly ?EntityTypeManagerInterface $etm = NULL) {}

  /**
   * @return array<string, array<string, mixed>>
   */
  public function packages(): array {
    return Packages::all();
  }

  /**
   * @return array<string, array<string, string>>
   */
  public function addons(): array {
    return Addons::all();
  }

  /**
   * Seeded TEST plans plus package plans already created by gs_auth.
   *
   * @return list<array<string, mixed>>
   */
  public function plans(): array {
    $out = [];
    if ($this->etm && $this->etm->getStorage('node_type')->load('gs_plan')) {
      $storage = $this->etm->getStorage('node');
      $ids = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_plan')->condition('status', 1)->sort('field_weight')->execute();
      foreach ($storage->loadMultiple($ids) as $plan) {
        $status = (string) ($plan->get('field_status')->value ?: 'active');
        if ($status !== 'active') {
          continue;
        }
        $machine = (string) $plan->get('field_machine_name')->value;
        $out[] = [
          'sku' => $machine,
          'label' => $plan->label(),
          'price_cents' => (int) $plan->get('field_price_cents')->value,
          'interval' => (string) ($plan->get('field_billing_interval')->value ?: 'month'),
          'trial_days' => (int) $plan->get('field_trial_days')->value,
          'kind' => $this->kindForSku($machine),
          'package' => $this->packageForSku($machine),
          'nid' => (int) $plan->id(),
        ];
      }
    }
    if ($out) {
      return $out;
    }
    return $this->plansFromSeed();
  }

  /**
   * @return list<array<string, mixed>>
   */
  public function plansFromSeed(?string $root = NULL): array {
    $root ??= dirname(__DIR__, 2);
    $out = [];
    $path = $root . '/gs_billing/seed/plans.json';
    $data = is_file($path) ? json_decode((string) file_get_contents($path), TRUE) : [];
    foreach (($data['items'] ?? []) as $item) {
      if (!is_array($item) || empty($item['id'])) {
        continue;
      }
      $out[] = [
        'sku' => (string) $item['id'],
        'label' => (string) ($item['label'] ?? $item['id']),
        'price_cents' => (int) ($item['price_cents'] ?? 0),
        'interval' => (($item['interval'] ?? 'month') === 'year') ? 'year' : 'month',
        'trial_days' => (int) ($item['trial_days'] ?? 0),
        'kind' => 'subscription',
        'package' => $this->packageForSku((string) $item['id']),
      ];
    }
    foreach (Packages::plans() as $machine => $p) {
      $out[] = [
        'sku' => $machine,
        'label' => $p['label'],
        'price_cents' => (int) $p['price_cents'],
        'interval' => 'month',
        'trial_days' => 0,
        'kind' => 'package',
        'package' => (string) $p['package'],
      ];
    }
    return $out;
  }

  public function plan(string $sku): ?array {
    foreach ($this->plans() as $plan) {
      if ($plan['sku'] === $sku) {
        return $plan;
      }
    }
    return NULL;
  }

  public function kindForSku(string $sku): string {
    if ($sku === 'donation') {
      return 'donation';
    }
    if (str_starts_with($sku, 'pkg-') || $sku === Packages::ALL_PLAN) {
      return 'package';
    }
    return 'subscription';
  }

  public function packageForSku(string $sku): string {
    if ($sku === Packages::ALL_PLAN || in_array($sku, ['supporter-monthly', 'supporter-yearly', 'pro-monthly', 'pro-yearly', 'org-monthly', 'org-yearly'], TRUE)) {
      return '*';
    }
    foreach (Packages::all() as $key => $p) {
      if (($p['plan'] ?? '') === $sku) {
        return $key;
      }
    }
    return '';
  }

  /**
   * One-time purchase uses the existing plan price for one billing period.
   *
   * @return array<string, mixed>|null
   */
  public function oneTimeOffer(string $sku): ?array {
    $plan = $this->plan($sku);
    if (!$plan || (int) $plan['price_cents'] <= 0) {
      return NULL;
    }
    $plan['kind'] = 'one_time';
    $plan['sku'] = $sku . '-once';
    $plan['source_sku'] = $sku;
    return $plan;
  }

}
