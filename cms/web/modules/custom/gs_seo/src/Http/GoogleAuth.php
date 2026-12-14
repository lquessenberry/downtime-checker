<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Http;

use Drupal\Core\Cache\CacheBackendInterface;
use Drupal\gs_seo\Credentials;

/**
 * Google OAuth access tokens: service account JWT (Search Console, GA4) and a
 * refresh token (Google Ads). Tokens are cached, never logged.
 */
class GoogleAuth {

  public const SCOPE_GSC = 'https://www.googleapis.com/auth/webmasters.readonly';
  public const SCOPE_GA4 = 'https://www.googleapis.com/auth/analytics.readonly';

  public function __construct(
    private readonly Fetcher $fetcher,
    private readonly Credentials $credentials,
    private readonly CacheBackendInterface $cache,
  ) {}

  public function serviceAccountConfigured(): bool {
    $p = $this->credentials->get('GS_SEO_GOOGLE_SA_JSON');
    return $p !== NULL && is_readable($p);
  }

  public function serviceAccountToken(string $scope): ?string {
    $path = $this->credentials->get('GS_SEO_GOOGLE_SA_JSON');
    if ($path === NULL || !is_readable($path)) {
      return NULL;
    }
    $cid = 'gs_seo:gtoken:' . hash('sha256', $path . $scope);
    if ($c = $this->cache->get($cid)) {
      return (string) $c->data;
    }
    $sa = json_decode((string) file_get_contents($path), TRUE);
    if (!is_array($sa) || empty($sa['private_key']) || empty($sa['client_email'])) {
      return NULL;
    }
    $now = time();
    $b64 = static fn (string $s) => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
    $head = $b64((string) json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
    $claims = $b64((string) json_encode([
      'iss' => $sa['client_email'],
      'scope' => $scope,
      'aud' => 'https://oauth2.googleapis.com/token',
      'iat' => $now,
      'exp' => $now + 3600,
    ]));
    $sig = '';
    if (!openssl_sign($head . '.' . $claims, $sig, $sa['private_key'], 'sha256WithRSAEncryption')) {
      return NULL;
    }
    $r = $this->fetcher->api('POST', 'https://oauth2.googleapis.com/token', ['form_params' => [
      'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      'assertion' => $head . '.' . $claims . '.' . $b64($sig),
    ]]);
    $tok = json_decode($r['body'], TRUE)['access_token'] ?? NULL;
    if (is_string($tok)) {
      $this->cache->set($cid, $tok, $now + 3300);
    }
    return is_string($tok) ? $tok : NULL;
  }

  public function adsToken(): ?string {
    if (!$this->credentials->has('GS_SEO_ADS_CLIENT_ID', 'GS_SEO_ADS_CLIENT_SECRET', 'GS_SEO_ADS_REFRESH_TOKEN')) {
      return NULL;
    }
    $r = $this->fetcher->api('POST', 'https://oauth2.googleapis.com/token', ['form_params' => [
      'grant_type' => 'refresh_token',
      'client_id' => $this->credentials->get('GS_SEO_ADS_CLIENT_ID'),
      'client_secret' => $this->credentials->get('GS_SEO_ADS_CLIENT_SECRET'),
      'refresh_token' => $this->credentials->get('GS_SEO_ADS_REFRESH_TOKEN'),
    ]]);
    $tok = json_decode($r['body'], TRUE)['access_token'] ?? NULL;
    return is_string($tok) ? $tok : NULL;
  }

}
