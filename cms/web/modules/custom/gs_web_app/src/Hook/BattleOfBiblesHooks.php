<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\gs_web_app\BattleOfBibles;

/**
 * Attaches The Battle of the Bibles settings to globalbiblehistory.app /app.
 */
final class BattleOfBiblesHooks {

  /**
   * Attaches the study libraries to the application page.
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
    $attachments['#cache']['tags'] = array_merge($attachments['#cache']['tags'] ?? [], BattleOfBibles::tags());
    $attachments['#cache']['contexts'] = array_merge(
      $attachments['#cache']['contexts'] ?? [],
      [
        'url.site',
        'url.query_args:brand_preview',
      ]
    );
    $attachments['#attached']['drupalSettings']['gsBattleOfBibles'] = BattleOfBibles::settings();
  }

}
