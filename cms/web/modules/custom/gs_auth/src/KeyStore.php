<?php

declare(strict_types=1);

namespace Drupal\gs_auth;

/**
 * RSA key pair on the persistent volume (never committed). Shared with simple_oauth.
 */
final class KeyStore {

  public function dir(): string {
    $d = getenv('GS_AUTH_KEY_DIR');
    return rtrim($d !== FALSE && $d !== '' ? (string) $d : '/data/keys', '/');
  }

  public function privatePath(): string {
    return $this->dir() . '/private.key';
  }

  public function publicPath(): string {
    return $this->dir() . '/public.key';
  }

  /**
   * Creates the key pair once. Returns TRUE when keys are present.
   */
  public function ensure(): bool {
    if (is_readable($this->privatePath()) && is_readable($this->publicPath())) {
      return TRUE;
    }
    $dir = $this->dir();
    if (!is_dir($dir) && !@mkdir($dir, 0700, TRUE)) {
      return FALSE;
    }
    $key = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
    if (!$key || !openssl_pkey_export($key, $pem)) {
      return FALSE;
    }
    $pub = openssl_pkey_get_details($key)['key'] ?? '';
    if (@file_put_contents($this->privatePath(), $pem) === FALSE || @file_put_contents($this->publicPath(), $pub) === FALSE) {
      return FALSE;
    }
    @chmod($this->privatePath(), 0600);
    @chmod($this->publicPath(), 0644);
    return TRUE;
  }

  /**
   * Public key as a JWK (RS256) for the globe to verify tokens locally.
   */
  public function jwk(): ?array {
    if (!is_readable($this->publicPath())) {
      return NULL;
    }
    $pem = (string) file_get_contents($this->publicPath());
    $k = openssl_pkey_get_public($pem);
    $rsa = $k ? (openssl_pkey_get_details($k)['rsa'] ?? NULL) : NULL;
    if (!$rsa) {
      return NULL;
    }
    return ['kty' => 'RSA', 'alg' => 'RS256', 'use' => 'sig', 'kid' => substr(hash('sha256', $pem), 0, 16), 'n' => self::b64($rsa['n']), 'e' => self::b64($rsa['e'])];
  }

  public static function b64(string $bin): string {
    return rtrim(strtr(base64_encode($bin), '+/', '-_'), '=');
  }

}
