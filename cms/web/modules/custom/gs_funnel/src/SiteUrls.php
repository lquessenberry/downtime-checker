<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Extension\ModuleHandlerInterface;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * Absolute site and app URLs for email links. Cron and drush have no browser
 * request, so the site URL comes from GS_FUNNEL_BASE_URL, then the
 * "Public site URL" setting, then the DDEV URL, then GS_CMS_PUBLIC_URL, then
 * the current request.
 */
final class SiteUrls {

  public function __construct(
    private readonly ConfigFactoryInterface $config,
    private readonly RequestStack $requests,
    private readonly ModuleHandlerInterface $modules,
  ) {}

  public function site(): string {
    $candidates = [
      getenv('GS_FUNNEL_BASE_URL') ?: '',
      (string) $this->config->get('gs_funnel.settings')->get('base_url'),
      // Local DDEV: its own URL (http is fine there), then the CMS public URL.
      getenv('DDEV_PRIMARY_URL') ?: '',
      getenv('GS_CMS_PUBLIC_URL') ?: '',
    ];
    foreach ($candidates as $u) {
      if ($clean = self::clean((string) $u)) {
        return $clean;
      }
    }
    $r = $this->requests->getCurrentRequest();
    if ($r && $r->getHost() !== '' && $r->getHost() !== 'default') {
      return self::clean($r->getSchemeAndHttpHost());
    }
    return '';
  }

  /**
   * A usable absolute base URL without a trailing slash, or ''. https is always
   * fine; plain http only for local hosts (DDEV, localhost), never in production.
   */
  public static function clean(string $u): string {
    $u = rtrim(trim($u), '/');
    if (!preg_match('#^(https?)://([a-z0-9.\-]+)(:\d+)?$#i', $u, $m)) {
      return '';
    }
    if (strtolower($m[1]) === 'https') {
      return $u;
    }
    $host = strtolower($m[2]);
    $local = $host === 'localhost' || $host === '127.0.0.1' || str_ends_with($host, '.ddev.site') || str_ends_with($host, '.localhost');
    return $local ? $u : '';
  }

  public function app(): string {
    // Single-origin front door: the globe lives under this site (GS_GLOBE_PATH).
    $path = trim((string) (getenv('GS_GLOBE_PATH') ?: ''));
    if (preg_match('#^/[a-z0-9][a-z0-9/_-]*$#i', $path) && ($site = $this->site()) !== '') {
      return $site . rtrim($path, '/');
    }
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
