<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\gs_web_app\LifeOfMoses;

/**
 * Attaches the Life of Moses study library on globalbiblehistory.app.
 */
final class LifeOfMosesHooks {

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
    $attachments['#cache']['tags'][] = 'node_list:' . LifeOfMoses::BUNDLE;
    $attachments['#cache']['contexts'][] = 'url.site';
    $attachments['#attached']['library'][] = LifeOfMoses::LIBRARY;
    $attachments['#attached']['drupalSettings']['gsLifeOfMoses'] = ['url' => '/app/life-of-moses.json'];
  }

}
