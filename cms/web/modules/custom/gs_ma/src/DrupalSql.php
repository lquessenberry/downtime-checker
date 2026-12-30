<?php

declare(strict_types=1);

namespace Drupal\gs_ma;

use Drupal\Core\Database\Connection;
use Drupal\gs_ma\Engine\Sql;

/**
 * Drupal database adapter. SQLite on the CMS volume; no extra service.
 */
final class DrupalSql implements Sql {

  public function __construct(private readonly Connection $db) {}

  public function exec(string $sql, array $args = []): void {
    $this->db->query($this->rewrite($sql), $this->named($args));
  }

  public function one(string $sql, array $args = []): ?array {
    $row = $this->db->query($this->rewrite($sql), $this->named($args))->fetchAssoc();
    return $row === FALSE ? NULL : $row;
  }

  public function all(string $sql, array $args = []): array {
    return $this->db->query($this->rewrite($sql), $this->named($args))->fetchAll(\PDO::FETCH_ASSOC);
  }

  private function rewrite(string $sql): string {
    $i = 0;
    return preg_replace_callback('/\?/', static function () use (&$i): string {
      return ':p' . $i++;
    }, $sql) ?? $sql;
  }

  public function lastId(): int {
    return (int) $this->db->lastInsertId();
  }

  /**
   * Drupal wants named placeholders. Convert positional ? to :p0, :p1, ...
   *
   * @param list<mixed> $args
   * @return array<string, mixed>
   */
  private function named(array $args): array {
    $out = [];
    foreach (array_values($args) as $i => $v) {
      $out[':p' . $i] = $v;
    }
    return $out;
  }

}
