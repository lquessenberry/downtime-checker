<?php

/**
 * @file
 * Links data sources and providers to License terms, only where empty.
 *
 * Matches the free-text license note (sources) or terms (providers) against
 * the aliases in gs_wiring/seed/licenses.json; the longest alias wins. Never
 * replaces a license an editor picked. Prints what it linked and what it
 * could not match (those keep their note and need a person).
 *
 * Usage: drush php:script scripts/drush/link-licenses.php [--dry]
 */

declare(strict_types=1);

$dry = in_array('--dry', $extra ?? [], TRUE);
$seed = \Drupal::service('extension.list.module')->getPath('gs_wiring') . '/seed/licenses.json';
$licenses = json_decode((string) file_get_contents($seed), TRUE)['items'] ?? [];
$terms = \Drupal::entityTypeManager()->getStorage('taxonomy_term');
$tid = [];
foreach ($terms->loadByProperties(['vid' => 'gs_license']) as $t) {
  $tid[$t->get('field_machine_name')->value] = $t->id();
}
$aliases = [];
foreach ($licenses as $l) {
  foreach (array_merge([$l['id'], strtolower($l['label'])], $l['aliases']) as $a) {
    if (isset($tid[$l['id']])) {
      $aliases[strtolower($a)] = $tid[$l['id']];
    }
  }
}
uksort($aliases, static fn ($a, $b) => strlen($b) <=> strlen($a));
$nodes = \Drupal::entityTypeManager()->getStorage('node');
$linked = 0;
$unmatched = [];
foreach (['gs_data_source' => 'field_license_note', 'gs_provider' => 'field_terms'] as $bundle => $note_field) {
  $ids = $nodes->getQuery()->accessCheck(FALSE)->condition('type', $bundle)->notExists('field_license')->execute();
  foreach ($nodes->loadMultiple($ids) as $n) {
    $note = strtolower(trim((string) ($n->hasField($note_field) ? $n->get($note_field)->value : '')));
    if ($note === '') {
      continue;
    }
    $hit = NULL;
    foreach ($aliases as $a => $t) {
      if ($a !== '' && str_contains($note, $a)) {
        $hit = $t;
        break;
      }
    }
    if (!$hit) {
      $unmatched[$note] = ($unmatched[$note] ?? 0) + 1;
      continue;
    }
    $linked++;
    if (!$dry) {
      $n->set('field_license', $hit);
      $n->setNewRevision(TRUE);
      $n->setRevisionLogMessage('License linked from the license note (link-licenses.php).');
      $n->save();
    }
  }
}
arsort($unmatched);
printf("licenses: %d linked%s, %d distinct notes unmatched\n", $linked, $dry ? ' (dry run)' : '', count($unmatched));
foreach (array_slice($unmatched, 0, 15, TRUE) as $note => $n) {
  printf("  unmatched x%d: %s\n", $n, mb_substr($note, 0, 80));
}
