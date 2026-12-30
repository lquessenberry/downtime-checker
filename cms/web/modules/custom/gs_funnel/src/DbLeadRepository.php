<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

use Drupal\Core\Database\Connection;

/**
 * Leads in the gs_funnel_lead table (see gs_funnel.install). Private: never in
 * JSON:API, the app export or any view.
 */
final class DbLeadRepository implements LeadRepositoryInterface {

  public const TABLE = 'gs_funnel_lead';

  public function __construct(private readonly Connection $db) {}

  public function findByEmail(string $email): ?array {
    $row = $this->db->select(self::TABLE, 'l')->fields('l')->condition('email', $email)->execute()->fetchAssoc();
    return $row ?: NULL;
  }

  public function findByEmailAndList(string $email, string $list): ?array {
    $q = $this->db->select(self::TABLE, 'l')->fields('l')->condition('email', $email);
    if ($this->db->schema()->fieldExists(self::TABLE, 'list')) {
      $q->condition('list', $list === 'quietearth' ? 'quietearth' : 'globalstatus');
    }
    $row = $q->execute()->fetchAssoc();
    return $row ?: NULL;
  }

  public function get(int $id): ?array {
    $row = $this->db->select(self::TABLE, 'l')->fields('l')->condition('id', $id)->execute()->fetchAssoc();
    return $row ?: NULL;
  }

  public function insert(array $row): int {
    try {
      return (int) $this->db->insert(self::TABLE)->fields($row)->execute();
    }
    catch (\Exception $e) {
      // Two sign-ups for one address at once: the unique index let one in.
      $existing = $this->findByEmailAndList((string) $row['email'], (string) ($row['list'] ?? 'globalstatus'));
      if ($existing) {
        return (int) $existing['id'];
      }
      throw $e;
    }
  }

  public function dueIds(int $now, int $limit, bool $dryRun = FALSE): array {
    $q = $this->db->select(self::TABLE, 'l')->fields('l', ['id'])
      ->condition('status', 'active')
      ->isNotNull('next_send_at')
      ->condition('next_send_at', $now, '<=')
      ->orderBy('next_send_at')
      ->orderBy('id')
      ->range(0, max(1, $limit));
    if ($dryRun) {
      $q->condition('dry_run_step', 3, '<');
    }
    return array_map('intval', $q->execute()->fetchCol());
  }

  public function claim(int $id, int $expectStep, int $now, int $holdUntil): bool {
    $n = $this->db->update(self::TABLE)
      ->fields(['next_send_at' => $holdUntil])
      ->condition('id', $id)
      ->condition('status', 'active')
      ->condition('welcome_step', $expectStep)
      ->condition('next_send_at', $now, '<=')
      ->execute();
    return (int) $n === 1;
  }

  public function markSent(int $id, int $step, int $now, ?int $nextSendAt): void {
    $this->db->update(self::TABLE)->fields([
      'welcome_step' => $step,
      'last_sent_at' => $now,
      'attempts' => 0,
      'next_send_at' => $step >= 3 ? NULL : $nextSendAt,
      'status' => $step >= 3 ? 'done' : 'active',
    ])->condition('id', $id)->execute();
  }

  public function markFailedAttempt(int $id, int $retryAt, bool $giveUp): void {
    $this->db->update(self::TABLE)
      ->expression('attempts', 'attempts + 1')
      ->fields($giveUp ? ['next_send_at' => NULL, 'status' => 'failed'] : ['next_send_at' => $retryAt])
      ->condition('id', $id)->execute();
  }

  public function setStatus(int $id, string $status): void {
    $this->db->update(self::TABLE)->fields(['status' => $status, 'next_send_at' => NULL])->condition('id', $id)->execute();
  }

  public function recordDryRun(int $id, int $step): void {
    $this->db->update(self::TABLE)->fields(['dry_run_step' => $step])->condition('id', $id)->condition('dry_run_step', $step, '<')->execute();
  }

  /**
   * Counts for the settings page and drush: by status, and unsent due.
   *
   * @return array<string, int>
   */
  public function counts(): array {
    $out = ['total' => 0];
    foreach ($this->db->query('SELECT status, COUNT(*) AS n FROM {' . self::TABLE . '} GROUP BY status') as $r) {
      $out[(string) $r->status] = (int) $r->n;
      $out['total'] += (int) $r->n;
    }
    return $out;
  }

}
