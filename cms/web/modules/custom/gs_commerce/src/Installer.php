<?php

declare(strict_types=1);

namespace Drupal\gs_commerce;

use Drupal\commerce_price\Price;
use Drupal\commerce_product\Entity\Product;
use Drupal\commerce_product\Entity\ProductVariation;
use Drupal\commerce_recurring\Entity\BillingSchedule;
use Drupal\commerce_store\Entity\Store;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Extension\ModuleInstallerInterface;
use Psr\Log\LoggerInterface;

/**
 * Enables Commerce modules, seeds the existing catalog, and configures Stripe test mode.
 */
final class Installer {

  public const MODULES = [
    'commerce_product',
    'commerce_cart',
    'commerce_checkout',
    'commerce_payment',
    'commerce_stripe',
    'commerce_recurring',
  ];

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly ModuleInstallerInterface $installer,
    private readonly ConfigFactoryInterface $config,
    private readonly Catalog $catalog,
    private readonly StripeGuard $stripe,
    private readonly LoggerInterface $logger,
  ) {}

  public function enableStack(): void {
    $missing = [];
    foreach (self::MODULES as $module) {
      if (!\Drupal::moduleHandler()->moduleExists($module)) {
        $missing[] = $module;
      }
    }
    if ($missing) {
      $req = DRUPAL_ROOT . '/modules/contrib/commerce_stripe/src/Install/Requirements/CommerceStripeRequirements.php';
      if (is_file($req)) {
        require_once $req;
      }
      $this->installer->install($missing, TRUE);
      $this->etm->clearCachedDefinitions();
      \Drupal::service('entity.memory_cache')->deleteAll();
    }
    $this->ensureStore();
    $this->ensureSchedules();
    $this->ensureGateway();
    $this->ensurePackagePlans();
    $this->seedCatalog();
  }

  /**
   * Makes sure gs_auth's TEST package plans exist before the catalog is seeded.
   *
   * A database that already had gs_plan nodes when the packages were added has
   * no pkg-* plans, and Catalog::plans() reads the database only, so pkg-home
   * and the other package products were never created. gs_auth owns these
   * placeholder plans (names and prices from Packages::plans()); this only
   * calls its existing create-once helper.
   */
  public function ensurePackagePlans(): void {
    $handler = \Drupal::moduleHandler();
    if (!$handler->moduleExists('gs_auth')) {
      return;
    }
    $handler->loadInclude('gs_auth', 'install');
    if (function_exists('_gs_auth_ensure_plans')) {
      $made = _gs_auth_ensure_plans();
      if ($made) {
        $this->logger->notice('Created missing gs_auth package plans: @p', ['@p' => implode(', ', $made)]);
      }
    }
  }

  public function ensureStore(): void {
    if (!\Drupal::moduleHandler()->moduleExists('commerce_store')) {
      return;
    }
    $storage = $this->etm->getStorage('commerce_store');
    if ($storage->loadMultiple()) {
      return;
    }
    $store = Store::create([
      'type' => 'online',
      'uid' => 1,
      'name' => 'Global Status',
      'mail' => 'billing@globalstatus.app',
      'default_currency' => 'USD',
      'timezone' => 'America/Chicago',
      'address' => [
        'country_code' => 'US',
        'administrative_area' => 'TX',
        'locality' => 'Austin',
        'postal_code' => '78701',
        'address_line1' => 'Global Status',
      ],
      'is_default' => TRUE,
    ]);
    $store->save();
  }

  public function ensureSchedules(): void {
    if (!\Drupal::moduleHandler()->moduleExists('commerce_recurring')) {
      return;
    }
    $storage = $this->etm->getStorage('commerce_billing_schedule');
    foreach (['month' => 'gs_monthly', 'year' => 'gs_yearly'] as $unit => $id) {
      if ($storage->load($id)) {
        continue;
      }
      $storage->create([
        'id' => $id,
        'label' => $unit === 'year' ? 'Yearly' : 'Monthly',
        'displayLabel' => $unit === 'year' ? 'Yearly' : 'Monthly',
        'billingType' => BillingSchedule::BILLING_TYPE_PREPAID,
        'plugin' => 'rolling',
        'configuration' => [
          'interval' => ['unit' => $unit, 'number' => 1],
        ],
      ])->save();
    }
  }

  public function ensureGateway(): void {
    if (!\Drupal::moduleHandler()->moduleExists('commerce_payment')) {
      return;
    }
    GatewaySecrets::scrub();
    if ($this->stripe->liveKeyPresent()) {
      $this->logger->error('Live Stripe keys are blocked. Commerce Stripe gateway was not configured.');
      return;
    }
    $storage = $this->etm->getStorage('commerce_payment_gateway');
    $gateway = $storage->load('gs_stripe_test');
    $secret = $this->stripe->testSecretReady() ? $this->stripe->secret() : '';
    $publishable = $this->stripe->testPublishableReady() ? $this->stripe->publishable() : '';
    $values = [
      'id' => 'gs_stripe_test',
      'label' => 'Stripe (test mode)',
      'plugin' => 'stripe_payment_element',
      'configuration' => [
        'mode' => 'test',
        'publishable_key' => $publishable,
        // Never stored. docker/env/settings.env.php overrides these at runtime.
        'secret_key' => '',
        'webhook_signing_secret' => '',
        'payment_method_types' => ['credit_card'],
      ],
      // Stay disabled where no runtime override supplies the secret.
      'status' => $secret !== '' && $publishable !== ''
        && (bool) \Drupal\Core\Site\Settings::get('gs_commerce_gateway_override', FALSE),
    ];
    if ($gateway) {
      $gateway->set('configuration', $values['configuration']);
      $gateway->set('status', $values['status']);
      $gateway->save();
      return;
    }
    $storage->create($values)->save();
  }

  public function seedCatalog(): void {
    if (!\Drupal::moduleHandler()->moduleExists('commerce_product')) {
      return;
    }
    $store = $this->defaultStore();
    if (!$store) {
      return;
    }
    foreach ($this->catalog->plans() as $plan) {
      if ((int) $plan['price_cents'] < 0) {
        continue;
      }
      $this->ensureProduct((int) $store->id(), $plan, FALSE);
      if ((int) $plan['price_cents'] > 0) {
        $once = $plan;
        $once['sku'] = $plan['sku'] . '-once';
        $once['label'] = $plan['label'] . ' (one period)';
        $this->ensureProduct((int) $store->id(), $once, TRUE);
      }
    }
    $this->ensureProduct((int) $store->id(), [
      'sku' => 'donation',
      'label' => 'Donation',
      'price_cents' => 100,
      'interval' => 'month',
      'kind' => 'donation',
    ], TRUE);
  }

  /**
   * Copies existing gs_billing subscriptions into Commerce without deleting them.
   */
  public function migrateExisting(): array {
    $copied = 0;
    $kept = 0;
    if (!\Drupal::entityTypeManager()->getStorage('node_type')->load('gs_subscription')) {
      return ['copied' => 0, 'kept' => 0];
    }
    $nodes = $this->etm->getStorage('node');
    $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->execute();
    $map = \Drupal::keyValue('gs_commerce_migration');
    foreach ($nodes->loadMultiple($ids) as $sub) {
      $kept++;
      $key = 'sub-' . $sub->id();
      if ($map->get($key)) {
        continue;
      }
      $map->set($key, [
        'gs_subscription' => (int) $sub->id(),
        'status' => (string) $sub->get('field_sub_status')->value,
        'plan' => (string) ($sub->get('field_plan')->entity?->get('field_machine_name')->value ?? ''),
        'account' => (int) ($sub->get('field_account')->target_id ?? 0),
        'migrated' => TRUE,
      ]);
      $copied++;
    }
    return ['copied' => $copied, 'kept' => $kept];
  }

  private function defaultStore(): ?object {
    $stores = $this->etm->getStorage('commerce_store')->loadMultiple();
    return $stores ? reset($stores) : NULL;
  }

  /**
   * @param array<string, mixed> $plan
   */
  private function ensureProduct(int $store_id, array $plan, bool $one_time): void {
    $sku = (string) $plan['sku'];
    $variations = $this->etm->getStorage('commerce_product_variation')->loadByProperties(['sku' => $sku]);
    if ($variations) {
      return;
    }
    $price = new Price(number_format(((int) $plan['price_cents']) / 100, 2, '.', ''), 'USD');
    $variation_values = [
      'type' => 'default',
      'sku' => $sku,
      'title' => (string) $plan['label'],
      'price' => $price,
      'status' => 1,
    ];
    if (!$one_time && \Drupal::moduleHandler()->moduleExists('commerce_recurring') && ($plan['kind'] ?? '') !== 'donation') {
      $variation_values['billing_schedule'] = (($plan['interval'] ?? 'month') === 'year') ? 'gs_yearly' : 'gs_monthly';
      $variation_values['subscription_type'] = ['target_plugin_id' => 'product_variation', 'target_plugin_configuration' => []];
    }
    $variation = ProductVariation::create($variation_values);
    $variation->save();
    Product::create([
      'type' => 'default',
      'title' => (string) $plan['label'],
      'stores' => [$store_id],
      'variations' => [$variation],
      'status' => 1,
    ])->save();
  }

}
