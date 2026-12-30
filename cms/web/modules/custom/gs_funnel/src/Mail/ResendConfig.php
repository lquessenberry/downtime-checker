<?php

declare(strict_types=1);

namespace Drupal\gs_funnel\Mail;

/**
 * Resend settings from the environment: RESEND_API_KEY, RESEND_FROM_EMAIL and
 * GS_RESEND_DRY_RUN. Dry run is the default. It turns off only when
 * GS_RESEND_DRY_RUN is explicitly 0, false, no or off. An unset, empty or
 * unrecognised value keeps it on.
 */
final class ResendConfig {

  private function __construct(
    private readonly string $apiKey,
    private readonly string $from,
    private readonly bool $dryRun,
  ) {}

  /**
   * @param array<string, string>|null $env
   *   Test seam. Null reads the real environment.
   */
  public static function fromEnv(?array $env = NULL): self {
    $get = static function (string $k) use ($env): string {
      if ($env !== NULL) {
        return trim((string) ($env[$k] ?? ''));
      }
      $v = getenv($k);
      return $v === FALSE ? '' : trim($v);
    };
    $flag = strtolower($get('GS_RESEND_DRY_RUN'));
    return new self($get('RESEND_API_KEY'), $get('RESEND_FROM_EMAIL'), !in_array($flag, ['0', 'false', 'no', 'off'], TRUE));
  }

  public function isDryRun(): bool {
    return $this->dryRun;
  }

  public function hasKey(): bool {
    return str_starts_with($this->apiKey, 're_') && strlen($this->apiKey) >= 16;
  }

  /**
   * "Global Status <addr>" from a bare address or a "Name <addr>" value.
   * Empty when RESEND_FROM_EMAIL is unset or not an address.
   */
  public function fromLine(): string {
    $v = $this->from;
    if ($v === '') {
      return '';
    }
    if (preg_match('/^(.{1,80})<([^<>\s]+@[^<>\s]+)>$/', $v, $m) && filter_var($m[2], FILTER_VALIDATE_EMAIL)) {
      return trim($m[1]) . ' <' . $m[2] . '>';
    }
    return filter_var($v, FILTER_VALIDATE_EMAIL) ? 'Global Status <' . $v . '>' : '';
  }

  /**
   * True only when a real send could happen: dry run off, key and from set.
   */
  public function canSendLive(): bool {
    return !$this->dryRun && $this->hasKey() && $this->fromLine() !== '';
  }

  /**
   * Secrets are never part of a dump, a log line or an exception message.
   *
   * @return array<string, string|bool>
   */
  public function describe(): array {
    return [
      'dry_run' => $this->dryRun,
      'api_key' => $this->hasKey() ? 'set' : 'missing',
      'from' => $this->fromLine() !== '' ? 'set' : 'missing',
      'can_send_live' => $this->canSendLive(),
    ];
  }

  /**
   * Used only by ResendSender when it builds the live request.
   */
  public function apiKeyForRequest(): string {
    return $this->apiKey;
  }

  public function __debugInfo(): array {
    return $this->describe();
  }

}
