<?php

/**
 * @file
 * Hooks provided by gs_privacy.
 */

declare(strict_types=1);

/**
 * Lists node bundles that hold personal or commercial data.
 *
 * Their nodes are hidden from anyone without "view gs private records"
 * (node access and node grants, so lists and searches hide them too). Keep
 * them out of JSON:API and the static export.
 *
 * @return array<string, string>
 *   Area (support, crm, billing) keyed by node bundle.
 */
function hook_gs_private_bundles(): array {
  return ['gs_ticket' => 'support', 'gs_contact' => 'crm'];
}

/**
 * Deletes or anonymizes records past their retention period (runs on cron).
 *
 * @param int $now
 *   Request time.
 *
 * @return array<string, int>
 *   Counts keyed by a short label, for the log.
 */
function hook_gs_privacy_purge(int $now): array {
  return ['tickets anonymized' => 0];
}
