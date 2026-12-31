<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Controller;

use Drupal\Core\Controller\ControllerBase;

/**
 * Test-only harness page for the mobile SDC foundation (Mobile UI 1/8).
 *
 * Renders the six mobile components with sample content so they can be
 * exercised at phone and desktop widths before later PRs apply them to pages.
 * The route requires the "administer gs app data" permission, so it is not
 * public content.
 */
final class MobileUiHarnessController extends ControllerBase {

  /**
   * Builds the harness page.
   */
  public function page(): array {
    return [
      '#type' => 'inline_template',
      '#template' => file_get_contents(dirname(__DIR__, 2) . '/templates/gs-mobile-ui-harness.html.twig'),
      '#attached' => [
        'library' => ['gs_web_app/mobile_harness'],
      ],
      '#cache' => [
        'contexts' => ['user.permissions', 'theme', 'url.site'],
        'max-age' => 0,
      ],
    ];
  }

}
