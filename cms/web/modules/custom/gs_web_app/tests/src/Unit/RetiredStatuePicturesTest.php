<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Unit;

use Drupal\gs_web_app\RetiredStatuePictures;
use Drupal\Tests\UnitTestCase;
use PHPUnit\Framework\Attributes\Group;

/**
 * Verifies the retired statue migration and repository check.
 */
#[Group('gs_web_app')]
final class RetiredStatuePicturesTest extends UnitTestCase {

  /**
   * Ensures untouched pictures change and edited pictures are preserved.
   */
  public function testReplacementPreservesEditorChanges(): void {
    foreach (RetiredStatuePictures::replacements() as $replacement) {
      $old = 'img/' . $replacement['old'];
      $hash = RetiredStatuePictures::OLD_HASHES[1];
      $this->assertSame('update', RetiredStatuePictures::decide('a', 'a', $old, $hash, $replacement, 'new'));
      $this->assertNotSame('update', RetiredStatuePictures::decide('edited', 'a', $old, $hash, $replacement, 'new'));
      $this->assertNotSame('update', RetiredStatuePictures::decide('a', NULL, $old, $hash, $replacement, 'new'));
      $this->assertNotSame('update', RetiredStatuePictures::decide('a', 'a', $old, 'edited', $replacement, 'new'));
      $this->assertSame('current', RetiredStatuePictures::decide('b', 'b', 'img/' . $replacement['new'], 'new', $replacement, 'new'));
    }
  }

  /**
   * Ensures the repository no longer contains the retired pictures.
   */
  public function testRetiredPicturesAreAbsent(): void {
    $script = dirname(__DIR__, 3) . '/verify-retired-statue.php';
    exec(escapeshellarg(PHP_BINARY) . ' ' . escapeshellarg($script) . ' 2>&1', $output, $code);
    $this->assertSame(0, $code, implode("\n", $output));
  }

}
