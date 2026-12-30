<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\gs_web_app\StateOfDead;

/**
 * Attaches the State of the Dead? studies and their library.
 */
final class StateOfDeadHooks {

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
    $woc = \Drupal::config('gs_web_app.globalbiblehistory')->get('words_of_christ_color');
    $color = (is_string($woc) && preg_match('/^#[0-9a-fA-F]{6}$/', $woc)) ? $woc : '#f54040';
    $attachments['#cache']['tags'] = array_merge($attachments['#cache']['tags'] ?? [], StateOfDead::tags());
    $attachments['#cache']['contexts'] = array_merge(
      $attachments['#cache']['contexts'] ?? [],
      [
        'url.site',
        'url.query_args:brand_preview',
      ]
    );
    $attachments['#attached']['library'][] = StateOfDead::LIBRARY;
    $attachments['#attached']['drupalSettings']['gsStateOfDead'] = StateOfDead::cards(StateOfDead::build()) + [
      'wordsOfChristColor' => $color,
    ];
  }

}
