<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Kernel;

use Drupal\gs_web_app\Hook\MobileViewportHooks;
use Drupal\KernelTests\KernelTestBase;
use PHPUnit\Framework\Attributes\Group;
use Symfony\Component\Yaml\Yaml;

/**
 * Verifies the mobile SDC foundation.
 *
 * Covers the components, their libraries, the harness route and the
 * viewport-fit=cover attachment.
 */
#[Group('gs_web_app')]
final class MobileSdcFoundationTest extends KernelTestBase {

  /**
   * The six mobile components plus the shared tokens component.
   */
  private const COMPONENTS = [
    'mobile-tokens',
    'mobile-form-sheet',
    'mobile-sim-stepper',
    'mobile-segmented-tabs',
    'mobile-presentation-deck',
    'mobile-kv-cards',
    'mobile-fit-viewport',
  ];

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
   * Module directory.
   */
  private function moduleDir(): string {
    return DRUPAL_ROOT . '/modules/custom/gs_web_app';
  }

  /**
   * Each component has metadata, a template, and an explicit library.
   */
  public function testComponentsAndLibraries(): void {
    $libraries = Yaml::parseFile($this->moduleDir() . '/gs_web_app.libraries.yml');
    $this->assertArrayHasKey('mobile_tokens', $libraries);
    foreach (self::COMPONENTS as $component) {
      $dir = $this->moduleDir() . '/components/' . $component;
      $this->assertFileExists($dir . '/' . $component . '.component.yml', $component . ' metadata exists');
      $this->assertFileExists($dir . '/' . $component . '.twig', $component . ' template exists');
      $meta = Yaml::parseFile($dir . '/' . $component . '.component.yml');
      $library = str_replace('-', '_', $component);
      $this->assertContains('gs_web_app/' . $library, $meta['libraryOverrides']['dependencies'] ?? [], $component . ' depends on its explicit library');
      $this->assertArrayHasKey($library, $libraries, $library . ' is declared in gs_web_app.libraries.yml');
      if ($component !== 'mobile-tokens') {
        $this->assertContains('gs_web_app/mobile_tokens', $libraries[$library]['dependencies'], $library . ' loads the shared tokens');
      }
      foreach (['css', 'js'] as $ext) {
        $asset = $dir . '/' . $component . '.' . $ext;
        if (is_file($asset)) {
          $this->assertStringNotContainsString('!important', (string) file_get_contents($asset), $component . ' uses no !important');
        }
      }
      if ($component !== 'mobile-tokens' && is_file($dir . '/' . $component . '.css')) {
        $this->assertStringContainsString('@media (max-width: 800px)', (string) file_get_contents($dir . '/' . $component . '.css'), $component . ' styles phones only');
      }
    }
    // The libraries of #1036 and #1037 are still present.
    $this->assertArrayHasKey('popup_window_controls', $libraries);
    $this->assertArrayHasKey('image_fit', $libraries);
  }

  /**
   * The harness route exists and is permission restricted.
   */
  public function testHarnessRouteIsRestricted(): void {
    $route = $this->container->get('router.route_provider')->getRouteByName('gs_web_app.mobile_ui_harness');
    $this->assertSame('/admin/gs-mobile-ui-harness', $route->getPath());
    $this->assertSame('administer gs app data', $route->getRequirement('_permission'));
    $this->assertNull($route->getRequirement('_access'));
  }

  /**
   * Viewport content keeps browser zoom.
   */
  public function testViewportKeepsZoom(): void {
    $this->assertStringContainsString('viewport-fit=cover', MobileViewportHooks::VIEWPORT);
    $this->assertStringNotContainsString('user-scalable', MobileViewportHooks::VIEWPORT);
    $this->assertStringNotContainsString('maximum-scale', MobileViewportHooks::VIEWPORT);
  }

  /**
   * The harness renders all six components.
   */
  public function testHarnessRendersComponents(): void {
    $this->installConfig(['system']);
    $build = [
      '#type' => 'inline_template',
      '#template' => (string) file_get_contents(
        DRUPAL_ROOT . '/modules/custom/gs_web_app/templates/gs-mobile-ui-harness.html.twig'
      ),
    ];
    $html = (string) $this->container->get('renderer')->renderRoot($build);
    $classes = [
      'gs-mobile-sheet',
      'gs-mobile-stepper',
      'gs-mobile-tabs',
      'gs-mobile-deck',
      'gs-mobile-kv',
      'gs-mobile-fit',
    ];
    foreach ($classes as $class) {
      $this->assertStringContainsString('class="' . $class . '"', $html, $class . ' renders in the harness');
    }
    $this->assertStringNotContainsString('role="dialog"', $html);
  }

}
