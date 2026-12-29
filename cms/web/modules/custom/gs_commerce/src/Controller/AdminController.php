<?php

declare(strict_types=1);

namespace Drupal\gs_commerce\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Link;
use Drupal\Core\Url;
use Drupal\gs_commerce\Catalog;
use Drupal\gs_commerce\Flag;
use Drupal\gs_commerce\Installer;
use Drupal\gs_commerce\StripeGuard;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Next.js-like dark Commerce dashboard on top of Drupal admin.
 */
final class AdminController extends ControllerBase {

  public function __construct(
    private readonly Catalog $catalog,
    private readonly StripeGuard $stripe,
    private readonly Installer $installer,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self(
      $container->get('gs_commerce.catalog'),
      $container->get('gs_commerce.stripe_guard'),
      $container->get('gs_commerce.installer'),
    );
  }

  public function dashboard(): array {
    $flag = Flag::enabled();
    $mode = $this->stripe->modeLabel();
    $orders = 0;
    $products = 0;
    if ($flag && $this->moduleHandler()->moduleExists('commerce_order')) {
      $orders = (int) $this->entityTypeManager()->getStorage('commerce_order')->getQuery()->accessCheck(FALSE)->count()->execute();
      $products = (int) $this->entityTypeManager()->getStorage('commerce_product')->getQuery()->accessCheck(FALSE)->count()->execute();
    }
    $subs = 0;
    if ($this->entityTypeManager()->getStorage('node_type')->load('gs_subscription')) {
      $subs = (int) $this->entityTypeManager()->getStorage('node')->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->count()->execute();
    }
    $donations = count(\Drupal::keyValue('gs_billing_donations')->getAll());
    $html = '<div class="gs-commerce-admin">';
    $html .= '<header class="gs-commerce-admin__hero"><p class="gs-commerce-admin__kicker">Global Status</p><h1>Commerce</h1>';
    $html .= '<p>Drupal Commerce catalog for the existing plans and Will Casey layer packages. Stripe stays in test mode. Live keys are refused.</p></header>';
    $html .= '<div class="gs-commerce-admin__stats">';
    $html .= $this->stat('Flag', $flag ? 'On' : 'Off');
    $html .= $this->stat('Stripe', $mode);
    $html .= $this->stat('Products', (string) $products);
    $html .= $this->stat('Orders', (string) $orders);
    $html .= $this->stat('gs_billing subscriptions', (string) $subs);
    $html .= $this->stat('Donations recorded', (string) $donations);
    $html .= '</div>';
    $pending = \Drupal::hasService('gs_commerce.entitlements') ? \Drupal::service('gs_commerce.entitlements')->pendingReplacements() : [];
    if ($pending) {
      $link = static fn ($n): string => '<a href="/node/' . (int) $n . '">#' . (int) $n . '</a>';
      $html .= '<section class="gs-commerce-admin__card"><h2>Unfinished plan switches (' . count($pending) . ')</h2>';
      $html .= '<p>Stripe did not confirm ending a replaced subscription or applying its prorated credit. Cron and later webhooks retry these.</p><ul class="gs-commerce-admin__list">';
      foreach ($pending as $id => $row) {
        $open = array_keys(array_filter((array) ($row['replaced'] ?? []), static fn ($v): bool => in_array($v, ['pending', 'error'], TRUE)));
        $uid = (int) ($row['uid'] ?? 0);
        $html .= '<li>User <a href="/user/' . $uid . '">' . $uid . '</a>: ' . (empty($row['settle_error']) ? implode(', ', array_map($link, $open)) . ' still renewing in Stripe, replaced by ' : 'prorated credit not yet applied to ') . $link($id)
          . ' · since ' . htmlspecialchars((string) ($row['at'] ?? ''), ENT_QUOTES) . ' · attempts ' . (int) ($row['attempts'] ?? 1) . '</li>';
      }
      $html .= '</ul></section>';
    }
    $html .= '<section class="gs-commerce-admin__card"><h2>Catalog</h2><ul class="gs-commerce-admin__list">';
    foreach ($this->catalog->plans() as $plan) {
      $html .= '<li><strong>' . htmlspecialchars($plan['label'], ENT_QUOTES) . '</strong> · ' . htmlspecialchars($plan['sku'], ENT_QUOTES) . ' · ' . ((int) $plan['price_cents'] / 100) . ' USD</li>';
    }
    $html .= '</ul></section>';
    $html .= '<section class="gs-commerce-admin__card"><h2>Nine brand sites</h2><ul class="gs-commerce-admin__brands">';
    foreach (Catalog::BRANDS as $domain => $label) {
      $html .= '<li data-brand="' . htmlspecialchars($domain, ENT_QUOTES) . '">' . htmlspecialchars($label, ENT_QUOTES) . '</li>';
    }
    $html .= '</ul><p>Each brand site uses its existing dark theme. Package gating is unchanged.</p></section>';
    $html .= '<p class="gs-commerce-admin__links">';
    $html .= Link::fromTextAndUrl($this->t('Commerce settings'), Url::fromRoute('gs_commerce.settings'))->toString() . ' · ';
    $html .= Link::fromTextAndUrl($this->t('Patron bonus add-ons'), Url::fromRoute('gs_commerce.addons'))->toString() . ' · ';
    $html .= Link::fromTextAndUrl($this->t('Existing billing revenue'), Url::fromRoute('gs_billing.revenue'))->toString();
    if ($flag && $this->moduleHandler()->moduleExists('commerce_order')) {
      $html .= ' · <a href="/admin/commerce/orders">Commerce orders</a> · <a href="/admin/commerce/products">Commerce products</a>';
    }
    $html .= '</p></div>';
    return [
      '#attached' => ['library' => ['gs_commerce/admin']],
      '#cache' => ['max-age' => 0],
      '#markup' => $html,
    ];
  }

  private function stat(string $label, string $value): string {
    return '<div class="gs-commerce-admin__stat"><span>' . htmlspecialchars($label, ENT_QUOTES) . '</span><strong>' . htmlspecialchars($value, ENT_QUOTES) . '</strong></div>';
  }

}
