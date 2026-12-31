<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Kernel;

use Drupal\gs_web_app\SiteAppRegistry;
use Drupal\KernelTests\KernelTestBase;

/**
 * Tests the per-site show_map_on_first_open configuration and update hook.
 *
 * @group gs_web_app
 */
final class ShowMapOnFirstOpenSettingTest extends KernelTestBase {

  /**
   * {@inheritdoc}
   */
  protected static $modules = [
    'system',
    'user',
    'gs_brand_theme',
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
   * Verifies default config has show_map_on_first_open enabled for all 9 sites.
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
   * Verifies gs_web_app_update_11005 backfills missing keys without overwriting saved FALSE values.
   */
  public function testUpdateHookBackfillsWithoutClobbering(): void {
    require_once \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/gs_web_app.install';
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
