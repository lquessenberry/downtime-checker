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
 * Adds the Bible study card content type and imports its starting studies.
 */
function gs_web_app_post_update_bible_studies(array &$sandbox): string {
  return \Drupal\gs_web_app\BibleStudies::install();
}
