<?php

/**
 * @file
 * Post update functions for gs_web_app.
 */

declare(strict_types=1);

use Drupal\gs_web_app\BibleStudyCardsConfig;
use Drupal\gs_web_app\JosephInEgypt;
use Drupal\gs_web_app\ScriptureConnections;
use Drupal\gs_web_app\SeedPictures;

/**
 * Adds the Scripture Connections content type and imports its starting item.
 */
function gs_web_app_post_update_scripture_connections(array &$sandbox): string {
  return ScriptureConnections::install();
}

/**
 * Refreshes fifteen replaced globalstatus card pictures.
 *
 * Applies to sites that were seeded earlier.
 *
 * Only untouched copies of the first pictures change; edited ones are logged.
 */
function gs_web_app_post_update_card_picture_swaps(array &$sandbox): string {
  return SeedPictures::refresh();
}

/**
 * Adds the Bible study card content type (gs_wv_bstudy) and its fields.
 *
 * Exported config only. Missing items are created; existing config is kept.
 * No content is imported.
 */
function gs_web_app_post_update_bible_study_cards_config(array &$sandbox): string {
  return BibleStudyCardsConfig::installConfig();
}

/**
 * Imports the Joseph in Egypt study into a gs_wv_bstudy node.
 *
 * Idempotent and hash-guarded so editor changes are never overwritten.
 */
function gs_web_app_post_update_joseph_in_egypt(array &$sandbox): string {
  return JosephInEgypt::install();
}
