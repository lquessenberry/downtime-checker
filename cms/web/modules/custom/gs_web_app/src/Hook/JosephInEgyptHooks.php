<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\gs_web_app\JosephInEgypt;

/**
 * Attaches the Joseph in Egypt study library on globalbiblehistory.app.
 */
final class JosephInEgyptHooks {

  /**
   * Attaches the study library to the application page.
   */
  #[Hook('page_attachments')]
  public function pageAttachments(array &$attachments): void {
    if (\Drupal::routeMatch()->getRouteName() !== 'gs_web_app.app') {
      return;
    }
    $brand = \Drupal::service('gs_brand_theme.catalog')->buildThemeContext(\Drupal::request(), \Drupal::currentUser());
    $site = \Drupal::service('gs_web_app.registry')->forDomain((string) $brand['domain']);
    if (($site['key'] ?? '') !== 'globalbiblehistory') {
      return;
    }
    $attachments['#cache']['tags'][] = 'node_list:' . JosephInEgypt::BUNDLE;
    $attachments['#cache']['contexts'][] = 'url.site';
    $attachments['#attached']['library'][] = JosephInEgypt::LIBRARY;
    $attachments['#attached']['drupalSettings']['gsJosephInEgypt'] = ['url' => '/app/joseph-in-egypt.json'];
  }

}
