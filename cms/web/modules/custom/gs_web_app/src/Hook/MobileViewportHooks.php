<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Hook\Attribute\Hook;

/**
 * Adds viewport-fit=cover to the viewport meta on /app/ Website View pages.
 *
 * Viewport-fit=cover lets fixed mobile pieces (such as the bottom sheet) use
 * env(safe-area-inset-*). Browser zoom is kept: user-scalable=no and
 * maximum-scale are never added, and if an earlier layer set them they are
 * removed. The gs_brand_* html template prints the core viewport meta, and
 * those themes are not edited, so the module adjusts the attachment instead.
 */
final class MobileViewportHooks {

  /**
   * The viewport content used on /app/ pages.
   */
  public const VIEWPORT = 'width=device-width, initial-scale=1.0, viewport-fit=cover';

  /**
   * Implements hook_page_attachments_alter().
   */
  #[Hook('page_attachments_alter')]
  public function pageAttachmentsAlter(array &$attachments): void {
    $route = (string) \Drupal::routeMatch()->getRouteName();
    $path = \Drupal::request()->getPathInfo();
    $is_app = $route === 'gs_web_app.app' || $route === 'gs_web_app.mobile_ui_harness' || $path === '/app' || str_starts_with($path, '/app/');
    if (!$is_app) {
      return;
    }
    $attachments['#cache']['contexts'][] = 'url.path';
    $attachments['#cache']['contexts'][] = 'route';
    foreach ($attachments['#attached']['html_head'] ?? [] as $i => $item) {
      if (($item[1] ?? '') === 'viewport') {
        $attachments['#attached']['html_head'][$i][0]['#attributes']['content'] = self::VIEWPORT;
        return;
      }
    }
    $attachments['#attached']['html_head'][] = [
      [
        '#tag' => 'meta',
        '#attributes' => ['name' => 'viewport', 'content' => self::VIEWPORT],
      ],
      'viewport',
    ];
  }

}
