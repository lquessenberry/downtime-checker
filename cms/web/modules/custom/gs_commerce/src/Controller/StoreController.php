<?php

declare(strict_types=1);

namespace Drupal\gs_commerce\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Link;
use Drupal\Core\Url;
use Drupal\gs_auth\Packages;
use Drupal\gs_billing\Billing;
use Drupal\gs_commerce\Catalog;
use Drupal\gs_commerce\Flag;
use Drupal\gs_commerce\StripeGuard;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

/**
 * Dark brand storefront for existing plans and packages.
 */
final class StoreController extends ControllerBase {

  public function __construct(
    private readonly Catalog $catalog,
    private readonly StripeGuard $stripe,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_commerce.catalog'), $container->get('gs_commerce.stripe_guard'));
  }

  public function store(): array {
    if (!Flag::enabled()) {
      throw new NotFoundHttpException();
    }
    $build = [
      '#attached' => ['library' => ['gs_commerce/store']],
      '#cache' => ['max-age' => 0],
      '#attributes' => ['class' => ['gs-store']],
    ];
    $mode = $this->stripe->modeLabel();
    $notice = $mode === 'blocked'
      ? $this->t('Stripe live keys are blocked on this site.')
      : $this->t('Stripe Checkout is running in test/sandbox mode. No live charges are taken. Prices below are the existing draft plans.');
    $html = '<div class="gs-store"><p class="gs-store__notice" role="note"><strong>' . $this->t('Test mode:') . '</strong> ' . $notice . '</p>';
    $html .= '<p>' . $this->t('The globe stays free and open. Layer packages unlock the existing gated layers after payment.') . '</p>';
    $html .= '<div class="gs-store__grid">';
    foreach ($this->catalog->plans() as $plan) {
      if ((int) $plan['price_cents'] === 0) {
        continue;
      }
      $sale = $this->config('gs_commerce.settings')->get('package_sale') ?: [];
      $pkg = (string) ($plan['package'] ?? '');
      if ($pkg !== '' && $pkg !== '*' && array_key_exists($pkg, $sale) && empty($sale[$pkg])) {
        continue;
      }
      $price = Billing::money((int) $plan['price_cents']) . ' / ' . (($plan['interval'] ?? 'month') === 'year' ? 'year' : 'month');
      $html .= '<article class="gs-store__card" data-sku="' . htmlspecialchars($plan['sku'], ENT_QUOTES) . '">';
      $html .= '<h2>' . htmlspecialchars($plan['label'], ENT_QUOTES) . '</h2>';
      $html .= '<p class="gs-store__price">' . htmlspecialchars($price, ENT_QUOTES) . '</p>';
      if ($pkg && isset(Packages::all()[$pkg]['note'])) {
        $html .= '<p class="gs-store__note">' . htmlspecialchars(Packages::all()[$pkg]['note'], ENT_QUOTES) . '</p>';
      }
      if ($pkg === 'radio') {
        $html .= '<p><a href="/wiki/pyrateradio-home">PyrateRadio guides</a></p>';
      }
      $html .= '<p>' . Link::fromTextAndUrl($this->t('Subscribe'), Url::fromRoute('gs_commerce.buy', ['sku' => $plan['sku']], ['query' => ['kind' => 'subscription']]))->toString() . '</p>';
      $html .= '<p>' . Link::fromTextAndUrl($this->t('Buy one period'), Url::fromRoute('gs_commerce.buy', ['sku' => $plan['sku']], ['query' => ['kind' => 'one_time']]))->toString() . '</p>';
      $html .= '</article>';
    }
    $html .= '</div>';
    $html .= '<p class="gs-store__donate"><a href="' . Url::fromRoute('gs_commerce.donate')->toString() . '">' . $this->t('Donate') . '</a></p></div>';
    $build['store'] = ['#markup' => $html];
    return $build;
  }

  public function thanks(): array {
    if (!Flag::enabled()) {
      throw new NotFoundHttpException();
    }
    return [
      '#attached' => ['library' => ['gs_commerce/store']],
      '#cache' => ['max-age' => 0],
      '#markup' => '<div class="gs-store"><p>' . $this->t('Thanks. If the payment went through, access updates in a moment (Stripe test mode). If you canceled Checkout, you have not been charged.') . '</p><p><a href="' . Url::fromRoute('gs_commerce.store')->toString() . '">' . $this->t('Back to plans') . '</a></p></div>',
    ];
  }

}
