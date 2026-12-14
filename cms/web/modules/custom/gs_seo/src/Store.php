<?php

declare(strict_types=1);

namespace Drupal\gs_seo;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Database\Connection;

/**
 * Table access for gs_seo.
 */
class Store {

  public function __construct(
    private readonly Connection $db,
    private readonly TimeInterface $time,
  ) {}

  public function db(): Connection {
    return $this->db;
  }

  public function metric(string $day, string $metric, string $dimension, ?float $value, string $source): void {
    if ($value === NULL) {
      return;
    }
    $this->db->merge('gs_seo_metric')
      ->keys(['day' => $day, 'metric' => $metric, 'dimension' => mb_substr($dimension, 0, 190)])
      ->fields(['value' => $value, 'source' => $source])
      ->execute();
  }

  /**
   * @param array<string, mixed> $row
   */
  public function saveKeyword(string $list, array $row): void {
    $now = $this->time->getRequestTime();
    $fields = array_intersect_key($row, array_flip(['seed', 'sources', 'intent', 'difficulty', 'confidence', 'demand', 'demand_source', 'gsc_clicks', 'gsc_impressions', 'gsc_position', 'cpc_low', 'cpc_high', 'competition', 'persona']));
    if (is_array($fields['sources'] ?? NULL)) {
      $fields['sources'] = mb_substr(implode(',', $fields['sources']), 0, 255);
    }
    $fields['data'] = json_encode($row['data'] ?? []);
    $fields['changed'] = $now;
    $exists = $this->db->select('gs_seo_keyword', 'k')->fields('k', ['id'])->condition('list_name', $list)->condition('keyword', $row['keyword'])->execute()->fetchField();
    if ($exists) {
      $this->db->update('gs_seo_keyword')->fields($fields)->condition('id', $exists)->execute();
    }
    else {
      $this->db->insert('gs_seo_keyword')->fields($fields + ['list_name' => $list, 'keyword' => $row['keyword'], 'created' => $now])->execute();
    }
  }

  /**
   * @return list<array<string, mixed>>
   */
  public function keywords(?string $list = NULL, int $limit = 500): array {
    $q = $this->db->select('gs_seo_keyword', 'k')->fields('k')->orderBy('list_name')->orderBy('difficulty')->range(0, $limit);
    if ($list !== NULL) {
      $q->condition('list_name', $list);
    }
    return array_map(static function ($r) {
      $r = (array) $r;
      $r['data'] = json_decode((string) $r['data'], TRUE) ?: [];
      return $r;
    }, $q->execute()->fetchAll());
  }

  /**
   * @return array<string, int> list => count
   */
  public function lists(): array {
    $q = $this->db->select('gs_seo_keyword', 'k')->fields('k', ['list_name']);
    $q->addExpression('COUNT(*)', 'n');
    return $q->groupBy('list_name')->execute()->fetchAllKeyed();
  }

  public function deleteKeyword(string $list, string $keyword): int {
    return (int) $this->db->delete('gs_seo_keyword')->condition('list_name', $list)->condition('keyword', $keyword)->execute();
  }

  /**
   * Latest SERP snapshot for a keyword.
   */
  public function latestSerp(string $keyword): ?array {
    $r = $this->db->select('gs_seo_serp', 's')->fields('s')->condition('keyword', $keyword)->orderBy('created', 'DESC')->range(0, 1)->execute()->fetchAssoc();
    if (!$r) {
      return NULL;
    }
    $r['results'] = json_decode((string) $r['results'], TRUE) ?: [];
    return $r;
  }

  public function domainScore(string $domain): ?int {
    $v = $this->db->select('gs_seo_domain', 'd')->fields('d', ['score'])->condition('domain', $domain)->execute()->fetchField();
    return $v === FALSE || $v === NULL ? NULL : (int) $v;
  }

}
