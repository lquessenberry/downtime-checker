<?php

declare(strict_types=1);

namespace Drupal\gs_marketing\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\Core\Routing\RouteMatchInterface;

/**
 * Theme registry and html class for product landings.
 */
final class LandingHooks {

  public function __construct(
    private readonly RouteMatchInterface $routeMatch,
  ) {}

  /**
   * @return array<string, array<string, mixed>>
   */
  #[Hook('theme')]
  public function theme(): array {
    return [
      'gs_product_landing' => [
        'variables' => [
          'headline' => '',
          'lede' => '',
          'body' => '',
          'cta' => [],
          'secondary' => [],
          'globe' => '',
          'globe_origin' => '',
          'zones' => [],
          'app' => '',
          'plans' => [],
          'sections' => [],
          'prose' => '',
          'eyebrow' => '',
          'slug' => '',
          'chips' => [],
          'tour' => [],
          'play' => FALSE,
          'play_url' => '',
          'play_next' => '',
          'captions' => FALSE,
          'credits' => [],
          'scenes' => [],
          'replay' => [],
          'demo' => NULL,
          'funnel_hero' => NULL,
          'funnel' => NULL,
          'funnel_member' => NULL,
          'captions' => FALSE,
          'credits' => [],
          'scenes' => [],
        ],
      ],
    ];
  }

  #[Hook('preprocess_html')]
  public function preprocessHtml(array &$variables): void {
    if (!$this->isLandingChrome()) {
      return;
    }
    $variables['attributes']['class'][] = 'gs-landing-html';
    if (isset($variables['html_attributes'])) {
      $variables['html_attributes']->addClass('gs-landing-html');
    }
  }

  #[Hook('preprocess_page')]
  public function preprocessPage(array &$variables): void {
    if ($this->isLandingChrome()) {
      $variables['#attached']['library'][] = 'gs_marketing/landing';
    }
  }

  /**
   * The landing template already prints the headline as its only H1.
   */
  #[Hook('preprocess_block')]
  public function preprocessBlock(array &$variables): void {
    if (($variables['plugin_id'] ?? '') === 'page_title_block' && $this->routeMatch->getRouteName() === 'gs_marketing.landing') {
      $variables['content'] = [];
      $variables['#access'] = FALSE;
    }
  }

  private function isLandingChrome(): bool {
    $route = $this->routeMatch->getRouteObject();
    return $this->routeMatch->getRouteName() === 'gs_marketing.landing'
      || ($route && $route->getOption('_gs_admin_theme') === 'landing');
  }

}
