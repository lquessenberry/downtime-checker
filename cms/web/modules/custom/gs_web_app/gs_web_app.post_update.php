<?php

/**
 * @file
 * Post update functions for gs_web_app.
 */

declare(strict_types=1);

use Drupal\gs_web_app\BattleOfBibles;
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
 * Refreshes fifteen replaced globalstatus card pictures on earlier-seeded sites.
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
 * Installs config and idempotently seeds The Battle of the Bibles cards.
 */
function gs_web_app_post_update_gbh_battle_of_bibles_1007(): string {
  $summary = BattleOfBibles::install();
  return sprintf(
    'Battle of the Bibles seeded: %d created, %d updated, %d skipped.',
    $summary['created'],
    $summary['updated'],
    $summary['skipped']
  );
}
