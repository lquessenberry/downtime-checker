<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Mail;

use Drupal\gs_funnel\Support\Text;
use GuzzleHttp\ClientInterface;
use GuzzleHttp\Exception\GuzzleException;
use Psr\Log\LoggerInterface;

/**
 * Sends one payload through Resend, or, in dry-run mode, only logs it.
 *
 * Dry run is checked first and returns before any transport or HTTP client is
 * touched, so nothing can leave the box while it is on (the default).
 */
final class ResendSender {

  public const API = 'https://api.resend.com/emails';

  /**
   * @param callable|null $transport
   *   Test stub: fn(array $payload, string $idempotencyKey): array. When set
   *   it replaces the HTTP client.
   */
  public function __construct(
    private readonly ResendConfig $config,
    private readonly LoggerInterface $logger,
    private readonly ?ClientInterface $http = NULL,
    private mixed $transport = NULL,
  ) {}

  public function config(): ResendConfig {
    return $this->config;
  }

  /**
   * @param array<string, mixed> $payload
   *
   * @return array{status: string, id: string, error: string}
   *   status: dry_run, disabled, sent or failed.
   */
  public function send(array $payload, string $idempotencyKey): array {
    if ($this->config->isDryRun()) {
      $this->logger->notice('gs_funnel DRY RUN, nothing sent: @p', ['@p' => self::logLine($payload)]);
      return ['status' => 'dry_run', 'id' => '', 'error' => ''];
    }
    if (!$this->config->canSendLive()) {
      $this->logger->warning('gs_funnel mail not sent: dry run is off but RESEND_API_KEY or RESEND_FROM_EMAIL is missing or invalid (@d).', ['@d' => json_encode($this->config->describe())]);
      return ['status' => 'disabled', 'id' => '', 'error' => 'not_configured'];
    }
    $payload['from'] = $this->config->fromLine();
    try {
      $res = $this->request($payload, $idempotencyKey);
    }
    catch (\RuntimeException $e) {
      $this->logger->error('gs_funnel Resend send failed: @m', ['@m' => $e->getMessage()]);
      return ['status' => 'failed', 'id' => '', 'error' => $e->getMessage()];
    }
    $id = (string) ($res['id'] ?? '');
    if ($id === '') {
      return ['status' => 'failed', 'id' => '', 'error' => 'no_id'];
    }
    $this->logger->info('gs_funnel mail queued via Resend (@id): @s', ['@id' => $id, '@s' => $payload['subject'] ?? '']);
    return ['status' => 'sent', 'id' => $id, 'error' => ''];
  }

  /**
   * One log line for a payload: recipients masked, tokens scrubbed, no key.
   *
   * @param array<string, mixed> $payload
   */
  public static function logLine(array $payload): string {
    $copy = $payload;
    $copy['to'] = array_map(static fn ($e): string => Text::maskEmail((string) $e), (array) ($payload['to'] ?? []));
    foreach (['text', 'html'] as $k) {
      if (isset($copy[$k])) {
        $copy[$k] = Text::scrubLog((string) $copy[$k]);
      }
    }
    if (isset($copy['headers']['List-Unsubscribe'])) {
      $copy['headers']['List-Unsubscribe'] = Text::scrubLog((string) $copy['headers']['List-Unsubscribe']);
    }
    return (string) json_encode($copy, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
  }

  /**
   * @param array<string, mixed> $payload
   *
   * @return array<string, mixed>
   */
  private function request(array $payload, string $idempotencyKey): array {
    if (is_callable($this->transport)) {
      $res = ($this->transport)($payload, $idempotencyKey);
      if (!is_array($res)) {
        throw new \RuntimeException('bad_stub');
      }
      if (!empty($res['_error'])) {
        throw new \RuntimeException((string) $res['_error']);
      }
      return $res;
    }
    if (!$this->http) {
      throw new \RuntimeException('no_http');
    }
    try {
      $response = $this->http->request('POST', self::API, [
        'headers' => [
          'Authorization' => 'Bearer ' . $this->config->apiKeyForRequest(),
          'Content-Type' => 'application/json',
          'Idempotency-Key' => $idempotencyKey,
          'User-Agent' => 'globalstatus-cms-funnel/1',
        ],
        'json' => $payload,
        'http_errors' => FALSE,
        'timeout' => 15,
      ]);
    }
    catch (GuzzleException) {
      throw new \RuntimeException('http');
    }
    $body = json_decode((string) $response->getBody(), TRUE);
    if ($response->getStatusCode() >= 400 || !is_array($body)) {
      $msg = is_array($body) ? (string) ($body['message'] ?? $body['name'] ?? 'resend_http') : 'resend_http';
      throw new \RuntimeException($msg);
    }
    return $body;
  }

}
