<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Hook\Attribute\Hook;
use Drupal\gs_web_app\WordsOfChrist;

/**
 * Hands the words of Christ color from Drupal config to the Bible view.
 */
final class WordsOfChristHooks {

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
    $config = \Drupal::config(WordsOfChrist::CONFIG);
    $attachments['#cache']['tags'] = array_merge($attachments['#cache']['tags'] ?? [], $config->getCacheTags());
    $attachments['#cache']['contexts'] = array_merge($attachments['#cache']['contexts'] ?? [], ['url.site', 'url.query_args:brand_preview']);
    $attachments['#attached']['library'][] = WordsOfChrist::LIBRARY;
    $attachments['#attached']['drupalSettings']['gsWordsOfChrist'] = [
      'color' => WordsOfChrist::color($config->get(WordsOfChrist::KEY)),
      'data' => base_path() . \Drupal::service('extension.list.module')->getPath('gs_web_app') . WordsOfChrist::DATA,
    ];
  }

}
