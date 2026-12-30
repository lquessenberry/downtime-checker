<?php

/**
 * @file
 * Post update functions for gs_web_app.
 */

declare(strict_types=1);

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
  return \Drupal\gs_web_app\ScriptureConnections::install();
}
