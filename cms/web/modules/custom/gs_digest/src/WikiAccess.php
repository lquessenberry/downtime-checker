<?php

declare(strict_types=1);

namespace Drupal\gs_digest;

use Drupal\node\NodeInterface;

/**
 * Wiki view checks that work even when gs_privacy is not enabled.
 *
 * Staff pages fail closed. A missing privacy module never makes a staff page
 * public. Administrators keep the same access they have on /node/{nid}.
 */
final class WikiAccess {

  /**
   * @param array<string, mixed> $page
   */
  public static function canView(array $page): bool {
    $nid = (int) ($page['nid'] ?? 0);
    $audience = strtolower(trim((string) ($page['audience'] ?? '')));
    $slug = (string) ($page['slug'] ?? '');
    if ($nid > 0) {
      try {
        $node = \Drupal::entityTypeManager()->getStorage('node')->load($nid);
      }
      catch (\Throwable) {
        $node = NULL;
      }
      if ($node instanceof NodeInterface && $node->bundle() === 'gs_wiki_page') {
        $nodeSlug = $node->hasField('field_machine_name') ? (string) $node->get('field_machine_name')->value : '';
        if ($slug === '' || $nodeSlug === '' || $nodeSlug === $slug) {
          if (\Drupal::moduleHandler()->moduleExists('gs_privacy')) {
            return $node->access('view');
          }
          if ($node->hasField('field_audience') && (string) $node->get('field_audience')->value === 'staff') {
            return self::staffAllowed();
          }
          return $node->isPublished() && $node->access('view');
        }
      }
    }
    if ($audience === 'staff') {
      return self::staffAllowed();
    }
    return TRUE;
  }

  public static function staffAllowed(): bool {
    $account = \Drupal::currentUser();
    if ((int) $account->id() === 1) {
      return TRUE;
    }
    return $account->hasPermission('view gs staff pages')
      || $account->hasPermission('bypass node access')
      || $account->hasPermission('administer nodes');
  }

}
