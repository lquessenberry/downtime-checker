<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

interface RateLimiterInterface {

  /**
   * True when $id still has room in $bucket for $limit hits per $window seconds.
   */
  public function allowed(string $bucket, string $id, int $limit, int $window): bool;

  public function hit(string $bucket, string $id, int $window): void;

}
