<?php

declare(strict_types=1);

namespace Drupal\gs_funnel;

use Drupal\Core\Flood\FloodInterface;

final class FloodRateLimiter implements RateLimiterInterface {

  public function __construct(private readonly FloodInterface $flood) {}

  public function allowed(string $bucket, string $id, int $limit, int $window): bool {
    return $this->flood->isAllowed($bucket, $limit, $window, $id);
  }

  public function hit(string $bucket, string $id, int $window): void {
    $this->flood->register($bucket, $window, $id);
  }

}
