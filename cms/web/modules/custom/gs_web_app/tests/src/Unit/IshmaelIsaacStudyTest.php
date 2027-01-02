<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Unit;

use Drupal\gs_web_app\IshmaelIsaacStudy;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\TestCase;

/**
 * Verifies the Ishmael & Isaac study dataset, sources, and content rules.
 */
#[Group('gs_web_app')]
final class IshmaelIsaacStudyTest extends TestCase {

  /**
   * Absolute path to the gs_web_app module root.
   */
  private string $moduleRoot;

  /**
   * {@inheritdoc}
   */
  protected function setUp(): void {
    parent::setUp();
    $this->moduleRoot = dirname(__DIR__, 3);
  }

  /**
   * Tests dataset structure, twelve sons, images, and content guardrails.
   */
  public function testDatasetStructureAndContentRules(): void {
    $data = IshmaelIsaacStudy::load($this->moduleRoot);
    $this->assertSame(IshmaelIsaacStudy::STUDY_ID, $data['id'] ?? NULL);
    $this->assertCount(12, $data['sons'] ?? []);
    $this->assertCount(9, $data['gallery'] ?? []);
    $this->assertGreaterThanOrEqual(10, count($data['timeline'] ?? []));

    // Confirm the four unpinned sons have null coordinates.
    $unpinned = [];
    foreach ($data['sons'] as $son) {
      if ($son['lat'] === NULL && $son['lon'] === NULL) {
        $unpinned[] = $son['name'];
      }
    }
    $this->assertSame(['Mibsam', 'Mishma', 'Hadar', 'Kedemah'], $unpinned);

    // Confirm every referenced image exists on disk and is unique in gallery.
    $paths = IshmaelIsaacStudy::imagePaths($data);
    $this->assertCount(9, $paths);
    foreach ($paths as $webPath) {
      $rel = substr($webPath, strlen('/modules/custom/gs_web_app/'));
      $full = $this->moduleRoot . '/' . $rel;
      $this->assertFileExists($full, 'Missing study image: ' . $rel);
      $this->assertGreaterThan(10000, filesize($full));
    }

    // Confirm content rules: Pickthall 1930 only, no Sahih International,
    // no author/church names, red-letter Christ words, and Cohen studies cited.
    $raw = (string) json_encode($data, JSON_UNESCAPED_UNICODE);
    $this->assertStringNotContainsString('Prepared for Will Casey', $raw);
    $this->assertStringNotContainsString('Will Casey', $raw);
    $this->assertStringNotContainsString('Cathedral Baptist', $raw);
    $this->assertStringNotContainsString('Sahih International', $raw);
    $this->assertStringContainsString('Pickthall', $raw);
    $this->assertStringContainsString('{{', $raw);
    $this->assertStringContainsString('Skorecki', $raw);
    $this->assertStringContainsString('Hammer', $raw);
    $this->assertStringContainsString('Library of Congress', $raw);
  }

  /**
   * Tests the three separate study pages and their distinct card pictures.
   */
  public function testThreeSeparateStudyPages(): void {
    $data = IshmaelIsaacStudy::load($this->moduleRoot);
    $pages = $data['pages'] ?? [];
    $this->assertSame(IshmaelIsaacStudy::STUDY_IDS, array_column($pages, 'id'));
    $this->assertSame([
      'Isaac — Son of Promise',
      'Ishmael — Father of Twelve Princes',
      'God of the Bible vs. Allah',
    ], array_column($pages, 'name'));
    $this->assertSame(
      'bp-isaac-son-of-promise',
      IshmaelIsaacStudy::legacyDestination()
    );

    $images = array_column($pages, 'image');
    $this->assertCount(3, array_unique($images));
    $gallery = array_column($data['gallery'], 'src');
    $used = [];
    $tiles = [];
    $js = (string) file_get_contents(
      $this->moduleRoot . '/assets/globalbiblehistory/ishmael-isaac.js'
    );
    foreach ($pages as $page) {
      $rel = substr($page['image'], strlen('/modules/custom/gs_web_app/'));
      $full = $this->moduleRoot . '/' . $rel;
      $this->assertFileExists($full);
      $this->assertGreaterThan(10000, filesize($full));
      $tiles[] = md5_file($full);
      $this->assertStringContainsString($page['id'], $js);
      $this->assertStringContainsString($page['image'], $js);
      $this->assertNotEmpty($page['timeline']);
      $this->assertNotEmpty($page['gallery']);
      foreach ($page['timeline'] as $index) {
        $this->assertArrayHasKey($index, $data['timeline']);
      }
      foreach ($page['gallery'] as $image) {
        $this->assertContains($image, $gallery);
        $used[$image] = TRUE;
      }
      foreach ($page['sources'] as $index) {
        $this->assertArrayHasKey($index, $data['sources']);
      }
    }
    $this->assertCount(3, array_unique($tiles));
    $this->assertCount(9, $used);
    $this->assertSame(
      ['Wilderness of Paran', 'Havilah', 'Shur'],
      array_column($data['ishmaelPlaces'], 'heading')
    );
    $this->assertCount(5, $data['isaacAccount']);
    $account = array_merge($data['isaacAccount'], $data['ishmaelPlaces']);
    foreach ($account as $item) {
      $this->assertContains(
        $item['evidence'],
        ['Scripture', 'Documented', 'Tradition only']
      );
      $this->assertContains($item['image'], $gallery);
    }
    $this->assertStringContainsString('bp-ishmael-isaac', $js);
    $this->assertStringContainsString('redirectLegacy', $js);
  }

}
