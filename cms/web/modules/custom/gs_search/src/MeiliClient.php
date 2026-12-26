<?php

declare(strict_types=1);

namespace Drupal\gs_search;

use Drupal\Core\Site\Settings;
use Drupal\Core\State\StateInterface;
use Psr\Log\LoggerInterface;

/**
 * Minimal pure-PHP client for the private Meilisearch server (gs-search).
 *
 * Reads endpoint and API key from environment or Drupal settings/state.
 * Never logs or exposes API keys.
 */
final class MeiliClient {

  public const STATE_URL = 'gs_search.meili_url';
  public const STATE_KEY = 'gs_search.meili_key';
  public const STATE_SEARCH_KEY = 'gs_search.meili_search_key';

  private readonly LoggerInterface $log;

  public function __construct(
    private readonly StateInterface $state,
    $loggerFactory,
  ) {
    $this->log = $loggerFactory->get('gs_search');
  }

  public function getBaseUrl(): string {
    $url = getenv('GS_MEILI_URL') ?: getenv('MEILI_URL')
      ?: (string) Settings::get('gs_search_url', '')
      ?: (string) $this->state->get(self::STATE_URL, 'http://gs-search.internal:7700');
    return rtrim(trim($url), '/');
  }

  private function getApiKey(bool $searchOnly = FALSE): string {
    if ($searchOnly) {
      $k = getenv('GS_MEILI_SEARCH_KEY')
        ?: (string) Settings::get('gs_search_search_key', '')
        ?: (string) $this->state->get(self::STATE_SEARCH_KEY, '');
      if ($k !== '') {
        return trim($k);
      }
    }
    $k = getenv('GS_MEILI_KEY') ?: getenv('MEILI_MASTER_KEY')
      ?: (string) Settings::get('gs_search_key', '')
      ?: (string) $this->state->get(self::STATE_KEY, '');
    return trim($k);
  }

  public function isConfigured(): bool {
    return $this->getBaseUrl() !== '' && $this->getApiKey() !== '';
  }

  /**
   * @return array{ok: bool, status: int, data: mixed, error?: string}
   */
  public function request(string $method, string $path, ?array $body = NULL, bool $searchOnly = FALSE, int $timeout = 20): array {
    $url = $this->getBaseUrl() . $path;
    $key = $this->getApiKey($searchOnly);
    $headers = [
      'Accept: application/json',
      'Content-Type: application/json',
    ];
    if ($key !== '') {
      $headers[] = 'Authorization: Bearer ' . $key;
    }

    $payload = $body !== NULL ? json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : NULL;

    if (function_exists('curl_init')) {
      $ch = curl_init($url);
      curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
      curl_setopt($ch, CURLOPT_RETURNTRANSFER, TRUE);
      curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
      curl_setopt($ch, CURLOPT_TIMEOUT, $timeout);
      curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 5);
      if ($payload !== NULL) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
      }
      $raw = curl_exec($ch);
      $code = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
      $err = curl_error($ch);
      curl_close($ch);
      if ($raw === FALSE) {
        $this->log->warning('Meilisearch request failed (@method @path): @err', ['@method' => $method, '@path' => $path, '@err' => $err]);
        return ['ok' => FALSE, 'status' => 0, 'data' => NULL, 'error' => $err];
      }
      $decoded = json_decode((string) $raw, TRUE);
      return [
        'ok' => $code >= 200 && $code < 300,
        'status' => $code,
        'data' => $decoded,
        'error' => $code >= 400 ? (is_array($decoded) ? ($decoded['message'] ?? 'HTTP ' . $code) : 'HTTP ' . $code) : NULL,
      ];
    }

    $ctxOpts = [
      'http' => [
        'method' => $method,
        'header' => implode("\r\n", $headers),
        'timeout' => $timeout,
        'ignore_errors' => TRUE,
      ],
    ];
    if ($payload !== NULL) {
      $ctxOpts['http']['content'] = $payload;
    }
    $ctx = stream_context_create($ctxOpts);
    $raw = @file_get_contents($url, FALSE, $ctx);
    $code = 0;
    foreach ($http_response_header ?? [] as $h) {
      if (preg_match('#^HTTP/\S+\s+(\d+)#', $h, $m)) {
        $code = (int) $m[1];
      }
    }
    if ($raw === FALSE) {
      return ['ok' => FALSE, 'status' => $code, 'data' => NULL, 'error' => 'stream_failed'];
    }
    $decoded = json_decode($raw, TRUE);
    return [
      'ok' => $code >= 200 && $code < 300,
      'status' => $code,
      'data' => $decoded,
    ];
  }

  public function health(): array {
    return $this->request('GET', '/health', NULL, TRUE, 5);
  }

  public function ensureIndex(string $uid, string $primaryKey = 'id'): array {
    $res = $this->request('GET', '/indexes/' . rawurlencode($uid));
    if ($res['ok']) {
      return $res;
    }
    return $this->request('POST', '/indexes', ['uid' => $uid, 'primaryKey' => $primaryKey]);
  }

  public function updateSettings(string $uid, array $settings): array {
    return $this->request('PATCH', '/indexes/' . rawurlencode($uid) . '/settings', $settings);
  }

  public function addDocuments(string $uid, array $docs, string $primaryKey = 'id'): array {
    if (!$docs) {
      return ['ok' => TRUE, 'status' => 200, 'data' => ['skipped' => 0]];
    }
    return $this->request('POST', '/indexes/' . rawurlencode($uid) . '/documents?primaryKey=' . rawurlencode($primaryKey), $docs, FALSE, 60);
  }

  public function deleteDocument(string $uid, string $docId): array {
    return $this->request('DELETE', '/indexes/' . rawurlencode($uid) . '/documents/' . rawurlencode($docId));
  }

  public function deleteDocuments(string $uid, array $docIds): array {
    if (!$docIds) {
      return ['ok' => TRUE, 'status' => 200, 'data' => []];
    }
    return $this->request('POST', '/indexes/' . rawurlencode($uid) . '/documents/delete-batch', array_values($docIds));
  }

  public function waitForTask(int $taskUid, int $maxSeconds = 60): array {
    $deadline = microtime(TRUE) + $maxSeconds;
    while (microtime(TRUE) < $deadline) {
      $res = $this->request('GET', '/tasks/' . $taskUid, NULL, FALSE, 10);
      $status = $res['data']['status'] ?? '';
      if (in_array($status, ['succeeded', 'failed', 'canceled'], TRUE)) {
        return $res;
      }
      usleep(250000);
    }
    return ['ok' => FALSE, 'status' => 0, 'data' => ['status' => 'timeout', 'taskUid' => $taskUid]];
  }

  public function stats(string $uid): array {
    return $this->request('GET', '/indexes/' . rawurlencode($uid) . '/stats');
  }

  public function search(string $uid, array $params): array {
    return $this->request('POST', '/indexes/' . rawurlencode($uid) . '/search', $params, TRUE, 10);
  }

}
