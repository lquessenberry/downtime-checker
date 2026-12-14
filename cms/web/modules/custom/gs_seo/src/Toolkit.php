<?php

declare(strict_types=1);

namespace Drupal\gs_seo;

use Drupal\Component\Datetime\TimeInterface;
use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Database\Connection;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Render\RendererInterface;
use Drupal\gs_seo\Analysis\AuditRules;
use Drupal\gs_seo\Analysis\AuthorityScore;
use Drupal\gs_seo\Analysis\ContentGap;
use Drupal\gs_seo\Analysis\ContentScorer;
use Drupal\gs_seo\Analysis\Difficulty;
use Drupal\gs_seo\Analysis\Guardrails;
use Drupal\gs_seo\Analysis\Html;
use Drupal\gs_seo\Analysis\KeywordExpander;
use Drupal\gs_seo\Analysis\PpcPlanner;
use Drupal\gs_seo\Http\Fetcher;
use Drupal\gs_seo\Source\Sources;
use Drupal\node\NodeInterface;

/**
 * The gs_seo operations. Controllers, the JSON API and Drush all call these,
 * so a bot running drush gets exactly what the admin screens show.
 */
class Toolkit {

  public function __construct(
    private readonly Sources $sources,
    private readonly Store $store,
    private readonly Fetcher $fetcher,
    private readonly ConfigFactoryInterface $configFactory,
    private readonly EntityTypeManagerInterface $entityTypeManager,
    private readonly RendererInterface $renderer,
    private readonly Connection $db,
    private readonly TimeInterface $time,
  ) {}

  public function sources(): Sources {
    return $this->sources;
  }

  public function store(): Store {
    return $this->store;
  }

  /**
   * @return list<string>
   */
  private function list(string $key): array {
    return array_values(array_filter(array_map('trim', (array) ($this->configFactory->get('gs_seo.settings')->get($key) ?? []))));
  }

  private function day(int $offset = 0): string {
    return gmdate('Y-m-d', $this->time->getRequestTime() + $offset * 86400);
  }

  /**
   * Keyword research for one seed.
   *
   * @param array{engines?: list<string>, deep?: bool, questions?: bool, modifiers?: bool, list?: ?string, persona?: string, limit?: int} $o
   */
  public function research(string $seed, array $o = []): array {
    $seed = Guardrails::normalize($seed);
    if ($why = Guardrails::blockReason($seed)) {
      return ['seed' => $seed, 'blocked' => $why, 'keywords' => []];
    }
    $engines = $o['engines'] ?? $this->list('autocomplete_engines');
    $queries = [$seed];
    if ($o['questions'] ?? TRUE) {
      $queries = array_merge($queries, array_slice(KeywordExpander::questions($seed), 0, 6));
    }
    if ($o['modifiers'] ?? FALSE) {
      $queries = array_merge($queries, KeywordExpander::modifiers($seed));
    }
    $found = [];
    $errors = [];
    foreach ($engines as $engine) {
      $qs = $engine === 'google' ? array_merge($queries, ($o['deep'] ?? FALSE) ? KeywordExpander::alphabet($seed) : []) : [$seed];
      foreach ($qs as $q) {
        $res = $this->sources->autocomplete($engine, $q);
        if (isset($res['error'])) {
          $errors[$engine] = $res['error'];
          break;
        }
        foreach ($res as $s) {
          $found[Guardrails::normalize($s)][$engine] = TRUE;
        }
      }
    }
    foreach (KeywordExpander::questions($seed) as $q) {
      $found[$q] ??= ['pattern' => TRUE];
    }
    [$kept, $blocked] = Guardrails::filter(array_keys($found));

    // Demand signals.
    $gsc = [];
    foreach ($this->list('gsc_sites') as $site) {
      $rows = $this->sources->gscQuery($site, $this->day(-30), $this->day(-3), ['query'], 1000, [['dimension' => 'query', 'operator' => 'contains', 'expression' => $seed]]);
      if (isset($rows['error'])) {
        $errors['search_console'] = $rows['error'];
        break;
      }
      foreach ($rows as $r) {
        $k = Guardrails::normalize($r['query']);
        $gsc[$k] = ['clicks' => ($gsc[$k]['clicks'] ?? 0) + $r['clicks'], 'impressions' => ($gsc[$k]['impressions'] ?? 0) + $r['impressions'], 'position' => $r['position']];
        $kept[] = $k;
      }
    }
    $kept = array_values(array_unique(array_filter($kept, static fn ($k) => Guardrails::blockReason($k) === NULL)));
    if (!$this->list('gsc_sites')) {
      $errors['search_console'] = 'No Search Console properties in GS SEO settings.';
    }
    // Resolve the seed to a real Wikipedia article title before reading pageviews.
    // Try the best Wikipedia title for the seed, then for its head word.
    $wiki = ['error' => 'No Wikipedia article found.'];
    $head = (string) (preg_split('/\s+/', $seed)[0] ?? $seed);
    foreach (array_unique([$seed, $head]) as $topic) {
      $titles = $this->sources->autocomplete('wikipedia', $topic);
      foreach (array_slice(isset($titles['error']) ? [] : $titles, 0, 2) as $title) {
        $wiki = $this->sources->wikiPageviews((string) $title);
        if (!isset($wiki['error'])) {
          break 2;
        }
      }
    }
    $bing = $this->sources->bingKeyword($seed);
    $bingImpr = NULL;
    if (!isset($bing['error'])) {
      $bingImpr = (float) array_sum(array_map(static fn ($w) => (int) ($w['Impressions'] ?? 0), $bing)) / max(1, count($bing)) * 4.3;
    }
    else {
      $errors['bing_keywords'] = $bing['error'];
    }
    $kp = $this->sources->keywordPlanner([$seed]);
    if (isset($kp['error'])) {
      $errors['keyword_planner'] = $kp['error'];
      $kp = [];
    }
    $rows = [];
    foreach (array_slice($kept, 0, $o['limit'] ?? 200) as $k) {
      $g = $gsc[$k] ?? NULL;
      $demand = NULL;
      $demandSource = 'none';
      if ($g) {
        $demand = $g['impressions'];
        $demandSource = 'search_console_impressions_28d';
      }
      elseif (isset($kp[$k]['volume'])) {
        $demand = $kp[$k]['volume'];
        $demandSource = 'keyword_planner';
      }
      elseif ($k === $seed && $bingImpr !== NULL) {
        $demand = $bingImpr;
        $demandSource = 'bing_keyword_impressions_month';
      }
      elseif ($k === $seed && !isset($wiki['error'])) {
        $demand = $wiki['monthly'];
        $demandSource = 'wikipedia_pageviews_month:' . $wiki['article'];
      }
      $serp = $this->store->latestSerp($k);
      $auth = [];
      foreach (($serp['results'] ?? []) as $res) {
        $d = parse_url((string) ($res['url'] ?? ''), PHP_URL_HOST);
        if ($d && ($s = $this->store->domainScore(preg_replace('/^www\./', '', $d)))) {
          $auth[] = $s / 100;
        }
      }
      $kd = Difficulty::estimate($k, $auth, $demand === NULL ? NULL : (float) $demand, $g['position'] ?? NULL);
      $row = [
        'keyword' => $k,
        'seed' => $seed,
        'sources' => array_keys($found[$k] ?? ($g ? ['search_console' => TRUE] : [])),
        'intent' => KeywordExpander::intent($k),
        'difficulty' => $kd['score'],
        'confidence' => $kd['confidence'],
        'demand' => $demand,
        'demand_source' => $demandSource,
        'gsc_clicks' => $g['clicks'] ?? NULL,
        'gsc_impressions' => $g['impressions'] ?? NULL,
        'gsc_position' => $g['position'] ?? NULL,
        'cpc_low' => $kp[$k]['cpc_low'] ?? NULL,
        'cpc_high' => $kp[$k]['cpc_high'] ?? NULL,
        'competition' => $kp[$k]['competition'] ?? NULL,
        'persona' => $o['persona'] ?? '',
        'data' => ['factors' => $kd['factors']],
      ];
      $rows[] = $row;
      if (!empty($o['list'])) {
        $this->store->saveKeyword((string) $o['list'], $row);
      }
    }
    usort($rows, static fn ($a, $b) => [$b['demand'] ?? -1, $a['difficulty']] <=> [$a['demand'] ?? -1, $b['difficulty']]);
    return [
      'seed' => $seed,
      'count' => count($rows),
      'wikipedia' => $wiki,
      'saved_to' => $o['list'] ?? NULL,
      'blocked' => $blocked,
      'not_connected' => $errors,
      'difficulty_formula' => 'KD = 100 x (0.40 authority + 0.20 head-term + 0.15 intent + 0.15 demand + 0.10 our gap); see docs/seo-toolkit.md',
      'keywords' => $rows,
    ];
  }

  /**
   * Pulls Search Console (and Bing) query rows into gs_seo_rank.
   */
  public function rankSync(int $days = 5): array {
    $out = ['rows' => 0, 'sites' => [], 'errors' => []];
    $start = $this->day(-$days - 2);
    $end = $this->day(-2);
    foreach ($this->list('gsc_sites') as $site) {
      $rows = $this->sources->gscQuery($site, $start, $end, ['date', 'query', 'page'], 25000);
      if (isset($rows['error'])) {
        $out['errors'][$site] = $rows['error'];
        continue;
      }
      $this->db->delete('gs_seo_rank')->condition('engine', 'google')->condition('site', $site)->condition('day', [$start, $end], 'BETWEEN')->execute();
      $ins = $this->db->insert('gs_seo_rank')->fields(['day', 'engine', 'site', 'keyword', 'page', 'clicks', 'impressions', 'ctr', 'position']);
      foreach ($rows as $r) {
        if (Guardrails::blockReason($r['query']) !== NULL) {
          continue;
        }
        $ins->values([$r['date'], 'google', $site, mb_substr($r['query'], 0, 190), mb_substr($r['page'], 0, 512), $r['clicks'], $r['impressions'], $r['ctr'], $r['position']]);
        $out['rows']++;
      }
      $ins->execute();
      $out['sites'][] = $site;
    }
    foreach ($this->list('bing_sites') as $site) {
      $rows = $this->sources->bing('GetQueryStats', ['siteUrl' => $site]);
      if (isset($rows['error'])) {
        $out['errors']['bing:' . $site] = $rows['error'];
        continue;
      }
      foreach ($rows as $r) {
        $day = isset($r['Date']) && preg_match('/\d{10,}/', (string) $r['Date'], $m) ? gmdate('Y-m-d', (int) substr($m[0], 0, 10)) : $end;
        $q = (string) ($r['Query'] ?? '');
        if ($q === '' || Guardrails::blockReason($q) !== NULL) {
          continue;
        }
        $this->db->merge('gs_seo_rank')->keys(['day' => $day, 'engine' => 'bing', 'site' => $site, 'keyword' => mb_substr($q, 0, 190)])
          ->fields(['page' => '', 'clicks' => (int) ($r['Clicks'] ?? 0), 'impressions' => (int) ($r['Impressions'] ?? 0), 'ctr' => ($r['Impressions'] ?? 0) ? ($r['Clicks'] ?? 0) / $r['Impressions'] : 0, 'position' => (float) ($r['AvgImpressionPosition'] ?? 0)])
          ->execute();
        $out['rows']++;
      }
      $out['sites'][] = 'bing:' . $site;
    }
    return $out;
  }

  /**
   * Rank tracker view: latest average position per keyword and the change
   * against the week before.
   */
  public function ranks(?string $keyword = NULL, int $limit = 200, string $engine = 'google'): array {
    $latest = (string) $this->db->query('SELECT MAX(day) FROM {gs_seo_rank} WHERE engine = :e', [':e' => $engine])->fetchField();
    if ($latest === '') {
      return ['latest_day' => NULL, 'keywords' => [], 'note' => 'No rank data yet. Connect Search Console and run drush gs:seo-rank-sync.'];
    }
    $w1 = gmdate('Y-m-d', strtotime($latest . ' -6 days'));
    $w0 = gmdate('Y-m-d', strtotime($latest . ' -13 days'));
    $sql = 'SELECT keyword, SUM(clicks) c, SUM(impressions) i, SUM(position * impressions) / NULLIF(SUM(impressions), 0) p FROM {gs_seo_rank} WHERE engine = :e AND day BETWEEN :a AND :b' . ($keyword ? ' AND keyword = :k' : '') . ' GROUP BY keyword';
    $args = [':e' => $engine] + ($keyword ? [':k' => $keyword] : []);
    $now = $this->db->query($sql, $args + [':a' => $w1, ':b' => $latest])->fetchAllAssoc('keyword', \PDO::FETCH_ASSOC);
    $prev = $this->db->query($sql, $args + [':a' => $w0, ':b' => gmdate('Y-m-d', strtotime($w1 . ' -1 day'))])->fetchAllAssoc('keyword', \PDO::FETCH_ASSOC);
    $rows = [];
    foreach ($now as $k => $r) {
      $p = $r['p'] !== NULL ? round((float) $r['p'], 1) : NULL;
      $pp = isset($prev[$k]['p']) ? round((float) $prev[$k]['p'], 1) : NULL;
      $rows[] = ['keyword' => $k, 'clicks' => (int) $r['c'], 'impressions' => (int) $r['i'], 'ctr' => $r['i'] ? round($r['c'] / $r['i'], 4) : 0, 'position' => $p, 'previous_position' => $pp, 'change' => $p !== NULL && $pp !== NULL ? round($pp - $p, 1) : NULL];
    }
    usort($rows, static fn ($a, $b) => $b['impressions'] <=> $a['impressions']);
    return ['latest_day' => $latest, 'window' => "$w1..$latest vs $w0", 'keywords' => array_slice($rows, 0, $limit)];
  }

  /**
   * Polite site audit of one of our domains.
   */
  public function audit(string $domain, ?int $maxPages = NULL, bool $pageSpeed = FALSE): array {
    $domain = preg_replace('#^https?://|/.*$#', '', trim($domain));
    if (!in_array($domain, $this->list('own_domains'), TRUE)) {
      return ['error' => "$domain is not in GS SEO settings > own domains. The crawler only audits our own sites."];
    }
    $max = $maxPages ?? (int) ($this->configFactory->get('gs_seo.settings')->get('max_pages') ?: 200);
    $run = gmdate('YmdHis', $this->time->getRequestTime()) . '-' . substr(md5($domain), 0, 6);
    $start = "https://$domain/";
    $queue = [$start => TRUE];
    $robots = $this->fetcher->robots('https', $domain);
    foreach ($robots->sitemaps as $sm) {
      foreach ($this->sitemapUrls($sm, $max) as $u) {
        $queue[$u] = TRUE;
      }
    }
    $pages = [];
    $statuses = [];
    $skipped = 0;
    while ($queue && count($pages) < $max) {
      $url = (string) array_key_first($queue);
      unset($queue[$url]);
      if (isset($statuses[$url])) {
        continue;
      }
      $r = $this->fetcher->crawl($url);
      if ($r === NULL) {
        $skipped++;
        $statuses[$url] = -1;
        continue;
      }
      $statuses[$url] = $r['status'];
      $ctype = $r['headers']['content-type'] ?? '';
      if ($r['status'] === 200 && !str_contains($ctype, 'html')) {
        continue;
      }
      $res = AuditRules::page($url, $r['status'], $r['headers'], $r['body']);
      $pages[$url] = $res;
      foreach ($res['links'] as $l) {
        $h = parse_url($l, PHP_URL_HOST);
        if ($h === $domain && !isset($statuses[$l]) && !preg_match('/\.(jpg|jpeg|png|gif|webp|svg|pdf|zip|mp3|mp4|css|js|json|xml)(\?|$)/i', $l)) {
          $queue[$l] = TRUE;
        }
      }
    }
    // Check internal links we saw but did not crawl (cap 200).
    $unchecked = [];
    foreach ($pages as $p) {
      foreach ($p['links'] as $l) {
        if (parse_url($l, PHP_URL_HOST) === $domain && !isset($statuses[$l])) {
          $unchecked[$l] = TRUE;
        }
      }
    }
    foreach (array_slice(array_keys($unchecked), 0, 200) as $l) {
      $r = $this->fetcher->crawl($l, 'HEAD');
      $statuses[$l] = $r === NULL ? -1 : $r['status'];
    }
    $site = AuditRules::site($pages, $statuses);
    $now = $this->time->getRequestTime();
    $counts = ['error' => 0, 'warning' => 0, 'notice' => 0];
    $byCode = [];
    foreach ($pages as $url => $p) {
      $issues = array_merge($p['issues'], array_values(array_filter($site, static fn ($i) => $i['url'] === $url)));
      $e = count(array_filter($issues, static fn ($i) => $i['level'] === 'error'));
      $w = count(array_filter($issues, static fn ($i) => $i['level'] === 'warning'));
      foreach ($issues as $i) {
        $counts[$i['level']]++;
        $byCode[$i['code']] = ($byCode[$i['code']] ?? 0) + 1;
      }
      $this->db->insert('gs_seo_audit')->fields([
        'run_id' => $run, 'url' => mb_substr($url, 0, 1024), 'status' => $p['data']['status'] ?? 0, 'errors' => $e, 'warnings' => $w,
        'issues' => json_encode($issues), 'data' => json_encode($p['data']), 'created' => $now,
      ])->execute();
    }
    $psi = [];
    if ($pageSpeed) {
      foreach (array_slice(array_keys($pages), 0, 3) as $u) {
        $psi[$u] = $this->sources->pageSpeed($u);
      }
    }
    $indexable = count(array_filter($pages, static fn ($p) => ($p['data']['status'] ?? 0) === 200 && empty($p['data']['noindex'])));
    $this->store->metric($this->day(), 'audit_indexable_pages', $domain, (float) $indexable, 'gs_seo_audit');
    $this->store->metric($this->day(), 'audit_errors', $domain, (float) $counts['error'], 'gs_seo_audit');
    arsort($byCode);
    return ['run_id' => $run, 'domain' => $domain, 'pages' => count($pages), 'indexable' => $indexable, 'robots_skipped' => $skipped, 'issues' => $counts, 'by_code' => $byCode, 'pagespeed' => $psi];
  }

  /**
   * @return list<string>
   */
  private function sitemapUrls(string $url, int $cap, int $depth = 0): array {
    $r = $this->fetcher->crawl($url);
    if ($r === NULL || $r['status'] !== 200 || $depth > 2) {
      return [];
    }
    $prev = libxml_use_internal_errors(TRUE);
    $xml = simplexml_load_string($r['body'], 'SimpleXMLElement', LIBXML_NONET);
    libxml_use_internal_errors($prev);
    if (!$xml) {
      return [];
    }
    $out = [];
    foreach ($xml->children() as $child) {
      $loc = trim((string) $child->loc);
      if ($loc === '') {
        continue;
      }
      if ($child->getName() === 'sitemap') {
        $out = array_merge($out, $this->sitemapUrls($loc, $cap - count($out), $depth + 1));
      }
      else {
        $out[] = $loc;
      }
      if (count($out) >= $cap) {
        break;
      }
    }
    return $out;
  }

  public function auditRuns(int $limit = 10): array {
    $q = $this->db->select('gs_seo_audit', 'a')->fields('a', ['run_id']);
    $q->addExpression('COUNT(*)', 'pages');
    $q->addExpression('SUM(errors)', 'errors');
    $q->addExpression('SUM(warnings)', 'warnings');
    $q->addExpression('MAX(created)', 'created');
    return array_map(static fn ($r) => (array) $r, $q->groupBy('run_id')->orderBy('created', 'DESC')->range(0, $limit)->execute()->fetchAll());
  }

  public function auditPages(string $run, int $limit = 500): array {
    return array_map(static function ($r) {
      $r = (array) $r;
      $r['issues'] = json_decode((string) $r['issues'], TRUE) ?: [];
      $r['data'] = json_decode((string) $r['data'], TRUE) ?: [];
      return $r;
    }, $this->db->select('gs_seo_audit', 'a')->fields('a')->condition('run_id', $run)->orderBy('errors', 'DESC')->orderBy('warnings', 'DESC')->range(0, $limit)->execute()->fetchAll());
  }

  /**
   * Content score for a node (rendered locally) or a live URL of ours.
   */
  public function score(NodeInterface|string $target, ?string $keyword = NULL, bool $save = TRUE): array {
    $hosts = $this->list('own_domains');
    if ($target instanceof NodeInterface) {
      $nid = (int) $target->id();
      $keyword ??= (string) ($this->db->select('gs_seo_target', 't')->fields('t', ['keyword'])->condition('nid', $nid)->execute()->fetchField() ?: '');
      if ($keyword === '') {
        return ['error' => 'No target keyword for this node yet.'];
      }
      $build = $this->entityTypeManager->getViewBuilder('node')->view($target, 'full');
      $html = '<h1>' . htmlspecialchars((string) $target->label()) . '</h1>' . (string) $this->renderer->renderInIsolation($build);
      $meta = '';
      foreach (['field_meta_description', 'field_summary', 'field_teaser', 'body'] as $f) {
        if ($target->hasField($f) && !$target->get($f)->isEmpty()) {
          $item = $target->get($f)->first();
          $meta = trim(strip_tags((string) ($item->summary ?? '') ?: (string) $item->value));
          $meta = mb_substr($meta, 0, $f === 'body' ? 160 : 400);
          break;
        }
      }
      $page = ['title' => (string) $target->label(), 'meta' => $meta, 'html' => $html, 'url' => $target->toUrl()->toString(), 'site_host' => $hosts[0] ?? ''];
      $res = ContentScorer::score($page, $keyword) + ['nid' => $nid];
      if ($save) {
        $this->db->merge('gs_seo_target')->keys(['nid' => $nid])->fields(['keyword' => $res['keyword'], 'score' => $res['score'], 'checks' => json_encode($res['checks']), 'changed' => $this->time->getRequestTime()])->execute();
      }
      return $res;
    }
    $host = (string) parse_url($target, PHP_URL_HOST);
    if (!in_array($host, $hosts, TRUE)) {
      return ['error' => "$host is not one of our domains."];
    }
    $r = $this->fetcher->crawl($target);
    if ($r === NULL || $r['status'] !== 200) {
      return ['error' => 'Could not fetch the page (robots.txt or HTTP ' . ($r['status'] ?? 'blocked') . ').'];
    }
    $dom = Html::load($r['body']);
    $metas = Html::metas($dom);
    return ContentScorer::score(['title' => Html::tags($dom, 'title')[0] ?? '', 'meta' => $metas['description'] ?? '', 'html' => $r['body'], 'url' => $target, 'site_host' => $host], (string) $keyword);
  }

  /**
   * Scores every node with a saved target keyword.
   */
  public function scoreAll(int $limit = 200): array {
    $ids = $this->db->select('gs_seo_target', 't')->fields('t', ['nid'])->range(0, $limit)->execute()->fetchCol();
    $out = [];
    foreach ($this->entityTypeManager->getStorage('node')->loadMultiple($ids) as $node) {
      $r = $this->score($node);
      $out[] = ['nid' => (int) $node->id(), 'title' => $node->label(), 'keyword' => $r['keyword'] ?? '', 'score' => $r['score'] ?? NULL, 'top_fixes' => array_slice(array_map(static fn ($c) => $c['reason'], array_filter($r['checks'] ?? [], static fn ($c) => $c['points'] < $c['max'])), 0, 3)];
    }
    usort($out, static fn ($a, $b) => ($a['score'] ?? 0) <=> ($b['score'] ?? 0));
    return $out;
  }

  /**
   * Imports a Search Console links export (CSV) or a source/target host TSV.
   */
  public function linksImport(string $path, string $target, string $origin = 'gsc'): array {
    if (!is_readable($path)) {
      return ['error' => "Cannot read $path"];
    }
    $fh = fopen($path, 'r');
    $header = NULL;
    $n = 0;
    $now = $this->time->getRequestTime();
    while (($row = fgetcsv($fh, 0, str_ends_with($path, '.tsv') ? "\t" : ',', '"', '')) !== FALSE) {
      if ($header === NULL) {
        $header = array_map(static fn ($h) => mb_strtolower(trim((string) $h, "\xEF\xBB\xBF \"")), $row);
        if (!preg_grep('/site|linking|source|page|host/', $header)) {
          $header = ['source', 'target'];
          rewind($fh);
        }
        continue;
      }
      $rec = array_combine(array_slice($header, 0, count($row)), array_slice($row, 0, count($header))) ?: [];
      $src = (string) ($rec['linking page'] ?? $rec['site'] ?? $rec['linking site'] ?? $rec['source'] ?? $rec['source_host'] ?? reset($rec));
      $dst = (string) ($rec['target page'] ?? $rec['target'] ?? $rec['target_host'] ?? '');
      $srcDomain = preg_replace('/^www\./', '', (string) (parse_url(str_contains($src, '://') ? $src : "https://$src", PHP_URL_HOST) ?: ''));
      if ($srcDomain === '' || ($origin === 'cc' && $dst !== '' && !str_contains($dst, $target))) {
        continue;
      }
      $this->db->merge('gs_seo_link')->keys(['target_domain' => $target, 'source_domain' => $srcDomain, 'source_url' => mb_substr(str_contains($src, '://') ? $src : '', 0, 1024), 'origin' => $origin])
        ->insertFields(['target_domain' => $target, 'source_domain' => $srcDomain, 'source_url' => mb_substr(str_contains($src, '://') ? $src : '', 0, 1024), 'origin' => $origin, 'target_url' => mb_substr($dst, 0, 1024), 'first_seen' => $now, 'last_seen' => $now])
        ->updateFields(['target_url' => mb_substr($dst, 0, 1024), 'last_seen' => $now])->execute();
      $n++;
    }
    fclose($fh);
    return ['imported' => $n, 'target' => $target, 'origin' => $origin, 'referring_domains' => $this->referringDomains($target)];
  }

  /**
   * Pulls inbound links from Bing Webmaster (GetLinkCounts + GetUrlLinks).
   */
  public function bingLinks(string $site, string $target, int $pages = 5): array {
    $counts = $this->sources->bing('GetLinkCounts', ['siteUrl' => $site, 'page' => 0]);
    if (isset($counts['error'])) {
      return $counts;
    }
    $n = 0;
    $now = $this->time->getRequestTime();
    foreach (array_slice((array) ($counts['Links'] ?? []), 0, $pages) as $l) {
      $links = $this->sources->bing('GetUrlLinks', ['siteUrl' => $site, 'link' => $l['Url'] ?? '', 'page' => 0]);
      foreach ((array) ($links['Details'] ?? []) as $d) {
        $src = (string) ($d['Url'] ?? '');
        $dom = preg_replace('/^www\./', '', (string) parse_url($src, PHP_URL_HOST));
        if ($dom === '') {
          continue;
        }
        $this->db->merge('gs_seo_link')->keys(['target_domain' => $target, 'source_domain' => $dom, 'source_url' => mb_substr($src, 0, 1024), 'origin' => 'bing'])
          ->insertFields(['target_domain' => $target, 'source_domain' => $dom, 'source_url' => mb_substr($src, 0, 1024), 'origin' => 'bing', 'target_url' => mb_substr((string) ($l['Url'] ?? ''), 0, 1024), 'first_seen' => $now, 'last_seen' => $now])
          ->updateFields(['target_url' => mb_substr((string) ($l['Url'] ?? ''), 0, 1024), 'last_seen' => $now])->execute();
        $n++;
      }
    }
    return ['imported' => $n, 'referring_domains' => $this->referringDomains($target)];
  }

  public function referringDomains(string $target): int {
    return (int) $this->db->query('SELECT COUNT(DISTINCT source_domain) FROM {gs_seo_link} WHERE target_domain = :t AND source_domain <> :t', [':t' => $target])->fetchField();
  }

  public function links(string $target, int $limit = 200): array {
    $rows = $this->db->query('SELECT source_domain, COUNT(*) links, MIN(first_seen) first_seen, MAX(last_seen) last_seen, GROUP_CONCAT(DISTINCT origin) origins FROM {gs_seo_link} WHERE target_domain = :t GROUP BY source_domain ORDER BY links DESC', [':t' => $target])->fetchAll(\PDO::FETCH_ASSOC);
    $out = [];
    foreach (array_slice($rows, 0, $limit) as $r) {
      $r['gs_authority'] = $this->store->domainScore($r['source_domain']);
      $out[] = $r;
    }
    return ['target' => $target, 'referring_domains' => count($rows), 'rows' => $out];
  }

  /**
   * Imports Common Crawl host-level ranks (harmonic centrality) for tracked domains.
   * File: cc-main-*-host-ranks.txt.gz from commoncrawl.org web graph releases.
   */
  public function ccRanksImport(string $path): array {
    $want = [];
    foreach (array_merge($this->list('own_domains'), $this->list('competitors'), $this->db->query('SELECT domain FROM {gs_seo_domain}')->fetchCol()) as $d) {
      $want[implode('.', array_reverse(explode('.', $d)))] = $d;
    }
    if (!$want) {
      return ['error' => 'No domains configured.'];
    }
    $fh = str_ends_with($path, '.gz') ? gzopen($path, 'r') : fopen($path, 'r');
    if (!$fh) {
      return ['error' => "Cannot read $path"];
    }
    $found = [];
    $lines = 0;
    while (($line = str_ends_with($path, '.gz') ? gzgets($fh) : fgets($fh)) !== FALSE) {
      $lines++;
      if ($line[0] === '#') {
        continue;
      }
      $p = preg_split('/\s+/', trim($line));
      $host = $p[4] ?? '';
      if (isset($want[$host])) {
        $found[$want[$host]] = (int) $p[0];
        $this->db->merge('gs_seo_domain')->keys(['domain' => $want[$host]])->fields(['cc_harmonic_rank' => (int) $p[0], 'changed' => $this->time->getRequestTime()])->execute();
        if (count($found) === count($want)) {
          break;
        }
      }
    }
    str_ends_with($path, '.gz') ? gzclose($fh) : fclose($fh);
    return ['lines_read' => $lines, 'found' => $found];
  }

  /**
   * GS Authority for domains (ours and competitors by default).
   */
  public function authority(array $domains = []): array {
    $domains = $domains ?: array_merge($this->list('own_domains'), $this->list('competitors'));
    $opr = $this->sources->openPageRank($domains);
    $out = [];
    foreach ($domains as $d) {
      $prev = $this->db->select('gs_seo_domain', 'x')->fields('x')->condition('domain', $d)->execute()->fetchAssoc() ?: [];
      $wb = $this->sources->wayback($d);
      $in = [
        'referring_domains' => $this->referringDomains($d) ?: NULL,
        'open_pagerank' => isset($opr['error']) ? NULL : ($opr[$d]['page_rank'] ?? NULL),
        'tranco_rank' => $this->sources->tranco($d),
        'cc_harmonic_rank' => isset($prev['cc_harmonic_rank']) ? (int) $prev['cc_harmonic_rank'] : NULL,
        'first_seen_year' => $wb['first_seen_year'],
      ];
      $radar = $this->sources->radarRank($d);
      $s = AuthorityScore::score($in);
      $this->db->merge('gs_seo_domain')->keys(['domain' => $d])->fields([
        'referring_domains' => $in['referring_domains'], 'open_pagerank' => $in['open_pagerank'], 'tranco_rank' => $in['tranco_rank'], 'radar_rank' => $radar,
        'first_seen_year' => $in['first_seen_year'], 'score' => $s['score'], 'coverage' => $s['coverage'], 'data' => json_encode($s['parts']), 'changed' => $this->time->getRequestTime(),
      ])->execute();
      if (in_array($d, $this->list('own_domains'), TRUE)) {
        $this->store->metric($this->day(), 'gs_authority', $d, (float) $s['score'], 'gs_seo');
      }
      $out[] = ['domain' => $d, 'gs_authority' => $s['score'], 'coverage' => $s['coverage'], 'inputs' => $in + ['radar_rank' => $radar], 'parts' => $s['parts']];
    }
    return ['method' => 'GS Authority = 100 x weighted mean of referring domains 0.35, Open PageRank 0.25, Tranco 0.20, Common Crawl harmonic rank 0.10, age 0.10; missing inputs renormalized. See docs/seo-toolkit.md', 'open_pagerank' => isset($opr['error']) ? $opr['error'] : 'ok', 'domains' => $out];
  }

  /**
   * Content gap against competitors, from Common Crawl URL slugs and our titles and queries.
   */
  public function gap(array $competitors = [], int $limit = 100): array {
    $competitors = $competitors ?: $this->list('competitors');
    if (!$competitors) {
      return ['error' => 'Add competitor domains in GS SEO settings or pass them.'];
    }
    $ours = $this->db->query('SELECT title FROM {node_field_data} WHERE status = 1')->fetchCol();
    $ours = array_merge($ours, $this->db->query('SELECT DISTINCT keyword FROM {gs_seo_rank}')->fetchCol());
    $theirs = [];
    $errors = [];
    foreach ($competitors as $c) {
      $urls = $this->sources->commonCrawlUrls($c, 1000);
      if (isset($urls['error'])) {
        $errors[$c] = $urls['error'] . ' (fell back to its sitemaps)';
        $urls = [];
      }
      if (!$urls) {
        // Fallback: the competitor's own sitemaps, fetched politely under its robots.txt.
        foreach ($this->fetcher->robots('https', $c)->sitemaps as $sm) {
          $urls = array_merge($urls, $this->sitemapUrls($sm, 1000 - count($urls)));
        }
      }
      $theirs[$c] = array_map(static fn ($u) => (string) parse_url($u, PHP_URL_PATH), $urls);
    }
    return ['competitors' => array_keys(array_filter($theirs)), 'source' => 'Common Crawl URL index or the competitor sitemap (slugs) vs our node titles and Search Console queries', 'errors' => $errors, 'gaps' => ContentGap::gap($ours, $theirs, $limit)];
  }

  /**
   * PPC plan for a keyword list. CPC only from Keyword Planner; never spends.
   */
  public function ppc(string $list, float $clicksPerDay = 5.0): array {
    $rows = $this->store->keywords($list);
    if (!$rows) {
      return ['error' => "List $list is empty. Run drush gs:seo-research --list=$list first."];
    }
    $kp = $this->sources->keywordPlanner(array_slice(array_column($rows, 'keyword'), 0, 20));
    $note = isset($kp['error']) ? $kp['error'] : 'Keyword Planner connected';
    $kw = [];
    foreach ($rows as $r) {
      $m = isset($kp['error']) ? [] : ($kp[$r['keyword']] ?? []);
      $kw[$r['keyword']] = ['cpc_low' => $m['cpc_low'] ?? ($r['cpc_low'] !== NULL ? (float) $r['cpc_low'] : NULL), 'cpc_high' => $m['cpc_high'] ?? ($r['cpc_high'] !== NULL ? (float) $r['cpc_high'] : NULL), 'competition' => $m['competition'] ?? $r['competition'], 'volume' => $m['volume'] ?? NULL];
      if ($m) {
        $this->store->saveKeyword($list, ['keyword' => $r['keyword']] + array_intersect_key($m, array_flip(['cpc_low', 'cpc_high', 'competition'])) + ['data' => $r['data']]);
      }
    }
    return ['list' => $list, 'cpc_source' => $note, 'guardrail' => 'Planning only. No campaign is created and nothing is spent; any ad spend needs Lee\'s approval.', 'ad_groups' => PpcPlanner::groups($kw, $clicksPerDay)];
  }

  /**
   * Stores a SERP snapshot (from an API or a manual import; never scraped).
   */
  public function serpSave(string $keyword, array $results, string $engine = 'google', string $source = 'manual'): int {
    $keyword = Guardrails::normalize($keyword);
    if (Guardrails::blockReason($keyword) !== NULL) {
      return 0;
    }
    $this->db->insert('gs_seo_serp')->fields(['keyword' => $keyword, 'engine' => $engine, 'source' => $source, 'results' => json_encode(array_values($results)), 'created' => $this->time->getRequestTime()])->execute();
    return count($results);
  }

  /**
   * Snapshot of which of our pages Search Console shows for a query.
   */
  public function serpFromGsc(string $keyword): array {
    $out = [];
    foreach ($this->list('gsc_sites') as $site) {
      $rows = $this->sources->gscQuery($site, $this->day(-30), $this->day(-3), ['page'], 10, [['dimension' => 'query', 'operator' => 'equals', 'expression' => $keyword]]);
      if (isset($rows['error'])) {
        return $rows;
      }
      foreach ($rows as $r) {
        $out[] = ['url' => $r['page'], 'position' => round($r['position'], 1), 'clicks' => $r['clicks'], 'impressions' => $r['impressions']];
      }
    }
    usort($out, static fn ($a, $b) => $a['position'] <=> $b['position']);
    $this->serpSave($keyword, $out, 'google', 'search_console_our_pages');
    return ['keyword' => $keyword, 'results' => $out];
  }

  public function serps(?string $keyword = NULL, int $limit = 50): array {
    $q = $this->db->select('gs_seo_serp', 's')->fields('s')->orderBy('created', 'DESC')->range(0, $limit);
    if ($keyword) {
      $q->condition('keyword', $keyword);
    }
    return array_map(static function ($r) {
      $r = (array) $r;
      $r['results'] = json_decode((string) $r['results'], TRUE) ?: [];
      return $r;
    }, $q->execute()->fetchAll());
  }

  /**
   * Imports a Google Trends CSV export (multiTimeline.csv) into the metrics.
   */
  public function trendsImport(string $path): array {
    if (!is_readable($path)) {
      return ['error' => "Cannot read $path"];
    }
    $terms = [];
    $n = 0;
    foreach (file($path, FILE_IGNORE_NEW_LINES) ?: [] as $line) {
      $cells = str_getcsv($line, ',', '"', '');
      if (!$terms && count($cells) > 1 && preg_match('/^(week|day|month)$/i', trim((string) $cells[0]))) {
        $terms = array_map(static fn ($t) => Guardrails::normalize(preg_replace('/:.*$/', '', (string) $t) ?? ''), array_slice($cells, 1));
        continue;
      }
      if ($terms && preg_match('/^\d{4}-\d{2}(-\d{2})?$/', trim((string) $cells[0]))) {
        $day = strlen(trim($cells[0])) === 7 ? $cells[0] . '-01' : $cells[0];
        foreach ($terms as $i => $t) {
          if (Guardrails::blockReason($t) === NULL) {
            $this->store->metric($day, 'trends_interest', $t, (float) str_replace('<1', '0.5', (string) ($cells[$i + 1] ?? '')), 'google_trends_csv');
            $n++;
          }
        }
      }
    }
    return ['terms' => $terms, 'points' => $n];
  }

  /**
   * Daily measurement snapshot for the dashboard.
   */
  public function metricsSnapshot(): array {
    $done = [];
    $errors = [];
    foreach ($this->list('gsc_sites') as $site) {
      $rows = $this->sources->gscQuery($site, $this->day(-10), $this->day(-2), ['date'], 100);
      if (isset($rows['error'])) {
        $errors['search_console'] = $rows['error'];
        break;
      }
      foreach ($rows as $r) {
        foreach (['clicks', 'impressions', 'ctr', 'position'] as $m) {
          $this->store->metric($r['date'], 'gsc_' . $m, $site, (float) $r[$m], 'search_console');
        }
      }
      $done[] = "gsc:$site";
    }
    foreach ($this->list('bing_sites') as $site) {
      $rows = $this->sources->bing('GetRankAndTrafficStats', ['siteUrl' => $site]);
      if (isset($rows['error'])) {
        $errors['bing'] = $rows['error'];
        break;
      }
      foreach ($rows as $r) {
        if (preg_match('/\d{10,}/', (string) ($r['Date'] ?? ''), $m)) {
          $d = gmdate('Y-m-d', (int) substr($m[0], 0, 10));
          $this->store->metric($d, 'bing_clicks', $site, (float) ($r['Clicks'] ?? 0), 'bing');
          $this->store->metric($d, 'bing_impressions', $site, (float) ($r['Impressions'] ?? 0), 'bing');
        }
      }
      $crawl = $this->sources->bing('GetCrawlStats', ['siteUrl' => $site]);
      if (!isset($crawl['error']) && $crawl) {
        $last = end($crawl);
        $this->store->metric($this->day(-1), 'bing_in_index', $site, isset($last['InIndex']) ? (float) $last['InIndex'] : NULL, 'bing');
      }
      $done[] = "bing:$site";
    }
    foreach ($this->list('own_domains') as $d) {
      $c = $this->sources->crux("https://$d");
      if (isset($c['error'])) {
        $errors['crux:' . $d] = $c['error'];
      }
      else {
        $this->store->metric($this->day(-1), 'cwv_lcp_p75_ms', $d, isset($c['largest_contentful_paint']) ? (float) $c['largest_contentful_paint'] : NULL, 'crux');
        $this->store->metric($this->day(-1), 'cwv_inp_p75_ms', $d, isset($c['interaction_to_next_paint']) ? (float) $c['interaction_to_next_paint'] : NULL, 'crux');
        $this->store->metric($this->day(-1), 'cwv_cls_p75', $d, isset($c['cumulative_layout_shift']) ? (float) $c['cumulative_layout_shift'] : NULL, 'crux');
      }
      $psi = $this->sources->pageSpeed("https://$d/");
      if (!isset($psi['error'])) {
        $this->store->metric($this->day(), 'psi_performance', $d, $psi['performance'] !== NULL ? (float) $psi['performance'] : NULL, 'pagespeed');
      }
      else {
        $errors['pagespeed:' . $d] = $psi['error'];
      }
      $this->store->metric($this->day(), 'referring_domains', $d, (float) $this->referringDomains($d), 'gs_seo_link');
    }
    $ga = $this->sources->ga4(['dateRanges' => [['startDate' => '9daysAgo', 'endDate' => 'yesterday']], 'dimensions' => [['name' => 'date'], ['name' => 'sessionDefaultChannelGroup']], 'metrics' => [['name' => 'sessions'], ['name' => 'keyEvents']]]);
    if (isset($ga['error'])) {
      $errors['ga4'] = $ga['error'];
    }
    else {
      foreach ($ga['rows'] ?? [] as $row) {
        $d = preg_replace('/^(\d{4})(\d{2})(\d{2})$/', '$1-$2-$3', (string) $row['dimensionValues'][0]['value']);
        $ch = (string) $row['dimensionValues'][1]['value'];
        $this->store->metric($d, 'ga4_sessions', $ch, (float) $row['metricValues'][0]['value'], 'ga4');
        $this->store->metric($d, 'ga4_key_events', $ch, (float) $row['metricValues'][1]['value'], 'ga4');
      }
      $done[] = 'ga4';
    }
    $done = array_merge($done, $this->firstPartySnapshot(9));
    return ['done' => $done, 'not_connected' => $errors];
  }

  /**
   * Signups, subscriptions and cookieless pageviews from our own database.
   *
   * @return list<string>
   */
  private function firstPartySnapshot(int $days): array {
    $from = $this->time->getRequestTime() - $days * 86400;
    $byDay = static function (array $rows): array {
      $out = [];
      foreach ($rows as $ts) {
        $d = gmdate('Y-m-d', (int) $ts);
        $out[$d] = ($out[$d] ?? 0) + 1;
      }
      return $out;
    };
    $users = $this->db->query('SELECT created FROM {users_field_data} WHERE created >= :f AND uid > 0', [':f' => $from])->fetchCol();
    foreach ($byDay($users) as $d => $n) {
      $this->store->metric($d, 'signups', 'all', (float) $n, 'drupal_users');
    }
    $done = ['signups'];
    if ($this->entityTypeManager->getStorage('node_type')->load('gs_subscription')) {
      $subs = $this->db->query("SELECT created FROM {node_field_data} WHERE type = 'gs_subscription' AND created >= :f", [':f' => $from])->fetchCol();
      foreach ($byDay($subs) as $d => $n) {
        $this->store->metric($d, 'subscriptions', 'all', (float) $n, 'gs_billing');
      }
      $done[] = 'subscriptions';
    }
    $hits = $this->db->query('SELECT day, SUM(hits) h FROM {gs_seo_hits} WHERE day >= :d GROUP BY day', [':d' => gmdate('Y-m-d', $from)])->fetchAllKeyed();
    foreach ($hits as $d => $h) {
      $this->store->metric((string) $d, 'pageviews_first_party', 'all', (float) $h, 'gs_seo_hits');
    }
    $organic = [];
    foreach ($this->db->query('SELECT day, ref_host, SUM(hits) h FROM {gs_seo_hits} WHERE day >= :d GROUP BY day, ref_host', [':d' => gmdate('Y-m-d', $from)])->fetchAll(\PDO::FETCH_ASSOC) as $r) {
      if (preg_match('/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave|yandex|baidu)\./', (string) $r['ref_host'])) {
        $organic[$r['day']] = ($organic[$r['day']] ?? 0) + (int) $r['h'];
      }
    }
    foreach ($organic as $d => $h) {
      $this->store->metric((string) $d, 'pageviews_search_referred', 'all', (float) $h, 'gs_seo_hits');
    }
    return $done;
  }

  /**
   * Dashboard data: series per metric and 28-day change.
   */
  public function dashboard(int $days = 90): array {
    $since = $this->day(-$days);
    $rows = $this->db->query('SELECT day, metric, SUM(value) v, AVG(value) a FROM {gs_seo_metric} WHERE day >= :s GROUP BY day, metric ORDER BY day', [':s' => $since])->fetchAll(\PDO::FETCH_ASSOC);
    $avgMetrics = ['gsc_ctr', 'gsc_position', 'cwv_lcp_p75_ms', 'cwv_inp_p75_ms', 'cwv_cls_p75', 'psi_performance', 'gs_authority'];
    $series = [];
    foreach ($rows as $r) {
      $series[$r['metric']][] = ['day' => $r['day'], 'value' => round((float) (in_array($r['metric'], $avgMetrics, TRUE) ? $r['a'] : $r['v']), 4)];
    }
    $cut = $this->day(-28);
    $cut2 = $this->day(-56);
    $summary = [];
    foreach ($series as $m => $pts) {
      $isAvg = in_array($m, $avgMetrics, TRUE) || in_array($m, ['referring_domains', 'bing_in_index', 'audit_indexable_pages'], TRUE);
      $cur = array_column(array_filter($pts, static fn ($p) => $p['day'] > $cut), 'value');
      $prev = array_column(array_filter($pts, static fn ($p) => $p['day'] > $cut2 && $p['day'] <= $cut), 'value');
      $agg = static fn (array $v) => $v ? ($isAvg ? (float) end($v) : array_sum($v)) : NULL;
      $c = $agg($cur);
      $p = $agg($prev);
      $summary[$m] = ['last_28d' => $c === NULL ? NULL : round($c, 3), 'previous_28d' => $p === NULL ? NULL : round($p, 3), 'change_pct' => $c !== NULL && $p ? round(100 * ($c - $p) / abs($p), 1) : NULL, 'mode' => $isAvg ? 'latest' : 'sum'];
    }
    $clicks = $summary['gsc_clicks']['last_28d'] ?? NULL;
    $signups = $summary['signups']['last_28d'] ?? NULL;
    return [
      'since' => $since,
      'summary' => $summary,
      'series' => $series,
      'conversion' => ['search_clicks_28d' => $clicks, 'signups_28d' => $signups, 'subscriptions_28d' => $summary['subscriptions']['last_28d'] ?? NULL, 'signups_per_100_clicks' => $clicks && $signups !== NULL ? round(100 * $signups / $clicks, 2) : NULL, 'note' => 'Signups are all signups, not only search-referred; use UTM touchpoints in gs_crm for attribution.'],
      'top_keywords' => array_slice($this->ranks()['keywords'] ?? [], 0, 15),
      'latest_audit' => $this->auditRuns(1)[0] ?? NULL,
      'targets' => $this->db->query('SELECT COUNT(*) n, AVG(score) avg_score FROM {gs_seo_target}')->fetchAssoc(),
    ];
  }

}
