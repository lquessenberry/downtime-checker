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

/**
 * Puts the Fall of Nineveh study timeline in chronological order (401 BC before AD 1989–1990)
 * and labels the excavation date as AD so it is not read as BC.
 *
 * Only swaps the two steps when the stored timeline still has them in the old order,
 * so later CMS edits are kept.
 */
function gs_web_app_post_update_nineveh_timeline_order(array &$sandbox): string {
  $nodes = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => \Drupal\gs_web_app\BibleStudies::BUNDLE, 'field_wvb_id' => 'bp-fall-of-nineveh']);
  $changed = 0;
  foreach ($nodes as $node) {
    if (!$node->hasField('field_wvb_timeline')) {
      continue;
    }
    $text = (string) $node->get('field_wvb_timeline')->value;
    $parts = preg_split('/(?=^## )/m', $text);
    $a = $b = NULL;
    foreach ($parts as $i => $p) {
      if (str_starts_with($p, '## 1989') || str_starts_with($p, '## AD 1989')) { $a = $i; }
      if (str_starts_with($p, '## 401 BC')) { $b = $i; }
    }
    $dirty = FALSE;
    if ($a !== NULL && $b !== NULL && $a < $b) {
      [$parts[$a], $parts[$b]] = [$parts[$b], $parts[$a]];
      $dirty = TRUE;
    }
    foreach ($parts as $i => $p) {
      if (str_starts_with($p, '## 1989')) {
        $parts[$i] = '## AD ' . substr($p, 3);
        $dirty = TRUE;
      }
      if ($i > 0 && !str_ends_with($parts[$i - 1], "\n\n")) {
        $parts[$i - 1] = rtrim($parts[$i - 1], "\n") . "\n\n";
        $dirty = TRUE;
      }
    }
    if ($dirty) {
      $node->set('field_wvb_timeline', implode('', $parts));
      $node->save();
      $changed++;
    }
  }
  return $changed ? 'Fall of Nineveh timeline reordered chronologically.' : 'Fall of Nineveh timeline already in order; nothing changed.';
}
