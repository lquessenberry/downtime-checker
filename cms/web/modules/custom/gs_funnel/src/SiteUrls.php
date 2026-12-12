<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Extension\ModuleHandlerInterface;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Absolute site and app URLs for email links. Cron and drush have no browser
 * request, so the site URL comes from GS_FUNNEL_BASE_URL, then the
 * "Public site URL" setting, then the current request.
 */
final class SiteUrls {

  public function __construct(
    private readonly ConfigFactoryInterface $config,
    private readonly RequestStack $requests,
    private readonly ModuleHandlerInterface $modules,
  ) {}

  public function site(): string {
    foreach ([getenv('GS_FUNNEL_BASE_URL') ?: '', (string) $this->config->get('gs_funnel.settings')->get('base_url')] as $u) {
      $u = rtrim(trim((string) $u), '/');
      if (preg_match('#^https://[a-z0-9.\-]+(:\d+)?$#i', $u)) {
        return $u;
      }
    }
    $r = $this->requests->getCurrentRequest();
    return $r && $r->getHost() !== '' && $r->getHost() !== 'default' && $r->isSecure() ? rtrim($r->getSchemeAndHttpHost(), '/') : '';
  }

  public function app(): string {
    if ($this->modules->moduleExists('gs_marketing') && \Drupal::hasService('gs_marketing.landing')) {
      return rtrim((string) \Drupal::service('gs_marketing.landing')->appUrl(), '/');
    }
    return '';
  }

  /**
   * @return array{site: string, app: string}
   */
  public function all(): array {
    return ['site' => $this->site(), 'app' => $this->app()];
  }

}
