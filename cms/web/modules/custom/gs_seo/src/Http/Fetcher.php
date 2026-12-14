<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Http;

use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\gs_seo\Analysis\RobotsTxt;
use GuzzleHttp\ClientInterface;
use GuzzleHttp\Exception\GuzzleException;

/**
 * Polite HTTP: one identifiable user agent, a minimum delay per host, robots.txt
 * for every crawl fetch, response caching for APIs, short timeouts.
 */
class Fetcher {

  /** @var array<string, float> host => last request time */
  private array $last = [];

  /** @var array<string, RobotsTxt> */
  private array $robots = [];

  public function __construct(
    private readonly ClientInterface $http,
    private readonly CacheBackendInterface $cache,
    private readonly ConfigFactoryInterface $configFactory,
  ) {}

  public function userAgent(): string {
    $c = (string) ($this->configFactory->get('gs_seo.settings')->get('contact_url') ?: 'https://globalstatus.app');
    return 'GlobalStatusSEO/1.0 (+' . $c . ')';
  }

  private function wait(string $host, ?float $min = NULL): void {
    $min ??= (float) ($this->configFactory->get('gs_seo.settings')->get('crawl_delay') ?? 1.0);
    $min = max(0.2, $min);
    $since = microtime(TRUE) - ($this->last[$host] ?? 0);
    if ($since < $min) {
      usleep((int) (($min - $since) * 1_000_000));
    }
    $this->last[$host] = microtime(TRUE);
  }

  /**
   * robots.txt for a host (cached a day).
   */
  public function robots(string $scheme, string $host): RobotsTxt {
    $key = $scheme . '://' . $host;
    if (isset($this->robots[$key])) {
      return $this->robots[$key];
    }
    $cid = 'gs_seo:robots:' . $key;
    if ($c = $this->cache->get($cid)) {
      return $this->robots[$key] = new RobotsTxt((string) $c->data);
    }
    $body = '';
    try {
      $this->wait($host);
      $r = $this->http->request('GET', $key . '/robots.txt', ['timeout' => 10, 'http_errors' => FALSE, 'headers' => ['User-Agent' => $this->userAgent()]]);
      $code = $r->getStatusCode();
      // 4xx: no restrictions. 5xx or failure: treat as disallow all (RFC 9309).
      $body = $code < 300 ? (string) $r->getBody() : ($code >= 500 ? "User-agent: *\nDisallow: /" : '');
    }
    catch (GuzzleException) {
      $body = "User-agent: *\nDisallow: /";
    }
    $this->cache->set($cid, $body, time() + 86400);
    return $this->robots[$key] = new RobotsTxt($body);
  }

  /**
   * Crawl fetch: obeys robots.txt and crawl-delay. Returns NULL when disallowed.
   *
   * @return array{status: int, headers: array<string, string>, body: string, url: string}|null
   */
  public function crawl(string $url, string $method = 'GET'): ?array {
    $p = parse_url($url);
    if (empty($p['host']) || !in_array($p['scheme'] ?? '', ['http', 'https'], TRUE)) {
      return NULL;
    }
    $robots = $this->robots($p['scheme'], $p['host']);
    $path = ($p['path'] ?? '/') . (isset($p['query']) ? '?' . $p['query'] : '');
    if (!$robots->allowed('GlobalStatusSEO', $path)) {
      return NULL;
    }
    $this->wait($p['host'], $robots->crawlDelay('GlobalStatusSEO'));
    return $this->raw($method, $url, ['allow_redirects' => FALSE]);
  }

  /**
   * API call (no robots; APIs are not crawled), with per-host delay and cache.
   *
   * @param array<string, mixed> $options Guzzle options
   *
   * @return array{status: int, headers: array<string, string>, body: string, url: string}
   */
  public function api(string $method, string $url, array $options = [], int $cacheSeconds = 0, float $minDelay = 0.5): array {
    $cid = 'gs_seo:api:' . hash('sha256', $method . $url . json_encode($options['json'] ?? $options['form_params'] ?? $options['body'] ?? ''));
    if ($cacheSeconds > 0 && ($c = $this->cache->get($cid))) {
      return $c->data;
    }
    $this->wait((string) parse_url($url, PHP_URL_HOST), $minDelay);
    $r = $this->raw($method, $url, $options);
    if ($cacheSeconds > 0 && $r['status'] >= 200 && $r['status'] < 300) {
      $this->cache->set($cid, $r, time() + $cacheSeconds);
    }
    return $r;
  }

  /**
   * @return array{status: int, headers: array<string, string>, body: string, url: string}
   */
  private function raw(string $method, string $url, array $options): array {
    $options += ['timeout' => 20, 'connect_timeout' => 8, 'http_errors' => FALSE];
    $options['headers'] = ($options['headers'] ?? []) + ['User-Agent' => $this->userAgent()];
    try {
      $r = $this->http->request($method, $url, $options);
      $h = [];
      foreach ($r->getHeaders() as $k => $v) {
        $h[strtolower($k)] = implode(', ', $v);
      }
      $body = (string) $r->getBody();
      return ['status' => $r->getStatusCode(), 'headers' => $h, 'body' => mb_strcut($body, 0, 5_000_000), 'url' => $url];
    }
    catch (GuzzleException $e) {
      return ['status' => 0, 'headers' => [], 'body' => $e->getMessage(), 'url' => $url];
    }
  }

}
