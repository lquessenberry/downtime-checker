<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Kernel;

use Drupal\gs_web_app\SiteAppRegistry;
use Drupal\gs_web_app\WebsiteViewCatalog;
use Drupal\KernelTests\KernelTestBase;
use PHPUnit\Framework\Attributes\Group;

/**
 * Verifies gs_web_app route registration, config install, and domain registry.
 */
#[Group('gs_web_app')]
final class WebAppConfigAndRoutesTest extends KernelTestBase {

  /**
   * {@inheritdoc}
   */
  protected static $modules = [
    'system',
    'user',
    'field',
    'text',
    'options',
    'link',
    'node',
    'taxonomy',
    'file',
    'image',
    'media',
    'gs_core',
    'gs_brand_theme',
    'gs_app_data',
    'gs_web_app',
  ];

  /**
   * {@inheritdoc}
   */
  protected function setUp(): void {
    parent::setUp();
    $this->installConfig(['gs_web_app']);
  }

  /**
   * Ensures core gs_web_app routes are registered with expected paths.
   */
  public function testCoreRoutesRegistered(): void {
    $provider = $this->container->get('router.route_provider');

    $expected = [
      'gs_web_app.app' => '/app',
      'gs_web_app.config' => '/app/config.json',
      'gs_web_app.catalog' => '/app/catalog.json',
      'gs_web_app.settings' => '/admin/config/content/website-view',
      'gs_web_app.scripture_connections' => '/app/scripture-connections.json',
      'gs_web_app.genealogy_people' => '/app/genealogy-people.json',
    ];

    foreach ($expected as $route_name => $path) {
      $route = $provider->getRouteByName($route_name);
      $this->assertSame($path, $route->getPath(), sprintf('Route %s should map to %s.', $route_name, $path));
    }

    $settings_route = $provider->getRouteByName('gs_web_app.settings');
    $this->assertSame('administer gs app data', $settings_route->getRequirement('_permission'));
    $this->assertTrue((bool) $settings_route->getOption('_admin_route'));
  }

  /**
   * Ensures default Website View config installs and all 9 domains register.
   */
  public function testWebsiteViewConfigAndDomainRegistry(): void {
    $config = $this->config(WebsiteViewCatalog::CONFIG);
    $this->assertFalse($config->isNew(), 'gs_web_app.globalstatus config should be installed.');

    $this->assertCount(9, SiteAppRegistry::SITES, 'SiteAppRegistry should define all 9 brand domains.');
    foreach (SiteAppRegistry::SITES as $domain => $descriptor) {
      $this->assertNotEmpty($descriptor['key'] ?? '', sprintf('Domain %s must have a non-empty key.', $domain));
      $this->assertStringStartsWith(
        'gs_web_app/',
        (string) ($descriptor['library'] ?? ''),
        sprintf('Domain %s must attach a gs_web_app Drupal library.', $domain),
      );
    }
  }

}
