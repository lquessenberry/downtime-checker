<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

/**
 * Storage for captured leads and their welcome-sequence state.
 *
 * A lead row: id, email, persona_slug, source_path, utm_source, utm_medium,
 * utm_campaign, consented_at, created, welcome_step (emails sent, 0 to 3),
 * next_send_at (NULL when nothing is due), last_sent_at, attempts,
 * dry_run_step, crm_nid, status (active, done, failed, unsubscribed,
 * suppressed).
 */
interface LeadRepositoryInterface {

  /**
   * @return array<string, mixed>|null
   */
  public function findByEmail(string $email): ?array;

  /**
   * One row per address per brand list.
   *
   * @return array<string, mixed>|null
   */
  public function findByEmailAndList(string $email, string $list): ?array;

  /**
   * @return array<string, mixed>|null
   */
  public function get(int $id): ?array;

  /**
   * @param array<string, mixed> $row
   */
  public function insert(array $row): int;

  /**
   * @return list<int>
   *   Active leads whose next email is due, oldest first. With $dryRun, leads
   *   whose three emails were all previewed are left out.
   */
  public function dueIds(int $now, int $limit, bool $dryRun = FALSE): array;

  /**
   * Atomically takes the lead for sending: succeeds for one caller only.
   * It pushes next_send_at to $holdUntil so a crash retries later.
   */
  public function claim(int $id, int $expectStep, int $now, int $holdUntil): bool;

  public function markSent(int $id, int $step, int $now, ?int $nextSendAt): void;

  public function markFailedAttempt(int $id, int $retryAt, bool $giveUp): void;

  public function setStatus(int $id, string $status): void;

  public function recordDryRun(int $id, int $step): void;

}
