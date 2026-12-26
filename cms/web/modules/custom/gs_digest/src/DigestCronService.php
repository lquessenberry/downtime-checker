<?php

declare(strict_types=1);

namespace Drupal\gs_digest;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Queue\QueueFactory;
use Drupal\Core\State\StateInterface;

/**
 * Cron, retry queue, feature-drop reconciliation, and daily finalization.
 *
 * Strictly idempotent, preserves editorial locks, never deletes nodes, and
 * never sends emails or external messages.
 */
final class DigestCronService {

  public const QUEUE_NAME = 'gs_digest_ingest_retry';
  private const STATE_LAST_CRON = 'gs_digest.last_cron';
  private const STATE_DEAD_LETTER = 'gs_digest.dead_letter';
  private const MAX_ATTEMPTS = 5;

  private const PURE_CHORE_RE = '/^(ci|chore|build|docs|test|refactor)(\(|:)|\b(flyctl|workflow|actions|eslint|gitignore|cache-bust)\b|deploy all 9 sites/i';
  private const PURE_LAYOUT_RE = '/\b(pin card|docked layers|flex-shrink|z-index|button align|ampersand escap|popup target)\b/i';
  private const MEANINGFUL_RE = '/\b(daniel|revelation|patmos|olivet|bethlehem|nativity|jerusalem|exodus|genesis|assyria|babylon|persia|greece|rome|nero|church history|josephus|matthew|smithsonian|ancient dna|heraldry|tribe|migration|prophecy|timeline|parallel|evidence|artifact|historical|covenant|kingdom|war|battle|treaty|empire|bigfoot|sasquatch|sighting|board|skyline|flat[- ]earth|azimuthal|airmap|season|sim|simulation|hurricane|tornado|earthquake|wildfire|tsunami|disease|sdr|mesh|meshtastic|meshcore|ads-b|websdr|aprs|aircraft|maritime|satellite|aurora|radar|outage|power|cable|airport|shipwreck|pyrate\s*radio|radio|camera|webcam|stream|quiz|narration|3d landmark|marker|pin|layer|atlas|dataset|feed|source|hebrew|word study|fulfillment)\b/i';
  private const CONTESTED_RE = '/\b(daniel\s*9:27|antichrist|patmos|sept\.?\s*11,\s*3\s*bc|ancient dna|lost tribes|heraldry|tribulation|prophecy|date comparison|70 weeks|olivet|fulfillment)\b/i';

  public function __construct(
    private readonly Connection $database,
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly DigestStore $store,
    private readonly QueueFactory $queueFactory,
    private readonly StateInterface $state,
    private readonly TimeInterface $time,
  ) {}

  public function enqueueRetry(array $payload, string $reason = ''): void {
    $this->enqueueRaw([
      'kind' => 'payload',
      'payload' => $payload,
      'attempts' => 0,
      'last_error' => $reason,
      'queued_at' => $this->time->getRequestTime(),
    ]);
  }

  public function enqueueReconcileSignal(string $signalId): void {
    if ($signalId === '') {
      return;
    }
    $this->enqueueRaw([
      'kind' => 'reconcile_signal',
      'signal_id' => $signalId,
      'attempts' => 0,
      'queued_at' => $this->time->getRequestTime(),
    ]);
  }

  public function enqueueRaw(array $item): void {
    $this->queueFactory->get(self::QUEUE_NAME)->createItem($item);
  }

  public function recordDeadLetter(array $item, string $error): void {
    $list = $this->state->get(self::STATE_DEAD_LETTER, []);
    if (!is_array($list)) {
      $list = [];
    }
    $sid = $item['signal_id'] ?? ($item['payload']['signal_id'] ?? 'unknown');
    $list[] = [
      'at' => gmdate('c', $this->time->getRequestTime()),
      'signal_id' => (string) $sid,
      'kind' => (string) ($item['kind'] ?? 'payload'),
      'attempts' => (int) ($item['attempts'] ?? self::MAX_ATTEMPTS),
      'error' => mb_substr($error, 0, 300),
    ];
    $this->state->set(self::STATE_DEAD_LETTER, array_slice($list, -50));
    \Drupal::logger('gs_digest')->error('Dead-lettered digest item @sid after max retries: @err', [
      '@sid' => (string) $sid,
      '@err' => $error,
    ]);
  }

  /** @return array<string, mixed> */
  public function runAll(bool $drainQueue = TRUE): array {
    if (!DomainRegistry::isControlPlane()) {
      return ['skipped' => 'not control plane'];
    }
    $started = $this->time->getRequestTime();
    $retries = $drainQueue ? $this->processRetries(25) : ['processed' => 0, 'requeued' => 0, 'dead_lettered' => 0, 'skipped' => 'handled_by_drupal_queue_worker'];
    $reconciled = $this->reconcileFeatureDrops(50);
    $finalized = $this->finalizePastDigests();

    $report = [
      'ran_at' => gmdate('c', $started),
      'ran_at_ct' => $this->nowCentral()->format('Y-m-d H:i:s T'),
      'today_ct' => $this->nowCentral()->format('Y-m-d'),
      'retries' => $retries,
      'reconciled' => $reconciled,
      'finalized' => $finalized,
      'queue_depth' => (int) $this->queueFactory->get(self::QUEUE_NAME)->numberOfItems(),
    ];
    $this->state->set(self::STATE_LAST_CRON, $report);
    \Drupal::logger('gs_digest')->info('Digest cron: reconciled=@rec skipped=@skip finalized=@fin queue=@q', [
      '@rec' => $reconciled['ingested'],
      '@skip' => $reconciled['skipped_chore'],
      '@fin' => $finalized['count'],
      '@q' => $report['queue_depth'],
    ]);
    return $report;
  }

  /** @return array{processed: int, requeued: int, dead_lettered: int} */
  public function processRetries(int $max = 25): array {
    $queue = $this->queueFactory->get(self::QUEUE_NAME);
    $processed = 0;
    $requeued = 0;
    $dead = 0;
    for ($i = 0; $i < $max; $i++) {
      $item = $queue->claimItem(60);
      if (!$item) {
        break;
      }
      $data = is_array($item->data) ? $item->data : [];
      $attempts = (int) ($data['attempts'] ?? 0) + 1;
      try {
        if (($data['kind'] ?? 'payload') === 'reconcile_signal') {
          $this->reconcileSingleSignal((string) ($data['signal_id'] ?? ''));
        }
        elseif (is_array($data['payload'] ?? NULL)) {
          $this->store->ingestUpdate($data['payload']);
        }
        $queue->deleteItem($item);
        $processed++;
      }
      catch (\Throwable $e) {
        $queue->deleteItem($item);
        if ($attempts < self::MAX_ATTEMPTS) {
          $data['attempts'] = $attempts;
          $data['last_error'] = $e->getMessage();
          $queue->createItem($data);
          $requeued++;
        }
        else {
          $this->recordDeadLetter($data, $e->getMessage());
          $dead++;
        }
      }
    }
    return ['processed' => $processed, 'requeued' => $requeued, 'dead_lettered' => $dead];
  }

  public function reconcileSingleSignal(string $signalId): string {
    if ($signalId === '' || !$this->database->schema()->tableExists('gs_feature_drop')) {
      return 'missing_table';
    }
    $row = $this->database->select('gs_feature_drop', 'f')
      ->fields('f')
      ->condition('signal_id', $signalId)
      ->range(0, 1)
      ->execute()
      ->fetchAssoc();
    if (!$row) {
      return 'not_found';
    }
    return $this->reconcileRow($row);
  }

  /** @return array{scanned: int, ingested: int, already_present: int, skipped_chore: int, errors: list<string>} */
  public function reconcileFeatureDrops(int $max = 50): array {
    $out = ['scanned' => 0, 'ingested' => 0, 'already_present' => 0, 'skipped_chore' => 0, 'errors' => []];
    if (!$this->database->schema()->tableExists('gs_feature_drop')) {
      return $out;
    }
    $rows = $this->database->select('gs_feature_drop', 'f')
      ->fields('f')
      ->orderBy('id', 'ASC')
      ->range(0, max(1, min(200, $max * 4)))
      ->execute()
      ->fetchAll(\PDO::FETCH_ASSOC);

    foreach ($rows as $row) {
      if ($out['ingested'] >= $max) {
        break;
      }
      $out['scanned']++;
      try {
        $res = $this->reconcileRow($row);
        if ($res === 'ingested') {
          $out['ingested']++;
        }
        elseif ($res === 'already_present') {
          $out['already_present']++;
        }
        else {
          $out['skipped_chore']++;
        }
      }
      catch (\Throwable $e) {
        $out['errors'][] = ($row['signal_id'] ?? '?') . ': ' . $e->getMessage();
      }
    }
    return $out;
  }

  private function reconcileRow(array $row): string {
    $signalId = trim((string) ($row['signal_id'] ?? ''));
    $sha = trim((string) ($row['sha'] ?? ''));
    if ($signalId === '' && $sha === '') {
      return 'skipped';
    }
    if ($this->entryExists($signalId, $sha)) {
      return 'already_present';
    }

    $payload = json_decode((string) ($row['payload'] ?? ''), TRUE);
    $payload = is_array($payload) ? $payload : [];
    $title = trim((string) ($row['title'] ?? ($payload['title'] ?? '')));
    $subject = trim((string) ($payload['subject'] ?? $title));
    $kind = trim((string) ($row['kind'] ?? ($payload['kind'] ?? 'content_update')));
    $layersAdded = is_array($payload['layers']['added'] ?? NULL) ? $payload['layers']['added'] : [];

    // Filter only pure chores/CI/layout fixes; keep meaningful content updates even if kind === 'ui_ux'!
    if (!$layersAdded && (preg_match(self::PURE_CHORE_RE, $title . ' ' . $subject) || preg_match(self::PURE_LAYOUT_RE, $title . ' ' . $subject))) {
      return 'skipped_chore';
    }
    if (!$layersAdded && $kind === 'ui_ux' && !preg_match(self::MEANINGFUL_RE, $title . ' ' . $subject)) {
      return 'skipped_chore';
    }

    $appsRaw = $payload['apps'] ?? explode(',', (string) ($row['apps'] ?? ''));
    $apps = [];
    foreach ((array) $appsRaw as $d) {
      $d = strtolower(trim((string) $d));
      if (DomainRegistry::isValidDomain($d)) {
        $apps[] = $d;
      }
    }
    if (!$apps) {
      return 'skipped_chore';
    }
    $apps = array_values(array_unique($apps));
    $committedAt = (string) ($row['committed_at'] ?? ($payload['committed_at'] ?? gmdate('c', (int) ($row['received'] ?? $this->time->getRequestTime()))));
    $pr = isset($row['pr']) && is_numeric($row['pr']) ? (int) $row['pr'] : NULL;
    $layerKeys = [];
    $wiki = [];
    foreach ($layersAdded as $l) {
      if (!is_array($l)) {
        continue;
      }
      $name = trim((string) ($l['name'] ?? ''));
      $id = trim((string) ($l['id'] ?? ''));
      if ($id !== '') {
        $layerKeys[] = 'x:' . $id;
      }
      if ($name !== '') {
        $wiki[] = [
          'slug' => DomainRegistry::slugify($name),
          'label' => $name,
          'entry_type' => 'layer',
          'body' => sprintf('%s is a map layer added in %s (%s).', $name, $pr ? ('PR #' . $pr) : substr($sha, 0, 8), $this->toCentralDate($committedAt)),
          'layer_keys' => $id !== '' ? ['x:' . $id] : [],
          'pin_refs' => [$name],
        ];
      }
    }

    $framing = preg_match(self::CONTESTED_RE, $title . ' ' . $subject)
      ? 'Describes what the app displays rather than asserting a doctrinal or settled scholarly stance.'
      : '';
    $summary = $layersAdded
      ? ('Adds ' . count($layersAdded) . ' layer' . (count($layersAdded) === 1 ? '' : 's') . ': ' . implode(', ', array_slice(array_filter(array_column($layersAdded, 'name')), 0, 8)) . '.')
      : ($title . '.');
    if ($framing !== '') {
      $summary .= ' This summary reports what the app displays without declaring a doctrinal or settled scholarly stance.';
    }

    $links = [];
    foreach ($apps as $d) {
      $gl = DomainRegistry::buildGlobeLink($d, NULL, NULL, NULL, array_slice($layerKeys, 0, 4));
      $links[] = ['uri' => $gl['url'], 'title' => $gl['label']];
    }

    $digestPayload = [
      'signal_id' => $signalId !== '' ? $signalId : ('gh:' . $sha),
      'sha' => $sha,
      'pr' => $pr,
      'committed_at' => $committedAt,
      'digest_date' => $this->toCentralDate($committedAt),
      'apps' => $apps,
      'kind' => $kind !== '' ? $kind : 'content_update',
      'title' => $title,
      'summary' => $summary,
      'framing_note' => $framing,
      'layer_keys' => array_slice($layerKeys, 0, 12),
      'globe_links' => $links,
      'source_url' => $sha !== '' ? ('https://github.com/lquessenberry/downtime-checker/commit/' . $sha) : '',
      'wiki_entries' => $wiki,
    ];
    $res = $this->store->ingestUpdate($digestPayload);
    return in_array($res['result'] ?? '', ['created', 'updated', 'preserved_locked'], TRUE) ? 'ingested' : 'skipped_chore';
  }

  private function entryExists(string $signalId, string $sha): bool {
    if ($signalId !== '') {
      $c = (int) $this->database->query(
        'SELECT COUNT(*) FROM {node__field_signal_id} WHERE bundle = :b AND field_signal_id_value = :s',
        [':b' => 'gs_digest_entry', ':s' => $signalId]
      )->fetchField();
      if ($c > 0) {
        return TRUE;
      }
    }
    if (strlen($sha) >= 8) {
      $c = (int) $this->database->query(
        'SELECT COUNT(*) FROM {node__field_signal_id} WHERE bundle = :b AND field_signal_id_value LIKE :p',
        [':b' => 'gs_digest_entry', ':p' => 'gh:' . $this->database->escapeLike(substr($sha, 0, 8)) . '%']
      )->fetchField();
      if ($c > 0) {
        return TRUE;
      }
    }
    return FALSE;
  }

  /** @return array{count: int, slugs: list<string>, today_ct: string} */
  public function finalizePastDigests(): array {
    $today = $this->nowCentral()->format('Y-m-d');
    $nids = $this->database->query(
      "SELECT n.nid
       FROM {node_field_data} n
       INNER JOIN {node__field_digest_date} dd ON dd.entity_id = n.nid
       INNER JOIN {node__field_publication_state} ps ON ps.entity_id = n.nid
       LEFT JOIN {node__field_editorial_locked} lk ON lk.entity_id = n.nid
       WHERE n.type = 'gs_news_digest'
         AND dd.field_digest_date_value < :today
         AND ps.field_publication_state_value = 'staging_backlog'
         AND COALESCE(lk.field_editorial_locked_value, 0) = 0
       ORDER BY dd.field_digest_date_value ASC",
      [':today' => $today]
    )->fetchCol();

    $slugs = [];
    if ($nids) {
      $storage = $this->entityTypeManager->getStorage('node');
      foreach ($storage->loadMultiple($nids) as $node) {
        $node->set('field_publication_state', 'finalized');
        $node->save();
        $slugs[] = (string) $node->get('field_machine_name')->value;
      }
    }
    return ['count' => count($slugs), 'slugs' => $slugs, 'today_ct' => $today];
  }

  /** @return array<string, mixed> */
  public function status(): array {
    $states = [];
    try {
      foreach ($this->database->query(
        "SELECT COALESCE(ps.field_publication_state_value, 'unknown') s, COUNT(*) c
         FROM {node_field_data} n
         LEFT JOIN {node__field_publication_state} ps ON ps.entity_id = n.nid
         WHERE n.type = 'gs_news_digest' AND n.status = 1
         GROUP BY s"
      )->fetchAll() as $r) {
        $states[$r->s] = (int) $r->c;
      }
    }
    catch (\Throwable) {
    }
    $fdTotal = 0;
    $fdMissing = 0;
    if ($this->database->schema()->tableExists('gs_feature_drop')) {
      $rows = $this->database->select('gs_feature_drop', 'f')->fields('f', ['signal_id', 'sha'])->execute()->fetchAll(\PDO::FETCH_ASSOC);
      $fdTotal = count($rows);
      foreach ($rows as $r) {
        if (!$this->entryExists((string) ($r['signal_id'] ?? ''), (string) ($r['sha'] ?? ''))) {
          $fdMissing++;
        }
      }
    }
    return [
      'today_ct' => $this->nowCentral()->format('Y-m-d'),
      'now_ct' => $this->nowCentral()->format('Y-m-d H:i:s T'),
      'queue_depth' => (int) $this->queueFactory->get(self::QUEUE_NAME)->numberOfItems(),
      'digest_states' => $states,
      'feature_drops_total' => $fdTotal,
      'feature_drops_without_digest_entry' => $fdMissing,
      'last_cron' => $this->state->get(self::STATE_LAST_CRON, NULL),
      'dead_letter_count' => count((array) $this->state->get(self::STATE_DEAD_LETTER, [])),
    ];
  }

  private function nowCentral(): \DateTimeImmutable {
    return (new \DateTimeImmutable('@' . $this->time->getRequestTime()))->setTimezone(new \DateTimeZone('America/Chicago'));
  }

  private function toCentralDate(string $iso): string {
    try {
      return (new \DateTimeImmutable($iso))->setTimezone(new \DateTimeZone('America/Chicago'))->format('Y-m-d');
    }
    catch (\Throwable) {
      return $this->nowCentral()->format('Y-m-d');
    }
  }

}
