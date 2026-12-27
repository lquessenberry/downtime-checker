<?php

declare(strict_types=1);

namespace Drupal\gs_wiki_front;

use Drupal\Core\Logger\LoggerChannelFactoryInterface;
use GuzzleHttp\ClientInterface;

/**
 * Tells the private Astro app to drop only the affected finished wiki pages.
 */
final class CacheInvalidator {

  public function __construct(
    private readonly LoggerChannelFactoryInterface $loggerFactory,
    private readonly ClientInterface $httpClient,
  ) {}

  /**
   * @param list<string> $paths
   */
  public function purge(array $paths = [], string $reason = 'content'): void {
    if (!$this->enabled() || $paths === []) {
      return;
    }
    $secret = (string) (getenv('GS_WIKI_FRONT_SECRET') ?: '');
    if ($secret === '') {
      $this->loggerFactory->get('gs_wiki_front')->warning('Wiki cache purge skipped: GS_WIKI_FRONT_SECRET is unset.');
      return;
    }
    $url = rtrim((string) (getenv('GS_WIKI_ASTRO_ORIGIN') ?: 'http://globalstatus-wiki-front-stage.internal:4321'), '/') . '/_wiki-cache/purge';
    try {
      $this->httpClient->request('POST', $url, [
        'timeout' => 2,
        'http_errors' => FALSE,
        'headers' => [
          'Content-Type' => 'application/json',
          'X-GS-Wiki-Front-Secret' => $secret,
        ],
        'json' => [
          'paths' => array_values(array_unique($paths)),
          'reason' => $reason,
          'all' => FALSE,
        ],
      ]);
    }
    catch (\Throwable $e) {
      $this->loggerFactory->get('gs_wiki_front')->warning('Wiki cache purge failed: @msg', ['@msg' => $e->getMessage()]);
    }
  }

  public function enabled(): bool {
    return getenv('GS_WIKI_ASTRO') === '1';
  }

}
