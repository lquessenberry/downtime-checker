<?php

declare(strict_types=1);

namespace Drupal\gs_marketing\Autopilot;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\State\StateInterface;

/**
 * Hands-free content calendar: drafts posts from site data and queues them for approval.
 *
 * It only creates unpublished "Content calendar item" nodes in the "review" stage
 * (the approval queue) or the "idea" stage when a rule blocks them. It never posts,
 * emails or texts anyone. Lee approves by moving an item to "scheduled"; a sender
 * for each channel is a separate, later step that also needs his yes.
 */
final class Drafter {

  public const STATE_LAST_RUN = 'gs_marketing.autopilot_last_run';
  public const STATE_CRON = 'gs_marketing.autopilot_cron';
  private const KEY_PREFIX = 'autopilot-key: ';

  public function __construct(
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly TimeInterface $time,
    private readonly StateInterface $state,
  ) {}

  /**
   * Builds candidate drafts from site data. Nothing is written.
   *
   * @return list<array{key: string, title: string, channel: string, body: string, url: string, source: string}>
   */
  public function candidates(?int $now = NULL): array {
    $now ??= $this->time->getRequestTime();
    $week = $now - 7 * 86400;
    $day = $now - 86400;
    $out = [];
    $fresh = [];

    foreach (['gs_layer' => 'New layer', 'gs_tool_page' => 'New tool', 'gs_wiki_page' => 'New wiki page'] as $type => $label) {
      foreach ($this->recent($type, 'created', $week) as $n) {
        $title = (string) $n->label();
        $url = $n->toUrl('canonical', ['absolute' => TRUE])->toString();
        $fresh[] = '- ' . $label . ': ' . $title;
        $out[] = [
          'key' => $type . ':' . $n->id(),
          'title' => $label . ': ' . $title,
          'channel' => 'x',
          'body' => $this->trimX($label . ' on Global Status: ' . $title . '. Free and open on the live globe. ' . $url),
          'url' => $url,
          'source' => $type . ' ' . $n->id(),
        ];
      }
    }

    foreach ($this->recent('gs_ticker_item', 'changed', $day) as $n) {
      $text = $n->hasField('field_ticker_text') ? trim((string) $n->get('field_ticker_text')->value) : '';
      $text = $text !== '' ? $text : (string) $n->label();
      $kind = $n->hasField('field_ticker_kind') ? (string) $n->get('field_ticker_kind')->value : '';
      $link = $n->hasField('field_ticker_link') && !$n->get('field_ticker_link')->isEmpty() ? (string) $n->get('field_ticker_link')->uri : '';
      $fresh[] = '- Ticker: ' . $text;
      $out[] = [
        'key' => 'ticker:' . $n->id() . ':' . $n->getChangedTime(),
        'title' => ($kind === 'alert' ? 'Breaking: ' : 'Ticker: ') . mb_substr($text, 0, 80),
        'channel' => 'x',
        'body' => $this->trimX(($kind === 'alert' ? 'Now on the globe: ' : '') . $text . ' Source linked on the map. Not an official warning service.' . ($link !== '' && str_starts_with($link, 'http') ? ' ' . $link : '')),
        'url' => $link,
        'source' => 'gs_ticker_item ' . $n->id(),
      ];
    }

    if ($fresh) {
      $iso = gmdate('o-\WW', $now);
      foreach ([BrandRules::GLOBALSTATUS, BrandRules::QUIETEARTH] as $brand) {
        $lines = array_values(array_filter($fresh, static fn (string $l) => BrandRules::brandFor($l) === $brand));
        if (!$lines) {
          continue;
        }
        $out[] = [
          'key' => 'digest:' . $brand . ':' . $iso,
          'title' => 'Weekly digest ' . $iso . ' (' . ($brand === BrandRules::QUIETEARTH ? 'QuietEarth' : 'GlobalStatus') . ')',
          'channel' => 'newsletter',
          'body' => "## This week on the globe\n\n" . implode("\n", array_slice($lines, 0, 20)) . "\n\nEverything here links to its source. Not an official warning service.",
          'url' => '',
          'source' => 'weekly digest',
        ];
      }
    }
    return $out;
  }

  /**
   * Drafts and queues new items. Returns a report.
   *
   * @return array{created: int, queued: int, blocked: int, skipped: int, dry_run: bool, items: list<string>}
   */
  public function run(?int $now = NULL, bool $dryRun = FALSE): array {
    $now ??= $this->time->getRequestTime();
    $report = ['created' => 0, 'queued' => 0, 'blocked' => 0, 'skipped' => 0, 'dry_run' => $dryRun, 'items' => []];
    if (!$this->entityTypeManager->getStorage('node_type')->load('gs_content_item')) {
      $report['items'][] = 'gs_content_item is not installed; nothing to do.';
      return $report;
    }
    $storage = $this->entityTypeManager->getStorage('node');
    $taken = $this->taken($now);
    foreach ($this->candidates($now) as $c) {
      if ($this->exists($c['key'])) {
        $report['skipped']++;
        continue;
      }
      $brand = BrandRules::brandFor($c['title'] . ' ' . $c['body']);
      $persona = BrandRules::personaFor($c['title'] . ' ' . $c['body']);
      $issues = BrandRules::check($c['body'], $brand, $c['channel']);
      $blocked = BrandRules::blocked($issues);
      $slot = BrandRules::nextSlot($c['channel'], $now + 3600, $taken[$c['channel']] ?? []);
      $taken[$c['channel']][] = $slot;
      $notes = self::KEY_PREFIX . $c['key'] . "\nbrand: " . $brand . "\npersona: " . $persona . "\nsource: " . $c['source']
        . "\napproval: needs Lee's approval before any external send (move to scheduled to approve)"
        . ($issues ? "\nrule issues:\n" . implode("\n", array_map(static fn (array $i) => '- [' . $i['level'] . '] ' . $i['message'], $issues)) : '');
      $report['items'][] = ($blocked ? 'BLOCKED ' : 'queued ') . $c['channel'] . ' ' . gmdate('Y-m-d H:i', $slot) . ' UTC: ' . $c['title'];
      $report[$blocked ? 'blocked' : 'queued']++;
      if ($dryRun) {
        continue;
      }
      $values = [
        'type' => 'gs_content_item',
        'title' => '[Autopilot] ' . mb_substr($c['title'], 0, 200),
        'status' => 0,
        'uid' => 1,
        'field_content_channel' => $c['channel'],
        'field_content_stage' => $blocked ? 'idea' : 'review',
        'field_publish_on' => gmdate('Y-m-d\TH:i:s', $slot),
        'field_body_md' => $c['body'],
        'field_notes' => ['value' => $notes, 'format' => 'plain_text'],
      ];
      if ($c['url'] !== '' && str_starts_with($c['url'], 'http')) {
        $values['field_url'] = ['uri' => $c['url']];
      }
      $storage->create($values)->save();
      $report['created']++;
    }
    if (!$dryRun) {
      $this->state->set(self::STATE_LAST_RUN, $now);
    }
    return $report;
  }

  /**
   * Cron entry: off unless the state flag is set; at most once a day.
   */
  public function cron(): ?array {
    if (!$this->state->get(self::STATE_CRON, FALSE)) {
      return NULL;
    }
    $now = $this->time->getRequestTime();
    if ($now - (int) $this->state->get(self::STATE_LAST_RUN, 0) < 86400) {
      return NULL;
    }
    return $this->run($now);
  }

  /**
   * Published nodes of a type whose $field timestamp is after $since.
   */
  private function recent(string $type, string $field, int $since): array {
    if (!$this->entityTypeManager->getStorage('node_type')->load($type)) {
      return [];
    }
    $storage = $this->entityTypeManager->getStorage('node');
    $ids = $storage->getQuery()->accessCheck(FALSE)->condition('type', $type)->condition('status', 1)
      ->condition($field, $since, '>=')->sort($field, 'DESC')->range(0, 25)->execute();
    return $storage->loadMultiple($ids);
  }

  private function exists(string $key): bool {
    return (bool) $this->entityTypeManager->getStorage('node')->getQuery()->accessCheck(FALSE)
      ->condition('type', 'gs_content_item')->condition('field_notes', self::KEY_PREFIX . $key, 'CONTAINS')->range(0, 1)->count()->execute();
  }

  /**
   * Already scheduled slots per channel (not published or dropped).
   *
   * @return array<string, list<int>>
   */
  private function taken(int $now): array {
    $storage = $this->entityTypeManager->getStorage('node');
    $ids = $storage->getQuery()->accessCheck(FALSE)->condition('type', 'gs_content_item')
      ->condition('field_content_stage', ['published', 'dropped'], 'NOT IN')
      ->condition('field_publish_on', gmdate('Y-m-d\TH:i:s', $now), '>=')->execute();
    $out = [];
    foreach ($storage->loadMultiple($ids) as $n) {
      $when = (string) $n->get('field_publish_on')->value;
      if ($when !== '') {
        $out[(string) $n->get('field_content_channel')->value][] = (int) strtotime($when . ' UTC');
      }
    }
    return $out;
  }

  private function trimX(string $text): string {
    return mb_strlen($text) <= BrandRules::X_LIMIT ? $text : rtrim(mb_substr($text, 0, BrandRules::X_LIMIT - 1)) . '…';
  }

}
