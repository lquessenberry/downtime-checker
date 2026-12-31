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
use Drupal\gs_web_app\SecretRapture;
use Drupal\gs_web_app\StateOfDead;

/**
 * Adds the words of Christ color setting. Existing settings are kept.
 */
function gs_web_app_post_update_words_of_christ(array &$sandbox): string {
  return \Drupal\gs_web_app\WordsOfChrist::install();
}

/**
 * Adds the Scripture Connections content type and imports its starting item.
 */
function gs_web_app_post_update_scripture_connections(array &$sandbox): string {
  return ScriptureConnections::install();
}

/**
 * Refreshes fifteen replaced globalstatus cards on earlier-seeded sites.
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

/**
 * Adds the history atlas content type (gs_wv_hist) and its fields.
 *
 * Exported config only, including the separate source URL, rights statement
 * and catalog ID fields and the hidden seed hash field. Missing items are
 * created; existing config is kept. No content is imported.
 */
function gs_web_app_post_update_history_atlas_config(array &$sandbox): string {
  return \Drupal\gs_web_app\HistoryAtlasConfig::installConfig();
}

/**
 * Shows the history atlas source fields on an existing edit form.
 *
 * Sites where gs_wv_hist already existed got the source URL, rights statement
 * and catalog ID fields as hidden on their form display. This puts those three
 * on the edit form with the widgets and weights from config/install. The seed
 * hash stays hidden and nothing else on the display changes. Safe to re-run.
 */
function gs_web_app_post_update_history_atlas_form_display(array &$sandbox): string {
  return \Drupal\gs_web_app\HistoryAtlasConfig::showSourceFieldsOnForm();
}

/**
 * Imports the guided salvation study, "What Must I Do to Be Saved".
 *
 * Each item is imported once, keyed on its study id. Items an editor changed
 * or deleted are left alone and logged on the gs_web_app channel.
 */
function gs_web_app_post_update_salvation_study(array &$sandbox): string {
  return \Drupal\gs_web_app\BibleStudies::install();
}

/**
 * Imports the 52 parable study cards and adds their shared wording.
 *
 * Each parable is imported once, keyed on its study id. Parables an editor
 * changed or deleted are left alone and logged on the gs_web_app channel.
 * New wording lines are appended; wording an editor changed is kept.
 */
function gs_web_app_post_update_parables(array &$sandbox): string {
  return \Drupal\gs_web_app\BibleStudies::install();
}

/**
 * Imports the three prophecy studies with prophecy visuals (Tyre, Cyrus, Nineveh).
 * Each item is imported once; items an editor changed or deleted are left alone and logged.
 */
function gs_web_app_post_update_prophecy_visuals(array &$sandbox): string {
  return \Drupal\gs_web_app\BibleStudies::install();
}

/**
 * Imports the step-through prophecy studies and the Road to Emmaus guide.
 * Each item is imported once; items an editor changed or deleted are left alone and logged.
 */
function gs_web_app_post_update_new_prophecies(array &$sandbox): string {
  return \Drupal\gs_web_app\BibleStudies::install();
}

/**
 * Imports the Noah's Ark and Sodom and Gomorrah archaeology studies.
 * Each item is imported once; items an editor changed or deleted are left alone and logged.
 */
function gs_web_app_post_update_archaeology_studies(array &$sandbox): string {
  return \Drupal\gs_web_app\BibleStudies::install();
}

/**
 * Imports the Secret Rapture? category study cards into gs_wv_bstudy.
 *
 * Idempotent and hash-guarded so editor changes are never overwritten.
 */
function gs_web_app_post_update_secret_rapture(array &$sandbox): string {
  return SecretRapture::install();
}

/**
 * Imports the State of the Dead? category study cards into gs_wv_bstudy.
 *
 * Idempotent and hash-guarded so editor changes are never overwritten.
 */
function gs_web_app_post_update_state_of_dead(array &$sandbox): string {
  return StateOfDead::install();
}

/**
 * Replaces unreadable satellite data images with clear photographs.
 *
 * Only untouched seeded copies change; edited pictures are logged and kept.
 */
function gs_web_app_post_update_clear_satellite_card_pictures(array &$sandbox): string {
  return SeedPictures::refresh();
}
