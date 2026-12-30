<?php

declare(strict_types=1);

namespace Drupal\gs_auth\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Url;
use Drupal\gs_auth\Entitlements;
use Drupal\gs_auth\KeyStore;
use Drupal\gs_auth\Packages;
use Drupal\gs_auth\TokenIssuer;
use Drupal\gs_billing\Billing;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\Cookie;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Session token for the globe, the public key, and the /account page.
 */
final class AuthController extends ControllerBase {

  public const COOKIE = 'gs_at';

  public function __construct(
    private readonly TokenIssuer $tokens,
    private readonly Entitlements $entitlements,
    private readonly KeyStore $keys,
  ) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_auth.tokens'), $container->get('gs_auth.entitlements'), $container->get('gs_auth.keys'));
  }

  public static function catalog(array $owned): array {
    $out = [];
    foreach (Packages::all() as $key => $p) {
      $out[$key] = [
        'label' => $p['label'],
        'locked' => $p['locked'],
        'owned' => in_array($key, $owned, TRUE),
        'free_with_signin' => !empty($p['free_with_signin']),
        'url' => '/pricing' . ($p['plan'] ? '#plan-' . $p['plan'] : ''),
        'note' => $p['note'] ?? NULL,
      ];
    }
    return $out;
  }

  public function session(Request $request): JsonResponse {
    $account = $this->currentUser();
    $issued = $account->isAuthenticated() ? $this->tokens->issue($account, $request->getSchemeAndHttpHost()) : NULL;
    $owned = $this->entitlements->packages($account);
    $data = [
      'v' => 1,
      'signedIn' => $account->isAuthenticated(),
      'name' => $account->isAuthenticated() ? $account->getDisplayName() : NULL,
      'token' => $issued['token'] ?? NULL,
      'exp' => $issued['exp'] ?? NULL,
      'gating' => ['enforced' => Packages::gatingEnforced()],
      // Subscriber add-ons are private: the key is absent for everyone else.
      ...(\Drupal\gs_auth\Addons::isSubscriber($account) ? ['addons' => \Drupal\gs_auth\Addons::entitled($account)] : []),
      'packages' => self::catalog($owned),
      'links' => [
        'home' => '/',
        'pricing' => '/pricing',
        'login' => '/user/login?destination=/globe',
        'register' => '/user/register?destination=/globe',
        'account' => '/account',
        'logout' => $account->isAuthenticated() ? Url::fromRoute('user.logout.confirm', [], ['query' => ['destination' => '/globe']])->toString() : NULL,
      ],
    ];
    $response = new JsonResponse($data, 200, ['Cache-Control' => 'no-store, private', 'X-Robots-Tag' => 'noindex']);
    // The same token as an HttpOnly cookie, so the CMS can check locked layers' data URLs.
    if ($issued) {
      $response->headers->setCookie(Cookie::create(self::COOKIE, $issued['token'], $issued['exp'], '/', NULL, $request->isSecure() || $request->headers->get('X-Forwarded-Proto') === 'https', TRUE, FALSE, Cookie::SAMESITE_LAX));
    }
    elseif ($request->cookies->has(self::COOKIE)) {
      $response->headers->clearCookie(self::COOKIE, '/');
    }
    return $response;
  }

  public function jwks(): JsonResponse {
    $this->keys->ensure();
    $jwk = $this->keys->jwk();
    return new JsonResponse(['keys' => $jwk ? [$jwk] : []], 200, ['Cache-Control' => 'public, max-age=300']);
  }

  public function account(): array|RedirectResponse {
    $account = $this->currentUser();
    if ($account->isAnonymous()) {
      return new RedirectResponse(Url::fromRoute('user.login', [], ['query' => ['destination' => '/account']])->toString());
    }
    $owned = $this->entitlements->packages($account);
    $e = fn ($s) => Html::escape((string) $s);
    $h = '<div class="gs-portal gs-account">';
    $h .= '<p>' . $this->t('Signed in as <strong>@n</strong>.', ['@n' => $account->getDisplayName()]) . ' <a href="/globe">' . $this->t('Open the live globe') . '</a></p>';
    if (!Packages::gatingEnforced()) {
      $h .= '<p><em>' . $this->t('Layer packages are not enforced right now: every layer is open.') . '</em></p>';
    }
    $h .= '<h2>' . $this->t('My packages') . '</h2><ul class="gs-account__packages">';
    foreach (Packages::all() as $key => $p) {
      $has = in_array($key, $owned, TRUE);
      $h .= '<li data-package="' . $e($key) . '"><strong>' . $e($p['label']) . '</strong>: ' . ($has ? $this->t('included') : '<a href="/pricing' . ($p['plan'] ? '#plan-' . $e($p['plan']) : '') . '">' . $this->t('unlock') . '</a>');
      foreach (($p['links'] ?? []) as $label => $url) {
        $h .= ' · <a href="' . $e($url) . '">' . $e($label) . '</a>';
      }
      if (!empty($p['note'])) {
        $h .= '<br><small>' . $e($p['note']) . '</small>';
      }
      $h .= '</li>';
    }
    $h .= '</ul>';
    if (\Drupal\gs_auth\Addons::isSubscriber($account)) {
      $h .= '<h2>' . $this->t('Your subscriber add-ons') . '</h2><ul class="gs-account__addons">';
      foreach (\Drupal\gs_auth\Addons::all() as $key => $a) {
        $h .= '<li data-addon="' . $e($key) . '"><strong>' . $e($a['label']) . '</strong>: ' . $e($a['teaser']) . '</li>';
      }
      $h .= '</ul>';
    }
    $h .= '<h2>' . $this->t('Billing') . '</h2>';
    $nodes = $this->entityTypeManager()->getStorage('node');
    $ids = [];
    try {
      if ($this->entityTypeManager()->getStorage('node_type')->load('gs_subscription')) {
        $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', 'gs_subscription')->condition('field_account', $account->id())->sort('changed', 'DESC')->range(0, 20)->execute();
      }
    }
    catch (\Throwable) {
      $ids = [];
    }
    if (!$ids) {
      $h .= '<p>' . $this->t('No subscriptions yet.') . ' <a href="/pricing">' . $this->t('See plans and packages') . '</a></p>';
    }
    else {
      $h .= '<table><thead><tr><th>' . $this->t('Plan') . '</th><th>' . $this->t('Status') . '</th><th>' . $this->t('Renews or ends') . '</th><th></th></tr></thead><tbody>';
      foreach ($nodes->loadMultiple($ids) as $sub) {
        $plan = $sub->get('field_plan')->entity;
        $email = (string) ($sub->get('field_contact')->entity?->get('field_email')->value ?? '');
        $token = Billing::cancelToken((int) $sub->id(), $email);
        $manage = '';
        if ($sub->get('field_gateway')->value === 'stripe') {
          $manage = '<a href="' . Url::fromRoute('gs_billing.stripe_portal', ['nid' => $sub->id(), 'token' => $token])->toString() . '">' . $this->t('Manage billing (Stripe test portal)') . '</a>';
        }
        elseif (in_array($sub->get('field_sub_status')->value, Billing::LIVE, TRUE)) {
          $manage = '<a href="' . Url::fromRoute('gs_billing.cancel', ['nid' => $sub->id(), 'token' => $token])->toString() . '">' . $this->t('Cancel') . '</a>';
        }
        $h .= '<tr><td>' . $e($plan?->label()) . '</td><td>' . $e($sub->get('field_sub_status')->value) . '</td><td>' . $e(substr((string) $sub->get('field_period_end')->value, 0, 10)) . '</td><td>' . $manage . '</td></tr>';
      }
      $h .= '</tbody></table>';
    }
    $logout = Url::fromRoute('user.logout.confirm', [], ['query' => ['destination' => '/']])->toString();
    $h .= '<p><a href="/pricing">' . $this->t('Plans and packages') . '</a> · <a href="' . $e($logout) . '">' . $this->t('Sign out') . '</a></p></div>';
    return [
      '#markup' => $h,
      '#attached' => ['library' => ['gs_billing/pricing']],
      '#cache' => ['max-age' => 0],
    ];
  }

}
