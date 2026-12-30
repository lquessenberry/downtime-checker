<?php

/**
 * @file
 * Post update functions for gs_web_app.
 */

declare(strict_types=1);

/**
 * Adds the Scripture Connections content type and imports its starting item.
 */
function gs_web_app_post_update_scripture_connections(array &$sandbox): string {
  return \Drupal\gs_web_app\ScriptureConnections::install();
}

/**
 * Refreshes fifteen replaced globalstatus card pictures on earlier-seeded sites.
 *
 * Only untouched copies of the first pictures change; edited ones are logged.
 */
function gs_web_app_post_update_card_picture_swaps(array &$sandbox): string {
  return \Drupal\gs_web_app\SeedPictures::refresh();
}

/**
 * Adds the Bible study card content type (gs_wv_bstudy) and its fields.
 *
 * Exported config only. Missing items are created; existing config is kept.
 * No content is imported.
 */
function gs_web_app_post_update_bible_study_cards_config(array &$sandbox): string {
  return \Drupal\gs_web_app\BibleStudyCardsConfig::installConfig();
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
