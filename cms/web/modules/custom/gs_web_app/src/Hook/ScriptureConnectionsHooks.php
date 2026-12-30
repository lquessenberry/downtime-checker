<?php

declare(strict_types=1);

namespace Drupal\gs_web_app\Hook;

use Drupal\Core\Form\FormStateInterface;
use Drupal\Core\Hook\Attribute\Hook;
use Drupal\gs_web_app\ScriptureConnections;
use Drupal\gs_web_app\WebsiteViewCatalog;

/**
 * Hands the Scripture Connections settings from Drupal to the Bible view.
 */
final class ScriptureConnectionsHooks {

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
    $attachments['#cache']['tags'] = array_merge($attachments['#cache']['tags'] ?? [], ScriptureConnections::tags());
    $attachments['#cache']['contexts'] = array_merge($attachments['#cache']['contexts'] ?? [], ['url.site', 'url.query_args:brand_preview']);
    // The prophecy pairs are fetched with the data; keep the page itself small.
    $doc = ScriptureConnections::build();
    if ($doc) {
      unset($doc['prophecies']);
      $doc['prophecyUrl'] = '/app/scripture-connections.json';
      $attachments['#attached']['drupalSettings']['gsScriptureConnections'] = $doc;
    }
  }

  #[Hook('form_alter')]
  public function formAlter(array &$form, FormStateInterface $form_state, string $form_id): void {
    if (!in_array($form_id, ['node_' . ScriptureConnections::BUNDLE . '_form', 'node_' . ScriptureConnections::BUNDLE . '_edit_form'], TRUE)) {
      return;
    }
    $form['#validate'][] = [static::class, 'validate'];
  }

  public static function validate(array &$form, FormStateInterface $form_state): void {
    $get = static fn (string $k): string => trim((string) $form_state->getValue([ScriptureConnections::FIELDS[$k], 0, 'value']));
    $cat = $get('category');
    if ($cat !== '' && !preg_match('/^[a-z0-9][a-z0-9_-]*$/', $cat)) {
      $form_state->setErrorByName(ScriptureConnections::FIELDS['category'], t('Use a category ID in lowercase letters, numbers and dashes, such as bible-study-tools.'));
    }
    foreach (['highlight', 'bars'] as $k) {
      if ($get($k) !== '' && WebsiteViewCatalog::color($get($k)) === '') {
        $form_state->setErrorByName(ScriptureConnections::FIELDS[$k], t('Enter a hex color such as #f6c453.'));
      }
    }
    if ($get('palette') !== '') {
      $colors = array_map('trim', explode(',', $get('palette')));
      if (count($colors) < 2 || count($colors) > 10 || in_array('', array_map([WebsiteViewCatalog::class, 'color'], $colors), TRUE)) {
        $form_state->setErrorByName(ScriptureConnections::FIELDS['palette'], t('Enter two to ten hex colors separated by commas.'));
      }
    }
  }

}
