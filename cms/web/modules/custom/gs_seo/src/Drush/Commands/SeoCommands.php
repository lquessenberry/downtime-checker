<?php

declare(strict_types=1);

namespace Drupal\gs_seo\Drush\Commands;

use Drupal\gs_seo\Analysis\AuditRules;
use Drupal\gs_seo\Analysis\Html;
use Drupal\gs_seo\Analysis\SchemaValidator;
use Drupal\gs_seo\Toolkit;
use Drush\Attributes as CLI;
use Drush\Commands\AutowireTrait;
use Drush\Commands\DrushCommands;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * drush gs:seo-* : every gs_seo tool, headless, JSON on stdout.
 *
 * Nothing here posts, emails, buys ads or changes the live site. The only
 * outbound write is gs:seo-indexnow --send, which is off by default.
 */
final class SeoCommands extends DrushCommands {

  use AutowireTrait;

  public function __construct(
    #[Autowire(service: 'gs_seo.toolkit')]
    private readonly Toolkit $kit,
  ) {
    parent::__construct();
  }

  private function out(mixed $data): void {
    $this->output()->writeln((string) json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR));
  }

  #[CLI\Command(name: 'gs:seo-sources')]
  #[CLI\Usage(name: 'drush gs:seo-sources', description: 'Which free sources and credentials are connected (never values).')]
  public function sources(): void {
    $this->out(['sources' => $this->kit->sources()->status(), 'credentials' => (new \Drupal\gs_seo\Credentials())->status()]);
  }

  #[CLI\Command(name: 'gs:seo-research')]
  #[CLI\Argument(name: 'seed', description: 'Seed keyword.')]
  #[CLI\Option(name: 'list', description: 'Save results to this keyword list.')]
  #[CLI\Option(name: 'persona', description: 'Persona slug to tag rows with.')]
  #[CLI\Option(name: 'modifiers', description: 'Also expand with product modifiers.')]
  #[CLI\Option(name: 'deep', description: 'Google a-z expansion.')]
  #[CLI\Option(name: 'limit', description: 'Max keywords.')]
  #[CLI\Usage(name: 'drush gs:seo-research "tornado map" --list=wave1-storm --persona=storm-spotter', description: 'Research and save.')]
  public function research(string $seed, array $options = ['list' => NULL, 'persona' => '', 'modifiers' => FALSE, 'deep' => FALSE, 'limit' => 200]): void {
    $this->out($this->kit->research($seed, ['list' => $options['list'] ?: NULL, 'persona' => (string) $options['persona'], 'modifiers' => (bool) $options['modifiers'], 'deep' => (bool) $options['deep'], 'limit' => (int) $options['limit']]));
  }

  #[CLI\Command(name: 'gs:seo-list')]
  #[CLI\Argument(name: 'list', description: 'List name; omit to see all lists.')]
  #[CLI\Option(name: 'delete', description: 'Remove this keyword from the list.')]
  public function list(?string $list = NULL, array $options = ['delete' => NULL]): void {
    if ($list && $options['delete']) {
      $this->out(['deleted' => $this->kit->store()->deleteKeyword($list, (string) $options['delete'])]);
      return;
    }
    $this->out($list ? $this->kit->store()->keywords($list) : $this->kit->store()->lists());
  }

  #[CLI\Command(name: 'gs:seo-rank-sync')]
  #[CLI\Option(name: 'days', description: 'Days to pull (Search Console data lags 2-3 days).')]
  public function rankSync(array $options = ['days' => 5]): void {
    $this->out($this->kit->rankSync((int) $options['days']));
  }

  #[CLI\Command(name: 'gs:seo-ranks')]
  #[CLI\Option(name: 'keyword', description: 'One keyword.')]
  #[CLI\Option(name: 'limit', description: 'Rows.')]
  #[CLI\Option(name: 'engine', description: 'google or bing.')]
  public function ranks(array $options = ['keyword' => NULL, 'limit' => 200, 'engine' => 'google']): void {
    $this->out($this->kit->ranks($options['keyword'] ?: NULL, (int) $options['limit'], (string) $options['engine']));
  }

  #[CLI\Command(name: 'gs:seo-audit')]
  #[CLI\Argument(name: 'domain', description: 'One of our domains (settings > own domains).')]
  #[CLI\Option(name: 'max', description: 'Page cap.')]
  #[CLI\Option(name: 'psi', description: 'Also run PageSpeed Insights on the first 3 pages.')]
  public function audit(string $domain, array $options = ['max' => NULL, 'psi' => FALSE]): void {
    $this->out($this->kit->audit($domain, $options['max'] ? (int) $options['max'] : NULL, (bool) $options['psi']));
  }

  #[CLI\Command(name: 'gs:seo-score')]
  #[CLI\Argument(name: 'nid', description: 'Node ID (or 0 with --url or --all).')]
  #[CLI\Argument(name: 'keyword', description: 'Target keyword (saved for the node).')]
  #[CLI\Option(name: 'url', description: 'Score a live URL of ours instead.')]
  #[CLI\Option(name: 'all', description: 'Re-score every node with a saved target keyword, worst first.')]
  public function score(int $nid = 0, ?string $keyword = NULL, array $options = ['url' => NULL, 'all' => FALSE]): void {
    if ($options['all']) {
      $this->out($this->kit->scoreAll());
      return;
    }
    if ($options['url']) {
      $this->out($this->kit->score((string) $options['url'], $keyword));
      return;
    }
    $node = \Drupal::entityTypeManager()->getStorage('node')->load($nid);
    $this->out($node ? $this->kit->score($node, $keyword) : ['error' => "No node $nid"]);
  }

  #[CLI\Command(name: 'gs:seo-links-import')]
  #[CLI\Argument(name: 'file', description: 'Search Console links export CSV, or a source/target host TSV.')]
  #[CLI\Option(name: 'target', description: 'Our domain the links point to.')]
  #[CLI\Option(name: 'origin', description: 'gsc (default), cc or manual.')]
  public function linksImport(string $file, array $options = ['target' => '', 'origin' => 'gsc']): void {
    $this->out($this->kit->linksImport($file, (string) $options['target'], (string) $options['origin']));
  }

  #[CLI\Command(name: 'gs:seo-bing-links')]
  #[CLI\Argument(name: 'site', description: 'Bing Webmaster site URL.')]
  #[CLI\Option(name: 'target', description: 'Our domain.')]
  public function bingLinks(string $site, array $options = ['target' => '']): void {
    $this->out($this->kit->bingLinks($site, (string) $options['target']));
  }

  #[CLI\Command(name: 'gs:seo-cc-ranks-import')]
  #[CLI\Argument(name: 'file', description: 'Common Crawl host-ranks file (.txt or .txt.gz).')]
  public function ccRanks(string $file): void {
    $this->out($this->kit->ccRanksImport($file));
  }

  #[CLI\Command(name: 'gs:seo-authority')]
  #[CLI\Argument(name: 'domains', description: 'Domains; default ours plus competitors.')]
  public function authority(array $domains): void {
    $this->out($this->kit->authority($domains));
  }

  #[CLI\Command(name: 'gs:seo-gap')]
  #[CLI\Argument(name: 'competitors', description: 'Competitor domains; default from settings.')]
  #[CLI\Option(name: 'limit', description: 'Rows.')]
  public function gap(array $competitors, array $options = ['limit' => 100]): void {
    $r = $this->kit->gap($competitors, (int) $options['limit']);
    if (!isset($r['error'])) {
      \Drupal::state()->set('gs_seo.last_gap', $r + ['created' => time()]);
    }
    $this->out($r);
  }

  #[CLI\Command(name: 'gs:seo-ppc')]
  #[CLI\Argument(name: 'list', description: 'Keyword list.')]
  #[CLI\Option(name: 'clicks', description: 'Planned clicks a day per ad group for the budget estimate.')]
  public function ppc(string $list, array $options = ['clicks' => 5]): void {
    $this->out($this->kit->ppc($list, (float) $options['clicks']));
  }

  #[CLI\Command(name: 'gs:seo-serp')]
  #[CLI\Argument(name: 'keyword', description: 'Keyword.')]
  #[CLI\Option(name: 'import', description: 'JSON file: [{"url":..,"title":..}] from a manual check or a paid API export.')]
  #[CLI\Option(name: 'engine', description: 'Engine label for imports.')]
  public function serp(string $keyword, array $options = ['import' => NULL, 'engine' => 'google']): void {
    if ($options['import']) {
      $rows = json_decode((string) @file_get_contents((string) $options['import']), TRUE);
      $this->out(['saved' => is_array($rows) ? $this->kit->serpSave($keyword, $rows, (string) $options['engine'], 'import') : 0]);
      return;
    }
    $this->out($this->kit->serpFromGsc($keyword));
  }

  #[CLI\Command(name: 'gs:seo-trends-import')]
  #[CLI\Argument(name: 'file', description: 'Google Trends multiTimeline.csv export.')]
  public function trends(string $file): void {
    $this->out($this->kit->trendsImport($file));
  }

  #[CLI\Command(name: 'gs:seo-metrics')]
  #[CLI\Usage(name: 'drush gs:seo-metrics', description: 'Daily measurement snapshot (also on cron when enabled).')]
  public function metrics(): void {
    $this->out($this->kit->metricsSnapshot());
  }

  #[CLI\Command(name: 'gs:seo-dashboard')]
  #[CLI\Option(name: 'days', description: 'Days of history.')]
  #[CLI\Option(name: 'summary', description: 'Summary only, no series.')]
  public function dashboard(array $options = ['days' => 90, 'summary' => FALSE]): void {
    $d = $this->kit->dashboard((int) $options['days']);
    if ($options['summary']) {
      unset($d['series']);
    }
    $this->out($d);
  }

  #[CLI\Command(name: 'gs:seo-pagespeed')]
  #[CLI\Argument(name: 'url', description: 'URL.')]
  #[CLI\Option(name: 'strategy', description: 'mobile or desktop.')]
  public function pagespeed(string $url, array $options = ['strategy' => 'mobile']): void {
    $this->out(['pagespeed' => $this->kit->sources()->pageSpeed($url, (string) $options['strategy']), 'crux' => $this->kit->sources()->crux($url)]);
  }

  #[CLI\Command(name: 'gs:seo-schema')]
  #[CLI\Argument(name: 'url', description: 'One of our URLs.')]
  public function schema(string $url): void {
    $r = $this->kit->sources() ? \Drupal::service('gs_seo.fetcher')->crawl($url) : NULL;
    if ($r === NULL) {
      $this->out(['error' => 'Blocked by robots.txt or bad URL.']);
      return;
    }
    $this->out(['status' => $r['status'], 'schema' => SchemaValidator::validate(Html::jsonLd(Html::load($r['body']))), 'page' => AuditRules::page($url, $r['status'], $r['headers'], $r['body'])['issues']]);
  }

  #[CLI\Command(name: 'gs:seo-social')]
  #[CLI\Argument(name: 'query', description: 'Topic.')]
  public function social(string $query): void {
    $this->out(['hacker_news' => $this->kit->sources()->hackerNews($query), 'reddit' => $this->kit->sources()->reddit($query), 'wikipedia' => $this->kit->sources()->wikiPageviews($query)]);
  }

  #[CLI\Command(name: 'gs:seo-indexnow')]
  #[CLI\Argument(name: 'host', description: 'Our host.')]
  #[CLI\Option(name: 'urls', description: 'File with one URL per line; default the most recently changed published nodes.')]
  #[CLI\Option(name: 'send', description: 'Actually submit. Off by default (dry run). Needs Lee\'s approval.')]
  public function indexNow(string $host, array $options = ['urls' => NULL, 'send' => FALSE]): void {
    if ($options['urls']) {
      $urls = array_values(array_filter(array_map('trim', file((string) $options['urls']) ?: [])));
    }
    else {
      $ids = \Drupal::entityQuery('node')->accessCheck(FALSE)->condition('status', 1)->sort('changed', 'DESC')->range(0, 100)->execute();
      $urls = array_map(static fn ($n) => 'https://' . $host . $n->toUrl()->toString(), \Drupal::entityTypeManager()->getStorage('node')->loadMultiple($ids));
    }
    $this->out($this->kit->sources()->indexNow($host, array_values($urls), (bool) $options['send']));
  }

}
