<?php

declare(strict_types=1);

namespace Drupal\gs_commerce\EventSubscriber;

use Drupal\Core\Path\PathMatcherInterface;
use Drupal\Core\Render\Markup;
use Drupal\Core\Routing\RouteMatchInterface;
use Drupal\Core\Site\Settings;
use Drupal\gs_commerce\Flag;
use Drupal\gs_commerce\StoreCopy;
use Symfony\Component\EventDispatcher\EventSubscriberInterface;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpKernel\Event\ViewEvent;
use Symfony\Component\HttpKernel\KernelEvents;

/**
 * Adds the store links to the home page and /pricing while Commerce is on.
 *
 * With the flag off the pages' render arrays are not touched.
 */
final class StoreLinksSubscriber implements EventSubscriberInterface {

  public function __construct(
    private readonly RouteMatchInterface $routeMatch,
    private readonly PathMatcherInterface $pathMatcher,
  ) {}

  public static function getSubscribedEvents(): array {
    // Before MainContentViewSubscriber (0) wraps the build in a page.
    return [KernelEvents::VIEW => ['onView', 20]];
  }

  /**
   * The brand domain, its same-site link decorator and its map link.
   *
   * @return array{domain: string, url: callable(string): string, map: string, map_label: string}
   */
  public static function brand(Request $request): array {
    $host = strtolower($request->getHost());
    $site = strtolower((string) Settings::get('gs_app_domain', 'globalstatus.app'));
    $out = ['domain' => $site, 'url' => static fn (string $u): string => $u, 'map' => '/globe', 'map_label' => 'Open the live globe'];
    if (\Drupal::moduleHandler()->moduleExists('gs_brand_theme') && \Drupal::hasService('gs_brand_theme.catalog')) {
      $catalog = \Drupal::service('gs_brand_theme.catalog');
      $preview = $catalog->previewDomainFromRequest($request);
      $ctx = $catalog->buildThemeContext($request, \Drupal::currentUser());
      $out = [
        'domain' => (string) $ctx['domain'],
        'url' => static fn (string $u): string => $catalog->appendPreview($u, $preview),
        'map' => (string) $ctx['map_url'],
        'map_label' => (string) $ctx['map_cta'],
      ];
    }
    // A QuietEarth site never falls back to the standard copy.
    foreach ([$host, $site] as $d) {
      if (StoreCopy::isQuietEarth($d)) {
        $out['domain'] = $d;
        break;
      }
    }
    return $out;
  }

  public function onView(ViewEvent $event): void {
    $build = $event->getControllerResult();
    if (!is_array($build) || !$event->isMainRequest() || !Flag::enabled()) {
      return;
    }
    $request = $event->getRequest();
    if (!$request->isMethodSafe() || ($request->getRequestFormat(NULL) ?? 'html') !== 'html' || $request->query->has('_wrapper_format')) {
      return;
    }
    $route = (string) $this->routeMatch->getRouteName();
    if ($route === 'gs_billing.pricing') {
      $page = 'pricing';
    }
    elseif ($route === 'gs_brand_theme.home' || $this->pathMatcher->isFrontPage()) {
      $page = 'home';
    }
    else {
      return;
    }
    $brand = self::brand($request);
    $cache = ['contexts' => ['url.site', 'url.query_args:brand_preview'], 'max-age' => 0];
    $cta = [
      '#markup' => Markup::create(StoreCopy::linkHtml($page, $brand['domain'], TRUE, ($brand['url'])(StoreCopy::STORE_PATH))),
      '#attached' => ['library' => ['gs_commerce/store']],
      '#cache' => $cache,
      '#weight' => 1000,
    ];
    if ($page === 'pricing') {
      // Just above the closing Donate line.
      if (isset($build['donate'])) {
        $cta['#weight'] = 0;
        $donate = $build['donate'];
        unset($build['donate']);
        $build['gs_store_cta'] = $cta;
        $build['donate'] = $donate;
      }
      else {
        $build['gs_store_cta'] = $cta;
      }
      $event->setControllerResult($build);
      return;
    }
    // The home build is usually one themed element, which drops children.
    $event->setControllerResult(['gs_home' => $build, 'gs_store_cta' => $cta, '#cache' => $cache]);
  }

}
