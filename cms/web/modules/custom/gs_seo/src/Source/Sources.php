<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Source;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\gs_seo\Credentials;
use Drupal\gs_seo\Http\Fetcher;
use Drupal\gs_seo\Http\GoogleAuth;

/**
 * Every free data source gs_seo reads. Each method returns plain arrays and
 * never throws for a missing credential: it returns ['error' => ...] instead,
 * so bots can see what is not connected yet.
 *
 * No method fetches a search results page. Autocomplete endpoints return JSON
 * suggestion lists; they are cached for a week and rate limited.
 */
class Sources {

  public const ADS_API_VERSION = 'v21';
  private const WEEK = 604800;
  private const DAY = 86400;

  public function __construct(
    private readonly Fetcher $fetcher,
    private readonly GoogleAuth $auth,
    private readonly Credentials $credentials,
    private readonly ConfigFactoryInterface $configFactory,
  ) {}

  private function cfg(string $k): mixed {
    return $this->configFactory->get('gs_seo.settings')->get($k);
  }

  private static function json(array $r): mixed {
    return $r['status'] >= 200 && $r['status'] < 300 ? json_decode($r['body'], TRUE) : NULL;
  }

  private static function err(array $r, string $what): array {
    return ['error' => "$what answered HTTP {$r['status']}", 'detail' => mb_substr($r['body'], 0, 300)];
  }

  /**
   * Autocomplete suggestions from one engine.
   *
   * @return list<string>|array{error: string}
   */
  public function autocomplete(string $engine, string $q): array {
    $hl = (string) ($this->cfg('locale') ?: 'en');
    $gl = (string) ($this->cfg('country') ?: 'us');
    $e = rawurlencode($q);
    [$url, $pick] = match ($engine) {
      'google' => ["https://suggestqueries.google.com/complete/search?client=firefox&hl=$hl&gl=$gl&q=$e", static fn ($j) => $j[1] ?? []],
      'youtube' => ["https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&hl=$hl&gl=$gl&q=$e", static fn ($j) => $j[1] ?? []],
      'bing' => ["https://api.bing.com/osjson.aspx?query=$e&market=$hl-" . strtoupper($gl), static fn ($j) => $j[1] ?? []],
      'duckduckgo' => ["https://duckduckgo.com/ac/?q=$e&type=list", static fn ($j) => $j[1] ?? []],
      'wikipedia' => ["https://$hl.wikipedia.org/w/api.php?action=opensearch&format=json&limit=10&search=$e", static fn ($j) => $j[1] ?? []],
      'amazon' => ["https://completion.amazon.com/api/2017/suggestions?mid=ATVPDKIKX0DER&alias=aps&prefix=$e", static fn ($j) => array_column($j['suggestions'] ?? [], 'value')],
      default => [NULL, NULL],
    };
    if ($url === NULL) {
      return ['error' => "Unknown engine $engine"];
    }
    $r = $this->fetcher->api('GET', $url, ['headers' => ['Accept' => 'application/json']], self::WEEK, 1.0);
    $j = self::json($r);
    if (!is_array($j)) {
      return self::err($r, $engine . ' autocomplete');
    }
    return array_values(array_filter(array_map('strval', (array) $pick($j))));
  }

  /**
   * Wikipedia pageviews for an article over the last N days (user agents only).
   *
   * @return array{article: string, total: int, daily_avg: float, monthly: int}|array{error: string}
   */
  public function wikiPageviews(string $article, int $days = 30): array {
    $hl = (string) ($this->cfg('locale') ?: 'en');
    $end = gmdate('Ymd', time() - 2 * self::DAY);
    $start = gmdate('Ymd', time() - $days * self::DAY);
    $a = rawurlencode(str_replace(' ', '_', ucfirst(trim($article))));
    $r = $this->fetcher->api('GET', "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/$hl.wikipedia/all-access/user/$a/daily/$start/$end", [], self::DAY, 0.2);
    $j = self::json($r);
    if (!isset($j['items'])) {
      return self::err($r, 'Wikimedia pageviews');
    }
    $total = array_sum(array_column($j['items'], 'views'));
    return ['article' => $article, 'total' => (int) $total, 'daily_avg' => round($total / max(1, count($j['items'])), 1), 'monthly' => (int) round($total / max(1, count($j['items'])) * 30)];
  }

  /**
   * Search Console searchAnalytics.query.
   *
   * @param list<string> $dimensions e.g. ['date'], ['query', 'page']
   * @return list<array<string, mixed>>|array{error: string}
   */
  public function gscQuery(string $site, string $start, string $end, array $dimensions, int $rowLimit = 5000, array $filters = []): array {
    $tok = $this->auth->serviceAccountToken(GoogleAuth::SCOPE_GSC);
    if ($tok === NULL) {
      return ['error' => 'Search Console is not connected (GS_SEO_GOOGLE_SA_JSON).'];
    }
    $body = ['startDate' => $start, 'endDate' => $end, 'dimensions' => $dimensions, 'rowLimit' => $rowLimit, 'dataState' => 'final'];
    if ($filters) {
      $body['dimensionFilterGroups'] = [['filters' => $filters]];
    }
    $r = $this->fetcher->api('POST', 'https://searchconsole.googleapis.com/webmasters/v3/sites/' . rawurlencode($site) . '/searchAnalytics/query', ['headers' => ['Authorization' => "Bearer $tok"], 'json' => $body], 3600, 0.3);
    $j = self::json($r);
    if (!is_array($j)) {
      return self::err($r, 'Search Console');
    }
    $out = [];
    foreach ($j['rows'] ?? [] as $row) {
      $o = [];
      foreach ($dimensions as $i => $d) {
        $o[$d] = $row['keys'][$i] ?? '';
      }
      $out[] = $o + ['clicks' => (int) $row['clicks'], 'impressions' => (int) $row['impressions'], 'ctr' => (float) $row['ctr'], 'position' => (float) $row['position']];
    }
    return $out;
  }

  /**
   * Search Console URL Inspection: index status of one URL (quota 2,000 a day per property).
   */
  public function gscInspect(string $site, string $url): array {
    $tok = $this->auth->serviceAccountToken(GoogleAuth::SCOPE_GSC);
    if ($tok === NULL) {
      return ['error' => 'Search Console is not connected (GS_SEO_GOOGLE_SA_JSON).'];
    }
    $r = $this->fetcher->api('POST', 'https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', ['headers' => ['Authorization' => "Bearer $tok"], 'json' => ['inspectionUrl' => $url, 'siteUrl' => $site]], self::DAY, 0.3);
    $j = self::json($r);
    return is_array($j) ? ($j['inspectionResult']['indexStatusResult'] ?? []) : self::err($r, 'URL Inspection');
  }

  /**
   * Bing Webmaster Tools JSON API.
   */
  public function bing(string $method, array $params = []): array {
    $key = $this->credentials->get('GS_SEO_BING_KEY');
    if ($key === NULL) {
      return ['error' => 'Bing Webmaster Tools is not connected (GS_SEO_BING_KEY).'];
    }
    $r = $this->fetcher->api('GET', 'https://ssl.bing.com/webmaster/api.svc/json/' . $method . '?' . http_build_query($params + ['apikey' => $key]), [], 3600, 0.5);
    $j = self::json($r);
    return is_array($j) ? (array) ($j['d'] ?? []) : self::err($r, "Bing $method");
  }

  /**
   * Bing keyword research: weekly impressions for a query (GetKeywordStats).
   */
  public function bingKeyword(string $q): array {
    $country = (string) ($this->cfg('country') ?: 'us');
    $hl = (string) ($this->cfg('locale') ?: 'en');
    return $this->bing('GetKeywordStats', ['q' => $q, 'country' => $country, 'language' => $hl . '-' . strtoupper($country)]);
  }

  /**
   * GA4 Data API runReport.
   */
  public function ga4(array $body): array {
    $prop = $this->credentials->get('GS_SEO_GA4_PROPERTY');
    $tok = $this->auth->serviceAccountToken(GoogleAuth::SCOPE_GA4);
    if ($prop === NULL || $tok === NULL) {
      return ['error' => 'GA4 is not connected (GS_SEO_GA4_PROPERTY and GS_SEO_GOOGLE_SA_JSON).'];
    }
    $r = $this->fetcher->api('POST', "https://analyticsdata.googleapis.com/v1beta/properties/$prop:runReport", ['headers' => ['Authorization' => "Bearer $tok"], 'json' => $body], 3600, 0.3);
    $j = self::json($r);
    return is_array($j) ? $j : self::err($r, 'GA4 Data API');
  }

  /**
   * PageSpeed Insights (Lighthouse lab score plus field data when present).
   */
  public function pageSpeed(string $url, string $strategy = 'mobile'): array {
    $q = ['url' => $url, 'strategy' => $strategy, 'category' => 'performance'];
    if ($k = $this->credentials->get('GS_SEO_GOOGLE_API_KEY')) {
      $q['key'] = $k;
    }
    $r = $this->fetcher->api('GET', 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed?' . http_build_query($q), ['timeout' => 90], self::DAY, 1.0);
    $j = self::json($r);
    if (!is_array($j)) {
      return self::err($r, 'PageSpeed Insights');
    }
    $field = [];
    foreach (($j['loadingExperience']['metrics'] ?? []) as $m => $v) {
      $field[$m] = $v['percentile'] ?? NULL;
    }
    $audits = $j['lighthouseResult']['audits'] ?? [];
    return [
      'url' => $url,
      'strategy' => $strategy,
      'performance' => isset($j['lighthouseResult']['categories']['performance']['score']) ? (int) round(100 * $j['lighthouseResult']['categories']['performance']['score']) : NULL,
      'lab' => [
        'lcp_ms' => $audits['largest-contentful-paint']['numericValue'] ?? NULL,
        'cls' => $audits['cumulative-layout-shift']['numericValue'] ?? NULL,
        'tbt_ms' => $audits['total-blocking-time']['numericValue'] ?? NULL,
      ],
      'field' => $field,
    ];
  }

  /**
   * Chrome UX Report p75 field metrics for an origin or URL (needs a free API key).
   */
  public function crux(string $originOrUrl, string $formFactor = 'PHONE'): array {
    $k = $this->credentials->get('GS_SEO_GOOGLE_API_KEY');
    if ($k === NULL) {
      return ['error' => 'CrUX needs GS_SEO_GOOGLE_API_KEY.'];
    }
    $isUrl = substr_count($originOrUrl, '/') > 2;
    $r = $this->fetcher->api('POST', 'https://chromeuxreport.googleapis.com/v1/records:queryRecord?key=' . rawurlencode($k), ['json' => [$isUrl ? 'url' : 'origin' => rtrim($originOrUrl, $isUrl ? '' : '/'), 'formFactor' => $formFactor]], self::DAY, 0.3);
    $j = self::json($r);
    if (!is_array($j)) {
      return $r['status'] === 404 ? ['error' => 'Not enough Chrome traffic for CrUX data yet.'] : self::err($r, 'CrUX');
    }
    $out = [];
    foreach (($j['record']['metrics'] ?? []) as $m => $v) {
      $out[$m] = $v['percentiles']['p75'] ?? NULL;
    }
    return $out;
  }

  /**
   * Common Crawl URL index: pages captured for a domain (latest crawl).
   *
   * @return list<string>|array{error: string}
   */
  public function commonCrawlUrls(string $domain, int $limit = 500): array {
    $info = self::json($this->fetcher->api('GET', 'https://index.commoncrawl.org/collinfo.json', [], self::WEEK, 1.0));
    if (!is_array($info) || !$info) {
      return ['error' => 'Common Crawl index list unavailable.'];
    }
    // The newest index is sometimes busy; fall back to the two before it.
    $r = ['status' => 0, 'body' => '', 'headers' => [], 'url' => ''];
    foreach (array_slice($info, 0, 3) as $col) {
      $r = $this->fetcher->api('GET', $col['cdx-api'] . '?' . http_build_query(['url' => $domain . '/*', 'output' => 'json', 'limit' => $limit, 'filter' => 'status:200', 'fl' => 'url']), ['timeout' => 60], self::WEEK, 2.0);
      if ($r['status'] === 200 || $r['status'] === 404) {
        break;
      }
    }
    if ($r['status'] === 404) {
      return [];
    }
    if ($r['status'] !== 200) {
      return self::err($r, 'Common Crawl index');
    }
    $urls = [];
    foreach (preg_split('/\n/', trim($r['body'])) ?: [] as $line) {
      $u = json_decode($line, TRUE)['url'] ?? NULL;
      if (is_string($u)) {
        $urls[$u] = TRUE;
      }
    }
    return array_keys($urls);
  }

  /**
   * Open PageRank (now run by Keywords Everywhere): bulk lookup, up to 100
   * domains a call. Free keys: 30,000 domains a month, 60 requests a minute,
   * and calls must come from the one IPv4 address set on the account.
   */
  public function openPageRank(array $domains): array {
    $k = $this->credentials->get('GS_SEO_OPR_KEY');
    if ($k === NULL) {
      return ['error' => 'Open PageRank needs GS_SEO_OPR_KEY (free).'];
    }
    $r = $this->fetcher->api('POST', 'https://openpagerank.keywordseverywhere.com/v1/domains/bulk', [
      'headers' => ['Authorization' => "Bearer $k"],
      'json' => ['domains' => array_values(array_slice($domains, 0, 100)), 'include_history' => FALSE],
    ], self::WEEK, 1.1);
    $j = self::json($r);
    if (!is_array($j)) {
      return self::err($r, 'Open PageRank');
    }
    $out = [];
    foreach ($j['results'] ?? [] as $row) {
      $out[(string) $row['domain']] = ['page_rank' => isset($row['open_page_rank']) ? (float) $row['open_page_rank'] : NULL, 'rank' => isset($row['rank']) ? (int) $row['rank'] : NULL];
    }
    return $out;
  }

  public function tranco(string $domain): ?int {
    $j = self::json($this->fetcher->api('GET', 'https://tranco-list.eu/api/ranks/domain/' . rawurlencode($domain), [], self::WEEK, 1.1));
    $ranks = is_array($j) ? ($j['ranks'] ?? []) : [];
    return $ranks ? (int) $ranks[0]['rank'] : NULL;
  }

  public function radarRank(string $domain): ?int {
    $t = $this->credentials->get('GS_SEO_CF_RADAR_TOKEN');
    if ($t === NULL) {
      return NULL;
    }
    $j = self::json($this->fetcher->api('GET', 'https://api.cloudflare.com/client/v4/radar/ranking/domain/' . rawurlencode($domain), ['headers' => ['Authorization' => "Bearer $t"]], self::WEEK, 0.5));
    $rank = NULL;
    array_walk_recursive($j, static function ($v, $k) use (&$rank): void {
      if ($rank === NULL && $k === 'rank' && is_numeric($v)) {
        $rank = (int) $v;
      }
    });
    return $rank;
  }

  /**
   * Wayback Machine: year of the first capture and a capture count sample.
   */
  public function wayback(string $domain): array {
    $r = $this->fetcher->api('GET', 'https://web.archive.org/cdx/search/cdx?' . http_build_query(['url' => $domain, 'output' => 'json', 'limit' => 1, 'fl' => 'timestamp']), ['timeout' => 30], self::WEEK, 1.5);
    $j = self::json($r);
    $ts = is_array($j) && isset($j[1][0]) ? (string) $j[1][0] : NULL;
    return ['first_capture' => $ts, 'first_seen_year' => $ts ? (int) substr($ts, 0, 4) : NULL];
  }

  /**
   * Hacker News stories (Algolia API, free, no key).
   */
  public function hackerNews(string $q, int $n = 20): array {
    $j = self::json($this->fetcher->api('GET', 'https://hn.algolia.com/api/v1/search?' . http_build_query(['query' => $q, 'tags' => 'story', 'hitsPerPage' => $n]), [], self::DAY, 0.5));
    return array_map(static fn ($h) => ['title' => $h['title'] ?? '', 'url' => $h['url'] ?? '', 'points' => $h['points'] ?? 0, 'comments' => $h['num_comments'] ?? 0, 'created' => $h['created_at'] ?? ''], (array) ($j['hits'] ?? []));
  }

  /**
   * Reddit search via the Data API (optional app credentials).
   */
  public function reddit(string $q, int $n = 25): array {
    if (!$this->credentials->has('GS_SEO_REDDIT_CLIENT_ID', 'GS_SEO_REDDIT_CLIENT_SECRET')) {
      return ['error' => 'Reddit is optional and not connected (GS_SEO_REDDIT_CLIENT_ID/SECRET).'];
    }
    $t = self::json($this->fetcher->api('POST', 'https://www.reddit.com/api/v1/access_token', ['auth' => [$this->credentials->get('GS_SEO_REDDIT_CLIENT_ID'), $this->credentials->get('GS_SEO_REDDIT_CLIENT_SECRET')], 'form_params' => ['grant_type' => 'client_credentials']]))['access_token'] ?? NULL;
    if (!$t) {
      return ['error' => 'Reddit token request failed.'];
    }
    $j = self::json($this->fetcher->api('GET', 'https://oauth.reddit.com/search?' . http_build_query(['q' => $q, 'limit' => $n, 'sort' => 'relevance', 't' => 'year']), ['headers' => ['Authorization' => "Bearer $t"]], self::DAY, 1.0));
    return array_map(static fn ($c) => ['title' => $c['data']['title'] ?? '', 'subreddit' => $c['data']['subreddit'] ?? '', 'score' => $c['data']['score'] ?? 0, 'comments' => $c['data']['num_comments'] ?? 0, 'url' => 'https://www.reddit.com' . ($c['data']['permalink'] ?? '')], (array) ($j['data']['children'] ?? []));
  }

  /**
   * IndexNow submission. Dry run unless $send is TRUE.
   */
  public function indexNow(string $host, array $urls, bool $send = FALSE): array {
    $key = $this->credentials->get('GS_SEO_INDEXNOW_KEY');
    if ($key === NULL) {
      return ['error' => 'IndexNow needs GS_SEO_INDEXNOW_KEY.'];
    }
    $body = ['host' => $host, 'key' => $key, 'keyLocation' => "https://$host/$key.txt", 'urlList' => array_values(array_slice($urls, 0, 10000))];
    if (!$send) {
      return ['dry_run' => TRUE, 'would_submit' => count($body['urlList']), 'host' => $host];
    }
    $r = $this->fetcher->api('POST', 'https://api.indexnow.org/indexnow', ['json' => $body], 0, 1.0);
    return ['dry_run' => FALSE, 'status' => $r['status'], 'submitted' => count($body['urlList'])];
  }

  public function adsConfigured(): bool {
    return $this->credentials->has('GS_SEO_ADS_DEVELOPER_TOKEN', 'GS_SEO_ADS_CUSTOMER_ID', 'GS_SEO_ADS_CLIENT_ID', 'GS_SEO_ADS_CLIENT_SECRET', 'GS_SEO_ADS_REFRESH_TOKEN');
  }

  /**
   * Google Ads Keyword Planner ideas (optional; read-only, spends nothing).
   *
   * @return array<string, array{volume: ?int, competition: ?string, cpc_low: ?float, cpc_high: ?float}>|array{error: string}
   */
  public function keywordPlanner(array $seeds): array {
    if (!$this->adsConfigured()) {
      return ['error' => 'Keyword Planner is optional and not connected (GS_SEO_ADS_* credentials). CPC and competition stay blank.'];
    }
    $tok = $this->auth->adsToken();
    if ($tok === NULL) {
      return ['error' => 'Google Ads OAuth refresh failed.'];
    }
    $cid = preg_replace('/\D/', '', (string) $this->credentials->get('GS_SEO_ADS_CUSTOMER_ID'));
    $h = ['Authorization' => "Bearer $tok", 'developer-token' => (string) $this->credentials->get('GS_SEO_ADS_DEVELOPER_TOKEN')];
    if ($l = $this->credentials->get('GS_SEO_ADS_LOGIN_CUSTOMER_ID')) {
      $h['login-customer-id'] = preg_replace('/\D/', '', $l);
    }
    $r = $this->fetcher->api('POST', 'https://googleads.googleapis.com/' . self::ADS_API_VERSION . "/customers/$cid:generateKeywordIdeas", ['headers' => $h, 'json' => [
      'language' => 'languageConstants/1000',
      'geoTargetConstants' => ['geoTargetConstants/2840'],
      'keywordPlanNetwork' => 'GOOGLE_SEARCH',
      'keywordSeed' => ['keywords' => array_slice(array_values($seeds), 0, 20)],
    ]], self::WEEK, 1.0);
    $j = self::json($r);
    if (!is_array($j)) {
      return self::err($r, 'Google Ads Keyword Planner');
    }
    $out = [];
    foreach ($j['results'] ?? [] as $row) {
      $m = $row['keywordIdeaMetrics'] ?? [];
      $out[mb_strtolower((string) $row['text'])] = [
        'volume' => isset($m['avgMonthlySearches']) ? (int) $m['avgMonthlySearches'] : NULL,
        'competition' => isset($m['competition']) ? strtolower((string) $m['competition']) : NULL,
        'cpc_low' => isset($m['lowTopOfPageBidMicros']) ? round($m['lowTopOfPageBidMicros'] / 1e6, 2) : NULL,
        'cpc_high' => isset($m['highTopOfPageBidMicros']) ? round($m['highTopOfPageBidMicros'] / 1e6, 2) : NULL,
      ];
    }
    return $out;
  }

  /**
   * Status of every source (never credential values).
   */
  public function status(): array {
    $c = $this->credentials;
    $sa = $this->auth->serviceAccountConfigured();
    return [
      'autocomplete' => ['ready' => TRUE, 'cost' => 'free, no key', 'quota' => 'unofficial JSON endpoints; we cache 7 days and send at most 1 request a second per host', 'engines' => $this->cfg('autocomplete_engines')],
      'wikipedia_pageviews' => ['ready' => TRUE, 'cost' => 'free, no key', 'quota' => 'Wikimedia REST: identify with a user agent, stay under ~100 req/s'],
      'search_console' => ['ready' => $sa, 'cost' => 'free', 'quota' => 'Search Analytics 1,200 queries a minute per site; URL Inspection 2,000 a day per property', 'needs' => 'GS_SEO_GOOGLE_SA_JSON + service account added to each property'],
      'ga4' => ['ready' => $sa && $c->has('GS_SEO_GA4_PROPERTY'), 'cost' => 'free (standard property)', 'quota' => 'Data API tokens: 200,000 a day per property (standard)', 'needs' => 'GS_SEO_GA4_PROPERTY + service account as Viewer'],
      'bing_webmaster' => ['ready' => $c->has('GS_SEO_BING_KEY'), 'cost' => 'free', 'needs' => 'GS_SEO_BING_KEY'],
      'pagespeed' => ['ready' => TRUE, 'cost' => 'free', 'quota' => 'without a key a low shared quota; with a key 25,000 a day', 'key_set' => $c->has('GS_SEO_GOOGLE_API_KEY')],
      'crux' => ['ready' => $c->has('GS_SEO_GOOGLE_API_KEY'), 'cost' => 'free', 'quota' => '150 queries a minute', 'needs' => 'GS_SEO_GOOGLE_API_KEY'],
      'common_crawl_index' => ['ready' => TRUE, 'cost' => 'free, no key', 'quota' => 'be gentle: we wait 2 s between index calls'],
      'common_crawl_hostgraph' => ['ready' => TRUE, 'cost' => 'free download', 'note' => 'import a host-ranks file with drush gs:seo-cc-ranks-import'],
      'open_pagerank' => ['ready' => $c->has('GS_SEO_OPR_KEY'), 'cost' => 'free key', 'quota' => '30,000 domains a month, 60 requests a minute; free keys only work from the one IPv4 set on the account'],
      'tranco' => ['ready' => TRUE, 'cost' => 'free, no key', 'quota' => 'about 1 query a second'],
      'cloudflare_radar' => ['ready' => $c->has('GS_SEO_CF_RADAR_TOKEN'), 'cost' => 'free token', 'needs' => 'GS_SEO_CF_RADAR_TOKEN'],
      'wayback_cdx' => ['ready' => TRUE, 'cost' => 'free, no key'],
      'hacker_news' => ['ready' => TRUE, 'cost' => 'free, no key (Algolia)'],
      'reddit' => ['ready' => FALSE, 'cost' => 'not available', 'note' => 'Rejected: Reddit stopped accepting new Data API access requests on Oct 31, 2026 and commercial use needs a contract. Code stays dormant for an existing approved app only.'],
      'google_trends' => ['ready' => TRUE, 'cost' => 'free', 'note' => 'no general public API; import CSV exports with drush gs:seo-trends-import'],
      'indexnow' => ['ready' => $c->has('GS_SEO_INDEXNOW_KEY'), 'cost' => 'free', 'note' => 'dry run unless --send'],
      'schema_validation' => ['ready' => TRUE, 'cost' => 'free, local'],
      'keyword_planner' => ['ready' => $this->adsConfigured(), 'cost' => 'free with a Google Ads account, optional; no ad spend', 'note' => 'exact volumes only for accounts with spend; ranges otherwise'],
      'first_party' => ['ready' => TRUE, 'cost' => 'free, our own database', 'note' => 'signups, subscriptions and optional cookieless pageviews'],
    ];
  }

}
