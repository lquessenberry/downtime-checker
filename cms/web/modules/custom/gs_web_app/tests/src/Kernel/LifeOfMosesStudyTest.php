<?php

declare(strict_types=1);

namespace Drupal\Tests\gs_web_app\Kernel;

use Drupal\gs_web_app\LifeOfMoses;
use Drupal\KernelTests\KernelTestBase;
use PHPUnit\Framework\Attributes\Group;

/**
 * Verifies the Life of Moses study route, seed content and idempotent seeding.
 */
#[Group('gs_web_app')]
final class LifeOfMosesStudyTest extends KernelTestBase {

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
    $route = $this->container->get('router.route_provider')->getRouteByName('gs_web_app.life_of_moses');
    $this->assertSame('/app/life-of-moses.json', $route->getPath());
    $this->assertSame('TRUE', $route->getRequirement('_access'));
  }

  /**
   * The seed has the eleven study sections, map stops and existing pictures.
   */
  public function testSeedContent(): void {
    $seed = LifeOfMoses::seed();
    $this->assertSame('The Life of Moses: From the Plagues to Mount Nebo', $seed['title']);
    $this->assertCount(11, $seed['steps']);
    $keys = array_column($seed['steps'], 'key');
    $this->assertSame([
      'plagues', 'passover', 'red-sea', 'song', 'covenant', 'calf',
      'tabernacle', 'moab', 'farewell', 'death', 'closing',
    ], $keys);
    $plagues = array_filter($seed['steps'][0]['blocks'], static fn (array $b) => $b['t'] === 'item');
    $this->assertCount(10, $plagues);
    $names = array_column($seed['places'], 'name');
    foreach (['Succoth', 'Marah', 'Elim', 'Rephidim', 'Kadesh-barnea', 'Mount Hor', 'Plains of Moab', 'Mount Nebo'] as $place) {
      $this->assertContains($place, $names);
    }
    $root = DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/seed/life_of_moses/img/';
    foreach ($seed['steps'] as $step) {
      $this->assertFileExists($root . basename($step['image']));
    }
    $this->assertStringNotContainsString('Will', json_encode($seed));
  }

  /**
   * Seeding twice creates one node, and an editor's change is kept.
   */
  public function testSeedIsIdempotentAndKeepsEditorChanges(): void {
    $first = LifeOfMoses::install();
    $this->assertStringContainsString('1 created', $first);
    $second = LifeOfMoses::install();
    $this->assertStringContainsString('0 created, 0 updated', $second);
    $storage = $this->container->get('entity_type.manager')->getStorage('node');
    $nodes = $storage->loadByProperties(['type' => LifeOfMoses::BUNDLE, 'field_wvb_id' => LifeOfMoses::ID]);
    $this->assertCount(1, $nodes);
    $node = reset($nodes);
    $node->set('field_wvb_intro', 'Editor introduction.');
    $node->save();
    $third = LifeOfMoses::install();
    $this->assertStringContainsString('1 skipped', $third);
    $storage->resetCache();
    $this->assertSame('Editor introduction.', $storage->load($node->id())->get('field_wvb_intro')->value);
    $doc = LifeOfMoses::build();
    $this->assertSame('cms', $doc['source']);
    $this->assertSame('Editor introduction.', $doc['study']['intro']);
    $this->assertCount(11, $doc['study']['steps']);
  }

}
