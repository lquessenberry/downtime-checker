<?php

/**
 * @file
 * Post update functions for gs_web_app.
 */

declare(strict_types=1);

use Drupal\gs_web_app\KjvStudyConfig;
use Drupal\gs_web_app\BibleStudyCardsConfig;
use Drupal\gs_web_app\SeedPictures;
use Drupal\gs_web_app\ScriptureConnections;

/**
 * Adds the Scripture Connections content type and imports its starting item.
 */
function gs_web_app_post_update_scripture_connections(array &$sandbox): string {
  return ScriptureConnections::install();
}

/**
 * Refreshes replaced card pictures on earlier-seeded sites.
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
 * Installs default KJV Study Reader config without overwriting editor edits.
 */
function gs_web_app_post_update_kjv_study_config(array &$sandbox): string {
  return KjvStudyConfig::installConfig();
}
