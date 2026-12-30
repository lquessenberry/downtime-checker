<?php

declare(strict_types=1);

namespace Drupal\gs_commerce\EventSubscriber;

use Drupal\Core\Routing\RouteObjectInterface;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\Url;
use Drupal\gs_commerce\Flag;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\KernelEvents;
use Symfony\Component\Routing\Route;

/**
 * Keeps visitors off the native Drupal Commerce storefront.
 *
 * Purchases go through /store. Commerce administrators keep access.
 */
final class NativeCommerceGuard implements EventSubscriberInterface {

  private const ADMIN = ['administer gs commerce', 'administer commerce_product', 'administer commerce_order'];

  public function __construct(private readonly AccountInterface $account) {}

  public static function getSubscribedEvents(): array {
    // After routing (32), so path aliases are already resolved.
    return [KernelEvents::REQUEST => ['onRequest', 31]];
  }

  public static function isNative(string $name, string $path): bool {
    if (str_starts_with($path, '/admin') || str_starts_with($name, 'gs_')) {
      return FALSE;
    }
    // commerce_payment.notify is a server-to-server gateway callback, not a
    // storefront page; the gateway validates its own signature.
    return $name === 'entity.commerce_product.canonical'
      || str_starts_with($name, 'commerce_cart.')
      || str_starts_with($name, 'commerce_checkout.')
      || str_starts_with($name, 'commerce_payment.checkout.')
      || str_starts_with($name, 'commerce_stripe.express_checkout.')
      || (bool) preg_match('#^/(cart|checkout)(/|$)#', $path);
  }

  public function onRequest(RequestEvent $event): void {
    if (!$event->isMainRequest()) {
      return;
    }
    $request = $event->getRequest();
    $route = $request->attributes->get(RouteObjectInterface::ROUTE_OBJECT);
    if (!$route instanceof Route || !self::isNative((string) $request->attributes->get(RouteObjectInterface::ROUTE_NAME), $route->getPath())) {
      return;
    }
    foreach (self::ADMIN as $permission) {
      if ($this->account->hasPermission($permission)) {
        return;
      }
    }
    if (!Flag::enabled()) {
      throw new NotFoundHttpException();
    }
    if (!$request->isMethodSafe()) {
      throw new AccessDeniedHttpException();
    }
    $event->setResponse(new RedirectResponse(Url::fromRoute('gs_commerce.store')->toString(), 302, ['Cache-Control' => 'private, no-store']));
  }

}
