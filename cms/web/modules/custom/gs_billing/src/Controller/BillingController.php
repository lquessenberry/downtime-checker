<?php

declare(strict_types=1);

namespace Drupal\gs_billing\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Link;
use Drupal\Core\Url;
use Drupal\gs_billing\Billing;
use Drupal\gs_billing\Form\SubscribeForm;
use Drupal\gs_support\Markdown;
use Symfony\Component\DependencyInjection\ContainerInterface;

/**
 * Public pricing page and the staff revenue report.
 */
final class BillingController extends ControllerBase {

  public function __construct(private readonly Billing $billing, private readonly Markdown $markdown) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_billing.billing'), $container->get('gs_support.markdown'));
  }

  public function pricing(): array {
    $build = ['#type' => 'container', '#attributes' => ['class' => ['gs-portal', 'gs-portal--pricing']],
      '#attached' => ['library' => ['gs_billing/pricing']],
      '#cache' => ['tags' => ['node_list:gs_plan', 'config:gs_billing.settings'], 'contexts' => ['url.query_args:coupon']]];
    $gw = (string) ($this->billing->setting('gateway') ?: 'test');
    if ($gw === 'test') {
      $build['mode'] = ['#markup' => '<p class="gs-portal__notice" role="note"><strong>' . $this->t('Test mode:') . '</strong> ' . $this->t('sign-ups work, but no card is taken and no money moves.') . '</p>'];
    }
    elseif ($gw === 'stripe') {
      $build['mode'] = ['#markup' => '<p class="gs-portal__notice" role="note"><strong>' . $this->t('Test mode:') . '</strong> ' . $this->t('Stripe Checkout is running in test/sandbox mode. No live charges are taken. Prices below are drafts.') . '</p>'];
    }
    $query = ($c = (string) $this->getRequestCoupon()) !== '' ? ['coupon' => $c] : [];
    $plans = $this->billing->activePlans();
    foreach ($plans as $plan) {
      $features = $plan->hasField('field_features') ? array_filter(array_map('trim', explode("\n", (string) $plan->get('field_features')->value))) : [];
      $build['plan_' . $plan->id()] = [
        '#type' => 'html_tag', '#tag' => 'section', '#attributes' => ['class' => ['gs-portal__plan'], 'aria-labelledby' => 'plan-' . $plan->id(), 'id' => 'plan-' . $plan->get('field_machine_name')->value],
        // html_tag only runs the admin filter, which still allows tags such as
        // <b>. Escape the title fully, and only once, so "&" stays "&".
        'h' => ['#type' => 'html_tag', '#tag' => 'h2', '#value' => Html::escape($plan->label()), '#attributes' => ['id' => 'plan-' . $plan->id()]],
        'price' => ['#markup' => '<p class="gs-portal__price">' . SubscribeForm::priceLine($plan) . '</p>'],
        'body' => ['#markup' => !$plan->hasField('field_body_md') || $plan->get('field_body_md')->isEmpty() ? '' : $this->markdown->toHtml(self::publicCopy((string) $plan->get('field_body_md')->value))],
        'features' => ['#theme' => 'item_list', '#items' => array_values(array_filter(array_map([self::class, 'publicCopy'], $features), static fn (string $f): bool => $f !== '' && !preg_match('/^price,? not final\.?$/i', $f)))],
        'go' => Link::fromTextAndUrl($this->t('Choose @plan', ['@plan' => $plan->label()]),
          Url::fromRoute('gs_billing.subscribe', ['slug' => $plan->get('field_machine_name')->value], ['query' => $query, 'attributes' => ['class' => ['gs-portal__button']]]))->toRenderable(),
      ];
    }
    if (!$plans) {
      $build['none'] = ['#markup' => '<p>' . $this->t('No plans are open for sign-up right now.') . '</p>'];
    }
    $build['donate'] = [
      '#markup' => '<p class="gs-portal__donate"><a href="' . Url::fromRoute('gs_billing.donate')->toString() . '">' . $this->t('Donate') . '</a></p>',
    ];
    return $build;
  }

  public function donateThanks(): array {
    return [
      '#cache' => ['max-age' => 0],
      'notice' => [
        '#markup' => '<div class="gs-portal"><p>' . $this->t('Thanks. If the payment went through, the donation is recorded in Stripe test mode. If you canceled Checkout, you have not been charged.') . '</p><p><a href="' . Url::fromRoute('gs_billing.pricing')->toString() . '">' . $this->t('Back to plans') . '</a></p></div>',
        '#attached' => ['library' => ['gs_billing/pricing']],
      ],
    ];
  }

  private function getRequestCoupon(): string {
    $c = (string) \Drupal::request()->query->get('coupon', '');
    return preg_match('/^[a-z0-9\-]{1,64}$/i', $c) ? $c : '';
  }

  public function revenue(): array {
    $r = $this->billing->report();
    $money = [Billing::class, 'money'];
    $labels = ['trial' => $this->t('Free trial'), 'active' => $this->t('Active'), 'past_due' => $this->t('Payment due'),
      'incomplete' => $this->t('Waiting for first payment'), 'canceled' => $this->t('Canceled'), 'expired' => $this->t('Expired')];
    $summary = [
      [$this->t('Monthly recurring revenue'), $money($r['mrr'])],
      [$this->t('Paid in the last 30 days'), $money($r['paid_30_cents'])],
      [$this->t('Open invoices'), $money($r['open_cents'])],
      [$this->t('New subscriptions (30 days)'), $r['new_30']],
      [$this->t('Canceled or expired (30 days)'), $r['churn_30']],
    ];
    foreach ($labels as $k => $l) {
      $summary[] = [$l, $r['counts'][$k] ?? 0];
    }
    $plans = [];
    foreach ($r['plans'] as $p) {
      $plans[] = [Link::fromTextAndUrl($p['plan']->label(), $p['plan']->toUrl('edit-form')), $p['live'], $p['trial'], $money($p['mrr'])];
    }
    return [
      'intro' => ['#markup' => '<p>' . $this->t('Recurring revenue counts active and payment-due subscriptions after coupons; yearly plans count one twelfth. Payment method for new sign-ups: %g.', ['%g' => $this->billing->setting('gateway') ?: 'test']) . ' ' .
        Link::fromTextAndUrl($this->t('Change billing settings'), Url::fromRoute('gs_billing.settings'))->toString() . '</p>'],
      'summary' => ['#type' => 'table', '#caption' => $this->t('Summary'), '#header' => [$this->t('Measure'), $this->t('Value')], '#rows' => $summary],
      'plans' => ['#type' => 'table', '#caption' => $this->t('By plan'), '#header' => [$this->t('Plan'), $this->t('Paying'), $this->t('On trial'), $this->t('Monthly revenue')],
        '#rows' => $plans, '#empty' => $this->t('No subscriptions yet.')],
      '#cache' => ['max-age' => 0],
    ];
  }


  /**
   * Drops internal draft labels from copy shown on the public pricing page.
   */
  public static function publicCopy(string $text): string {
    $text = preg_replace('/\bTEST\s+(DRAFT|PLACEHOLDER)\b\.?\s*/i', '', $text) ?? $text;
    return trim($text);
  }
}
