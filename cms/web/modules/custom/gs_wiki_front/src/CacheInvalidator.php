<?php

declare(strict_types=1);

namespace Drupal\gs_wiki_front;

use Drupal\Core\Logger\LoggerChannelFactoryInterface;
use GuzzleHttp\ClientInterface;

/**
 * Tells the local Astro cache to drop finished wiki pages after Drupal edits.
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
    if (!$this->enabled()) {
      return;
    }
    $url = rtrim((string) (getenv('GS_WIKI_ASTRO_ORIGIN') ?: 'http://127.0.0.1:4321'), '/') . '/_wiki-cache/purge';
    $secret = (string) (getenv('GS_WIKI_CACHE_SECRET') ?: getenv('DRUPAL_HASH_SALT') ?: '');
    try {
      $this->httpClient->request('POST', $url, [
        'timeout' => 2,
        'http_errors' => FALSE,
        'headers' => [
          'Content-Type' => 'application/json',
          'X-GS-Wiki-Cache-Secret' => $secret,
        ],
        'json' => [
          'paths' => array_values($paths),
          'reason' => $reason,
          'all' => $paths === [],
        ],
      ]);
    }
    catch (\Throwable $e) {
      $this->loggerFactory->get('gs_wiki_front')->warning('Wiki cache purge failed: @msg', ['@msg' => $e->getMessage()]);
    }
  }

  public function enabled(): bool {
    return getenv('GS_WIKI_ASTRO') === '1' && !is_file('/data/wiki-front.off') && !is_file(DRUPAL_ROOT . '/../wiki-front.off');
  }

}
