<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Extension\ModuleExtensionList;
use Drupal\gs_brand_theme\BrandCatalog;
use Drupal\gs_web_app\SiteAppRegistry;
use Drupal\gs_web_app\GenealogyPeople;
use Drupal\gs_web_app\WebsiteViewCatalog;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;

/**
 * Serves Drupal-owned /app/ 2D Website Views for all 9 Global Status domains.
 *
 * Inherits the active gs_brand_* child theme via gs_brand_theme's
 * DomainThemeNegotiator, attaches only the active domain's 2D Leaflet +
 * Presentation Mode Drupal library (zero Cesium), and passes gs_app_data
 * app-config.json export resolution config through drupalSettings.gsWebApp.
 */
final class WebAppController extends ControllerBase {

  /**
   * Constructs the Website View controller.
   */
  public function __construct(
    private readonly BrandCatalog $brandCatalog,
    private readonly SiteAppRegistry $registry,
    private readonly ModuleExtensionList $moduleList,
    private readonly WebsiteViewCatalog $content,
    private readonly GenealogyPeople $people,
  ) {}

  /**
   * {@inheritdoc}
   */
  public static function create(ContainerInterface $container): static {
    return new static(
      $container->get('gs_brand_theme.catalog'),
      $container->get('gs_web_app.registry'),
      $container->get('extension.list.module'),
      $container->get('gs_web_app.catalog'),
      $container->get('gs_web_app.genealogy'),
    );
  }

  /**
   * Returns the Website View page title for the current domain.
   */
  public function title(Request $request): string {
    $domain = $this->brandCatalog->resolveDomain($request);
    $info = $this->brandCatalog->info($domain);
    return (string) $info['label'] . ' — Website View';
  }

  /**
   * Builds the Website View and its category navigation.
   */
  public function app(Request $request): array {
    $brand = $this->brandCatalog->buildThemeContext($request, $this->currentUser());
    $site = $this->registry->forDomain((string) $brand['domain']);
    $catalogData = $this->loadSiteCatalog((string) $site['dataset_key']);
    $preview = $this->brandCatalog->previewDomainFromRequest($request);
    $showMapConfig = $this->config('gs_web_app.globalstatus')->get('show_map_on_first_open');
    $showMapOnFirstOpen = is_array($showMapConfig) && array_key_exists($site['key'], $showMapConfig)
      ? (bool) $showMapConfig[$site['key']]
      : TRUE;

    $appConfig = [
      'domain' => $site['domain'],
      'siteKey' => $site['key'],
      'label' => (string) ($catalogData['label'] ?? $site['label']),
      'brandTheme' => $site['theme'],
      'assetBase' => $site['asset_base'],
      'sharedBase' => $site['shared_base'],
      'imageBase' => $site['image_base'],
      'legacyPrefixes' => $site['legacy_prefixes'],
      'legacyPrefixMap' => $site['legacy_prefix_map'],
      'globeUrl' => $site['globe_url'],
      'version' => $site['version'],
      'isPreview' => $preview !== NULL,
      'endpoints' => [
        'siteConfig' => '/app/config.json' . ($preview ? '?brand_preview=' . rawurlencode($preview) : ''),
        'apiBase' => '/api/v1/',
        'appConfig' => '/api/v1/app-config.json',
        'siteCatalogs' => '/app/site-catalogs.json',
      ],
      'exportKeys' => [
        'siteCatalogs' => 'site-catalogs',
        'layerStatus' => 'layer-status',
        'ticker' => 'ticker',
        'layers' => 'layers',
        'sims' => 'sims',
        'nuke' => 'nuke',
        'alerts' => 'alerts',
        'historicalBorders' => 'historical-borders',
      ],
      'catalog' => $catalogData,
      'uiRules' => [
        'cesiumOn2d' => FALSE,
        'showMapOnFirstOpen' => $showMapOnFirstOpen,
        'gridDefaultOn' => (bool) ($catalogData['grid_default_on'] ?? FALSE),
        'globeSidebarCollapsedOnCardLaunch' => (bool) ($catalogData['globe_sidebar_collapsed_on_card_launch'] ?? TRUE),
        'basemaps' => is_array($catalogData['basemaps'] ?? NULL)
          ? $catalogData['basemaps']
          : ['satellite', 'street', 'topo', 'dark'],
      ],
    ];

    $tags = ['config:gs_web_app.site_catalogs', 'config:gs_web_app.globalstatus', 'config:gs_app_data.layer_panel'];
    if ($site['key'] === 'globalbiblehistory') {
      // Genealogy family-tree person records, read from Drupal content.
      $appConfig['endpoints']['genealogyPeople'] = GenealogyPeople::ENDPOINT;
      $tags[] = GenealogyPeople::CACHE_TAG;
      $tags[] = 'node_list:' . GenealogyPeople::BUNDLE;
    }
    if ($site['key'] === 'globalstatus') {
      $appConfig['endpoints']['catalog'] = WebsiteViewCatalog::ENDPOINT;
      $tags = array_values(array_unique(array_merge($tags, WebsiteViewCatalog::TAGS)));
    }

    $build = [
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
        'tags' => $tags,
        'max-age' => 300,
      ],
    ];

    // Render the navigation separately so the existing Website View template,
    // which differs between environments, does not need to be changed.
    $globeAssetBase = '/' . $this->moduleList->getPath('gs_web_app') . '/assets/vendor/globe/';
    return [
      'app' => $build,
      'category_nav' => [
        '#type' => 'component',
        '#component' => 'gs_web_app:category-nav',
        '#props' => ['site_key' => (string) $site['key']],
      ],
      'map_layers_globe' => [
        '#type' => 'component',
        '#component' => 'gs_web_app:map-layers-globe',
        '#props' => [
          'site_key' => (string) $site['key'],
          'allow_globe' => $site['key'] !== 'noglobe',
          'asset_base' => $globeAssetBase,
          'show_map_on_first_open' => $showMapOnFirstOpen,
        ],
      ],
      '#attached' => [
        'library' => ['gs_web_app/category_nav', 'gs_web_app/map_layers_globe'],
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
        'api_base' => '/api/v1/',
        'app_config' => '/api/v1/app-config.json',
      ],
      'export_keys' => [
        'site_catalogs' => 'site-catalogs',
        'layer_status' => 'layer-status',
        'ticker' => 'ticker',
        'layers' => 'layers',
        'sims' => 'sims',
        'nuke' => 'nuke',
        'alerts' => 'alerts',
        'historical_borders' => 'historical-borders',
      ],
    ];
    $response = new JsonResponse($payload);
    $response->headers->set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return $response;
  }

  /**
   * Returns the globalstatus catalog built from Drupal content and config.
   */
  public function catalogJson(Request $request): JsonResponse {
    $response = new JsonResponse($this->content->build());
    $response->headers->set('Cache-Control', 'private, no-cache');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

  /**
   * Returns the genealogy person records built from Drupal content.
   */
  public function genealogyPeopleJson(Request $request): JsonResponse {
    $response = new JsonResponse($this->people->build());
    $response->headers->set('Cache-Control', 'private, no-cache');
    $response->setEtag(md5((string) $response->getContent()));
    $response->isNotModified($request);
    return $response;
  }

  /**
   * Loads this domain's catalog metadata.
   *
   * The module seed is merged with optional Drupal config overrides, using the
   * same merge semantics as SiteCatalogs::build().
   *
   * @return array<string, mixed>
   *   The catalog metadata for the dataset.
   */
  private function loadSiteCatalog(string $datasetKey): array {
    $base = ['key' => $datasetKey];
    $seedPath = DRUPAL_ROOT . '/' . $this->moduleList->getPath('gs_web_app') . '/seed/site_catalogs.json';
    if (is_file($seedPath)) {
      $decoded = json_decode((string) file_get_contents($seedPath), TRUE);
      if (is_array($decoded) && isset($decoded['sites'][$datasetKey]) && is_array($decoded['sites'][$datasetKey])) {
        $base = array_merge($base, $decoded['sites'][$datasetKey]);
      }
    }
    $override = $this->config('gs_web_app.site_catalogs')->get('sites.' . $datasetKey);
    if (is_array($override) && !empty($override)) {
      $base = array_merge($base, $override);
    }
    // The globalstatus view is edited as Drupal content once imported.
    return $datasetKey === 'globalstatus' && $this->content->isSeeded() ? $this->content->siteCatalog($base) : $base;
  }

}
