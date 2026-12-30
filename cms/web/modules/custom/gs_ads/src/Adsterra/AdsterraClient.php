<?php

declare(strict_types=1);

namespace Drupal\gs_ads\Adsterra;

use Drupal\Core\Site\Settings;
use Drupal\Core\State\StateInterface;
use Drupal\gs_ads\AdDomains;
use Drupal\gs_ads\AdRules;
use Drupal\gs_ads\AdStats;
use GuzzleHttp\ClientInterface;
use Psr\Log\LoggerInterface;

/**
 * Adsterra Publisher API (read-only GET): https://api3.adsterratools.com/publisher
 * with the token in the X-API-Key header.
 *
 * The token comes from the GS_ADSTERRA_API_TOKEN environment variable (a Fly
 * secret) or $settings['gs_ads_adsterra_token'] in settings.php. It is never
 * stored in config or the database. Without a token nothing is requested.
 */
final class AdsterraClient {

  public const BASE = 'https://api3.adsterratools.com/publisher';
  public const ENV_TOKEN = 'GS_ADSTERRA_API_TOKEN';
  public const STATE = 'gs_ads.adsterra_sync';
  /** Seconds between cron syncs. Adsterra caches responses for 60 s anyway. */
  public const INTERVAL = 21600;

  public function __construct(
    private readonly ClientInterface $http,
    private readonly StateInterface $state,
    private readonly AdDomains $domains,
    private readonly AdStats $stats,
    private readonly LoggerInterface $logger,
  ) {}

  private function token(): string {
    $env = getenv(self::ENV_TOKEN);
    if ($env !== FALSE && trim($env) !== '') {
      return trim($env);
    }
    return trim((string) Settings::get('gs_ads_adsterra_token', ''));
  }

  public function connected(): bool {
    return $this->token() !== '';
  }

  /** @return array{time: int, ok: bool, message: string} */
  public function lastSync(): array {
    return ((array) $this->state->get(self::STATE, [])) + ['time' => 0, 'ok' => FALSE, 'message' => 'never run'];
  }

  /** GET one endpoint as JSON. */
  public function get(string $endpoint, array $query = []): array {
    if (!$this->connected()) {
      throw new \RuntimeException('Adsterra is not connected (no API token).');
    }
    $res = $this->http->request('GET', self::BASE . $endpoint, [
      'headers' => ['Accept' => 'application/json', 'X-API-Key' => $this->token()],
      'query' => $query,
      'timeout' => 20,
      'http_errors' => FALSE,
    ]);
    $code = $res->getStatusCode();
    if ($code !== 200) {
      $why = match ($code) {
        401 => 'token is incorrect',
        403 => 'token expired or revoked; generate a new one',
        429 => 'too many simultaneous requests',
        default => 'HTTP ' . $code,
      };
      throw new \RuntimeException('Adsterra API ' . $endpoint . ': ' . $why);
    }
    return (array) json_decode((string) $res->getBody(), TRUE);
  }

  /** Sites on the Adsterra account (id => title), for mapping domains. */
  public function remoteDomains(): array {
    $json = $this->get('/domains.json');
    $out = [];
    foreach ((array) ($json['items'] ?? $json) as $d) {
      if (is_array($d) && isset($d['id'])) {
        $out[(string) $d['id']] = (string) ($d['title'] ?? $d['name'] ?? $d['id']);
      }
    }
    return $out;
  }

  /** Runs on cron when due; returns TRUE when a sync ran. */
  public function maybeSync(bool $force = FALSE): bool {
    if (!$this->connected() || !$this->stats->ready()) {
      return FALSE;
    }
    $last = $this->lastSync();
    if (!$force && \Drupal::time()->getRequestTime() - $last['time'] < self::INTERVAL) {
      return FALSE;
    }
    $this->sync();
    return TRUE;
  }

  /** Last 7 days, one request per Adsterra-mapped domain entry, grouped by date. */
  public function sync(int $days = 7): void {
    $now = \Drupal::time()->getRequestTime();
    $q = ['start_date' => gmdate('Y-m-d', $now - $days * 86400), 'finish_date' => gmdate('Y-m-d', $now), 'group_by' => 'date'];
    $n = 0;
    $msg = [];
    $ok = TRUE;
    foreach ($this->domains->all() as $id => $e) {
      $remote = trim((string) ($e['adsterra_domain_id'] ?? ''));
      if (($e['network'] ?? '') !== 'adsterra' || $remote === '') {
        continue;
      }
      try {
        foreach (AdRules::parseAdsterraStats($this->get('/stats.json', $q + ['domain' => $remote])) as $row) {
          $this->stats->upsert('adsterra', (string) $id, (string) ($e['vertical'] ?? 'general'), '', $row, 'api');
          $n++;
        }
      }
      catch (\Throwable $t) {
        $ok = FALSE;
        $msg[] = $id . ': ' . $t->getMessage();
        $this->logger->warning('Adsterra sync failed for @id: @m', ['@id' => $id, '@m' => $t->getMessage()]);
      }
    }
    $this->state->set(self::STATE, ['time' => $now, 'ok' => $ok, 'message' => $ok ? $n . ' day rows stored' : implode('; ', $msg)]);
  }

}
