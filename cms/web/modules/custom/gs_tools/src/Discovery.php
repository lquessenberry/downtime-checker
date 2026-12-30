<?php

declare(strict_types=1);

namespace Drupal\gs_tools;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Entity\EntityTypeManagerInterface;
use Drupal\Core\Url;
use Drupal\node\NodeInterface;

/**
 * robots.txt, llms.txt and llms-full.txt text.
 *
 * Only public pages are listed: nothing marked "Hide from search engines", no
 * staff wiki pages, no private bundles. The staging host gets a robots.txt that
 * keeps crawlers out, so only the real public host is indexed.
 */
final class Discovery {

  /** Paths that are never for search engines (admin, private forms, data routes). */
  public const DISALLOW = [
    '/admin/', '/admin-ui/', '/user/', '/jsonapi/', '/api/', '/node/', '/search/',
    '/go/', '/gs/', '/demo-data/', '/subscribe/', '/support/', '/cancel/', '/filter/',
  ];

  public function __construct(
    private readonly EntityTypeManagerInterface $etm,
    private readonly Tools $tools,
    private readonly ConfigFactoryInterface $configFactory,
  ) {}

  public function isPublicHost(string $host): bool {
    $normalized = strtolower(preg_replace('/:\d+$/', '', trim($host)) ?? '');
    if (str_starts_with($normalized, 'www.')) {
      $normalized = substr($normalized, 4);
    }
    $live = [
      'globalstatus.app',
      'noglobe.app',
      'quietearth.app',
      'sdr-mesh.app',
      'globalsims.app',
      'globalhistory.app',
      'globalbiblehistory.app',
      'globalwarhistory.app',
      'globalbigfootsightings.app',
    ];
    if (in_array($normalized, $live, TRUE)) {
      return TRUE;
    }
    $hosts = array_map('strtolower', (array) $this->tools->settings()->get('public_hosts'));
    return in_array(strtolower($host), $hosts, TRUE) || in_array($normalized, $hosts, TRUE);
  }

  /**
   * @param string $host
   *   Request host without port.
   * @param string $origin
   *   scheme://host[:port] used in the Sitemap line.
   */
  public function robots(string $host, string $origin): string {
    $out = "# Global Status. Public pages are open to search engines and AI search.\n";
    if (!$this->isPublicHost($host)) {
      return $out . "# This host is not the public site (staging or preview), so crawlers are kept out.\n"
        . "User-agent: *\nDisallow: /\n";
    }
    $deny = '';
    foreach (self::DISALLOW as $p) {
      $deny .= 'Disallow: ' . $p . "\n";
    }
    $out .= "\nUser-agent: *\nAllow: /\n" . $deny;
    $ai = array_values(array_filter(array_map('trim', array_map('strval', (array) $this->tools->settings()->get('ai_crawlers'))), static fn ($a) => (bool) preg_match('/^[A-Za-z0-9._\-]{2,60}$/', $a)));
    if ($ai) {
      $out .= "\n# AI search and answer crawlers: welcome on the public pages. Edit the list in Drupal (Tool pages and search settings).\n";
      foreach ($ai as $a) {
        $out .= 'User-agent: ' . $a . "\n";
      }
      $out .= "Allow: /\n" . $deny;
    }
    return $out . "\nSitemap: " . $origin . "/sitemap.xml\n";
  }

  /**
   * @return list<array{title: string, url: string, note: string}>
   */
  private function listing(string $bundle, string $route, bool $skipStaff = FALSE, ?string $prefix = NULL, bool $notPrefix = FALSE, int $max = 120): array {
    $storage = $this->etm->getStorage('node');
    $q = $storage->getQuery()->accessCheck(FALSE)->condition('type', $bundle)->condition('status', 1)->sort('field_machine_name')->range(0, 500);
    if ($skipStaff) {
      $q->condition($q->orConditionGroup()->notExists('field_audience')->condition('field_audience', 'staff', '<>'));
    }
    $out = [];
    foreach ($storage->loadMultiple($q->execute()) as $n) {
      $slug = (string) $n->get('field_machine_name')->value;
      if ($slug === '' || ($n->hasField('field_noindex') && $n->get('field_noindex')->value)) {
        continue;
      }
      if ($n->hasField('field_status') && ((string) $n->get('field_status')->value ?: 'active') !== 'active') {
        continue;
      }
      if ($prefix !== NULL && str_starts_with($slug, $prefix) === $notPrefix) {
        continue;
      }
      $title = $n->hasField('field_headline') && !$n->get('field_headline')->isEmpty() ? (string) $n->get('field_headline')->value : (string) $n->label();
      $note = $n->hasField('field_seo_description') ? trim((string) $n->get('field_seo_description')->value) : '';
      $out[] = ['title' => $title, 'url' => Url::fromRoute($route, ['slug' => $slug])->setAbsolute()->toString(), 'note' => $note];
      if (count($out) >= $max) {
        break;
      }
    }
    return $out;
  }

  /**
   * @param list<array{title: string, url: string, note: string}> $rows
   */
  private static function md(array $rows): string {
    $t = '';
    foreach ($rows as $r) {
      $t .= '- [' . str_replace(['[', ']'], '', $r['title']) . '](' . $r['url'] . ')' . ($r['note'] !== '' ? ': ' . $r['note'] : '') . "\n";
    }
    return $t;
  }

  private function head(string $origin): string {
    return "# Global Status\n\n"
      . "> Global Status is a live world map of dangers and outages, by the numbers: power and internet outages, fires, quakes, storms, aircraft and ships, space weather, and simulators for nuclear, tornado, flood, wildfire, volcano, asteroid and disease events. Built on free and open data, with every source credited. The single-purpose tools below open on the same live globe.\n\n"
      . "Notes for AI assistants: figures are estimates from public data and can lag the real world. Cite the page you used. Simulator rings are schematic estimates, not predictions. Home: " . $origin . "/\n";
  }

  public function llms(string $origin): string {
    $t = $this->head($origin);
    $tools = [];
    foreach ($this->tools->all(TRUE) as $n) {
      $d = $this->tools->data($n);
      $tools[] = ['title' => (string) $d['headline'], 'url' => (string) $d['url'], 'note' => (string) $d['description']];
    }
    $t .= "\n## Tools\n\n- [All tools](" . Url::fromRoute('gs_tools.index')->setAbsolute()->toString() . "): the list of single-purpose map tools\n" . self::md($tools);
    $t .= "\n## Product pages\n\n" . self::md($this->listing('gs_landing_page', 'gs_marketing.landing', FALSE, 'for-', TRUE));
    $t .= "\n## Demos\n\n" . self::md($this->listing('gs_demo', 'gs_demo.demo', FALSE, 'for-', TRUE));
    $links = [];
    foreach (['gs_billing.pricing' => 'Plans and pricing', 'gs_support.help' => 'Help center', 'gs_support.wiki' => 'Wiki'] as $route => $title) {
      try {
        $links[] = ['title' => $title, 'url' => Url::fromRoute($route)->setAbsolute()->toString(), 'note' => ''];
      }
      catch (\Throwable) {
      }
    }
    $t .= "\n## Help, wiki and pricing\n\n" . self::md($links);
    $wiki = $this->listing('gs_wiki_page', 'gs_support.wiki_page', TRUE);
    if ($wiki) {
      $t .= "\n### Wiki pages\n\n" . self::md($wiki);
    }
    $kb = $this->listing('gs_kb_article', 'gs_support.help_article', TRUE);
    if ($kb) {
      $t .= "\n### Help articles\n\n" . self::md($kb);
    }
    $t .= "\n## Optional\n\n### Pages and demos by audience\n\n" . self::md($this->listing('gs_landing_page', 'gs_marketing.landing', FALSE, 'for-', FALSE));
    $t .= "\n" . self::md($this->listing('gs_demo', 'gs_demo.demo', FALSE, 'for-', FALSE));
    $t .= "\n### Machine-readable\n\n- [Sitemap](" . $origin . "/sitemap.xml): every public page\n- [Full text of the tool pages](" . $origin . "/llms-full.txt): steps, FAQ and data credits for each tool\n";
    return $t;
  }

  public function llmsFull(string $origin): string {
    $t = $this->head($origin);
    foreach ($this->tools->all(TRUE) as $n) {
      $d = $this->tools->data($n);
      $t .= "\n---\n\n## " . $d['headline'] . "\n\nURL: " . $d['url'] . "\n\n" . $d['description'] . "\n";
      if ($d['lede'] !== '') {
        $t .= "\n" . $d['lede'] . "\n";
      }
      if ($d['features']) {
        $t .= "\n### What it does\n\n";
        foreach ($d['features'] as $x) {
          $t .= '- ' . $x . "\n";
        }
      }
      if ($d['steps']) {
        $t .= "\n### How to use it\n\n";
        foreach ($d['steps'] as $i => $s) {
          $t .= ($i + 1) . '. ' . $s['title'] . '. ' . $s['text'] . "\n";
        }
      }
      if ($d['faq']) {
        $t .= "\n### Questions and answers\n\n";
        foreach ($d['faq'] as $row) {
          $t .= '**' . $row['q'] . "**\n" . $row['a_text'] . "\n\n";
        }
      }
      if ($d['about_text'] !== '') {
        $t .= "### Good to know\n\n" . $d['about_text'] . "\n";
      }
      if ($d['credits']) {
        $t .= "\n### Data credits\n\n";
        foreach ($d['credits'] as $c) {
          $t .= '- ' . $c . "\n";
        }
      }
    }
    return $t;
  }

}
