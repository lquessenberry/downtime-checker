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

/**
 * Imports the guided salvation study and sixteen more parables.
 */
function gs_web_app_post_update_salvation_and_parables(array &$sandbox): string {
  $result = \Drupal\gs_web_app\BibleStudies::install();
  // Put Luke 13–14 before Luke 15 on the parables timeline, only while every
  // affected line still has its original value, so CMS edits are kept.
  $swap = [
    'phase_6' => ['Journey to Jerusalem · the lost things (Luke 15)', 'Journey to Jerusalem · Luke 13–14'],
    'phase_7' => ['Journey to Jerusalem · Luke 13–14', 'Journey to Jerusalem · the lost things (Luke 15)'],
    'parable_lost_coin' => ['6|judea', '7|judea'],
    'parable_prodigal_son' => ['6|judea', '7|judea'],
    'parable_barren_fig' => ['7|judea', '6|judea'],
    'parable_wedding_seat' => ['7|judea', '6|judea'],
    'parable_great_supper' => ['7|judea', '6|judea'],
  ];
  $field = \Drupal\gs_web_app\BibleStudies::FIELDS['labels'];
  $nodes = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => \Drupal\gs_web_app\BibleStudies::BUNDLE, 'field_wvb_id' => \Drupal\gs_web_app\BibleStudies::WORDING]);
  foreach ($nodes as $node) {
    $text = (string) $node->get($field)->value;
    $labels = \Drupal\gs_web_app\BibleStudies::labels($text);
    foreach ($swap as $k => [$old, $new]) {
      if (($labels[$k] ?? '') !== $old) {
        continue 2;
      }
    }
    $text = preg_replace_callback('/^([ \t]*)([a-z0-9_]+)([ \t]*=[ \t]*)(.+?)([ \t]*)$/mu', static function (array $m) use ($swap): string {
      return isset($swap[$m[2]]) ? $m[1] . $m[2] . $m[3] . $swap[$m[2]][1] . $m[5] : $m[0];
    }, $text);
    $node->set($field, $text);
    $node->save();
  }
  return $result;
}

/**
 * Brings the approved step 7 wording and red-letter marks to the salvation study.
 *
 * A field is replaced only while it still holds the text first imported.
 */
function gs_web_app_post_update_salvation_step_seven(array &$sandbox): string {
  $result = \Drupal\gs_web_app\BibleStudies::install();
  $first = ['meaning' => '1d4a5d473225788d5b1cf7777cae94465961c4717ef86466c1846d7bbb47af38', 'notes' => '311182078413b45a448622349586af73b557ba27744711aaf4d794bb98af95bc'];
  $seed = array_column(\Drupal\gs_web_app\BibleStudies::seed()['studies'], NULL, 'id')['what-must-i-do-to-be-saved'] ?? [];
  $nodes = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => \Drupal\gs_web_app\BibleStudies::BUNDLE, 'field_wvb_id' => 'what-must-i-do-to-be-saved']);
  foreach ($nodes as $node) {
    $dirty = FALSE;
    foreach ($first as $k => $hash) {
      $f = \Drupal\gs_web_app\BibleStudies::FIELDS[$k];
      $now = str_replace("\r\n", "\n", trim((string) $node->get($f)->value));
      if (isset($seed[$k]) && hash('sha256', $now) === $hash) {
        $node->set($f, $seed[$k]);
        $dirty = TRUE;
      }
    }
    if ($dirty) {
      $node->save();
    }
  }
  return $result;
}

/**
 * Frames salvation study step 2 like step 1, so the man on the cliff is not cut off.
 *
 * The stored step is changed only while it still has the old focus, so CMS edits are kept.
 */
function gs_web_app_post_update_salvation_step_two_framing(array &$sandbox): string {
  $nodes = \Drupal::entityTypeManager()->getStorage('node')->loadByProperties(['type' => \Drupal\gs_web_app\BibleStudies::BUNDLE, 'field_wvb_id' => 'what-must-i-do-to-be-saved']);
  $changed = 0;
  foreach ($nodes as $node) {
    if (!$node->hasField('field_wvb_meaning')) {
      continue;
    }
    $text = (string) $node->get('field_wvb_meaning')->value;
    $new = str_replace('image: sentenced-chasm.jpg | focus 55% 40%', 'image: sentenced-chasm.jpg | 42% center', $text);
    if ($new !== $text) {
      $node->set('field_wvb_meaning', $new);
      $node->save();
      $changed++;
    }
  }
  \Drupal\Core\Cache\Cache::invalidateTags(\Drupal\gs_web_app\BibleStudies::tags());
  return $changed ? 'Salvation study step 2 framing matched to step 1.' : 'Salvation study step 2 framing already up to date or edited; nothing changed.';
}

/**
 * Imports eight messianic prophecy studies, two archaeology studies and the
 * guided presentation for the Prophecies Fulfilled by Jesus study.
 */
function gs_web_app_post_update_messianic_and_archaeology(array &$sandbox): string {
  return \Drupal\gs_web_app\BibleStudies::install();
}

/**
 * Adds the History atlas content type and imports its starting items.
 */
function gs_web_app_post_update_history_atlas(array &$sandbox): string {
  return \Drupal\gs_web_app\HistoryAtlas::installBatch($sandbox);
}

/**
 * Imports the remaining history entries, eras and layer settings.
 */
function gs_web_app_post_update_history_atlas_entries(array &$sandbox): string {
  return \Drupal\gs_web_app\HistoryAtlas::installBatch($sandbox);
}

/**
 * Refreshes fifteen replaced globalstatus card pictures on sites seeded earlier.
 *
 * Only untouched copies of the first pictures change; edited ones are logged.
 */
function gs_web_app_post_update_card_picture_swaps(array &$sandbox): string {
  return \Drupal\gs_web_app\WebsiteViewSeeder::refreshPictures();
}

/**
 * Imports new United States history items from the Library of Congress and
 * National Archives batch, and applies the seed revisions to items that were
 * imported earlier unless editors have changed them.
 */
function gs_web_app_post_update_us_history_loc_nara(&$sandbox): string {
  $message = \Drupal\gs_web_app\HistoryAtlas::installBatch($sandbox);
  if (($sandbox['#finished'] ?? 1) >= 1) {
    $message .= ' ' . \Drupal\gs_web_app\HistoryAtlas::applySeedUpdates('us-enrichment-previous.json');
  }
  return $message;
}

/**
 * Moves Library of Congress and National Archives source links out of item
 * text into separate source_url, rights and catalog_id fields in options.
 *
 * Revisions are applied only while an item still matches the hash of the
 * values it was seeded with. Edited items are skipped and logged.
 */
function gs_web_app_post_update_us_history_source_fields(&$sandbox): string {
  $message = \Drupal\gs_web_app\HistoryAtlas::installBatch($sandbox);
  if (($sandbox['#finished'] ?? 1) >= 1) {
    $message .= ' ' . \Drupal\gs_web_app\HistoryAtlas::applySeedUpdates('us-enrichment-previous.json');
    $message .= ' ' . \Drupal\gs_web_app\HistoryAtlas::applySources();
  }
  return $message;
}

/**
 * Imports the Andrew Jackson set and applies its revisions to items that
 * were imported earlier, unless editors have changed them.
 */
function gs_web_app_post_update_us_history_jackson(&$sandbox): string {
  $message = \Drupal\gs_web_app\HistoryAtlas::installBatch($sandbox);
  if (($sandbox['#finished'] ?? 1) >= 1) {
    $message .= ' ' . \Drupal\gs_web_app\HistoryAtlas::applySeedUpdates('us-enrichment-previous.json');
  }
  return $message;
}

/**
 * Imports the Money & Banking in America collection and its entries, and
 * links earlier money and banking items to it, unless editors changed them.
 */
function gs_web_app_post_update_us_history_money_banking(&$sandbox): string {
  $message = \Drupal\gs_web_app\HistoryAtlas::installBatch($sandbox);
  if (($sandbox['#finished'] ?? 1) >= 1) {
    $message .= ' ' . \Drupal\gs_web_app\HistoryAtlas::applySeedUpdates('us-enrichment-previous.json');
  }
  return $message;
}

/**
 * Imports the Mexican-American War, Vietnam milestones, Indian Wars and Gulf
 * War entries, and applies sourced revisions to Korea, Vietnam, Gulf War,
 * Indian Wars, Mexican-American War and document items, unless editors have
 * changed them.
 */
function gs_web_app_post_update_us_history_mexican_korea_vietnam(&$sandbox): string {
  $message = \Drupal\gs_web_app\HistoryAtlas::installBatch($sandbox);
  if (($sandbox['#finished'] ?? 1) >= 1) {
    $message .= ' ' . \Drupal\gs_web_app\HistoryAtlas::applySeedUpdates('us-enrichment-previous.json');
  }
  return $message;
}

/**
 * Applies the United States history revisions and source fields to items that
 * still hold an earlier seeded version, including sites imported from the seed
 * before the first Library of Congress batch. Edited items are skipped and
 * logged.
 */
function gs_web_app_post_update_us_history_seed_hash_repair(&$sandbox): string {
  $message = \Drupal\gs_web_app\HistoryAtlas::applySeedUpdates('us-enrichment-previous.json');
  $message .= ' ' . \Drupal\gs_web_app\HistoryAtlas::applySources();
  return $message;
}

/**
 * Imports the Bible history entries on globalhistory and the Bible-era wars
 * and battles on globalwarhistory. Items already imported are left alone, and
 * items editors have changed are never overwritten.
 */
function gs_web_app_post_update_bible_history_entries(&$sandbox): string {
  return \Drupal\gs_web_app\HistoryAtlas::installBatch($sandbox);
}

/**
 * Changes the globalwarhistory Gulf War dates to Aug 2, 1990 - Feb 28, 1991,
 * matching globalhistory, and starts the entry and the United States dates of
 * involvement in 1990.
 *
 * The change is applied only while the item still matches the hash of the
 * values it was seeded with. Edited items are skipped and logged. Running it
 * again changes nothing.
 */
function gs_web_app_post_update_gulf_war_dates(&$sandbox): string {
  return \Drupal\gs_web_app\HistoryAtlas::applySeedUpdates('gulf-war-previous.json');
}
