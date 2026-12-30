<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Config\FileStorage;

/**
 * Exported config for the history atlas content type (gs_wv_hist).
 *
 * The content type, its fields and its form display ship in this module's
 * config/install. Besides the fields ported from the history work, it adds
 * separate source URL, rights statement and catalog ID fields for Library of
 * Congress and National Archives material, and a seed hash field that is
 * hidden on the edit form. Existing sites get any missing item from
 * installConfig(), which never changes config that is already there. No
 * content is imported here; seed content comes in its own later change.
 */
final class HistoryAtlasConfig {

  public const BUNDLE = 'gs_wv_hist';

  /**
   * Creates the content type, fields and form display when they are missing.
   */
  public static function installConfig(): string {
    $source = new FileStorage(DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/config/install');
    $etm = \Drupal::entityTypeManager();
    $manager = \Drupal::service('config.manager');
    $created = 0;
    foreach (['node.type.' . self::BUNDLE, 'field.storage.node.field_wvh_', 'field.field.node.' . self::BUNDLE . '.', 'core.entity_form_display.node.' . self::BUNDLE . '.'] as $prefix) {
      foreach ($source->listAll($prefix) as $name) {
        $storage = $etm->getStorage($manager->getEntityTypeIdByName($name));
        $data = $source->read($name);
        if (!$storage->load($data['id'] ?? $data['type'])) {
          $storage->createFromStorageRecord($data)->save();
          $created++;
        }
      }
    }
    \Drupal::service('entity_field.manager')->clearCachedFieldDefinitions();
    return "History atlas config: created {$created} missing items.";
  }

  /**
   * The source fields that belong on the history item edit form.
   */
  public const SOURCE_FIELDS = ['field_wvh_source_url', 'field_wvh_rights', 'field_wvh_catalog_id'];

  /**
   * Puts the source fields on an existing history item edit form.
   *
   * On a site where gs_wv_hist already existed, installConfig() creates the
   * missing source URL, rights statement and catalog ID fields, and Drupal
   * adds each new field to the existing form display as hidden. This places
   * those three fields in the display's content with the same widget, weight
   * and settings as config/install, and takes them out of its hidden list.
   * Nothing else on the display changes, and the seed hash stays hidden. A
   * display that already shows the three fields is left as it is, and a site
   * without the display is not changed.
   */
  public static function showSourceFieldsOnForm(): string {
    $storage = \Drupal::entityTypeManager()->getStorage('entity_form_display');
    /** @var \Drupal\Core\Entity\Display\EntityFormDisplayInterface|null $display */
    $display = $storage->load('node.' . self::BUNDLE . '.default');
    if (!$display) {
      return 'History atlas form display: none on this site, nothing to change.';
    }
    $source = new FileStorage(DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/config/install');
    $shipped = $source->read('core.entity_form_display.node.' . self::BUNDLE . '.default')['content'] ?? [];
    $field_storage = \Drupal::entityTypeManager()->getStorage('field_config');
    $placed = [];
    foreach (self::SOURCE_FIELDS as $field) {
      if (!isset($shipped[$field]) || !$field_storage->load('node.' . self::BUNDLE . '.' . $field)) {
        continue;
      }
      if ($display->getComponent($field) != $shipped[$field]) {
        $display->setComponent($field, $shipped[$field]);
        $placed[] = $field;
      }
    }
    if ($placed) {
      $display->save();
    }
    return sprintf('History atlas form display: placed %d source field(s) on the edit form.', count($placed));
  }

}
