<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Controller;

use Drupal\Component\Utility\Html;
use Drupal\Core\Controller\ControllerBase;
use Drupal\Core\Link;
use Drupal\Core\Url;
use Drupal\gs_seo\Credentials;
use Drupal\gs_seo\Toolkit;
use Symfony\Component\DependencyInjection\ContainerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Admin screens (render arrays through the admin theme's Twig) and the JSON
 * API the Next.js admin panel and bots read. Admin only.
 */
final class SeoController extends ControllerBase {

  public function __construct(private readonly Toolkit $kit) {}

  public static function create(ContainerInterface $container): self {
    return new self($container->get('gs_seo.toolkit'));
  }

  private function panelLink(string $path): array {
    return ['#type' => 'html_tag', '#tag' => 'p', '#value' => $this->t('Prefer charts? Open the <a href=":u">SEO panel</a>. This page is the plain base view.', [':u' => '/admin-ui/seo/' . $path])];
  }

  /**
   * Inline SVG sparkline for a series.
   */
  private function spark(array $points): string {
    $v = array_column($points, 'value');
    if (count($v) < 2) {
      return '';
    }
    $min = min($v);
    $max = max($v);
    $w = 160;
    $h = 30;
    $n = count($v) - 1;
    $pts = [];
    foreach ($v as $i => $y) {
      $pts[] = round($i * $w / $n, 1) . ',' . round($h - ($max > $min ? ($y - $min) / ($max - $min) : 0.5) * $h, 1);
    }
    return '<svg width="' . $w . '" height="' . $h . '" viewBox="0 0 ' . $w . ' ' . $h . '" role="img" aria-label="trend"><polyline fill="none" stroke="currentColor" stroke-width="1.5" points="' . implode(' ', $pts) . '"/></svg>';
  }

  public function dashboard(): array {
    $d = $this->kit->dashboard(90);
    $labels = [
      'gsc_clicks' => 'Google clicks', 'gsc_impressions' => 'Google impressions', 'gsc_ctr' => 'Google CTR', 'gsc_position' => 'Google avg position',
      'bing_clicks' => 'Bing clicks', 'bing_impressions' => 'Bing impressions', 'bing_in_index' => 'Bing indexed pages', 'audit_indexable_pages' => 'Indexable pages (audit)',
      'cwv_lcp_p75_ms' => 'LCP p75 (ms)', 'cwv_inp_p75_ms' => 'INP p75 (ms)', 'cwv_cls_p75' => 'CLS p75', 'psi_performance' => 'PageSpeed performance',
      'referring_domains' => 'Referring domains', 'gs_authority' => 'GS Authority', 'signups' => 'CMS signups', 'subscriptions' => 'Subscriptions',
      'ga4_sessions' => 'GA4 sessions', 'ga4_key_events' => 'GA4 key events', 'pageviews_first_party' => 'Pageviews (first-party)', 'pageviews_search_referred' => 'Search-referred pageviews',
      'trends_interest' => 'Google Trends interest', 'audit_errors' => 'Audit errors',
    ];
    $rows = [];
    foreach ($labels as $m => $label) {
      $s = $d['summary'][$m] ?? NULL;
      $rows[] = [
        $label,
        $s['last_28d'] ?? '—',
        $s['previous_28d'] ?? '—',
        isset($s['change_pct']) ? ($s['change_pct'] > 0 ? '+' : '') . $s['change_pct'] . '%' : '—',
        ['data' => ['#markup' => $this->spark($d['series'][$m] ?? [])]],
      ];
    }
    $kw = array_map(static fn ($k) => [$k['keyword'], $k['clicks'], $k['impressions'], $k['position'] ?? '—', $k['change'] ?? '—'], $d['top_keywords']);
    $c = $d['conversion'];
    return [
      'panel' => $this->panelLink(''),
      'metrics' => ['#type' => 'table', '#caption' => $this->t('Last 28 days vs the 28 before (sums, or the latest value for averages and counts)'), '#header' => [$this->t('Metric'), $this->t('Last 28d'), $this->t('Previous 28d'), $this->t('Change'), $this->t('90-day trend')], '#rows' => $rows],
      'conversion' => ['#type' => 'table', '#caption' => $this->t('Search to signup (first-party data)'), '#header' => [$this->t('Search clicks 28d'), $this->t('Signups 28d'), $this->t('Subscriptions 28d'), $this->t('Signups per 100 clicks')], '#rows' => [[$c['search_clicks_28d'] ?? '—', $c['signups_28d'] ?? '—', $c['subscriptions_28d'] ?? '—', $c['signups_per_100_clicks'] ?? '—']]],
      'keywords' => ['#type' => 'table', '#caption' => $this->t('Top keywords this week'), '#header' => [$this->t('Keyword'), $this->t('Clicks'), $this->t('Impressions'), $this->t('Position'), $this->t('Change')], '#rows' => $kw, '#empty' => $this->t('No rank data yet. Connect Search Console, then run drush gs:seo-rank-sync.')],
      'note' => ['#markup' => '<p>' . $this->t('Data refreshes daily when cron is enabled in settings, or with drush gs:seo-metrics. Every number comes from a free source or our own database; see the Sources tab.') . '</p>'],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function ranks(): array {
    $r = $this->kit->ranks();
    return [
      'panel' => $this->panelLink('ranks/'),
      'table' => ['#type' => 'table', '#caption' => $r['latest_day'] ? $this->t('Search Console, week ending @d vs the week before', ['@d' => $r['latest_day']]) : $r['note'], '#header' => [$this->t('Keyword'), $this->t('Clicks'), $this->t('Impressions'), $this->t('CTR'), $this->t('Position'), $this->t('Was'), $this->t('Change')],
        '#rows' => array_map(static fn ($k) => [$k['keyword'], $k['clicks'], $k['impressions'], round($k['ctr'] * 100, 1) . '%', $k['position'] ?? '—', $k['previous_position'] ?? '—', $k['change'] ?? '—'], $r['keywords']), '#empty' => $this->t('No rows.')],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function audit(Request $request): array {
    $runs = $this->kit->auditRuns(10);
    $run = (string) $request->query->get('run', $runs[0]['run_id'] ?? '');
    $pages = $run !== '' ? $this->kit->auditPages($run, 300) : [];
    $rows = [];
    foreach ($pages as $p) {
      $rows[] = [Html::escape($p['url']), $p['status'], $p['errors'], $p['warnings'], ['data' => ['#markup' => implode('<br>', array_map(static fn ($i) => Html::escape('[' . $i['level'] . '] ' . $i['message']), array_slice($p['issues'], 0, 6)))]]];
    }
    return [
      'panel' => $this->panelLink('audit/'),
      'runs' => ['#type' => 'table', '#caption' => $this->t('Audit runs (start one with drush gs:seo-audit DOMAIN)'), '#header' => [$this->t('Run'), $this->t('Pages'), $this->t('Errors'), $this->t('Warnings')],
        '#rows' => array_map(fn ($r) => [Link::fromTextAndUrl($r['run_id'], Url::fromRoute('gs_seo.audit', [], ['query' => ['run' => $r['run_id']]])), $r['pages'], $r['errors'], $r['warnings']], $runs), '#empty' => $this->t('No audits yet.')],
      'pages' => ['#type' => 'table', '#caption' => $this->t('Pages in run @r', ['@r' => $run]), '#header' => [$this->t('URL'), $this->t('HTTP'), $this->t('Errors'), $this->t('Warnings'), $this->t('Issues')], '#rows' => $rows],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function links(Request $request): array {
    $own = (array) $this->config('gs_seo.settings')->get('own_domains');
    $target = (string) $request->query->get('domain', $own[0] ?? '');
    $l = $target !== '' ? $this->kit->links($target) : ['rows' => [], 'referring_domains' => 0];
    $dom = $this->kit->store()->db()->select('gs_seo_domain', 'd')->fields('d')->orderBy('score', 'DESC')->execute()->fetchAll();
    return [
      'panel' => $this->panelLink('links/'),
      'authority' => ['#type' => 'table', '#caption' => $this->t('GS Authority (drush gs:seo-authority). Method in docs/seo-toolkit.md.'), '#header' => [$this->t('Domain'), $this->t('GS Authority'), $this->t('Coverage'), $this->t('Referring domains'), $this->t('Open PageRank'), $this->t('Tranco'), $this->t('Radar'), $this->t('CC harmonic rank'), $this->t('First seen')],
        '#rows' => array_map(static fn ($r) => [$r->domain, $r->score, $r->coverage, $r->referring_domains ?? '—', $r->open_pagerank ?? '—', $r->tranco_rank ?? '—', $r->radar_rank ?? '—', $r->cc_harmonic_rank ?? '—', $r->first_seen_year ?? '—'], $dom), '#empty' => $this->t('No scores yet.')],
      'links' => ['#type' => 'table', '#caption' => $this->t('Referring domains to @t: @n', ['@t' => $target, '@n' => $l['referring_domains']]), '#header' => [$this->t('Source domain'), $this->t('Links'), $this->t('Origins'), $this->t('GS Authority')],
        '#rows' => array_map(static fn ($r) => [$r['source_domain'], $r['links'], $r['origins'], $r['gs_authority'] ?? '—'], $l['rows']), '#empty' => $this->t('Import a Search Console links export: drush gs:seo-links-import FILE --target=DOMAIN')],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function gap(): array {
    return [
      'panel' => $this->panelLink('gap/'),
      'help' => ['#markup' => '<p>' . $this->t('Content gap reads Common Crawl URL slugs for each competitor and compares them with our page titles and Search Console queries. It is slow and polite, so run it from Drush: <code>drush gs:seo-gap</code>. The Next.js panel shows the last result.') . '</p>'],
      'last' => ['#type' => 'table', '#header' => [$this->t('Phrase'), $this->t('Competitors'), $this->t('Pages')],
        '#rows' => array_map(static fn ($g) => [$g['phrase'], $g['competitors'], $g['pages']], array_slice((array) (\Drupal::state()->get('gs_seo.last_gap')['gaps'] ?? []), 0, 100)), '#empty' => $this->t('No gap run yet.')],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function ppc(): array {
    $lists = $this->kit->store()->lists();
    $build = ['panel' => $this->panelLink('ppc/'), 'guard' => ['#markup' => '<p><strong>' . $this->t('Planning only. Nothing here creates campaigns or spends money. Any ad spend needs Lee\'s approval.') . '</strong></p>']];
    foreach (array_keys($lists) as $list) {
      $groups = \Drupal\gs_seo\Analysis\PpcPlanner::groups(array_column(array_map(static fn ($r) => ['k' => $r['keyword'], 'm' => ['cpc_low' => $r['cpc_low'] === NULL ? NULL : (float) $r['cpc_low'], 'cpc_high' => $r['cpc_high'] === NULL ? NULL : (float) $r['cpc_high'], 'competition' => $r['competition']]], $this->kit->store()->keywords($list)), 'm', 'k'));
      $build['list_' . md5($list)] = ['#type' => 'table', '#caption' => $this->t('List: @l', ['@l' => $list]), '#header' => [$this->t('Ad group'), $this->t('Keywords'), $this->t('CPC low'), $this->t('CPC high'), $this->t('Competition'), $this->t('CPC source')],
        '#rows' => array_map(static fn ($g) => [$g['ad_group'], implode(', ', array_slice($g['keywords'], 0, 8)), $g['cpc_low'] ?? '—', $g['cpc_high'] ?? '—', $g['competition'] ?? '—', $g['cpc_source']], $groups)];
    }
    $build['#cache'] = ['max-age' => 0];
    return $build;
  }

  public function serps(): array {
    $s = $this->kit->serps(NULL, 50);
    return [
      'panel' => $this->panelLink('serps/'),
      'table' => ['#type' => 'table', '#caption' => $this->t('SERP snapshots (Search Console or manual imports; never scraped)'), '#header' => [$this->t('Keyword'), $this->t('Engine'), $this->t('Source'), $this->t('Results'), $this->t('Saved')],
        '#rows' => array_map(static fn ($r) => [$r['keyword'], $r['engine'], $r['source'], implode(' · ', array_map(static fn ($x) => (string) ($x['url'] ?? ''), array_slice($r['results'], 0, 5))), gmdate('Y-m-d H:i', (int) $r['created']) . ' UTC'], $s), '#empty' => $this->t('No snapshots yet.')],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function sources(): array {
    $rows = [];
    foreach ($this->kit->sources()->status() as $name => $s) {
      $rows[] = [$name, !empty($s['ready']) ? $this->t('Ready') : $this->t('Not connected'), $s['cost'] ?? '', $s['quota'] ?? ($s['note'] ?? ''), $s['needs'] ?? ''];
    }
    $cred = [];
    foreach ((new Credentials())->status() as $k => $s) {
      $cred[] = [$k, $s['set'] ? $this->t('Set') : $this->t('Missing'), $s['about']];
    }
    return [
      'sources' => ['#type' => 'table', '#caption' => $this->t('Free data sources'), '#header' => [$this->t('Source'), $this->t('Status'), $this->t('Cost'), $this->t('Quota or note'), $this->t('Needs')], '#rows' => $rows],
      'creds' => ['#type' => 'table', '#caption' => $this->t('Credentials: environment variables or $settings[\'gs_seo\'] in settings.php, never config'), '#header' => [$this->t('Name'), $this->t('Status'), $this->t('What it is')], '#rows' => $cred],
      '#cache' => ['max-age' => 0],
    ];
  }

  public function indexNowKey(): Response {
    return new Response((string) (new Credentials())->get('GS_SEO_INDEXNOW_KEY'), 200, ['Content-Type' => 'text/plain; charset=utf-8']);
  }

  /**
   * GET JSON API for the Next.js panel and bots.
   */
  public function api(string $op, Request $request): JsonResponse {
    $q = $request->query;
    $data = match ($op) {
      'dashboard' => $this->kit->dashboard((int) $q->get('days', 90)),
      'ranks' => $this->kit->ranks($q->get('keyword') ?: NULL, (int) $q->get('limit', 200)),
      'lists' => $this->kit->store()->lists(),
      'rank-history' => $this->kit->store()->db()->query('SELECT day, SUM(clicks) clicks, SUM(impressions) impressions, SUM(position * impressions) / NULLIF(SUM(impressions), 0) position FROM {gs_seo_rank} WHERE keyword = :k AND engine = :e GROUP BY day ORDER BY day', [':k' => (string) $q->get('keyword', ''), ':e' => (string) $q->get('engine', 'google')])->fetchAll(\PDO::FETCH_ASSOC),
      'keywords' => $this->kit->store()->keywords($q->get('list') ?: NULL),
      'audit-runs' => $this->kit->auditRuns(20),
      'audit-pages' => $this->kit->auditPages((string) $q->get('run', ''), 500),
      'links' => $this->kit->links((string) $q->get('domain', ((array) $this->config('gs_seo.settings')->get('own_domains'))[0] ?? '')),
      'domains' => array_map(static fn ($r) => (array) $r, $this->kit->store()->db()->select('gs_seo_domain', 'd')->fields('d')->orderBy('score', 'DESC')->execute()->fetchAll()),
      'gap' => \Drupal::state()->get('gs_seo.last_gap', ['gaps' => []]),
      'ppc' => $this->kit->ppc((string) $q->get('list', 'default'), (float) $q->get('clicks', 5)),
      'serps' => $this->kit->serps($q->get('keyword') ?: NULL),
      'targets' => array_map(static function ($r) {
        $r = (array) $r;
        $r['checks'] = json_decode((string) $r['checks'], TRUE) ?: [];
        return $r;
      }, $this->kit->store()->db()->query('SELECT t.*, n.title FROM {gs_seo_target} t LEFT JOIN {node_field_data} n ON n.nid = t.nid AND n.default_langcode = 1 ORDER BY t.score ASC')->fetchAll()),
      'sources' => ['sources' => $this->kit->sources()->status(), 'credentials' => (new Credentials())->status()],
      default => NULL,
    };
    if ($data === NULL) {
      return new JsonResponse(['error' => "Unknown op $op"], 404);
    }
    $r = new JsonResponse($data);
    $r->headers->set('Cache-Control', 'no-store, private');
    return $r;
  }

  /**
   * POST JSON API (CSRF header token required).
   */
  public function apiPost(string $op, Request $request): JsonResponse {
    $b = json_decode($request->getContent(), TRUE) ?: [];
    $data = match ($op) {
      'research' => $this->kit->research((string) ($b['seed'] ?? ''), [
        'list' => isset($b['list']) && $b['list'] !== '' ? (string) $b['list'] : NULL,
        'persona' => (string) ($b['persona'] ?? ''),
        'modifiers' => !empty($b['modifiers']),
        'deep' => !empty($b['deep']),
      ]),
      'score' => ($node = $this->entityTypeManager()->getStorage('node')->load((int) ($b['nid'] ?? 0)))
        ? $this->kit->score($node, isset($b['keyword']) ? (string) $b['keyword'] : NULL)
        : ['error' => 'Unknown node'],
      'keyword-delete' => ['deleted' => $this->kit->store()->deleteKeyword((string) ($b['list'] ?? ''), (string) ($b['keyword'] ?? ''))],
      'serp-gsc' => $this->kit->serpFromGsc((string) ($b['keyword'] ?? '')),
      default => NULL,
    };
    if ($data === NULL) {
      return new JsonResponse(['error' => "Unknown op $op"], 404);
    }
    return new JsonResponse($data, isset($data['error']) ? 422 : 200, ['Cache-Control' => 'no-store, private']);
  }

}
