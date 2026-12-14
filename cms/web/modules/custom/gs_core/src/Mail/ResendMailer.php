<?php

declare(strict_types=1);

namespace Drupal\gs_core\Mail;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Logger\LoggerChannelInterface;
use GuzzleHttp\ClientInterface;
use GuzzleHttp\Exception\GuzzleException;

/**
 * Sends mail through Resend.com. With no RESEND_API_KEY the mailer is
 * disabled and only logs; it never throws and never prints the key.
 */
final class ResendMailer {

  public const API = 'https://api.resend.com/emails';

  /**
   * @param callable|null $transport
   *   Test stub: fn(array $payload): array.
   */
  public function __construct(
    private readonly ConfigFactoryInterface $config,
    private readonly LoggerChannelInterface $logger,
    private readonly ?ClientInterface $http = NULL,
    private readonly string $apiKey = '',
    private mixed $transport = NULL,
  ) {}

  public static function apiKeyFromEnvironment(): string {
    return (string) (getenv('RESEND_API_KEY') ?: '');
  }

  public static function dryRunFromEnvironment(): bool {
    $v = getenv('GS_RESEND_DRY_RUN');
    return !in_array(strtolower(trim($v === FALSE ? '' : (string) $v)), ['0', 'false', 'no', 'off'], TRUE);
  }

  public function isConfigured(): bool {
    $key = $this->apiKey !== '' ? $this->apiKey : self::apiKeyFromEnvironment();
    return str_starts_with($key, 're_') && strlen($key) >= 16;
  }

  public function modeLabel(): string {
    return $this->isConfigured() ? 'ready' : 'disabled';
  }

  public function fromLine(): string {
    $c = $this->config->get('gs_core.mail');
    $email = (string) ($c->get('from_email') ?: 'noreply@globalstatus.app');
    $name = (string) ($c->get('from_name') ?: 'Global Status');
    return $name !== '' ? $name . ' <' . $email . '>' : $email;
  }

  /**
   * @param string|array<int, string> $to
   * @param array{html?: string, reply_to?: string, tags?: array<string, string>} $opts
   *
   * @return array{status: string, id: string, error: string}
   *   status is 'sent', 'disabled' or 'failed'.
   */
  public function send(string|array $to, string $subject, string $text, array $opts = []): array {
    $recipients = array_values(array_filter(array_map('trim', (array) $to)));
    $recipients = array_values(array_filter($recipients, static fn ($e) => (bool) filter_var($e, FILTER_VALIDATE_EMAIL)));
    if (!$recipients || $subject === '' || $text === '') {
      return ['status' => 'failed', 'id' => '', 'error' => 'invalid'];
    }
    if (!$this->isConfigured()) {
      $this->logger->info('Mail not sent (Resend disabled, no RESEND_API_KEY): @s to @n recipient(s).', [
        '@s' => $subject,
        '@n' => count($recipients),
      ]);
      return ['status' => 'disabled', 'id' => '', 'error' => 'not_configured'];
    }
    // Same rule as gs_funnel's ResendConfig: dry run unless GS_RESEND_DRY_RUN is explicitly off.
    // A test transport stub still runs so unit tests can see the payload.
    if ($this->transport === NULL && self::dryRunFromEnvironment()) {
      $this->logger->info('Mail not sent (GS_RESEND_DRY_RUN): @s to @n recipient(s).', [
        '@s' => $subject,
        '@n' => count($recipients),
      ]);
      return ['status' => 'disabled', 'id' => '', 'error' => 'dry_run'];
    }
    $payload = [
      'from' => $this->fromLine(),
      'to' => $recipients,
      'subject' => $subject,
      'text' => $text,
    ];
    if (!empty($opts['html'])) {
      $payload['html'] = (string) $opts['html'];
    }
    if (!empty($opts['reply_to']) && filter_var($opts['reply_to'], FILTER_VALIDATE_EMAIL)) {
      $payload['reply_to'] = (string) $opts['reply_to'];
    }
    try {
      $res = $this->request($payload);
    }
    catch (\RuntimeException $e) {
      $this->logger->error('Resend send failed: @m', ['@m' => $e->getMessage()]);
      return ['status' => 'failed', 'id' => '', 'error' => $e->getMessage()];
    }
    $id = (string) ($res['id'] ?? '');
    if ($id === '') {
      return ['status' => 'failed', 'id' => '', 'error' => 'no_id'];
    }
    $this->logger->info('Mail queued via Resend (@id): @s.', ['@id' => $id, '@s' => $subject]);
    return ['status' => 'sent', 'id' => $id, 'error' => ''];
  }

  /**
   * @param array<string, mixed> $payload
   *
   * @return array<string, mixed>
   */
  private function request(array $payload): array {
    if (is_callable($this->transport)) {
      $res = ($this->transport)($payload);
      if (!is_array($res)) {
        throw new \RuntimeException('bad_stub');
      }
      if (!empty($res['_error'])) {
        throw new \RuntimeException((string) $res['_error']);
      }
      return $res;
    }
    $key = $this->apiKey !== '' ? $this->apiKey : self::apiKeyFromEnvironment();
    if (!$this->http) {
      throw new \RuntimeException('no_http');
    }
    try {
      $response = $this->http->request('POST', self::API, [
        'headers' => [
          'Authorization' => 'Bearer ' . $key,
          'Content-Type' => 'application/json',
          'User-Agent' => 'globalstatus-cms-resend/test',
        ],
        'json' => $payload,
        'http_errors' => FALSE,
        'timeout' => 15,
      ]);
    }
    catch (GuzzleException $e) {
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
