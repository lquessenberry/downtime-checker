<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Extension\ModuleExtensionList;
use Drupal\gs_brand_theme\BrandCatalog;
use Drupal\gs_web_app\SiteAppRegistry;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Serves Drupal-owned /app/ 2D Website Views for all 9 Global Status domains.
 *
 * Inherits the active gs_brand_* child theme via gs_brand_theme's
 * DomainThemeNegotiator, attaches only the active domain's 2D Leaflet +
 * Presentation Mode Drupal library (zero Cesium), and passes gs_app_data
 * sync endpoints through drupalSettings.gsWebApp.
 */
final class WebAppController extends ControllerBase {

  public function __construct(
    private readonly BrandCatalog $brandCatalog,
    private readonly SiteAppRegistry $registry,
    private readonly ModuleExtensionList $moduleList,
  ) {}

  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('gs_brand_theme.catalog'),
      $container->get('gs_web_app.registry'),
      $container->get('extension.list.module'),
    );
  }

  public function title(Request $request): string {
    $domain = $this->brandCatalog->resolveDomain($request);
    $info = $this->brandCatalog->info($domain);
    return (string) $info['label'] . ' — Website View';
  }

  public function app(Request $request): array {
    $brand = $this->brandCatalog->buildThemeContext($request, $this->currentUser());
    $site = $this->registry->forDomain((string) $brand['domain']);
    $catalogData = $this->loadSiteCatalog((string) $site['dataset_key']);
    $preview = $this->brandCatalog->previewDomainFromRequest($request);

    $appConfig = [
      'domain' => $site['domain'],
      'siteKey' => $site['key'],
      'label' => $site['label'],
      'brandTheme' => $site['theme'],
      'assetBase' => $site['asset_base'],
      'sharedBase' => $site['shared_base'],
      'imageBase' => $site['image_base'],
      'legacyPrefixes' => $site['legacy_prefixes'],
      'globeUrl' => $site['globe_url'],
      'version' => $site['version'],
      'isPreview' => $preview !== NULL,
      'endpoints' => [
        'siteConfig' => '/app/config.json' . ($preview ? '?brand_preview=' . rawurlencode($preview) : ''),
        'appConfig' => '/api/v1/app-config.json',
        'layerStatus' => '/api/v1/layer-status.json',
        'siteCatalogs' => '/api/v1/site-catalogs.json',
        'sims' => '/api/v1/sims.json',
        'nuke' => '/api/v1/nuke.json',
        'ticker' => '/api/v1/ticker.json',
        'historicalBorders' => '/api/v1/historical-borders.json',
      ],
      'catalog' => $catalogData,
      'uiRules' => [
        'cesiumOn2d' => FALSE,
        'gridDefaultOn' => FALSE,
        'globeSidebarCollapsedOnCardLaunch' => TRUE,
        'basemaps' => ['satellite', 'street', 'topo', 'dark'],
      ],
    ];

    return [
      '#theme' => 'gs_web_app',
      '#brand' => $brand,
      '#site' => $site,
      '#app_config' => $appConfig,
      '#mount_template' => $site['mount_template'],
      '#app_version' => $site['version'],
      '#globe_url' => $site['globe_url'],
      '#is_preview' => $preview !== NULL,
      '#attached' => [
        'library' => [
          $site['library'],
        ],
        'drupalSettings' => [
          'gsWebApp' => $appConfig,
        ],
      ],
      '#cache' => [
        'contexts' => ['url.site', 'theme', 'url.query_args:brand_preview', 'user.roles:authenticated'],
        'tags' => ['config:gs_app_data.site_catalogs', 'config:gs_app_data.layer_panel'],
        'max-age' => 300,
      ],
    ];
  }

  /**
   * Returns JSON site + gs_app_data catalog config for the active domain.
   */
  public function configJson(Request $request): JsonResponse {
    $domain = $this->brandCatalog->resolveDomain($request);
    $site = $this->registry->forDomain($domain);
    $payload = [
      'schema_version' => 1,
      'domain' => $site['domain'],
      'site_key' => $site['key'],
      'label' => $site['label'],
      'brand_theme' => $site['theme'],
      'asset_base' => $site['asset_base'],
      'image_base' => $site['image_base'],
      'globe_url' => $site['globe_url'],
      'catalog' => $this->loadSiteCatalog((string) $site['dataset_key']),
      'gs_app_data_endpoints' => [
        'app_config' => '/api/v1/app-config.json',
        'layer_status' => '/api/v1/layer-status.json',
        'site_catalogs' => '/api/v1/site-catalogs.json',
        'sims' => '/api/v1/sims.json',
        'nuke' => '/api/v1/nuke.json',
        'ticker' => '/api/v1/ticker.json',
      ],
    ];
    $response = new JsonResponse($payload);
    $response->headers->set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return $response;
  }

  /**
   * Loads this domain's catalog metadata from gs_app_data seed/config.
   *
   * @return array<string, mixed>
   */
  private function loadSiteCatalog(string $datasetKey): array {
    $override = $this->config('gs_app_data.site_catalogs')->get('sites.' . $datasetKey);
    if (is_array($override) && !empty($override)) {
      return $override;
    }
    $seedPath = DRUPAL_ROOT . '/' . $this->moduleList->getPath('gs_app_data') . '/seed/site_catalogs.json';
    if (is_file($seedPath)) {
      $decoded = json_decode((string) file_get_contents($seedPath), TRUE);
      if (is_array($decoded) && isset($decoded['sites'][$datasetKey]) && is_array($decoded['sites'][$datasetKey])) {
        return $decoded['sites'][$datasetKey];
      }
    }
    return ['key' => $datasetKey];
  }

}
