<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Extension\ModuleExtensionList;
use Drupal\gs_brand_theme\BrandCatalog;

/**
 * Canonical registry mapping all 9 brand domains to their Drupal 2D /app/ bundle.
 *
 * Every domain renders through Drupal's /app route using its active gs_brand_*
 * child theme with zero standalone static HTML pages and zero Cesium on 2D /app/.
 */
final class SiteAppRegistry {

  public const APP_VERSION = 'cms-20261228';

  /**
   * Per-domain 2D Website View descriptors aligned 1:1 with BrandCatalog::DOMAINS.
   */
  public const SITES = [
    'globalstatus.app' => [
      'key' => 'globalstatus',
      'library' => 'gs_web_app/app_globalstatus',
      'legacy_prefixes' => ['/globalstatus-web/'],
      'image_base' => '/images/',
      'globe_url' => '/app/globe/',
      'subtitle' => 'Fast global situational awareness — live status, weather, aviation, maritime, power, and alerts.',
      'dataset_key' => 'globalstatus',
    ],
    'noglobe.app' => [
      'key' => 'noglobe',
      'library' => 'gs_web_app/app_noglobe',
      'legacy_prefixes' => ['/web-view/'],
      'image_base' => '/images/',
      'globe_url' => '/app/globe/',
      'subtitle' => 'Interactive 2D Flat Earth disc experiments, 4-basemap Leaflet tiles, and live Discussion Board.',
      'dataset_key' => 'noglobe',
    ],
    'quietearth.app' => [
      'key' => 'quietearth',
      'library' => 'gs_web_app/app_quietearth',
      'legacy_prefixes' => ['/quietearth-web/'],
      'image_base' => '',
      'globe_url' => '/app/globe/',
      'subtitle' => 'All 460 Earth monitoring and recovery layers across 17 categories in fast 2D and 3D.',
      'dataset_key' => 'quietearth',
    ],
    'sdr-mesh.app' => [
      'key' => 'sdr_mesh',
      'library' => 'gs_web_app/app_sdr_mesh',
      'legacy_prefixes' => ['/sdrmesh-web/'],
      'image_base' => '',
      'globe_url' => '/app/globe/',
      'subtitle' => 'Radio, SDR, HackRF, and Mesh layers, waterfall tools, signal history, and Public MQTT Mesh Feed.',
      'dataset_key' => 'sdr_mesh',
    ],
    'globalsims.app' => [
      'key' => 'globalsims',
      'library' => 'gs_web_app/app_globalsims',
      'legacy_prefixes' => ['/sims-web/', '/globalsims-web/'],
      'image_base' => '',
      'globe_url' => '/app/globe/',
      'subtitle' => 'All 11 interactive disaster, weather, nuclear, disease, and infrastructure simulators in 2D and 3D.',
      'dataset_key' => 'globalsims',
    ],
    'globalhistory.app' => [
      'key' => 'globalhistory',
      'library' => 'gs_web_app/app_globalhistory',
      'legacy_prefixes' => ['/globalhistory-web/'],
      'image_base' => '/globalhistory-web/img/',
      'globe_url' => '/app/globe/',
      'subtitle' => 'Chronological world history and archaeology by era with Country & Empire filtering.',
      'dataset_key' => 'globalhistory',
    ],
    'globalbiblehistory.app' => [
      'key' => 'globalbiblehistory',
      'library' => 'gs_web_app/app_globalbiblehistory',
      'legacy_prefixes' => ['/bible-reader/'],
      'image_base' => '/bible-pictures/',
      'globe_url' => '/app/globe/',
      'subtitle' => '4,000 years of Biblical geography, kingdoms, study tools, family trees, and Presentation Mode.',
      'dataset_key' => 'globalbiblehistory',
    ],
    'globalwarhistory.app' => [
      'key' => 'globalwarhistory',
      'library' => 'gs_web_app/app_globalwarhistory',
      'legacy_prefixes' => ['/globalwarhistory-web/'],
      'image_base' => '/globalwarhistory-web/img/',
      'globe_url' => '/app/globe/',
      'subtitle' => 'Chronological military and war history across 9 eras with Country & Empire filtering.',
      'dataset_key' => 'globalwarhistory',
    ],
    'globalbigfootsightings.app' => [
      'key' => 'globalbigfootsightings',
      'library' => 'gs_web_app/app_globalbigfootsightings',
      'legacy_prefixes' => ['/bigfoot-web/'],
      'image_base' => '',
      'globe_url' => '/app/globe/',
      'subtitle' => 'Reported Bigfoot sightings, collections, reports, and community Discussion Board in 2D and 3D.',
      'dataset_key' => 'globalbigfootsightings',
    ],
  ];

  public function __construct(
    private readonly ModuleExtensionList $moduleList,
    private readonly BrandCatalog $brandCatalog,
  ) {}

  /**
   * Resolves the 2D site descriptor for a brand domain.
   *
   * @return array<string, mixed>
   */
  public function forDomain(string $domain): array {
    $d = strtolower(trim($domain));
    $spec = self::SITES[$d] ?? self::SITES['globalstatus.app'];
    $brand = $this->brandCatalog->info($d);
    $modulePath = '/' . ltrim($this->moduleList->getPath('gs_web_app'), '/');
    $assetBase = $modulePath . '/assets/' . $spec['key'] . '/';

    return [
      'domain' => $brand['domain'],
      'label' => $brand['label'],
      'theme' => $brand['theme'],
      'key' => $spec['key'],
      'library' => $spec['library'],
      'asset_base' => $assetBase,
      'shared_base' => $modulePath . '/assets/shared/',
      'image_base' => $spec['image_base'] !== '' ? $spec['image_base'] : ($assetBase . 'img/'),
      'legacy_prefixes' => $spec['legacy_prefixes'],
      'globe_url' => $spec['globe_url'],
      'subtitle' => $spec['subtitle'],
      'dataset_key' => $spec['dataset_key'],
      'mount_template' => '@gs_web_app/mounts/mount-' . $spec['key'] . '.html.twig',
      'version' => self::APP_VERSION,
    ];
  }

  /**
   * Returns all 9 domain descriptors.
   *
   * @return array<string, array<string, mixed>>
   */
  public function all(): array {
    $out = [];
    foreach (array_keys(self::SITES) as $domain) {
      $out[$domain] = $this->forDomain($domain);
    }
    return $out;
  }

}
