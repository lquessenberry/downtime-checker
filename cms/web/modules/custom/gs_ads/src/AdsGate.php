<?php

declare(strict_types=1);

namespace Drupal\gs_ads;

use Drupal\Component\Utility\Html;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Config\ImmutableConfig;
use Drupal\Core\Extension\ModuleHandlerInterface;
use Drupal\Core\Render\Markup;
use Drupal\Core\Session\AccountInterface;
use Symfony\Component\HttpFoundation\RequestStack;

/**
 * The one place that decides whether a page may show ads.
 *
 * Order of checks for a path:
 *  1. It must match the allowlist (/tools, /tools/*, /demo/*, /wiki/*).
 *  2. It must not match a hard exclusion (nuclear tool, landings, pricing,
 *     account, admin, legal pages, the globe app, embeds).
 *  3. No word of the path may be a sensitive word (nuclear, hiroshima,
 *     memorial, missile, ...), and /demo/history-* is out unless allowed.
 *  4. The visitor must not be an ad-free paying Member (gs_tools AdGate).
 * An eligible page gets reserved, hidden slot containers. They only become
 * live ad units, and the AdSense script only loads, when ALL of these hold:
 * ads_enabled in config, GS_ADS_ENABLED=1 in the environment, a valid
 * publisher id, a slot id, and the consent gate (certified CMP) is ready.
 *
 * Per-domain layer (gs_ads.domains, see docs/ads-module.md): the request's
 * domain entry must exist, be enabled, and name the network; its brand must
 * allow that network (AdSense only on globalstatus, Adsterra only on
 * quietearth). The hard floor in AdRules (only /tools, /demo, /wiki; never
 * globe, nuclear, memorial, landings, pricing, account, checkout; never paying
 * members) applies on top of the editable lists and cannot be loosened.
 */
final class AdsGate {

  public const ENV_ENABLED = 'GS_ADS_ENABLED';
  public const ENV_PUBLISHER = 'GS_ADSENSE_PUBLISHER_ID';
  public const SLOTS = ['top', 'middle', 'bottom'];
  /** Google's AdSense certification authority id, the same for every publisher. */
  public const ADS_TXT_TAG = 'f08c47fec0942fa0';
  public const ADS_TXT_PENDING = '# ads.txt pending AdSense approval';

  public function __construct(
    private readonly ConfigFactoryInterface $configFactory,
    private readonly AccountInterface $current,
    private readonly RequestStack $requests,
    private readonly ModuleHandlerInterface $moduleHandler,
    private readonly AdDomains $domains,
  ) {}

  /** The domain entry for this request, or NULL (unknown host: no ads). */
  public function domainEntry(): ?array {
    return $this->domains->current();
  }

  /** The network this request may use: adsense, adsterra or none. */
  public function network(?string $path = NULL): string {
    $e = $this->domainEntry();
    if ($e === NULL) {
      return 'none';
    }
    $net = (string) ($e['network'] ?? 'none');
    // Belt and braces: QuietEarth paths and brand never get AdSense.
    if ($net === 'adsense' && Ads\AdProviders::isQuietEarthPath($path ?? $this->currentPath())) {
      return 'none';
    }
    return AdRules::networkAllowed($e, $net) ? $net : 'none';
  }

  /** Publisher id for the AdSense line and slots: env, then domain entry, then global config. */
  public function publisherFor(?array $entry): string {
    $env = getenv(self::ENV_PUBLISHER);
    if ($env !== FALSE && trim($env) !== '') {
      return self::normalizePublisher($env);
    }
    $own = self::normalizePublisher((string) ($entry['publisher_id'] ?? ''));
    return $own !== '' ? $own : $this->publisherId();
  }

  public function settings(): ImmutableConfig {
    return $this->configFactory->get('gs_ads.settings');
  }

  /** Env var wins; otherwise config. Returns "pub-" + 16 digits, or ''. */
  public function publisherId(): string {
    $env = getenv(self::ENV_PUBLISHER);
    $raw = ($env !== FALSE && trim($env) !== '') ? $env : (string) $this->settings()->get('publisher_id');
    return self::normalizePublisher($raw);
  }

  public static function normalizePublisher(string $raw): string {
    return AdRules::normalizePublisher($raw);
  }

  /** ads.txt body: the Google line when an id is set, else a harmless comment. */
  public function adsTxt(): string {
    // A configured domain gets its own body (QuietEarth never lists google.com).
    $entry = $this->domainEntry();
    if ($entry !== NULL) {
      $entry['publisher_id'] = ($entry['brand'] ?? '') === 'globalstatus' ? $this->publisherFor($entry) : '';
      $body = AdRules::adsTxt($entry);
      return ($entry['brand'] ?? '') === 'globalstatus' && str_starts_with($body, '#') ? self::ADS_TXT_PENDING . "\n" : $body;
    }
    $pub = $this->publisherId();
    return $pub !== '' ? 'google.com, ' . $pub . ', DIRECT, ' . self::ADS_TXT_TAG . "\n" : self::ADS_TXT_PENDING . "\n";
  }

  /** Config switch AND the env switch; the env var forces ads off unless it is exactly "1". */
  public function enabled(): bool {
    return (bool) $this->settings()->get('ads_enabled') && getenv(self::ENV_ENABLED) === '1';
  }

  public function consentReady(?string $path = NULL): bool {
    $mode = (string) ($this->settings()->get('consent_mode') ?: 'none');
    $ready = $mode === 'google_cmp';
    $context = ['path' => $path ?? $this->currentPath(), 'mode' => $mode];
    $this->moduleHandler->alter('gs_ads_consent', $ready, $context);
    return $ready;
  }

  public function currentPath(): string {
    $r = $this->requests->getCurrentRequest();
    return $r ? (rawurldecode($r->getPathInfo()) ?: '/') : '/';
  }

  public function isAdFree(?AccountInterface $account = NULL): bool {
    $account ??= $this->current;
    if ($account->isAnonymous()) {
      return FALSE;
    }
    // Paying roles (gs_member, gs_partner) never see ads.
    if (AdRules::hasPaidRole($account->getRoles())) {
      return TRUE;
    }
    // Any paid package (gs_auth entitlements, not counting free-with-sign-in).
    if (\Drupal::hasService('gs_auth.entitlements') && class_exists('\Drupal\gs_auth\Packages')) {
      $catalog = \Drupal\gs_auth\Packages::all();
      foreach (\Drupal::service('gs_auth.entitlements')->packages($account) as $key) {
        if (empty($catalog[$key]['free_with_signin'])) {
          return TRUE;
        }
      }
    }
    // And the paying-Member plan tier check gs_tools already uses.
    return \Drupal::service('gs_tools.ads')->isAdFree($account);
  }

  /**
   * Why a path can or cannot carry ads (ignores the on/off switches).
   *
   * @return array{eligible: bool, reason: string}
   */
  public function decide(?string $path = NULL, ?AccountInterface $account = NULL): array {
    $path = '/' . trim(strtolower($path ?? $this->currentPath()), '/');
    $cfg = $this->settings();
    $r = $this->requests->getCurrentRequest();
    if ($r && $r->query->get('embed') === '1') {
      return ['eligible' => FALSE, 'reason' => 'embedded view'];
    }
    if (($floor = AdRules::floorBlocks($path)) !== NULL) {
      return ['eligible' => FALSE, 'reason' => $floor];
    }
    if (!self::matchesAny($path, (array) $cfg->get('allow_paths'))) {
      return ['eligible' => FALSE, 'reason' => 'not on the allowlist'];
    }
    if (self::matchesAny($path, (array) $cfg->get('exclude_paths'))) {
      return ['eligible' => FALSE, 'reason' => 'hard exclusion'];
    }
    $words = preg_split('/[^a-z0-9]+/', $path, -1, PREG_SPLIT_NO_EMPTY) ?: [];
    $sensitive = array_map('strtolower', (array) $cfg->get('sensitive_words'));
    if (array_intersect($words, $sensitive)) {
      return ['eligible' => FALSE, 'reason' => 'sensitive topic'];
    }
    if (str_starts_with($path, '/demo/history-') && !$cfg->get('allow_history_demos')) {
      return ['eligible' => FALSE, 'reason' => 'casualty-heavy history demo'];
    }
    if ($this->isAdFree($account)) {
      return ['eligible' => FALSE, 'reason' => 'ad-free member'];
    }
    return ['eligible' => TRUE, 'reason' => 'eligible'];
  }

  /** TRUE only when the AdSense script may be added to this page. */
  public function scriptAllowed(?string $path = NULL): bool {
    return $this->enabled() && $this->network($path) === 'adsense'
      && $this->publisherFor($this->domainEntry()) !== ''
      && $this->decide($path)['eligible'] && $this->consentReady($path);
  }

  /** TRUE only when Adsterra zones may render on this page (QuietEarth brand domains). */
  public function adsterraAllowed(?string $path = NULL): bool {
    return $this->enabled() && $this->network($path) === 'adsterra' && $this->decide($path)['eligible'];
  }

  /**
   * Slot containers for the current page; none when the page is not eligible.
   *
   * @return list<array{id: string, name: string, live: bool, client: string, height: int, html: string|\Drupal\Core\Render\Markup}>
   */
  public function slots(string $page, ?string $path = NULL): array {
    if (!$this->decide($path)['eligible']) {
      return [];
    }
    $entry = $this->domainEntry();
    if ($this->adsterraAllowed($path)) {
      $out = [];
      foreach (self::SLOTS as $name) {
        $zone = (array) ($entry['slots'][$name] ?? []);
        $html = AdRules::adsterraHtml($zone);
        $height = max(50, min(600, (int) ($zone['height'] ?? 250)));
        $out[] = ['id' => 'gs-ad-' . $page . '-' . $name, 'name' => $name, 'live' => $html !== '', 'client' => $html !== '' ? 'adsterra' : '', 'height' => $height, 'html' => $html !== '' ? Markup::create($html) : ''];
      }
      return $out;
    }
    $script = $this->scriptAllowed($path);
    $client = $script ? 'ca-' . $this->publisherFor($entry) : '';
    // Domain slot ids win; the global slot ids are the fallback.
    $conf = (array) $this->settings()->get('slots');
    foreach ((array) ($entry['slots'] ?? []) as $n => $sc) {
      if (preg_replace('/\D/', '', (string) ($sc['slot_id'] ?? '')) !== '') {
        $conf[$n] = ['slot_id' => $sc['slot_id'], 'height' => $sc['height'] ?? ($conf[$n]['height'] ?? 250)];
      }
    }
    $out = [];
    foreach (self::SLOTS as $name) {
      $slotId = preg_replace('/\D/', '', (string) ($conf[$name]['slot_id'] ?? ''));
      $height = max(50, min(600, (int) ($conf[$name]['height'] ?? 250)));
      $live = $script && $slotId !== '';
      $html = '';
      if ($live) {
        $html = Markup::create('<ins class="adsbygoogle" style="display:block;width:100%;height:' . $height . 'px" data-ad-client="' . Html::escape($client) . '" data-ad-slot="' . Html::escape($slotId) . '" data-full-width-responsive="false"></ins>');
      }
      $out[] = ['id' => 'gs-ad-' . $page . '-' . $name, 'name' => $name, 'live' => $live, 'client' => $live ? $client : '', 'height' => $height, 'html' => $html];
    }
    return $out;
  }

  /** Path glob match: "/x/*" matches below /x; anything else is exact. */
  public static function matchesAny(string $path, array $patterns): bool {
    return AdRules::matchesAny($path, $patterns);
  }

}
