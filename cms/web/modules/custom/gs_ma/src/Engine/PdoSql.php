<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Engine;

/**
 * PDO SQLite adapter used by the standalone dry-run tests.
 */
final class PdoSql implements Sql {

  public function __construct(private readonly \PDO $pdo) {
    $this->pdo->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);
    $this->pdo->setAttribute(\PDO::ATTR_DEFAULT_FETCH_MODE, \PDO::FETCH_ASSOC);
  }

  public function pdo(): \PDO {
    return $this->pdo;
  }

  public function exec(string $sql, array $args = []): void {
    $st = $this->pdo->prepare($sql);
    $st->execute(array_values($args));
  }

  public function one(string $sql, array $args = []): ?array {
    $st = $this->pdo->prepare($sql);
    $st->execute(array_values($args));
    $row = $st->fetch();
    return $row === FALSE ? NULL : $row;
  }

  public function all(string $sql, array $args = []): array {
    $st = $this->pdo->prepare($sql);
    $st->execute(array_values($args));
    return $st->fetchAll();
  }

  public function lastId(): int {
    return (int) $this->pdo->lastInsertId();
  }

}
