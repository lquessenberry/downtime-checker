<?php

declare(strict_types=1);

namespace Drupal\gs_auth;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Session\AccountInterface;

/**
 * Issues short-lived RS256 tokens for the globe (no secrets in them).
 */
final class TokenIssuer {

  public const TTL = 600;
  public const AUD = 'globe';

  public function __construct(
    private readonly KeyStore $keys,
    private readonly Entitlements $entitlements,
    private readonly TimeInterface $time,
  ) {}

  public function issue(AccountInterface $account, ?string $issuer = NULL): ?array {
    if ($account->isAnonymous() || !$this->keys->ensure()) {
      return NULL;
    }
    $priv = openssl_pkey_get_private((string) file_get_contents($this->keys->privatePath()));
    if (!$priv) {
      return NULL;
    }
    $now = $this->time->getCurrentTime();
    $jwk = $this->keys->jwk();
    $header = ['alg' => 'RS256', 'typ' => 'JWT', 'kid' => $jwk['kid'] ?? ''];
    $claims = [
      'iss' => $issuer ?? 'gs-cms',
      'aud' => self::AUD,
      'sub' => (string) $account->id(),
      'name' => $account->getDisplayName(),
      'roles' => array_values(array_intersect($account->getRoles(), ['gs_member', 'gs_partner'])),
      'pk' => $this->entitlements->packages($account),
      'iat' => $now,
      'exp' => $now + self::TTL,
    ];
    $input = KeyStore::b64(json_encode($header)) . '.' . KeyStore::b64(json_encode($claims));
    if (!openssl_sign($input, $sig, $priv, OPENSSL_ALGO_SHA256)) {
      return NULL;
    }
    return ['token' => $input . '.' . KeyStore::b64($sig), 'exp' => $claims['exp'], 'claims' => $claims];
  }

  /**
   * Verifies a token with the public key only (what the globe does in the browser).
   */
  public function verify(string $jwt): ?array {
    $parts = explode('.', $jwt);
    if (count($parts) !== 3 || !is_readable($this->keys->publicPath())) {
      return NULL;
    }
    $sig = base64_decode(strtr($parts[2], '-_', '+/'), TRUE);
    $pub = openssl_pkey_get_public((string) file_get_contents($this->keys->publicPath()));
    if ($sig === FALSE || !$pub || openssl_verify($parts[0] . '.' . $parts[1], $sig, $pub, OPENSSL_ALGO_SHA256) !== 1) {
      return NULL;
    }
    $c = json_decode((string) base64_decode(strtr($parts[1], '-_', '+/')), TRUE);
    if (!is_array($c) || ($c['aud'] ?? '') !== self::AUD || (int) ($c['exp'] ?? 0) < $this->time->getCurrentTime()) {
      return NULL;
    }
    return $c;
  }

}
