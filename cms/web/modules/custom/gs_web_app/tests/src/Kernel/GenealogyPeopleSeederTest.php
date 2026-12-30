<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Kernel;

use Drupal\gs_web_app\GenealogyPeople;
use Drupal\gs_web_app\GenealogyPeopleSeeder;
use Drupal\gs_web_app\ImportScope;
use Drupal\KernelTests\KernelTestBase;
use PHPUnit\Framework\Attributes\Group;

/**
 * Verifies GenealogyPeopleSeeder idempotency and editor-edit preservation.
 */
#[Group('gs_web_app')]
final class GenealogyPeopleSeederTest extends KernelTestBase {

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
    $this->setSetting('gs_app_domain', ImportScope::BIBLE_HISTORY);
    $this->installEntitySchema('user');
    $this->installEntitySchema('node');
    $this->installSchema('node', ['node_access']);
    $this->installConfig(['node', 'gs_web_app']);
  }

  /**
   * Ensures seeding runs once, is a no-op on rerun, and keeps editor changes.
   */
  public function testSeederIsIdempotentAndPreservesEditorEdits(): void {
    $storage = $this->container->get('entity_type.manager')->getStorage('node');

    $first_result = GenealogyPeopleSeeder::run();
    $this->assertStringContainsString('imported', $first_result);

    $seeded_ids = $storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('type', GenealogyPeople::BUNDLE)
      ->execute();
    $initial_count = count($seeded_ids);
    $this->assertGreaterThan(0, $initial_count, 'First seeder run should create gs_wv_person nodes.');

    // Simulate an editor editing one seeded node and deleting another.
    $ordered_ids = array_values($seeded_ids);
    $edited_nid = $ordered_ids[0];
    $deleted_nid = $ordered_ids[1];

    $edited_node = $storage->load($edited_nid);
    $this->assertNotNull($edited_node);
    $edited_node->setTitle('Editor Customized Person Title');
    $edited_node->save();

    $deleted_node = $storage->load($deleted_nid);
    $this->assertNotNull($deleted_node);
    $deleted_node->delete();

    // Second run must be a no-op: no overwrite and no resurrection.
    $second_result = GenealogyPeopleSeeder::run();
    $this->assertStringContainsString('0', $second_result, 'Second seeder run should import 0 new people.');

    $storage->resetCache([$edited_nid, $deleted_nid]);
    $reloaded_edited = $storage->load($edited_nid);
    $this->assertNotNull($reloaded_edited);
    $this->assertSame(
      'Editor Customized Person Title',
      $reloaded_edited->label(),
      'Second seeder run must not overwrite editor edits.',
    );
    $this->assertNull(
      $storage->load($deleted_nid),
      'Second seeder run must not resurrect editor-deleted seeded content.',
    );

    $final_count = (int) $storage->getQuery()
      ->accessCheck(FALSE)
      ->condition('type', GenealogyPeople::BUNDLE)
      ->count()
      ->execute();
    $this->assertSame($initial_count - 1, $final_count);
  }

}
