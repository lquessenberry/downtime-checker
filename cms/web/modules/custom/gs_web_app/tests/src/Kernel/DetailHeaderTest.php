<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Kernel;

use Drupal\gs_web_app\Controller\WebAppController;
use Drupal\KernelTests\KernelTestBase;
use PHPUnit\Framework\Attributes\Group;
use Symfony\Component\HttpFoundation\Request;

/**
 * Verifies that every brand Website View attaches the detail header.
 */
#[Group('gs_web_app')]
final class DetailHeaderTest extends KernelTestBase {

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
    'sdc',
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
   * Each brand gets one detail header template and its explicit library.
   */
  public function testAllBrandsAttachDetailHeader(): void {
    $domains = [
      'globalstatus.app',
      'globalbiblehistory.app',
      'noglobe.app',
      'globalsims.app',
      'quietearth.app',
      'globalhistory.app',
      'globalwarhistory.app',
      'globalbigfootsightings.app',
      'sdr-mesh.app',
    ];
    foreach ($domains as $domain) {
      $request = Request::create('http://' . $domain . '/app');
      $this->container->get('request_stack')->push($request);
      try {
        $controller = WebAppController::create($this->container);
        $build = $controller->app($request);
        $this->assertSame('gs_web_app:detail-header', $build['detail_header']['#component'] ?? NULL, $domain);
        $this->assertContains('gs_web_app/detail_header', $build['#attached']['library'], $domain);
      }
      finally {
        $this->container->get('request_stack')->pop();
      }
    }
    $library = $this->container->get('library.discovery')->getLibraryByName('gs_web_app', 'detail_header');
    $this->assertSame(['gs-detail-header.js'], array_values(array_map(static fn(array $asset): string => basename($asset['data']), $library['js'])));
    $this->assertSame(['detail-header.css'], array_values(array_map(static fn(array $asset): string => basename($asset['data']), $library['css'])));
    $this->assertContains('gs_web_app/bridge', $library['dependencies']);
  }

}
