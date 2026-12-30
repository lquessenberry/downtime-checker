<?php

declare(strict_types=1);

namespace Drupal\gs_ma\Engine;

/**
 * Minimal SQL adapter so the automation engine can run on PDO (tests) or
 * Drupal's database connection (the CMS) without pulling in Mautic or a
 * second database server.
 */
interface Sql {

  public function exec(string $sql, array $args = []): void;

  /**
   * @return array<string, mixed>|null
   */
  public function one(string $sql, array $args = []): ?array;

  /**
   * @return list<array<string, mixed>>
   */
  public function all(string $sql, array $args = []): array;

  public function lastId(): int;

}
