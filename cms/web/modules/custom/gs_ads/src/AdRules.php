<?php

declare(strict_types=1);

namespace Drupal\gs_ads;

/**
 * The hard ad rules, as plain PHP with no Drupal calls so they can be unit
 * tested on their own (tests/ads/ads-rules-unit.php).
 *
 * Nothing in config can loosen these. Config can only narrow them:
 *  - Ads only ever render under /tools, /demo and /wiki (ALLOWED_ROOTS).
 *  - The floor (FLOOR_PATHS, FLOOR_WORDS) always wins: globe, nuclear and
 *    memorial pages, landings, pricing, account, checkout and billing.
 *  - Paying members (PAID_ROLES or any paid package) never see ads.
 *  - Each domain has a brand. AdSense only for "globalstatus", Adsterra only
 *    for "quietearth" (BRAND_NETWORKS). AdSense never loads on QuietEarth.
 *  - Adsterra only in banner and native formats. Popunders, Social Bar,
 *    Smartlinks/direct links, push, interstitials and the like are refused.
 */
final class AdRules {

  public const BRANDS = ['globalstatus' => 'GlobalStatus', 'quietearth' => 'QuietEarth'];
  public const NETWORKS = ['none' => 'No ads', 'adsense' => 'Google AdSense', 'adsterra' => 'Adsterra'];
  /** Which networks a brand may use. */
  public const BRAND_NETWORKS = ['globalstatus' => ['none', 'adsense'], 'quietearth' => ['none', 'adsterra']];
  public const ADSTERRA_FORMATS = ['banner', 'native'];
  /** Named so validation can say why, not just "invalid". */
  public const FORBIDDEN_FORMATS = ['popunder', 'popup', 'pop', 'social_bar', 'socialbar', 'smartlink', 'direct_link', 'directlink', 'redirect', 'push', 'in_page_push', 'interstitial', 'vignette', 'anchor', 'auto', 'auto_ads', 'video_slider'];
  public const SLOTS = ['top', 'middle', 'bottom'];
  public const ALLOWED_ROOTS = ['/tools', '/demo', '/wiki'];
  public const FLOOR_PATHS = [
    '/', '/globe', '/globe/*', '/app', '/app/*', '/embed/*',
    '/l', '/l/*', '/pricing', '/pricing/*', '/subscribe/*',
    '/account', '/account/*', '/checkout', '/checkout/*', '/billing/*',
    '/user', '/user/*', '/admin', '/admin/*', '/gs-auth/*',
    '/quietearth', '/quietearth/*',
    '/tools/nuclear-blast-radius', '/demo/nuclear', '/demo/nuclear-*',
  ];
  public const FLOOR_WORDS = ['nuclear', 'nuke', 'nukes', 'hiroshima', 'nagasaki', 'memorial', 'atomic', 'pricing', 'checkout', 'account', 'billing', 'subscribe'];
  public const PAID_ROLES = ['gs_member', 'gs_partner'];
  public const DEFAULT_VERTICALS = ['general', 'scanners', 'radio', 'weather', 'history', 'sims', 'news', 'sky', 'roads', 'response'];
  public const ADS_TXT_GOOGLE_TAG = 'f08c47fec0942fa0';

  public static function normalizePath(string $path): string {
    $path = strtolower(rawurldecode($path));
    $path = (string) preg_replace('#/+#', '/', $path);
    return '/' . trim($path, '/');
  }

  /** Path glob match: "/x/*" matches below /x; "/x*" is a prefix; else exact. */
  public static function matchesAny(string $path, array $patterns): bool {
    foreach ($patterns as $p) {
      $p = '/' . trim(strtolower((string) $p), '/');
      if (str_ends_with($p, '/*')) {
        if (str_starts_with($path, substr($p, 0, -2) . '/')) {
          return TRUE;
        }
      }
      elseif (str_ends_with($p, '*')) {
        if (str_starts_with($path, substr($p, 0, -1))) {
          return TRUE;
        }
      }
      elseif ($path === $p) {
        return TRUE;
      }
    }
    return FALSE;
  }

  public static function withinAllowedRoots(string $path): bool {
    $path = self::normalizePath($path);
    foreach (self::ALLOWED_ROOTS as $root) {
      if ($path === $root || str_starts_with($path, $root . '/')) {
        return TRUE;
      }
    }
    return FALSE;
  }

  /** Why the hard floor blocks a path, or NULL when it does not. */
  public static function floorBlocks(string $path): ?string {
    $path = self::normalizePath($path);
    if (!self::withinAllowedRoots($path)) {
      return 'outside /tools, /demo and /wiki';
    }
    if (self::matchesAny($path, self::FLOOR_PATHS)) {
      return 'hard floor path';
    }
    $words = preg_split('/[^a-z0-9]+/', $path, -1, PREG_SPLIT_NO_EMPTY) ?: [];
    if (array_intersect($words, self::FLOOR_WORDS)) {
      return 'hard floor topic';
    }
    return NULL;
  }

  /** @param string[] $roles */
  public static function hasPaidRole(array $roles): bool {
    return (bool) array_intersect($roles, self::PAID_ROLES);
  }

  public static function normalizeHost(string $host): string {
    $host = strtolower(trim($host));
    $host = (string) preg_replace('#^[a-z]+://#', '', $host);
    $host = explode('/', $host)[0];
    return (string) preg_replace('/:\d+$/', '', $host);
  }

  /** "*.example.com" matches any subdomain (not the bare domain). */
  public static function hostMatches(string $host, array $patterns): bool {
    $host = self::normalizeHost($host);
    foreach ($patterns as $p) {
      $p = self::normalizeHost((string) $p);
      if ($p === '') {
        continue;
      }
      if (str_starts_with($p, '*.')) {
        if (str_ends_with($host, substr($p, 1))) {
          return TRUE;
        }
      }
      elseif ($host === $p) {
        return TRUE;
      }
    }
    return FALSE;
  }

  /**
   * The domain entry for a request: Domain module record id first, then host.
   *
   * @param array<string, array<string, mixed>> $entries
   * @return array<string, mixed>|null
   *   The entry with its key as "id", or NULL (unknown host: never ads).
   */
  public static function resolve(array $entries, string $host, ?string $domainId = NULL): ?array {
    if ($domainId !== NULL && $domainId !== '') {
      foreach ($entries as $id => $e) {
        if ((string) ($e['domain_id'] ?? '') === $domainId) {
          return ['id' => (string) $id] + $e;
        }
      }
    }
    foreach ($entries as $id => $e) {
      if (self::hostMatches($host, (array) ($e['hosts'] ?? []))) {
        return ['id' => (string) $id] + $e;
      }
    }
    return NULL;
  }

  public static function normalizePublisher(string $raw): string {
    $raw = strtolower(trim($raw));
    if (str_starts_with($raw, 'ca-')) {
      $raw = substr($raw, 3);
    }
    return preg_match('/^pub-\d{16}$/', $raw) ? $raw : '';
  }

  /** Adsterra zone key: 32 lowercase hex characters. */
  public static function validAdsterraKey(string $key): bool {
    return (bool) preg_match('/^[a-f0-9]{32}$/', $key);
  }

  /** Adsterra invoke.js URL, normalised to https, or '' when it is not one. */
  public static function adsterraSrc(string $src, string $key): string {
    $src = trim($src);
    if (str_starts_with($src, '//')) {
      $src = 'https:' . $src;
    }
    if (!preg_match('#^https://[a-z0-9.-]+\.[a-z]{2,}/[a-z0-9/]+/invoke\.js$#', $src)) {
      return '';
    }
    return str_contains($src, $key) ? $src : '';
  }

  /** May this entry use this network right now (ignores the global switch). */
  public static function networkAllowed(array $entry, string $network): bool {
    $brand = (string) ($entry['brand'] ?? '');
    return !empty($entry['enabled'])
      && $network !== 'none'
      && ($entry['network'] ?? '') === $network
      && in_array($network, self::BRAND_NETWORKS[$brand] ?? [], TRUE);
  }

  /**
   * Validation errors for one domain entry (empty list = valid).
   *
   * @return list<string>
   */
  public static function validateDomain(array $e, string $id = ''): array {
    $err = [];
    if ($id !== '' && !preg_match('/^[a-z0-9_]{2,64}$/', $id)) {
      $err[] = 'The id must be 2-64 lowercase letters, digits or underscores.';
    }
    $brand = (string) ($e['brand'] ?? '');
    $network = (string) ($e['network'] ?? 'none');
    if ($brand === '') {
      // Unassigned: a placeholder for a domain whose brand Lee has not picked.
      if ($network !== 'none' || !empty($e['enabled'])) {
        $err[] = 'Pick a brand (globalstatus or quietearth) before choosing a network or enabling ads.';
      }
    }
    elseif (!isset(self::BRANDS[$brand])) {
      $err[] = 'Brand must be globalstatus or quietearth (or left unassigned).';
    }
    if (!isset(self::NETWORKS[$network])) {
      $err[] = 'Network must be none, adsense or adsterra.';
    }
    elseif (isset(self::BRANDS[$brand]) && !in_array($network, self::BRAND_NETWORKS[$brand], TRUE)) {
      $err[] = $network === 'adsense'
        ? 'AdSense never runs on a QuietEarth domain.'
        : 'Adsterra is only for QuietEarth domains; GlobalStatus domains use AdSense.';
    }
    if (!preg_match('/^[a-z0-9_]{2,40}$/', (string) ($e['vertical'] ?? ''))) {
      $err[] = 'Vertical must be a short machine name like scanners or weather.';
    }
    $hosts = array_filter(array_map([self::class, 'normalizeHost'], (array) ($e['hosts'] ?? [])));
    if (!$hosts && (string) ($e['domain_id'] ?? '') === '') {
      $err[] = 'Give at least one host name (or a Domain module record).';
    }
    foreach ($hosts as $h) {
      if (!preg_match('/^(\*\.)?[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/', $h)) {
        $err[] = 'Not a host name: ' . $h;
      }
    }
    $pub = trim((string) ($e['publisher_id'] ?? ''));
    if ($pub !== '' && self::normalizePublisher($pub) === '') {
      $err[] = 'A publisher id looks like pub-1234567890123456.';
    }
    if ($brand === 'quietearth' && $pub !== '') {
      $err[] = 'A QuietEarth domain must not carry an AdSense publisher id.';
    }
    foreach ((array) ($e['slots'] ?? []) as $name => $s) {
      if (!in_array($name, self::SLOTS, TRUE)) {
        $err[] = 'Unknown slot: ' . $name;
        continue;
      }
      $format = strtolower(trim((string) ($s['format'] ?? '')));
      $key = trim((string) ($s['key'] ?? ''));
      if ($format === '' && $key === '') {
        continue;
      }
      if ($brand !== 'quietearth' || $network !== 'adsterra') {
        $err[] = 'Slot ' . $name . ': Adsterra zones only go on QuietEarth domains with the Adsterra network.';
        continue;
      }
      if (in_array($format, self::FORBIDDEN_FORMATS, TRUE)) {
        $err[] = 'Slot ' . $name . ': the ' . $format . ' format is not allowed. Only banner and native ads, never popunders, redirects, push or interstitials.';
      }
      elseif (!in_array($format, self::ADSTERRA_FORMATS, TRUE)) {
        $err[] = 'Slot ' . $name . ': format must be banner or native.';
      }
      if (!self::validAdsterraKey($key)) {
        $err[] = 'Slot ' . $name . ': the Adsterra key is 32 hex characters.';
      }
      $src = trim((string) ($s['src'] ?? ''));
      if ($format === 'native' && $src === '') {
        $err[] = 'Slot ' . $name . ': a native zone needs the invoke.js URL Adsterra gives you.';
      }
      if ($src !== '' && self::validAdsterraKey($key) && self::adsterraSrc($src, $key) === '') {
        $err[] = 'Slot ' . $name . ': the script URL must be the https invoke.js URL for this key.';
      }
      if ($format === 'banner') {
        $w = (int) ($s['width'] ?? 0);
        $h = (int) ($s['height'] ?? 0);
        if ($w < 120 || $w > 970 || $h < 50 || $h > 600) {
          $err[] = 'Slot ' . $name . ': banner size must be a fixed width 120-970 and height 50-600.';
        }
      }
    }
    foreach ((array) ($e['ads_txt'] ?? []) as $line) {
      $line = trim((string) $line);
      if ($line === '' || str_starts_with($line, '#')) {
        continue;
      }
      if ($brand === 'quietearth' && preg_match('/^google\.com\s*,/i', $line)) {
        $err[] = 'ads.txt for a QuietEarth domain must never list google.com.';
      }
      if (!preg_match('/^[a-z0-9.-]+\s*,\s*[^,]+\s*,\s*(DIRECT|RESELLER)(\s*,\s*[^,]+)?$/i', $line) && !preg_match('/^(contact|subdomain|ownerdomain|managerdomain)=/i', $line)) {
        $err[] = 'Not an ads.txt record: ' . $line;
      }
    }
    return $err;
  }

  /** ads.txt body for one domain entry. */
  public static function adsTxt(array $entry, string $fallbackPublisher = ''): string {
    $lines = [];
    $brand = (string) ($entry['brand'] ?? '');
    if ($brand === 'globalstatus') {
      $pub = self::normalizePublisher((string) ($entry['publisher_id'] ?? '')) ?: self::normalizePublisher($fallbackPublisher);
      if ($pub !== '') {
        $lines[] = 'google.com, ' . $pub . ', DIRECT, ' . self::ADS_TXT_GOOGLE_TAG;
      }
    }
    foreach ((array) ($entry['ads_txt'] ?? []) as $line) {
      $line = trim((string) $line);
      if ($line === '' || ($brand === 'quietearth' && preg_match('/^google\.com\s*,/i', $line))) {
        continue;
      }
      if (!in_array($line, $lines, TRUE)) {
        $lines[] = $line;
      }
    }
    return $lines ? implode("\n", $lines) . "\n" : "# ads.txt: no authorized sellers yet\n";
  }

  /** Markup for one Adsterra zone ('' when the zone is not valid). */
  public static function adsterraHtml(array $zone): string {
    $format = (string) ($zone['format'] ?? '');
    $key = (string) ($zone['key'] ?? '');
    if (!in_array($format, self::ADSTERRA_FORMATS, TRUE) || !self::validAdsterraKey($key)) {
      return '';
    }
    if ($format === 'banner') {
      $w = max(120, min(970, (int) ($zone['width'] ?? 300)));
      $h = max(50, min(600, (int) ($zone['height'] ?? 250)));
      $src = self::adsterraSrc((string) ($zone['src'] ?? ''), $key) ?: 'https://www.highperformanceformat.com/' . $key . '/invoke.js';
      $opts = json_encode(['key' => $key, 'format' => 'iframe', 'height' => $h, 'width' => $w, 'params' => new \stdClass()], JSON_UNESCAPED_SLASHES);
      return '<div class="gs-adsterra gs-adsterra--banner" style="width:' . $w . 'px;height:' . $h . 'px;max-width:100%;margin:0 auto"><script>atOptions = ' . $opts . ';<\/script><script src="' . htmlspecialchars($src, ENT_QUOTES) . '"><\/script></div>';
    }
    $src = self::adsterraSrc((string) ($zone['src'] ?? ''), $key);
    if ($src === '') {
      return '';
    }
    return '<div class="gs-adsterra gs-adsterra--native"><script async data-cfasync="false" src="' . htmlspecialchars($src, ENT_QUOTES) . '"><\/script><div id="container-' . $key . '"></div></div>';
  }

  public static function ecpm(float $revenue, int $impressions): ?float {
    return $impressions > 0 ? round($revenue / $impressions * 1000, 4) : NULL;
  }

  /**
   * Rows from an Adsterra /stats.json response (grouped by date).
   *
   * @return list<array{day: string, impressions: int, clicks: int, revenue: float}>
   */
  public static function parseAdsterraStats(array $json): array {
    $items = $json['items'] ?? $json['data'] ?? (array_is_list($json) ? $json : []);
    $out = [];
    foreach ((array) $items as $it) {
      if (!is_array($it)) {
        continue;
      }
      $day = substr((string) ($it['date'] ?? $it['day'] ?? ''), 0, 10);
      if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $day)) {
        continue;
      }
      $out[] = [
        'day' => $day,
        'impressions' => (int) ($it['impression'] ?? $it['impressions'] ?? 0),
        'clicks' => (int) ($it['clicks'] ?? $it['click'] ?? 0),
        'revenue' => (float) ($it['revenue'] ?? 0),
      ];
    }
    return $out;
  }

  /**
   * Rows from an AdSense report CSV export (Date, Site or Domain, Impressions,
   * Clicks, Estimated earnings). Columns are found by header name.
   *
   * @return array{rows: list<array{day: string, site: string, impressions: int, clicks: int, revenue: float}>, error: string}
   */
  public static function parseAdsenseCsv(string $csv): array {
    $lines = preg_split('/\R/', trim(preg_replace('/^\xEF\xBB\xBF/', '', $csv) ?? '')) ?: [];
    if (count($lines) < 2) {
      return ['rows' => [], 'error' => 'The file has no data rows.'];
    }
    $head = array_map(static fn ($h) => strtolower(trim((string) $h)), str_getcsv(array_shift($lines), ',', '"', ''));
    $find = static function (array $wants) use ($head): ?int {
      foreach ($wants as $w) {
        foreach ($head as $i => $h) {
          if ($h === $w) {
            return $i;
          }
        }
      }
      foreach ($wants as $w) {
        foreach ($head as $i => $h) {
          if (str_contains($h, $w)) {
            return $i;
          }
        }
      }
      return NULL;
    };
    $cDate = $find(['date', 'day']);
    $cSite = $find(['site', 'domain name', 'domain', 'url channel', 'url']);
    $cImp = $find(['impressions', 'ad impressions']);
    $cClk = $find(['clicks']);
    $cRev = $find(['estimated earnings', 'earnings', 'revenue']);
    if ($cDate === NULL || $cSite === NULL || $cRev === NULL) {
      return ['rows' => [], 'error' => 'Need Date, Site (or Domain) and Estimated earnings columns.'];
    }
    $num = static fn ($v) => (float) preg_replace('/[^0-9.\-]/', '', (string) $v);
    $rows = [];
    foreach ($lines as $line) {
      if (trim($line) === '') {
        continue;
      }
      $c = str_getcsv($line, ',', '"', '');
      $ts = strtotime((string) ($c[$cDate] ?? ''));
      if ($ts === FALSE) {
        continue;
      }
      $rows[] = [
        'day' => gmdate('Y-m-d', $ts),
        'site' => self::normalizeHost((string) ($c[$cSite] ?? '')),
        'impressions' => $cImp === NULL ? 0 : (int) $num($c[$cImp] ?? 0),
        'clicks' => $cClk === NULL ? 0 : (int) $num($c[$cClk] ?? 0),
        'revenue' => $num($c[$cRev] ?? 0),
      ];
    }
    return ['rows' => $rows, 'error' => $rows ? '' : 'No rows with a readable date.'];
  }

}
