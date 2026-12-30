<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Unit;

use Drupal\gs_web_app\SeedPictures;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\TestCase;

/**
 * Verifies the replacement photographs for satellite layer cards.
 */
#[Group('gs_web_app')]
final class SatelliteSeedPicturesTest extends TestCase {

  /**
   * Loads the picture helper without booting Drupal.
   */
  protected function setUp(): void {
    parent::setUp();
    require_once dirname(__DIR__, 3) . '/src/SeedPictures.php';
  }

  /**
   * Every satellite card has a distinct, documented, reusable photograph.
   */
  public function testSatellitePictures(): void {
    $dir = dirname(__DIR__, 3);
    $sources = json_decode((string) file_get_contents($dir . '/seed/globalstatus/satellite-picture-sources.json'), TRUE);
    $catalog = json_decode((string) file_get_contents($dir . '/seed/globalstatus/catalog.json'), TRUE);
    $this->assertCount(262, $sources);
    $layers = array_column($catalog['layers'], NULL, 'id');
    $seen = [];

    foreach ($sources as $id => $source) {
      $this->assertArrayHasKey($id, $layers);
      $this->assertSame($id, $layers[$id]['img']);
      $this->assertArrayHasKey('l:' . $id, SeedPictures::REPLACED);
      $file = $dir . '/seed/globalstatus/img/layers/' . $id . '.webp';
      $size = getimagesize($file);
      $this->assertNotFalse($size, $id);
      $this->assertSame([560, 350], [$size[0], $size[1]], $id);
      $this->assertSame('image/webp', $size['mime'], $id);
      $this->assertContains($source['license'], ['Public domain', 'CC0'], $id);
      $this->assertStringStartsWith('https://commons.wikimedia.org/wiki/File:', $source['source']);
      $this->assertFalse($source['ai_generated'], $id);
      $hash = hash_file('sha256', $file);
      $this->assertArrayNotHasKey($hash, $seen, $id);
      $seen[$hash] = $id;
      $old = SeedPictures::REPLACED['l:' . $id];
      $this->assertSame('update', SeedPictures::decide($old, $old, $hash), $id);
      $this->assertSame('current', SeedPictures::decide($hash, $old, $hash), $id);
    }

    foreach (SeedPictures::REPLACED_INTERMEDIATE as $key => $previous) {
      $this->assertArrayHasKey($key, SeedPictures::REPLACED);
      $id = substr($key, 2);
      $this->assertArrayHasKey($id, $sources);
      $this->assertNotContains($previous, array_keys($seen));
    }

    $other = glob($dir . '/seed/globalstatus/img/*.webp') ?: [];
    foreach (glob($dir . '/seed/globalstatus/img/layers/*.webp') ?: [] as $file) {
      if (!isset($sources[basename($file, '.webp')])) {
        $other[] = $file;
      }
    }
    foreach ($other as $file) {
      $this->assertArrayNotHasKey(hash_file('sha256', $file), $seen, basename($file));
    }
  }

}
