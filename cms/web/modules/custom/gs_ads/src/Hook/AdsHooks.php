<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\Core\Routing\RouteMatchInterface;
use Drupal\Core\Url;
use Drupal\gs_ads\AdsGate;
use Drupal\gs_ads\Legal;

/**
 * Footer links, ad script gate, demo/wiki slots, sitemap entries.
 */
final class AdsHooks {

  /** Routes whose pages get gate-decided slots from here (tools pages render their own). */
  private const SLOT_ROUTES = ['gs_demo.demo' => 'demo', 'gs_support.wiki_page' => 'wiki', 'gs_support.wiki' => 'wiki'];

  public function __construct(
    private readonly AdsGate $gate,
    private readonly RouteMatchInterface $routeMatch,
  ) {}

  /**
   * @return array<string, array<string, mixed>>
   */
  #[Hook('theme')]
  public function theme(): array {
    return [
      'gs_ads_legal' => ['variables' => ['page' => '', 'title_text' => '', 'updated' => '', 'body' => NULL]],
      'gs_ads_footer' => ['variables' => ['links' => [], 'site' => '']],
      'gs_ads_slot' => ['variables' => ['slot' => []]],
    ];
  }

  private function isAdminRoute(): bool {
    $route = $this->routeMatch->getRouteObject();
    return $route !== NULL && \Drupal::service('router.admin_context')->isAdminRoute($route);
  }

  /**
   * Privacy, terms, cookies, about and contact links on every public page.
   *
   * @param array<string, mixed> $page_bottom
   */
  #[Hook('page_bottom')]
  public function pageBottom(array &$page_bottom): void {
    if ($this->isAdminRoute()) {
      return;
    }
    $legal = \Drupal::service('gs_ads.legal');
    $links = [];
    $labels = ['privacy' => t('Privacy'), 'terms' => t('Terms'), 'cookies' => t('Cookies'), 'about' => t('About'), 'contact' => t('Contact')];
    // Single-origin front door: way into the globe and back home.
    if (class_exists('\\Drupal\\gs_marketing\\Landing') && ($globe = \Drupal\gs_marketing\Landing::globePath()) !== '') {
      $links[] = ['url' => Url::fromRoute('<front>')->toString(), 'label' => (string) t('Home'), 'key' => 'home'];
      $links[] = ['url' => $globe, 'label' => (string) t('Live globe'), 'key' => 'globe'];
      if (\Drupal::moduleHandler()->moduleExists('gs_billing')) {
        $links[] = ['url' => Url::fromRoute('gs_billing.pricing')->toString(), 'label' => (string) t('Pricing'), 'key' => 'pricing'];
      }
      $links[] = ['url' => Url::fromRoute('user.login')->toString(), 'label' => (string) t('Sign in'), 'key' => 'signin'];
    }
    foreach (Legal::PAGES as $p) {
      $links[] = ['url' => Url::fromRoute('gs_ads.page_' . $p)->toString(), 'label' => (string) $labels[$p], 'key' => $p];
    }
    $page_bottom['gs_ads_footer'] = [
      '#theme' => 'gs_ads_footer',
      '#links' => $links,
      '#site' => trim((string) $this->gate->settings()->get('site_name')) ?: 'Global Status',
      '#attached' => ['library' => ['gs_ads/ads']],
      '#cache' => ['tags' => ['config:gs_ads.settings']],
    ];
  }

  /**
   * Adds the AdSense script only when the gate fully allows it. While ads
   * are off nothing ad-related is attached at all.
   *
   * @param array<string, mixed> $attachments
   */
  #[Hook('page_attachments')]
  public function pageAttachments(array &$attachments): void {
    $attachments['#cache']['tags'][] = 'config:gs_ads.settings';
    $attachments['#cache']['tags'][] = 'config:gs_ads.domains';
    $attachments['#cache']['contexts'][] = 'url.site';
    $attachments['#cache']['contexts'][] = 'url.path';
    $attachments['#cache']['contexts'][] = 'user';
    if ($this->isAdminRoute() || !$this->gate->scriptAllowed()) {
      return;
    }
    // QuietEarth pages use the altnet provider only: AdSense never loads there.
    if (\Drupal\gs_ads\Ads\AdProviders::isQuietEarthPath((string) \Drupal::request()->getPathInfo())) {
      return;
    }
    $client = 'ca-' . $this->gate->publisherId();
    $attachments['#attached']['html_head'][] = [[
      '#type' => 'html_tag',
      '#tag' => 'script',
      '#value' => '',
      '#attributes' => [
        'async' => 'async',
        'src' => 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' . rawurlencode($client),
        'crossorigin' => 'anonymous',
      ],
    ], 'gs_ads_adsense'];
    $attachments['#attached']['library'][] = 'gs_ads/adsense';
  }

  /**
   * Demo and wiki pages: a top and a bottom slot around the content, decided
   * by the same gate as the tool pages.
   *
   * @param array<string, mixed> $variables
   */
  #[Hook('preprocess_page')]
  public function preprocessPage(array &$variables): void {
    $variables['#cache']['contexts'][] = 'url.path';
    $variables['#cache']['contexts'][] = 'url.site';
    $variables['#cache']['contexts'][] = 'user';
    $variables['#cache']['tags'][] = 'config:gs_ads.settings';
    $variables['#cache']['tags'][] = 'config:gs_ads.domains';
    $route = (string) $this->routeMatch->getRouteName();
    if (!isset(self::SLOT_ROUTES[$route]) || !isset($variables['page']['content'])) {
      return;
    }
    $slug = (string) ($this->routeMatch->getRawParameter('slug') ?? 'index');
    $slots = $this->gate->slots(self::SLOT_ROUTES[$route] . '-' . $slug);
    if (!$slots) {
      return;
    }
    $byName = array_column($slots, NULL, 'name');
    $variables['page']['content'] = [
      'gs_ads_top' => ['#theme' => 'gs_ads_slot', '#slot' => $byName['top'], '#weight' => -1000, '#attached' => ['library' => ['gs_ads/ads']]],
    ] + $variables['page']['content'] + [
      'gs_ads_bottom' => ['#theme' => 'gs_ads_slot', '#slot' => $byName['bottom'], '#weight' => 1000],
    ];
  }

  /**
   * Pulls Adsterra stats every 6 hours when a token is set; otherwise a no-op.
   */
  #[Hook('cron')]
  public function cron(): void {
    try {
      \Drupal::service('gs_ads.adsterra')->maybeSync();
    }
    catch (\Throwable $t) {
      \Drupal::logger('gs_ads')->warning('Adsterra cron: @m', ['@m' => $t->getMessage()]);
    }
  }

  /**
   * Adds the five legal pages to /sitemap.xml. Only adds; every existing entry
   * (PyrateRadio wiki pages included) stays as it is.
   *
   * @param list<array{loc: string, lastmod: ?string}> $urls
   */
  #[Hook('gs_marketing_sitemap_alter')]
  public function sitemap(array &$urls): void {
    $seen = array_flip(array_column($urls, 'loc'));
    $updated = (string) \Drupal::config('gs_ads.pages')->get('updated');
    foreach (Legal::PAGES as $p) {
      $loc = Url::fromRoute('gs_ads.page_' . $p)->setAbsolute()->toString();
      if (!isset($seen[$loc])) {
        $urls[] = ['loc' => $loc, 'lastmod' => preg_match('/^\d{4}-\d{2}-\d{2}$/', $updated) ? $updated : NULL];
      }
    }
  }

  /**
   * @param array<string, mixed> $variables
   */
  #[Hook('preprocess_html')]
  public function preprocessHtml(array &$variables): void {
    $route = (string) $this->routeMatch->getRouteName();
    if (str_starts_with($route, 'gs_ads.page_')) {
      $site = trim((string) $this->gate->settings()->get('site_name')) ?: 'Global Status';
      $variables['head_title'] = ['title' => \Drupal::service('gs_ads.legal')->title(substr($route, 12)) . ' | ' . $site];
    }
  }

}
