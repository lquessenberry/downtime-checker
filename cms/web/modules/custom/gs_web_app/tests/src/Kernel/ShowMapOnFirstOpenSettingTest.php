<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Kernel;

use Drupal\gs_web_app\SiteAppRegistry;
use Drupal\KernelTests\KernelTestBase;
use PHPUnit\Framework\Attributes\Group;

/**
 * Tests the per-site show_map_on_first_open configuration and update hook.
 */
#[Group('gs_web_app')]
final class ShowMapOnFirstOpenSettingTest extends KernelTestBase {

  /**
   * {@inheritdoc}
   */
  /**
   * {@inheritdoc}
   */
  protected static $configSchemaCheckerExclusions = ['gs_web_app.viewer'];

  /**
   * {@inheritdoc}
   */
  protected static $modules = [
    'system',
    'user',
    'field',
    'node',
    'taxonomy',
    'text',
    'options',
    'link',
    'media',
    'file',
    'image',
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
   * Verifies default config enables show_map_on_first_open for all 9 sites.
   */
  public function testDefaultConfigHasAllNineSitesEnabled(): void {
    $map = $this->config('gs_web_app.globalstatus')->get('show_map_on_first_open');
    $this->assertIsArray($map);
    foreach (SiteAppRegistry::SITES as $site) {
      $key = (string) $site['key'];
      $this->assertArrayHasKey($key, $map);
      $this->assertTrue((bool) $map[$key], "Expected default TRUE for $key");
    }
  }

  /**
   * Verifies update 11005 backfills missing keys without overwriting FALSE.
   */
  public function testUpdateHookBackfillsWithoutClobbering(): void {
    $path = \Drupal::service('extension.list.module')->getPath('gs_web_app');
    require_once $path . '/gs_web_app.install';
    $this->config('gs_web_app.globalstatus')
      ->set('show_map_on_first_open', ['globalwarhistory' => FALSE])
      ->save();

    $message = gs_web_app_update_11005();
    $this->assertStringContainsString('8 site(s)', $message);

    $updated = $this->config('gs_web_app.globalstatus')->get('show_map_on_first_open');
    $this->assertFalse($updated['globalwarhistory']);
    $this->assertTrue($updated['globalstatus']);
    $this->assertTrue($updated['globalbiblehistory']);
    $this->assertTrue($updated['noglobe']);
  }

}
