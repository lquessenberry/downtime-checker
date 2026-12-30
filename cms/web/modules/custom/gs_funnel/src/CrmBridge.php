<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

/**
 * The slice of the CRM the funnel needs.
 */
interface CrmBridge {

  /**
   * Creates or updates the contact for a consented lead and records a form
   * touchpoint with its UTM values.
   *
   * @param array<string, mixed> $lead
   *   The validated lead (email, persona_slug, source_path, utm_*).
   *
   * @return int|null
   *   The contact node id, or NULL when the CRM is unavailable.
   */
  public function recordLead(array $lead, int $now): ?int;

  public function isUnsubscribed(int $contactNid, string $list = ''): bool;

  /**
   * Absolute one-click unsubscribe URL for a contact, or '' when unknown.
   */
  public function unsubscribeUrl(int $contactNid, string $email, string $siteUrl, string $list = ''): string;

}
