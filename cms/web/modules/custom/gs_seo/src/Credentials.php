<?php

declare(strict_types=1);

namespace Drupal\gs_seo;

use Drupal\Core\Site\Settings;

/**
 * API credentials from environment variables or settings.php, never from
 * config or the repo. settings.php form: $settings['gs_seo']['GS_SEO_BING_KEY'] = '...';
 */
final class Credentials {

  /** Name => what it is and whether it is optional. */
  public const KNOWN = [
    'GS_SEO_GOOGLE_SA_JSON' => 'Path to a Google Cloud service account JSON key file. Add the service account email as a user on each Search Console property and as a Viewer on the GA4 property.',
    'GS_SEO_GA4_PROPERTY' => 'GA4 property ID (numbers only) for the Data API.',
    'GS_SEO_GOOGLE_API_KEY' => 'Google Cloud API key restricted to PageSpeed Insights API and Chrome UX Report API (free). PSI works without it at a low shared quota; CrUX needs it.',
    'GS_SEO_BING_KEY' => 'Bing Webmaster Tools API key (Settings > API access).',
    'GS_SEO_OPR_KEY' => 'Open PageRank API key (free account at keywordseverywhere.com/openpagerank; the free key is bound to one IPv4, so register the server egress IP).',
    'GS_SEO_CF_RADAR_TOKEN' => 'Cloudflare API token with the Radar read permission (free account).',
    'GS_SEO_INDEXNOW_KEY' => 'IndexNow key (any 8-128 hex chars you pick). gs_seo serves it at /{key}.txt when set.',
    'GS_SEO_ADS_DEVELOPER_TOKEN' => 'Optional. Google Ads API developer token, for Keyword Planner CPC and competition.',
    'GS_SEO_ADS_CUSTOMER_ID' => 'Optional. Google Ads customer ID (digits only).',
    'GS_SEO_ADS_LOGIN_CUSTOMER_ID' => 'Optional. Manager account ID if access goes through a manager account.',
    'GS_SEO_ADS_CLIENT_ID' => 'Optional. OAuth client ID for Google Ads.',
    'GS_SEO_ADS_CLIENT_SECRET' => 'Optional. OAuth client secret for Google Ads.',
    'GS_SEO_ADS_REFRESH_TOKEN' => 'Optional. OAuth refresh token for the Ads user.',
    'GS_SEO_REDDIT_CLIENT_ID' => 'Dormant. Only for an already-approved Reddit app (new access closed Oct 31, 2026).',
    'GS_SEO_REDDIT_CLIENT_SECRET' => 'Optional. Reddit script app secret.',
  ];

  public function get(string $name): ?string {
    $v = getenv($name);
    if ($v !== FALSE && $v !== '') {
      return $v;
    }
    $s = Settings::get('gs_seo', []);
    $v = is_array($s) ? ($s[$name] ?? NULL) : NULL;
    return is_string($v) && $v !== '' ? $v : NULL;
  }

  public function has(string ...$names): bool {
    foreach ($names as $n) {
      if ($this->get($n) === NULL) {
        return FALSE;
      }
    }
    return TRUE;
  }

  /**
   * Which credentials are set (never their values).
   *
   * @return array<string, array{set: bool, about: string}>
   */
  public function status(): array {
    $out = [];
    foreach (self::KNOWN as $k => $about) {
      $out[$k] = ['set' => $this->get($k) !== NULL, 'about' => $about];
    }
    return $out;
  }

}
