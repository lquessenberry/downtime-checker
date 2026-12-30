<?php

declare(strict_types=1);

namespace Drupal\gs_demo\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\node\NodeInterface;

/**
 * Theme, and a persona landing + demo for every new persona.
 */
final class DemoHooks {

  /**
   * @return array<string, array<string, mixed>>
   */
  #[Hook('theme')]
  public function theme(): array {
    return [
      'gs_demo' => [
        'variables' => [
          'slug' => '',
          'kind' => 'scan',
          'headline' => '',
          'lede' => '',
          'body' => '',
          'config' => [],
          'map' => '',
          'viewbox' => '0 40 1000 400',
          'marks' => [],
          'rings' => [],
          'summary' => [],
          'legend' => [],
          'sources' => [],
          'recorded' => FALSE,
          'history' => FALSE,
          'unit' => 'documented damage zones',
          'updated' => '',
          'first_poster' => NULL,
          'cta' => NULL,
          'landing' => '',
          'app' => '',
          'related' => [],
          'personas' => [],
        ],
      ],
    ];
  }

  /**
   * A new persona (seed wave, editor) gets /l/for-<slug> and /demo/for-<slug>.
   */
  #[Hook('node_insert')]
  public function nodeInsert(NodeInterface $node): void {
    if ($node->bundle() !== 'gs_persona' || !\Drupal::hasService('gs_demo.generator')) {
      return;
    }
    try {
      \Drupal::service('gs_demo.generator')->forPersona($node);
    }
    catch (\Throwable $e) {
      \Drupal::logger('gs_demo')->warning('Persona demo for @p not generated: @m', ['@p' => $node->label(), '@m' => $e->getMessage()]);
    }
  }

}
