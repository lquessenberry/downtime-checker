<?php

/**
 * @file
 * Idempotent import of the support wiki articles into gs_kb_article nodes.
 *
 * Run with Drush from the Drupal root, for example:
 *   drush php:script /path/to/docs/support-wiki/import-support-wiki.php
 *
 * - Matches existing articles by field_machine_name (the /help/{slug} slug).
 * - Creates missing articles and updates changed ones; unchanged ones are left alone.
 * - Never touches "plans-and-billing" or any article not listed in articles.json.
 * - Never deletes or unpublishes anything.
 * - Set GS_SUPPORT_WIKI_DRY_RUN=1 to report what would change without saving.
 * - Set GS_SUPPORT_WIKI_JSON to use a different articles file.
 */

declare(strict_types=1);

use Drupal\node\Entity\Node;

$file = getenv('GS_SUPPORT_WIKI_JSON') ?: __DIR__ . '/articles.json';
$dry = (bool) getenv('GS_SUPPORT_WIKI_DRY_RUN');
$protected = ['plans-and-billing'];

$data = json_decode((string) file_get_contents($file), TRUE);
if (!is_array($data) || empty($data['items']) || !is_array($data['items'])) {
  throw new \RuntimeException("No items in $file");
}

$storage = \Drupal::entityTypeManager()->getStorage('node');
$created = $updated = $unchanged = $skipped = 0;

foreach ($data['items'] as $item) {
  $slug = (string) ($item['id'] ?? '');
  if ($slug === '' || in_array($slug, $protected, TRUE)) {
    $skipped++;
    continue;
  }
  $values = [
    'title' => (string) $item['label'],
    'field_body_md' => (string) $item['body'],
    'field_kb_category' => (string) ($item['category'] ?? 'getting-started'),
    'field_audience' => (string) ($item['audience'] ?? 'public'),
    'field_weight' => (int) ($item['weight'] ?? 0),
  ];

  $ids = $storage->getQuery()->accessCheck(FALSE)
    ->condition('type', 'gs_kb_article')
    ->condition('field_machine_name', $slug)
    ->range(0, 1)->execute();

  if (!$ids) {
    print ($dry ? 'WOULD CREATE ' : 'CREATE ') . $slug . "\n";
    if (!$dry) {
      $node = Node::create(['type' => 'gs_kb_article', 'status' => 1, 'field_machine_name' => $slug] + $values);
      $node->save();
    }
    $created++;
    continue;
  }

  $node = $storage->load(reset($ids));
  $changed = FALSE;
  foreach ($values as $field => $value) {
    $current = $field === 'title' ? (string) $node->label() : (string) $node->get($field)->value;
    if ($current !== (string) $value) {
      $node->set($field, $value);
      $changed = TRUE;
    }
  }
  if (!$node->isPublished()) {
    $node->setPublished();
    $changed = TRUE;
  }
  if ($changed) {
    print ($dry ? 'WOULD UPDATE ' : 'UPDATE ') . $slug . "\n";
    if (!$dry) {
      $node->save();
    }
    $updated++;
  }
  else {
    print 'UNCHANGED ' . $slug . "\n";
    $unchanged++;
  }
}

print sprintf("%screated=%d updated=%d unchanged=%d skipped=%d\n", $dry ? 'DRY RUN ' : '', $created, $updated, $unchanged, $skipped);
