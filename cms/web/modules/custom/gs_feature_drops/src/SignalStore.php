<?php

declare(strict_types=1);

namespace Drupal\gs_feature_drops;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\State\StateInterface;

/**
 * Stores feature-drop signals idempotently and queues marketing drafts.
 *
 * Drafts are unpublished "Content calendar item" nodes in the review stage (or
 * "idea" when a guardrail blocks them). Nothing is ever posted or sent.
 */
final class SignalStore {

  public const KEY_PREFIX = 'feature-drop-key: ';

  public function __construct(
    private readonly Connection $database,
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly TimeInterface $time,
    private readonly StateInterface $state,
  ) {}

  /**
   * Reads a shared secret: env var first, then a file on the private volume.
   */
  public static function secret(string $envName, string $fileName): string {
    $env = getenv($envName);
    if (is_string($env) && trim($env) !== '') {
      return trim($env);
    }
    $private = getenv('DRUPAL_PRIVATE_PATH') ?: '/data/private';
    $file = rtrim($private, '/') . '/' . $fileName;
    if (is_readable($file)) {
      return trim((string) file_get_contents($file));
    }
    return '';
  }

  /**
   * Verifies "sha256=<hex>" HMAC header against the raw body.
   */
  public static function verifyHmac(string $body, string $header, string $secret): bool {
    if ($secret === '' || $header === '') {
      return FALSE;
    }
    $expected = 'sha256=' . hash_hmac('sha256', $body, $secret);
    return hash_equals($expected, trim($header));
  }

  public function exists(string $signalId): bool {
    return (bool) $this->database->select('gs_feature_drop', 'f')
      ->condition('signal_id', $signalId)
      ->countQuery()->execute()->fetchField();
  }

  /**
   * Stores one signal. Returns [result, row] where result is stored|duplicate|updated.
   */
  public function store(array $sig, string $source): array {
    $signalId = (string) ($sig['signal_id'] ?? '');
    $issues = Guardrails::checkSignal($sig);
    $clientIssues = is_array($sig['guardrails']['issues'] ?? NULL) ? $sig['guardrails']['issues'] : [];
    $sig['server_guardrails'] = ['ok' => !Guardrails::blocked($issues), 'issues' => $issues];
    $blocked = Guardrails::blocked($issues) || Guardrails::blocked($clientIssues);
    $review = $blocked ? 'blocked_by_guardrails' : (($issues || $clientIssues) ? 'needs_review' : 'draft');
    $sig['review_state'] = $review;
    $sig['status'] = 'draft';

    $fields = [
      'sha' => substr((string) ($sig['sha'] ?? ''), 0, 64),
      'pr' => isset($sig['pr']) && is_numeric($sig['pr']) ? (int) $sig['pr'] : NULL,
      'event' => substr((string) ($sig['event'] ?? 'commit'), 0, 32),
      'source' => substr($source, 0, 32),
      'kind' => substr((string) ($sig['kind'] ?? ''), 0, 32),
      'marketable' => !empty($sig['marketable']) ? 1 : 0,
      'title' => mb_substr((string) ($sig['title'] ?? ''), 0, 512),
      'apps' => mb_substr(implode(', ', array_map('strval', is_array($sig['apps'] ?? NULL) ? $sig['apps'] : [])), 0, 512),
      'brand' => substr((string) ($sig['brand'] ?? ''), 0, 32),
      'placement' => substr((string) ($sig['placement'] ?? ''), 0, 64),
      'review_state' => $review,
      'committed_at' => substr((string) ($sig['committed_at'] ?? ''), 0, 40),
      'payload' => json_encode($sig, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
    ];

    if ($this->exists($signalId)) {
      $row = $this->database->select('gs_feature_drop', 'f')->fields('f')->condition('signal_id', $signalId)->execute()->fetchAssoc();
      // A GitHub webhook placeholder can be upgraded by the full CLI signal.
      if (($row['kind'] ?? '') === 'pending_classification' && ($fields['kind'] !== 'pending_classification')) {
        $nids = $this->queueDrafts($sig, $blocked);
        $fields['draft_nids'] = implode(',', $nids);
        $this->database->update('gs_feature_drop')->fields($fields)->condition('signal_id', $signalId)->execute();
        return ['updated', $fields + ['signal_id' => $signalId, 'draft_nids' => $fields['draft_nids']]];
      }
      return ['duplicate', $row];
    }

    $nids = $this->queueDrafts($sig, $blocked);
    $fields['draft_nids'] = implode(',', $nids);
    $fields['received'] = $this->time->getRequestTime();
    $fields['signal_id'] = $signalId;
    $this->database->insert('gs_feature_drop')->fields($fields)->execute();
    return ['stored', $fields];
  }

  /**
   * Queues draft content calendar items for marketable signals.
   *
   * @return int[]
   */
  private function queueDrafts(array $sig, bool $blocked): array {
    if (empty($sig['marketable']) || !$this->entityTypeManager->hasDefinition('node')) {
      return [];
    }
    $types = $this->entityTypeManager->getStorage('node_type')->loadMultiple();
    if (!isset($types['gs_content_item'])) {
      return [];
    }
    $storage = $this->entityTypeManager->getStorage('node');
    $key = self::KEY_PREFIX . $sig['signal_id'];
    $existing = $storage->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_content_item')
      ->condition('field_notes', $key, 'STARTS_WITH')
      ->execute();
    if ($existing) {
      return array_map('intval', array_values($existing));
    }
    $drafts = is_array($sig['drafts'] ?? NULL) ? $sig['drafts'] : [];
    $apps = implode(', ', array_map('strval', is_array($sig['apps'] ?? NULL) ? $sig['apps'] : []));
    $issues = $sig['server_guardrails']['issues'] ?? [];
    $notes = $key . "\nbrand: " . ($sig['brand'] ?? '') . "\nplacement: " . ($sig['placement'] ?? '')
      . "\napps: " . $apps . "\nsha: " . ($sig['sha'] ?? '') . (!empty($sig['pr']) ? "\npr: #" . $sig['pr'] : '')
      . "\napproval: needs Lee's approval before any external send (move to scheduled to approve)"
      . ($issues ? "\nrule issues:\n" . implode("\n", array_map(static fn (array $i) => '- [' . ($i['level'] ?? '') . '] ' . ($i['field'] ?? '') . ': ' . ($i['message'] ?? ''), $issues)) : '');
    $url = !empty($sig['apps'][0]) && isset(Guardrails::APPS[$sig['apps'][0]]) ? 'https://' . $sig['apps'][0] . '/' : '';
    $nids = [];
    foreach (['x' => (string) ($drafts['social_x'] ?? ''), 'newsletter' => (string) ($drafts['email_bullet'] ?? '')] as $channel => $body) {
      if ($body === '') {
        continue;
      }
      $values = [
        'type' => 'gs_content_item',
        'title' => mb_substr('[Feature drop] ' . (string) ($sig['title'] ?? $sig['signal_id']), 0, 250),
        'status' => 0,
        'uid' => 1,
        'field_content_channel' => $channel,
        'field_content_stage' => $blocked ? 'idea' : 'review',
        'field_body_md' => $body,
        'field_notes' => ['value' => $notes . "\nchannel: " . $channel, 'format' => 'plain_text'],
      ];
      if ($url !== '') {
        $values['field_url'] = ['uri' => $url];
      }
      $node = $storage->create($values);
      $node->save();
      $nids[] = (int) $node->id();
    }
    return $nids;
  }

  /**
   * Lists signals, newest first.
   */
  public function list(int $limit = 200, bool $marketableOnly = FALSE): array {
    $q = $this->database->select('gs_feature_drop', 'f')->fields('f')->orderBy('id', 'DESC')->range(0, $limit);
    if ($marketableOnly) {
      $q->condition('marketable', 1);
    }
    return $q->execute()->fetchAll(\PDO::FETCH_ASSOC);
  }

  public function counts(): array {
    $rows = $this->database->query('SELECT kind, marketable, review_state, COUNT(*) AS n FROM {gs_feature_drop} GROUP BY kind, marketable, review_state')->fetchAll(\PDO::FETCH_ASSOC);
    return $rows;
  }

}
