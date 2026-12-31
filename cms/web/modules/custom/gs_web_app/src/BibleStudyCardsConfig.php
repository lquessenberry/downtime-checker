<?php

declare(strict_types=1);

namespace Drupal\gs_web_app;

use Drupal\Core\Config\FileStorage;

/**
 * Exported config for the Bible study card content type (gs_wv_bstudy).
 *
 * The content type, its fields and its form display ship in this module's
 * config/install. Existing sites get any missing item from installConfig(),
 * which never changes config that is already there. No content is imported
 * here; seed content comes in its own later change.
 */
final class BibleStudyCardsConfig {

  public const BUNDLE = 'gs_wv_bstudy';

  /**
   * Creates the content type, fields and form display when they are missing.
   */
  public static function installConfig(): string {
    $source = new FileStorage(DRUPAL_ROOT . '/' . \Drupal::service('extension.list.module')->getPath('gs_web_app') . '/config/install');
    $etm = \Drupal::entityTypeManager();
    $manager = \Drupal::service('config.manager');
    $created = 0;
    foreach (['node.type.' . self::BUNDLE, 'field.storage.node.field_wvb_', 'field.field.node.' . self::BUNDLE . '.', 'core.entity_form_display.node.' . self::BUNDLE . '.'] as $prefix) {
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
    return "Bible study card config: created {$created} missing items.";
  }

}
