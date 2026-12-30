<?php

declare(strict_types=1);

namespace Drupal\gs_dam;

/**
 * Pluggable byte storage. Local volume is the default. Tigris is optional.
 */
interface StorageBackendInterface {

  public function id(): string;

  public function exists(string $key): bool;

  /**
   * @return resource|null
   */
  public function open(string $key);

  public function size(string $key): int;

  public function localPath(string $key): ?string;

}
