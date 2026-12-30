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

}
