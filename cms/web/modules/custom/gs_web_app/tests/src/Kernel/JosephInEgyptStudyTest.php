<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Kernel;

use Drupal\gs_web_app\JosephInEgypt;
use Drupal\KernelTests\KernelTestBase;
use PHPUnit\Framework\Attributes\Group;

/**
 * Verifies the Joseph in Egypt study route, seed and idempotent seeding.
 */
#[Group('gs_web_app')]
final class JosephInEgyptStudyTest extends KernelTestBase {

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
    $this->installEntitySchema('user');
    $this->installEntitySchema('node');
    $this->installSchema('node', ['node_access']);
    $this->installEntitySchema('file');
    $this->installSchema('file', ['file_usage']);
    $this->installConfig(['gs_web_app']);
  }

  /**
   * The study route is registered and publicly readable.
   */
  public function testRouteRegistered(): void {
    $route = $this->container->get('router.route_provider')->getRouteByName('gs_web_app.joseph_in_egypt');
    $this->assertSame('/app/joseph-in-egypt.json', $route->getPath());
    $this->assertSame('TRUE', $route->getRequirement('_access'));
  }

  /**
   * The seed has the ten study sections, map stops and existing pictures.
   */
  public function testSeedContent(): void {
    $seed = JosephInEgypt::seed();
    $this->assertSame('Joseph in Egypt: From the Pit to the Palace', $seed['title']);
    $this->assertCount(10, $seed['steps']);
    $keys = array_column($seed['steps'], 'key');
    $this->assertSame([
      'intro', 'sold', 'potiphar', 'prison', 'palace',
      'reconcile', 'purpose', 'themes', 'questions', 'conclusion',
    ], $keys);
    $questions = array_filter($seed['steps'][8]['blocks'], static fn (array $b) => $b['t'] === 'item');
    $this->assertCount(5, $questions);
    $names = implode(' | ', array_column($seed['places'], 'name'));
    $expected = [
      'Hebron', 'Shechem', 'Dothan', 'Route to Egypt', 'Potiphar',
      'prison', 'On (Heliopolis)', 'Goshen', 'bones buried',
    ];
    foreach ($expected as $place) {
      $this->assertStringContainsString($place, $names);
    }
    // Map stops are stored in earliest-date order.
    $years = array_column($seed['places'], 'year');
    $sorted = $years;
    sort($sorted);
    $this->assertSame($sorted, $years);
    // One picture per step, and no picture is repeated.
    $images = array_column($seed['steps'], 'image');
    $this->assertSame($images, array_values(array_unique($images)));
    // The study text keeps the supplied wording, including Genesis 50:20.
    $this->assertStringContainsString('ye thought evil against me; but God meant it unto good', json_encode($seed, JSON_UNESCAPED_UNICODE));
    $root = DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/seed/joseph_in_egypt/img/';
    foreach ($seed['steps'] as $step) {
      $this->assertFileExists($root . basename($step['image']));
    }
    $this->assertStringNotContainsString('Will', json_encode($seed));
    $this->assertStringNotContainsStringIgnoringCase('cathedral', json_encode($seed));
    $this->assertStringNotContainsStringIgnoringCase('baptist', json_encode($seed));
  }

  /**
   * Seeding twice creates one node, and an editor's change is kept.
   */
  public function testSeedIsIdempotentAndKeepsEditorChanges(): void {
    $first = JosephInEgypt::install();
    $this->assertStringContainsString('1 created', $first);
    $second = JosephInEgypt::install();
    $this->assertStringContainsString('0 created, 0 updated', $second);
    $storage = $this->container->get('entity_type.manager')->getStorage('node');
    $nodes = $storage->loadByProperties(['type' => JosephInEgypt::BUNDLE, 'field_wvb_id' => JosephInEgypt::ID]);
    $this->assertCount(1, $nodes);
    $node = reset($nodes);
    $node->set('field_wvb_intro', 'Editor introduction.');
    $node->save();
    $third = JosephInEgypt::install();
    $this->assertStringContainsString('1 skipped', $third);
    $storage->resetCache();
    $this->assertSame('Editor introduction.', $storage->load($node->id())->get('field_wvb_intro')->value);
    $doc = JosephInEgypt::build();
    $this->assertSame('cms', $doc['source']);
    $this->assertSame('Editor introduction.', $doc['study']['intro']);
    $this->assertCount(10, $doc['study']['steps']);
  }

}
