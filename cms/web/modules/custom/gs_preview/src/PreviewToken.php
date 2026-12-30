<?php

declare(strict_types=1);

namespace Drupal\gs_preview;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\PrivateKey;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\Site\Settings;
use Drupal\user\UserInterface;

/**
 * Short-lived, signed, scoped preview tokens (one per editor and pane).
 *
 * Format: "gsp1.<base64url(json payload)>.<base64url(HMAC-SHA256)>".
 * Payload: v (1), s (scope "app-preview"), u (uid), i (issued), e (expires),
 * n (random nonce). The key is derived from the site hash salt and private
 * key, so it never leaves the server and rotates with them. Verification
 * re-checks that the account still exists, is active and still has
 * "use gs app preview", so blocking an editor ends their preview at once.
 *
 * Tokens are never logged; callers must not log them either.
 */
final class PreviewToken {

  public const PREFIX = 'gsp1';
  public const SCOPE = 'app-preview';
  public const PERMISSION = 'use gs app preview';

  /** Tokens longer than this are rejected before any decoding. */
  private const MAX_LENGTH = 512;

  public function __construct(
    private readonly ConfigFactoryInterface $configFactory,
    private readonly TimeInterface $time,
    private readonly PrivateKey $privateKey,
    private readonly EntityTypeManagerInterface $etm,
  ) {}

  public function ttl(): int {
    $ttl = (int) ($this->configFactory->get('gs_preview.settings')->get('token_ttl') ?? 900);
    // 1 minute to 1 hour; default 15 minutes.
    return max(60, min(3600, $ttl ?: 900));
  }

  /**
   * Issues a token for $account.
   *
   * @return array{token: string, expires: int, ttl: int}
   */
  public function issue(AccountInterface $account, ?int $ttl = NULL, ?int $now = NULL): array {
    $now ??= $this->time->getCurrentTime();
    $ttl ??= $this->ttl();
    $payload = [
      'v' => 1,
      's' => self::SCOPE,
      'u' => (int) $account->id(),
      'i' => $now,
      'e' => $now + $ttl,
      'n' => bin2hex(random_bytes(8)),
    ];
    $p = self::b64(json_encode($payload, JSON_THROW_ON_ERROR));
    $token = self::PREFIX . '.' . $p . '.' . self::b64($this->sign($p));
    return ['token' => $token, 'expires' => $payload['e'], 'ttl' => $ttl];
  }

  /**
   * Checks a token.
   *
   * @return array{ok: bool, error?: string, uid?: int, expires?: int}
   *   error: malformed | signature | scope | expired | account.
   */
  public function verify(string $token, ?int $now = NULL): array {
    $now ??= $this->time->getCurrentTime();
    if ($token === '' || strlen($token) > self::MAX_LENGTH) {
      return ['ok' => FALSE, 'error' => 'malformed'];
    }
    $parts = explode('.', $token);
    if (count($parts) !== 3 || $parts[0] !== self::PREFIX || !preg_match('/^[A-Za-z0-9_-]+$/', $parts[1]) || !preg_match('/^[A-Za-z0-9_-]+$/', $parts[2])) {
      return ['ok' => FALSE, 'error' => 'malformed'];
    }
    $sig = self::unb64($parts[2]);
    if ($sig === NULL || !hash_equals($this->sign($parts[1]), $sig)) {
      return ['ok' => FALSE, 'error' => 'signature'];
    }
    $json = self::unb64($parts[1]);
    $payload = $json === NULL ? NULL : json_decode($json, TRUE);
    if (!is_array($payload) || ($payload['v'] ?? NULL) !== 1 || !is_int($payload['u'] ?? NULL) || !is_int($payload['e'] ?? NULL)) {
      return ['ok' => FALSE, 'error' => 'malformed'];
    }
    if (($payload['s'] ?? NULL) !== self::SCOPE) {
      return ['ok' => FALSE, 'error' => 'scope'];
    }
    if ($payload['e'] <= $now) {
      return ['ok' => FALSE, 'error' => 'expired'];
    }
    $account = $payload['u'] > 0 ? $this->etm->getStorage('user')->load($payload['u']) : NULL;
    if (!$account instanceof UserInterface || !$account->isActive() || !$account->hasPermission(self::PERMISSION)) {
      return ['ok' => FALSE, 'error' => 'account'];
    }
    return ['ok' => TRUE, 'uid' => $payload['u'], 'expires' => $payload['e']];
  }

  private function sign(string $data): string {
    $key = hash_hmac('sha256', 'gs_preview.token.v1', Settings::getHashSalt() . $this->privateKey->get(), TRUE);
    return hash_hmac('sha256', self::PREFIX . '.' . $data, $key, TRUE);
  }

  private static function b64(string $bin): string {
    return rtrim(strtr(base64_encode($bin), '+/', '-_'), '=');
  }

  private static function unb64(string $s): ?string {
    $out = base64_decode(strtr($s, '-_', '+/'), TRUE);
    return $out === FALSE ? NULL : $out;
  }

}
