<?php

declare(strict_types=1);

namespace Drupal\gs_privacy;

use Drupal\node\NodeInterface;

/**
 * Which nodes are private records or staff-only pages.
 *
 * Modules map their private bundles to an area (support, crm, billing) with
 * hook_gs_private_bundles(). Each area has its own view and edit
 * permission, so a support agent never sees CRM or billing records. A node of
 * any bundle with field_audience = "staff" is a staff-only page.
 */
final class Privacy {

  /**
   * @return array<string, string>
   *   Area keyed by bundle.
   */
  public static function bundles(): array {
    $out = [];
    foreach (\Drupal::moduleHandler()->invokeAll('gs_private_bundles') as $bundle => $area) {
      $out[(string) $bundle] = (string) $area;
    }
    return $out;
  }

  /**
   * @return string[]
   */
  public static function privateBundles(): array {
    return array_keys(self::bundles());
  }

  public static function area(string $bundle): ?string {
    return self::bundles()[$bundle] ?? NULL;
  }

  public static function isPrivate(NodeInterface $node): bool {
    return self::area($node->bundle()) !== NULL;
  }

  public static function isStaffOnly(NodeInterface $node): bool {
    return $node->hasField('field_audience') && $node->get('field_audience')->value === 'staff';
  }

  /**
   * Same view rule as /node/{nid} for a wiki page loaded by slug or raw SQL.
   *
   * Brand databases often do not contain the control-plane node. In that case
   * a staff audience still requires the staff-page permission.
   */
  public static function canViewWiki(int $nid, ?string $audience = NULL): bool {
    if ($nid > 0) {
      $node = \Drupal::entityTypeManager()->getStorage('node')->load($nid);
      if ($node instanceof NodeInterface) {
        return $node->access('view');
      }
    }
    if (strtolower(trim((string) $audience)) === 'staff') {
      return \Drupal::currentUser()->hasPermission('view gs staff pages');
    }
    return TRUE;
  }

  /**
   * Permission callback: view/edit per area.
   */
  public static function permissions(): array {
    $perms = [];
    foreach (array_unique(array_values(self::bundles())) as $area) {
      $perms["view gs private $area"] = [
        'title' => "View private $area records",
        'description' => 'Personal or commercial data. Give it only to people who need it.',
        'restrict access' => TRUE,
      ];
      $perms["edit gs private $area"] = [
        'title' => "Create and edit private $area records",
        'restrict access' => TRUE,
      ];
    }
    return $perms;
  }

}
